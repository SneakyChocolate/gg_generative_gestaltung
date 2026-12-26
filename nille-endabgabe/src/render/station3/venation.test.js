import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRng } from '../../sim/rng.js'
import { growVeins } from './venation.js'

const halfWidthAt = (t) => 0.28 * Math.sin(Math.PI * t)
const grow = (seed) => growVeins(createRng(seed), halfWidthAt, [0.3, 0.5, 0.7])

test('the same seed grows the same veins, another seed grows others', () => {
  assert.deepEqual(grow(1), grow(1))
  assert.notDeepEqual(grow(1), grow(7))
})

test('every node is connected to the base and no vein is thicker than the one that carries it', () => {
  const nodes = grow(7)
  assert.ok(nodes.length > 5000, `${nodes.length} nodes`)
  assert.equal(nodes[0].parent, -1)
  for (let i = 1; i < nodes.length; i++) {
    const { parent, radius } = nodes[i]
    assert.ok(parent >= 0 && parent < i)
    assert.ok(radius > 0 && radius <= nodes[parent].radius)
  }
})

test('the cubes of the branch radii add up to the cube of the radius that carries them', () => {
  const nodes = grow(1)
  const carried = new Float64Array(nodes.length)
  for (const { parent, radius } of nodes.slice(1)) carried[parent] += radius ** 3
  nodes.forEach(({ radius }, i) => { if (carried[i]) assert.ok(Math.abs(carried[i] / radius ** 3 - 1) < 1e-9) })
})

test('the net reaches the whole leaf and stays inside its outline', () => {
  const nodes = grow(1)
  for (const { x, y } of nodes) assert.ok(y >= 0 && y <= 1.001 && Math.abs(x) <= halfWidthAt(y) + 0.005, `${x}, ${y}`)
  for (let t = 0.1; t < 0.95; t += 0.05)
    for (const side of [-0.9, -0.5, 0.5, 0.9])
      assert.ok(nodes.some(({ x, y }) => Math.hypot(x - side * halfWidthAt(t), y - t) < 0.012), `bare at ${side}, ${t}`)
})
