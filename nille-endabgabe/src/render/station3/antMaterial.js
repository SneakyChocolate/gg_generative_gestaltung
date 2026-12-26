// Tripod gait after Wilson 1966, Insect Walking, Annual Review of Entomology 11: legs L1, R2, L3 swing together, R1, L2, R3 half a period later
// Foot path, two-bone IK and cuticle after hero/ant-v2.js and hero/ant-material-v2.js
// Translucency after Barré-Brisebois & Bouchard 2011, Approximating Translucency for a Fast, Cheap and Convincing Subsurface Scattering Look, GDC
import * as THREE from 'three'
import { GASTER_LIFT, PRESETS, TERGITE_FRONT, TERGITE_LEN, TROCHANTER_HEIGHT } from './hero/ant-v2.js'
import { GLSL_CUTICLE } from './hero/ant-material-v2.js'
import { PART, PRESET_NAME, STUDIO_LENGTH } from './bakeAnt.js'

const DUTY = 0.55
export const STANCE_TRAVEL = 0.245
export const STRIDE = STANCE_TRAVEL / DUTY
const LIFT = 0.038
const TUCK = 0.016
const BOB = 0.0044
const SWAY = [0.035, 0.03]
const BODY_HEIGHT = 0.196
const ANTENNA_SWING = 0.18
const ANTENNA_WANDER = 0.16
const FUNICULUS_WANDER = 0.2

const PRESET = PRESETS[PRESET_NAME]
const JOB_TINTS = ['royalblue', 'green', 'palegreen'].map((name) => new THREE.Color(name))
const JOB_FULL = 0.6
const JOB_ACCENT = 0.18
const ACCENT_LUMINANCE = 0.26
const JOB_ACCENT_TINTS = JOB_TINTS.map((tint) => tint.clone().multiplyScalar(Math.min(1, ACCENT_LUMINANCE / tint.toArray().reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0))))
const SOIL_REFLECTION = [0.2, 0.12, 0.07]
const SKY_REFLECTION = [0.6, 0.55, 0.5]
const ACCENT_TERGITE = [TERGITE_FRONT - TERGITE_LEN, TERGITE_FRONT]
const BAND_WIDTH = 0.035
const DRUPELET_COLOR = new THREE.Color(0.2, 0.002, 0.005)
const SEED_COLOR = new THREE.Color('#8a5a26')
const SEED_SHAPE = 'vec3(0.6, 0.55, 1.6)'
const SEED_PULL = 0.035
const LIMB_SHADOW_MARGIN = 0.007
const DETAIL_FADE = [8, 14]
const HAIR_CELLS = 230
const HAIR_DENSITY = 0.14
const HAIR_COVER = 0.1
const HAIR_SHADE = 0.32
const FAR_GASTER_GAIN = 1
const FAR_GASTER_FADE = [4, 10]

const BODY_FINISH = [PRESET.rough, PRESET.coat, 0.22]
const EYE_FINISH = [0.3, 1, 0.05]
const FINISH = {
  [PART.head]: [...BODY_FINISH, 0.3],
  [PART.meso]: [...BODY_FINISH, 0.35],
  [PART.petiole]: [...BODY_FINISH, 0.6],
  [PART.gaster]: [...BODY_FINISH, 0.25],
  [PART.eye]: [...EYE_FINISH, 0],
  [PART.mandible]: [PRESET.rough + 0.12, PRESET.coat, 0.22, 0.5],
  [PART.crumb]: [0.4, 1, 0.12, 1],
}
const LEG_FINISH = [...BODY_FINISH, 0.6]

const glsl = (value) => value.toFixed(5)
const glslVector = (values) => `vec${values.length}(${values.map(glsl).join(', ')})`
const glslColor = (color) => glslVector(new THREE.Color(color).toArray())
const finishTable = Object.values(PART).map((part) => glslVector(FINISH[part] ?? LEG_FINISH)).join(', ')

const VERTEX_HEADER = /* glsl */ `
attribute float aPart;
attribute float aLimb;
attribute vec3 aPivot;
attribute vec4 aState;
attribute vec4 aForm;
attribute vec4 aBend;
attribute vec2 aRide;
uniform float uTime;
uniform vec3 uTrochanters[6];
uniform vec3 uKnees[6];
uniform vec3 uAnkles[6];
uniform vec3 uElbows[2];
uniform vec3 uNeck;
#define legScale aForm.x
#define antennaScale aForm.y
#define eyeScale aForm.z
#define headScale aForm.w

bool isPart(int part) { return int(aPart + 0.5) == part; }
bool isCrumb() { return isPart(${PART.crumb}); }
bool isHeadPart() { return isPart(${PART.head}) || isPart(${PART.eye}) || isPart(${PART.mandible}) || isCrumb() || aLimb > 5.5; }
bool isCarriedSeed() { return isCrumb() && aState.w > 1.5; }

vec3 turnBetween(vec3 v, vec3 from, vec3 to) {
  vec3 axis = cross(from, to);
  float cosine = dot(from, to);
  return v * cosine + cross(axis, v) + axis * dot(axis, v) / (1.0 + cosine);
}

vec3 turnAround(vec3 v, vec3 axis, float angle) {
  return v * cos(angle) + cross(axis, v) * sin(angle) + axis * dot(axis, v) * (1.0 - cos(angle));
}

vec3 footShift(int leg) {
  float cycle = fract(aState.x + 0.5 * float(leg % 2));
  if (cycle < ${glsl(DUTY)}) return vec3(${glsl(STANCE_TRAVEL)} * (0.5 - cycle / ${glsl(DUTY)}), 0.0, 0.0);
  float swing = (cycle - ${glsl(DUTY)}) / ${glsl(1 - DUTY)};
  float arc = sin(PI * swing);
  float inward = leg < 3 ? -1.0 : 1.0;
  return vec3(${glsl(STANCE_TRAVEL)} * (smoothstep(0.0, 1.0, swing) - 0.5), ${glsl(LIFT)} * arc, inward * ${glsl(TUCK)} * arc);
}

vec3 swayed(vec3 p) {
  float turn = 2.0 * PI * aState.x;
  vec3 sway = vec3(${glsl(SWAY[0])}, ${glsl(SWAY[1])}, 0.0) * sin(turn);
  float rise = ${glsl(TROCHANTER_HEIGHT / STUDIO_LENGTH)} * (legScale - 1.0);
  return p + cross(sway, p - vec3(0.0, ${glsl(BODY_HEIGHT)}, 0.0)) + vec3(0.0, ${glsl(BOB)} * sin(2.0 * turn) + rise + aRide.x, 0.0);
}

vec3 kneeBetween(vec3 trochanter, vec3 ankle, vec3 restTrochanter, vec3 restKnee, vec3 restAnkle) {
  float femur = legScale * distance(restTrochanter, restKnee);
  float tibia = legScale * distance(restKnee, restAnkle);
  vec3 along = ankle - trochanter;
  float reach = min(length(along), femur + tibia - 1e-4);
  along = normalize(along);
  vec3 restAlong = normalize(restAnkle - restTrochanter);
  vec3 bend = restKnee - restTrochanter;
  bend = turnBetween(bend - restAlong * dot(bend, restAlong), restAlong, along);
  float cosine = clamp((femur * femur + reach * reach - tibia * tibia) / (2.0 * femur * reach), -1.0, 1.0);
  return trochanter + femur * (along * cosine + normalize(bend) * sqrt(1.0 - cosine * cosine));
}

vec3 besideTrochanter(vec3 p, vec3 trochanter) {
  trochanter.y = 0.0;
  return trochanter + (p - trochanter) * legScale;
}

vec3 stretched(vec3 v, vec3 along) {
  return v + along * dot(v, along) * (legScale - 1.0);
}

void poseLeg(inout vec3 p, inout vec3 n) {
  int leg = int(aLimb + 0.5);
  vec3 shift = footShift(leg) * legScale;
  vec3 restTrochanter = uTrochanters[leg];
  if (isPart(${PART.tarsus})) {
    p = besideTrochanter(p, restTrochanter) + shift;
    return;
  }
  vec3 restKnee = uKnees[leg];
  vec3 restAnkle = uAnkles[leg];
  vec3 trochanter = swayed(restTrochanter);
  vec3 ankle = besideTrochanter(restAnkle, restTrochanter) + shift;
  vec3 knee = kneeBetween(trochanter, ankle, restTrochanter, restKnee, restAnkle);
  if (isPart(${PART.femur})) {
    vec3 from = normalize(restKnee - restTrochanter);
    vec3 to = normalize(knee - trochanter);
    p = trochanter + turnBetween(stretched(p - restTrochanter, from), from, to);
    n = turnBetween(n, from, to);
  } else {
    vec3 from = normalize(restAnkle - restKnee);
    vec3 to = normalize(ankle - knee);
    p = knee + turnBetween(stretched(p - restKnee, from), from, to);
    n = turnBetween(n, from, to);
  }
}

void poseAntenna(inout vec3 p, inout vec3 n) {
  float side = aLimb < 6.5 ? -1.0 : 1.0;
  float seed = 40.0 * aState.y + side;
  float yaw = ${glsl(ANTENNA_SWING)} * side * sin(2.0 * PI * aState.x) + ${glsl(ANTENNA_WANDER)} * (sin(2.3 * uTime + seed) + 0.5 * sin(5.1 * uTime + 1.7 * seed));
  if (isPart(${PART.funiculus})) {
    vec3 elbow = uElbows[int(aLimb - 5.5)];
    float pitch = ${glsl(FUNICULUS_WANDER)} * (sin(3.1 * uTime + 2.0 * seed) + 0.6 * sin(7.3 * uTime + seed));
    p = elbow + turnAround(p - elbow, vec3(0.0, 0.0, 1.0), pitch);
    n = turnAround(n, vec3(0.0, 0.0, 1.0), pitch);
  }
  p = aPivot + turnAround(p - aPivot, vec3(0.0, 1.0, 0.0), yaw) * antennaScale;
  n = turnAround(n, vec3(0.0, 1.0, 0.0), yaw);
}

void turnJoint(inout vec3 p, inout vec3 n, vec3 joint, float yaw, float pitch) {
  p = joint + turnAround(turnAround(p - joint, vec3(0.0, 0.0, 1.0), pitch), vec3(0.0, 1.0, 0.0), yaw);
  n = turnAround(turnAround(n, vec3(0.0, 0.0, 1.0), pitch), vec3(0.0, 1.0, 0.0), yaw);
}

void shapeBody(inout vec3 p, inout vec3 n) {
  if (isPart(${PART.gaster})) {
    float lift = -${glsl(GASTER_LIFT)} * max(0.0, 1.0 - legScale);
    p = aPivot + turnAround(p - aPivot, vec3(0.0, 0.0, 1.0), lift) * aBend.x;
    n = turnAround(n, vec3(0.0, 0.0, 1.0), lift);
    turnJoint(p, n, aPivot, aBend.z, -aBend.w);
  }
  if (isPart(${PART.petiole})) turnJoint(p, n, aPivot, 0.4 * aBend.z, 0.0);
  if (isPart(${PART.eye})) p = aPivot + (p - aPivot) * eyeScale;
  if (isPart(${PART.head}) || isPart(${PART.eye}) || isPart(${PART.mandible})) p = uNeck + (p - uNeck) * headScale;
  if (isCrumb() || aLimb > 5.5) p += (aPivot - uNeck) * (headScale - 1.0);
  if (isHeadPart()) turnJoint(p, n, uNeck, -aBend.y, -aRide.y);
}

void poseAnt(inout vec3 p, inout vec3 n) {
  if (isCrumb() && aState.w < 0.5) {
    p = vec3(0.0);
    return;
  }
  if (isCarriedSeed()) {
    p = aPivot + (p - aPivot) * ${SEED_SHAPE} - vec3(${glsl(SEED_PULL)}, 0.0, 0.0);
    n = normalize(n / ${SEED_SHAPE});
  }
  if (aLimb > -0.5 && aLimb < 5.5 && !isPart(${PART.coxa})) {
    poseLeg(p, n);
    return;
  }
  if (aLimb > 5.5) poseAntenna(p, n);
  shapeBody(p, n);
  p = swayed(p);
}
`

const VERTEX_VARYINGS = /* glsl */ `
varying vec3 vStudio;
varying vec4 vFinish;
varying vec3 vJobTint;
varying vec3 vJobAccent;
varying float vGaster;
varying float vInstanceScale;
`

const FILL_VARYINGS = /* glsl */ `
#include <color_vertex>
vStudio = position * ${glsl(STUDIO_LENGTH)};
vGaster = isPart(${PART.gaster}) ? 1.0 : 0.0;
vJobTint = JOB_TINTS[int(aState.z + 0.5)];
vJobAccent = JOB_ACCENT_TINTS[int(aState.z + 0.5)];
vFinish = FINISH[int(aPart + 0.5)];
if (isCarriedSeed()) vFinish = vec4(0.5, 0.2, 0.3, 0.2);
if (isCrumb()) vColor.rgb *= isCarriedSeed() ? ${glslColor(SEED_COLOR)} : ${glslColor(DRUPELET_COLOR)};
`

const FRAGMENT_HEADER = /* glsl */ `
uniform mat4 uGasterFrame;
uniform float uJobStrength;
varying vec3 vStudio;
varying vec4 vFinish;
varying vec3 vJobTint;
varying vec3 vJobAccent;
varying float vGaster;
varying float vInstanceScale;
${GLSL_CUTICLE}
`

const CUTICLE_COLOR = /* glsl */ `
#include <color_fragment>
float relief = 0.0;
float edge = 1.0;
float grain = 0.0;
float band = 0.0;
float hair = 0.0;
#ifdef NEAR_DETAIL
  float closeness = 1.0 - smoothstep(${glsl(DETAIL_FADE[0])}, ${glsl(DETAIL_FADE[1])}, length(vViewPosition) / vInstanceScale);
  if (closeness > 0.0 && vFinish.x > 0.41) {
    vec3 cell = vStudio * 60.0;
    float fineVisible = closeness * (1.0 - smoothstep(0.12, 0.45, length(fwidth(cell))));
    float coarseVisible = closeness * (1.0 - smoothstep(0.12, 0.6, length(fwidth(cell * 0.3))));
    relief = (vnoise(vStudio * 7.0) - 0.5) * 1.2 * closeness;
    grain = closeness * ((vnoise(vStudio * 16.0) - 0.5) * 0.3 + (vnoise(vStudio * 55.0) - 0.5) * 0.12);
    if (coarseVisible > 0.0) {
      vec3 coarse = voronoi(cell * 0.3 + 5.0);
      relief += coarseVisible * (1.0 - 0.5 * fineVisible) * (smoothstep(0.0, 0.3, coarse.y - coarse.x) * 0.5 - smoothstep(0.2, 0.0, coarse.x) * 0.6);
    }
    if (fineVisible > 0.0) {
      vec3 fine = voronoi(cell);
      edge = mix(1.0, fine.y - fine.x, fineVisible);
      relief += fineVisible * smoothstep(0.0, 0.22, fine.y - fine.x) * 0.6;
      diffuseColor.rgb *= 1.0 + (fine.z - 0.5) * 0.14 * fineVisible;
      diffuseColor.rgb *= mix(1.0, 0.8, (1.0 - smoothstep(0.0, 0.12, edge)) * fineVisible);
    }
  }
#endif
if (vGaster > 0.5) {
  vec3 onGaster = (uGasterFrame * vec4(vStudio / ${glsl(STUDIO_LENGTH)}, 1.0)).xyz;
  float along = onGaster.z;
  float pixel = fwidth(along);
  vec4 margins = abs(vec4(along) - (${glsl(TERGITE_FRONT + 0.02)} - ${glsl(TERGITE_LEN)} * vec4(0.0, 1.0, 2.0, 3.0)));
  float width = max(${glsl(BAND_WIDTH)}, pixel);
  float margin = min(min(margins.x, margins.y), min(margins.z, margins.w)) / width;
  float onTop = smoothstep(-0.3, 0.05, onGaster.y);
  band = exp(-margin * margin) * onTop * ${glsl(BAND_WIDTH)} / width;
  diffuseColor.rgb = mix(diffuseColor.rgb, ${glslColor(PRESET.margin)}, band * 0.85);
  float soft = max(0.012, pixel);
  float accent = smoothstep(${glsl(ACCENT_TERGITE[0])} - soft, ${glsl(ACCENT_TERGITE[0])} + soft, along) * (1.0 - smoothstep(${glsl(ACCENT_TERGITE[1])} - soft, ${glsl(ACCENT_TERGITE[1])} + soft, along));
  hair = ${glsl(HAIR_COVER)};
  #ifdef NEAR_DETAIL
    vec3 hairCell = vStudio * ${glsl(HAIR_CELLS)};
    float hairVisible = 1.0 - smoothstep(0.5, 1.2, length(fwidth(hairCell)));
    if (hairVisible > 0.0) {
      float strand = step(hash3(floor(hairCell)).x, ${glsl(HAIR_DENSITY)}) * smoothstep(0.55, 0.35, length(fract(hairCell) - 0.5));
      hair = mix(hair, strand, hairVisible);
    }
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, ${glslColor(PRESET.hair)} * ${glsl(HAIR_SHADE)}, hair);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vJobAccent, vJobTint, uJobStrength), mix(accent * ${glsl(JOB_ACCENT)}, ${glsl(JOB_FULL)}, uJobStrength));
}
diffuseColor.rgb *= vColor.a * (1.0 + vGaster * ${glsl(FAR_GASTER_GAIN)} * smoothstep(${glsl(FAR_GASTER_FADE[0])}, ${glsl(FAR_GASTER_FADE[1])}, length(vViewPosition) / vInstanceScale));
`

const CUTICLE_ROUGHNESS = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = clamp(vFinish.x + (1.0 - smoothstep(0.0, 0.15, edge)) * 0.25 - band * 0.15 + grain, 0.05, 1.0);
`

const CUTICLE_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
#ifdef NEAR_DETAIL
  float height = relief * 0.0018 * vInstanceScale / ${glsl(STUDIO_LENGTH)};
  if (closeness > 0.0) normal = perturbNormal(-vViewPosition, normal, vec2(dFdx(height), dFdy(height)), faceDirection);
#endif
`

const CUTICLE_COAT = /* glsl */ `
#include <lights_physical_fragment>
material.clearcoat = vFinish.y * (1.0 - hair);
material.clearcoatRoughness = clamp(vFinish.z + grain * 0.5, 0.0525, 1.0);
`

const SOIL_IN_REFLECTIONS = /* glsl */ `
#include <lights_fragment_maps>
vec3 mirrored = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
vec3 surroundings = mix(${glslVector(SOIL_REFLECTION)}, ${glslVector(SKY_REFLECTION)}, smoothstep(-0.1, 0.6, mirrored.y)) * vColor.a;
radiance *= surroundings;
clearcoatRadiance *= surroundings;
`

const TRANSLUCENCY = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
  float through = pow(clamp(dot(normalize(vViewPosition), -(directionalLights[0].direction + normal * 0.35)), 0.0, 1.0), 3.0);
  outgoingLight += ${glslColor(PRESET.trans)} * diffuseColor.rgb * through * (vFinish.w + band * 0.8) * mix(1.0, vColor.a, 0.7) * 4.0;
#endif
#include <opaque_fragment>
`

const VERTEX_TABLES = /* glsl */ `
const vec3 JOB_TINTS[3] = vec3[3](${JOB_TINTS.map(glslColor).join(', ')});
const vec3 JOB_ACCENT_TINTS[3] = vec3[3](${JOB_ACCENT_TINTS.map(glslColor).join(', ')});
const vec4 FINISH[${Object.keys(PART).length}] = vec4[${Object.keys(PART).length}](${finishTable});
`

const POSE_NORMAL = /* glsl */ `
#include <beginnormal_vertex>
vec3 posedPosition = position;
poseAnt(posedPosition, objectNormal);
`

const POSE_SHADOW = /* glsl */ `
vec3 transformed = position;
vec3 outward = normal;
poseAnt(transformed, outward);
if (aLimb > -0.5) transformed += outward * ${glsl(LIMB_SHADOW_MARGIN)};
`

const HERO_RELIEF = 'float hScaled = H * 0.0025 * uBump;'
const HERO_TRANSLUCENCY = 'vec3 Lt = normalize(uTransLightDir);'
const ENV_INTENSITY = 0.35
const SEED_SCALE = [1.6, 0.55, 0.6]

export function createHeroCrumbMaterial(isSeed) {
  const color = isSeed ? SEED_COLOR : DRUPELET_COLOR
  const finish = isSeed ? { roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.3 } : { roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.12 }
  return new THREE.MeshPhysicalMaterial({ color, vertexColors: true, envMapIntensity: ENV_INTENSITY / 2, ...finish })
}

export function shapeHeroCrumb(crumb, isSeed) {
  crumb.scale.set(...(isSeed ? [SEED_SCALE[2], SEED_SCALE[1], SEED_SCALE[0]] : [1, 1, 1]))
  return isSeed ? -SEED_PULL * STUDIO_LENGTH : 0
}

export function matchHeroMaterial(material, uniforms, isGaster) {
  material.envMapIntensity = ENV_INTENSITY
  if (!material.userData.local?.uPart) return
  const { onBeforeCompile } = material
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uAntLength;')
      .replace(HERO_RELIEF, `${HERO_RELIEF.slice(0, -1)} * uAntLength / ${glsl(STUDIO_LENGTH)};`)
      .replace(HERO_TRANSLUCENCY, 'vec3 Lt = directionalLights[0].direction;')
      .replace('#include <lights_fragment_maps>', SOIL_IN_REFLECTIONS.replace('vColor.a', 'vAO'))
    if (!isGaster) return
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uJobStrength, uGasterScale, uFar;\nuniform vec3 uJobTint, uJobAccent;')
      .replace('diffuseColor.rgb *= mix(1.0, vAO, uAO);', /* glsl */ `
        float along = vObj.z / uGasterScale;
        float soft = max(0.012, fwidth(along));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glslColor(PRESET.hair)} * ${glsl(HAIR_SHADE)}, ${glsl(HAIR_COVER)} * uFar);
        float accent = smoothstep(${glsl(ACCENT_TERGITE[0])} - soft, ${glsl(ACCENT_TERGITE[0])} + soft, along) * (1.0 - smoothstep(${glsl(ACCENT_TERGITE[1])} - soft, ${glsl(ACCENT_TERGITE[1])} + soft, along));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uJobAccent, uJobTint, uJobStrength), mix(accent * ${glsl(JOB_ACCENT)}, ${glsl(JOB_FULL)}, uJobStrength));
        diffuseColor.rgb *= mix(1.0, vAO, uAO) * (1.0 + ${glsl(FAR_GASTER_GAIN)} * smoothstep(${glsl(FAR_GASTER_FADE[0])}, ${glsl(FAR_GASTER_FADE[1])}, length(vViewPosition) / uAntLength));
      `)
  }
  material.customProgramCacheKey = () => `hero${isGaster}${onBeforeCompile.toString()}`
}

export function createHeroLimbShadow() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${glsl(LIMB_SHADOW_MARGIN * STUDIO_LENGTH)};`)
  }
  return material
}

export const jobTintsOf = (job) => [JOB_TINTS[job], JOB_ACCENT_TINTS[job]]

export function createAntMaterials({ trochanters, knees, ankles, neck, elbows, gasterFrame }) {
  const uTime = { value: 0 }
  const uJobStrength = { value: 0 }
  const uniforms = {
    uTime,
    uJobStrength,
    uTrochanters: { value: trochanters },
    uKnees: { value: knees },
    uAnkles: { value: ankles },
    uElbows: { value: elbows },
    uNeck: { value: neck },
    uGasterFrame: { value: gasterFrame },
  }

  function colorMaterial(defines) {
    const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, envMapIntensity: 0.35 })
    Object.assign(material.defines, defines)
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEADER}${VERTEX_VARYINGS}${VERTEX_TABLES}`)
        .replace('#include <beginnormal_vertex>', POSE_NORMAL)
        .replace('#include <begin_vertex>', 'vec3 transformed = posedPosition;\nvInstanceScale = length(instanceMatrix[0].xyz);')
        .replace('#include <color_vertex>', FILL_VARYINGS)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT_HEADER}`)
        .replace('#include <color_fragment>', CUTICLE_COLOR)
        .replace('#include <roughnessmap_fragment>', CUTICLE_ROUGHNESS)
        .replace('#include <normal_fragment_maps>', CUTICLE_NORMAL)
        .replace('#include <lights_physical_fragment>', CUTICLE_COAT)
        .replace('#include <lights_fragment_maps>', SOIL_IN_REFLECTIONS)
        .replace('#include <opaque_fragment>', TRANSLUCENCY)
    }
    return material
  }

  const shadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  shadow.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEADER}`)
      .replace('#include <begin_vertex>', POSE_SHADOW)
  }

  return { near: colorMaterial({ NEAR_DETAIL: '' }), crowd: colorMaterial({}), shadow, uTime, uJobStrength }
}
