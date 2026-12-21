import { parseArgs } from 'node:util';
import { createSim, SIM_HZ } from '../src/sim/sim.js';
import { PARAMS } from '../src/sim/params.js';

const { values } = parseArgs({
  options: {
    station: { type: 'string', default: 's2' },
    seed: { type: 'string', default: '1' },
    seconds: { type: 'string', default: '300' },
  },
});

const sim = createSim(PARAMS[values.station], Number(values.seed));
const ticksPerDay = sim.params.DAY_SECONDS * SIM_HZ;
const days = Math.ceil(Number(values.seconds) / sim.params.DAY_SECONDS);

function channelSums(field) {
  const sums = [0, 0, 0];
  for (let i = 0; i < field.data.length; i++) sums[i % 3] += field.data[i];
  return sums.map((sum) => sum.toFixed(1).padStart(8)).join(' ');
}

const pad = (value, width) => String(value).padStart(width);

console.log(`station ${values.station} seed ${values.seed}`);
console.log('day     t  pop birth death starv  stock    blue    white    green  speed  sight drunk  size  ms/tick');
for (let day = 1; day <= days; day++) {
  const start = performance.now();
  sim.stepMany(ticksPerDay);
  const msPerTick = (performance.now() - start) / ticksPerDay;
  const { stats } = sim;
  const d = stats.population.length - 1;
  console.log([
    pad(sim.clock.day, 3),
    pad(sim.clock.tick / SIM_HZ, 5),
    pad(stats.population[d], 4),
    pad(stats.births[d], 5),
    pad(stats.deaths[d], 5),
    pad(stats.starved[d], 5),
    pad(sim.nest.stock.toFixed(0), 6),
    channelSums(sim.field),
    pad(stats.meanSpeed[d].toFixed(1), 6),
    pad(stats.meanSight[d].toFixed(0), 6),
    pad(stats.meanDrunk[d].toFixed(2), 5),
    pad(stats.meanSize[d].toFixed(3), 5),
    pad(msPerTick.toFixed(3), 8),
  ].join(' '));
}
