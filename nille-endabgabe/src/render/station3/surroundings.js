// Height fog after Inigo Quilez, Better Fog, https://iquilezles.org/articles/fog/
// Light through leaves after ../../ha5/plants.js and Barré-Brisebois & Bouchard (2011), Approximating Translucency, GDC
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { fbm3, mulberry32, noise2, smoothstep } from './noise.js'
import { blocked, createNeedleMesh, createRockGeometry, layNeedle } from './scatter.js'
import { flatness } from './nest.js'
import { createPlants } from './plants.js'
import { createStoneMaterial } from './stoneMaterial.js'
import { drawVeins, growVeins } from './venation.js'
import { createRng } from '../../sim/rng.js'
import { anchor } from '../morph.js'

const S = 30 / 4000
const HALF = 15
const TRIES = 600
const WALKWAY = 0.6
const VIEWS = [
  { from: [-4.2, 7.4], to: [-1.2, 1.8], width: 1.4 },
  { from: [1.2, 7.6], to: [0.2, 1.8], width: 1.4 },
]
const OPEN_VIEW = THREE.MathUtils.degToRad(40)

const PLATE_LEAVES = 2
const RING_LEAVES = [4, 6]
const LEAF_LENGTH = [3, 4.4]
const LEAF_WIDTH = 0.56
const LEAF_CONTACT = 0.36
const LEAF_COLORS = ['#7a4a22', '#94602c', '#5f3c22', '#8a7434'].map((hex) => new THREE.Color(hex))
const LEAF_SEGMENTS = [72, 14]
const LEAF_LOBES = 4.5
const LEAF_LOBE_TIPS = [1.1, 2.1, 3.1, 4.1].map((lobe) => lobe / LEAF_LOBES)
const LEAF_TEXTURE = [512, 1024]
const LITTER = 420
const LITTER_SEGMENTS = [22, 6]
const LITTER_REACH = 48
const LITTER_SIZE = [1.6, 3.4]

const ACORN_RADIUS = 0.32
const ACORN_CLEARANCE = 0.62
const NUT_COLORS = [new THREE.Color('#6b3f1c'), new THREE.Color('#b5823f')]
const CUP_COLORS = [new THREE.Color('#4a3722'), new THREE.Color('#8f7650')]

const PLATE_MOSS = 2
const RING_MOSS = [3, 4]
const RING_MOSS_RADIUS = [1.3, 2.5]
const MOSS_RADIUS = [0.7, 1.2]
const MOSS_SHOOTS = 230
const MOSS_DARK = new THREE.Color('#2c3d12')
const MOSS_SHADE = new THREE.Color('#262e12')
const MOSS_BED = new THREE.Color('#625c30')
const MOSS_LIGHT = new THREE.Color('#7d8a2c')

const TWIGS = [2, 3]
const TWIG_COLORS = [new THREE.Color('#3a2a1c'), new THREE.Color('#7b6448')]
const RING_ROCKS = 9
const RING_NEEDLES = 3500
const NEEDLE_REACH = 32
const NEEDLE_COLORS = [new THREE.Color('#7a4a24'), new THREE.Color('#a8743a')]

const TRUNKS = 20
const TRUNK_DISTANCE = [32, 55]
const TRUNK_RADIUS = [0.9, 3.4]
const TRUNK_HEIGHT = 70

const HAZE = /* glsl */`
uniform vec3 fogColor;
vec3 hazeColor(vec3 direction) {
  float towardsSun = 0.5 + 0.5 * dot(normalize(direction.xz + vec2(1e-5)), vec2(-0.5, -0.866));
  vec3 horizon = mix(vec3(0.075, 0.066, 0.03), vec3(0.42, 0.23, 0.08), towardsSun * towardsSun) + vec3(0.5, 0.27, 0.09) * pow(towardsSun, 14.0);
  return fogColor * mix(horizon, vec3(0.022, 0.028, 0.012), smoothstep(0.0, 0.7, direction.y));
}`

THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
varying vec3 vHazeRay;
#endif`
THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
vHazeRay = mvPosition.xyz * mat3(viewMatrix);
#endif`
THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
uniform float fogDensity;
varying vec3 vHazeRay;
${HAZE}
float hazeAmount(vec3 ray) {
  float rise = 0.12 * ray.y;
  float layer = abs(rise) < 1e-3 ? 1.0 : (1.0 - exp(-rise)) / rise;
  float path = length(ray) * exp(-0.12 * max(cameraPosition.y, 0.0)) * layer;
  float rim = smoothstep(36.0, 58.0, length(cameraPosition.xz + ray.xz));
  return fogDensity * max(1.0 - exp(-0.0125 * path), rim);
}
#endif`
THREE.ShaderChunk.tonemapping_fragment = `
#ifdef USE_FOG
gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(normalize(vHazeRay)), hazeAmount(vHazeRay));
#endif
${THREE.ShaderChunk.tonemapping_fragment}`
THREE.ShaderChunk.fog_fragment = ''

const rangeOf = (random, [a, b]) => a + (b - a) * random()
const countOf = (random, [a, b]) => a + Math.floor(random() * (b - a + 1))
const pick = (random, list) => list[Math.floor(random() * list.length)]

function paint(geometry, colorAt) {
  const { position } = geometry.attributes
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) colorAt(position.getX(i), position.getY(i), position.getZ(i)).toArray(colors, i * 3)
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geometry
}

const blocksView = (px, pz, r) => VIEWS.some(({ from, to, width }) => {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const t = THREE.MathUtils.clamp(((px - from[0]) * dx + (pz - from[1]) * dz) / (dx * dx + dz * dz), 0, 1)
  return Math.hypot(px - from[0] - t * dx, pz - from[1] - t * dz) < width + r
})

function createPlacer(sim, occupied, random) {
  const taken = [...occupied]
  const isFree = (x, z, r) => taken.every((other) => Math.hypot(x - other.x, z - other.z) > r + other.r + WALKWAY)
  const settle = (x, z, r) => {
    const spot = { x, z, r }
    taken.push(spot)
    return spot
  }
  return {
    onPlate(r) {
      const reach = 2 * (HALF - r - WALKWAY)
      for (let i = 0; i < TRIES; i++) {
        const x = (random() - 0.5) * reach
        const z = (random() - 0.5) * reach
        if (!blocked(sim, x, z, r) && flatness(x, z) === 0 && !blocksView(x, z, r) && isFree(x, z, r)) return [settle(x, z, r)]
      }
      return []
    },
    onRing(r, depth) {
      for (let i = 0; i < TRIES; i++) {
        const x = (random() - 0.5) * 2 * (HALF + depth)
        const z = (random() - 0.5) * 2 * (HALF + depth)
        if (Math.max(Math.abs(x), Math.abs(z)) > HALF + r && isFree(x, z, r)) return [settle(x, z, r)]
      }
      return []
    },
  }
}

const leafEnvelope = (t) => Math.sin(Math.PI * t ** 0.8) ** 0.6
const lobedWidth = (t) => leafEnvelope(t) * (0.76 + 0.24 * Math.cos(2 * Math.PI * (LEAF_LOBES * t - 0.1))) * smoothstep(0, 0.12, t)

function createLeafGeometry(random, length, color, [along, across]) {
  const blade = new THREE.PlaneGeometry(1, 1, along, across)
  const { position, uv } = blade.attributes
  const halfWidth = length * LEAF_WIDTH / 2
  const offset = 100 * random()
  const cup = rangeOf(random, [0.25, 0.6])
  const curl = [rangeOf(random, [0.4, 0.8]), rangeOf(random, [0.5, 1.1])]
  const twist = rangeOf(random, [-0.3, 0.3])
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i)
    const side = 2 * uv.getY(i) - 1
    const width = side * lobedWidth(t)
    const x = (t - 0.5) * length
    const z = width * halfWidth + 0.12 * length * (t - 0.5) ** 2
    const s = 2 * t - 1
    const crinkle = 0.16 * (fbm3(x * 1.4 + offset, z * 1.4, 3, 3) - 0.44) * Math.min(Math.abs(width) * 2, 1)
    const vein = -0.05 * Math.abs(Math.sin(Math.PI * (LEAF_LOBES * t - 0.7 * Math.abs(side)))) * Math.abs(width)
    const lift = cup * (side * leafEnvelope(t)) ** 2 + (s < 0 ? curl[0] : curl[1]) * Math.abs(s) ** 2.4 + twist * s * width
    position.setXYZ(i, x, 0.05 + Math.max(lift, 0) + crinkle + vein, z)
    uv.setXY(i, side * 0.5 + 0.5, t)
  }
  const base = new THREE.Vector3(-length / 2, 0.05 + curl[0], 0.03 * length)
  const stalkEnd = base.clone().add(new THREE.Vector3(-0.32 * length, -0.02 * length, 0.05 * length))
  const stalk = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    stalkEnd,
    base.clone().add(new THREE.Vector3(-0.15 * length, 0.05 * length, 0)),
    base.clone().add(new THREE.Vector3(0.03 * length, -0.03 * length, 0)),
  ), 12, 0.008 * length, 6)
  for (let i = 0; i <= 6; i++) stalk.attributes.position.setXYZ(i, stalkEnd.x, stalkEnd.y, stalkEnd.z)
  stalk.attributes.uv.array.fill(0.5)
  blade.computeVertexNormals()
  return paint(mergeGeometries([blade, stalk]), () => color)
}

const leafHalfWidth = (t) => LEAF_WIDTH / 2 * lobedWidth(t)

function halfResolution(width, height, valueAt) {
  const columns = width / 2 + 1
  const values = Float32Array.from({ length: columns * (height / 2 + 1) }, (_, i) => valueAt(i % columns, Math.floor(i / columns)))
  return (x, y) => {
    const i = (y >> 1) * columns + (x >> 1)
    const right = i + (x & 1)
    const below = (y & 1) * columns
    return (values[i] + values[right] + values[i + below] + values[right + below]) / 4
  }
}

function createLeafTexture(seed) {
  const [width, height] = LEAF_TEXTURE
  const relief = new Float32Array(width * height)
  const texels = new Uint8Array(width * height * 4)
  const normals = new Uint8Array(width * height * 4)
  const veins = drawVeins(growVeins(createRng(seed ^ 0x1eafe5), leafHalfWidth, LEAF_LOBE_TIPS), leafHalfWidth, width, height)
  const blotchAt = halfResolution(width, height, (x, y) => fbm3(x / 40, y / 40, 1, 4))
  const grainAt = halfResolution(width, height, (x, y) => fbm3(x / 9, y / 9, 7, 3))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const blotch = blotchAt(x, y)
      relief[i] = 3.2 * veins[i] ** 6 + 2.4 * grainAt(x, y)
      const shade = 255 * Math.min(0.55 + 0.75 * blotch, 1) * (1 - 0.45 * smoothstep(0.58, 0.7, blotch))
      texels[i * 4] = shade
      texels[i * 4 + 1] = shade * 0.97
      texels[i * 4 + 2] = shade * 0.93
      texels[i * 4 + 3] = 255 * veins[i]
    }
  }
  const normal = new THREE.Vector3()
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (px, py) => relief[THREE.MathUtils.clamp(py, 0, height - 1) * width + THREE.MathUtils.clamp(px, 0, width - 1)]
      normal.set(at(x - 1, y) - at(x + 1, y), at(x, y - 1) - at(x, y + 1), 1).normalize()
      normals.set([127.5 * normal.x + 127.5, 127.5 * normal.y + 127.5, 127.5 * normal.z + 127.5, 255], (y * width + x) * 4)
    }
  }
  const [map, normalMap] = [texels, normals].map((data) => {
    const texture = new THREE.DataTexture(data, width, height)
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 8
    texture.needsUpdate = true
    return texture
  })
  return { map, normalMap }
}

function letLightThrough(material, strength) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `
      float vein = 0.0;
      #ifdef USE_MAP
        vec4 leafTexel = texture2D(map, vMapUv);
        vein = leafTexel.a;
        diffuseColor.rgb *= leafTexel.rgb * (1.0 + 0.5 * vein);
      #endif`)
      .replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        vec3 sunDirection = directionalLights[0].direction;
        float through = max(-dot(normal, sunDirection), 0.0) * (0.6 + 0.8 * pow(max(dot(geometryViewDir, -sunDirection), 0.0), 3.0));
        reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb) * vec3(1.0, 0.8, 0.5) * through * (1.0 - 0.7 * vein) * ${strength.toFixed(2)};
      #endif`)
  }
  material.customProgramCacheKey = () => `through${strength}`
  return material
}

function createLeaves(field, placer, random, seed) {
  const geometries = []
  const lay = (spot, length) => {
    const geometry = createLeafGeometry(random, length, pick(random, LEAF_COLORS).clone().multiplyScalar(0.85 + 0.3 * random()), LEAF_SEGMENTS)
    geometry.rotateY(2 * Math.PI * random())
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) + spot.x
      const z = position.getZ(i) + spot.z
      position.setXYZ(i, x, position.getY(i) + field.heightAt(x, z), z)
    }
    geometries.push(anchor(geometry, spot.x, field.heightAt(spot.x, spot.z), spot.z))
  }
  const obstacles = []
  for (let i = 0; i < PLATE_LEAVES; i++) {
    const length = rangeOf(random, LEAF_LENGTH)
    const spots = placer.onPlate(LEAF_CONTACT * length)
    spots.forEach((spot) => lay(spot, length))
    obstacles.push(...spots)
  }
  const ringLeaves = countOf(random, RING_LEAVES)
  for (let i = 0; i < ringLeaves; i++) {
    const length = 1.2 * rangeOf(random, LEAF_LENGTH)
    placer.onRing(length / 2, 7).forEach((spot) => lay(spot, length))
  }
  const textures = createLeafTexture(seed)
  const createMaterial = () => letLightThrough(new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.1, ...textures,
  }), 1.2)
  return { mesh: new THREE.Mesh(mergeGeometries(geometries), createMaterial()), litter: createLitter(field, createMaterial(), random), obstacles }
}

function createLitter(field, material, random) {
  const geometry = createLeafGeometry(random, 1, new THREE.Color(1, 1, 1), LITTER_SEGMENTS).scale(1, 0.45, 1)
  const mesh = new THREE.InstancedMesh(geometry, material, LITTER)
  const leaf = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const color = new THREE.Color()
  let placed = 0
  while (placed < LITTER) {
    const x = (random() - 0.5) * 2 * LITTER_REACH
    const z = (random() - 0.5) * 2 * LITTER_REACH
    if (random() > smoothstep(HALF + 2, HALF + 16, Math.max(Math.abs(x), Math.abs(z)))) continue
    leaf.position.set(x, field.heightAt(x, z), z)
    leaf.quaternion.setFromUnitVectors(up, field.normalAt(x, z))
    leaf.rotateY(2 * Math.PI * random())
    leaf.rotateX(0.5 * (random() - 0.5))
    leaf.scale.setScalar(rangeOf(random, LITTER_SIZE))
    leaf.updateMatrix()
    mesh.setMatrixAt(placed, leaf.matrix)
    mesh.setColorAt(placed++, color.copy(pick(random, LEAF_COLORS)).multiplyScalar(0.6 + 0.6 * random()))
  }
  return mesh
}

function createAcorn(field, placer, random) {
  const profile = (points) => points.map(([r, y]) => new THREE.Vector2(r * ACORN_RADIUS, y * ACORN_RADIUS))
  const nut = new THREE.LatheGeometry(new THREE.SplineCurve(profile([[0.95, -0.4], [1, 0.3], [0.93, 1], [0.7, 1.6], [0.36, 1.95], [0.1, 2.05], [0.06, 2.22], [0.001, 2.26]])).getPoints(40), 40)
  const nutTone = new THREE.Color()
  paint(nut, (x, y, z) => {
    const streak = fbm3(Math.atan2(z, x) * 5 + 20, y * 0.8, 2, 3)
    return nutTone.lerpColors(NUT_COLORS[0], NUT_COLORS[1], smoothstep(0.25, 0.7, streak) * 0.7 + 0.3 * smoothstep(0.4, 0, y))
  })
  const cup = new THREE.LatheGeometry(new THREE.SplineCurve(profile([[0.001, -1.02], [0.4, -0.96], [0.85, -0.65], [1.12, -0.15], [1.16, 0.28], [1.08, 0.36], [0.98, 0.3]])).getPoints(48), 96)
  const cupTone = new THREE.Color()
  const scales = (x, y, z) => {
    const row = (y / ACORN_RADIUS + 1.1) * 6.5
    const column = Math.atan2(z, x) / (2 * Math.PI) * 24 + 0.5 * (Math.floor(row) % 2)
    return (1 - 0.8 * Math.abs(2 * (column - Math.floor(column)) - 1)) * (1 - (row - Math.floor(row)) * 0.7)
  }
  const { position } = cup.attributes
  const outward = new THREE.Vector3()
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    outward.fromBufferAttribute(position, i)
    const scale = scales(outward.x, outward.y, outward.z)
    cupTone.lerpColors(CUP_COLORS[0], CUP_COLORS[1], scale).toArray(colors, i * 3)
    outward.multiplyScalar(1 + 0.09 * scale)
    position.setXYZ(i, outward.x, outward.y, outward.z)
  }
  cup.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  cup.computeVertexNormals()
  const stalk = paint(new THREE.CylinderGeometry(0.1 * ACORN_RADIUS, 0.16 * ACORN_RADIUS, 0.6 * ACORN_RADIUS, 8).translate(0, -1.25 * ACORN_RADIUS, 0), () => CUP_COLORS[0])
  const geometry = mergeGeometries([nut, cup, stalk])
  geometry.translate(0, -0.5 * ACORN_RADIUS, 0).rotateZ(THREE.MathUtils.degToRad(rangeOf(random, [78, 86]))).rotateY(2 * Math.PI * random())
  const spots = placer.onPlate(ACORN_CLEARANCE)
  spots.forEach(({ x, z }) => {
    geometry.translate(x, field.heightAt(x, z) + 0.92 * ACORN_RADIUS, z)
    anchor(geometry, x, field.heightAt(x, z), z)
  })
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.25 }))
  mesh.visible = spots.length > 0
  return { mesh, obstacles: spots }
}

function createMossShoot() {
  const points = []
  const colors = []
  const normals = []
  const tone = new THREE.Color()
  for (let whorl = 0; whorl < 5; whorl++) {
    const height = 0.35 + 0.13 * whorl
    for (let k = 0; k < 6; k++) {
      const angle = (k + 0.5 * (whorl % 2)) / 6 * 2 * Math.PI
      const reach = 0.32 - 0.04 * whorl
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      points.push(-0.06 * s, height, 0.06 * c, 0.06 * s, height, -0.06 * c, reach * c, height + 0.14 + 0.06 * whorl, reach * s)
      for (const glow of [0.35, 0.35, 1]) {
        tone.lerpColors(MOSS_DARK, MOSS_LIGHT, glow * (0.4 + 0.15 * whorl)).toArray(colors, colors.length)
        normals.push(0.5 * c, 0.85, 0.5 * s)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

function createMoss(field, placer, random) {
  const radii = Array.from({ length: PLATE_MOSS }, () => rangeOf(random, MOSS_RADIUS))
  const obstacles = radii.flatMap((r) => placer.onPlate(r))
  const ringCount = countOf(random, RING_MOSS)
  const beyond = Array.from({ length: ringCount }, () => placer.onRing(rangeOf(random, RING_MOSS_RADIUS), 12)).flat()
  const cushions = [...obstacles, ...beyond]
  const domeAt = ({ x, z, r }, px, pz) => {
    const inside = Math.max(1 - ((px - x) ** 2 + (pz - z) ** 2) / (r * r), 0)
    return field.heightAt(px, pz) + 0.5 * r * inside ** 0.8 * (0.75 + 0.5 * noise2(px * 1.7, pz * 1.7))
  }
  const tone = new THREE.Color()
  const mounds = cushions.map((cushion) => {
    const mound = new THREE.RingGeometry(0.001, cushion.r, 32, 14).rotateX(-Math.PI / 2)
    const { position } = mound.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) + cushion.x
      const z = position.getZ(i) + cushion.z
      position.setXYZ(i, x, domeAt(cushion, x, z) - 0.03, z)
    }
    mound.computeVertexNormals()
    anchor(mound, cushion.x, field.heightAt(cushion.x, cushion.z), cushion.z)
    return paint(mound, (x, y, z) => tone.lerpColors(MOSS_SHADE, MOSS_BED, smoothstep(0.3, 0.6, fbm3(x * 7, 5, z * 7, 3))))
  })
  const shootsOf = ({ r }) => Math.round(MOSS_SHOOTS * r ** 1.5)
  const total = cushions.reduce((sum, cushion) => sum + shootsOf(cushion), 0)
  const mesh = new THREE.InstancedMesh(createMossShoot(), letLightThrough(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 1.1), total)
  const shoot = new THREE.Object3D()
  let placed = 0
  for (const cushion of cushions) {
    const count = shootsOf(cushion)
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * random()
      const distance = cushion.r * random() ** 0.4
      const x = cushion.x + distance * Math.cos(angle)
      const z = cushion.z + distance * Math.sin(angle)
      const lean = 0.9 * (distance / cushion.r) ** 3
      shoot.position.set(x, domeAt(cushion, x, z) - 0.06, z)
      shoot.rotation.set(lean * Math.sin(angle) + 0.3 * (random() - 0.5), 2 * Math.PI * random(), -lean * Math.cos(angle) + 0.3 * (random() - 0.5), 'ZXY')
      shoot.scale.setScalar(rangeOf(random, [0.28, 0.42]) * Math.max(cushion.r, 1) ** 0.4)
      shoot.updateMatrix()
      mesh.setMatrixAt(placed, shoot.matrix)
      mesh.setColorAt(placed++, tone.setScalar(0.7 + 0.6 * random()))
    }
  }
  return { mesh, mounds, obstacles }
}

function createTwigs(field, placer, random) {
  const tone = new THREE.Color()
  const branch = (points, thick, thin) => {
    const curve = new THREE.CatmullRomCurve3(points)
    const [along, around] = [60, 9]
    const tube = new THREE.TubeGeometry(curve, along, 1, around)
    const { position } = tube.attributes
    const center = new THREE.Vector3()
    const vertex = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
      const t = Math.floor(i / (around + 1)) / along
      curve.getPointAt(t, center)
      vertex.fromBufferAttribute(position, i).sub(center)
      const knots = 1 + 0.35 * Math.max(0, noise2(t * 26, thick * 90) - 0.55) + 0.25 * (fbm3(vertex.x * 3 + 9, t * 40, vertex.z * 3, 3) - 0.5)
      vertex.multiplyScalar((thick + (thin - thick) * t) * knots).add(center)
      position.setXYZ(i, vertex.x, vertex.y, vertex.z)
    }
    tube.computeVertexNormals()
    return paint(tube, (x, y, z) => tone.lerpColors(TWIG_COLORS[0], TWIG_COLORS[1], fbm3(x * 5, y * 5, z * 5, 3)))
  }
  const count = countOf(random, TWIGS)
  return Array.from({ length: count }, () => {
    const length = rangeOf(random, [6, 10])
    return placer.onRing(length / 2.4, 5).flatMap((spot) => {
      const yaw = Math.atan2(spot.z, spot.x) + Math.PI / 2 + 0.7 * (random() - 0.5)
      const thick = rangeOf(random, [0.16, 0.28])
      const bend = rangeOf(random, [-0.6, 0.6])
      const at = (t, sideways, lift) => {
        const x = spot.x + Math.cos(yaw) * length * (t - 0.5) - Math.sin(yaw) * sideways
        const z = spot.z + Math.sin(yaw) * length * (t - 0.5) + Math.cos(yaw) * sideways
        return new THREE.Vector3(x, field.heightAt(x, z) + thick * 0.7 + lift, z)
      }
      const main = Array.from({ length: 7 }, (_, i) => at(i / 6, bend * Math.sin(Math.PI * i / 6) + 0.25 * (random() - 0.5), 0.5 * (i / 6) ** 2))
      const side = random() < 0.5 ? 1 : -1
      const fork = main[3]
      const tip = at(0.95, side * 0.32 * length, 0.9)
      const middle = fork.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.25, 0))
      return [branch(main, thick, 0.35 * thick), branch([fork, middle, tip], 0.5 * thick, 0.18 * thick)]
        .map((geometry) => anchor(geometry, spot.x, field.heightAt(spot.x, spot.z), spot.z))
    })
  }).flat()
}

function createRingRocks(field, placer, random) {
  return Array.from({ length: RING_ROCKS }, () => {
    const r = rangeOf(random, [0.6, 2.4])
    return placer.onRing(r, 20).map(({ x, z }) => anchor(createRockGeometry(random, r).rotateY(2 * Math.PI * random()).translate(x, field.heightAt(x, z) - 0.25 * r, z), x, field.heightAt(x, z), z))
  }).flat()
}

function createRingNeedles(field, obstacles, random) {
  const mesh = createNeedleMesh(RING_NEEDLES)
  const color = new THREE.Color()
  let placed = 0
  while (placed < RING_NEEDLES) {
    const x = (random() - 0.5) * 2 * NEEDLE_REACH
    const z = (random() - 0.5) * 2 * NEEDLE_REACH
    const depth = Math.max(Math.abs(x), Math.abs(z))
    if (depth < HALF - 1.5 || random() > smoothstep(NEEDLE_REACH, HALF, depth) * noise2(x * 0.3 + 50, z * 0.3 + 50) ** 2) continue
    if (obstacles.some((obstacle) => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.r)) continue
    color.lerpColors(NEEDLE_COLORS[0], NEEDLE_COLORS[1], random() ** 2)
    layNeedle(mesh, placed++, field, { x, z, yaw: 2 * Math.PI * random(), stretch: rangeOf(random, [0.8, 1.2]), thickness: 1, lift: 0, color })
  }
  return mesh
}

function createTrunks(field, random) {
  const bark = new THREE.Color()
  const distances = Array.from({ length: TRUNKS }, () => rangeOf(random, TRUNK_DISTANCE)).sort((a, b) => b - a)
  const slots = distances.map((_, i) => (i * 7) % TRUNKS)
  const geometries = distances.map((distance, i) => {
    const angle = Math.PI / 2 + OPEN_VIEW + (slots[i] + 0.15 + 0.7 * random()) / TRUNKS * 2 * (Math.PI - OPEN_VIEW)
    const r = rangeOf(random, TRUNK_RADIUS)
    const x = distance * Math.cos(angle)
    const z = distance * Math.sin(angle)
    const trunk = new THREE.CylinderGeometry(0.75 * r, r, TRUNK_HEIGHT, 72, 24, true).translate(0, TRUNK_HEIGHT / 2, 0)
    const { position } = trunk.attributes
    for (let k = 0; k < position.count; k++) {
      const y = position.getY(k)
      const around = Math.atan2(position.getZ(k), position.getX(k))
      const flare = 1 + 0.7 * Math.exp(-y / (0.9 * r)) * (1 + 0.12 * Math.sin(around * 5 + i))
      position.setXYZ(k, position.getX(k) * flare, y, position.getZ(k) * flare)
    }
    trunk.computeVertexNormals()
    paint(trunk, (px, y, pz) => bark.setScalar(0.45 + 1.1 * fbm3(9 * px / r + 40 * i, y * 0.12, 9 * pz / r, 3)))
    return trunk.rotateZ(0.16 * (random() - 0.5)).translate(x, field.heightAt(x, z) - 1, z)
  })
  const material = new THREE.MeshLambertMaterial({ color: '#33271c', vertexColors: true, depthWrite: false })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      diffuseColor.a *= smoothstep(0.0, 0.55, dot(normal, normalize(vViewPosition)));
      #include <opaque_fragment>`)
  }
  return new THREE.Mesh(mergeGeometries(geometries), material)
}

function createBackdrop(tint) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { opacity: { value: 0 }, fogColor: { value: tint } },
    vertexShader: /* glsl */`
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float opacity;
      varying vec3 vDirection;
      ${HAZE}
      float cellHash(vec2 cell, float period) {
        return fract(sin(dot(vec2(mod(cell.x, period), cell.y), vec2(127.1, 311.7))) * 43758.5453);
      }
      float softNoise(vec2 p, float period) {
        vec2 cell = floor(p);
        float f = smoothstep(0.0, 1.0, p.x - cell.x);
        return mix(cellHash(cell, period), cellHash(cell + vec2(1.0, 0.0), period), f);
      }
      float bokeh(vec2 p, float period) {
        vec2 cell = floor(p);
        float light = cellHash(cell + 0.5, period);
        vec2 center = 0.35 + 0.3 * vec2(cellHash(cell + 11.0, period), cellHash(cell + 23.0, period));
        return light * light * light * smoothstep(0.35, 0.22, distance(p - cell, center));
      }
      void main() {
        vec3 direction = normalize(vDirection);
        float around = atan(direction.z, direction.x) / 6.283185;
        float trunks = smoothstep(0.52, 0.7, softNoise(vec2(around * 90.0 + direction.y, 3.0), 90.0));
        float glints = bokeh(vec2(around * 60.0, direction.y * 9.0), 60.0) + 0.6 * bokeh(vec2(around * 97.0, direction.y * 15.0 + 40.0), 97.0);
        vec3 color = hazeColor(direction);
        color *= 1.0 - 0.45 * trunks * smoothstep(0.0, 0.12, direction.y);
        color *= 1.0 + 1.6 * glints * smoothstep(0.08, 0.3, direction.y);
        gl_FragColor = vec4(color, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(500, 500, 500), material)
  mesh.frustumCulled = false
  return mesh
}

export function createSurroundings(sim, field, scatter, seed) {
  const random = mulberry32(seed ^ 0x3f0e57)
  const placer = createPlacer(sim, scatter.occupied, random)
  const leaves = createLeaves(field, placer, random, seed)
  const acorn = createAcorn(field, placer, random)
  const moss = createMoss(field, placer, random)
  const plants = createPlants(field, placer, letLightThrough, seed)
  const spots = [...leaves.obstacles, ...acorn.obstacles, ...moss.obstacles, ...plants.obstacles]
  const solids = [...moss.mounds, ...createTwigs(field, placer, random), ...createRingRocks(field, placer, random)].map((geometry) => {
    geometry.deleteAttribute('uv')
    return geometry.index ? geometry.toNonIndexed() : geometry
  })
  const ground = new THREE.Mesh(mergeVertices(mergeGeometries(solids)), createStoneMaterial())
  const needles = createRingNeedles(field, spots, random)
  const things = [leaves.mesh, leaves.litter, acorn.mesh, moss.mesh, ground, needles, ...plants.meshes]
  for (const thing of things) thing.castShadow = thing.receiveShadow = true

  const haze = new THREE.FogExp2(0xffffff, 0)
  const backdrop = createBackdrop(haze.color)
  const trunks = createTrunks(field, random)
  backdrop.renderOrder = -2
  trunks.renderOrder = 1

  const group = new THREE.Group()
  group.add(backdrop, trunks, ...things)
  for (const material of [backdrop.material, trunks.material]) material.transparent = material.forceSinglePass = true

  return {
    group,
    things,
    plants: plants.meshes,
    haze,
    obstacles: spots.map(({ x, z, r }) => ({ x: x / S, y: z / S, r: r / S })),
    setWeight(weight) {
      haze.density = weight
      backdrop.material.uniforms.opacity.value = weight
      trunks.material.opacity = weight
    },
  }
}
