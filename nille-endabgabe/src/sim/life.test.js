import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSim, SIM_HZ } from './sim.js'
import { PARAMS } from './params.js'
import { createRng } from './rng.js'
import { GENE_FIELDS } from './agents.js'
import { metabolicCost, metabolize, mutate } from './life.js'

const DT = 1 / 30
const PORTER = 0

function emptySim() {
  return createSim({ ...PARAMS.s2, startCount: 0 }, 1)
}

const anyAgent = (overrides) => ({ energy: PARAMS.s2.E_START, maxAge: 1e9, gSpeed: 90, gSight: 400, gSize: 1, job: PORTER, ...overrides })

function ticksUntilDeathOf(sim, id) {
  const isAlive = () => sim.agents.id.subarray(0, sim.agents.count).includes(id)
  let ticks = 0
  while (isAlive()) {
    metabolize(sim, DT)
    ticks++
  }
  return ticks
}

test('agent without food dies after E_START / cost seconds', () => {
  const sim = createSim({ ...PARAMS.s2, startCount: 0, C0: 1.2, C1: 1.5, C2: 0.8 }, 1)
  sim.agents.spawn(anyAgent())
  const expectedTicks = PARAMS.s2.E_START / metabolicCost(sim.agents, 0, sim.params) / DT
  const ticks = ticksUntilDeathOf(sim, 0)
  assert.ok(Math.abs(ticks - expectedTicks) <= 1, `${ticks} vs ${expectedTicks}`)
  assert.equal(sim.stats.deathsToday, 1)
})

test('with equal other genes the faster agent dies first', () => {
  const sim = emptySim()
  sim.agents.spawn(anyAgent({ gSpeed: 60 }))
  sim.agents.spawn(anyAgent({ gSpeed: 120 }))
  const slowId = 0
  while (sim.agents.count === 2) metabolize(sim, DT)
  assert.equal(sim.agents.id[0], slowId)
})

test('agent dies of old age at maxAge', () => {
  const sim = emptySim()
  sim.agents.spawn(anyAgent({ maxAge: 1 }))
  const ticks = ticksUntilDeathOf(sim, 0)
  assert.ok(Math.abs(ticks - 30) <= 1, `ticks ${ticks}`)
})

test('mutation keeps every gene inside its bounds', () => {
  const rng = createRng(5)
  for (const bounds of Object.values(PARAMS.s2.genes)) {
    let gene = bounds[0]
    for (let k = 0; k < 10000; k++) {
      gene = mutate(rng, gene, bounds, PARAMS.s2.MUT_SIGMA)
      assert.ok(gene >= bounds[0] && gene <= bounds[1], `${gene} outside ${bounds}`)
    }
  }
})

const RICH_FOOD = { foodFar: 300, palletAmount: 300 }

function runDays(overrides, days, seed = 1) {
  const sim = createSim({ ...PARAMS.s2, ...overrides }, seed)
  let maxCount = 0
  for (let t = 0; t < days * sim.params.DAY_SECONDS * SIM_HZ; t++) {
    sim.step()
    maxCount = Math.max(maxCount, sim.agents.count)
  }
  return { sim, maxCount }
}

const meanOf = (agents, field) => agents[field].subarray(0, agents.count).reduce((sum, value) => sum + value, 0) / agents.count

test('population never exceeds the nest capacity', () => {
  const { sim, maxCount } = runDays({ ...RICH_FOOD, C0: 0, C1: 0, C2: 0, E_CHILD: 10, capacity: 600 }, 15)
  assert.ok(sim.stats.births.some((births) => births > 0))
  assert.equal(maxCount, 600)
})

const SELECTION_REGIME = { ...RICH_FOOD, C0: 0.05, C2: 0.05, FOOD_ENERGY: 35, E_REPRO: 65, E_CHILD: 15, P_JOB: 0.5, capacity: 800 }

test('high movement cost lowers the mean speed over 60 days', () => {
  const startSpeed = meanOf(createSim({ ...PARAMS.s2, ...SELECTION_REGIME }, 1).agents, 'gSpeed')
  const { sim } = runDays({ ...SELECTION_REGIME, C1: 0.7 }, 60)
  const endSpeed = meanOf(sim.agents, 'gSpeed')
  console.log(`selection: gSpeed ${startSpeed.toFixed(1)} -> ${endSpeed.toFixed(1)}, population ${sim.agents.count}`)
  assert.ok(sim.agents.count > 0)
  assert.ok(endSpeed < startSpeed, `${startSpeed} -> ${endSpeed}`)
})

test('without selection pressure the gene means stay within noise', () => {
  const neutral = { C0: 0, C1: 0, C2: 0, E_REPRO: 0, E_CHILD: 1, capacity: PARAMS.s2.startCount }
  const start = createSim({ ...PARAMS.s2, ...neutral }, 1).agents
  const { sim } = runDays(neutral, 60)
  for (const [gene, field] of Object.entries(GENE_FIELDS)) {
    const [lo, hi] = PARAMS.s2.genes[gene]
    const shift = (meanOf(sim.agents, field) - meanOf(start, field)) / (hi - lo)
    console.log(`neutral: ${gene} shift ${(100 * shift).toFixed(1)} % of range`)
    assert.ok(Math.abs(shift) < 0.05, `${gene} shift ${shift}`)
  }
})
