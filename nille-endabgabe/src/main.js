import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createSim } from './sim/sim.js'
import { PARAMS } from './sim/params.js'
import { createPerf } from './perf.js'
import * as station1 from './render/station1.js'
import * as station2 from './render/station2.js'
import * as station3 from './render/station3/index.js'

const SIM_HZ = 30
const DT = 1 / SIM_HZ
const MAX_STEPS_PER_FRAME = 4
const STATION_X = [-40, 0, 40]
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
controls.target.set(STATION_X[1], 0, 0)
controls.update()

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x14181d, toneMapped: false }))
ground.rotation.x = -Math.PI / 2
ground.position.y = -3
scene.add(ground)

const stationParams = [PARAMS.s1, PARAMS.s2, PARAMS.s3]
const stations = STATION_X.map((x, i) => {
  const origin = new THREE.Vector3(x, 0, 0)
  const sim = createSim(stationParams[i], seed)
  if (i === 0) return { sim, renderer: station1.create(scene, sim, origin) }
  if (i === 1) return { sim, renderer: station2.create(scene, sim, origin) }
  const station3Renderer = station3.create(scene, sim, origin, seed)
  sim.params.obstacles = station3Renderer.obstacles
  return { sim, renderer: station3Renderer }
})

let station1Seed = seed
let station1EmptySince = null
function restartExtinctStation1() {
  const { sim } = stations[0]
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
      for (const station of stations) station.sim.step()
      accumulator -= DT
      steps++
    }
    restartExtinctStation1()
  })
  perf.time('render', () => {
    for (const station of stations) station.renderer.update(accumulator / DT, time)
    renderer.render(scene, camera)
  })
  perf.end()
})
