// Quellen: Deussen et al. (1998), Realistic Modeling and Rendering of Plant Ecosystems, SIGGRAPH (Dichtekarten statt gleichmäßiger Streuung);
// Bridson (2007), Fast Poisson Disk Sampling in Arbitrary Dimensions, SIGGRAPH Sketches (Platzierung der Büschel);
// Boulanger, Pattanaik, Bouatouch (2009), Rendering Grass in Real Time with Dynamic Lighting, IEEE CG&A 29(1) (Spitzen, Biegung, Lichtdurchlässigkeit der Halme)
import * as THREE from 'three';
import { noise2, smoothstep, flatnessAt, poissonDisk } from './noise.js';
import { waterUniforms, flowChunk, addAbsorption } from './water.js';
import { addCaustics } from './caustics.js';

export const plantUniforms = { plantTime: { value: 0 }, translucency: { value: 1 } };

const vertexDeclarations = /* glsl */`
uniform float plantTime;
attribute vec4 aSeed;
varying float vT;
varying float vX;
varying vec3 vSeed;
vec3 plantLocal(vec3 world) {
  return transpose(mat3(instanceMatrix)) * world;
}
`;

const PLANT_CAUSTIC = 0.15;

const fragmentDeclarations = /* glsl */`
uniform float translucency;
varying float vT;
varying float vX;
varying vec3 vSeed;
float plantRoughness = 1.0;
float kelpHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kelpNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = smoothstep(0.0, 1.0, fract(p));
  return mix(mix(kelpHash(i), kelpHash(i + vec2(1.0, 0.0)), f.x), mix(kelpHash(i + vec2(0.0, 1.0)), kelpHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float kelpFbm(vec2 p) { return kelpNoise(p) * 0.65 + kelpNoise(p * 2.07 + 17.0) * 0.35; }
`;

// Quelle: Barré-Brisebois & Bouchard (2011), Approximating Translucency, GDC / SIGGRAPH Course.
const leafTranslucency = /* glsl */`
  float backLight = pow(clamp(dot(normalize(cameraPosition - vCausticWorld), -causticSunDir), 0.0, 1.0), 3.0);
  totalEmissiveRadiance += vec3(0.1, 0.45, 0.35) * backLight * smoothstep(0.0, 1.0, abs(vX))
    * mix(0.4, 1.0, vT) * translucency;`;

const seagrassVertex = /* glsl */`#include <begin_vertex>
  float t = position.y;
  vT = t;
  vX = position.x * 2.0;
  float taper = 1.0 - pow(t, 3.0) * 0.95;
  transformed.x = position.x * aSeed.w * taper;
  transformed.y = t * aSeed.z;
  transformed.z = aSeed.y * t * t * aSeed.z * 0.35;
  vec3 base = instanceMatrix[3].xyz;
  float wave = sin(plantTime * 1.3 + base.x * 0.12 + base.z * 0.08 + aSeed.x * 2.0) * 0.5;
  vec3 sway = mix(vec3(1.0, 0.0, 0.35) * wave, waterFlow(base.xz), uFlowMix);
  float flutter = sin(plantTime * 3.1 + aSeed.x * 6.2831 + t * 4.0) * 0.2;
  vec3 offset = (vec3(1.0, 0.0, 0.35) * 0.6 + sway + vec3(-0.35, 0.0, 1.0) * flutter) * t * t * aSeed.z * 0.18;
  transformed += plantLocal(offset);`;

const seagrassFragment = /* glsl */`#include <color_fragment>
  diffuseColor.rgb *= mix(vec3(0.5, 0.65, 0.45), vec3(1.7, 1.55, 0.8), smoothstep(0.3, 1.0, vT));
  diffuseColor.rgb *= (0.4 + 0.6 * smoothstep(0.0, 0.25, vT)) * (1.0 - 0.3 * smoothstep(0.3, 0.0, abs(vX)));
  totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.4 * vT);
  ${leafTranslucency}`;

const kelpVertex = /* glsl */`#include <begin_vertex>
  float t = position.y;
  float height = aSeed.z;
  vSeed = aSeed.xyz;
  float stipe = smoothstep(0.0, 0.18, t);
  vT = t;
  vX = position.x * 2.0;
  float width = aSeed.w * mix(0.12, 1.0, stipe) * (1.0 - pow(t, 4.0) * 0.85);
  float ruffle = 1.0 + 0.22 * sin(t * height * 5.0 + aSeed.x * 6.2831) * stipe;
  float twist = t * height * 0.25 + aSeed.x * 6.2831;
  float across = position.x * width * ruffle;
  transformed.x = across * cos(twist);
  transformed.y = t * height;
  transformed.z = across * sin(twist) + aSeed.y * t * t * height * 0.15 + sin(t * height * 0.6 + aSeed.x * 6.2831) * 0.35 * stipe;
  vec3 base = instanceMatrix[3].xyz;
  float wave = sin(plantTime * 0.6 + base.x * 0.05 + base.z * 0.04 - t * 1.5) * 0.6;
  vec3 sway = mix(vec3(1.0, 0.0, 0.35) * wave, waterFlow(base.xz), uFlowMix);
  float flutter = sin(plantTime * 1.7 + aSeed.x * 6.2831 - t * 3.0) * 0.25;
  vec3 offset = (vec3(1.0, 0.0, 0.35) * 0.8 + sway + vec3(-0.35, 0.0, 1.0) * flutter) * t * t * height * 0.15;
  transformed += plantLocal(offset);`;

const kelpFragment = /* glsl */`#include <color_fragment>
  float along = vT * vSeed.z;
  float patches = kelpFbm(vec2(vX * 0.9, along * 0.18) + vSeed.x * 40.0);
  float streaks = kelpFbm(vec2(vX * 9.0 + vSeed.x * 17.0, along * 0.35));
  float speckle = kelpNoise(vec2(vX * 22.0, along * 1.6) + vSeed.x * 91.0);
  float crust = smoothstep(0.78, 0.84, speckle) * (1.0 - smoothstep(0.1, 0.5, vT));
  float aged = smoothstep(0.65, 1.0, vT + (patches - 0.5) * 0.35);
  diffuseColor.rgb *= mix(vec3(0.92, 1.0, 1.02), vec3(1.12, 1.02, 0.82), patches) * (0.9 + 0.2 * streaks);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 1.35, 0.9) + 0.04, aged * 0.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.25, 1.0), crust * 0.5);
  plantRoughness = mix(0.7, 1.25, streaks) + crust * 0.3;
  diffuseColor.rgb *= mix(vec3(0.45, 0.4, 0.3), vec3(1.2, 1.1, 0.7), smoothstep(0.1, 1.0, vT));
  diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.2, 0.0, abs(vX)) * smoothstep(0.1, 0.3, vT);
  totalEmissiveRadiance += diffuseColor.rgb * (0.08 + 0.35 * vT);
  ${leafTranslucency}`;

function patchVertex(shader, vertex) {
  shader.uniforms.plantTime = plantUniforms.plantTime;
  Object.assign(shader.uniforms, waterUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + vertexDeclarations + flowChunk)
    .replace('#include <begin_vertex>', vertex);
}

function createMaterial(key, vertex, fragment) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    patchVertex(shader, vertex);
    shader.uniforms.translucency = plantUniforms.translucency;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + fragmentDeclarations)
      .replace('#include <color_fragment>', fragment)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * plantRoughness, 0.05, 1.0);');
  };
  addCaustics(material, PLANT_CAUSTIC, undefined, 1);
  addAbsorption(material);
  material.customProgramCacheKey = () => key;
  return material;
}

function createDepthMaterial(key, vertex) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = shader => patchVertex(shader, vertex);
  material.customProgramCacheKey = () => key;
  return material;
}

function createOccluderMaterial(key, vertex) {
  const material = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => patchVertex(shader, vertex);
  material.customProgramCacheKey = () => key;
  return material;
}

function createInstances(segments, material, plants) {
  const geometry = new THREE.PlaneGeometry(1, 1, 1, segments);
  geometry.translate(0, 0.5, 0);
  const seeds = new Float32Array(plants.length * 4);
  const mesh = new THREE.InstancedMesh(geometry, material, plants.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  plants.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.setHSL(p.hue, p.saturation, p.lightness));
    seeds.set([p.phase, p.bend, p.height, p.width], i * 4);
  });
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  mesh.frustumCulled = false;
  return mesh;
}

export function createSeagrass(heightAt, vent, random, obstacles) {
  const RANGE = 65;
  const blades = [];
  poissonDisk(RANGE * 2, RANGE * 2, 1.5, random).forEach(([px, pz]) => {
    const x = px - RANGE;
    const z = pz - RANGE;
    const patch = smoothstep(0.45, 0.7, noise2(x * 0.05 + 3, z * 0.05 + 8) * 0.7 + noise2(x * 0.17, z * 0.17) * 0.3);
    const flat = smoothstep(0.82, 0.95, flatnessAt(heightAt, x, z));
    if (random() > patch * flat || Math.hypot(x - vent.x, z - vent.z) < 5) return;
    if (obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.radius + 0.4)) return;
    const olive = noise2(x * 0.03 + 50, z * 0.03) > 0.55;
    const clumpHeight = 1 + 2.2 * patch * random();
    const count = 5 + Math.floor(random() * 6);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const distance = random() * 0.4;
      const bx = x + Math.cos(angle) * distance;
      const bz = z + Math.sin(angle) * distance;
      blades.push({
        x: bx,
        y: heightAt(bx, bz) - 0.05,
        z: bz,
        yaw: random() * Math.PI * 2,
        phase: random(),
        bend: 0.4 + random() * 0.8,
        height: clumpHeight * (0.6 + random() * 0.8),
        width: 0.05 * (0.8 + random() * 0.4),
        hue: (olive ? 0.15 : 0.28) + random() * 0.05,
        saturation: 0.45,
        lightness: 0.12 + random() * 0.1,
      });
    }
  });
  const mesh = createInstances(6, createMaterial('seagrass', seagrassVertex, seagrassFragment), blades);
  mesh.userData.occluder = createOccluderMaterial('seagrass-occluder', seagrassVertex);
  mesh.receiveShadow = true;
  return mesh;
}

export function createKelp(heightAt, vent, random) {
  const stalks = [];
  poissonDisk(150, 150, 16, random)
    .map(([px, pz]) => [px - 75, pz - 75])
    .filter(([x, z]) => {
      const r = Math.hypot(x, z);
      return r > 24 && r < 70 && flatnessAt(heightAt, x, z) > 0.8 && Math.hypot(x - vent.x, z - vent.z) > 10 && Math.hypot(x, z - 55) > 22;
    })
    .slice(0, 24)
    .forEach(([x, z]) => {
      const count = 8 + Math.floor(random() * 12);
      for (let i = 0; i < count; i++) {
        const angle = random() * Math.PI * 2;
        const distance = Math.sqrt(random()) * 3.5;
        const sx = x + Math.cos(angle) * distance;
        const sz = z + Math.sin(angle) * distance;
        stalks.push({
          x: sx,
          y: heightAt(sx, sz) - 0.1,
          z: sz,
          yaw: random() * Math.PI * 2,
          phase: random(),
          bend: 0.5 + random(),
          height: 10 + random() * 14,
          width: 0.22 + random() * 0.2,
          hue: 0.09 + random() * 0.07,
          saturation: 0.5 + random() * 0.2,
          lightness: 0.05 + random() * 0.11,
        });
      }
    });
  const mesh = createInstances(28, createMaterial('kelp', kelpVertex, kelpFragment), stalks);
  mesh.customDepthMaterial = createDepthMaterial('kelp-depth', kelpVertex);
  mesh.userData.occluder = createOccluderMaterial('kelp-occluder', kelpVertex);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
