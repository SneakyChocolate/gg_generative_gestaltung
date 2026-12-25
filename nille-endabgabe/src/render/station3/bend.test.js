import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bendStep, createBend } from './bend.js'

test('the body comes to rest after a curve and swings past the middle once on the way', () => {
  const bend = createBend()
  for (let t = 0; t < 20; t++) bendStep(bend, 2, 0)
  assert.ok(bend.head > 0.1 && bend.yaw > 0.1)
  let lowest = 0
  for (let t = 0; t < 90; t++) {
    bendStep(bend, 0, 0)
    lowest = Math.min(lowest, bend.yaw)
  }
  assert.ok(lowest < -0.02, `lowest ${lowest}`)
  for (const angle of Object.values(bend)) assert.ok(Math.abs(angle) < 1e-3)
})

test('a sudden turn on the spot never bends the body beyond its limits', () => {
  const bend = createBend()
  for (let t = 0; t < 200; t++) {
    bendStep(bend, t % 9 < 4 ? 40 : -40, t % 5 < 2 ? 30 : -30)
    assert.ok(Math.abs(bend.head) <= 0.38 && Math.abs(bend.yaw) <= 0.45 && Math.abs(bend.pitch) <= 0.22)
  }
})
