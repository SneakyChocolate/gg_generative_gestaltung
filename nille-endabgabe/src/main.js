import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createSim } from './sim/sim.js'
import { PARAMS } from './sim/params.js'
import { worldOf } from './sim/world.js'
import { createPerf } from './perf.js'
import { createLights } from './look/lights.js'
import { createPost } from './look/post.js'
import * as station1 from './render/station1.js'
import * as station2 from './render/station2.js'
import * as station3 from './render/station3/index.js'
import { nightness } from './render/station3/nest.js'
import * as morph from './render/morph.js'
import { createDirector } from './director/camera.js'
import { createOverlay } from './director/overlay.js'
import { createFinale } from './director/finale.js'
import path from './director/path.json'

const SIM_HZ = 30
const DT = 1 / SIM_HZ
const MAX_STEPS_PER_FRAME = 4
const STATION_1_ORIGIN = new THREE.Vector3(-40, 0, 0)
const COLONY_ORIGIN = new THREE.Vector3(0, 0, 0)
const PIXEL_RATIOS = [1.5, 1.25, 1]
const SLOW_FRAME = 1 / 57
const LONGEST_COUNTED_FRAME = 0.1
const FRAME_SMOOTHING = 0.03
const RESTART_DELAY_TICKS = 3 * SIM_HZ
const WARMUP_FACTOR = 12
const WARMUP_SHARE = 0.7
const WARMUP_LONGEST = 0.012
const WARMUP_DAYS = 32
const WARMUP_TICKS = WARMUP_DAYS * PARAMS.s2.DAY_SECONDS * SIM_HZ

const seedParam = new URLSearchParams(location.search).get('seed')
const randomSeed = () => (Date.now() ^ (performance.now() * 1000)) >>> 0
const logSeed = (seed) => console.log(`seed ${seed}  (wiederholen mit ?seed=${seed})`)
const seed = seedParam !== null ? Number(seedParam) >>> 0 : randomSeed()
logSeed(seed)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, PIXEL_RATIOS[0]))
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0d1014)

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 1000)
camera.position.set(0, 50, 75)
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.copy(COLONY_ORIGIN)
controls.update()

const post = createPost(renderer, scene, camera)
const perf = createPerf(renderer, { composer: post })

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x14181d, toneMapped: false }))
ground.rotation.x = -Math.PI / 2
ground.position.y = -3
const originView = new THREE.Group()
originView.add(ground)
scene.add(originView)

const sims = { origin: createSim(PARAMS.s1, seed), colony: createSim(worldOf(seed, PARAMS.s2), seed) }
const flatView = new THREE.Group()
const soilView = new THREE.Group()
scene.add(flatView, soilView)
const lights = createLights(renderer, scene, soilView)

const station1Renderer = station1.create(originView, sims.origin, STATION_1_ORIGIN)
let station3Renderer = station3.create(soilView, sims.colony, COLONY_ORIGIN, seed, renderer)
sims.colony.params.obstacles = station3Renderer.obstacles
const station2Renderer = station2.create(flatView, sims.colony, COLONY_ORIGIN)
scene.fog = station3Renderer.haze

station3Renderer.setFloorMap(station2Renderer.floorMap)

const debug = new URLSearchParams(location.search).has('debug')
const slider = debug ? document.createElement('input') : null
if (slider) {
  Object.assign(slider, { id: 'front', type: 'range', min: 0, max: morph.FRONT_END + 0.1, step: 'any', value: 0 })
  slider.style.cssText = 'position:fixed;left:2%;bottom:2%;width:96%'
  slider.addEventListener('input', () => morph.setFront(Math.min(Number(slider.value), morph.FRONT_END)))
  document.body.appendChild(slider)
}

const finale = createFinale(scene, camera, seed)

function applyMorph(time) {
  morph.update(time)
  finale.update(time)
  const front = morph.uniforms.uFront.value
  station3Renderer.setWorldWeight(THREE.MathUtils.smoothstep(front, 0, morph.FRONT_END) * (1 - finale.progress))
  station3Renderer.enlargeAnts.value = finale.progress
  flatView.visible = front < morph.FRONT_END || morph.isSplit()
  originView.visible = front <= morph.CORNER
  if (slider) slider.value = front
}

const director = createDirector(camera, {
  keyframes: path,
  sim: sims.colony,
  world: station3Renderer,
  onBlack: restart,
  onEvent(event, instant) {
    if (event !== 'morph' && event !== 'split') return
    if (instant) morph.setFront(event === 'morph' ? morph.FRONT_END : 0)
    else if (event === 'morph') morph.start(performance.now() / 1000)
    else finale.start(performance.now() / 1000)
  },
})

const overlay = createOverlay()
if (new URLSearchParams(location.search).has('soak')) window.__soak = { renderer, sims, director }

let riding = false
function setRiding(next) {
  if (riding && !next) {
    controls.target.copy(director.focus)
    controls.update()
  }
  riding = next
  controls.enabled = !next
}
setRiding(!debug)

const keys = {
  m() {
    if (morph.uniforms.uFront.value > 0) morph.setFront(0)
    else morph.start(performance.now() / 1000)
  },
  d: () => setRiding(!riding),
  p: () => { director.paused = !director.paused },
  c: () => director.add(),
  e: () => navigator.clipboard.writeText(director.toJson()),
}

addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  if (/^[1-9]$/.test(event.key)) {
    director.jump(Number(event.key) - 1)
    setRiding(true)
  } else {
    keys[event.key.toLowerCase()]?.()
  }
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

const prewarmCamera = new THREE.PerspectiveCamera(90, 1, 1, 1000)
prewarmCamera.position.set(0, 120, 0)
prewarmCamera.lookAt(COLONY_ORIGIN)

const updateLights = (focus, viewDistance) => lights.update(focus, viewDistance, nightness(sims.colony.clock, sims.colony.params))

function prewarm() {
  station2Renderer.update()
  station3Renderer.update(0, performance.now() / 1000, prewarmCamera)
  updateLights(COLONY_ORIGIN, prewarmCamera.position.y)
  renderer.render(scene, prewarmCamera)
}
post.warmUp(prewarmCamera)
prewarm()

let warmupSteps = 0
function warmUp(elapsed) {
  warmupSteps += elapsed * SIM_HZ * WARMUP_FACTOR
  const until = performance.now() + 1000 * Math.min(WARMUP_SHARE * elapsed, WARMUP_LONGEST)
  while (warmupSteps >= 1 && sims.colony.clock.tick < WARMUP_TICKS && performance.now() < until) {
    sims.colony.step()
    warmupSteps--
  }
}

function restart() {
  const seed = randomSeed()
  logSeed(seed)
  station1Seed = seed
  station1EmptySince = null
  warmupSteps = 0
  sims.origin.reset(seed)
  Object.assign(sims.colony.params, worldOf(seed, PARAMS.s2))
  sims.colony.reset(seed)
  const previous = station3Renderer
  station3Renderer = station3.create(soilView, sims.colony, COLONY_ORIGIN, seed, renderer)
  sims.colony.params.obstacles = station3Renderer.obstacles
  station2Renderer.reset()
  station3Renderer.setFloorMap(station2Renderer.floorMap)
  scene.fog = station3Renderer.haze
  director.setWorld(station3Renderer)
  flatView.visible = true
  prewarm()
  previous.dispose()
  lastTime = null
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  post.setSize()
})

let frameSeconds = 0
function keepFluid(elapsed) {
  if (elapsed <= 0 || elapsed > LONGEST_COUNTED_FRAME) return
  frameSeconds += (elapsed - frameSeconds) * FRAME_SMOOTHING
  const lower = PIXEL_RATIOS.find((ratio) => ratio < renderer.getPixelRatio())
  if (frameSeconds < SLOW_FRAME || !lower) return
  renderer.setPixelRatio(lower)
  post.setSize()
  frameSeconds = 0
}

let accumulator = 0
let lastTime = null
renderer.setAnimationLoop((now) => {
  const time = now / 1000
  keepFluid(time - (lastTime ?? time))
  const elapsed = Math.min(time - (lastTime ?? time), MAX_STEPS_PER_FRAME * DT)
  accumulator += elapsed
  lastTime = time
  perf.begin()
  perf.time('sim', () => {
    const warming = riding && director.atStation1 && sims.colony.clock.tick < WARMUP_TICKS
    let steps = 0
    while (accumulator >= DT && steps < MAX_STEPS_PER_FRAME) {
      sims.origin.step()
      if (!warming) sims.colony.step()
      accumulator -= DT
      steps++
    }
    if (warming) warmUp(elapsed)
    restartExtinctStation1()
  })
  perf.time('render', () => {
    applyMorph(time)
    station1Renderer.update(accumulator / DT, time)
    const colonyHidden = riding && director.atStation1
    flatView.visible &&= !colonyHidden
    station3Renderer.group.visible = !colonyHidden
    if (flatView.visible) station2Renderer.update()
    if (!colonyHidden) station3Renderer.update(accumulator / DT, time, camera)
    if (riding) director.update(elapsed, accumulator / DT)
    const front = morph.uniforms.uFront.value
    const waving = front > 0 && front < morph.FRONT_END
    overlay.update(riding && !waving ? director.subtitle : '', riding ? director.blackness : 0)
    const focus = riding ? director.focus : controls.target
    updateLights(focus, camera.position.distanceTo(focus))
  })
  const lensTarget = riding ? director.focusPoint : controls.target
  post.render(elapsed, {
    settled: morph.uniforms.uFront.value >= morph.FRONT_END,
    dof: director.dof,
    focus: camera.position.distanceTo(lensTarget),
    height: camera.position.y - station3Renderer.heightAt(camera.position.x, camera.position.z),
  })
  perf.end()
})
