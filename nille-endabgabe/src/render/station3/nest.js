// Dome profile h(r) from ticket NS-085
import * as THREE from 'three'
import { mulberry32, noise2, smoothstep } from './noise.js'
import { createNeedleMesh, layNeedle } from './scatter.js'

const RADIUS = 2.25
const HEIGHT = 0.8
const BUMP = 0.05
const BUMP_FREQUENCY = 2.2

const polar = (degrees, distance) => ({
  x: distance * Math.cos(THREE.MathUtils.degToRad(degrees)),
  z: distance * Math.sin(THREE.MathUtils.degToRad(degrees)),
})
const MAIN_DIRECTION = 125
const MAIN_FACING = polar(MAIN_DIRECTION, 1)
export const MAIN_ENTRANCE = { ...polar(MAIN_DIRECTION, 1.5), radius: 0.26 }
export const ENTRANCES = [
  MAIN_ENTRANCE,
  { ...polar(70, 1.05), radius: 0.14 },
  { ...polar(5, 1.4), radius: 0.13 },
  { ...polar(185, 1.2), radius: 0.14 },
  { ...polar(275, 1.3), radius: 0.13 },
]
const HOLLOW_REACH = 1.5
const HOLLOW_DEPTH = 0.5

export const FLAT_SPOT = { ...polar(MAIN_DIRECTION, 2.45), width: 1, depth: 0.6 }
const FLAT_MARGIN = 0.4

const NEEDLE_COUNT = 4000
const NEEDLE_SPREAD = 2.7
const NEEDLE_DISORDER = 1.1
const NEEDLE_STRETCH = [0.45, 1.1]
const NEEDLE_THICKNESS = [0.5, 0.9]
const NEEDLE_LIFT = 0.02
const NEEDLE_COLORS = ['#4a2a16', '#7a4a24', '#a8743a', '#c79a5c'].map((hex) => new THREE.Color(hex))
const FRAME_NEEDLES_PER_RADIUS = 160
const CRUMB_COUNT = 900
const CRUMB_SIZE = [0.008, 0.026]
const CRUMB_COLORS = ['#2e2018', '#5a3a22', '#6b5038', '#806a4c'].map((hex) => new THREE.Color(hex))

const ENTRANCE_FADE = [0.1, 0.3]
const HOME_FADE = 0.35
const NIGHT_GUARDS = 0.04
const DUSK = 0.15
const DAWN = 0.12
const GOLDEN_RATIO = 0.618034

function flatSpotDistance(x, z) {
  const dx = x - FLAT_SPOT.x
  const dz = z - FLAT_SPOT.z
  const outward = Math.abs(dx * MAIN_FACING.x + dz * MAIN_FACING.z) - FLAT_SPOT.depth / 2
  const sideways = Math.abs(dz * MAIN_FACING.x - dx * MAIN_FACING.z) - FLAT_SPOT.width / 2
  return Math.sqrt(Math.max(outward, 0) ** 2 + Math.max(sideways, 0) ** 2)
}

export const flatness = (x, z) => smoothstep(FLAT_MARGIN, 0, flatSpotDistance(x, z))

export function moundHeight(x, z) {
  const inside = 1 - (x * x + z * z) / (RADIUS * RADIUS)
  if (inside <= 0) return 0
  const dome = inside * inside
  let height = HEIGHT * dome + BUMP * Math.min(4 * dome, 1) * (2 * noise2(x * BUMP_FREQUENCY, z * BUMP_FREQUENCY) - 1)
  for (const entrance of ENTRANCES) {
    const reach = HOLLOW_REACH * entrance.radius
    const dx = x - entrance.x
    const dz = z - entrance.z
    const squared = dx * dx + dz * dz
    if (squared < reach * reach) height -= HOLLOW_DEPTH * entrance.radius * smoothstep(reach, 0, Math.sqrt(squared))
  }
  return height
}

export function nightness({ dayProgress }, { NIGHT_FRACTION }) {
  const nightfall = 1 - NIGHT_FRACTION
  return dayProgress < DAWN ? smoothstep(DAWN, 0, dayProgress) : smoothstep(nightfall, nightfall + DUSK, dayProgress)
}

export function antVisibility(id, x, z, night) {
  const r = Math.hypot(x, z)
  if (r > RADIUS) return 1
  const rank = (id * GOLDEN_RATIO) % 1
  const dayHome = RADIUS * Math.sqrt(rank)
  const byDay = smoothstep(dayHome - HOME_FADE, dayHome, r)
  const byNight = rank < NIGHT_GUARDS ? byDay : smoothstep(RADIUS - HOME_FADE, RADIUS, r)
  let visibility = byDay + (byNight - byDay) * night
  for (const entrance of ENTRANCES) visibility *= smoothstep(...ENTRANCE_FADE, Math.hypot(x - entrance.x, z - entrance.z))
  return visibility
}

const rangeOf = (random, [a, b]) => a + (b - a) * random()
const pick = (random, list) => list[Math.floor(random() * list.length)]
const insideEntrance = (x, z) => ENTRANCES.some((entrance) => Math.hypot(x - entrance.x, z - entrance.z) < entrance.radius)

function randomSpot(random) {
  while (true) {
    const { x, z } = polar(360 * random(), NEEDLE_SPREAD * Math.sqrt(random()))
    const cover = smoothstep(NEEDLE_SPREAD, 0.8 * RADIUS, Math.hypot(x, z)) * (1 - flatness(x, z))
    if (random() < cover && !insideEntrance(x, z)) return { x, z }
  }
}

function createCover(field, random) {
  const frames = ENTRANCES.flatMap((entrance) => Array(Math.round(FRAME_NEEDLES_PER_RADIUS * entrance.radius)).fill(entrance))
  const mesh = createNeedleMesh(NEEDLE_COUNT + frames.length)
  const needle = (index, x, z, yaw, lift) => layNeedle(mesh, index, field, {
    x, z, yaw, lift, stretch: rangeOf(random, NEEDLE_STRETCH), thickness: rangeOf(random, NEEDLE_THICKNESS), color: pick(random, NEEDLE_COLORS),
  })
  for (let i = 0; i < NEEDLE_COUNT; i++) {
    const { x, z } = randomSpot(random)
    needle(i, x, z, Math.atan2(z, x) + Math.PI / 2 + NEEDLE_DISORDER * (2 * random() - 1), NEEDLE_LIFT * random())
  }
  frames.forEach((entrance, i) => {
    const angle = 2 * Math.PI * random()
    const distance = entrance.radius * rangeOf(random, [1, 1.3])
    const x = entrance.x + distance * Math.cos(angle)
    const z = entrance.z + distance * Math.sin(angle)
    needle(NEEDLE_COUNT + i, x, z, angle + Math.PI / 2 + 0.5 * (2 * random() - 1), 2 * NEEDLE_LIFT * random())
  })
  return mesh
}

function createCrumbs(field, random) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.1 })
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), material, CRUMB_COUNT)
  mesh.castShadow = true
  mesh.receiveShadow = true
  const crumb = new THREE.Object3D()
  for (let i = 0; i < CRUMB_COUNT; i++) {
    const { x, z } = randomSpot(random)
    const size = rangeOf(random, CRUMB_SIZE)
    crumb.position.set(x, field.heightAt(x, z) + 0.4 * size, z)
    crumb.rotation.set(Math.PI * random(), Math.PI * random(), 0)
    crumb.scale.set(size, size * rangeOf(random, [0.5, 1]), size)
    crumb.updateMatrix()
    mesh.setMatrixAt(i, crumb.matrix)
    mesh.setColorAt(i, pick(random, CRUMB_COLORS))
  }
  return mesh
}

export function createNest(field, seed) {
  const random = mulberry32(seed ^ 0x0a27411)
  const group = new THREE.Group()
  group.add(createCover(field, random), createCrumbs(field, random))
  return group
}
