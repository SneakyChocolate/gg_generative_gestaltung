// Exaggeration t' = clamp(0.5 + 2 (t - 0.5), 0, 1) from ticket NS-088
import * as THREE from 'three'
import { createStudio } from '../render/station3/hero.js'
import { FLAT_SPOT } from '../render/station3/nest.js'
import { ANT_LENGTH } from '../render/station3/crowd.js'
import { formOf } from '../render/station3/phenotype.js'
import { MEAN_KEYS } from '../sim/stats.js'
import { isSplit } from '../render/morph.js'

const EXAGGERATION = 2
const HALF_GAP = 0.17
const TOWARDS_CAMERA = THREE.MathUtils.degToRad(25)
const CLEAR_SECONDS = 1.5
const VIEW_RADIUS = 0.4
const BUILD_MILLISECONDS = 3
const DUST_COLOR = new THREE.Color(0.16, 0.13, 0.1)
const DESATURATION = 0.45
const DUST_COVER = 0.18
const DUST_ROUGHNESS = 0.75
const DUST_CLEARCOAT = 0.25

export const ANCESTOR_FRAME = { x: FLAT_SPOT.x, z: FLAT_SPOT.z, yaw: Math.atan2(-FLAT_SPOT.x, FLAT_SPOT.z) }

function fade(color) {
  const grey = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
  return color.lerp(new THREE.Color(grey, grey, grey), DESATURATION).lerp(DUST_COLOR, DUST_COVER)
}

function addDust(materials, uniforms) {
  for (const material of materials) {
    fade(material.color)
    const { local } = material.userData
    if (local?.uMarginColor) fade(local.uMarginColor.value)
    if (local?.uTransColor) fade(local.uTransColor.value)
    material.roughness = Math.max(material.roughness, DUST_ROUGHNESS)
    if (material.clearcoat) material.clearcoat *= DUST_CLEARCOAT
  }
  uniforms.uJobTint.value = fade(uniforms.uJobTint.value.clone())
  uniforms.uJobAccent.value = fade(uniforms.uJobAccent.value.clone())
}

function meanForm(sim, day) {
  const { genes } = sim.params
  const exaggerated = Object.entries(genes).map(([gene, [low, high]]) => {
    const position = (sim.stats[MEAN_KEYS[gene]][day] - low) / (high - low)
    return [gene, low + THREE.MathUtils.clamp(0.5 + EXAGGERATION * (position - 0.5), 0, 1) * (high - low)]
  })
  return formOf(Object.fromEntries(exaggerated), genes)
}

export function createAncestors(sim, heightAt, renderer, clearing) {
  const group = new THREE.Group()
  const turn = new THREE.Matrix4().makeRotationY(-ANCESTOR_FRAME.yaw)
  const right = new THREE.Vector3(1, 0, 0).applyMatrix4(turn)
  const front = new THREE.Vector3(0, 0, 1).applyMatrix4(turn)
  const up = new THREE.Vector3(0, 1, 0)
  const center = new THREE.Vector3(FLAT_SPOT.x, heightAt(FLAT_SPOT.x, FLAT_SPOT.z), FLAT_SPOT.z)
  const view = new THREE.Frustum()
  const projection = new THREE.Matrix4()
  const bounds = new THREE.Sphere(center, VIEW_RADIUS)

  let ants = []
  let labels = ''
  let approaching = false
  let shown = false
  let updatedAt = null

  function createOne(day, side, tune) {
    const forward = right.clone().multiplyScalar(-side * Math.cos(TOWARDS_CAMERA)).addScaledVector(front, Math.sin(TOWARDS_CAMERA))
    const position = center.clone().addScaledVector(right, side * HALF_GAP)
    position.y = heightAt(position.x, position.z)
    const form = meanForm(sim, day)
    return { studio: createStudio(renderer, group, { tune, buildMilliseconds: BUILD_MILLISECONDS }), subject: { form, gaster: 1, job: 0 }, position, forward, clock: side * 10 }
  }

  function choose() {
    const today = sim.stats.population.length
    if (!today) return
    const alive = sim.agents.count > 0
    ants = [createOne(0, -1, addDust)]
    if (alive) ants.push(createOne(today - 1, 1))
    labels = ['Tag 1', alive ? `Tag ${today}` : '']
  }

  function offScreen(camera) {
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    return !view.intersectsSphere(bounds)
  }

  function pose({ studio, subject, position, forward, clock }, elapsed, time, camera) {
    studio.model.ant.update(elapsed, time + clock, { mode: 'stehen', speed: 0 })
    studio.model.crumb.visible = false
    studio.holder.matrix.makeBasis(forward, up, new THREE.Vector3().crossVectors(forward, up))
    studio.place(ANT_LENGTH * subject.form.size, position, camera)
    studio.holder.visible = true
  }

  return {
    group,
    get labels() {
      return shown ? labels : ''
    },
    prepare(isApproaching) {
      approaching = isApproaching
      if (!ants.length) choose()
    },
    update(time, camera, busy) {
      const elapsed = Math.min(time - (updatedAt ?? time), 0.1)
      updatedAt = time
      if (!ants.length) return
      group.visible = !isSplit()
      if (!group.visible) {
        clearing.value = Math.max(clearing.value - elapsed / CLEAR_SECONDS, 0)
        return
      }
      if (!shown) {
        const next = ants.find(({ studio }) => !studio.loaded)
        if (next) {
          if (!busy) next.studio.advance(next.subject, camera)
          return
        }
        shown = approaching || offScreen(camera)
        if (!shown) {
          for (const { studio } of ants) studio.holder.visible = false
          return
        }
      }
      clearing.value = Math.min(clearing.value + elapsed / CLEAR_SECONDS, 1)
      for (const ant of ants) pose(ant, elapsed, time, camera)
    },
    dispose() {
      for (const { studio } of ants) studio.clear()
      ants = []
      shown = false
    },
  }
}
