// Kopie von ha5/perf.js. Quelle: EXT_disjoint_timer_query_webgl2, https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/
const HISTORY = 300;
const GRAPH_MS = 33.3;
const GRAPH_WIDTH = 240;
const GRAPH_HEIGHT = 44;
const REFRESH_MS = 500;
const SMOOTHING = 0.1;
const STORAGE_KEY = 'ns-bench';
const MAX_RUNS = 10;
const WARMUP_MS = 3000;

const ema = (previous, value) => (Number.isNaN(previous) ? value : previous + (value - previous) * SMOOTHING);
const mean = values => values.reduce((a, b) => a + b, 0) / (values.length || 1);
const pad = (value, digits = 2) => value.toFixed(digits).padStart(6);
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.floor(values.length * p)] ?? 0;

function loadRuns() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveRun(run) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...loadRuns(), run].slice(-MAX_RUNS)));
  } catch {}
}

/**
 * Performance overlay, toggled with F. Frame rate, frame time, 1% low, draw
 * calls, triangles, per-pass GPU/CPU time and a frame-time graph. `toggles`
 * maps labels to objects (visible) or passes (enabled) for A/B measurements.
 * B runs a 10 s benchmark; ?bench=SECONDS&label=NAME starts one automatically
 * and logs `BENCH {json}` to the console. Results are kept in localStorage.
 */
export function createPerf(renderer, { composer = { passes: [] }, toggles = {} } = {}) {
  const gl = renderer.getContext();
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpuName = (() => {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
  })();
  renderer.info.autoReset = false;

  const intervals = new Float32Array(HISTORY);
  const cpuTimes = new Float32Array(HISTORY);
  let head = 0;
  let count = 0;
  let frameStart = 0;
  let lastStart = 0;
  let lastRefresh = 0;
  let frameInfo = { calls: 0, triangles: 0 };
  let bench = null;
  const passes = new Map();
  const pending = [];

  const root = document.createElement('div');
  root.id = 'perf';
  root.hidden = true;
  root.style.cssText = 'position:fixed;top:12px;right:12px;padding:10px 12px;background:rgba(0,0,0,.6);color:#d8f4ff;font:12px/1.5 ui-monospace,monospace;border-radius:6px';
  const text = document.createElement('pre');
  const graph = Object.assign(document.createElement('canvas'), { width: GRAPH_WIDTH, height: GRAPH_HEIGHT });
  const switches = document.createElement('div');
  switches.className = 'switches';
  const actions = document.createElement('div');
  actions.className = 'switches';
  root.append(text, graph, switches, actions);
  document.body.append(root);

  const addToggle = (label, target) => {
    const property = target.isPass ? 'enabled' : 'visible';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: target[property] });
    input.addEventListener('change', () => { target[property] = input.checked; });
    const row = document.createElement('label');
    row.append(input, label);
    switches.append(row);
  };
  const passName = pass => pass.name ?? pass.constructor.name;
  composer.passes.slice(1, -1).forEach(pass => addToggle(passName(pass), pass));
  Object.entries(toggles).forEach(([label, target]) => addToggle(label, target));

  const addButton = (label, onClick) => {
    const button = Object.assign(document.createElement('button'), { textContent: label });
    button.addEventListener('click', onClick);
    actions.append(button);
  };

  function record(name, key, ms) {
    const entry = passes.get(name);
    entry[key] = ema(entry[key], ms);
    if (!bench) return;
    const sums = (bench.passes[name] ??= { cpu: [], gpu: [] });
    sums[key].push(ms);
  }

  function time(name, work) {
    if (!passes.has(name)) passes.set(name, { cpu: NaN, gpu: NaN });
    const query = timer ? gl.createQuery() : null;
    const start = performance.now();
    if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    work();
    if (query) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      pending.push({ name, query });
    }
    record(name, 'cpu', performance.now() - start);
  }

  composer.passes.forEach(pass => {
    const render = pass.render.bind(pass);
    const name = passName(pass);
    pass.render = (...args) => time(name, () => render(...args));
  });

  function collectGpu() {
    if (!timer) return;
    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
    while (pending.length && gl.getQueryParameter(pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
      const { name, query } = pending.shift();
      if (!disjoint) record(name, 'gpu', gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(query);
    }
    while (pending.length > 200) gl.deleteQuery(pending.shift().query);
  }

  function lowFps() {
    const sorted = Array.from(intervals.subarray(0, count)).sort((a, b) => a - b);
    return 1000 / (sorted[Math.floor(sorted.length * 0.99)] || 1);
  }

  function drawGraph() {
    const context = graph.getContext('2d');
    context.clearRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);
    const width = GRAPH_WIDTH / HISTORY;
    for (let i = 0; i < count; i++) {
      const index = (head - count + i + HISTORY) % HISTORY;
      const ms = intervals[index];
      context.fillStyle = ms > 33.3 ? '#ff5a5a' : ms > 16.8 ? '#ffd166' : '#5fd8ff';
      const h = Math.min(ms / GRAPH_MS, 1) * GRAPH_HEIGHT;
      context.fillRect(i * width, GRAPH_HEIGHT - h, Math.max(width, 1), h);
    }
    context.fillStyle = 'rgba(255,255,255,0.35)';
    context.fillRect(0, GRAPH_HEIGHT * (1 - 16.7 / GRAPH_MS), GRAPH_WIDTH, 1);
  }

  function describeRuns() {
    const runs = loadRuns();
    if (!runs.length) return 'bench: none yet (B)';
    const last = runs.at(-1);
    const previous = runs.at(-2);
    const delta = previous ? ` (${last.fps - previous.fps >= 0 ? '+' : ''}${(last.fps - previous.fps).toFixed(1)} vs prev)` : '';
    return `bench ${last.label}: ${last.fps.toFixed(1)} fps, 1% low ${last.low1.toFixed(1)}${delta}`;
  }

  function refresh() {
    const heap = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'n/a';
    const interval = mean(Array.from(intervals.subarray(0, count)));
    const cpu = mean(Array.from(cpuTimes.subarray(0, count)));
    const memory = renderer.info.memory;
    const lines = [
      `${(1000 / interval).toFixed(0)} fps  frame ${interval.toFixed(1)} ms  cpu ${cpu.toFixed(1)} ms  1% low ${lowFps().toFixed(0)} fps`,
      `calls ${frameInfo.calls}  tris ${(frameInfo.triangles / 1000).toFixed(0)}k  geo ${memory.geometries}  tex ${memory.textures}  prog ${renderer.info.programs?.length ?? 0}  heap ${heap}`,
      `${innerWidth}x${innerHeight} @${renderer.getPixelRatio()}  gpu timer: ${timer ? 'on' : 'unavailable'}`,
      'pass                gpu ms  cpu ms',
    ];
    passes.forEach((entry, name) => {
      lines.push(`${name.padEnd(18)} ${Number.isNaN(entry.gpu) ? '   n/a' : pad(entry.gpu)} ${pad(entry.cpu)}`);
    });
    lines.push(describeRuns());
    text.textContent = lines.join('\n');
    drawGraph();
  }

  function finishBench() {
    const sorted = [...bench.intervals].sort((a, b) => a - b);
    const frameMs = mean(bench.intervals);
    const run = {
      label: bench.label,
      date: new Date().toISOString(),
      seconds: bench.seconds,
      frames: bench.intervals.length,
      fps: 1000 / frameMs,
      low1: 1000 / sorted[Math.floor(sorted.length * 0.99)],
      frameMs,
      frameMedianMs: percentile(bench.intervals, 0.5),
      frameP95Ms: percentile(bench.intervals, 0.95),
      cpuMs: mean(bench.cpu),
      calls: Math.round(mean(bench.calls)),
      triangles: Math.round(mean(bench.triangles)),
      resolution: `${innerWidth}x${innerHeight}@${renderer.getPixelRatio()}`,
      gpu: gpuName,
      passes: Object.fromEntries(Object.entries(bench.passes).map(([name, sums]) => [
        name,
        { cpuMs: mean(sums.cpu), cpuP95Ms: percentile(sums.cpu, 0.95), gpuMs: sums.gpu.length ? mean(sums.gpu) : null },
      ])),
    };
    console.log('BENCH ' + JSON.stringify(run));
    saveRun(run);
    bench = null;
    lastRun = run;
  }

  let lastRun = null;
  function startBench(seconds = 10, label = 'manual') {
    bench = { seconds, label, until: performance.now() + seconds * 1000, intervals: [], cpu: [], calls: [], triangles: [], passes: {} };
  }

  addButton('bench 10s', () => startBench(10));
  addButton('copy last bench', () => lastRun && navigator.clipboard?.writeText(JSON.stringify(lastRun, null, 2)));
  addButton('clear history', () => { try { localStorage.removeItem(STORAGE_KEY); } catch {} });

  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === 'KeyF') root.hidden = !root.hidden;
    if (e.code === 'KeyB') startBench(10);
  });

  const params = new URLSearchParams(location.search);
  if (params.has('bench')) {
    setTimeout(() => startBench(+params.get('bench') || 10, params.get('label') ?? 'url'), WARMUP_MS);
  }

  return {
    begin() {
      frameStart = performance.now();
    },
    end() {
      const now = performance.now();
      const interval = lastStart ? frameStart - lastStart : 0;
      lastStart = frameStart;
      const cpu = now - frameStart;
      const { calls, triangles } = renderer.info.render;
      frameInfo = { calls, triangles };
      renderer.info.reset();
      collectGpu();
      if (interval > 0) {
        intervals[head] = interval;
        cpuTimes[head] = cpu;
        head = (head + 1) % HISTORY;
        count = Math.min(count + 1, HISTORY);
        if (bench) {
          bench.intervals.push(interval);
          bench.cpu.push(cpu);
          bench.calls.push(calls);
          bench.triangles.push(triangles);
        }
      }
      if (bench && now >= bench.until) finishBench();
      if (!root.hidden && now - lastRefresh > REFRESH_MS) {
        lastRefresh = now;
        refresh();
      }
    },
    time,
    startBench,
  };
}
