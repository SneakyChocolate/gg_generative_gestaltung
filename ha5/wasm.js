// JS side of the Zig/wasm bridge (ABI v3).
// All simulation state lives in wasm; these are read-only views for rendering.

import { elites as trainedElites, meta as trainedMeta } from './zig/trained-genome.js';

const WASM_URL = new URL('./zig/zig-out/bin/sim.wasm', import.meta.url);

// Keep in sync with sim.zig / zig-implementation.md.
export const RENDER_STRIDE = 8;
export const EVENT_STRIDE = 6;

export { trainedMeta };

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
    this.prey = 0;
    this.predators = 0;
    this.trained = false;
    this.trainedFraction = 0;
    this.views = {};
  }

  /**
   * `trained: true` (the default) seeds the given fraction of prey from the
   * evolved elites in zig/trained-genome.js and keeps the rest random.
   * Pass `trained: false` for a fresh run from random genomes.
   */
  reset({ seed = 1, trained = true, trainedFraction = 0.2 } = {}) {
    this.seed = seed;
    this.trained = trained;
    this.trainedFraction = trainedFraction;

    if (trained) {
      // The asset is generated from sim.zig; reject stale ones after a rebuild.
      if (trainedMeta.version !== this.api.version()) {
        throw new Error(`trained-genome.js is ABI v${trainedMeta.version}, wasm is v${this.api.version()}`);
      }
      if (trainedMeta.preyCount !== this.api.prey_count() || trainedMeta.predatorCount !== this.api.predator_count()) {
        throw new Error(
          `trained-genome.js was trained for ${trainedMeta.preyCount} prey / ${trainedMeta.predatorCount} predators, ` +
          `but wasm uses ${this.api.prey_count()} / ${this.api.predator_count()}`,
        );
      }

      const needed = this.api.elite_count() * this.api.genome_len();
      if (trainedElites.length !== needed) {
        throw new Error(`trained-genome.js has ${trainedElites.length} weights, expected ${needed}`);
      }
      const input = new Float32Array(
        this.api.memory.buffer,
        this.api.genome_input_ptr(),
        needed,
      );
      input.set(trainedElites);
      this.api.reset_with_elites(seed >>> 0, trainedFraction);
    } else {
      this.api.reset(seed >>> 0);
    }

    // Population sizes come from Zig, never from JS defaults.
    this.prey = this.api.prey_count();
    this.predators = this.api.predator_count();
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

  /** Float32Array rows: the current elite genomes (for debugging/UI). */
  get elites() {
    const len = this.api.elite_count() * this.api.genome_len();
    return this._view('elites', this.api.elite_ptr(), Float32Array, len);
  }
}
