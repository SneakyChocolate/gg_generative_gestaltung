import { test } from 'node:test'
import assert from 'node:assert/strict'
import { worldOf, describeWorld, WORLD_RANGES } from './world.js'
import { PARAMS } from './params.js'

const seeds = Array.from({ length: 200 }, (_, i) => i + 1)

test('same seed gives the same world', () => {
  for (const seed of seeds) assert.deepEqual(worldOf(seed, PARAMS.s2), worldOf(seed, PARAMS.s2))
  assert.notDeepEqual(worldOf(1, PARAMS.s2), worldOf(2, PARAMS.s2))
})

test('drawn values stay in range and leave the preset untouched', () => {
  const preset = structuredClone(PARAMS.s2)
  for (const seed of seeds) {
    const world = worldOf(seed, PARAMS.s2)
    assert.ok(Number.isInteger(world.foodFar))
    for (const [key, [low, high]] of Object.entries(WORLD_RANGES)) assert.ok(world[key] >= low && world[key] <= high)
  }
  assert.deepEqual(PARAMS.s2, preset)
})

test('the line names extremes and has a fallback', () => {
  assert.equal(describeWorld({ foodFar: 40, NIGHT_FRACTION: 0.5, C1: 0.3 }), 'karges Jahr, lange Nächte')
  assert.equal(describeWorld({ foodFar: 55, NIGHT_FRACTION: 0.35, C1: 0.3 }), 'ein gewöhnliches Jahr')
})
