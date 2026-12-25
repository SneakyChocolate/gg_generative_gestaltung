import { GENE_FIELDS } from './agents.js'

export const MEAN_KEYS = { speed: 'meanSpeed', sight: 'meanSight', drunk: 'meanDrunk', size: 'meanSize' }
const JOB_COUNT = 3

export function createStats() {
  return {
    population: [],
    births: [],
    deaths: [],
    starved: [],
    meanSpeed: [],
    meanSight: [],
    meanDrunk: [],
    meanSize: [],
    meanNeutral: [],
    jobs: [],
    birthsToday: 0,
    deathsToday: 0,
    starvedToday: 0,
  }
}

export function recordDay(sim) {
  const { agents, stats } = sim
  stats.population.push(agents.count)
  stats.births.push(stats.birthsToday)
  stats.deaths.push(stats.deathsToday)
  stats.starved.push(stats.starvedToday)
  stats.birthsToday = 0
  stats.deathsToday = 0
  stats.starvedToday = 0

  for (const [gene, field] of Object.entries(GENE_FIELDS)) {
    let sum = 0
    for (let i = 0; i < agents.count; i++) sum += agents[field][i]
    stats[MEAN_KEYS[gene]].push(agents.count ? sum / agents.count : NaN)
  }

  let neutral = 0
  for (let i = 0; i < agents.count; i++) neutral += agents.gNeutral[i]
  stats.meanNeutral.push(agents.count ? neutral / agents.count : NaN)

  const jobs = new Array(JOB_COUNT).fill(0)
  for (let i = 0; i < agents.count; i++) jobs[agents.job[i]]++
  stats.jobs.push(jobs)
}

export function histogram(sim, gene, bins = 12) {
  const [lo, hi] = sim.params.genes[gene]
  const values = sim.agents[GENE_FIELDS[gene]]
  const counts = new Array(bins).fill(0)
  for (let i = 0; i < sim.agents.count; i++) {
    counts[Math.min(bins - 1, Math.floor(((values[i] - lo) / (hi - lo)) * bins))]++
  }
  return counts
}
