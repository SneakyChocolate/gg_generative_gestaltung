// Domain warping and fBM after Inigo Quilez, https://iquilezles.org/articles/warp/ and https://iquilezles.org/articles/fbm/
import * as THREE from 'three'
import { mulberry32, noise2, smoothstep } from './noise.js'
import { FLAT_SPOT, flatness, moundHeight } from './nest.js'

const SIZE = 30
const HALF = SIZE / 2
const SEGMENTS = 256
const RIM_WIDTH = 1.5
const RIM_HEIGHT = -0.5
const FREQUENCY = 0.12
const AMPLITUDE = 0.8
const WARP = 4
const CRUMB_AMPLITUDE = 0.04
const CRUMB_FREQUENCY = 3.5
const NORMAL_STEP = 0.05
const SEED_RANGE = 1000

function fbm(x, y) {
  let sum = 0
  let amp = 0.5
  for (let i = 0; i < 4; i++) {
    sum += amp * noise2(x, y)
    ;[x, y] = [1.6 * x - 1.2 * y, 1.2 * x + 1.6 * y]
    amp *= 0.5
  }
  return sum
}

export function createHeightField(seed) {
  const random = mulberry32(seed)
  const ox = random() * SEED_RANGE
  const oz = random() * SEED_RANGE

  function groundAt(x, z) {
    const px = x * FREQUENCY + ox
    const pz = z * FREQUENCY + oz
    const qx = fbm(px, pz)
    const qz = fbm(px + 5.2, pz + 1.3)
    const relief = AMPLITUDE * (fbm(px + WARP * qx, pz + WARP * qz) - 0.5)
    const crumbs = CRUMB_AMPLITUDE * (noise2(x * CRUMB_FREQUENCY + ox, z * CRUMB_FREQUENCY + oz) - 0.5)
    const inside = smoothstep(HALF, HALF - RIM_WIDTH, Math.max(Math.abs(x), Math.abs(z)))
    return RIM_HEIGHT + (relief + crumbs - RIM_HEIGHT) * inside
  }

  const flatLevel = groundAt(FLAT_SPOT.x, FLAT_SPOT.z)

  function heightAt(x, z) {
    const height = groundAt(x, z) + moundHeight(x, z)
    return height + (flatLevel - height) * flatness(x, z)
  }

  function normalAt(x, z, target = new THREE.Vector3()) {
    const e = NORMAL_STEP
    const dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e)
    const dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)
    return target.set(-dx, 1, -dz).normalize()
  }

  return { heightAt, normalAt, flatness }
}

export function createTerrainMesh(heightAt, material) {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) position.setY(i, heightAt(position.getX(i), position.getZ(i)))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}
