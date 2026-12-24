// Shader hook after three.js Material.onBeforeCompile, https://threejs.org/docs/#api/en/materials/Material.onBeforeCompile
import * as THREE from 'three'
import { mulberry32, noise2, smoothstep } from './noise.js'
import { ENTRANCES } from './nest.js'
import * as morph from '../morph.js'

const STATION_SIZE = 30
const DRY = new THREE.Color('#574334')
const WET = new THREE.Color('#251b14')
const RED = new THREE.Color('#493226')
const JITTER = 0.04
const MOISTURE = 0.6
const MOISTURE_FREQUENCY = 0.2
const DETAIL_SIZE = 512
const DETAIL_CRUMBS = 5200
const CRUMB_RADIUS = [1.3, 9]
const CRUMB_CLUSTERS = 8
const DUST = 1.1
const CRUMB_RELIEF = 0.55
const GAP_SHADE = 0.55
const CRUMB_SHADE = [0.55, 1]
const MINERAL_SHARE = 0.025
const MINERAL_LIGHT = 1.5
const HUMUS_SHARE = 0.2
const HUMUS_LIGHT = 0.5
const DETAIL_REPEAT = 12
const DETAIL_STRENGTH = 0.65
const LAYER_SCALE = 0.37
const LAYER_ANGLE = 0.65
const LAYER_PATCHES = 0.9
const DUST_SCALE = 4.3
const DUST_CONTRAST = 0.5
const MOTTLE = 0.45
const MOTTLE_FREQUENCY = 2.3
const SPECULAR = 0.3
const GRAZING = 0.08
const TRAIL_RAGGED = 0.14
const TRAIL_DARKEN = 0.18
const TRAIL_RIM = 1.1
const TRAIL_SMOOTH = 0.85
const BEYOND_PLATE = new THREE.Color('#14181d').convertLinearToSRGB()

const glsl = (value) => value.toFixed(4)
const LAYER_TURN = `mat2(${glsl(Math.cos(LAYER_ANGLE))}, ${glsl(Math.sin(LAYER_ANGLE))}, ${glsl(-Math.sin(LAYER_ANGLE))}, ${glsl(Math.cos(LAYER_ANGLE))})`

const MATTE = `#include <lights_physical_fragment>
material.specularColor *= ${glsl(SPECULAR)};
material.specularF90 = ${glsl(GRAZING)};`

const ENTRANCE_SHADE = ENTRANCES.map(({ x, z, radius }) =>
  `outgoingLight *= smoothstep(0.55, 1.05, distance(vTrailUv, vec2(${x.toFixed(4)}, ${z.toFixed(4)}) / ${STATION_SIZE.toFixed(1)} + 0.5) * ${(STATION_SIZE / radius).toFixed(4)});`).join('\n')

export function soilColor(target, x, y, z, slope) {
  const damp = y - MOISTURE * (noise2(x * MOISTURE_FREQUENCY, z * MOISTURE_FREQUENCY) - 0.5)
  return target.lerpColors(DRY, WET, smoothstep(0.2, -0.4, damp)).lerp(RED, smoothstep(0.15, 0.4, slope))
}

export function paintSoil(geometry) {
  const position = geometry.attributes.position
  const normal = geometry.attributes.normal
  const colors = new Float32Array(position.count * 3)
  const layers = new Float32Array(position.count)
  const color = new THREE.Color()
  const random = mulberry32(7)
  for (let i = 0; i < position.count; i++) {
    soilColor(color, position.getX(i), position.getY(i), position.getZ(i), 1 - normal.getY(i))
    layers[i] = smoothstep(0.42, 0.58, noise2(position.getX(i) * LAYER_PATCHES, position.getZ(i) * LAYER_PATCHES))
    const x = position.getX(i) * MOTTLE_FREQUENCY
    const z = position.getZ(i) * MOTTLE_FREQUENCY
    color.multiplyScalar(1 + MOTTLE * (noise2(x, z) + 0.5 * noise2(3 * x, 3 * z) - 0.75) + JITTER * (2 * random() - 1))
    colors.set([color.r, color.g, color.b], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('layer', new THREE.BufferAttribute(layers, 1))
}

function tiled(data) {
  const texture = new THREE.DataTexture(data, DETAIL_SIZE, DETAIL_SIZE)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(DETAIL_REPEAT, DETAIL_REPEAT)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function createCrumbMap() {
  const n = DETAIL_SIZE
  const random = mulberry32(11)
  const cluster = (x, y) => noise2(x / n * CRUMB_CLUSTERS, y / n * CRUMB_CLUSTERS)
  const height = Float32Array.from({ length: n * n }, () => DUST * random())
  const shade = Float32Array.from({ length: n * n }, () => GAP_SHADE + 0.4 * random())
  for (let k = 0; k < DETAIL_CRUMBS;) {
    const cx = random() * n
    const cy = random() * n
    if (random() > cluster(cx, cy) ** 2) continue
    k++
    const r = CRUMB_RADIUS[0] + (CRUMB_RADIUS[1] - CRUMB_RADIUS[0]) * random() ** 5
    const kind = random()
    const light = kind < MINERAL_SHARE ? MINERAL_LIGHT : kind < MINERAL_SHARE + HUMUS_SHARE ? HUMUS_LIGHT : 1
    const crumbShade = light * (CRUMB_SHADE[0] + (CRUMB_SHADE[1] - CRUMB_SHADE[0]) * random())
    const phase = [2 * Math.PI * random(), 2 * Math.PI * random()]
    const tilt = [random() - 0.5, random() - 0.5]
    const reach = 1.5 * r
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++) {
      for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
        const angle = Math.atan2(y - cy, x - cx)
        const edge = r * (1 + 0.3 * Math.sin(2 * angle + phase[0]) + 0.2 * Math.sin(3 * angle + phase[1]))
        const d = Math.hypot(x - cx, y - cy) / edge
        if (d >= 1) continue
        const i = ((y + n) % n) * n + ((x + n) % n)
        const dome = Math.sqrt(1 - d * d)
        const top = CRUMB_RELIEF * r * dome * (1 + (tilt[0] * (x - cx) + tilt[1] * (y - cy)) / r) + DUST * random()
        if (top <= height[i]) continue
        height[i] = top
        shade[i] = crumbShade * (0.8 + 0.2 * dome)
      }
    }
  }
  const texels = new Uint8ClampedArray(n * n * 4)
  const v = new THREE.Vector3()
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const dx = height[y * n + ((x + 1) % n)] - height[y * n + ((x - 1 + n) % n)]
      const dy = height[((y + 1) % n) * n + x] - height[((y - 1 + n) % n) * n + x]
      v.set(-dx, -dy, 2).normalize()
      const light = 255 * shade[i] * (0.75 + 0.5 * cluster(x, y))
      texels.set([(v.x * 0.5 + 0.5) * 255, (v.y * 0.5 + 0.5) * 255, light, 255], i * 4)
    }
  }
  return tiled(new Uint8Array(texels.buffer))
}

function createClodMaterial(uniforms) {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.1 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uTrail;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed *= 1.0 - smoothstep(0.04, 0.25, texture2D(uTrail, instanceMatrix[3].xz / ${glsl(STATION_SIZE)} + 0.5).r);`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', MATTE)
  }
  material.customProgramCacheKey = () => 'clod'
  return material
}

export function createSoilMaterial() {
  const black = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  black.needsUpdate = true
  const uniforms = { uTrail: { value: black }, uFlat: { value: black }, ...morph.uniforms }
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    envMapIntensity: 0.1,
    normalMap: createCrumbMap(),
    normalScale: new THREE.Vector2(DETAIL_STRENGTH, DETAIL_STRENGTH),
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float layer;\nvarying float vLayer;\nvarying vec2 vTrailUv;\nvarying float vMorph;\n' + morph.GLSL_MORPH)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(vec3(0.0, 1.0, 0.0), objectNormal, morphWeight(position.xz)));')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLayer = layer;\nvTrailUv = position.xz / ${STATION_SIZE.toFixed(1)} + 0.5;\nvMorph = morphWeight(position.xz);\ntransformed.y *= vMorph;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uTrail;
uniform sampler2D uFlat;
varying vec2 vTrailUv;
varying float vLayer;
varying float vMorph;`)
      .replace('#include <map_fragment>', `vec2 layerUv = ${LAYER_TURN} * vNormalMapUv * ${glsl(LAYER_SCALE)} + 0.37;
vec3 fine = texture2D(normalMap, vNormalMapUv).xyz;
vec3 coarse = texture2D(normalMap, layerUv).xyz;
float grain = mix(fine.z, coarse.z, vLayer) * mix(1.0, texture2D(normalMap, vNormalMapUv * ${glsl(DUST_SCALE)}).z * 1.4, ${glsl(DUST_CONTRAST)});
vec2 fromPlate = abs(vTrailUv - 0.5) - 0.5;
float onPlate = smoothstep(0.03, 0.0, max(fromPlate.x, fromPlate.y));
float walked = texture2D(uTrail, vTrailUv).r + ${glsl(TRAIL_RAGGED)} * (fine.z - 0.6);
float trail = smoothstep(0.2, 0.6, walked) * onPlate;
float rim = smoothstep(0.02, 0.16, walked) * (1.0 - smoothstep(0.25, 0.65, walked)) * onPlate;
diffuseColor.rgb *= mix(grain, 0.75, ${glsl(TRAIL_SMOOTH)} * trail);
diffuseColor.rgb *= (1.0 - ${glsl(TRAIL_DARKEN)} * trail) * (1.0 + ${glsl(TRAIL_RIM)} * rim);`)
      .replace('#include <normal_fragment_maps>', `vec2 tilt = mix(fine.xy * 2.0 - 1.0, (coarse.xy * 2.0 - 1.0) * ${LAYER_TURN}, vLayer);
vec3 bump = vec3(tilt * normalScale * (1.0 - ${glsl(TRAIL_SMOOTH)} * trail), sqrt(max(1.0 - dot(tilt, tilt), 0.0)));
normal = normalize(tbn * bump);`)
      .replace('#include <lights_physical_fragment>', MATTE)
      .replace('#include <opaque_fragment>', `${ENTRANCE_SHADE}\n#include <opaque_fragment>`)
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
bool beyondPlate = max(abs(vTrailUv.x - 0.5), abs(vTrailUv.y - 0.5)) > 0.5;
if (beyondPlate && vMorph <= 0.0) discard;
vec3 flatColor = beyondPlate ? vec3(${BEYOND_PLATE.toArray().map(glsl).join(', ')}) : linearToOutputTexel(texture2D(uFlat, vec2(vTrailUv.x, 1.0 - vTrailUv.y))).rgb;
gl_FragColor.rgb = mix(flatColor, gl_FragColor.rgb, vMorph);`)
  }
  material.customProgramCacheKey = () => 'soil'
  const ringMaterial = material.clone()
  ringMaterial.onBeforeCompile = material.onBeforeCompile
  ringMaterial.customProgramCacheKey = material.customProgramCacheKey
  return { material, ringMaterial, clodMaterial: createClodMaterial(uniforms), trail: uniforms.uTrail, floorMap: uniforms.uFlat }
}
