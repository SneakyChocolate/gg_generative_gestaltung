import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng } from './rng.js'

const draw = (rng, n) => Array.from({ length: n }, () => rng())

test('same seed gives identical sequence, different seed does not', () => {
  assert.deepEqual(draw(createRng(1234), 1000), draw(createRng(1234), 1000))
  assert.notDeepEqual(draw(createRng(1234), 1000), draw(createRng(1235), 1000))
})

test('gauss has mean 0 and standard deviation 1', () => {
  const rng = createRng(42)
  const samples = Array.from({ length: 10000 }, () => rng.gauss())
  const mean = samples.reduce((sum, z) => sum + z, 0) / samples.length
  const variance = samples.reduce((sum, z) => sum + (z - mean) ** 2, 0) / samples.length
  assert.ok(Math.abs(mean) <= 0.05, `mean ${mean}`)
  assert.ok(Math.abs(Math.sqrt(variance) - 1) <= 0.05, `std ${Math.sqrt(variance)}`)
})
