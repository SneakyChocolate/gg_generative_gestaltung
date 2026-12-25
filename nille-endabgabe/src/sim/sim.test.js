import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSim, SIM_HZ } from './sim.js'
import { PARAMS } from './params.js'

function fnv1a(arrays) {
  let hash = 2166136261
  for (const array of arrays) {
    for (const byte of new Uint8Array(array.buffer, array.byteOffset, array.byteLength)) {
      hash ^= byte
      hash = Math.imul(hash, 16777619) >>> 0
    }
  }
  return hash
}

function stateHashAfter(seed, ticks) {
  const sim = createSim(PARAMS.s2, seed)
  sim.stepMany(ticks)
  const agentArrays = Object.values(sim.agents).filter((value) => ArrayBuffer.isView(value))
  return fnv1a([...agentArrays, sim.field.data])
}

test('same seed gives the same state after 3000 ticks, another seed does not', () => {
  const first = stateHashAfter(1, 3000)
  assert.equal(stateHashAfter(1, 3000), first)
  assert.notEqual(stateHashAfter(2, 3000), first)
})

test('after 3 days of ticks day is 3 and dawn happened exactly 3 times', () => {
  const sim = createSim({ ...PARAMS.s2, fieldN: 64 }, 1)
  const ticksPerDay = sim.params.DAY_SECONDS * SIM_HZ
  let dawns = 0
  for (let t = 0; t < 3 * ticksPerDay; t++) {
    const dayBefore = sim.clock.day
    sim.step()
    if (sim.clock.day !== dayBefore) dawns++
  }
  assert.equal(sim.clock.day, 3)
  assert.equal(dawns, 3)
  assert.equal(sim.clock.dayProgress, 0)
  assert.equal(sim.clock.isNight, false)
})

test('at night every agent outside with the nest in sight seeks an entrance and no pheromone is laid', () => {
  const sim = createSim({ ...PARAMS.s2, fieldN: 64 }, 1)
  while (!sim.clock.isNight) sim.step()
  sim.step()
  const { agents, nest, target } = sim
  let seekers = 0
  for (let i = 0; i < agents.count; i++) {
    if (agents.inside[i]) continue
    const nestInSight = Math.hypot(agents.x[i] - nest.x, agents.y[i] - nest.y) < agents.gSight[i]
    if (!nestInSight) continue
    assert.equal(target.active[i], 1)
    assert.ok(nest.entrances.some((entrance) => Math.fround(entrance.x) === target.x[i] && Math.fround(entrance.y) === target.y[i]))
    seekers++
  }
  assert.ok(seekers > 0, `seekers ${seekers} of ${agents.count}`)
  const fieldBefore = sim.field.data.reduce((sum, value) => sum + value, 0)
  sim.step()
  const fieldAfter = sim.field.data.reduce((sum, value) => sum + value, 0)
  assert.ok(fieldAfter < fieldBefore, `${fieldBefore} -> ${fieldAfter}`)
})
