import * as THREE from 'three';
import { addCaustics } from './caustics.js';

const VENT = { x: -18, z: -8 };
const BUBBLE_HEIGHT = 30;
const BUBBLE_COUNT = 400;
const GRASS_COUNT = 8000;
const GRASS_RANGE = 70;
const FAR_GROUPS = 10;
const FAR_PER_GROUP = 12;
const FORWARD = new THREE.Vector3(0, 0, 1);

const grassTime = { value: 0 };
const bubbleTime = { value: 0 };
const bubbleScale = { value: 1 };

function createTerrain(floorY) {
  const heightAt = (x, z) =>
    floorY + 1 +
    1.6 * (Math.sin(x * 0.05 + 1) * Math.cos(z * 0.04) + 1.4) +
    Math.sin(x * 0.13 + z * 0.09) +
    0.4 * Math.sin(z * 0.21 - x * 0.17);

  const geometry = new THREE.PlaneGeometry(300, 300, 200, 200);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setY(i, heightAt(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({ color: 0x2a2820, roughness: 1 });
  addCaustics(material, 0.3);
  return { mesh: new THREE.Mesh(geometry, material), heightAt };
}

function createSeagrass(heightAt) {
  const blade = new THREE.PlaneGeometry(0.12, 1, 1, 4);
  blade.translate(0, 0.5, 0);
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.grassTime = grassTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float grassTime;')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vec4 grassBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float bend = position.y * position.y;
        transformed.x += sin(grassTime * 1.4 + grassBase.x * 0.3 + grassBase.z * 0.2) * 0.2 * bend;
        transformed.z += cos(grassTime * 1.1 + grassBase.z * 0.3) * 0.12 * bend;`);
  };

  const mesh = new THREE.InstancedMesh(blade, material, GRASS_COUNT);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  while (placed < GRASS_COUNT) {
    const x = (Math.random() * 2 - 1) * GRASS_RANGE;
    const z = (Math.random() * 2 - 1) * GRASS_RANGE;
    const clump = Math.sin(x * 0.11) * Math.sin(z * 0.13) + Math.sin((x + z) * 0.07);
    if (clump < -0.2 || Math.hypot(x - VENT.x, z - VENT.z) < 4) continue;
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, 0);
    dummy.scale.set(1, 1.5 + Math.random() * 2.5, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    mesh.setColorAt(placed, color.setHSL(0.3 + Math.random() * 0.12, 0.5, 0.12 + Math.random() * 0.1));
    placed++;
  }
  return mesh;
}

function createVent(heightAt) {
  const group = new THREE.Group();
  const y = heightAt(VENT.x, VENT.z);

  const mound = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 3.2, 1.2, 20),
    new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 1 })
  );
  mound.position.set(VENT.x, y + 0.4, VENT.z);
  group.add(mound);

  const glowGeometry = new THREE.CircleGeometry(1.35, 20);
  glowGeometry.rotateX(-Math.PI / 2);
  const glow = new THREE.Mesh(
    glowGeometry,
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff5a14, emissiveIntensity: 4 })
  );
  glow.position.set(VENT.x, y + 1.01, VENT.z);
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
    },
    vertexShader: /* glsl */`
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
      }`,
    fragmentShader: /* glsl */`
      varying float vAlpha;
      varying float vHeat;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float shape = smoothstep(0.5, 0.4, d) * (0.3 + 0.7 * smoothstep(0.2, 0.45, d));
        vec3 color = mix(vec3(0.6, 0.8, 0.9), vec3(1.0, 0.55, 0.2), vHeat * vHeat);
        gl_FragColor = vec4(color, shape * vAlpha * 0.6);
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
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ fog: false }), count);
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
  const { mesh: terrain, heightAt } = createTerrain(floorY);
  const seagrass = createSeagrass(heightAt);
  const vent = createVent(heightAt);
  const farFish = createFarFish(new THREE.Color(waterColor));
  scene.add(terrain, seagrass, vent.group, farFish.mesh);

  return {
    bubbles: vent.bubbles,
    update(t) {
      grassTime.value = t;
      bubbleTime.value = t;
      bubbleScale.value = innerHeight * Math.min(devicePixelRatio, 2) / 2;
      vent.light.intensity = 150 * (0.9 + 0.1 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13.7));
      farFish.update(t);
    },
  };
}
