import * as THREE from 'three'
import { bakeAnt } from './bakeAnt.js'
import { createAntMaterials, STRIDE } from './antMaterial.js'
import { antVisibility, FLAT_SPOT } from './nest.js'
import { nearestFoodKind } from './food.js'
import { bendStep, createBend, createRide, crouchOf, rideStep } from './bend.js'
import { formOf, gasterOf } from './phenotype.js'
import * as morph from '../morph.js'

const S = 30 / 4000
export const ANT_LENGTH = 0.2
const SPLIT_SCALE = 2.5
const VISIBLE_LENGTH = 0.6 * ANT_LENGTH
const NORMAL_STEP = 0.08
const NEAR_ENTER = 3
const NEAR_LEAVE = 3.5
const LONGEST_VISIBLE_GAP = 4
const HEADING_FOLLOW = 0.4
const TILT_FOLLOW = 0.45
const SIM_HZ = 30
const GASTER_FOLLOW = 0.05
const GOLDEN_RATIO = 0.618034
const CLEARING_RADIUS = 0.45
const GASTER_CLEARANCE = 4

const mix = (a, b, t) => a + (b - a) * t
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

const createPose = () => ({ position: new THREE.Vector3(), up: new THREE.Vector3(), heading: 0, odometer: 0, scale: 0, head: 0, yaw: 0, pitch: 0, ride: 0, nod: 0 })

function blendPose(target, from, to, t) {
  target.position.lerpVectors(from.position, to.position, t)
  target.up.lerpVectors(from.up, to.up, t)
  target.heading = from.heading + turnTo(from.heading, to.heading) * t
  target.odometer = mix(from.odometer, to.odometer, t)
  target.scale = mix(from.scale, to.scale, t)
  target.head = mix(from.head, to.head, t)
  target.yaw = mix(from.yaw, to.yaw, t)
  target.pitch = mix(from.pitch, to.pitch, t)
  target.ride = mix(from.ride, to.ride, t)
  target.nod = mix(from.nod, to.nod, t)
  return target
}

function createLevel(geometry, material, shadow, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity)
  const perAnt = (name, itemSize) => {
    const attribute = new THREE.InstancedBufferAttribute(new Float32Array(capacity * itemSize), itemSize).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute(name, attribute)
    return attribute
  }
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.customDepthMaterial = shadow
  mesh.castShadow = true
  mesh.receiveShadow = true
  return { mesh, state: perAnt('aState', 4), form: perAnt('aForm', 4), bend: perAnt('aBend', 4), ride: perAnt('aRide', 2) }
}

function upload({ mesh, state, form, bend, ride }) {
  if (mesh.count === 0) return
  for (const attribute of [mesh.instanceMatrix, state, form, bend, ride]) {
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0, mesh.count * attribute.itemSize)
    attribute.needsUpdate = true
  }
}

export function createCrowd(sim, heightAt) {
  const { capacity } = sim.agents
  const nearAnt = bakeAnt('near')
  const materials = createAntMaterials(nearAnt.skeleton)
  const near = createLevel(nearAnt.geometry, materials.near, materials.shadow, capacity)
  const crowd = createLevel(bakeAnt('crowd').geometry, materials.crowd, materials.shadow, capacity)
  const group = new THREE.Group()
  group.add(near.mesh, crowd.mesh)

  const walkers = new Map()
  const matrix = new THREE.Matrix4()
  const forward = new THREE.Vector3()
  const side = new THREE.Vector3()
  const scale = new THREE.Vector3()
  const shown = createPose()
  const asked = createPose()
  const clearing = { value: 0 }
  const enlarge = { value: 0 }
  let renderedTick = -Infinity

  function readPose(pose, i) {
    const { x, y, heading, odometer, gSize, inside } = sim.agents
    const e = NORMAL_STEP
    let px = x[i] * S
    let pz = y[i] * S
    const dx = px - FLAT_SPOT.x
    const dz = pz - FLAT_SPOT.z
    const distance = Math.hypot(dx, dz)
    if (distance < 2 * CLEARING_RADIUS) {
      const push = 1 + clearing.value * ((CLEARING_RADIUS + distance ** 2 / (4 * CLEARING_RADIUS)) / Math.max(distance, 1e-3) - 1)
      px = FLAT_SPOT.x + dx * push
      pz = FLAT_SPOT.z + dz * push
    }
    const back = heightAt(px - e, pz)
    const front = heightAt(px + e, pz)
    const left = heightAt(px, pz - e)
    const right = heightAt(px, pz + e)
    pose.position.set(px, Math.max(heightAt(px, pz), (back + front) / 2, (left + right) / 2), pz)
    pose.up.set(back - front, 2 * e, left - right).normalize()
    pose.heading = heading[i]
    pose.odometer = odometer[i]
    pose.scale = ANT_LENGTH * gSize[i] * (inside[i] ? 0 : antVisibility(px, pz))
  }

  const climbOf = ({ up, heading }) => -(up.x * Math.cos(heading) + up.z * Math.sin(heading))

  function bendBody({ bend, from, to }, gap) {
    const turnRate = turnTo(from.heading, to.heading) * SIM_HZ / gap
    const pitchRate = (climbOf(to) - climbOf(from)) * SIM_HZ / gap
    for (let step = 0; step < gap; step++) bendStep(bend, turnRate, pitchRate)
    to.head = bend.head
    to.yaw = bend.yaw
    to.pitch = bend.pitch
  }

  function rideOver({ ride, from, to, form, crouch, carried }, gap) {
    const climb = (to.position.y - from.position.y) / (ANT_LENGTH * form.size) * SIM_HZ / gap
    for (let step = 0; step < gap; step++) rideStep(ride, climb, crouch, carried > 0)
    to.ride = ride.height
    to.nod = ride.nod
    to.pitch -= GASTER_CLEARANCE * ride.height
  }

  function followTick() {
    const { tick } = sim.clock
    const gap = tick - renderedTick
    if (gap === 0) return
    renderedTick = tick
    if (gap < 0 || gap > LONGEST_VISIBLE_GAP) walkers.clear()
    const { count, id, x, y, energy, gSpeed, gSight, gDrunk, gSize, job, carrying, inside } = sim.agents
    const { genes, E_MAX } = sim.params
    for (let i = 0; i < count; i++) {
      const gaster = gasterOf(energy[i], E_MAX)
      let walker = walkers.get(id[i])
      const isNew = !walker
      if (isNew) {
        const form = formOf({ speed: gSpeed[i], sight: gSight[i], drunk: gDrunk[i], size: gSize[i] }, genes)
        const crouch = crouchOf(form.legs)
        walker = { from: createPose(), to: createPose(), isNear: false, carried: 0, bend: createBend(), ride: createRide(crouch), crouch, form, gaster, strideLength: STRIDE * ANT_LENGTH * form.size * form.legs, job: job[i], seed: (id[i] * GOLDEN_RATIO) % 1 }
        walkers.set(id[i], walker)
      }
      [walker.from, walker.to] = [walker.to, walker.from]
      readPose(walker.to, i)
      if (!isNew) {
        walker.to.heading = walker.from.heading + turnTo(walker.from.heading, walker.to.heading) * HEADING_FOLLOW
        walker.to.up.lerpVectors(walker.from.up, walker.to.up, TILT_FOLLOW).normalize()
        bendBody(walker, gap)
      }
      if (!carrying[i]) walker.carried = 0
      else if (!walker.carried) walker.carried = 1 + nearestFoodKind(sim.food, x[i], y[i])
      if (!isNew) rideOver(walker, gap)
      blendPose(walker.from, isNew ? walker.to : walker.from, walker.to, 1 - 1 / gap)
      walker.gaster = mix(walker.gaster, gaster, GASTER_FOLLOW)
      walker.isInside = inside[i] === 1
      walker.tick = tick
    }
    for (const [key, walker] of walkers) if (walker.tick !== tick) walkers.delete(key)
  }

  function placeAt(walker, alpha) {
    const { position, up, heading, odometer, scale: length, head, yaw, pitch, ride, nod } = blendPose(shown, walker.from, walker.to, alpha)
    const wave = morph.weight(position.x, position.z)
    position.y *= wave
    up.normalize()
    forward.set(Math.cos(heading), 0, Math.sin(heading))
    forward.addScaledVector(up, -forward.dot(up)).normalize()
    side.crossVectors(forward, up)
    return { position, up, forward, side, wave, length, head, yaw, pitch, ride, nod, phase: ((odometer * S) / walker.strideLength) % 1 }
  }

  function draw(walker, alpha, cameraPosition) {
    const { position, up, wave, length, phase, head, yaw, pitch, ride: height, nod } = placeAt(walker, alpha)
    walker.isNear = position.distanceTo(cameraPosition) < (walker.isNear ? NEAR_LEAVE : NEAR_ENTER)
    const { mesh, state, form, bend, ride } = walker.isNear ? near : crowd
    const { legs, antennae, eyes, head: headScale } = walker.form
    mesh.setMatrixAt(mesh.count, matrix.makeBasis(forward, up, side).scale(scale.setScalar(length * morph.pop(wave) * (1 + (SPLIT_SCALE - 1) * enlarge.value))).setPosition(position))
    state.setXYZW(mesh.count, phase, walker.seed, walker.job, walker.carried)
    form.setXYZW(mesh.count, legs, antennae, eyes, headScale)
    bend.setXYZW(mesh.count, walker.gaster, head, yaw, pitch)
    ride.setXY(mesh.count, height, nod)
    mesh.count++
  }

  return {
    group,
    jobStrength: materials.uJobStrength,
    clearing,
    enlarge,
    poseOf(id, alpha) {
      const walker = walkers.get(id)
      if (!walker) return null
      const { position, heading, scale: length } = blendPose(asked, walker.from, walker.to, alpha)
      position.y *= morph.weight(position.x, position.z)
      return { position, heading, visible: length > VISIBLE_LENGTH, isInside: walker.isInside }
    },
    follow: followTick,
    walkerOf(id, alpha) {
      const walker = walkers.get(id)
      return walker ? { walker, ...placeAt(walker, alpha) } : null
    },
    update(alpha, time, camera, hero) {
      materials.uTime.value = time
      followTick()
      near.mesh.count = crowd.mesh.count = 0
      for (const [id, walker] of walkers) {
        if (id !== hero.shownId) draw(walker, alpha, camera.position)
      }
      upload(near)
      upload(crowd)
    },
  }
}
