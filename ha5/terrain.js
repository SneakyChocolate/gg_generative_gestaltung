import * as THREE from 'three';
import { addCaustics, causticUniforms } from './caustics.js';
import { addAbsorption } from './water.js';

const commonFunctions = /* glsl */`
uniform vec2 ventXZ;
uniform float terrainTime;
varying vec3 vTerrainWorld;
varying vec3 vTerrainNormal;

float tHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float tNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float tFbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * tNoise(p);
    p = p * 2.03 + 17.0;
    amp *= 0.5;
  }
  return sum;
}
`;

export function createTerrain(heightAt, vent) {
  const geometry = new THREE.PlaneGeometry(300, 300, 240, 240);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setY(i, heightAt(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  addCaustics(material, 0.3);
  const caustics = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    caustics(shader, renderer);
    shader.uniforms.ventXZ = { value: new THREE.Vector2(vent.x, vent.z) };
    shader.uniforms.terrainTime = causticUniforms.causticTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTerrainWorld;\nvarying vec3 vTerrainNormal;')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vTerrainWorld = position;
        vTerrainNormal = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + commonFunctions)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        vec2 tp = vTerrainWorld.xz;
        float tn = tFbm(tp * 0.35);
        float fine = tFbm(tp * 3.0);
        float steep = 1.0 - clamp(vTerrainNormal.y, 0.0, 1.0);
        float rockMix = smoothstep(0.18, 0.4, steep + (tn - 0.45) * 0.3);
        float strata = 0.5 + 0.5 * sin(vTerrainWorld.y * 5.0 + tn * 4.0);
        vec3 sand = mix(vec3(0.075, 0.065, 0.045), vec3(0.17, 0.15, 0.1), tn) * (0.75 + 0.5 * fine);
        vec3 rock = mix(vec3(0.03, 0.028, 0.026), vec3(0.09, 0.075, 0.06), strata) * (0.7 + 0.6 * fine);
        float algae = smoothstep(0.5, 0.7, tFbm(tp * 0.12 + 7.0)) * (1.0 - rockMix);
        vec3 albedo = mix(mix(sand, rock, rockMix), vec3(0.025, 0.05, 0.03), algae * 0.6);
        diffuseColor.rgb *= albedo;
        float heat = exp(-pow(length(tp - ventXZ) / 3.4, 2.0));
        totalEmissiveRadiance += vec3(1.0, 0.3, 0.06) * heat * (0.25 + 1.5 * tFbm(tp * 1.6 + terrainTime * 0.15));`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        vec3 worldNormal = normalize(vTerrainNormal);
        float ripplePhase = dot(tp, vec2(0.8, 0.6)) * 2.2 + tFbm(tp * 0.2) * 6.0;
        float sandAmount = 1.0 - rockMix;
        worldNormal = normalize(worldNormal
          + vec3(0.8, 0.0, 0.6) * cos(ripplePhase) * 0.22 * sandAmount
          + vec3(tFbm(tp * 5.0) - 0.5, 0.0, tFbm(tp * 5.0 + 9.0) - 0.5) * 0.3);
        normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);`);
  };
  addAbsorption(material);
  material.customProgramCacheKey = () => 'terrain';
  return new THREE.Mesh(geometry, material);
}
