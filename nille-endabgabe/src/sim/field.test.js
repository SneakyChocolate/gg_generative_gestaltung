import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createField, deposit, sample, updateField } from './field.js'

const DT = 1 / 30
const total = (field) => field.data.reduce((sum, value) => sum + value, 0)

test('deposit is readable at the same spot and nowhere far away', () => {
  const field = createField(256, 4000)
  deposit(field, 0, 0, 1, 0.5)
  assert.ok(sample(field, 0, 0, 1) > 0)
  assert.equal(sample(field, 0, 0, 0), 0)
  assert.equal(sample(field, 1500, -1500, 1), 0)
  assert.equal(sample(field, 5000, 0, 1), 0)
})

test('without deposit the value falls to 1/e after tau seconds', () => {
  const tau = 4
  const field = createField(256, 4000)
  deposit(field, 100, 100, 0, 1)
  const start = sample(field, 100, 100, 0)
  for (let t = 0; t < tau * 30; t++) updateField(field, DT, { tau: [tau, tau, tau], diffuse: 0 })
  const ratio = sample(field, 100, 100, 0) / start
  assert.ok(Math.abs(ratio - Math.exp(-1)) <= 0.05 * Math.exp(-1), `ratio ${ratio}`)
})

test('diffusion keeps the total away from the border', () => {
  const field = createField(256, 4000)
  deposit(field, 0, 0, 2, 1)
  deposit(field, 50, -30, 2, 0.7)
  const before = total(field)
  for (let t = 0; t < 300; t++) updateField(field, DT, { tau: [Infinity, Infinity, Infinity], diffuse: 0.3 })
  assert.ok(Math.abs(total(field) - before) <= 0.01 * before, `${before} -> ${total(field)}`)
  assert.ok(sample(field, 15.625, 0, 2) > 0)
})
