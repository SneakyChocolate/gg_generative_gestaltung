import * as THREE from 'three'
import * as station1 from '../render/station1.js'
import * as morph from '../render/morph.js'
import { createSim, SIM_HZ } from '../sim/sim.js'
import { PARAMS } from '../sim/params.js'

const SPLIT_SECONDS = 5
const EXTINCT_SECONDS = 120
const COLONY_HALF = 15
const TILE_WIDTH = 31
const TILE_HEIGHT = 0.5
const TILE_SHARE = 0.85
const TILE_FADE_DISTANCE = 2
const CHART_SPACING = 10.2
const CHART_SCALE = 0.8
const CHART_Z = 19

function createExtinctStation(seed) {
  const sim = createSim(PARAMS.s1, seed)
  sim.stepMany(EXTINCT_SECONDS * SIM_HZ)
  const group = new THREE.Group()
  const renderer = station1.create(group, sim, new THREE.Vector3())
  const [, ...charts] = group.children[0].children
  charts.forEach((chart, i) => {
    chart.position.set((i - 1) * CHART_SPACING, 0, CHART_Z)
    chart.rotation.x = -Math.PI / 2
    chart.scale.setScalar(CHART_SCALE)
  })
  renderer.update(0, 0)
  renderer.update(0, 1)
  const materials = []
  group.traverse(({ material }) => {
    if (!material) return
    material.transparent = true
    materials.push(material)
  })
  return { group, materials }
}

export function createFinale(scene, camera, seed) {
  const { group, materials } = createExtinctStation(seed)
  scene.add(group)
  let startedAt = null
  let from = 0
  let progress = 0

  const halfWidth = () => camera.position.y * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect

  function placeTile(edge) {
    group.scale.setScalar(TILE_SHARE * Math.max(edge - COLONY_HALF, 0) / TILE_WIDTH)
    group.position.set(-(edge + COLONY_HALF) / 2, TILE_HEIGHT, 0)
  }

  function fadeTile() {
    const passed = morph.uniforms.uSplit.value + COLONY_HALF
    const opacity = THREE.MathUtils.clamp(passed / TILE_FADE_DISTANCE, 0, 1)
    for (const material of materials) material.opacity = opacity
    group.visible = opacity > 0
  }

  return {
    get progress() {
      return progress
    },
    start(time) {
      startedAt = time
      const edge = halfWidth()
      placeTile(edge)
      from = -edge - 2 * morph.uniforms.uBand.value
      morph.split(from)
    },
    update(time) {
      if (!morph.isSplit()) {
        startedAt = null
        progress = 0
        group.visible = false
        return
      }
      if (startedAt !== null) {
        progress = THREE.MathUtils.smoothstep((time - startedAt) / SPLIT_SECONDS, 0, 1)
        morph.uniforms.uSplit.value = from * (1 - progress)
      }
      fadeTile()
    },
  }
}
