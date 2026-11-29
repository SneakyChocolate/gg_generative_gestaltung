// JS side of the Zig/wasm bridge. The agent array lives in wasm memory, so
// `sim.agents` is a Float32Array view that can be read/written every frame.

const WASM_URL = new URL('./zig/zig-out/bin/sim.wasm', import.meta.url);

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
  static async create(count) {
    return new ZigSimulation(await loadZig(), count);
  }

  constructor(exports, count) {
    this.api = exports;
    this.count = count;
    this.stride = exports.agent_stride();
    this.ptr = exports.alloc_agents(count);
    if (this.ptr === 0) throw new Error(`Could not allocate ${count} agents`);
    this.view();
  }

  /** Float32Array [x, y, z, vx, vy, vz] per agent, backed by wasm memory. */
  view() {
    if (this.ptr === 0) throw new Error('Simulation has been disposed');
    if (this._view === undefined || this._view.buffer !== this.api.memory.buffer) {
      this._view = new Float32Array(this.api.memory.buffer, this.ptr, this.count * this.stride);
    }
    return this._view;
  }

  get agents() {
    return this.view();
  }

  /** Advance the simulation. `target` may be an array, typed array or Vector3. */
  step(dt, target = [0, 0, 0]) {
    if (this.ptr === 0) throw new Error('Simulation has been disposed');
    this.api.step(
      this.ptr,
      this.count,
      dt,
      target[0] ?? target.x ?? 0,
      target[1] ?? target.y ?? 0,
      target[2] ?? target.z ?? 0,
    );
  }

  dispose() {
    this.api.free_agents(this.ptr, this.count);
    this.ptr = 0;
    this._view = undefined;
  }
}
