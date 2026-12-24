// Proportions after createAnt in ../../../ant-studio/ant-v2.js, colours from the 'Rote Waldameise' preset in ../../../ant-studio/ant.js
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const COLORS = { head: '#2a0f09', meso: '#6e2512', gaster: '#0f0a08', leg: '#4a1d10', crumb: '#ffffff' }
const PART = { head: 0, meso: 1, gaster: 2, leg: 3, antenna: 4, crumb: 5 }
const BODY_LIMB = -1
const SIDES = [-1, 1]

const HIP_X = [0.09, 0.01, -0.07]
const HIP_Y = 0.17
const HIP_Z = 0.03
const FOOT_X = [0.38, 0.04, -0.38]
const FOOT_Z = 0.28
const KNEE_Y = 0.28
const KNEE_REACH = 0.5
const FEMUR_RADII = [0.018, 0.013]
const TIBIA_RADII = [0.012, 0.006]
const LEG_SEGMENTS = 5

const ANTENNA_SOCKET = new THREE.Vector3(0.35, 0.255, 0.025)
const ANTENNA_ELBOW = new THREE.Vector3(0.46, 0.335, 0.08)
const ANTENNA_TIP = new THREE.Vector3(0.64, 0.27, 0.1)
const SCAPE_RADII = [0.008, 0.009]
const FUNICULUS_RADII = [0.008, 0.011]
const ANTENNA_SEGMENTS = 4

const CRUMB_CENTER = new THREE.Vector3(0.5, 0.23, 0)
const CRUMB_RADIUS = 0.13

const LEGS = SIDES.flatMap((side) => HIP_X.map((hipX, i) => ({
  hip: new THREE.Vector3(hipX, HIP_Y, side * HIP_Z),
  foot: new THREE.Vector3(FOOT_X[i], 0, side * FOOT_Z),
})))

export const LEG_LENGTH = Math.max(...LEGS.map(({ hip, foot }) => hip.distanceTo(foot)))

function ellipsoid(center, radii, widthSegments, heightSegments) {
  return new THREE.SphereGeometry(1, widthSegments, heightSegments)
    .rotateZ(Math.PI / 2)
    .scale(...radii)
    .translate(...center)
}

const UP = new THREE.Vector3(0, 1, 0)
function segment(from, to, [fromRadius, toRadius], radialSegments) {
  const direction = to.clone().sub(from)
  const length = direction.length()
  return new THREE.CylinderGeometry(toRadius, fromRadius, length, radialSegments)
    .translate(0, length / 2, 0)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize()))
    .translate(from.x, from.y, from.z)
}

function tag(geometry, part, limb, pivot, color) {
  const count = geometry.attributes.position.count
  const rgb = new THREE.Color(color)
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(count).fill(part), 1))
  geometry.setAttribute('aLimb', new THREE.Float32BufferAttribute(new Float32Array(count).fill(limb), 1))
  geometry.setAttribute('aPivot', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => pivot.toArray()).flat(), 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => rgb.toArray()).flat(), 3))
  return geometry
}

function leg({ hip, foot }, limb) {
  const knee = hip.clone().lerp(foot, KNEE_REACH).setY(KNEE_Y)
  const femur = tag(segment(hip, knee, FEMUR_RADII, LEG_SEGMENTS), PART.leg, limb, hip, COLORS.leg)
  const tibia = tag(segment(knee, foot, TIBIA_RADII, LEG_SEGMENTS), PART.leg, limb, hip, COLORS.leg)
  return [femur, tibia]
}

function antenna(side, limb) {
  const mirror = new THREE.Vector3(1, 1, side)
  const socket = ANTENNA_SOCKET.clone().multiply(mirror)
  const elbow = ANTENNA_ELBOW.clone().multiply(mirror)
  const tip = ANTENNA_TIP.clone().multiply(mirror)
  return [
    tag(segment(socket, elbow, SCAPE_RADII, ANTENNA_SEGMENTS), PART.antenna, limb, socket, COLORS.leg),
    tag(segment(elbow, tip, FUNICULUS_RADII, ANTENNA_SEGMENTS), PART.antenna, limb, socket, COLORS.leg),
  ]
}

export function createAntGeometry() {
  const origin = new THREE.Vector3()
  const parts = [
    tag(ellipsoid([0.29, 0.23, 0], [0.09, 0.06, 0.09], 8, 6), PART.head, BODY_LIMB, origin, COLORS.head),
    tag(ellipsoid([0.02, 0.21, 0], [0.17, 0.06, 0.055], 8, 6), PART.meso, BODY_LIMB, origin, COLORS.meso),
    tag(ellipsoid([-0.17, 0.2, 0], [0.025, 0.05, 0.03], 6, 4), PART.meso, BODY_LIMB, origin, COLORS.meso),
    tag(ellipsoid([-0.4, 0.21, 0], [0.2, 0.13, 0.15], 10, 7), PART.gaster, BODY_LIMB, origin, COLORS.gaster),
    ...LEGS.flatMap(leg),
    ...SIDES.flatMap((side, i) => antenna(side, 6 + i)),
    tag(ellipsoid(CRUMB_CENTER.toArray(), [CRUMB_RADIUS, CRUMB_RADIUS, CRUMB_RADIUS], 12, 8), PART.crumb, BODY_LIMB, CRUMB_CENTER, COLORS.crumb),
  ]
  for (const part of parts) part.deleteAttribute('uv')
  return mergeGeometries(parts)
}
