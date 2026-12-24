// Domain warping and fBM after Inigo Quilez, https://iquilezles.org/articles/warp/ and https://iquilezles.org/articles/fbm/
import * as THREE from 'three'
import { mulberry32, noise2, smoothstep } from './noise.js'
import { FLAT_SPOT, flatness, moundHeight } from './nest.js'

const SIZE = 30
const HALF = SIZE / 2
const SEGMENTS = 256
const RING_LOOPS = 91
const RING_STEP = 0.15
const RING_GROWTH = 1.023
const SWELL_HEIGHT = 7
const SWELL_FREQUENCY = 0.06
const SWELL_REACH = 35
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
    const beyond = Math.max(Math.abs(x), Math.abs(z)) - HALF
    if (beyond <= 0) return relief + crumbs
    const swell = SWELL_HEIGHT * smoothstep(0, SWELL_REACH, beyond) * (noise2(x * SWELL_FREQUENCY + oz, z * SWELL_FREQUENCY + ox) - 0.35)
    return relief + crumbs + swell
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

function plateOutline() {
  const row = SEGMENTS + 1
  const side = Array.from({ length: SEGMENTS }, (_, i) => i)
  return [
    ...side.map((i) => i),
    ...side.map((i) => i * row + SEGMENTS),
    ...side.map((i) => SEGMENTS * row + SEGMENTS - i),
    ...side.map((i) => (SEGMENTS - i) * row),
  ]
}

function addRing(plate) {
  const outline = plateOutline()
  const positions = Array.from(plate.attributes.position.array)
  const uvs = Array.from(plate.attributes.uv.array)
  const indices = Array.from(plate.index.array)
  const plateIndices = indices.length
  let inner = outline
  let scale = 1
  for (let loop = 0; loop < RING_LOOPS; loop++) {
    scale += RING_STEP * RING_GROWTH ** loop / HALF
    const outer = outline.map((corner) => {
      const x = positions[corner * 3] * scale
      const z = positions[corner * 3 + 2] * scale
      positions.push(x, 0, z)
      uvs.push(x / SIZE + 0.5, 0.5 - z / SIZE)
      return positions.length / 3 - 1
    })
    outline.forEach((_, i) => {
      const next = (i + 1) % outline.length
      indices.push(inner[i], inner[next], outer[i], inner[next], outer[next], outer[i])
    })
    inner = outer
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.addGroup(0, plateIndices, 0)
  geometry.addGroup(plateIndices, indices.length - plateIndices, 1)
  return geometry
}

export function createTerrainMesh(heightAt, plateMaterial, ringMaterial) {
  const geometry = addRing(new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2))
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) position.setY(i, heightAt(position.getX(i), position.getZ(i)))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, [plateMaterial, ringMaterial])
  mesh.receiveShadow = true
  return mesh
}
