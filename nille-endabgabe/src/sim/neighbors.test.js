import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSim } from './sim.js'
import { PARAMS } from './params.js'
import { keepApart } from './neighbors.js'
import { moveAgents } from './movement.js'

const DT = 1 / 30
const walker = (overrides) => ({ gSpeed: 90, gDrunk: 0, gSize: 1, gSight: 400, energy: 60, maxAge: 1e9, ...overrides })

function emptySim() {
  const sim = createSim({ ...PARAMS.s2, startCount: 0 }, 1)
  for (const pallet of sim.food) pallet.x = pallet.y = 1900
  return sim
}

test('two ants meeting head-on pass each other without touching', () => {
  const sim = emptySim()
  sim.agents.spawn(walker({ x: 900, y: 0, heading: 0 }))
  sim.agents.spawn(walker({ x: 1100, y: 0, heading: Math.PI }))
  let closest = Infinity
  for (let t = 0; t < 60; t++) {
    keepApart(sim, DT)
    moveAgents(sim, DT)
    closest = Math.min(closest, Math.hypot(sim.agents.x[0] - sim.agents.x[1], sim.agents.y[0] - sim.agents.y[1]))
  }
  assert.ok(sim.agents.x[0] > sim.agents.x[1], 'did not pass')
  assert.ok(closest > 9, `closest ${closest}`)
})

test('ants on the same spot are separated', () => {
  const sim = emptySim()
  for (let k = 0; k < 2; k++) sim.agents.spawn(walker({ x: 1000, y: 0 }))
  for (let t = 0; t < 30; t++) keepApart(sim, DT)
  const distance = Math.hypot(sim.agents.x[0] - sim.agents.x[1], sim.agents.y[0] - sim.agents.y[1])
  assert.ok(distance > 12, `distance ${distance}`)
})

test('ants inside the nest are neither moved nor in the way', () => {
  const sim = emptySim()
  sim.agents.spawn(walker({ x: 1000, y: 0, inside: 1 }))
  sim.agents.spawn(walker({ x: 1005, y: 0 }))
  keepApart(sim, DT)
  assert.equal(sim.agents.x[0], 1000)
  assert.equal(sim.agents.x[1], 1005)
})

test('a fast ant queues behind a slow one instead of walking through it', () => {
  const sim = emptySim()
  sim.agents.spawn(walker({ x: 900, y: 0, gSpeed: 120 }))
  sim.agents.spawn(walker({ x: 940, y: 0, gSpeed: 60 }))
  let closest = Infinity
  for (let t = 0; t < 150; t++) {
    keepApart(sim, DT)
    moveAgents(sim, DT)
    closest = Math.min(closest, Math.hypot(sim.agents.x[0] - sim.agents.x[1], sim.agents.y[0] - sim.agents.y[1]))
  }
  assert.ok(closest > 14, `closest ${closest}`)
})
