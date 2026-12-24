// Shader hook after three.js Material.onBeforeCompile, https://threejs.org/docs/#api/en/materials/Material.onBeforeCompile
import * as THREE from 'three'
import { mulberry32, noise2, smoothstep } from './noise.js'
import { ENTRANCES } from './nest.js'

const STATION_SIZE = 30
const DRY = new THREE.Color('#6b5038')
const WET = new THREE.Color('#2e2018')
const RED = new THREE.Color('#5a3826')
const JITTER = 0.04
const MOISTURE = 0.6
const MOISTURE_FREQUENCY = 0.2
const DETAIL_SIZE = 512
const DETAIL_CRUMBS = 30000
const GRAIN = 0.2
const CRUMB_RELIEF = 0.5
const GAP_SHADE = 0.45
const CRUMB_SHADE = [0.6, 1]
const DETAIL_REPEAT = 12
const DETAIL_STRENGTH = 0.6
const TRAIL_DARKEN = 0.65
const TRAIL_GLOSS = 0.25
const TRAIL_SMOOTH = 0.8

const ENTRANCE_SHADE = ENTRANCES.map(({ x, z, radius }) =>
  `outgoingLight *= smoothstep(0.55, 1.05, distance(vTrailUv, vec2(${x.toFixed(4)}, ${z.toFixed(4)}) / ${STATION_SIZE.toFixed(1)} + 0.5) * ${(STATION_SIZE / radius).toFixed(4)});`).join('\n')

export function paintSoil(geometry) {
  const position = geometry.attributes.position
  const normal = geometry.attributes.normal
  const colors = new Float32Array(position.count * 3)
  const color = new THREE.Color()
  const random = mulberry32(7)
  for (let i = 0; i < position.count; i++) {
    const slope = 1 - normal.getY(i)
    const x = position.getX(i)
    const z = position.getZ(i)
    const damp = position.getY(i) - MOISTURE * (noise2(x * MOISTURE_FREQUENCY, z * MOISTURE_FREQUENCY) - 0.5)
    color.lerpColors(DRY, WET, smoothstep(0.2, -0.4, damp))
    color.lerp(RED, smoothstep(0.15, 0.4, slope))
    color.multiplyScalar(1 + JITTER * (2 * random() - 1))
    colors.set([color.r, color.g, color.b], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

function tiled(data) {
  const texture = new THREE.DataTexture(data, DETAIL_SIZE, DETAIL_SIZE)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(DETAIL_REPEAT, DETAIL_REPEAT)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

function createCrumbMaps() {
  const n = DETAIL_SIZE
  const random = mulberry32(11)
  const height = Float32Array.from({ length: n * n }, () => GRAIN * random())
  const shade = new Float32Array(n * n).fill(GAP_SHADE)
  for (let k = 0; k < DETAIL_CRUMBS; k++) {
    const cx = random() * n
    const cy = random() * n
    const r = 0.8 + 2.4 * random() ** 3
    const crumbShade = CRUMB_SHADE[0] + (CRUMB_SHADE[1] - CRUMB_SHADE[0]) * random()
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy) / r
        const i = ((y + n) % n) * n + ((x + n) % n)
        const dome = Math.sqrt(Math.max(1 - d * d, 0))
        if (d >= 1 || CRUMB_RELIEF * r * dome <= height[i]) continue
        height[i] = CRUMB_RELIEF * r * dome
        shade[i] = crumbShade * (0.7 + 0.3 * dome)
      }
    }
  }
  const normals = new Uint8Array(n * n * 4)
  const albedo = new Uint8Array(n * n * 4)
  const v = new THREE.Vector3()
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const dx = height[y * n + ((x + 1) % n)] - height[y * n + ((x - 1 + n) % n)]
      const dy = height[((y + 1) % n) * n + x] - height[((y - 1 + n) % n) * n + x]
      v.set(-dx, -dy, 1).normalize()
      normals.set([(v.x * 0.5 + 0.5) * 255, (v.y * 0.5 + 0.5) * 255, (v.z * 0.5 + 0.5) * 255, 255], i * 4)
      albedo.fill(shade[i] * 255, i * 4, i * 4 + 3)
      albedo[i * 4 + 3] = 255
    }
  }
  return { normalMap: tiled(normals), map: tiled(albedo) }
}

export function createSoilMaterial() {
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  black.needsUpdate = true
  const uniforms = { uTrail: { value: black } }
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    envMapIntensity: 0.1,
    ...createCrumbMaps(),
    normalScale: new THREE.Vector2(DETAIL_STRENGTH, DETAIL_STRENGTH),
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTrailUv;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTrailUv = position.xz / ${STATION_SIZE.toFixed(1)} + 0.5;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uTrail;\nvarying vec2 vTrailUv;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
vec2 fromPlate = abs(vTrailUv - 0.5) - 0.5;
float trail = smoothstep(0.05, 0.6, texture2D(uTrail, vTrailUv).r) * smoothstep(0.03, 0.0, max(fromPlate.x, fromPlate.y));
diffuseColor.rgb *= 1.0 - ${TRAIL_DARKEN} * trail;
roughnessFactor *= 1.0 - ${TRAIL_GLOSS} * trail;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize(mix(normal, nonPerturbedNormal, ${TRAIL_SMOOTH} * trail));`)
      .replace('#include <opaque_fragment>', `${ENTRANCE_SHADE}\n#include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'soil'
  const ringMaterial = material.clone()
  ringMaterial.onBeforeCompile = material.onBeforeCompile
  ringMaterial.customProgramCacheKey = material.customProgramCacheKey
  return { material, ringMaterial, trail: uniforms.uTrail }
}
