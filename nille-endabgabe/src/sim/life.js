// Basal cost scales with size^0.75 after Kleiber's law: https://en.wikipedia.org/wiki/Kleiber%27s_law
// Bounded parameter mutation after Karl Sims 1994, Evolving Virtual Creatures, SIGGRAPH.
// Random order via Fisher-Yates shuffle: https://en.wikipedia.org/wiki/Fisher%E2%80%93Yates_shuffle

import { speedOf } from './movement.js'
import { GENE_FIELDS } from './agents.js'

const NIGHT_OUTSIDE_COST_FACTOR = 2
const JOB_COUNT = 3
const CHILD_ENERGY_SHARE = 0.8

export const lifespan = (sim) => sim.params.MAX_AGE_DAYS * sim.params.DAY_SECONDS * sim.rng.range(0.8, 1.2)

export const mutate = (rng, value, [lo, hi], sigma) => Math.min(hi, Math.max(lo, value + rng.gauss() * sigma * (hi - lo)))

export function metabolicCost(agents, i, params) {
  const { C0, C1, C2 } = params
  const size = agents.gSize[i]
  const moved = size + params.LOAD_COST * agents.load[i]
  const speed = speedOf(agents, i, params) / 100
  return C0 * size ** 0.75 + C1 * moved * speed * speed + C2 * (agents.gSight[i] / 400)
}

export function metabolize(sim, dt) {
  const { agents, params, stats, nest } = sim
  for (let i = agents.count - 1; i >= 0; i--) {
    const outsideAtNight = sim.clock.isNight && Math.hypot(agents.x[i] - nest.x, agents.y[i] - nest.y) > nest.radius
    agents.energy[i] -= metabolicCost(agents, i, params) * (outsideAtNight ? NIGHT_OUTSIDE_COST_FACTOR : 1) * dt
    agents.age[i] += dt
    if (agents.energy[i] <= 0 || agents.age[i] > agents.maxAge[i]) {
      if (agents.energy[i] <= 0) stats.starvedToday++
      agents.remove(i)
      stats.deathsToday++
    }
  }
}

function shuffledIndicesInNest(sim) {
  const { agents, nest, rng } = sim
  const indices = []
  for (let i = 0; i < agents.count; i++) {
    if (Math.hypot(agents.x[i] - nest.x, agents.y[i] - nest.y) < nest.radius) indices.push(i)
  }
  for (let k = indices.length - 1; k > 0; k--) {
    const j = rng.int(k + 1)
    const swap = indices[k]
    indices[k] = indices[j]
    indices[j] = swap
  }
  return indices
}

export function feedFromStock(sim) {
  const { agents, nest, params } = sim
  for (const i of shuffledIndicesInNest(sim)) {
    const wanted = params.E_MAX - agents.energy[i]
    const available = nest.stock * params.FOOD_ENERGY
    if (wanted >= available) {
      agents.energy[i] += available
      nest.stock = 0
      return
    }
    agents.energy[i] += wanted
    nest.stock -= wanted / params.FOOD_ENERGY
  }
}

export function reproduce(sim) {
  const { agents, nest, params, rng, stats } = sim
  for (const parent of shuffledIndicesInNest(sim)) {
    if (agents.count >= nest.capacity) return
    if (agents.energy[parent] < params.E_REPRO) continue
    agents.energy[parent] -= params.E_CHILD
    const child = {
      x: agents.x[parent],
      y: agents.y[parent],
      heading: rng.range(0, 2 * Math.PI),
      energy: params.E_CHILD * CHILD_ENERGY_SHARE,
      maxAge: lifespan(sim),
      inside: agents.inside[parent],
      gNeutral: mutate(sim.neutralRng, agents.gNeutral[parent], [0, 1], params.MUT_SIGMA),
      job: rng() < params.P_JOB ? rng.int(JOB_COUNT) : agents.job[parent],
    }
    for (const [gene, field] of Object.entries(GENE_FIELDS)) {
      child[field] = mutate(rng, agents[field][parent], params.genes[gene], params.MUT_SIGMA)
    }
    agents.spawn(child)
    stats.birthsToday++
  }
}
