import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SAMPLE_MS = 10_000;
const MIN_FPS = 50;
const HEAP_LIMIT = 1.2;

const minutes = Number(process.argv[2]);
if (!minutes) {
  console.error('usage: node tools/soak.mjs <minuten>   (nach npx vite build)');
  process.exit(1);
}

const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const shots = JSON.parse(readFileSync(file('src/director/path.json'))).map((k, i) => `${i} ${k.anchor ?? k.event ?? k.subtitle.split(' · ')[0]}`.trim());
const csv = file('videos/soak.csv');

function measureFrames() {
  let last = null;
  let shot = 0;
  let loop = 1;
  let wrappedAt = -Infinity;
  let bucket = null;
  const buckets = [];
  const fresh = () => ({ frames: 0, ms: 0, restartFrames: 0, restartMs: 0, longest: 0, longestAll: 0, shot, loop, hidden: document.visibilityState !== 'visible' });
  document.addEventListener('visibilitychange', () => { if (bucket) bucket.hidden = true; });
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick);
    const soak = window.__soak;
    if (!soak) return;
    if (last === null) {
      last = now;
      bucket = fresh();
      return;
    }
    const gap = now - last;
    last = now;
    const next = soak.director.shot;
    if (next < shot) {
      loop++;
      wrappedAt = now;
    }
    bucket.frames++;
    bucket.ms += gap;
    bucket.longestAll = Math.max(bucket.longestAll, gap);
    if (gap > 50 && now - wrappedAt < 1000) {
      bucket.restartFrames++;
      bucket.restartMs += gap;
    } else if (gap > bucket.longest) {
      Object.assign(bucket, { longest: gap, shot, loop });
    }
    shot = next;
    if (bucket.ms >= 1000) {
      buckets.push(bucket);
      bucket = fresh();
    }
  });
  window.__drain = () => {
    const { renderer, sims } = window.__soak;
    return {
      buckets: buckets.splice(0),
      shot,
      loop,
      visibility: document.visibilityState,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      heapMB: performance.memory.usedJSHeapSize / 1048576,
      popOrigin: sims.origin.agents.count,
      popColony: sims.colony.agents.count,
    };
  };
}

spawn('caffeinate', ['-di', '-w', String(process.pid)], { stdio: 'ignore' }).unref();
mkdirSync(file('videos'), { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: false,
  args: ['--enable-precise-memory-info'],
  ignoreDefaultArgs: ['--enable-automation', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'],
});
const page = await browser.newPage({ viewport: null });
const errors = [];
const fail = (message) => {
  errors.push(message);
  console.error(message);
};
page.on('console', (message) => { if (message.type() === 'error') fail(`console error: ${message.text()}`); });
page.on('pageerror', (error) => fail(`pageerror: ${error.message}`));
page.on('crash', () => fail('page crashed'));
await page.addInitScript(measureFrames);
await page.goto(`${pathToFileURL(file('dist/index.html'))}?soak`);
await page.bringToFront();
const cdp = await page.context().newCDPSession(page);
const { windowId } = await cdp.send('Browser.getWindowForTarget');
await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } });
await page.waitForTimeout(3000);

console.log(await page.evaluate(() => {
  const gl = window.__soak.renderer.getContext();
  const canvas = window.__soak.renderer.domElement;
  return `${gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
window ${innerWidth}x${innerHeight} @${devicePixelRatio}, canvas ${canvas.width}x${canvas.height}, ${navigator.userAgent.match(/Chrome\/\S+/)[0]}`;
}));

const columns = ['seconds', 'loop', 'shot', 'fps', 'fpsNoRestart', 'fpsMin1s', 'fpsMin1sNoRestart', 'longestFrameMs', 'longestFrameMsNoRestart', 'worstShot', 'visibility', 'hiddenSeconds', 'geometries', 'textures', 'heapMB', 'popOrigin', 'popColony'];
writeFileSync(csv, `${columns.join(',')}\n`);

const rate = (buckets, withRestart) => {
  const frames = buckets.reduce((n, b) => n + b.frames - (withRestart ? 0 : b.restartFrames), 0);
  const ms = buckets.reduce((n, b) => n + b.ms - (withRestart ? 0 : b.restartMs), 0);
  return ms ? (frames * 1000) / ms : 0;
};
const rows = [];
const seconds = [];
const start = Date.now();
await page.evaluate(() => window.__drain());

for (let n = 1; n * SAMPLE_MS <= minutes * 60_000; n++) {
  await new Promise((resolve) => setTimeout(resolve, start + n * SAMPLE_MS - Date.now()));
  let data;
  try {
    data = await page.evaluate(() => window.__drain());
  } catch (error) {
    fail(`sample failed: ${error.message}`);
    break;
  }
  const { buckets, ...state } = data;
  const perSecond = buckets.map((b) => ({ ...b, fps: rate([b], true), fpsNoRestart: rate([b], false) }));
  seconds.push(...perSecond);
  const worst = perSecond.reduce((a, b) => (b.fpsNoRestart < a.fpsNoRestart ? b : a), { fpsNoRestart: Infinity, shot: state.shot });
  const row = {
    ...state,
    seconds: Math.round((Date.now() - start) / 1000),
    fps: rate(buckets, true),
    fpsNoRestart: rate(buckets, false),
    fpsMin1s: Math.min(...perSecond.map((b) => b.fps), rate(buckets, true)),
    fpsMin1sNoRestart: Math.min(...perSecond.map((b) => b.fpsNoRestart), rate(buckets, false)),
    longestFrameMs: Math.max(0, ...buckets.map((b) => b.longestAll)),
    longestFrameMsNoRestart: Math.max(0, ...buckets.map((b) => b.longest)),
    shot: shots[state.shot],
    worstShot: shots[worst.shot],
    hiddenSeconds: buckets.filter((b) => b.hidden).length,
  };
  rows.push(row);
  const line = columns.map((c) => (typeof row[c] === 'number' ? Math.round(row[c] * 10) / 10 : row[c])).join(',');
  appendFileSync(csv, `${line}\n`);
  console.log(line);
}
await browser.close();

const min = (list, key) => Math.min(...list.map((item) => item[key]));
const max = (list, key) => Math.max(...list.map((item) => item[key]));
const mean = (list, key) => list.reduce((n, item) => n + item[key], 0) / list.length;
const fixed = (value) => value.toFixed(1);

console.log('\nloop | samples | min fps 10s | min fps 1s (ohne Restart) | geometries min-max | textures min-max | heap MB min/mean');
for (const loop of new Set(rows.map((row) => row.loop))) {
  const part = rows.filter((row) => row.loop === loop);
  console.log([loop, part.length, fixed(min(part, 'fps')), fixed(min(part, 'fpsMin1sNoRestart')), `${min(part, 'geometries')}-${max(part, 'geometries')}`, `${min(part, 'textures')}-${max(part, 'textures')}`, `${fixed(min(part, 'heapMB'))}/${fixed(mean(part, 'heapMB'))}`].join(' | '));
}

console.log('\nshot | seconds | min fps 1s ohne Restart | longest frame ms | seconds < 50 fps');
shots.forEach((name, i) => {
  const part = seconds.filter((second) => second.shot === i);
  if (part.length) console.log([name, part.length, fixed(min(part, 'fpsNoRestart')), fixed(max(part, 'longest')), part.filter((s) => s.fpsNoRestart < MIN_FPS).length].join(' | '));
});

console.log(`\nfps min 10 s: ${fixed(min(rows, 'fps'))} mit Restart, ${fixed(min(rows, 'fpsNoRestart'))} ohne`);
console.log(`fps min 1 s: ${fixed(min(seconds, 'fps'))} mit Restart, ${fixed(min(seconds, 'fpsNoRestart'))} ohne; mean ${fixed(rate(seconds, true))}`);
console.log(`longest frame ms: ${fixed(max(seconds, 'longestAll'))} mit Restart, ${fixed(max(seconds, 'longest'))} ohne; restarts ${max(rows, 'loop') - 1}`);
console.log(`samples ${rows.length}, not visible ${rows.filter((r) => r.visibility !== 'visible').length}, hidden seconds ${seconds.filter((s) => s.hidden).length}, covered ${fixed(seconds.reduce((n, s) => n + s.ms, 0) / 1000)} of ${rows.at(-1).seconds} s`);
if (rows.at(-1).seconds > 420) {
  const early = rows.filter((r) => r.seconds > 300 && r.seconds <= 440);
  const late = rows.filter((r) => r.seconds > rows.at(-1).seconds - 140);
  for (const [name, stat] of [['mean', mean], ['min', min]]) {
    const growth = stat(late, 'heapMB') / stat(early, 'heapMB');
    console.log(`heap ${name} minute 5 -> end: ${fixed(stat(early, 'heapMB'))} -> ${fixed(stat(late, 'heapMB'))} MB (${fixed((growth - 1) * 100)} %)${growth > HEAP_LIMIT ? ' VERDAECHTIG' : ''}`);
  }
}
console.log(`errors ${errors.length}`);
