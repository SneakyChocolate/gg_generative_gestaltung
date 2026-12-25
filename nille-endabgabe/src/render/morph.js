import * as THREE from 'three'

const BAND = 2.5
const SECONDS = 8
const OVERSHOOT = 0.15
export const CORNER = 15 * Math.SQRT2
export const FRONT_END = CORNER + BAND
export const SPLIT_OFF = -1e4
const SPLIT_BAND = 0.8

export const uniforms = { uFront: { value: 0 }, uBand: { value: BAND }, uSplit: { value: SPLIT_OFF } }
export const isSplit = () => uniforms.uSplit.value > SPLIT_OFF

export const GLSL_MORPH = /* glsl */ `
uniform float uFront;
uniform float uBand;
uniform float uSplit;
bool isSplit() { return uSplit > ${SPLIT_OFF.toFixed(1)}; }
float morphSplit(float x) { return smoothstep(-uBand, uBand, x - uSplit); }
float morphWeight(vec2 p) {
  if (uFront <= 0.0) return 0.0;
  return (1.0 - smoothstep(uFront - uBand, uFront, min(length(p), ${CORNER.toFixed(4)}))) * morphSplit(p.x);
}
float morphPop(float w) { return w * (1.0 + ${OVERSHOOT.toFixed(2)} * sin(PI * w)); }`

export function weight(x, z) {
  const front = uniforms.uFront.value
  if (front <= 0) return 0
  const band = uniforms.uBand.value
  const split = THREE.MathUtils.smoothstep(x - uniforms.uSplit.value, -band, band)
  return (1 - THREE.MathUtils.smoothstep(Math.min(Math.hypot(x, z), CORNER), front - band, front)) * split
}

export const pop = (w) => w * (1 + OVERSHOOT * Math.sin(Math.PI * w))

let startedAt = null

function unsplit() {
  uniforms.uSplit.value = SPLIT_OFF
  uniforms.uBand.value = BAND
}

export function setFront(front) {
  startedAt = null
  unsplit()
  uniforms.uFront.value = front
}

export function start(time) {
  unsplit()
  startedAt = time
}

export function split(x) {
  startedAt = null
  uniforms.uFront.value = FRONT_END
  uniforms.uBand.value = SPLIT_BAND
  uniforms.uSplit.value = x
}

export function update(time) {
  if (startedAt === null) return
  const t = (time - startedAt) / SECONDS
  uniforms.uFront.value = FRONT_END * THREE.MathUtils.smoothstep(t, 0, 1)
  if (t >= 1) startedAt = null
}

export function patch(material, tag, edit) {
  const { onBeforeCompile } = material
  const key = material.customProgramCacheKey() + tag
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    edit(shader)
  }
  material.customProgramCacheKey = () => key
}

const SCALE_AROUND_ANCHOR = /* glsl */ `#include <begin_vertex>
{
#ifdef USE_INSTANCING
  mat3 basis = mat3(instanceMatrix);
  vec3 origin = instanceMatrix[3].xyz;
#else
  mat3 basis = mat3(1.0);
  vec3 origin = vec3(0.0);
#endif
#ifdef ANCHORED
  vec3 anchor = aAnchor;
#else
  vec3 anchor = origin;
#endif
  float w = morphWeight(anchor.xz);
  float size = morphPop(w);
  vec3 shift = vec3(anchor.x, anchor.y * w, anchor.z) - origin - size * (anchor - origin);
  vec3 squares = vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]));
  transformed = size * transformed + (shift * basis) / max(squares, vec3(1e-12));
}`

function scaleMaterial(material, anchored) {
  if (anchored) material.defines = { ...material.defines, ANCHORED: '' }
  patch(material, `morph${anchored}`, (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_MORPH}\n#ifdef ANCHORED\nattribute vec3 aAnchor;\n#endif`)
      .replace('#include <begin_vertex>', SCALE_AROUND_ANCHOR)
  })
}

export function scaleWithWave(root) {
  root.traverse((mesh) => {
    if (!mesh.isMesh) return
    const anchored = 'aAnchor' in mesh.geometry.attributes
    scaleMaterial(mesh.material, anchored)
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
    scaleMaterial(mesh.customDepthMaterial, anchored)
  })
}

export function anchor(geometry, x, y, z) {
  const anchors = new Float32Array(geometry.attributes.position.count * 3)
  for (let i = 0; i < anchors.length; i += 3) anchors.set([x, y, z], i)
  geometry.setAttribute('aAnchor', new THREE.BufferAttribute(anchors, 3))
  return geometry
}
