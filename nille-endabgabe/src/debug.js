import GUI from 'three/addons/libs/lil-gui.module.min.js'
import { createSim, SIM_HZ } from './sim/sim.js'
import { PARAMS } from './sim/params.js'

const DT = 1 / SIM_HZ
const MAX_STEPS_PER_FRAME = 4
const FIELD_GAIN = 4
const BACKGROUND = [13, 16, 20]
const CHANNEL_COLORS = [
  [0.15, 0.35, 1],
  [1, 1, 1],
  [0.2, 1, 0.3],
]
const JOB_COLORS = ['royalblue', 'green', 'palegreen']

const canvas = document.getElementById('view')
const context = canvas.getContext('2d')
const info = document.getElementById('info')
const fieldCanvas = document.createElement('canvas')
const fieldContext = fieldCanvas.getContext('2d')

const randomSeed = () => (Date.now() ^ (performance.now() * 1000)) >>> 0
const seedParam = new URLSearchParams(location.search).get('seed')

const state = {
  station: 's2',
  seed: seedParam !== null ? Number(seedParam) >>> 0 : randomSeed(),
  speed: 1,
  paused: false,
  copyParams: () => navigator.clipboard.writeText(JSON.stringify(params, null, 2)),
}

let params
let sim
let paramsFolder
let msPerTick = 0

const gui = new GUI()
gui.add(state, 'station', ['s1', 's2', 's3']).onChange(loadStation)
const seedController = gui.add(state, 'seed').onFinishChange(() => sim.reset(state.seed))
gui.add(state, 'speed', { '1×': 1, '4×': 4, '16×': 16 }).name('Tempo')
gui.add(state, 'paused').name('Pause')
gui.add(state, 'copyParams').name('Params kopieren')

function addControllers(folder, object) {
  for (const [key, value] of Object.entries(object)) {
    if (typeof value === 'number') folder.add(object, key, 0, Math.max(value * 4, 1), Number.isInteger(value) && value >= 10 ? 1 : undefined)
    else if (typeof value === 'boolean') folder.add(object, key)
    else addControllers(folder.addFolder(key).close(), value)
  }
}

function loadStation() {
  params = structuredClone(PARAMS[state.station])
  sim = createSim(params, state.seed)
  paramsFolder?.destroy()
  paramsFolder = gui.addFolder(state.station)
  addControllers(paramsFolder, params)
}

addEventListener('keydown', (event) => {
  if (event.key !== 'r' && event.key !== 'R') return
  if (event.target.tagName === 'INPUT') return
  state.seed = randomSeed()
  seedController.updateDisplay()
  sim.reset(state.seed)
})

function drawField() {
  const { n, data } = sim.field
  if (fieldCanvas.width !== n) {
    fieldCanvas.width = n
    fieldCanvas.height = n
  }
  const image = fieldContext.createImageData(n, n)
  for (let cell = 0; cell < n * n; cell++) {
    for (let rgb = 0; rgb < 3; rgb++) {
      let light = 0
      for (let c = 0; c < 3; c++) light += CHANNEL_COLORS[c][rgb] * data[cell * 3 + c]
      image.data[cell * 4 + rgb] = BACKGROUND[rgb] + 255 * FIELD_GAIN * light
    }
    image.data[cell * 4 + 3] = 255
  }
  fieldContext.putImageData(image, 0, 0)
  context.drawImage(fieldCanvas, 0, 0, canvas.width, canvas.height)
  if (sim.clock.isNight) {
    context.fillStyle = 'rgba(0, 0, 20, 0.55)'
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
}

function draw() {
  const scale = canvas.width / params.worldSize
  const toCanvas = (coordinate) => (coordinate + params.worldSize / 2) * scale
  drawField()

  for (const pallet of sim.food) {
    context.beginPath()
    context.arc(toCanvas(pallet.x), toCanvas(pallet.y), 6, 0, 2 * Math.PI)
    context.fillStyle = pallet.amount > 0 ? 'limegreen' : '#444'
    context.fill()
  }

  context.beginPath()
  context.arc(toCanvas(sim.nest.x), toCanvas(sim.nest.y), sim.nest.radius * scale, 0, 2 * Math.PI)
  context.strokeStyle = 'sienna'
  context.lineWidth = 2
  context.stroke()

  const { agents } = sim
  for (let job = 0; job < JOB_COLORS.length; job++) {
    context.fillStyle = JOB_COLORS[job]
    for (let i = 0; i < agents.count; i++) {
      if (agents.job[i] === job) context.fillRect(toCanvas(agents.x[i]) - 1, toCanvas(agents.y[i]) - 1, 2, 2)
    }
  }

  const seconds = Math.floor(sim.clock.tick / SIM_HZ)
  info.textContent = `Tag ${sim.clock.day ?? '–'}  t ${seconds} s   Population ${agents.count}   Vorrat ${sim.nest.stock}   ${msPerTick.toFixed(2)} ms/Tick`
}

let accumulator = 0
let lastTime = performance.now()
function frame(now) {
  accumulator = Math.min(accumulator + (now - lastTime) / 1000, MAX_STEPS_PER_FRAME * DT)
  lastTime = now
  const steps = Math.floor(accumulator / DT)
  accumulator -= steps * DT
  if (!state.paused && steps > 0) {
    const ticks = steps * state.speed
    const start = performance.now()
    sim.stepMany(ticks)
    msPerTick = (performance.now() - start) / ticks
  }
  draw()
  requestAnimationFrame(frame)
}

loadStation()
requestAnimationFrame(frame)
