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

function lineMean(field, angle, length, channel) {
  let sum = 0
  for (let k = 0; k <= 60; k++) {
    const distance = (length * k) / 60
    sum += sample(field, Math.cos(angle) * distance, Math.sin(angle) * distance, channel)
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
    whiteToFood += lineMean(sim.field, angleOf(pallet), length, WHITE)
    whiteToNothing += lineMean(sim.field, emptyAngle, length, WHITE)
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
  sim.agents.spawn({ x: pallet.x, y: pallet.y, job: VISION_SCOUT, gSight: 400, tSinceSource: 100 })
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
