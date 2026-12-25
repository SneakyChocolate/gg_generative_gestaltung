import { createRng } from './rng.js'

const WORLD_STREAM = 0x3017d

export const WORLD_RANGES = {
  foodFar: [40, 70],
  NIGHT_FRACTION: [0.2, 0.5],
  C1: [0.2, 0.4],
}

export function worldOf(seed, params) {
  const rng = createRng(seed ^ WORLD_STREAM)
  const [fewest, most] = WORLD_RANGES.foodFar
  return {
    ...params,
    foodFar: fewest + rng.int(most - fewest + 1),
    NIGHT_FRACTION: rng.range(...WORLD_RANGES.NIGHT_FRACTION),
    C1: rng.range(...WORLD_RANGES.C1),
  }
}

const WORDS = {
  foodFar: ['karges Jahr', 'reiches Jahr'],
  NIGHT_FRACTION: ['kurze Nächte', 'lange Nächte'],
  C1: ['leichte Wege', 'mühsame Wege'],
}

export function describeWorld(params) {
  const words = Object.entries(WORDS).flatMap(([key, [little, much]]) => {
    const [low, high] = WORLD_RANGES[key]
    const position = (params[key] - low) / (high - low)
    if (position < 1 / 3) return [little]
    return position > 2 / 3 ? [much] : []
  })
  return words.join(', ') || 'ein gewöhnliches Jahr'
}
