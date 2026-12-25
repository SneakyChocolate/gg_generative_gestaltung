// Three-sensor trail following after Jones 2010 (sensor angle, sensor offset, rotation) and
// Sebastian Lague, Coding Adventure: Ant and Slime Simulations (2021).
// Seek, arrival and wander after Reynolds 1999, Steering Behaviors For Autonomous Characters.

import { sampleWeighted } from './field.js'

const SPEED_SCOUT = 2
const EPSILON = 1e-4
const TWO_PI = 2 * Math.PI
const OBSTACLE_MARGIN = 10
const ARRIVAL_DISTANCE = 60
const SLOWEST_ARRIVAL = 0.3

const wrapAngle = (angle) => angle - TWO_PI * Math.round(angle / TWO_PI)
const angleBetween = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export const speedOf = (agents, i, params) => agents.gSpeed[i] * (agents.job[i] === SPEED_SCOUT ? params.speedScoutBoost : 1)

const arrival = (dx, dy) => Math.min(Math.max(Math.hypot(dx, dy) / ARRIVAL_DISTANCE, SLOWEST_ARRIVAL), 1)

function senseAt(field, x, y, angle, distance, weights) {
  return sampleWeighted(field, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, weights[0], weights[1], weights[2])
}

export function moveAgents(sim, dt) {
  const { agents, field, rng, params, target } = sim
  const { SA, SO, TURN, SEEK_TURN, DRUNK_K } = params
  const half = params.worldSize / 2
  const maxSeekTurn = SEEK_TURN * dt

  for (let i = 0; i < agents.count; i++) {
    if (agents.inside[i]) continue
    let x = agents.x[i]
    let y = agents.y[i]
    let h = agents.heading[i]
    const weights = params.weights[agents.carrying[i]]

    const left = senseAt(field, x, y, h + SA, SO, weights)
    const center = senseAt(field, x, y, h, SO, weights)
    const right = senseAt(field, x, y, h - SA, SO, weights)
    h += (TURN * dt * (left - right)) / (left + center + right + EPSILON)

    h += DRUNK_K * agents.gDrunk[i] * Math.sqrt(dt) * rng.gauss()

    if (target.active[i]) {
      const toTarget = Math.atan2(target.y[i] - y, target.x[i] - x)
      const delta = Math.atan2(Math.sin(toTarget - h), Math.cos(toTarget - h))
      h += Math.min(Math.max(delta, -maxSeekTurn), maxSeekTurn)
    }

    const v = speedOf(agents, i, params) * (target.arriving[i] ? arrival(target.x[i] - x, target.y[i] - y) : 1) * (sim.grid?.pace[i] ?? 1)
    x += Math.cos(h) * v * dt
    y += Math.sin(h) * v * dt
    agents.odometer[i] += v * dt

    for (const obstacle of params.obstacles) {
      const dx = x - obstacle.x
      const dy = y - obstacle.y
      const clearance = obstacle.r + OBSTACLE_MARGIN
      if (dx * dx + dy * dy >= clearance * clearance) continue
      const normal = Math.atan2(dy, dx)
      x = obstacle.x + Math.cos(normal) * clearance
      y = obstacle.y + Math.sin(normal) * clearance
      const tangent = normal + Math.PI / 2
      h = angleBetween(tangent, h) <= angleBetween(tangent - Math.PI, h) ? tangent : tangent - Math.PI
    }

    if (x < -half || x > half) {
      h = Math.PI - h
      x = Math.min(Math.max(x, -half), half)
    }
    if (y < -half || y > half) {
      h = -h
      y = Math.min(Math.max(y, -half), half)
    }

    agents.x[i] = x
    agents.y[i] = y
    agents.heading[i] = wrapAngle(h)
  }
}
