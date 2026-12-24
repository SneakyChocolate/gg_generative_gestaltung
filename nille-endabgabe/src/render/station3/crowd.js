import * as THREE from 'three'
import { createAntGeometry } from './antGeometry.js'
import { createAntMaterials } from './antMaterial.js'
import { antVisibility, nightness } from './nest.js'
import { nearestFoodKind } from './food.js'

const S = 30 / 4000
const ANT_LENGTH = 0.2
const STRIDE = 0.6
const PHASE_WRAP = 20 * Math.PI
const NORMAL_STEP = 0.08
const JOB_TINTS = ['royalblue', 'green', 'palegreen'].map((name) => new THREE.Color(name))

const instanced = (count, size) => new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage)

export function createCrowd(sim, heightAt = () => 0) {
  const { capacity } = sim.agents
  const geometry = createAntGeometry()
  const phase = instanced(capacity, 1)
  const tint = instanced(capacity, 3)
  const carry = instanced(capacity, 1)
  geometry.setAttribute('aPhase', phase)
  geometry.setAttribute('aTint', tint)
  geometry.setAttribute('aCarry', carry)
  const { material, depthMaterial, uTime } = createAntMaterials()
  const mesh = new THREE.InstancedMesh(geometry, material, capacity)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.customDepthMaterial = depthMaterial
  mesh.castShadow = true
  mesh.receiveShadow = true

  const matrix = new THREE.Matrix4()
  const up = new THREE.Vector3()
  const forward = new THREE.Vector3()
  const side = new THREE.Vector3()
  const scale = new THREE.Vector3()
  let renderedTick = -1
  let carriedKinds = new Map()

  return {
    mesh,
    update(time) {
      uTime.value = time
      if (sim.clock.tick === renderedTick) return
      renderedTick = sim.clock.tick
      const { count, id, x, y, heading, odometer, gSize, job, carrying } = sim.agents
      const stillCarried = new Map()
      const e = NORMAL_STEP
      const night = nightness(sim.clock, sim.params)
      for (let i = 0; i < count; i++) {
        const length = ANT_LENGTH * gSize[i]
        const px = x[i] * S
        const pz = y[i] * S
        const back = heightAt(px - e, pz)
        const front = heightAt(px + e, pz)
        const left = heightAt(px, pz - e)
        const right = heightAt(px, pz + e)
        const groundY = Math.max(heightAt(px, pz), (back + front) / 2, (left + right) / 2)
        up.set(back - front, 2 * e, left - right).normalize()
        forward.set(Math.cos(heading[i]), 0, Math.sin(heading[i]))
        forward.addScaledVector(up, -forward.dot(up)).normalize()
        side.crossVectors(forward, up)
        matrix.makeBasis(forward, up, side).scale(scale.setScalar(length * antVisibility(id[i], px, pz, night))).setPosition(px, groundY, pz)
        mesh.setMatrixAt(i, matrix)
        phase.array[i] = ((2 * Math.PI * odometer[i] * S) / (STRIDE * length)) % PHASE_WRAP
        JOB_TINTS[job[i]].toArray(tint.array, i * 3)
        if (carrying[i]) stillCarried.set(id[i], carriedKinds.get(id[i]) ?? nearestFoodKind(sim.food, x[i], y[i]))
        carry.array[i] = carrying[i] ? 1 + stillCarried.get(id[i]) : 0
      }
      carriedKinds = stillCarried
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
      phase.needsUpdate = true
      tint.needsUpdate = true
      carry.needsUpdate = true
    },
  }
}
