// Bakes createAnt from hero/ant-v2.js in its standing pose into one geometry per level of detail
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { noise3, smoothstep } from './noise.js'
import { createAnt, sphereRays, TERGITE_FRONT, TERGITE_LEN } from './hero/ant-v2.js'

export const PRESET_NAME = 'Rote Waldameise'
export const PART = { head: 0, meso: 1, petiole: 2, gaster: 3, eye: 4, mandible: 5, coxa: 6, femur: 7, tibia: 8, tarsus: 9, scape: 10, funiculus: 11, crumb: 12 }
export const STUDIO_LENGTH = 3.16
const REST_TIME = 0
const BODY_LIMB = -1
const FIRST_ANTENNA_LIMB = 6
const CRUMB_RADIUS = 0.095
const CRUMB_GRIP = 0.05
const CRUMB_DENTS = 0.3

const TO_COLONY = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3().setScalar(1 / STUDIO_LENGTH))
const X_AXIS = new THREE.Vector3(1, 0, 0)
const Y_AXIS = new THREE.Vector3(0, 1, 0)

function poleZ(sdf, direction) {
  let inside = 0
  let outside = direction
  for (let i = 0; i < 24; i++) {
    const middle = (inside + outside) / 2
    if (sdf(0, 0, middle) < 0) inside = middle
    else outside = middle
  }
  return inside
}

const ringRays = (radialSegments, zs) => (sdf) => {
  const rings = [poleZ(sdf, 1), ...zs, poleZ(sdf, -1)]
  const directions = []
  const origins = []
  const index = []
  rings.forEach((z, k) => {
    for (let j = 0; j < radialSegments; j++) {
      const angle = 2 * Math.PI * j / radialSegments
      const isPole = k === 0 || k === rings.length - 1
      directions.push(...(isPole ? [0, 0, 0] : [Math.cos(angle), Math.sin(angle), 0]))
      origins.push(0, 0, z)
      const a = k * radialSegments + j
      const b = k * radialSegments + (j + 1) % radialSegments
      if (k > 0 && k < rings.length - 1) index.push(a, a + radialSegments, b)
      if (k < rings.length - 2) index.push(b, a + radialSegments, b + radialSegments)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(directions, 3))
  geometry.setAttribute('aOrigin', new THREE.Float32BufferAttribute(origins, 3))
  geometry.setIndex(index)
  return geometry
}

const tergiteRings = (offsets) => [0, 1, 2, 3].flatMap((k) => offsets.map((offset) => TERGITE_FRONT - TERGITE_LEN * k - offset))

const DETAIL = {
  near: {
    gaster: ringRays(32, [0.62, 0.56, 0.49, 0.42, 0.36, ...tergiteRings([-0.004, 0.012, 0.025, 0.09, 0.18]).filter((z) => z > -0.58)]),
    meso: ringRays(20, [0.67, 0.6, 0.54, 0.47, 0.42, 0.36, 0.29, 0.21, 0.13, 0.05, -0.02, -0.07, -0.11, -0.15, -0.19, -0.23, -0.29, -0.35, -0.4]),
    petiole: sphereRays(16, 12), head: sphereRays(36, 24), normalStep: 0.008,
    limb: [4, 8], joint: [1, 6], eye: [14, 10], ocellus: [6, 4], mandible: [8, 6], teeth: 6, claw: [3, 4], crumb: [20, 14], chains: false,
  },
  crowd: {
    gaster: ringRays(12, [0.6, 0.46, ...tergiteRings([-0.004, 0.03]), -0.56]),
    meso: ringRays(8, [0.62, 0.5, 0.38, 0.24, 0.06, -0.07, -0.15, -0.23, -0.36]),
    petiole: sphereRays(8, 6), head: sphereRays(14, 10), normalStep: 0.02,
    limb: [1, 3], joint: [1, 3], eye: [6, 4], ocellus: [3, 2], mandible: [3, 3], teeth: 0, claw: [3, 2], crumb: [8, 6], chains: true,
  },
}

const startOf = (segment) => segment.getWorldPosition(new THREE.Vector3())
function endOf(segment) {
  const { parameters } = segment.geometry
  const top = parameters.points.at(-2).y
  return new THREE.Vector3(0, top, 0).applyMatrix4(segment.matrixWorld)
}

function tube(points, radii, radialSegments) {
  const positions = []
  const normals = []
  const index = []
  const inscribed = Math.PI / (radialSegments * Math.sin(Math.PI / radialSegments))
  const side = new THREE.Vector3()
  const up = new THREE.Vector3()
  const outward = new THREE.Vector3()
  points.forEach((point, k) => {
    const tangent = points[Math.min(k + 1, points.length - 1)].clone().sub(points[Math.max(k - 1, 0)]).normalize()
    side.crossVectors(tangent, Math.abs(tangent.y) > 0.9 ? X_AXIS : Y_AXIS).normalize()
    up.crossVectors(side, tangent)
    for (let j = 0; j < radialSegments; j++) {
      const angle = 2 * Math.PI * j / radialSegments
      outward.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle))
      normals.push(...outward)
      positions.push(...outward.multiplyScalar(radii[k] * inscribed).add(point))
      if (k === points.length - 1) continue
      const a = k * radialSegments + j
      const b = k * radialSegments + (j + 1) % radialSegments
      index.push(a, a + radialSegments, b, b, a + radialSegments, b + radialSegments)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setIndex(index)
  return geometry
}

function tag(geometry, partOf, limb, pivot, color) {
  const { count } = geometry.attributes.position
  const occlusion = geometry.attributes.aAO
  const parts = new Float32Array(count)
  const pivots = new Float32Array(count * 3)
  const colors = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    parts[i] = partOf(i)
    pivot.toArray(pivots, i * 3)
    color.toArray(colors, i * 4)
    colors[i * 4 + 3] = occlusion ? occlusion.getX(i) : 1
  }
  geometry.setAttribute('aPart', new THREE.BufferAttribute(parts, 1))
  geometry.setAttribute('aLimb', new THREE.BufferAttribute(new Float32Array(count).fill(limb), 1))
  geometry.setAttribute('aPivot', new THREE.BufferAttribute(pivots, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4))
  geometry.deleteAttribute('aAO')
  geometry.deleteAttribute('uv')
  return geometry
}

function flipWinding(geometry) {
  const { array } = geometry.index
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]]
}

function bakeMesh(mesh, part, limb, pivot) {
  const geometry = mesh.geometry.index ? mesh.geometry.clone() : mergeVertices(mesh.geometry)
  geometry.applyMatrix4(mesh.matrixWorld)
  if (mesh.matrixWorld.determinant() < 0) flipWinding(geometry)
  return tag(geometry, () => part, limb, pivot, mesh.material.color)
}

function legParts({ coxa, femur, tibia, tarsi }, limb, asChain) {
  const [hip, trochanter, knee, ankle] = [coxa, femur, tibia, tarsi[0]].map(startOf)
  if (asChain) {
    const middle = trochanter.clone().lerp(knee, 0.5)
    const points = [hip, trochanter, middle, knee, ankle, startOf(tarsi[2]), endOf(tarsi.at(-1))]
    const ringParts = [PART.coxa, PART.femur, PART.femur, PART.tibia, PART.tarsus, PART.tarsus, PART.tarsus]
    const ringPivots = [hip, trochanter, trochanter, knee, ankle, ankle, ankle]
    const geometry = tag(tube(points, [0.058, 0.046, 0.044, 0.027, 0.022, 0.014, 0.008], 4), (i) => ringParts[Math.floor(i / 4)], limb, hip, femur.material.color)
    for (let i = 0; i < geometry.attributes.aPivot.count; i++) geometry.attributes.aPivot.setXYZ(i, ...ringPivots[Math.floor(i / 4)])
    return [geometry]
  }
  const withChildren = (segment, part, pivot) => [segment, ...segment.children].map((mesh) => bakeMesh(mesh, part, limb, pivot))
  return [
    bakeMesh(coxa, PART.coxa, limb, hip),
    bakeMesh(femur, PART.femur, limb, trochanter),
    ...withChildren(tibia, PART.tibia, knee),
    ...tarsi.flatMap((tarsus) => withChildren(tarsus, PART.tarsus, ankle)),
  ]
}

function antennaParts({ scape, fun }, limb, asChain) {
  const socket = startOf(scape[0])
  if (asChain) {
    const { color } = scape[0].material
    const scapePoints = [socket, startOf(scape[1]), startOf(fun[0])]
    const funiculusPoints = [startOf(fun[0]), startOf(fun[4]), startOf(fun[8]), endOf(fun[10])]
    return [
      tag(tube(scapePoints, [0.011, 0.0125, 0.013], 3), () => PART.scape, limb, socket, color),
      tag(tube(funiculusPoints, [0.0105, 0.0125, 0.0155, 0.016], 3), () => PART.funiculus, limb, socket, color),
    ]
  }
  return [
    ...scape.map((mesh) => bakeMesh(mesh, PART.scape, limb, socket)),
    ...fun.map((mesh) => bakeMesh(mesh, PART.funiculus, limb, socket)),
  ]
}

export function gripPoint(mandibles) {
  const box = new THREE.Box3()
  for (const { blade } of mandibles) box.expandByObject(blade, true)
  return new THREE.Vector3(0, (box.min.y + box.max.y) / 2, box.max.z + (CRUMB_RADIUS - CRUMB_GRIP) * STUDIO_LENGTH)
}

export function createCrumb(center, segments) {
  const sphere = new THREE.SphereGeometry(1, ...segments)
  sphere.deleteAttribute('normal')
  sphere.deleteAttribute('uv')
  const geometry = mergeVertices(sphere)
  const { position } = geometry.attributes
  const vertex = new THREE.Vector3()
  const occlusion = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i)
    occlusion[i] = 0.3 + 0.7 * smoothstep(-1, 0.3, vertex.y)
    const dent = CRUMB_DENTS * (noise3(vertex.x * 1.6 + 7, vertex.y * 1.6 + 7, vertex.z * 1.6 + 7) - 0.5)
    position.setXYZ(i, ...vertex.multiplyScalar(CRUMB_RADIUS * STUDIO_LENGTH * (1 + dent)))
  }
  geometry.computeVertexNormals()
  geometry.setAttribute('aAO', new THREE.BufferAttribute(occlusion, 1))
  return geometry.translate(...center)
}

export function bakeAnt(level) {
  const detail = DETAIL[level]
  const { root, update, anatomy } = createAnt({}, PRESET_NAME, detail)
  update(0, REST_TIME, { mode: 'stehen', speed: 0 })
  root.updateMatrixWorld(true)
  const { meso, petiole, gasterPivot, gaster, neck, head, eyes, ocelli, mandibles, legs, antennae } = anatomy

  const headPivot = startOf(neck)
  const crumbCenter = gripPoint(mandibles)
  const parts = [
    bakeMesh(meso, PART.meso, BODY_LIMB, startOf(meso)),
    bakeMesh(petiole, PART.petiole, BODY_LIMB, startOf(petiole)),
    bakeMesh(gaster, PART.gaster, BODY_LIMB, startOf(gasterPivot)),
    bakeMesh(head, PART.head, BODY_LIMB, headPivot),
    ...eyes.map((eye) => bakeMesh(eye, PART.eye, BODY_LIMB, startOf(eye))),
    ...(detail.chains ? [] : ocelli.map((ocellus) => bakeMesh(ocellus, PART.head, BODY_LIMB, headPivot))),
    ...mandibles.map(({ blade }) => bakeMesh(blade, PART.mandible, BODY_LIMB, headPivot)),
    ...legs.flatMap((leg, limb) => legParts(leg, limb, detail.chains)),
    ...antennae.flatMap((antenna, i) => antennaParts(antenna, FIRST_ANTENNA_LIMB + i, detail.chains)),
    tag(createCrumb(crumbCenter, detail.crumb), () => PART.crumb, BODY_LIMB, crumbCenter, new THREE.Color(1, 1, 1)),
  ]
  const geometry = mergeGeometries(parts)
  const pivots = geometry.attributes.aPivot
  geometry.applyMatrix4(TO_COLONY)
  pivots.applyMatrix4(TO_COLONY)

  const toColony = (point) => point.applyMatrix4(TO_COLONY)
  const gasterFrame = TO_COLONY.clone().multiply(gaster.matrixWorld).invert()
  return {
    geometry,
    skeleton: {
      trochanters: legs.map(({ femur }) => toColony(startOf(femur))),
      knees: legs.map(({ tibia }) => toColony(startOf(tibia))),
      ankles: legs.map(({ tarsi }) => toColony(startOf(tarsi[0]))),
      neck: toColony(headPivot),
      elbows: antennae.map(({ fun }) => toColony(startOf(fun[0]))),
      gasterFrame,
    },
  }
}
