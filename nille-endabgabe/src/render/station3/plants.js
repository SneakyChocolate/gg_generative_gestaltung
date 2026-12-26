// Grass, wood sorrel and ferns. A slow moisture noise decides which one grows where
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mulberry32, noise2 } from './noise.js'
import { patch } from '../morph.js'

const PLATE_CLUMPS = 9
const RING_CLUMPS = 74
const RING_DEPTH = 15
const CLUMP_RADIUS = 0.28
const MOISTURE_FREQUENCY = 0.16
const DRY = 0.42
const WET = 0.58
const SIGHT_LENGTH = 1.2
const PARTING_REACH = [0.35, 1]
const PARTING_CAMERA_HEIGHT = [1.5, 3]
const PARTED_HEIGHT = 0.12

const GRASS = { blades: [16, 30], height: [1, 2.7], spread: 0.22, lean: 0.55 }
const SORREL = { plants: [7, 14], height: [0.7, 1.5], spread: 0.75, lean: 0.3 }
const FERN = { fronds: [5, 7], height: [2.2, 3.8], fiddles: [1, 3], fiddleHeight: [1, 1.9] }

const TONES = {
  grassBase: new THREE.Color('#4d5a24'),
  grassTip: new THREE.Color('#8f9246'),
  sorrel: new THREE.Color('#567a2b'),
  sorrelRib: new THREE.Color('#93a552'),
  stalk: new THREE.Color('#6f5a34'),
  fern: new THREE.Color('#4f7029'),
  fernTip: new THREE.Color('#7f9440'),
  fiddle: new THREE.Color('#7d7a3a'),
}

const between = (random, [a, b]) => a + (b - a) * random()
const countIn = (random, [a, b]) => a + Math.floor(random() * (b - a + 1))

function sheet(rows, columns, pointAt, colorAt) {
  const positions = []
  const colors = []
  const index = []
  const tone = new THREE.Color()
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      const v = 2 * j / columns - 1
      positions.push(...pointAt(i / rows, v))
      colorAt(tone, i / rows, v).toArray(colors, colors.length)
      if (i === rows || j === columns) continue
      const a = i * (columns + 1) + j
      index.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function stem(pointAt, radiusAt, colorAt, along, around = 5) {
  const step = 1e-3
  const side = new THREE.Vector3()
  const up = new THREE.Vector3()
  const here = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  return sheet(along, around, (t, v) => {
    here.set(...pointAt(t))
    tangent.set(...pointAt(t + step)).sub(here).normalize()
    side.set(0, 0, 1)
    up.crossVectors(tangent, side)
    const angle = Math.PI * v
    return here.addScaledVector(side, Math.cos(angle) * radiusAt(t)).addScaledVector(up, Math.sin(angle) * radiusAt(t)).toArray()
  }, colorAt)
}

const grassBlade = () => sheet(7, 2, (t, v) => {
  const width = 0.017 * (1 - t ** 1.8) + 0.0008
  return [0.42 * t ** 2.2 + 0.006 * Math.abs(v), t * (1 - 0.16 * t * t), v * width]
}, (tone, t) => tone.lerpColors(TONES.grassBase, TONES.grassTip, t))

function sorrelLeaf() {
  const reach = 0.27
  const top = [0.14, 1]
  const stalk = stem((t) => [top[0] * t * t, top[1] * t, 0], (t) => 0.013 - 0.005 * t, (tone, t) => tone.lerpColors(TONES.stalk, TONES.sorrel, t), 7)
  const leaflet = (turn) => sheet(8, 8, (u, v) => {
    const round = u > 0.6 ? Math.sqrt(Math.max(1 - ((u - 0.6) / 0.44) ** 2, 0)) : 1
    const width = 0.64 * (Math.min(u / 0.6, 1) ** 0.8) * round
    const notch = 1 - 0.3 * (1 - Math.abs(v)) ** 1.5 * u ** 4
    return [reach * u * notch, reach * (0.3 * Math.abs(v) * width - 0.34 * u * u + 0.05 * u), reach * v * width]
  }, (tone, u, v) => tone.lerpColors(TONES.sorrelRib, TONES.sorrel, Math.min(Math.abs(v) * 3 + 0.15, 1))).rotateY(turn).translate(...top, 0)
  return mergeGeometries([stalk, ...[0, 1, 2].map((k) => leaflet((k * 2 * Math.PI) / 3))])
}

function fernFrond() {
  const spine = (t) => [0.78 * t ** 1.35, 0.92 * Math.sin(0.64 * Math.PI * t), 0]
  const parts = [stem(spine, (t) => 0.009 * (1 - 0.8 * t), (tone, t) => tone.lerpColors(TONES.stalk, TONES.fern, Math.min(3 * t, 1)), 14, 4)]
  const pairs = 25
  for (let k = 0; k < pairs; k++) {
    const t = 0.2 + 0.79 * (k / (pairs - 1))
    const [x, y] = spine(t)
    const [nx, ny] = spine(t + 0.01)
    const slope = Math.atan2(ny - y, nx - x)
    const reach = 0.27 * Math.sin(Math.PI * (0.16 + 0.82 * t)) ** 0.9 + 0.012
    for (const side of [-1, 1]) {
      parts.push(sheet(12, 1, (u, v) => {
        const tooth = Math.round(12 * u) % 2 ? 1 : 0.42
        const forward = 0.03 * v * tooth * (1 - u ** 2) + 0.3 * reach * u * u
        const drop = -0.22 * reach * u * u
        return [x + forward * Math.cos(slope) - drop * Math.sin(slope), y + forward * Math.sin(slope) + drop * Math.cos(slope), side * reach * u]
      }, (tone, u) => tone.lerpColors(TONES.fern, TONES.fernTip, 0.7 * u * t + 0.3 * t)))
    }
  }
  return mergeGeometries(parts)
}

function fiddlehead() {
  const straight = 0.52
  const height = 0.78
  const curl = 0.15
  const center = [curl, height]
  const path = (t) => {
    if (t < straight) return [0.05 * Math.sin((Math.PI * t) / straight), (height * t) / straight, 0]
    const s = Math.min((t - straight) / (1 - straight), 1.01)
    const angle = Math.PI - 2.3 * 2 * Math.PI * s
    const radius = curl * (1 - 0.86 * s ** 0.8)
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle), 0.05 * s]
  }
  return stem(path, (t) => (t < straight ? 0.021 : 0.021 + 0.007 * Math.sin(Math.PI * Math.min((t - straight) * 3, 1)) - 0.014 * Math.max(t - straight, 0) / (1 - straight)), (tone, t) => tone.lerpColors(TONES.stalk, TONES.fiddle, Math.min(1.6 * t, 1)), 84, 7)
}

export function createPlants(field, placer, translucent, seed) {
  const random = mulberry32(seed ^ 0x9a55e5)
  const offset = 100 * random()
  const kinds = { grass: [], sorrel: [], frond: [], fiddle: [] }
  const plant = new THREE.Object3D()

  function grow(kind, x, z, { height, stretch = 1, yaw = 2 * Math.PI * random(), tilt = 0 }) {
    plant.position.set(x, field.heightAt(x, z) - 0.02, z)
    plant.rotation.set(0, yaw, -tilt, 'YXZ')
    plant.scale.set(height * stretch, height, height)
    plant.updateMatrix()
    kinds[kind].push({ matrix: plant.matrix.clone(), light: 0.75 + 0.5 * random() })
  }

  function around(x, z, spread) {
    const angle = 2 * Math.PI * random()
    const distance = spread * Math.sqrt(random())
    return [x + distance * Math.cos(angle), z + distance * Math.sin(angle), angle]
  }

  function growClump({ x, z }, onPlate) {
    const moisture = noise2(x * MOISTURE_FREQUENCY + offset, z * MOISTURE_FREQUENCY + offset)
    if (moisture < DRY) {
      for (let i = countIn(random, GRASS.blades); i > 0; i--) {
        const [px, pz, angle] = around(x, z, GRASS.spread)
        grow('grass', px, pz, { height: between(random, GRASS.height), stretch: 0.5 + random(), yaw: -angle + 0.9 * (random() - 0.5), tilt: GRASS.lean * random() ** 2 })
      }
    } else if (moisture < WET || onPlate) {
      for (let i = countIn(random, SORREL.plants); i > 0; i--) {
        const [px, pz] = around(x, z, onPlate ? CLUMP_RADIUS : SORREL.spread)
        grow('sorrel', px, pz, { height: between(random, SORREL.height), tilt: SORREL.lean * random() })
      }
    } else {
      const height = between(random, FERN.height)
      const fronds = countIn(random, FERN.fronds)
      const turn = 2 * Math.PI * random()
      for (let i = 0; i < fronds; i++) grow('frond', x, z, { height: height * (0.75 + 0.35 * random()), yaw: turn + (2 * Math.PI * (i + 0.5 * random())) / fronds, stretch: 0.8 + 0.4 * random() })
    }
    if (moisture >= DRY && random() < 0.6) {
      for (let i = countIn(random, FERN.fiddles); i > 0; i--) {
        const [px, pz] = around(x, z, CLUMP_RADIUS)
        grow('fiddle', px, pz, { height: between(random, FERN.fiddleHeight), tilt: 0.25 * (random() - 0.5) })
      }
    }
  }

  const obstacles = []
  for (let i = 0; i < PLATE_CLUMPS; i++) {
    for (const spot of placer.onPlate(CLUMP_RADIUS)) {
      growClump(spot, true)
      obstacles.push(spot)
    }
  }
  for (let i = 0; i < RING_CLUMPS; i++) placer.onRing(CLUMP_RADIUS, 1 + RING_DEPTH * random()).forEach((spot) => growClump(spot, false))

  const geometries = { grass: grassBlade, sorrel: sorrelLeaf, frond: fernFrond, fiddle: fiddlehead }
  const color = new THREE.Color()
  const meshes = Object.entries(kinds).filter(([, plants]) => plants.length).map(([kind, plants]) => {
    const mesh = new THREE.InstancedMesh(geometries[kind](), translucent(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.9), plants.length)
    plants.forEach(({ matrix, light }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setRGB(light, light, 0.9 * light))
    })
    return mesh
  })
  return { meshes, obstacles }
}

const uBreeze = { value: 0 }
const uEye = { value: new THREE.Vector2() }
const uSight = { value: new THREE.Vector2() }
const uParting = { value: 0 }
const forward = new THREE.Vector3()

export function setBreeze(time, camera) {
  uBreeze.value = time
  camera.getWorldDirection(forward).multiplyScalar(SIGHT_LENGTH)
  uEye.value.set(camera.position.x, camera.position.z)
  uSight.value.set(forward.x, forward.z)
  uParting.value = 1 - THREE.MathUtils.smoothstep(camera.position.y, ...PARTING_CAMERA_HEIGHT)
}

export function swayInBreeze(mesh) {
  for (const material of [mesh.material, mesh.customDepthMaterial]) {
    patch(material, 'breeze', (shader) => {
      Object.assign(shader.uniforms, { uBreeze, uEye, uSight, uParting })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uBreeze, uParting;\nuniform vec2 uEye, uSight;')
        .replace('#include <project_vertex>', `
          vec2 rooted = instanceMatrix[3].xz;
          float gust = sin(0.9 * uBreeze + 0.35 * rooted.x + 0.2 * rooted.y) + 0.5 * sin(2.3 * uBreeze + 1.7 * rooted.x - 1.1 * rooted.y);
          transformed.xz += 0.018 * gust * position.y * position.y * vec2(1.0, 0.6);
          vec2 fromEye = rooted - uEye;
          float nearest = clamp(dot(fromEye, uSight) / max(dot(uSight, uSight), 1e-4), 0.0, 1.0);
          float parted = uParting * (1.0 - smoothstep(${PARTING_REACH[0].toFixed(2)}, ${PARTING_REACH[1].toFixed(2)}, distance(fromEye, nearest * uSight)));
          transformed *= mix(1.0, ${PARTED_HEIGHT.toFixed(2)}, parted);
          #include <project_vertex>`)
    })
  }
}
