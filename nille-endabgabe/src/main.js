import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createSim } from './sim/sim.js'
import { PARAMS } from './sim/params.js'
import { createPerf } from './perf.js'
import { createLights } from './look/lights.js'
import * as station1 from './render/station1.js'
import * as station2 from './render/station2.js'
import * as station3 from './render/station3/index.js'

const SIM_HZ = 30
const DT = 1 / SIM_HZ
const MAX_STEPS_PER_FRAME = 4
const STATION_1_ORIGIN = new THREE.Vector3(-40, 0, 0)
const COLONY_ORIGIN = new THREE.Vector3(0, 0, 0)
const RESTART_DELAY_TICKS = 3 * SIM_HZ

const seedParam = new URLSearchParams(location.search).get('seed')
const seed = seedParam !== null ? Number(seedParam) >>> 0 : (Date.now() ^ (performance.now() * 1000)) >>> 0
console.log(`seed ${seed}  (wiederholen mit ?seed=${seed})`)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)
const perf = createPerf(renderer)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0d1014)

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1000)
camera.position.set(0, 50, 75)
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.copy(COLONY_ORIGIN)
controls.update()

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x14181d, toneMapped: false }))
ground.rotation.x = -Math.PI / 2
ground.position.y = -3
const originView = new THREE.Group()
originView.add(ground)
scene.add(originView)

const sims = { origin: createSim(PARAMS.s1, seed), colony: createSim(PARAMS.s2, seed) }
const flatView = new THREE.Group()
const soilView = new THREE.Group()
soilView.visible = false
scene.add(flatView, soilView)
const lights = createLights(renderer, scene, soilView)

const station1Renderer = station1.create(originView, sims.origin, STATION_1_ORIGIN)
const station3Renderer = station3.create(soilView, sims.colony, COLONY_ORIGIN, seed)
sims.colony.params.obstacles = station3Renderer.obstacles
const station2Renderer = station2.create(flatView, sims.colony, COLONY_ORIGIN)
scene.fog = station3Renderer.haze

function setWorldWeight(weight) {
  station3Renderer.setWorldWeight(weight)
  originView.visible = weight < 1
}
setWorldWeight(0)

addEventListener('keydown', (event) => {
  if (event.key !== 'm' && event.key !== 'M') return
  flatView.visible = !flatView.visible
  soilView.visible = !flatView.visible
  setWorldWeight(soilView.visible ? 1 : 0)
})

let station1Seed = seed
let station1EmptySince = null
function restartExtinctStation1() {
  const sim = sims.origin
  if (sim.agents.count > 0) {
    station1EmptySince = null
    return
  }
  station1EmptySince ??= sim.clock.tick
  if (sim.clock.tick - station1EmptySince < RESTART_DELAY_TICKS) return
  sim.reset(++station1Seed)
  station1EmptySince = null
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})

let accumulator = 0
let lastTime = null
renderer.setAnimationLoop((now) => {
  const time = now / 1000
  accumulator += Math.min(time - (lastTime ?? time), MAX_STEPS_PER_FRAME * DT)
  lastTime = time
  perf.begin()
  perf.time('sim', () => {
    let steps = 0
    while (accumulator >= DT && steps < MAX_STEPS_PER_FRAME) {
      sims.origin.step()
      sims.colony.step()
      accumulator -= DT
      steps++
    }
    restartExtinctStation1()
  })
  perf.time('render', () => {
    station1Renderer.update(accumulator / DT, time)
    const colonyRenderer = flatView.visible ? station2Renderer : station3Renderer
    colonyRenderer.update(accumulator / DT, time, camera)
    lights.update(controls.target, camera.position.distanceTo(controls.target))
    renderer.render(scene, camera)
  })
  perf.end()
})
