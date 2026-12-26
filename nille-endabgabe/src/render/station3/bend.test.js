import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bendStep, createBend, createRide, crouchOf, rideStep } from './bend.js'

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

test('the body sinks at a bump, returns without swinging, and stays level on a steady slope', () => {
  const crouch = crouchOf(1)
  const ride = createRide(crouch)
  const rest = ride.height
  rideStep(ride, 0.6, crouch, false)
  assert.ok(ride.height < rest)
  for (let t = 0; t < 60; t++) {
    rideStep(ride, 0.6, crouch, false)
    assert.ok(ride.height <= rest + 1e-6)
  }
  assert.ok(Math.abs(ride.height - rest) < 1e-4)
})

test('a loaded ant walks lower, and rough ground never lifts the body off its shortest legs', () => {
  const crouch = crouchOf(0.7)
  const ride = createRide(crouch)
  const unloaded = ride.height
  for (let t = 0; t < 60; t++) rideStep(ride, 0, crouch, true)
  assert.ok(ride.height < unloaded && ride.nod > 0)
  for (let t = 0; t < 200; t++) {
    rideStep(ride, t % 7 < 3 ? 5 : -5, crouch, true)
    assert.ok(ride.height >= -crouch && ride.height <= 0.003)
  }
})
