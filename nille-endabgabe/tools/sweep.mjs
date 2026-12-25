import { parseArgs } from 'node:util';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createSim, SIM_HZ } from '../src/sim/sim.js';
import { PARAMS } from '../src/sim/params.js';
import { GENE_FIELDS } from '../src/sim/agents.js';
import { MEAN_KEYS } from '../src/sim/stats.js';
import { worldOf } from '../src/sim/world.js';

const FIELDS = { ...GENE_FIELDS, neutral: 'gNeutral' };
const MEANS = { ...MEAN_KEYS, neutral: 'meanNeutral' };
const GENES = Object.keys(FIELDS);
const SHIFT_THRESHOLD = 0.1;

const rangeOf = ({ genes }, gene) => (gene in genes ? genes[gene][1] - genes[gene][0] : 1);

function meanGenes(agents) {
  return GENES.map((gene) => {
    const values = agents[FIELDS[gene]];
    let sum = 0;
    for (let i = 0; i < agents.count; i++) sum += values[i];
    return sum / agents.count;
  });
}

async function appObstacles(sim, seed) {
  const [{ createHeightField }, { createScatter }, { createSurroundings }] = await Promise.all(
    ['terrain', 'scatter', 'surroundings'].map((name) => import(`../src/render/station3/${name}.js`)));
  const field = createHeightField(seed);
  const scatter = createScatter(sim, field, seed);
  return [...scatter.obstacles, ...createSurroundings(sim, field, scatter, seed).obstacles];
}

async function runOne({ station, overrides, seed, days, extinctBy, world, rocks }) {
  const base = structuredClone(PARAMS[station]);
  const params = { ...(world ? worldOf(seed, base) : base), ...overrides };
  const sim = createSim(params, seed);
  if (rocks) params.obstacles = await appObstacles(sim, seed);
  const startMeans = meanGenes(sim.agents);
  const ticksPerDay = params.DAY_SECONDS * SIM_HZ;
  while (sim.clock.day < days && sim.agents.count > 0) sim.stepMany(ticksPerDay);
  const { population, deaths, starved } = sim.stats;
  const lastAliveDay = population.findLastIndex((count) => count > 0);
  const endMeans = GENES.map((gene) => sim.stats[MEANS[gene]][lastAliveDay] ?? NaN);
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  return {
    survived: sim.agents.count > 0,
    extinctEarly: population.slice(0, extinctBy).includes(0),
    meanPopulation: sum(population) / days,
    minPopulation: Math.min(...population, ...Array(days - population.length).fill(0)),
    maxPopulation: Math.max(...population),
    starved: sum(starved),
    oldAge: sum(deaths) - sum(starved),
    shifts: GENES.map((gene, k) => (endMeans[k] - startMeans[k]) / rangeOf(params, gene)),
  };
}

if (!isMainThread) {
  parentPort.postMessage(await runOne(workerData));
} else {
  const { values } = parseArgs({
    options: {
      station: { type: 'string', default: 's2' },
      seeds: { type: 'string', default: '20' },
      days: { type: 'string', default: '60' },
      'extinct-by': { type: 'string', default: '8' },
      set: { type: 'string', multiple: true, default: [] },
      world: { type: 'boolean', default: false },
      rocks: { type: 'boolean', default: false },
    },
  });

  const axes = values.set.map((assignment) => {
    const [key, list] = assignment.split('=');
    return list.split(',').map((value) => [key, Number(value)]);
  });
  const combinations = axes.reduce((combos, axis) => combos.flatMap((combo) => axis.map((entry) => [...combo, entry])), [[]]);
  const seeds = Array.from({ length: Number(values.seeds) }, (_, k) => k + 1);
  const jobs = combinations.flatMap((combo, c) => seeds.map((seed, k) => ({
    c,
    k,
    station: values.station,
    overrides: Object.fromEntries(combo),
    seed,
    days: Number(values.days),
    extinctBy: Number(values['extinct-by']),
    world: values.world,
    rocks: values.rocks,
  })));

  const results = combinations.map(() => []);
  const started = performance.now();
  let nextJob = 0;
  const runWorker = () => new Promise((resolve) => {
    if (nextJob >= jobs.length) return resolve();
    const job = jobs[nextJob++];
    new Worker(new URL(import.meta.url), { workerData: job }).once('message', (result) => {
      results[job.c][job.k] = result;
      resolve(runWorker());
    });
  });
  await Promise.all(Array.from({ length: availableParallelism() }, runWorker));

  const mean = (list) => list.reduce((total, value) => total + value, 0) / list.length;
  const percent = (value) => `${(100 * value).toFixed(0)}%`.padStart(5);
  console.log(`station ${values.station}, ${seeds.length} seeds, ${values.days} days${values.world ? ', drawn worlds' : ''}${values.rocks ? ', rocks' : ''}`);
  console.log(`combination                      alive  dead<=d${values['extinct-by']}  pop mean  min  max  starved  old age   ${GENES.map((gene) => `d${gene}`.padStart(7)).join('')}   ${GENES.map((gene) => `>10% ${gene}`.padStart(11)).join('')}`);
  combinations.forEach((combo, c) => {
    const runs = results[c];
    const label = combo.map(([key, value]) => `${key}=${value}`).join(' ') || '(preset)';
    const survivors = runs.filter((run) => run.survived);
    const shiftColumns = GENES.map((_, k) => (survivors.length ? `${(100 * mean(survivors.map((run) => run.shifts[k]))).toFixed(1)}%` : '–').padStart(7)).join('');
    const strongShiftColumns = GENES.map((_, k) => percent(runs.filter((run) => Math.abs(run.shifts[k]) > SHIFT_THRESHOLD).length / runs.length).padStart(11)).join('');
    console.log([
      label.padEnd(32),
      percent(survivors.length / runs.length),
      percent(runs.filter((run) => run.extinctEarly).length / runs.length).padStart(9),
      mean(runs.map((run) => run.meanPopulation)).toFixed(0).padStart(9),
      mean(runs.map((run) => run.minPopulation)).toFixed(0).padStart(4),
      mean(runs.map((run) => run.maxPopulation)).toFixed(0).padStart(4),
      mean(runs.map((run) => run.starved)).toFixed(0).padStart(8),
      mean(runs.map((run) => run.oldAge)).toFixed(0).padStart(8),
      '  ' + shiftColumns,
      '  ' + strongShiftColumns,
    ].join(' '));
  });
  if (values.world) {
    console.log(`min to max: ${GENES.map((gene, k) => {
      const shifts = results[0].filter((run) => run.survived).map((run) => run.shifts[k]);
      const middle = mean(shifts);
      const spread = Math.sqrt(mean(shifts.map((shift) => (shift - middle) ** 2)));
      return `${gene} ${percent(Math.min(...shifts))} to ${percent(Math.max(...shifts))}, mean ${percent(middle)}, sd ${percent(spread)}`;
    }).join(' | ')}`);
    console.log(`seed foodFar NIGHT   C1  alive  max   ${GENES.map((gene) => `d${gene}`.padStart(7)).join('')}`);
    results[0].forEach((run, i) => {
      const { foodFar, NIGHT_FRACTION, C1 } = worldOf(seeds[i], PARAMS[values.station]);
      console.log(`${String(seeds[i]).padStart(4)} ${String(foodFar).padStart(7)} ${NIGHT_FRACTION.toFixed(2).padStart(5)} ${C1.toFixed(2).padStart(4)} ${String(run.survived).padStart(6)} ${String(run.maxPopulation).padStart(4)}   ${run.shifts.map((shift) => percent(shift).padStart(7)).join('')}`);
    });
  }
  console.log(`${jobs.length} runs in ${((performance.now() - started) / 1000).toFixed(1)} s`);
}
