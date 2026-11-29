// Headless smoke test: node zig/test.mjs (run after `zig build`).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const wasmPath = join(dirname(fileURLToPath(import.meta.url)), 'zig-out', 'bin', 'sim.wasm');
const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
const api = instance.exports;

function hashBytes(bytes) {
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function snapshot() {
  const count = api.render_count();
  const render = new Float32Array(api.memory.buffer, api.render_ptr(), count * api.render_stride());
  const ids = new Uint32Array(api.memory.buffer, api.ids_ptr(), count);
  const stats = new Float32Array(api.memory.buffer, api.stats_ptr(), api.stats_stride());
  const eventCount = api.event_count();
  const events = new Float32Array(
    api.memory.buffer,
    api.event_ptr(),
    eventCount * api.event_stride(),
  );

  const bytes = new Uint8Array(api.memory.buffer, render.byteOffset, render.byteLength);
  return { count, render, ids, stats, events, hash: hashBytes(bytes) };
}

function check(s) {
  const prey = api.prey_count();
  const predators = api.predator_count();
  const expected = prey + predators;
  assert.equal(s.count, expected, 'render count matches Zig population constants');
  assert.equal(s.render.length, expected * api.render_stride());
  assert.equal(s.ids.length, expected);
  assert.equal(s.stats[6], prey, 'prey population stays at the Zig constant');

  for (const v of s.render) assert.ok(Number.isFinite(v), 'finite render data');
  for (const v of s.stats) assert.ok(Number.isFinite(v), 'finite stats');
  for (const v of s.events) assert.ok(Number.isFinite(v), 'finite events');

  assert.equal(new Set(s.ids).size, expected, 'agent ids are unique');
  let outside = 0;
  for (let i = 0; i < s.count; i++) {
    const b = i * api.render_stride();
    const dirLen = Math.hypot(s.render[b + 3], s.render[b + 4], s.render[b + 5]);
    assert.ok(Math.abs(dirLen - 1) < 1e-3, 'direction is normalized');
    assert.ok(s.render[b + 7] === 0 || s.render[b + 7] === 1, 'kind is 0 or 1');
    assert.ok(s.render[b + 1] >= -15 - 1e-4, 'no agent below the floor');
    if (i < prey && Math.hypot(s.render[b], s.render[b + 1], s.render[b + 2]) > 100) outside++;
  }
  // Prey roam free inside radius 50; the drain is lethal by radius 100. They
  // may briefly overshoot 50 but must not accumulate past the lethal radius.
  assert.ok(outside < prey * 0.1, 'radial drain keeps prey inside the lethal radius');
}

function run(seed, ticks) {
  api.reset(seed);
  api.stepMany(ticks, 1 / 60);
  const s = snapshot();
  check(s);
  return s;
}

assert.equal(api.version(), 3);

const a = run(1234, 600);
const b = run(1234, 600);
assert.equal(a.hash, b.hash, 'same seed must be deterministic');

const c = run(4321, 600);
assert.notEqual(a.hash, c.hash, 'different seed should diverge');

// Elite import path: save elites from a run, load them into a new run, and
// check that reset_with_elites stays deterministic and well-formed.
api.reset(1234);
api.stepMany(600, 1 / 60);
const eliteLen = api.elite_count() * api.genome_len();
assert.equal(eliteLen, 8 * 267);
const elites = new Float32Array(api.memory.buffer, api.elite_ptr(), eliteLen);
for (const v of elites) assert.ok(Number.isFinite(v), 'finite elite weights');
const input = new Float32Array(api.memory.buffer, api.genome_input_ptr(), eliteLen);
input.set(elites);
api.reset_with_elites(4321, 0.2);
const seededA = snapshot();
check(seededA);
input.set(elites);
api.reset_with_elites(4321, 0.2);
const seededB = snapshot();
assert.equal(seededA.hash, seededB.hash, 'elite-seeded reset must be deterministic');

api.reset(1234);
const start = Date.now();
api.stepMany(6000, 1 / 60);
const elapsed = Date.now() - start;
const longRun = snapshot();
check(longRun);

console.log('wasm exports:', Object.keys(api).sort().join(', '));
console.log('population from Zig:', api.prey_count(), 'prey +', api.predator_count(), 'predators');
console.log('6000 ticks in', elapsed, 'ms');
console.log('stats after 100 s:', Array.from(longRun.stats).map(v => +v.toFixed(2)));
console.log('OK');
