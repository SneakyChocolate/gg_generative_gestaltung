import * as THREE from 'three'
import { createHeightField, createTerrainMesh } from './terrain.js'
import { createScatter } from './scatter.js'
import { createClods } from './clods.js'
import { createNest } from './nest.js'
import { createSurroundings } from './surroundings.js'
import { createSoilMaterial, paintSoil } from './soilMaterial.js'
import { createCrowd } from './crowd.js'
import { createFood } from './food.js'
import { smoothstep } from './noise.js'

const TRAIL_INTERVAL = 0.1
const HIDDEN_GAP = 0.5
const JOB_FADE_SECONDS = 3
const SATURATION_K = 3
const SATURATION_STEPS = 1024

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
  const terrain = createTerrainMesh(heightAt, soil.material, soil.ringMaterial)
  paintSoil(terrain.geometry)
  group.add(terrain)
  const trails = createTrailTexture(sim)
  soil.trail.value = trails.texture
  const scatter = createScatter(sim, field, seed)
  const surroundings = createSurroundings(sim, field, scatter, soil.ringMaterial, seed)
  group.add(scatter.group, createClods(sim, field, soil.clodMaterial, seed), createNest(field, seed), surroundings.group)

  const crowd = createCrowd(sim, heightAt)
  group.add(crowd.group)
  const food = createFood(sim, heightAt)
  group.add(food.group)

  let trailsUploadedAt = -Infinity
  let updatedAt = -Infinity
  let shownAt = 0
  return {
    obstacles: [...scatter.obstacles, ...surroundings.obstacles],
    haze: surroundings.haze,
    setWorldWeight: surroundings.setWeight,
    update(alpha, time, camera) {
      if (time - updatedAt > HIDDEN_GAP) shownAt = time
      updatedAt = time
      if (time - trailsUploadedAt >= TRAIL_INTERVAL) {
        trails.update()
        trailsUploadedAt = time
      }
      crowd.jobStrength.value = 1 - smoothstep(0, JOB_FADE_SECONDS, time - shownAt)
      crowd.update(alpha, time, camera)
      food.update(time)
    },
  }
}
