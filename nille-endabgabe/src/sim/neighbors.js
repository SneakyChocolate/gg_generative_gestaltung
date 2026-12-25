// Ants keep apart by position correction after Müller et al. 2007, Position Based Dynamics;
// head-on encounters are solved by turning aside, after Dussutour et al. 2004, Nature 428

const REACH = 40
const BODY_LENGTH = 29
const BODY_WIDTH = 15
const TURN_ASIDE = 2.5
const QUEUE_DISTANCE = 32
const QUEUE_WIDTH = 11
const SLOWEST_QUEUE = 0.75
const LARGEST_PUSH = 2.8
const CARRIER_SHARE = 0.4
const SEARCHER_SHARE = 0.8
const FACING = -0.5
const ENTRANCE_FREE_ZONE = 50
const FOOD_FREE_ZONE = 45

function createGrid({ worldSize, capacity }) {
  const cells = Math.ceil(worldSize / REACH)
  return { cells, first: new Int32Array(cells * cells), next: new Int32Array(capacity), cosine: new Float32Array(capacity), sine: new Float32Array(capacity), pushX: new Float32Array(capacity), pushY: new Float32Array(capacity), turn: new Float32Array(capacity), pace: new Float32Array(capacity).fill(1) }
}

function fill({ cells, first, next, cosine, sine }, agents, half) {
  const cellOf = (value) => Math.min(Math.max(Math.floor((value + half) / REACH), 0), cells - 1)
  first.fill(-1)
  for (let i = agents.count - 1; i >= 0; i--) {
    if (agents.inside[i]) continue
    const cell = cellOf(agents.y[i]) * cells + cellOf(agents.x[i])
    next[i] = first[cell]
    first[cell] = i
    cosine[i] = Math.cos(agents.heading[i])
    sine[i] = Math.sin(agents.heading[i])
  }
  return cellOf
}

const isNear = (spots, x, y, distance) => spots.some((spot) => (spot.x - x) ** 2 + (spot.y - y) ** 2 < distance * distance)

export function keepApart(sim, dt) {
  const { agents, params, food, nest } = sim
  const grid = (sim.grid ??= createGrid(params))
  const { cells, first, next, cosine, sine, pushX, pushY, turn, pace } = grid
  const cellOf = fill(grid, agents, params.worldSize / 2)

  for (let i = 0; i < agents.count; i++) {
    pushX[i] = pushY[i] = turn[i] = 0
    pace[i] = 1
    if (agents.inside[i]) continue
    const x = agents.x[i]
    const y = agents.y[i]
    const cos = cosine[i]
    const sin = sine[i]
    const column = cellOf(x)
    const row = cellOf(y)
    let met = false
    for (let cy = Math.max(row - 1, 0); cy <= Math.min(row + 1, cells - 1); cy++) {
      for (let cx = Math.max(column - 1, 0); cx <= Math.min(column + 1, cells - 1); cx++) {
        for (let j = first[cy * cells + cx]; j >= 0; j = next[j]) {
          if (j === i) continue
          const dx = agents.x[j] - x
          const dy = agents.y[j] - y
          const squared = dx * dx + dy * dy
          if (squared > REACH * REACH) continue
          const along = dx * cos + dy * sin
          const across = dy * cos - dx * sin
          const facing = cosine[j] * cos + sine[j] * sin
          if (facing < FACING && along > 0 && Math.abs(across) < BODY_WIDTH) {
            turn[i] = TURN_ASIDE * dt
            met = true
          }
          if (facing > 0 && along > 0 && along < QUEUE_DISTANCE && Math.abs(across) < QUEUE_WIDTH) {
            pace[i] = Math.min(pace[i], Math.max(along / QUEUE_DISTANCE, SLOWEST_QUEUE))
          }
          const stretched = (along * along) / (BODY_LENGTH * BODY_LENGTH) + (across * across) / (BODY_WIDTH * BODY_WIDTH)
          if (stretched >= 1) continue
          met = true
          const depth = (1 - Math.sqrt(stretched)) * BODY_WIDTH
          const distance = Math.sqrt(squared)
          if (distance > 1e-3) {
            pushX[i] -= (dx / distance) * depth
            pushY[i] -= (dy / distance) * depth
          } else {
            const side = agents.id[i] < agents.id[j] ? depth : -depth
            pushX[i] -= sin * side
            pushY[i] += cos * side
          }
        }
      }
    }
    if (!met) continue
    if (isNear(nest.entrances, x, y, ENTRANCE_FREE_ZONE) || isNear(food, x, y, FOOD_FREE_ZONE)) {
      pushX[i] = pushY[i] = turn[i] = 0
      continue
    }
    const share = agents.carrying[i] ? CARRIER_SHARE : SEARCHER_SHARE
    const length = Math.hypot(pushX[i], pushY[i])
    const scale = length > 0 ? Math.min(share, LARGEST_PUSH / length) : 0
    pushX[i] *= scale
    pushY[i] *= scale
  }

  for (let i = 0; i < agents.count; i++) {
    if (agents.inside[i]) continue
    agents.odometer[i] += Math.max(pushX[i] * cosine[i] + pushY[i] * sine[i], -0.5)
    agents.x[i] += pushX[i]
    agents.y[i] += pushY[i]
    agents.heading[i] += turn[i]
  }
}
