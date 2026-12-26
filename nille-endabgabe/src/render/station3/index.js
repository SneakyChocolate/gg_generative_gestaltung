import * as THREE from 'three'
import { createHeightField, createTerrainMesh } from './terrain.js'
import { createScatter } from './scatter.js'
import { createClods } from './clods.js'
import { createNest, needleHeight } from './nest.js'
import { createSurroundings } from './surroundings.js'
import { setBreeze, swayInBreeze } from './plants.js'
import { createSoilMaterial, paintSoil } from './soilMaterial.js'
import { createCrowd } from './crowd.js'
import { createFood } from './food.js'
import { createHero } from './hero.js'
import { createAncestors } from '../../director/ancestors.js'
import { smoothstep } from './noise.js'
import * as morph from '../morph.js'

const TRAIL_INTERVAL = 0.1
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

export function create(scene, sim, origin, seed, renderer) {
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
  const surroundings = createSurroundings(sim, field, scatter, seed)
  const clods = createClods(sim, field, soil.clodMaterial, seed)
  const nest = createNest(field, seed)
  group.add(scatter.group, clods, nest, surroundings.group)

  const footingAt = (x, z) => heightAt(x, z) + needleHeight(x, z)
  const crowd = createCrowd(sim, footingAt)
  group.add(crowd.group)
  const hero = createHero(crowd, footingAt, renderer)
  group.add(hero.group)
  const ancestors = createAncestors(sim, heightAt, renderer, crowd.clearing)
  group.add(ancestors.group)
  const food = createFood(sim, heightAt)
  group.add(food.group)
  for (const thing of [scatter.group, clods, nest, food.group, ...surroundings.things]) morph.scaleWithWave(thing)
  surroundings.plants.forEach(swayInBreeze)

  let trailsUploadedAt = -Infinity
  let changedAt = -Infinity

  function dispose() {
    scene.remove(group)
    hero.dispose()
    ancestors.dispose()
    group.traverse((object) => {
      object.geometry?.dispose()
      object.customDepthMaterial?.dispose()
      for (const material of [object.material ?? []].flat()) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
        material.dispose()
      }
      if (object.isInstancedMesh) object.dispose()
    })
    trails.texture.dispose()
  }

  return {
    group,
    dispose,
    obstacles: [...scatter.obstacles, ...surroundings.obstacles],
    haze: surroundings.haze,
    heightAt,
    antPose: crowd.poseOf,
    hero,
    ancestors,
    setWorldWeight: surroundings.setWeight,
    enlargeAnts: crowd.enlarge,
    setFloorMap: (map) => { soil.floorMap.value = map },
    update(alpha, time, camera) {
      if (morph.uniforms.uFront.value < morph.FRONT_END || morph.isSplit()) changedAt = time
      if (time - trailsUploadedAt >= TRAIL_INTERVAL) {
        trails.update()
        trailsUploadedAt = time
      }
      crowd.jobStrength.value = 1 - smoothstep(0, JOB_FADE_SECONDS, time - changedAt)
      crowd.follow()
      hero.update(alpha, time, camera)
      ancestors.update(time, camera, hero.building)
      crowd.update(alpha, time, camera, hero)
      food.update(time)
      setBreeze(time, camera)
    },
  }
}
