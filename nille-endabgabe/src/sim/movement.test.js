import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSim } from './sim.js'
import { PARAMS } from './params.js'
import { deposit } from './field.js'
import { moveAgents } from './movement.js'

const DT = 1 / 30
const WITHOUT_LIFE_CYCLE = { DAY_SECONDS: Infinity, C0: 0, C1: 0, C2: 0, MAX_AGE_DAYS: Infinity, E_REPRO: Infinity }

function emptySim(overrides = {}) {
  return createSim({ ...PARAMS.s2, startCount: 0, weights: [[1, 1, 1], [1, 1, 1]], ...overrides }, 1)
}

function spread(agents) {
  let meanX = 0
  let meanY = 0
  for (let i = 0; i < agents.count; i++) {
    meanX += agents.x[i] / agents.count
    meanY += agents.y[i] / agents.count
  }
  let sum = 0
  for (let i = 0; i < agents.count; i++) sum += (agents.x[i] - meanX) ** 2 + (agents.y[i] - meanY) ** 2
  return sum / agents.count
}

test('sober agent without field or target walks exactly straight', () => {
  const sim = emptySim()
  sim.agents.spawn({ heading: 0.3, gSpeed: 80, gDrunk: 0 })
  const heading = sim.agents.heading[0]
  for (let t = 0; t < 300; t++) moveAgents(sim, DT)
  assert.equal(sim.agents.heading[0], heading)
  assert.ok(Math.abs(sim.agents.y[0] / sim.agents.x[0] - Math.tan(0.3)) < 1e-5)
  assert.ok(Math.abs(sim.agents.odometer[0] - 800) < 0.01)
})

test('trail on the right turns the agent right within one second', () => {
  const sim = emptySim()
  for (let x = 0; x <= 600; x += 10) {
    for (let y = -100; y <= -20; y += 10) deposit(sim.field, x, y, 0, 0.5)
  }
  sim.agents.spawn({ heading: 0, gSpeed: 60, gDrunk: 0 })
  for (let t = 0; t < 30; t++) moveAgents(sim, DT)
  assert.ok(sim.agents.heading[0] < -0.1, `heading ${sim.agents.heading[0]}`)
})

test('no agent leaves the world in 10000 ticks', () => {
  const sim = createSim({ ...PARAMS.s2, fieldN: 64, ...WITHOUT_LIFE_CYCLE }, 3)
  const half = sim.params.worldSize / 2
  let outside = 0
  let maxDistance = 0
  for (let t = 0; t < 10000; t++) {
    sim.step()
    for (let i = 0; i < sim.agents.count; i++) {
      if (Math.abs(sim.agents.x[i]) > half || Math.abs(sim.agents.y[i]) > half) outside++
      maxDistance = Math.max(maxDistance, Math.abs(sim.agents.x[i]), Math.abs(sim.agents.y[i]))
    }
  }
  assert.equal(outside, 0)
  assert.equal(maxDistance, half)
})

test('higher drunkenness spreads end positions further', () => {
  const spreadFor = (gDrunk) => {
    const sim = emptySim()
    for (let i = 0; i < 200; i++) sim.agents.spawn({ heading: 0, gSpeed: 80, gDrunk })
    for (let t = 0; t < 30; t++) moveAgents(sim, DT)
    return spread(sim.agents)
  }
  const sober = spreadFor(1)
  const drunk = spreadFor(3.5)
  assert.ok(drunk > 2 * sober, `spread ${sober} vs ${drunk}`)
})

const RING_OF_ROCKS = Array.from({ length: 8 }, (_, k) => ({ x: 450 * Math.cos(k * Math.PI / 4), y: 450 * Math.sin(k * Math.PI / 4), r: 80 }))

test('no agent is ever inside an obstacle in 10000 ticks', () => {
  const sim = createSim({ ...PARAMS.s3, fieldN: 64, obstacles: RING_OF_ROCKS, ...WITHOUT_LIFE_CYCLE }, 3)
  let inside = 0
  let touching = 0
  for (let t = 0; t < 10000; t++) {
    sim.step()
    for (let i = 0; i < sim.agents.count; i++) {
      for (const { x, y, r } of RING_OF_ROCKS) {
        const distance = Math.hypot(sim.agents.x[i] - x, sim.agents.y[i] - y)
        if (distance < r) inside++
        if (distance < r + 10.01) touching++
      }
    }
  }
  assert.equal(inside, 0)
  assert.ok(touching > 1000, `touching ${touching}`)
})

test('agent walking head-on into an obstacle comes out behind it', () => {
  const rock = { x: 300, y: 0, r: 100 }
  const sim = emptySim({ obstacles: [rock] })
  sim.agents.spawn({ heading: 0, gSpeed: 80, gDrunk: 0 })
  sim.target.active[0] = 1
  sim.target.x[0] = 700
  sim.target.y[0] = 0
  let touched = false
  for (let t = 0; t < 300; t++) {
    moveAgents(sim, DT)
    const distance = Math.hypot(sim.agents.x[0] - rock.x, sim.agents.y[0] - rock.y)
    assert.ok(distance >= rock.r, `inside at tick ${t}`)
    touched ||= distance < rock.r + 10.01
  }
  assert.ok(touched)
  assert.ok(sim.agents.x[0] > rock.x + rock.r, `x ${sim.agents.x[0]}`)
})
