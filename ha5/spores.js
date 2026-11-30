// Biolumineszente Sporen an den Kelp-Stängeln: kleine addierte Punkt-Sprites, deren Helligkeit
// über dem Bloom-Threshold liegt. Quelle: three.js UnrealBloomPass,
// https://threejs.org/docs/#examples/en/postprocessing/UnrealBloomPass
import * as THREE from 'three';
import { plantUniforms } from './plants.js';
import { waterUniforms, absorbChunk, flowChunk } from './water.js';

const SPORES_PER_STALK = 3;
const SPORE_SIZE = 0.32;
const SPORE_BRIGHTNESS = 2.2;
const SPORE_DRIFT = 0.18;
const HEIGHT_MIN = 0.35;
const HEIGHT_SPAN = 0.45;
const GOLDEN_ANGLE = 2.39996;

export function createSpores(kelp, scale) {
  const matrices = kelp.instanceMatrix.array;
  const seeds = kelp.geometry.getAttribute('aSeed').array;
  const count = kelp.count * SPORES_PER_STALK;
  const positions = new Float32Array(count * 3);
  const sways = new Float32Array(count * 4);
  const levels = new Float32Array(count);
  let i = 0;
  for (let stalk = 0; stalk < kelp.count; stalk++) {
    const m = stalk * 16;
    const s = stalk * 4;
    const phase = seeds[s];
    const height = seeds[s + 2];
    for (let spore = 0; spore < SPORES_PER_STALK; spore++) {
      const t = HEIGHT_MIN + HEIGHT_SPAN * (spore + 0.5) / SPORES_PER_STALK;
      const angle = phase * Math.PI * 2 + spore * GOLDEN_ANGLE;
      const radius = 0.12 + 0.1 * (spore % 2);
      positions[i * 3] = matrices[m + 12] + Math.cos(angle) * radius;
      positions[i * 3 + 1] = matrices[m + 13] + height * t;
      positions[i * 3 + 2] = matrices[m + 14] + Math.sin(angle) * radius;
      sways[i * 4] = matrices[m + 12];
      sways[i * 4 + 1] = matrices[m + 14];
      sways[i * 4 + 2] = phase;
      sways[i * 4 + 3] = height;
      levels[i] = t;
      i++;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSway', new THREE.BufferAttribute(sways, 4));
  geometry.setAttribute('aT', new THREE.BufferAttribute(levels, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      plantTime: plantUniforms.plantTime,
      scale,
      brightness: { value: SPORE_BRIGHTNESS },
      ...waterUniforms,
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    },
    fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      uniform float plantTime;
      uniform float scale;
      attribute vec4 aSway;
      attribute float aT;
      varying float vPulse;
      varying vec3 vWorld;
      ${flowChunk}
      void main() {
        vec3 base = vec3(aSway.x, 0.0, aSway.y);
        float height = aSway.w;
        float wave = sin(plantTime * 0.6 + base.x * 0.05 + base.z * 0.04 - aT * 1.5) * 0.6;
        vec3 sway = mix(vec3(1.0, 0.0, 0.35) * wave, waterFlow(base.xz), uFlowMix);
        float flutter = sin(plantTime * 1.7 + aSway.z * 6.2831 - aT * 3.0) * 0.25;
        vec3 offset = (vec3(1.0, 0.0, 0.35) * 0.8 + sway + vec3(-0.35, 0.0, 1.0) * flutter)
          * aT * aT * height * 0.15;
        float pulsePhase = aSway.z * 6.2831 + aT * 9.0;
        vec3 p = position + offset;
        p.x += sin(plantTime * 0.7 + pulsePhase) * ${SPORE_DRIFT.toFixed(2)};
        p.y += sin(plantTime * 0.9 + pulsePhase) * ${SPORE_DRIFT.toFixed(2)} * 0.5;
        p.z += cos(plantTime * 0.6 + pulsePhase * 1.3) * ${SPORE_DRIFT.toFixed(2)};
        vWorld = p;
        vPulse = 0.75 + 0.25 * sin(plantTime * 2.3 + pulsePhase);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = ${SPORE_SIZE.toFixed(2)} * scale / max(-mv.z, 0.1) * vPulse;
        gl_Position = projectionMatrix * mv;
        vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      uniform float brightness;
      varying float vPulse;
      varying vec3 vWorld;
      ${absorbChunk}
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.45, d);
        float halo = 1.0 - smoothstep(0.2, 1.0, d);
        float alpha = core + halo * 0.35;
        if (alpha < 0.01) discard;
        vec3 color = mix(vec3(1.0, 0.35, 0.03), vec3(1.0, 0.8, 0.25), core);
        gl_FragColor = vec4(waterAbsorb(color * brightness * vPulse, vWorld), alpha);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
