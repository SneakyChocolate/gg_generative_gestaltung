import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSim, SIM_HZ } from './sim.js'
import { PARAMS } from './params.js'
import { histogram } from './stats.js'

const DAILY_ARRAYS = ['population', 'births', 'deaths', 'starved', 'meanSpeed', 'meanSight', 'meanDrunk', 'meanSize', 'jobs']

function simAfterDays(days) {
  const sim = createSim({ ...PARAMS.s2, fieldN: 64 }, 1)
  sim.stepMany(days * sim.params.DAY_SECONDS * SIM_HZ)
  return sim
}

test('after 5 days every daily array has 5 entries', () => {
  const { stats } = simAfterDays(5)
  for (const key of DAILY_ARRAYS) assert.equal(stats[key].length, 5, key)
})

test('population changes by births minus deaths each day', () => {
  const { stats } = simAfterDays(9)
  assert.equal(stats.population[0], PARAMS.s2.startCount + stats.births[0] - stats.deaths[0])
  for (let d = 1; d < 9; d++) {
    assert.equal(stats.population[d], stats.population[d - 1] + stats.births[d] - stats.deaths[d], `day ${d}`)
    assert.ok(stats.starved[d] <= stats.deaths[d])
  }
  assert.ok(stats.deaths.some((deaths) => deaths > 0))
})

test('histogram counts every living agent once', () => {
  const sim = simAfterDays(1)
  const counts = histogram(sim, 'speed')
  assert.equal(counts.length, 12)
  assert.equal(counts.reduce((sum, n) => sum + n, 0), sim.agents.count)
})
