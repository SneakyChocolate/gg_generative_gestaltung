// Procedural stone: layered value noise in object space, noise from hero/ant-material-v2.js
import * as THREE from 'three'
import { GLSL_CUTICLE } from './hero/ant-material-v2.js'
import { patch } from '../morph.js'

const SPECULAR = 0.3
const GRAZING = 0.08

export const MATTE = `#include <lights_physical_fragment>
material.specularColor *= ${SPECULAR.toFixed(4)};
material.specularF90 = ${GRAZING.toFixed(4)};`

const STONE_SURFACE = /* glsl */ `
#include <color_fragment>
float texel = length(fwidth(vStone));
float rough = 0.0;
float relief = 0.0;
float strength = 0.5;
float size = 1.0 / 5.0;
vec3 spot = vStone + 0.12 * vec3(vnoise(vStone * 2.3), vnoise(vStone * 2.3 + 7.0), vnoise(vStone * 2.3 + 13.0));
for (int octave = 0; octave < 5; octave++) {
  float seen = 1.0 - smoothstep(0.3, 0.8, texel / size);
  float wave = seen > 0.0 ? mix(0.5, vnoise(spot / size), seen) : 0.5;
  rough += strength * wave;
  relief += size * (wave - 0.5);
  strength *= 0.55;
  size *= 0.47;
  spot = spot.yzx + 3.1;
}
rough = smoothstep(0.32, 0.8, rough);
diffuseColor.rgb *= mix(vec3(0.3, 0.29, 0.29), vec3(0.68, 0.61, 0.53), rough);
float crevice = smoothstep(0.35, 0.0, normalize(cross(dFdx(vStone), dFdy(vStone))).y * (gl_FrontFacing ? 1.0 : -1.0) + 0.4 * (rough - 0.5));
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.47, 0.36), crevice);
`

export function createStoneMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.1 })
  patch(material, 'stone', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vStone;\n${GLSL_CUTICLE}`)
      .replace('#include <color_fragment>', STONE_SURFACE)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = perturbNormal(-vViewPosition, normal, 0.35 * vec2(dFdx(relief), dFdy(relief)), faceDirection);`)
      .replace('#include <lights_physical_fragment>', MATTE)
  })
  return material
}
