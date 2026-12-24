import test from 'node:test'
import assert from 'node:assert/strict'
import { PARAMS } from '../../sim/params.js'
import { formOf, gasterOf } from './phenotype.js'

const { genes, E_MAX } = PARAMS.s2
const genesAt = (t) => Object.fromEntries(Object.entries(genes).map(([name, [minimum, maximum]]) => [name, minimum + (maximum - minimum) * t]))

function assertForm(actual, expected) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort())
  for (const [part, factor] of Object.entries(expected)) assert.ok(Math.abs(actual[part] - factor) < 1e-9, `${part}: ${actual[part]} instead of ${factor}`)
}

test('minimum, middle and maximum genes give the body factors of the ticket', () => {
  assertForm(formOf(genesAt(0), genes), { legs: 0.7, antennae: 1.35, eyes: 0.6, head: 0.9, size: 0.8 })
  assertForm(formOf(genesAt(0.5), genes), { legs: 1.1, antennae: 1.025, eyes: 1.1, head: 1, size: 1 })
  assertForm(formOf(genesAt(1), genes), { legs: 1.5, antennae: 0.7, eyes: 1.6, head: 1.1, size: 1.2 })
})

test('each gene changes only its own body parts', () => {
  const middle = formOf(genesAt(0.5), genes)
  const partsOf = { speed: ['legs'], drunk: ['antennae'], sight: ['eyes', 'head'], size: ['size'] }
  for (const [gene, parts] of Object.entries(partsOf)) {
    const form = formOf({ ...genesAt(0.5), [gene]: genes[gene][1] }, genes)
    assert.deepEqual(Object.keys(form).filter((part) => form[part] !== middle[part]), parts)
  }
})

test('the gaster is thin when hungry and thick when full', () => {
  assert.ok(Math.abs(gasterOf(0, E_MAX) - 0.85) < 1e-9)
  assert.ok(Math.abs(gasterOf(E_MAX, E_MAX) - 1.1) < 1e-9)
})
