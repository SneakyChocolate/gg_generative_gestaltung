import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { mulberry32, noise2 } from './noise.js'
import { soilColor } from './soilMaterial.js'

const COUNT = 9000
const S = 30 / 4000
const NEST_COVER = 2.6
const FOOD_CLEARANCE = 2
const AREA = 29.6
const CLUSTER_FREQUENCY = 0.9
const RADIUS = [0.012, 0.055]
const FLATTEN = [0.45, 0.8]
const SINK = 0.12
const SHADE = [0.5, 1.2]
const PEBBLE_SHARE = 0.03
const PEBBLE = new THREE.Color('#8a755c')

const rangeOf = (random, [a, b]) => a + (b - a) * random()

function createClodGeometry(random) {
  const icosahedron = new THREE.IcosahedronGeometry(1, 0)
  icosahedron.deleteAttribute('normal')
  icosahedron.deleteAttribute('uv')
  const geometry = mergeVertices(icosahedron)
  const { position } = geometry.attributes
  const vertex = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i).multiplyScalar(rangeOf(random, [0.55, 1.35]))
    position.setXYZ(i, vertex.x, vertex.y, vertex.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function createClods(sim, field, material, seed) {
  const random = mulberry32(seed ^ 0x0c10d5)
  const mesh = new THREE.InstancedMesh(createClodGeometry(random), material, COUNT)
  mesh.castShadow = true
  mesh.receiveShadow = true
  const clod = new THREE.Object3D()
  const color = new THREE.Color()
  const normal = new THREE.Vector3()
  let placed = 0
  while (placed < COUNT) {
    const x = (random() - 0.5) * AREA
    const z = (random() - 0.5) * AREA
    if (random() > noise2(x * CLUSTER_FREQUENCY, z * CLUSTER_FREQUENCY) ** 3) continue
    const size = RADIUS[0] + (RADIUS[1] - RADIUS[0]) * random() ** 4
    if (field.flatness(x, z) > 0 || Math.hypot(x, z) < NEST_COVER) continue
    if (sim.food.some((pallet) => Math.hypot(x - pallet.x * S, z - pallet.y * S) < FOOD_CLEARANCE)) continue
    const y = field.heightAt(x, z)
    clod.position.set(x, y + SINK * size, z)
    clod.rotation.set(0.6 * (random() - 0.5), 2 * Math.PI * random(), 0.6 * (random() - 0.5))
    clod.scale.set(size, size * rangeOf(random, FLATTEN), size * rangeOf(random, [0.7, 1.2]))
    clod.updateMatrix()
    mesh.setMatrixAt(placed, clod.matrix)
    if (random() < PEBBLE_SHARE) color.copy(PEBBLE)
    else soilColor(color, x, y, z, 1 - field.normalAt(x, z, normal).y).multiplyScalar(rangeOf(random, SHADE))
    mesh.setColorAt(placed++, color)
  }
  return mesh
}
