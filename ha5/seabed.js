import * as THREE from 'three';
import { createTerrain } from './terrain.js';
import { createSeagrass, createKelp, plantUniforms } from './plants.js';
import { createRocks } from './rocks.js';
import { createHeightField, mulberry32 } from './noise.js';

const VENT = { x: -18, z: -8 };
const BUBBLE_HEIGHT = 30;
const BUBBLE_COUNT = 400;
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
    uniforms: { time: bubbleTime },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float time;
      varying vec2 vUv;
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
        gl_FragColor = vec4(color, smoothstep(0.5, 0.3, length(vUv - 0.5)));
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
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    },
    fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      uniform float time;
      uniform float scale;
      uniform vec3 origin;
      varying float vAlpha;
      varying float vHeat;
      void main() {
        float height = ${BUBBLE_HEIGHT.toFixed(1)};
        float h = mod(time * (1.5 + position.x * 2.0) + position.y * height, height);
        float k = h / height;
        float spread = 1.5 * (1.0 + k * 2.0);
        vec3 p = origin + vec3(
          (position.x - 0.5) * spread + sin(h * 1.7 + position.y * 6.2831) * 0.25,
          h,
          (position.z - 0.5) * spread + cos(h * 1.3 + position.x * 6.2831) * 0.25);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_PointSize = (0.12 + position.z * 0.2) * (1.0 + k) * scale / max(-mv.z, 0.1);
        vAlpha = smoothstep(0.0, 0.03, k) * (1.0 - smoothstep(0.8, 1.0, k));
        vHeat = 1.0 - k;
        gl_Position = projectionMatrix * mv;
        vec4 mvPosition = mv;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <fog_pars_fragment>
      varying float vAlpha;
      varying float vHeat;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float shape = smoothstep(0.5, 0.4, d) * (0.3 + 0.7 * smoothstep(0.2, 0.45, d));
        vec3 color = mix(vec3(0.6, 0.8, 0.9), vec3(1.0, 0.55, 0.2), vHeat * vHeat);
        gl_FragColor = vec4(color, shape * vAlpha * 0.6);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  }));
  bubbles.frustumCulled = false;
  group.add(bubbles);

  return { group, light, bubbles };
}

function createFarFish(waterColor) {
  const geometry = new THREE.ConeGeometry(0.065, 0.6, 6);
  geometry.rotateX(Math.PI / 2);
  const count = FAR_GROUPS * FAR_PER_GROUP;
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), count);
  mesh.frustumCulled = false;

  const fish = [];
  const dark = new THREE.Color(0x061419);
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
      mesh.setColorAt(g * FAR_PER_GROUP + i, dark.clone().lerp(waterColor, (radius - 60) / 60 * 0.8));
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

export function createSeabed(scene, floorY, waterColor) {
  const random = mulberry32(7);
  const heightAt = createHeightField(floorY, VENT);
  const vent = createVent(heightAt);
  const farFish = createFarFish(new THREE.Color(waterColor));
  const terrain = createTerrain(heightAt, VENT);
  const seagrass = createSeagrass(heightAt, VENT, random);
  const kelp = createKelp(heightAt, VENT, random);
  const rocks = createRocks(heightAt, VENT, random);
  const rockGroup = new THREE.Group().add(...rocks);
  [terrain, ...rocks].forEach(mesh => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  scene.add(terrain, seagrass, kelp, rockGroup, vent.group, farFish.mesh);

  return {
    bubbles: vent.bubbles,
    aoHidden: [seagrass, kelp],
    toggles: { terrain, seagrass, kelp, rocks: rockGroup, vent: vent.group, 'far fish': farFish.mesh },
    update(t) {
      plantUniforms.plantTime.value = t;
      bubbleTime.value = t;
      bubbleScale.value = innerHeight * Math.min(devicePixelRatio, 2) / 2;
      vent.light.intensity = 150 * (0.9 + 0.1 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13.7));
      farFish.update(t);
    },
  };
}
