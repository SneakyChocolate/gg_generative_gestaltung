import * as THREE from 'three'
import { FOOD_RADIUS } from './station3/food.js'
import { GLSL_MORPH, patch } from './morph.js'
import { WORLD_RANGES } from '../sim/world.js'

const S = 30 / 4000
const STATION_SIZE = 30
const SATURATION_K = 3
const SATURATION_STEPS = 1024
const BACKGROUND = [72 / 255, 156 / 255, 70 / 255]
const CHANNEL_COLORS = [
  [0.27, 0.47, 1],
  [0.9, 0.9, 0.9],
  [0.25, 0.75, 0.37],
]
const CHUNK_SIZE = 1000
const AGENT_RADIUS = 14
const CARRIED_FOOD_RADIUS = 6
const OBSTACLE_CAPACITY = 32
const ROCK_COLOR = new THREE.Color().setRGB(...BACKGROUND.map((channel) => channel * 0.85), THREE.SRGBColorSpace)
const JOB_COLORS = ['royalblue', 'green', 'palegreen'].map((name) => new THREE.Color(name))

const SATURATION = Float32Array.from({ length: SATURATION_STEPS }, (_, i) => 1 - Math.exp(-SATURATION_K * i / (SATURATION_STEPS - 1)))
const saturate = (amount) => SATURATION[(Math.min(amount, 1) * (SATURATION_STEPS - 1) + 0.5) | 0]

function flatCircle(radius, segments) {
  return new THREE.CircleGeometry(radius * S, segments).rotateX(-Math.PI / 2)
}

function cutAtSplit(material) {
  patch(material, 'cut', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vPlaceX;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPlaceX = (modelMatrix * vec4(transformed, 1.0)).x;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vPlaceX;\n${GLSL_MORPH}`)
      .replace('#include <opaque_fragment>', 'if (isSplit() && morphSplit(vPlaceX) > 0.5) discard;\n#include <opaque_fragment>')
  })
  return material
}

function flatMaterial(color) {
  const material = new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, depthTest: false })
  patch(material, 'shrink', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_MORPH}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
transformed *= 1.0 - morphWeight((modelMatrix * instanceMatrix[3]).xz);
#else
transformed *= isSplit() ? 1.0 : 1.0 - morphWeight(modelMatrix[3].xz);
#endif`)
  })
  return material
}

function flatInstances(geometry, color, capacity, height) {
  const mesh = new THREE.InstancedMesh(geometry, flatMaterial(color), capacity)
  mesh.position.y = height
  mesh.renderOrder = height * 100
  mesh.frustumCulled = false
  return mesh
}

function createChunkGrid(half) {
  const points = []
  for (let k = -half; k <= half; k += CHUNK_SIZE) {
    points.push(-half * S, 0, k * S, half * S, 0, k * S)
    points.push(k * S, 0, -half * S, k * S, 0, half * S)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, toneMapped: false, fog: false, depthTest: false })
  patch(material, 'fade', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position.xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vPlace;\n${GLSL_MORPH}`)
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - morphWeight(vPlace);\n#include <opaque_fragment>')
  })
  const grid = new THREE.LineSegments(geometry, material)
  grid.position.y = 0.01
  return grid
}

export function create(scene, sim, origin) {
  const group = new THREE.Group()
  group.position.copy(origin)
  scene.add(group)

  const { n } = sim.field
  const pixels = new Uint8Array(n * n * 4)
  const texture = new THREE.DataTexture(pixels, n, n, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.magFilter = THREE.LinearFilter
  texture.colorSpace = THREE.SRGBColorSpace
  group.add(createChunkGrid(sim.params.worldSize / 2))

  const nest = new THREE.Mesh(flatCircle(sim.nest.radius, 48), cutAtSplit(flatMaterial('sienna')))
  nest.renderOrder = 2
  nest.position.set(sim.nest.x * S, 0.02, sim.nest.y * S)
  group.add(nest)

  const pallets = flatInstances(flatCircle(FOOD_RADIUS / S, 16), '#22ff22', 1 + WORLD_RANGES.foodFar[1], 0.03)
  const agents = flatInstances(flatCircle(AGENT_RADIUS, 12), 0xffffff, sim.agents.capacity, 0.04)
  const carried = flatInstances(flatCircle(CARRIED_FOOD_RADIUS, 8), 0xffffff, sim.agents.capacity, 0.05)
  agents.setColorAt(0, JOB_COLORS[0])
  group.add(pallets, agents, carried)

  const matrix = new THREE.Matrix4()
  const rocks = flatInstances(flatCircle(1, 48), ROCK_COLOR, OBSTACLE_CAPACITY, 0.02)
  group.add(rocks)

  let uploadedTick = -1

  function reset() {
    const { obstacles } = sim.params
    obstacles.forEach(({ x, y, r }, i) => rocks.setMatrixAt(i, matrix.makeScale(r, 1, r).setPosition(x * S, 0, y * S)))
    rocks.count = obstacles.length
    rocks.instanceMatrix.needsUpdate = true
    uploadedTick = -1
  }
  reset()

  function updateFloor() {
    const { data } = sim.field
    for (let gy = 0; gy < n; gy++) {
      const row = n - 1 - gy
      for (let gx = 0; gx < n; gx++) {
        const cell = (gy * n + gx) * 3
        const pixel = (row * n + gx) * 4
        const blue = saturate(data[cell])
        const white = saturate(data[cell + 1])
        const green = saturate(data[cell + 2])
        for (let rgb = 0; rgb < 3; rgb++) {
          const light = BACKGROUND[rgb] + blue * CHANNEL_COLORS[0][rgb] + white * CHANNEL_COLORS[1][rgb] + green * CHANNEL_COLORS[2][rgb]
          pixels[pixel + rgb] = 255 * Math.min(light, 1)
        }
        pixels[pixel + 3] = 255
      }
    }
    texture.needsUpdate = true
  }

  function updatePallets() {
    let visible = 0
    for (const pallet of sim.food) {
      if (pallet.amount <= 0) continue
      const scale = Math.sqrt(pallet.amount / sim.params.palletAmount)
      pallets.setMatrixAt(visible++, matrix.makeScale(scale, 1, scale).setPosition(pallet.x * S, 0, pallet.y * S))
    }
    pallets.count = visible
    pallets.instanceMatrix.needsUpdate = true
  }

  function updateAgents() {
    const { count, x, y, job, carrying, inside } = sim.agents
    let carriers = 0
    let visible = 0
    for (let i = 0; i < count; i++) {
      if (inside[i]) continue
      matrix.makeTranslation(x[i] * S, 0, y[i] * S)
      agents.setMatrixAt(visible, matrix)
      agents.setColorAt(visible++, JOB_COLORS[job[i]])
      if (carrying[i]) carried.setMatrixAt(carriers++, matrix)
    }
    agents.count = visible
    carried.count = carriers
    agents.instanceMatrix.needsUpdate = true
    agents.instanceColor.needsUpdate = true
    carried.instanceMatrix.needsUpdate = true
  }

  return {
    floorMap: texture,
    reset,
    update() {
      if (sim.clock.tick === uploadedTick) return
      uploadedTick = sim.clock.tick
      updateFloor()
      updatePallets()
      updateAgents()
    },
  }
}
