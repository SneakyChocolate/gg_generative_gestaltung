import { createRng } from './rng.js'
import { createAgents } from './agents.js'
import { createField, updateField } from './field.js'
import { moveAgents } from './movement.js'
import { createFood, forage } from './food.js'
import { keepApart } from './neighbors.js'
import { metabolize, feedFromStock, reproduce, lifespan } from './life.js'
import { createStats, recordDay } from './stats.js'

export const SIM_HZ = 30
const DT = 1 / SIM_HZ

const JOB_COUNT = 3
const NEST_RADIUS = 300
const NEUTRAL_STREAM = 0x4e07a1

function onDawn(sim) {
  feedFromStock(sim)
  reproduce(sim)
  recordDay(sim)
  sim.clock.day++
}

function advanceClock(sim) {
  const { clock, params } = sim
  const ticksPerDay = params.DAY_SECONDS * SIM_HZ
  clock.tick++
  if (clock.tick % ticksPerDay === 0) onDawn(sim)
  clock.dayProgress = (clock.tick % ticksPerDay) / ticksPerDay
  clock.isNight = clock.dayProgress > 1 - params.NIGHT_FRACTION
}

function spawnInNest(sim) {
  const { rng, nest, params } = sim
  const { genes } = params
  const distance = nest.radius * Math.sqrt(rng())
  const angle = rng.range(0, 2 * Math.PI)
  sim.agents.spawn({
    x: nest.x + distance * Math.cos(angle),
    y: nest.y + distance * Math.sin(angle),
    heading: rng.range(0, 2 * Math.PI),
    gSpeed: rng.range(...genes.speed),
    gSight: rng.range(...genes.sight),
    gDrunk: rng.range(...genes.drunk),
    gSize: rng.range(...genes.size),
    gNeutral: sim.neutralRng(),
    job: rng.int(JOB_COUNT),
    energy: params.E_START,
    maxAge: lifespan(sim),
  })
}

export function createSim(params, seed) {
  const sim = {
    params,
    step() {
      forage(sim, DT)
      if (params.keepsApart) keepApart(sim, DT)
      moveAgents(sim, DT)
      metabolize(sim, DT)
      updateField(sim.field, DT, params)
      advanceClock(sim)
    },
    stepMany(n) {
      for (let i = 0; i < n; i++) sim.step()
    },
    reset(newSeed) {
      sim.rng = createRng(newSeed)
      sim.neutralRng = createRng(newSeed ^ NEUTRAL_STREAM)
      sim.agents = createAgents(params.capacity)
      sim.field = createField(params.fieldN, params.worldSize)
      sim.target = {
        active: new Uint8Array(params.capacity),
        arriving: new Uint8Array(params.capacity),
        x: new Float32Array(params.capacity),
        y: new Float32Array(params.capacity),
      }
      sim.nest = { x: 0, y: 0, radius: NEST_RADIUS, stock: 0, capacity: params.capacity, entrances: params.entrances }
      sim.food = createFood(sim.rng, params, sim.nest)
      sim.clock = { tick: 0, day: 0, dayProgress: 0, isNight: false }
      sim.stats = createStats()
      sim.grid = null
      for (let i = 0; i < params.startCount; i++) spawnInNest(sim)
    },
  }
  sim.reset(seed)
  return sim
}
