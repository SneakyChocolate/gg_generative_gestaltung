import * as THREE from 'three'

const S = 30 / 4000
const STEP = 60
const MAX_STEPS = 24
const MIN_STEPS = 6
const START_DISTANCE = 300
const HEADINGS = 24
const TURNS = [-45, -30, -15, 0, 15, 30, 45].map(THREE.MathUtils.degToRad)
const TURN_PENALTY = 0.1
const FAINT = 0.02
const OBSTACLE_REACH = 1.4
const OBSTACLE_MARGIN = 40
const SMOOTHING_PASSES = 3

function strengthAt({ field, params }, x, y) {
  const { n, data } = field
  const cellOf = (value) => THREE.MathUtils.clamp(Math.floor((value / params.worldSize + 0.5) * n), 1, n - 2)
  const gx = cellOf(x)
  const gy = cellOf(y)
  let sum = 0
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cell = ((gy + dy) * n + gx + dx) * 3
      sum += Math.min(data[cell] + data[cell + 1], 1)
    }
  }
  return sum / 9
}

function trace(sim, obstacles, heading) {
  const { nest, food, params } = sim
  const limit = 0.45 * params.worldSize
  const open = (x, y) => Math.abs(x) < limit && Math.abs(y) < limit
    && obstacles.every((obstacle) => Math.hypot(x - obstacle.x, y - obstacle.y) > OBSTACLE_REACH * obstacle.r + OBSTACLE_MARGIN)
  let x = nest.x + START_DISTANCE * Math.cos(heading)
  let y = nest.y + START_DISTANCE * Math.sin(heading)
  const points = [[x, y]]
  let score = 0
  while (points.length < MAX_STEPS && !food.some((source) => source.amount > 0 && Math.hypot(source.x - x, source.y - y) < STEP)) {
    let best = null
    for (const turn of TURNS) {
      const next = heading + turn
      const nx = x + STEP * Math.cos(next)
      const ny = y + STEP * Math.sin(next)
      if (!open(nx, ny) || Math.hypot(nx - nest.x, ny - nest.y) <= Math.hypot(x - nest.x, y - nest.y)) continue
      const strength = strengthAt(sim, nx, ny)
      const value = strength * (1 - TURN_PENALTY * Math.abs(turn))
      if (!best || value > best.value) best = { x: nx, y: ny, heading: next, strength, value }
    }
    if (!best || best.strength < FAINT) break
    ;({ x, y, heading } = best)
    score += best.strength
    points.push([x, y])
  }
  return { points, score }
}

function towardsFood(sim) {
  const { nest, food } = sim
  const distance = (source) => Math.hypot(source.x - nest.x, source.y - nest.y)
  const target = food.filter((source) => source.amount > 0).sort((a, b) => distance(a) - distance(b))[0] ?? food[0]
  const length = Math.max(distance(target), START_DISTANCE + MIN_STEPS * STEP)
  const heading = Math.atan2(target.y - nest.y, target.x - nest.x)
  return Array.from({ length: Math.floor((length - START_DISTANCE) / STEP) + 1 }, (_, i) => [
    nest.x + (START_DISTANCE + i * STEP) * Math.cos(heading),
    nest.y + (START_DISTANCE + i * STEP) * Math.sin(heading),
  ])
}

export function traceRoad(sim, obstacles) {
  let best = { points: [], score: 0 }
  for (let k = 0; k < HEADINGS; k++) {
    const road = trace(sim, obstacles, k / HEADINGS * 2 * Math.PI)
    if (road.points.length >= MIN_STEPS && road.score > best.score) best = road
  }
  const points = best.points.length ? best.points : towardsFood(sim)
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
    for (let i = 1; i < points.length - 1; i++) {
      points[i] = [0, 1].map((axis) => (points[i - 1][axis] + 2 * points[i][axis] + points[i + 1][axis]) / 4)
    }
  }
  return new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x * S, 0, y * S)), false, 'centripetal')
}
