import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAgents } from './agents.js'
import { createSim } from './sim.js'
import { PARAMS } from './params.js'

test('remove swaps the last agent into the freed index', () => {
  const agents = createAgents(10)
  agents.spawn({ x: 1, job: 0 })
  agents.spawn({ x: 2, job: 1 })
  agents.spawn({ x: 3, job: 2, carrying: 1 })
  agents.remove(0)
  assert.equal(agents.count, 2)
  assert.equal(agents.x[0], 3)
  assert.equal(agents.job[0], 2)
  assert.equal(agents.carrying[0], 1)
  assert.equal(agents.id[0], 2)
})

test('same seed and params give identical agent positions', () => {
  const a = createSim(PARAMS.s2, 1)
  const b = createSim(PARAMS.s2, 1)
  assert.equal(a.agents.count, 500)
  assert.deepEqual(a.agents.x, b.agents.x)
})

test('step and stepMany advance the clock', () => {
  const sim = createSim(PARAMS.s1, 7)
  sim.step()
  sim.stepMany(9)
  assert.equal(sim.clock.tick, 10)
})

test('reset with the same seed restores the start state', () => {
  const sim = createSim(PARAMS.s1, 7)
  const xAtStart = sim.agents.x.slice()
  sim.stepMany(5)
  sim.reset(7)
  assert.equal(sim.clock.tick, 0)
  assert.deepEqual(sim.agents.x, xAtStart)
})
