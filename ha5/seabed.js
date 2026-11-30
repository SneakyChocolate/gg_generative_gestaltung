import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createSeagrass, createKelp, plantUniforms } from './plants.js';
import { createRocks } from './rocks.js';
import { createHeightField, mulberry32 } from './noise.js';
import { waterUniforms, absorbChunk, flowChunk, addAbsorption } from './water.js';
import { createFishGeometry } from './fish.js';
import { createSpores } from './spores.js';

const VENT = { x: -18, z: -8 };
const BUBBLE_HEIGHT = 30;
const BUBBLE_COUNT = 900;
const BUBBLE_CYCLE = 25;
const BUBBLE_FLOW = 1.2;
const FAR_GROUPS = 10;
const FAR_PER_GROUP = 12;
const FORWARD = new THREE.Vector3(0, 0, 1);

const bubbleTime = { value: 0 };
const bubbleScale = { value: 1 };

function createVent(heightAt) {
  const group = new THREE.Group();
  const y = heightAt(VENT.x, VENT.z);

  const glowGeometry = new THREE.CircleGeometry(1.4, 32);
  glowGeometry.rotateX(-Math.PI / 2);
  const glow = new THREE.Mesh(glowGeometry, new THREE.ShaderMaterial({
    uniforms: {
      time: bubbleTime,
      ...waterUniforms,
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    },
    fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      uniform float time;
      varying vec2 vUv;
      varying vec3 vWorld;
      ${absorbChunk}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = (vUv - 0.5) * 6.0;
        float n = 0.5 * noise(p * 1.5 + vec2(time * 0.1, -time * 0.07)) + 0.5 * noise(p * 3.0 - time * 0.12);
        float hot = 1.0 - smoothstep(0.0, 0.3, abs(n - 0.5));
        vec3 color = mix(vec3(0.35, 0.05, 0.0), vec3(1.0, 0.28, 0.04) * 2.5, hot) + vec3(1.0, 0.7, 0.2) * pow(hot, 4.0) * 2.0;
        gl_FragColor = vec4(waterAbsorb(color, vWorld), smoothstep(0.5, 0.3, length(vUv - 0.5)));
        #include <fog_fragment>
      }`,
    transparent: true,
  }));
  glow.position.set(VENT.x, y + 0.03, VENT.z);
  group.add(glow);

  const light = new THREE.PointLight(0xff6a2a, 150, 45, 2);
  light.position.set(VENT.x, y + 2.5, VENT.z);
  group.add(light);

  const seeds = new Float32Array(BUBBLE_COUNT * 3).map(() => Math.random());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const bubbles = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: {
      time: bubbleTime,
      scale: bubbleScale,
      origin: { value: new THREE.Vector3(VENT.x, y + 1.1, VENT.z) },
      flowDisplace: { value: BUBBLE_FLOW },
      ...waterUniforms,
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    },
    fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      uniform float time;
      uniform float scale;
      uniform vec3 origin;
      uniform float flowDisplace;
      varying float vAlpha;
      varying float vHeat;
      varying float vSquash;
      varying vec3 vWorld;
      ${flowChunk}
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        float height = ${BUBBLE_HEIGHT.toFixed(1)};
        float cycle = ${BUBBLE_CYCLE.toFixed(1)};
        float size = position.z * position.z * position.z;
        float speed = 1.2 + 4.0 * sqrt(size);
        float trickle = step(0.7, hash(position.x * 91.7));
        float release = mix(floor(position.y * 14.0) / 14.0 + position.x * 0.015, position.y, trickle);
        float age = mod(time + release * cycle, cycle);
        float h = age * speed;
        float k = clamp(h / height, 0.0, 1.0);

        float angle = hash(position.y * 47.3 + position.x) * 6.2831;
        float spread = sqrt(position.x) * (0.25 + k * 2.2);
        float wobble = 0.03 + size * 0.35;
        float spin = age * (5.0 + size * 4.0) + angle;
        float drift = sin(time * 0.25 + h * 0.12) * k * k * 1.8;
        vec3 p = origin + vec3(
          cos(angle) * spread + cos(spin) * wobble + drift,
          min(h, height),
          sin(angle) * spread + sin(spin) * wobble);
        p += waterFlow(p.xz) * uFlowMix * flowDisplace * k * k;
        vWorld = p;

        float diameter = (0.05 + size * 0.45) * (1.0 + 0.5 * k);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = diameter * scale / max(-mv.z, 0.1);
        vAlpha = smoothstep(0.0, 0.01, k) * (1.0 - smoothstep(0.96, 1.0, k));
        vHeat = exp(-k * 5.0);
        vSquash = size * 0.4 * (1.0 + 0.35 * sin(age * 14.0 + angle));
        gl_Position = projectionMatrix * mv;
        vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      varying float vAlpha;
      varying float vHeat;
      varying float vSquash;
      varying vec3 vWorld;
      ${absorbChunk}
      void main() {
        vec2 c = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
        c.y /= 1.0 - vSquash;
        float d = length(c);
        if (d > 1.0) discard;
        float rim = smoothstep(0.55, 0.92, d) * smoothstep(1.0, 0.9, d);
        float highlight = smoothstep(0.28, 0.0, length(c - vec2(-0.32, 0.42)));
        float caustic = smoothstep(0.35, 0.0, length(c - vec2(0.15, -0.55))) * 0.35;
        vec3 water = vec3(0.6, 0.82, 0.92);
        vec3 color = mix(water, vec3(1.0, 0.5, 0.18), vHeat);
        vec3 light = color * (rim + caustic + 0.06) + vec3(1.0) * highlight;
        gl_FragColor = vec4(waterAbsorb(light, vWorld), (rim * 0.75 + caustic + highlight + 0.06) * vAlpha);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  }));
  bubbles.frustumCulled = false;
  group.add(bubbles);

  return { group, light, bubbles };
}

function createFarFish() {
  const geometry = createFishGeometry();
  const count = FAR_GROUPS * FAR_PER_GROUP;
  const material = new THREE.MeshBasicMaterial({ color: 0x061419 });
  addAbsorption(material);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;

  const fish = [];
  for (let g = 0; g < FAR_GROUPS; g++) {
    const radius = 60 + Math.random() * 60;
    const group = {
      radius,
      y: -8 + Math.random() * 30,
      speed: (0.04 + Math.random() * 0.06) * (Math.random() < 0.5 ? -1 : 1) * 40 / radius,
      phase: Math.random() * Math.PI * 2,
    };
    for (let i = 0; i < FAR_PER_GROUP; i++) {
      fish.push({
        ...group,
        angleOffset: (Math.random() - 0.5) * 0.12,
        radiusOffset: (Math.random() - 0.5) * 6,
        yOffset: (Math.random() - 0.5) * 6,
      });
    }
  }

  const dummy = new THREE.Object3D();
  const heading = new THREE.Vector3();
  const update = t => {
    fish.forEach((f, i) => {
      const a = f.phase + f.speed * t + f.angleOffset;
      const r = f.radius + f.radiusOffset;
      dummy.position.set(Math.cos(a) * r, f.y + f.yOffset + Math.sin(t * 0.3 + f.phase) * 2, Math.sin(a) * r);
      const sign = Math.sign(f.speed);
      heading.set(-Math.sin(a) * sign, 0, Math.cos(a) * sign);
      dummy.quaternion.setFromUnitVectors(FORWARD, heading);
      dummy.scale.setScalar(4);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, update };
}

export function createSeabed(scene, floorY) {
  const random = mulberry32(7);
  const heightAt = createHeightField(floorY, VENT);
  const vent = createVent(heightAt);
  const farFish = createFarFish();
  const terrain = createTerrain(heightAt, VENT);
  const seagrass = createSeagrass(heightAt, VENT, random);
  const kelp = createKelp(heightAt, VENT, random);
  const spores = createSpores(kelp, bubbleScale);
  const rocks = createRocks(heightAt, VENT, random);
  const rockGroup = new THREE.Group().add(...rocks);
  [terrain, ...rocks].forEach(mesh => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  scene.add(terrain, seagrass, kelp, rockGroup, vent.group, farFish.mesh, spores);

  return {
    bubbles: vent.bubbles,
    spores,
    aoHidden: [seagrass, kelp, spores],
    toggles: { terrain, seagrass, kelp, spores, rocks: rockGroup, vent: vent.group, 'far fish': farFish.mesh },
    update(t) {
      plantUniforms.plantTime.value = t;
      bubbleTime.value = t;
      bubbleScale.value = innerHeight * Math.min(devicePixelRatio, 2) / 2;
      vent.light.intensity = 150 * (0.9 + 0.1 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13.7));
      farFish.update(t);
    },
  };
}
