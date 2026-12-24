// Rocks after ../../ha5/rocks.js; Poisson disk after Bridson (2007), Fast Poisson Disk Sampling in Arbitrary Dimensions
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { fbm3, mulberry32, noise2, poissonDisk } from './noise.js'
import { anchor } from '../morph.js'

const S = 30 / 4000
const AREA = 27
const PALLET_RADIUS = 30 * S
const CLEARANCE = 2

const ROCK_MIN_DIST = 3
const ROCK_COUNT = [8, 14]
const ROCK_RADIUS = [0.25, 0.85]
const ROCK_SQUASH = 0.6
const ROCK_SINK = 0.3
const ROCK_COLOR = new THREE.Color('#7a6a58')
const ROCK_DETAIL = 3

const NEEDLE_COUNT = 3000
const NEEDLE_RADIUS = 0.012
const NEEDLE_LENGTH = 0.35
const NEEDLE_LENGTH_SPREAD = 0.2
const NEEDLE_BEND = 0.01
const NEEDLE_OLD = new THREE.Color('#4e2e1a')
const NEEDLE_FRESH = new THREE.Color('#94632e')
const NEEDLE_CLUSTER_FREQUENCY = 0.3

const SPROUT_MIN_DIST = 2
const SPROUT_COUNT = [10, 20]
const SPROUT_HEIGHT = 0.12

const rangeOf = (random, [a, b]) => a + (b - a) * random()

export function blocked(sim, x, z, radius) {
  const nestDistance = Math.hypot(x - sim.nest.x * S, z - sim.nest.y * S)
  if (nestDistance < sim.nest.radius * S + CLEARANCE + radius) return true
  return sim.food.some((pallet) => Math.hypot(x - pallet.x * S, z - pallet.y * S) < CLEARANCE)
}

function poissonPoints(random, minDist) {
  return poissonDisk(AREA, AREA, minDist, random).map(([x, z]) => [x - AREA / 2, z - AREA / 2])
}

export function createRockGeometry(random, radius) {
  const offset = random() * 100
  const icosahedron = new THREE.IcosahedronGeometry(radius, ROCK_DETAIL)
  icosahedron.deleteAttribute('normal')
  icosahedron.deleteAttribute('uv')
  const geometry = mergeVertices(icosahedron)
  const position = geometry.attributes.position
  const direction = new THREE.Vector3()
  const colors = new Float32Array(position.count * 3)
  const tint = 0.75 + 0.5 * random()
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize()
    const detail = fbm3(direction.x * 2.2 + offset, direction.y * 2.2, direction.z * 2.2, 5)
    direction.multiplyScalar(radius * (1 + 0.6 * (detail - 0.5)))
    position.setXYZ(i, direction.x, direction.y * ROCK_SQUASH, direction.z)
    const shade = tint * (0.85 + 0.3 * fbm3(direction.x * 9 + offset, direction.y * 9, direction.z * 9, 2))
    colors.set([ROCK_COLOR.r * shade, ROCK_COLOR.g * shade, ROCK_COLOR.b * shade], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function createRocks(sim, field, random) {
  const candidates = poissonPoints(random, ROCK_MIN_DIST)
  const count = Math.round(rangeOf(random, ROCK_COUNT))
  const rocks = []
  const geometries = []
  for (const [x, z] of candidates) {
    if (rocks.length === count) break
    const r = rangeOf(random, ROCK_RADIUS)
    if (blocked(sim, x, z, r)) continue
    rocks.push({ x, z, r })
    const geometry = createRockGeometry(random, r)
    geometry.rotateY(random() * Math.PI * 2)
    geometry.translate(x, field.heightAt(x, z) - ROCK_SINK * r, z)
    geometries.push(anchor(geometry, x, field.heightAt(x, z), z))
  }
  const mesh = new THREE.Mesh(mergeGeometries(geometries), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.1 }))
  mesh.castShadow = true
  mesh.receiveShadow = true
  return { mesh, rocks }
}

function createNeedleGeometry() {
  const geometry = new THREE.CylinderGeometry(0.85 * NEEDLE_RADIUS, 0.85 * NEEDLE_RADIUS, NEEDLE_LENGTH, 3, 3, true).rotateZ(Math.PI / 2)
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const along = 2 * position.getX(i) / NEEDLE_LENGTH
    const taper = Math.max(1 - along ** 8, 0.2) * (1 - 0.2 * along)
    position.setXYZ(i, position.getX(i), 0.85 * taper * position.getY(i), taper * position.getZ(i) + NEEDLE_BEND * (1 - along * along))
  }
  geometry.computeVertexNormals()
  return geometry
}

export function createNeedleMesh(count) {
  const geometry = createNeedleGeometry()
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.1 }), count)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

const along = new THREE.Vector3()
const center = new THREE.Vector3()
const rotation = new THREE.Quaternion()
const matrix = new THREE.Matrix4()
const scale = new THREE.Vector3()
const xAxis = new THREE.Vector3(1, 0, 0)

export function layNeedle(mesh, index, field, { x, z, yaw, stretch, thickness, lift, color }) {
  const half = stretch * NEEDLE_LENGTH / 2
  const dx = Math.cos(yaw) * half
  const dz = Math.sin(yaw) * half
  const yA = field.heightAt(x - dx, z - dz)
  const yB = field.heightAt(x + dx, z + dz)
  const resting = Math.max(field.heightAt(x, z), (yA + yB) / 2)
  scale.set(stretch, thickness, thickness)
  along.set(2 * dx, yB - yA, 2 * dz).normalize()
  center.set(x, resting + NEEDLE_RADIUS + lift, z)
  mesh.setMatrixAt(index, matrix.compose(center, rotation.setFromUnitVectors(xAxis, along), scale))
  mesh.setColorAt(index, color)
}

function createNeedles(sim, field, rocks, random) {
  const mesh = createNeedleMesh(NEEDLE_COUNT)
  const color = new THREE.Color()
  const longest = NEEDLE_LENGTH * (1 + NEEDLE_LENGTH_SPREAD) / 2
  let placed = 0
  while (placed < NEEDLE_COUNT) {
    const x = (random() - 0.5) * AREA
    const z = (random() - 0.5) * AREA
    if (random() > noise2(x * NEEDLE_CLUSTER_FREQUENCY + 50, z * NEEDLE_CLUSTER_FREQUENCY + 50) ** 2) continue
    if (Math.hypot(x - sim.nest.x * S, z - sim.nest.y * S) < sim.nest.radius * S + longest) continue
    if (sim.food.some((pallet) => Math.hypot(x - pallet.x * S, z - pallet.y * S) < PALLET_RADIUS + longest)) continue
    if (rocks.some((rock) => Math.hypot(x - rock.x, z - rock.z) < rock.r + longest)) continue
    const stretch = 1 + NEEDLE_LENGTH_SPREAD * (2 * random() - 1)
    const yaw = random() * Math.PI * 2
    color.lerpColors(NEEDLE_OLD, NEEDLE_FRESH, random() ** 2)
    const thickness = field.flatness(x, z) > 0 ? 0 : 1
    layNeedle(mesh, placed, field, { x, z, yaw, stretch, thickness, lift: 0, color })
    placed++
  }
  return mesh
}

function createSproutGeometry() {
  const stem = new THREE.CylinderGeometry(0.003, 0.004, SPROUT_HEIGHT, 4).translate(0, SPROUT_HEIGHT / 2, 0)
  const leaf = (side) => new THREE.CircleGeometry(0.025, 8)
    .scale(1.6, 0.8, 1)
    .translate(0.035, 0, 0)
    .rotateX(-Math.PI / 2 + 0.35)
    .rotateY(side * Math.PI / 2 + Math.PI / 2)
    .translate(0, SPROUT_HEIGHT, 0)
  const parts = [stem, leaf(1), leaf(-1)].map((part) => part.toNonIndexed())
  const tints = [new THREE.Color('#8f9a55'), new THREE.Color('#5f8a2e'), new THREE.Color('#5f8a2e')]
  parts.forEach((part, i) => {
    part.deleteAttribute('uv')
    const colors = new Float32Array(part.attributes.position.count * 3)
    for (let k = 0; k < colors.length; k += 3) colors.set([tints[i].r, tints[i].g, tints[i].b], k)
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  })
  return mergeGeometries(parts)
}

function createSprouts(sim, field, rocks, random) {
  const spots = poissonPoints(random, SPROUT_MIN_DIST)
    .filter(([x, z]) => !blocked(sim, x, z, 0) && !rocks.some((rock) => Math.hypot(x - rock.x, z - rock.z) < rock.r + 0.3))
    .slice(0, Math.round(rangeOf(random, SPROUT_COUNT)))
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.1, side: THREE.DoubleSide })
  const mesh = new THREE.InstancedMesh(createSproutGeometry(), material, spots.length)
  mesh.castShadow = true
  const dummy = new THREE.Object3D()
  spots.forEach(([x, z], i) => {
    dummy.position.set(x, field.heightAt(x, z), z)
    dummy.rotation.set((random() - 0.5) * 0.3, random() * Math.PI * 2, (random() - 0.5) * 0.3)
    dummy.scale.setScalar(0.7 + 0.6 * random())
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  })
  return { mesh, spots }
}

export function createScatter(sim, field, seed) {
  const random = mulberry32(seed ^ 0x5ca77e5)
  const group = new THREE.Group()
  const { mesh, rocks } = createRocks(sim, field, random)
  const needles = createNeedles(sim, field, rocks, random)
  const sprouts = createSprouts(sim, field, rocks, random)
  group.add(mesh, needles, sprouts.mesh)
  const obstacles = rocks.map(({ x, z, r }) => ({ x: x / S, y: z / S, r: r / S }))
  const occupied = [...rocks, ...sprouts.spots.map(([x, z]) => ({ x, z, r: 0 }))]
  return { group, obstacles, occupied }
}
