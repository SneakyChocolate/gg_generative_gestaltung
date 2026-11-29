// JS side of the Zig/wasm bridge (ABI v2).
// All simulation state lives in wasm; these are read-only views for rendering.

const WASM_URL = new URL('./zig/zig-out/bin/sim.wasm', import.meta.url);

// Keep in sync with sim.zig / zig-implementation.md.
export const RENDER_STRIDE = 8;
export const EVENT_STRIDE = 6;

let modulePromise;

async function instantiate() {
  const response = await fetch(WASM_URL);
  if (!response.ok) throw new Error(`Loading ${WASM_URL} failed: ${response.status}`);

  // instantiateStreaming needs application/wasm; fall back for simple servers.
  if (response.headers.get('content-type')?.includes('application/wasm')) {
    return (await WebAssembly.instantiateStreaming(response, {})).instance;
  }
  return (await WebAssembly.instantiate(await response.arrayBuffer(), {})).instance;
}

/** Raw exports, if you want to call Zig functions directly. */
export async function loadZig() {
  modulePromise ??= instantiate();
  return (await modulePromise).exports;
}

export class ZigSimulation {
  static async create(options = {}) {
    const sim = new ZigSimulation(await loadZig());
    sim.reset(options);
    return sim;
  }

  constructor(api) {
    this.api = api;
    this.count = 0;
    this.views = {};
  }

  reset({ seed = 1, prey = 500, predators = 3 } = {}) {
    this.seed = seed;
    this.prey = prey;
    this.predators = predators;
    this.api.reset(seed >>> 0, prey >>> 0, predators >>> 0);
    this.count = this.api.render_count();
    this.views = {};
    return this;
  }

  /** Accumulates dt and runs up to four fixed 1/60 s ticks. */
  step(dt) {
    this.api.step(dt);
  }

  /** Runs exactly n ticks, useful for fast-forwarding training. */
  stepMany(n, dt = 1 / 60) {
    this.api.stepMany(n >>> 0, dt);
  }

  _view(key, ptr, Type, length) {
    const buffer = this.api.memory.buffer;
    let view = this.views[key];
    if (!view || view.buffer !== buffer || view.length !== length) {
      view = new Type(buffer, ptr, length);
      this.views[key] = view;
    }
    return view;
  }

  /** Float32Array rows: x,y,z, dirX,dirY,dirZ, energy01, kind. */
  get render() {
    return this._view('render', this.api.render_ptr(), Float32Array, this.count * this.api.render_stride());
  }

  /** Uint32Array with one id per rendered agent. */
  get ids() {
    return this._view('ids', this.api.ids_ptr(), Uint32Array, this.count);
  }

  /** Float32Array: time, generation, deaths, births, best, avgEnergy, preyAlive, eats. */
  get stats() {
    return this._view('stats', this.api.stats_ptr(), Float32Array, this.api.stats_stride());
  }

  /** Float32Array rows: type, id, x, y, z, parentId (last tick only). */
  get events() {
    const count = this.api.event_count();
    return this._view('events', this.api.event_ptr(), Float32Array, count * this.api.event_stride());
  }
}
