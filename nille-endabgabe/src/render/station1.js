import * as THREE from 'three'
import { SIM_HZ } from '../sim/sim.js'
import { createChart } from './charts.js'

const JITTER_EVERY = 3
const CANVAS_SIZE = 1024
const STATION_SIZE = 30
const GRID_STEP = 64
const BACKGROUND = '#4f9f55'
const GRID_COLOR = 'rgba(0, 60, 0, 0.18)'
const NEST_FILL = '#a0522d'
const NEST_STROKE = '#3a1f10'
const PALLET_COLOR = '#2f6f35'
const PALLET_RADIUS = 18
const TRAIL_COLOR = 'rgb(70, 120, 255)'
const TRAIL_SAMPLE_TICKS = 0.25 * SIM_HZ
const TRAIL_LIFE_TICKS = 3 * SIM_HZ
const TRAIL_RADIUS_MIN = 6
const TRAIL_RADIUS_GROWTH = 18
const TRAIL_ALPHA = 0.35
const AGENT_RADIUS = 10
const AGENT_FILL = '#f2f2f2'
const AGENT_STROKE = '#111'
const CHART_Y = 6
const CHART_Z = -STATION_SIZE / 2 - 3
const CHART_SPACING = 13
const GENE_COLORS = { speed: '#d55e00', sight: '#0072b2', drunk: '#cc79a7', size: '#e69f00' }

function createCharts(genes) {
  const geneSeries = (gene, key, label) => ({ key, label, color: GENE_COLORS[gene], range: genes[gene] })
  return [
    createChart('Population', [{ key: 'population', color: '#2a9d4a' }]),
    createChart('Geburten vs. Tote pro Tag', [
      { key: 'births', label: 'Geburten', color: '#1c6fd1' },
      { key: 'deaths', label: 'Tote', color: '#c92a2a' },
    ]),
    createChart('Ø Gene', [
      geneSeries('speed', 'meanSpeed', 'Tempo'),
      geneSeries('sight', 'meanSight', 'Sicht'),
      geneSeries('drunk', 'meanDrunk', 'Torkeln'),
      geneSeries('size', 'meanSize', 'Größe'),
    ]),
  ]
}

export function create(scene, sim, origin) {
  const group = new THREE.Group()
  group.position.copy(origin)
  scene.add(group)

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = CANVAS_SIZE
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  group.add(new THREE.Mesh(
    new THREE.PlaneGeometry(STATION_SIZE, STATION_SIZE).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  ))

  const charts = createCharts(sim.params.genes)
  charts.forEach((chart, i) => {
    chart.mesh.position.set((i - 1) * CHART_SPACING, CHART_Y, CHART_Z)
    group.add(chart.mesh)
  })

  const half = sim.params.worldSize / 2
  const pixelsPerUnit = CANVAS_SIZE / sim.params.worldSize
  const toCanvas = (value) => (value + half) * pixelsPerUnit
  let trails = []
  let trackedAgents = null
  let lastSample = -1
  let frame = 0

  function sampleTrails() {
    const { tick } = sim.clock
    if (sim.agents !== trackedAgents) {
      trackedAgents = sim.agents
      trails = []
      lastSample = -1
    }
    const sample = Math.floor(tick / TRAIL_SAMPLE_TICKS)
    if (sample === lastSample) return
    lastSample = sample
    trails = trails.filter((trail) => tick - trail.tick < TRAIL_LIFE_TICKS)
    const { count, x, y } = sim.agents
    for (let i = 0; i < count; i++) trails.push({ x: toCanvas(x[i]), y: toCanvas(y[i]), tick })
  }

  function circle(x, y, radius) {
    context.beginPath()
    context.arc(x, y, radius, 0, 2 * Math.PI)
  }

  function drawGround() {
    context.fillStyle = BACKGROUND
    context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    context.strokeStyle = GRID_COLOR
    context.lineWidth = 1
    context.beginPath()
    for (let k = 0; k <= CANVAS_SIZE; k += GRID_STEP) {
      context.moveTo(k, 0)
      context.lineTo(k, CANVAS_SIZE)
      context.moveTo(0, k)
      context.lineTo(CANVAS_SIZE, k)
    }
    context.stroke()
  }

  function drawPallets() {
    context.fillStyle = PALLET_COLOR
    for (const pallet of sim.food) {
      if (pallet.amount <= 0) continue
      circle(toCanvas(pallet.x), toCanvas(pallet.y), PALLET_RADIUS * Math.sqrt(pallet.amount / sim.params.palletAmount))
      context.fill()
    }
  }

  function drawNest() {
    const { nest } = sim
    context.fillStyle = NEST_FILL
    context.strokeStyle = NEST_STROKE
    context.lineWidth = 3
    circle(toCanvas(nest.x), toCanvas(nest.y), nest.radius * pixelsPerUnit)
    context.fill()
    context.stroke()
  }

  function drawTrails() {
    const { tick } = sim.clock
    context.fillStyle = TRAIL_COLOR
    for (const trail of trails) {
      const life = 1 - (tick - trail.tick) / TRAIL_LIFE_TICKS
      if (life <= 0) continue
      context.globalAlpha = life * TRAIL_ALPHA
      circle(trail.x, trail.y, TRAIL_RADIUS_MIN + life * TRAIL_RADIUS_GROWTH)
      context.fill()
    }
    context.globalAlpha = 1
  }

  function drawAgents() {
    const { count, x, y } = sim.agents
    context.fillStyle = AGENT_FILL
    context.strokeStyle = AGENT_STROKE
    context.lineWidth = 1.5
    for (let i = 0; i < count; i++) {
      circle(toCanvas(x[i]), toCanvas(y[i]), AGENT_RADIUS)
      context.fill()
      context.stroke()
    }
  }

  return {
    update(alpha, time) {
      sampleTrails()
      for (const chart of charts) chart.update(sim.stats, time)
      if (frame++ % JITTER_EVERY !== 0) return
      drawGround()
      drawPallets()
      drawNest()
      drawTrails()
      drawAgents()
      texture.needsUpdate = true
    },
  }
}
