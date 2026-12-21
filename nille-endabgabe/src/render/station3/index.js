import * as THREE from 'three'
import { createHeightField, createTerrainMesh } from './terrain.js'
import { createScatter } from './scatter.js'
import { createSoilMaterial, paintSoil } from './soilMaterial.js'
import { createCrowd } from './crowd.js'

const SUN_ELEVATION = THREE.MathUtils.degToRad(20)
const SUN_AZIMUTH = THREE.MathUtils.degToRad(-120)
const SUN_DISTANCE = 30
const TRAIL_INTERVAL = 0.1
const SATURATION_K = 3
const SATURATION_STEPS = 1024

function addProvisionalLights(group) {
  const sun = new THREE.DirectionalLight('#ffd9a8', 3)
  sun.position.set(
    Math.cos(SUN_ELEVATION) * Math.cos(SUN_AZIMUTH),
    Math.sin(SUN_ELEVATION),
    Math.cos(SUN_ELEVATION) * Math.sin(SUN_AZIMUTH),
  ).multiplyScalar(SUN_DISTANCE)
  group.add(sun, sun.target, new THREE.HemisphereLight('#bcd4ff', '#3b2a1e', 0.6))
}

const SATURATION = Uint8Array.from({ length: SATURATION_STEPS }, (_, i) => 255 * (1 - Math.exp(-SATURATION_K * i / (SATURATION_STEPS - 1))))
const saturate = (amount) => SATURATION[(Math.min(amount, 1) * (SATURATION_STEPS - 1) + 0.5) | 0]

function createTrailTexture(sim) {
  const { n } = sim.field
  const pixels = new Uint8Array(n * n * 4)
  const texture = new THREE.DataTexture(pixels, n, n)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  return {
    texture,
    update() {
      const { data } = sim.field
      for (let i = 0; i < n * n; i++) {
        pixels[i * 4] = saturate(data[i * 3] + data[i * 3 + 1])
        pixels[i * 4 + 1] = saturate(data[i * 3 + 2])
      }
      texture.needsUpdate = true
    },
  }
}

export function create(scene, sim, origin, seed) {
  const group = new THREE.Group()
  group.position.copy(origin)
  scene.add(group)

  const field = createHeightField(seed)
  const { heightAt } = field
  const soil = createSoilMaterial()
  const terrain = createTerrainMesh(heightAt, soil.material)
  paintSoil(terrain.geometry)
  group.add(terrain)
  const trails = createTrailTexture(sim)
  soil.trail.value = trails.texture
  const scatter = createScatter(sim, field, seed)
  group.add(scatter.group)
  addProvisionalLights(group)

  const crowd = createCrowd(sim, heightAt)
  group.add(crowd.mesh)

  let trailsUploadedAt = -Infinity
  return {
    obstacles: scatter.obstacles,
    update(alpha, time) {
      if (time - trailsUploadedAt >= TRAIL_INTERVAL) {
        trails.update()
        trailsUploadedAt = time
      }
      crowd.update(time)
    },
  }
}
