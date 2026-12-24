// Tripod gait after Wilson 1966, Insect Walking, Annual Review of Entomology 11: legs L1, R2, L3 swing together, R1, L2, R3 half a period later
import * as THREE from 'three'
import { LEG_LENGTH } from './antGeometry.js'

const SWING = 0.55
const LIFT = 0.08
const ANTENNA_WAG = 0.15
const ANTENNA_WAG_SPEED = 6
const ANTENNA_PHASE_COUPLING = 0.3
const GASTER_TINT = 0.35
const CARRIED_SEED_SHAPE = 'vec3(0.6, 0.55, 1.6)'
const CARRIED_DRUPELET_COLOR = new THREE.Color(0.2, 0.002, 0.005)
const CARRIED_SEED_COLOR = new THREE.Color('#8a5a26')

const glsl = (value) => value.toFixed(5)
const glslColor = (color) => `vec3(${color.toArray().map(glsl).join(', ')})`

const VERTEX_HEADER = /* glsl */ `
attribute float aPart;
attribute float aLimb;
attribute vec3 aPivot;
attribute float aPhase;
attribute vec3 aTint;
attribute float aCarry;
uniform float uTime;

bool isGaster() { return abs(aPart - 2.0) < 0.5; }
bool isCrumb() { return aPart > 4.5; }
bool isCarriedSeed() { return isCrumb() && aCarry > 1.5; }
bool isLeg() { return aLimb > -0.5 && aLimb < 5.5; }
bool isAntenna() { return aLimb > 5.5; }
float limbPhase() { return aPhase + PI * mod(aLimb, 2.0); }

float limbYaw() {
  if (isAntenna()) return ${glsl(ANTENNA_WAG)} * sin(uTime * ${glsl(ANTENNA_WAG_SPEED)} + aPhase * ${glsl(ANTENNA_PHASE_COUPLING)} + aLimb);
  if (!isLeg()) return 0.0;
  float side = aLimb < 2.5 ? -1.0 : 1.0;
  return side * ${glsl(SWING)} * sin(limbPhase());
}

vec3 yawAroundY(vec3 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
}
`

const NORMAL_YAW = /* glsl */ `
objectNormal = yawAroundY(objectNormal, limbYaw());
if (isCarriedSeed()) objectNormal /= ${CARRIED_SEED_SHAPE};
`

const POSITION_YAW_AND_LIFT = /* glsl */ `
transformed = aPivot + yawAroundY(transformed - aPivot, limbYaw());
if (isLeg()) transformed.y += ${glsl(LIFT)} * max(0.0, cos(limbPhase())) * distance(position, aPivot) / ${glsl(LEG_LENGTH)};
if (isCarriedSeed()) transformed = aPivot + (transformed - aPivot) * ${CARRIED_SEED_SHAPE};
if (isCrumb() && aCarry < 0.5) transformed = vec3(0.0);
`

const GASTER_TINT_COLOR = /* glsl */ `
if (isGaster()) vColor.rgb = mix(vColor.rgb, aTint, ${glsl(GASTER_TINT)});
if (isCrumb()) vColor.rgb = isCarriedSeed() ? ${glslColor(CARRIED_SEED_COLOR)} : ${glslColor(CARRIED_DRUPELET_COLOR)};
`

function animate(material, uTime) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEADER}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${NORMAL_YAW}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${POSITION_YAW_AND_LIFT}`)
      .replace('#include <color_vertex>', `#include <color_vertex>\n${GASTER_TINT_COLOR}`)
  }
  material.customProgramCacheKey = () => 'ant-crowd'
  return material
}

export function createAntMaterials() {
  const uTime = { value: 0 }
  return {
    uTime,
    material: animate(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, envMapIntensity: 0.35 }), uTime),
    depthMaterial: animate(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uTime),
  }
}
