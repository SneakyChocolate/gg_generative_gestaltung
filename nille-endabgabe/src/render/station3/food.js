// Golden angle spiral after Vogel (1979), A better way to construct the sunflower head, Mathematical Biosciences 44
// Wrap lighting after Green (2004), Real-Time Approximations to Subsurface Scattering, GPU Gems, chapter 16
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { mulberry32, noise3, smoothstep } from './noise.js'

const S = 30 / 4000
const PIECES = 40
const SHRINK_SECONDS = 0.2
const GROW_SECONDS = 1
const CATCH_UP_GAP = 0.5
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const RASPBERRY = 0
const SEEDS = 1

export const FOOD_RADIUS = 0.3

const DRUPELET_RADIUS = 0.075
const DRUPELET_DENTS = 0.18
const DRUPELET_ORBIT = FOOD_RADIUS - DRUPELET_RADIUS
const DRUPELET_SPREAD = THREE.MathUtils.degToRad(128)
const BERRY_STRETCH = 1.2
const BERRY_MAX_TILT = THREE.MathUtils.degToRad(75)
const BERRY_SINK = 0.06
const BITE_SLANT = 0.5
const BITE_JITTER = 0.12
const CORE_KNOBS = 14
const CORE_KNOB_RADIUS = 0.08
const CORE_ORBIT = 0.09
const CORE_SHRINKS_BELOW = 24
const CORE_COLOR = new THREE.Color(0.15, 0.028, 0.026)
const DRUPELET_DARK = new THREE.Color(0.065, 0.002, 0.008)
const DRUPELET_LIGHT = new THREE.Color(0.17, 0.005, 0.02)
const STYLE_COLOR = [9, 1500, 90]
const BRIGHTEST_COLOR = 'vec3(0.45, 0.22, 0.08)'

const SEED_HALF_LENGTH = 0.075
const SEED_RADIUS = 0.03
const SEED_SPREAD = FOOD_RADIUS - SEED_HALF_LENGTH
const SEED_TRIES = 12
const SEED_HEAP_SLOPE = 0.35
const SEED_PROBES = [-0.8, -0.4, 0, 0.4, 0.8].map((along) => along * SEED_HALF_LENGTH)
const SEED_SLOPES = [0, -0.2, 0.2, -0.4, 0.4, -0.6, 0.6, -0.8, 0.8]
const SEED_DARK = new THREE.Color('#3d2210')
const SEED_LIGHT = new THREE.Color('#c08a3e')

const X_AXIS = new THREE.Vector3(1, 0, 0)
const Y_AXIS = new THREE.Vector3(0, 1, 0)

const randomAt = (x, y) => mulberry32(Math.imul(Math.round(x * 16), 374761393) ^ Math.imul(Math.round(y * 16), 668265263))
const kindAt = (x, y) => (randomAt(x, y)() < 0.5 ? RASPBERRY : SEEDS)

export function nearestFoodKind(food, x, y) {
  let nearest = food[0]
  for (const source of food) {
    if (Math.hypot(source.x - x, source.y - y) < Math.hypot(nearest.x - x, nearest.y - y)) nearest = source
  }
  return kindAt(nearest.x, nearest.y)
}

function paint(geometry, shadeAt) {
  const { position } = geometry.attributes
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) colors.set(shadeAt(position.getX(i), position.getY(i), position.getZ(i)), i * 3)
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}

function createDrupeletGeometry() {
  const sphere = new THREE.SphereGeometry(1, 20, 14)
  const { position } = sphere.attributes
  const vertex = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i)
    const dent = DRUPELET_DENTS * (noise3(vertex.x * 1.6 + 7, vertex.y * 1.6 + 7, vertex.z * 1.6 + 7) - 0.5)
    position.setXYZ(i, ...vertex.multiplyScalar(1 + dent))
  }
  sphere.deleteAttribute('uv')
  sphere.deleteAttribute('normal')
  const smooth = mergeVertices(sphere)
  smooth.computeVertexNormals()
  const body = paint(smooth, (x, y) => {
    const occlusion = 0.25 + 0.75 * smoothstep(-0.3, 0.6, y)
    return [occlusion, occlusion, occlusion]
  })
  const styleCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.95, 0), new THREE.Vector3(0.1, 1.4, 0), new THREE.Vector3(0.55, 1.65, 0.1))
  const style = paint(new THREE.TubeGeometry(styleCurve, 5, 0.018, 4), () => STYLE_COLOR)
  style.deleteAttribute('uv')
  return mergeGeometries([body, style])
}

function createSeedGeometry() {
  const sphere = new THREE.SphereGeometry(1, 16, 12).rotateZ(-Math.PI / 2)
  sphere.deleteAttribute('uv')
  sphere.deleteAttribute('normal')
  const geometry = mergeVertices(sphere)
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const angle = Math.atan2(position.getZ(i), position.getY(i))
    const width = SEED_RADIUS * (1 - 0.35 * x) * (1 + 0.06 * Math.cos(4 * angle))
    position.setXYZ(i, x * SEED_HALF_LENGTH, position.getY(i) * width * 0.8, position.getZ(i) * width)
  }
  geometry.computeVertexNormals()
  return paint(geometry, (x, y, z) => {
    const along = x / SEED_HALF_LENGTH
    if (along > 0.88) return [1.8, 1.9, 2.2]
    const shade = 0.75 + 0.3 * Math.cos(8 * Math.atan2(z, y / 0.8))
    return [shade, shade, shade]
  })
}

function createRaspberryMaterial() {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, specularIntensity: 0.2, clearcoat: 0.3, clearcoatRoughness: 0.25, envMapIntensity: 0.2 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = min(diffuseColor.rgb, ${BRIGHTEST_COLOR});`)
      .replace('#include <lights_fragment_end>', /* glsl */ `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        vec3 sunDirection = directionalLights[0].direction;
        float facing = dot(normal, sunDirection);
        float wrapped = max(0.0, (facing + 0.6) / 1.6) - max(0.0, facing);
        float shining = pow(max(0.0, dot(geometryViewDir, -sunDirection)), 2.0) * (1.0 - abs(dot(normal, geometryViewDir)));
        reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb) * (0.2 * wrapped + 0.35 * shining);
      #endif
    `)
  }
  return material
}

function layRaspberry(random, groundAt) {
  const lean = random() * Math.PI * 2
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(lean), 0, Math.sin(lean)), random() * BERRY_MAX_TILT)
  const biteAngle = random() * Math.PI * 2
  const drupelets = Array.from({ length: PIECES }, (_, i) => {
    const progress = (i + 0.5) / PIECES
    const polar = Math.acos(1 - progress * (1 - Math.cos(DRUPELET_SPREAD)))
    const outward = new THREE.Vector3().setFromSphericalCoords(1, polar, i * GOLDEN_ANGLE)
    const position = outward.clone().multiplyScalar(DRUPELET_ORBIT)
    if (position.y > 0) position.y *= BERRY_STRETCH
    const size = DRUPELET_RADIUS * (0.8 + 0.2 * smoothstep(0, 0.3, progress)) * (0.93 + 0.14 * random())
    const rotation = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, outward)
      .multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, random() * Math.PI * 2))
    return {
      position: position.applyQuaternion(tilt),
      rotation: rotation.premultiply(tilt),
      scale: new THREE.Vector3(size, size * 1.08, size),
      color: new THREE.Color().lerpColors(DRUPELET_DARK, DRUPELET_LIGHT, random()),
    }
  })
  const lift = Math.max(...drupelets.map(({ position, scale }) => groundAt(position.x, position.z) - position.y + scale.x)) - BERRY_SINK
  const biteOrder = new Map(drupelets.map((drupelet) => {
    const { x, y, z } = drupelet.position
    return [drupelet, y + BITE_SLANT * (x * Math.cos(biteAngle) + z * Math.sin(biteAngle)) + BITE_JITTER * random()]
  }))
  drupelets.sort((a, b) => biteOrder.get(a) - biteOrder.get(b))
  const knobs = Array.from({ length: CORE_KNOBS }, (_, i) => {
    const outward = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + 0.5) / CORE_KNOBS), i * GOLDEN_ANGLE).applyQuaternion(tilt)
    return {
      position: outward.clone().multiplyScalar(CORE_ORBIT),
      rotation: new THREE.Quaternion().setFromUnitVectors(Y_AXIS, outward),
      scale: new THREE.Vector3().setScalar(CORE_KNOB_RADIUS),
      color: CORE_COLOR,
    }
  })
  const berry = [...knobs, ...drupelets]
  for (const { position } of berry) position.y += lift
  return berry
}

function restSeed(seed, placed) {
  const neighbours = placed.filter(({ position }) => Math.hypot(position.x - seed.position.x, position.z - seed.position.z) < 2 * (SEED_HALF_LENGTH + SEED_RADIUS))
  const probes = SEED_PROBES.map((along) => {
    const x = seed.position.x + along * Math.cos(seed.yaw)
    const z = seed.position.z + along * Math.sin(seed.yaw)
    let height = SEED_RADIUS * 0.5
    for (const other of neighbours) {
      for (const point of other.points) {
        const reach = 4 * SEED_RADIUS ** 2 * 0.8 - (point.x - x) ** 2 - (point.z - z) ** 2
        if (reach > 0) height = Math.max(height, point.y + Math.sqrt(reach))
      }
    }
    return { x, z, along, height }
  })
  const heightWith = (slope) => Math.max(...probes.map(({ along, height }) => height - slope * along))
  const slope = SEED_SLOPES.reduce((best, candidate) => (heightWith(candidate) < heightWith(best) ? candidate : best))
  seed.position.y = heightWith(slope)
  seed.points = probes.map(({ x, z, along }) => ({ x, z, y: seed.position.y + slope * along }))
  const direction = new THREE.Vector3(Math.cos(seed.yaw), slope, Math.sin(seed.yaw)).normalize()
  seed.rotation.setFromUnitVectors(X_AXIS, direction)
}

function dropSeed(random, placed) {
  const distance = SEED_SPREAD * Math.sqrt(random())
  const angle = random() * Math.PI * 2
  const seed = {
    position: new THREE.Vector3(distance * Math.cos(angle), 0, distance * Math.sin(angle)),
    yaw: random() * Math.PI * 2,
    rotation: new THREE.Quaternion(),
    scale: new THREE.Vector3().setScalar(0.85 + 0.25 * random()),
    color: new THREE.Color().lerpColors(SEED_DARK, SEED_LIGHT, random()),
  }
  restSeed(seed, placed)
  seed.effort = seed.position.y + SEED_HEAP_SLOPE * distance
  return seed
}

function laySeeds(random, groundAt) {
  const seeds = []
  for (let i = 0; i < PIECES; i++) {
    const tries = Array.from({ length: SEED_TRIES }, () => dropSeed(random, seeds))
    seeds.push(tries.reduce((best, seed) => (seed.effort < best.effort ? seed : best)))
  }
  for (const { position } of seeds) position.y += groundAt(position.x, position.z)
  return seeds
}

function createPieceMesh(geometry, material, slotCount, slotSize) {
  const mesh = new THREE.InstancedMesh(geometry, material, slotCount * slotSize)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(slotCount * slotSize * 3), 3)
  geometry.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(new Float32Array(slotCount * slotSize * 3), 3))
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.castShadow = true
  mesh.receiveShadow = true
  return { mesh, slotSize, takenSlots: new Array(slotCount).fill(false) }
}

export function createFood(sim, heightAt) {
  const slotCount = sim.food.length
  const seedMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.2 })
  const kinds = {
    [RASPBERRY]: { lay: layRaspberry, ...createPieceMesh(createDrupeletGeometry(), createRaspberryMaterial(), slotCount, CORE_KNOBS + PIECES) },
    [SEEDS]: { lay: laySeeds, ...createPieceMesh(createSeedGeometry(), seedMaterial, slotCount, PIECES) },
  }
  const group = new THREE.Group()
  group.add(kinds[RASPBERRY].mesh, kinds[SEEDS].mesh)

  const plants = new Array(slotCount).fill(null)
  const matrix = new THREE.Matrix4()
  const position = new THREE.Vector3()
  const scale = new THREE.Vector3()
  let updatedAt = -Infinity

  function markSlot(attribute, { kind, slot }) {
    const length = kind.slotSize * attribute.itemSize
    attribute.addUpdateRange(slot * length, length)
    attribute.needsUpdate = true
  }

  function plant({ x, y }) {
    const kind = kinds[kindAt(x, y)]
    const slot = kind.takenSlots.indexOf(false)
    kind.takenSlots[slot] = true
    kind.mesh.count = Math.max(kind.mesh.count, (slot + 1) * kind.slotSize)
    const ground = new THREE.Vector3(x * S, heightAt(x * S, y * S), y * S)
    const pieces = kind.lay(randomAt(y, x), (dx, dz) => heightAt(ground.x + dx, ground.z + dz) - ground.y)
    const planted = { x, y, kind, slot, ground, pieces, sizes: null, growth: 0, settledAt: null }
    const anchors = kind.mesh.geometry.attributes.aAnchor
    pieces.forEach(({ color }, i) => {
      kind.mesh.setColorAt(slot * kind.slotSize + i, color)
      anchors.setXYZ(slot * kind.slotSize + i, ground.x, ground.y, ground.z)
    })
    markSlot(kind.mesh.instanceColor, planted)
    markSlot(anchors, planted)
    return planted
  }

  function targetSize({ pieces }, i, shown) {
    const firstPiece = pieces.length - PIECES
    if (i < firstPiece) return Math.sqrt(Math.min(1, shown / CORE_SHRINKS_BELOW))
    return i - firstPiece < shown ? 1 : 0
  }

  function write(planted) {
    const { kind, slot, ground, pieces, sizes } = planted
    const growth = smoothstep(0, 1, planted.growth)
    pieces.forEach((piece, i) => {
      const isCore = i < pieces.length - PIECES
      position.copy(piece.position).multiplyScalar(isCore ? growth * sizes[i] : growth).add(ground)
      scale.copy(piece.scale).multiplyScalar(growth * sizes[i])
      kind.mesh.setMatrixAt(slot * kind.slotSize + i, matrix.compose(position, piece.rotation, scale))
    })
    markSlot(kind.mesh.instanceMatrix, planted)
  }

  function clear(planted) {
    planted.sizes.fill(0)
    write(planted)
    planted.kind.takenSlots[planted.slot] = false
  }

  function updateSource(k, elapsed, catchUp) {
    const { x, y, amount } = sim.food[k]
    const shown = Math.ceil(PIECES * amount / sim.params.palletAmount)
    if (plants[k] && (plants[k].x !== x || plants[k].y !== y)) {
      clear(plants[k])
      plants[k] = null
    }
    if (!plants[k] && shown > 0) {
      plants[k] = plant({ x, y })
      plants[k].sizes = plants[k].pieces.map((_, i) => targetSize(plants[k], i, shown))
    }
    const planted = plants[k]
    if (!planted || planted.settledAt === shown) return

    const step = catchUp ? 1 : elapsed / SHRINK_SECONDS
    planted.growth = catchUp ? 1 : Math.min(1, planted.growth + elapsed / GROW_SECONDS)
    let settled = planted.growth === 1
    planted.sizes.forEach((size, i) => {
      const target = targetSize(planted, i, shown)
      planted.sizes[i] = size + THREE.MathUtils.clamp(target - size, -step, step)
      settled &&= planted.sizes[i] === target
    })
    planted.settledAt = settled ? shown : null
    if (settled && shown === 0) {
      clear(planted)
      plants[k] = null
    } else {
      write(planted)
    }
  }

  function update(time) {
    const elapsed = time - updatedAt
    updatedAt = time
    for (let k = 0; k < sim.food.length; k++) updateSource(k, elapsed, elapsed > CATCH_UP_GAP)
  }

  update(0)
  return { group, update }
}
