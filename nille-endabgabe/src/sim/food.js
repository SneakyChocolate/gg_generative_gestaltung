// Direction-coded trails (deposit strength falls with time since the last source) after
// Sebastian Lague, Coding Adventure: Ant and Slime Simulations (2021)
// Carrying and satiated ants head straight home by path integration after Müller & Wehner 1988,
// Path integration in desert ants, Cataglyphis fortis, PNAS 85(14)

import { deposit } from './field.js'

const PORTER = 0
const VISION_SCOUT = 1
const SEARCH_TRAIL = 0
const HOME_TRAIL = 1
const FOOD_MARK = 2
const NEAR_PALLET_DISTANCE = 600
const FAR_PALLET_MIN_DISTANCE = 900
const CONTACT_DISTANCE = 30
const ENTRY_DISTANCE = 17
const SECONDS_TO_COME_OUT = 0.5

function farPosition(rng, params, nest) {
  const half = params.worldSize / 2
  for (;;) {
    const x = rng.range(-half, half)
    const y = rng.range(-half, half)
    const clearOfObstacles = params.obstacles.every((obstacle) => Math.hypot(x - obstacle.x, y - obstacle.y) > obstacle.r + CONTACT_DISTANCE)
    if (Math.hypot(x - nest.x, y - nest.y) > FAR_PALLET_MIN_DISTANCE && clearOfObstacles) return { x, y }
  }
}

export function createFood(rng, params, nest) {
  const angle = rng.range(0, 2 * Math.PI)
  const food = [{
    x: nest.x + NEAR_PALLET_DISTANCE * Math.cos(angle),
    y: nest.y + NEAR_PALLET_DISTANCE * Math.sin(angle),
    amount: params.palletAmount,
    respawnAt: null,
  }]
  while (food.length < 1 + params.foodFar) {
    food.push({ ...farPosition(rng, params, nest), amount: params.palletAmount, respawnAt: null })
  }
  return food
}

function regrowFood(sim, time) {
  const { food, rng, params, nest } = sim
  for (let k = 0; k < food.length; k++) {
    const pallet = food[k]
    if (pallet.amount > 0) continue
    if (pallet.respawnAt === null) {
      pallet.respawnAt = time + rng.range(params.RESPAWN_MIN, params.RESPAWN_MAX)
    } else if (time >= pallet.respawnAt) {
      const isNearPallet = k === 0
      if (!isNearPallet) Object.assign(pallet, farPosition(rng, params, nest))
      pallet.amount = params.palletAmount
      pallet.respawnAt = null
    }
  }
}

function nearestPallet(food, x, y, maxDistance) {
  let nearest = null
  let nearestDistance = maxDistance
  for (const pallet of food) {
    if (pallet.amount <= 0) continue
    const dx = pallet.x - x
    const dy = pallet.y - y
    if (Math.abs(dx) > nearestDistance || Math.abs(dy) > nearestDistance) continue
    const distance = Math.sqrt(dx * dx + dy * dy)
    if (distance < nearestDistance) {
      nearest = pallet
      nearestDistance = distance
    }
  }
  return nearest
}

function nearestEntrance({ entrances }, x, y) {
  let nearest = null
  let nearestSquared = Infinity
  for (const entrance of entrances) {
    const squared = (entrance.x - x) ** 2 + (entrance.y - y) ** 2
    if (squared < nearestSquared) {
      nearest = entrance
      nearestSquared = squared
    }
  }
  return nearest
}

function deliver({ agents, nest }, i) {
  nest.stock += agents.load[i]
  agents.carrying[i] = agents.load[i] = 0
}

function rest(sim, i, dt) {
  const { agents, params, rng, nest, target } = sim
  target.active[i] = agents.tSinceSource[i] = 0
  if (sim.clock.isNight || agents.energy[i] >= params.E_REPRO || rng() > dt / SECONDS_TO_COME_OUT) return
  agents.inside[i] = 0
  agents.heading[i] = Math.atan2(agents.y[i] - nest.y, agents.x[i] - nest.x) + 0.6 * rng.gauss()
}

export function forage(sim, dt) {
  const { agents, food, nest, field, params, target } = sim
  const night = sim.clock.isNight
  regrowFood(sim, sim.clock.tick * dt)
  for (let i = 0; i < agents.count; i++) {
    if (agents.inside[i]) {
      rest(sim, i, dt)
      continue
    }
    agents.tSinceSource[i] += dt
    const x = agents.x[i]
    const y = agents.y[i]
    const canCarry = agents.job[i] === PORTER || params.scoutsCarry
    const sight = agents.gSight[i] * (agents.job[i] === VISION_SCOUT ? params.visionScoutBoost : 1)
    const hungry = agents.energy[i] <= params.E_MAX - params.FOOD_ENERGY
    const nestDistance = Math.hypot(nest.x - x, nest.y - y)
    const home = nearestEntrance(nest, x, y) ?? nest
    const atDoor = home !== nest && Math.hypot(home.x - x, home.y - y) < ENTRY_DISTANCE
    let seek = null

    if (agents.carrying[i]) {
      if (home === nest && nestDistance < nest.radius) {
        deliver(sim, i)
        agents.heading[i] += Math.PI
        agents.tSinceSource[i] = 0
      } else {
        seek = home
      }
    } else if (agents.energy[i] >= params.E_REPRO) {
      seek = home
    } else if (!night && (canCarry || hungry)) {
      const pallet = nearestPallet(food, x, y, sight)
      if (pallet && Math.hypot(pallet.x - x, pallet.y - y) < CONTACT_DISTANCE) {
        if (hungry) {
          pallet.amount -= Math.min(pallet.amount, agents.gSize[i] ** params.LOAD_EXPONENT)
          agents.energy[i] = Math.min(params.E_MAX, agents.energy[i] + params.FOOD_ENERGY * agents.gSize[i] ** params.LOAD_EXPONENT)
        }
        if (!canCarry) {
          deposit(field, x, y, FOOD_MARK, 1)
        } else if (pallet.amount > 0) {
          agents.load[i] = Math.min(pallet.amount, agents.gSize[i] ** params.LOAD_EXPONENT)
          pallet.amount -= agents.load[i]
          agents.carrying[i] = 1
          agents.heading[i] += Math.PI
        }
        agents.tSinceSource[i] = 0
      } else {
        seek = pallet
      }
    }

    if (night && nestDistance < sight) seek = home
    if (seek === home && atDoor) {
      deliver(sim, i)
      agents.inside[i] = 1
      seek = null
    }
    target.active[i] = seek ? 1 : 0
    target.arriving[i] = seek === home && home !== nest ? 1 : 0
    if (seek) {
      target.x[i] = seek.x
      target.y[i] = seek.y
    }

    if (!night) {
      const strength = params.A0 * dt * Math.exp(-agents.tSinceSource[i] / params.tauSrc)
      deposit(field, x, y, agents.carrying[i] ? HOME_TRAIL : SEARCH_TRAIL, strength)
    }
  }
}
