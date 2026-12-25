import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { createSim } from './sim.js'
import { PARAMS } from './params.js'
import { sample } from './field.js'
import { forage } from './food.js'

const DT = 1 / 30
const WHITE = 1
const VISION_SCOUT = 1
const WITHOUT_LIFE_CYCLE = { DAY_SECONDS: Infinity, C0: 0, C1: 0, C2: 0, MAX_AGE_DAYS: Infinity, E_REPRO: Infinity }

const angleOf = (point) => Math.atan2(point.y, point.x)
const angleBetween = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

function lineMean(field, from, to, channel) {
  let sum = 0
  for (let k = 0; k <= 60; k++) {
    sum += sample(field, from.x + ((to.x - from.x) * k) / 60, from.y + ((to.y - from.y) * k) / 60, channel)
  }
  return sum / 61
}

function emptiestDirection(food) {
  let best = 0
  let bestGap = -1
  for (let k = 0; k < 72; k++) {
    const angle = (k * Math.PI) / 36
    const gap = Math.min(...food.map((pallet) => angleBetween(angleOf(pallet), angle)))
    if (gap > bestGap) {
      bestGap = gap
      best = angle
    }
  }
  return best
}

function nearestFullPallet(sim) {
  const distanceToNest = (pallet) => Math.hypot(pallet.x - sim.nest.x, pallet.y - sim.nest.y)
  return sim.food.filter((pallet) => pallet.amount > 0).sort((a, b) => distanceToNest(a) - distanceToNest(b))[0]
}

const entranceFacing = ({ entrances }, point) => entrances.reduce((best, entrance) =>
  (Math.hypot(entrance.x - point.x, entrance.y - point.y) < Math.hypot(best.x - point.x, best.y - point.y) ? entrance : best))

let run

before(() => {
  const sim = createSim({ ...PARAMS.s2, ...WITHOUT_LIFE_CYCLE }, 1)
  const emptyAngle = emptiestDirection(sim.food)
  let whiteToFood = 0
  let whiteToNothing = 0
  for (let second = 0; second < 60; second++) {
    sim.stepMany(30)
    const pallet = nearestFullPallet(sim)
    const length = Math.hypot(pallet.x, pallet.y)
    const nothing = { x: length * Math.cos(emptyAngle), y: length * Math.sin(emptyAngle) }
    whiteToFood += lineMean(sim.field, entranceFacing(sim.nest, pallet), pallet, WHITE)
    whiteToNothing += lineMean(sim.field, entranceFacing(sim.nest, nothing), nothing, WHITE)
  }
  run = { sim, whiteToFood, whiteToNothing }
})

test('after 60 s food has arrived in the nest', () => {
  assert.ok(run.sim.nest.stock > 0, `stock ${run.sim.nest.stock}`)
})

test('white trail towards the nearest pallet is at least 3x stronger than towards nothing', () => {
  const ratio = run.whiteToFood / run.whiteToNothing
  assert.ok(ratio >= 3, `ratio ${ratio}`)
})

function scoutAtPallet(scoutsCarry) {
  const sim = createSim({ ...PARAMS.s2, startCount: 0, scoutsCarry }, 1)
  const pallet = sim.food[0]
  sim.agents.spawn({ x: pallet.x, y: pallet.y, job: VISION_SCOUT, gSight: 400, gSize: 1, tSinceSource: 100 })
  forage(sim, DT)
  return { sim, pallet }
}

test('scouts mark food green by default and carry it when scoutsCarry is set', () => {
  const marking = scoutAtPallet(false)
  assert.equal(marking.sim.agents.carrying[0], 0)
  assert.equal(marking.pallet.amount, PARAMS.s2.palletAmount - 1)
  assert.ok(sample(marking.sim.field, marking.pallet.x, marking.pallet.y, 2) > 0)

  const carrying = scoutAtPallet(true)
  assert.equal(carrying.sim.agents.carrying[0], 1)
})

test('an empty pallet is full again after RESPAWN_MAX seconds, far ones at a new place, the near one in place', () => {
  const sim = createSim({ ...PARAMS.s2, startCount: 0 }, 1)
  const [near, far] = sim.food
  const nearBefore = { x: near.x, y: near.y }
  const farBefore = { x: far.x, y: far.y }
  near.amount = 0
  far.amount = 0
  sim.stepMany(PARAMS.s2.RESPAWN_MIN * 30 - 1)
  assert.equal(far.amount, 0)
  sim.stepMany((PARAMS.s2.RESPAWN_MAX - PARAMS.s2.RESPAWN_MIN) * 30 + 2)
  assert.equal(near.amount, PARAMS.s2.palletAmount)
  assert.equal(far.amount, PARAMS.s2.palletAmount)
  assert.deepEqual({ x: near.x, y: near.y }, nearBefore)
  assert.notDeepEqual({ x: far.x, y: far.y }, farBefore)
  assert.ok(Math.hypot(far.x - sim.nest.x, far.y - sim.nest.y) > 900)
})

const PORTER = 0

for (const gSpeed of [60, 120]) {
  test(`a carrier with speed ${gSpeed} enters through an entrance from any direction and delivers its whole load`, () => {
    for (let k = 0; k < 24; k++) {
      const angle = (k * Math.PI) / 12
      const sim = createSim({ ...PARAMS.s2, ...WITHOUT_LIFE_CYCLE, startCount: 0 }, 1)
      sim.agents.spawn({ x: 700 * Math.cos(angle), y: 700 * Math.sin(angle), heading: angle, job: PORTER, gSpeed, gSight: 400, gDrunk: 3.5, gSize: 1.2, carrying: 1, load: 1.2, energy: 60, maxAge: 1e9 })
      let ticks = 0
      while (sim.agents.carrying[0] && ticks < 1200) {
        sim.step()
        ticks++
      }
      assert.equal(sim.agents.inside[0], 1, `direction ${k}, ${ticks} ticks`)
      assert.ok(Math.abs(sim.nest.stock - 1.2) < 1e-6)
      assert.equal(sim.agents.load[0], 0)
    }
  })
}

test('a large porter takes more than a small one and no food is created', () => {
  const loadOf = (gSize) => {
    const sim = createSim({ ...PARAMS.s2, startCount: 0 }, 1)
    const pallet = sim.food[0]
    sim.agents.spawn({ x: pallet.x, y: pallet.y, job: PORTER, gSight: 400, gSize, energy: 64 })
    const before = pallet.amount
    sim.agents.energy[0] = PARAMS.s2.E_REPRO - 0.1
    forage(sim, DT)
    const eaten = sim.agents.energy[0] > PARAMS.s2.E_REPRO ? gSize : 0
    assert.ok(Math.abs(before - pallet.amount - eaten - sim.agents.load[0]) < 1e-5)
    return sim.agents.load[0]
  }
  assert.ok(loadOf(1.2) > loadOf(0.8))
})
