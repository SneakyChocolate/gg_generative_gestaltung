import * as THREE from 'three';
import { ZigSimulation, RENDER_STRIDE } from './wasm.js';
import { addCaustics } from './caustics.js';
import { FISH_LENGTH, createFishGeometry, createFishTexture, addSwimWag, fishUniforms } from './fish.js';

const SEED = 1234;
const FORWARD = new THREE.Vector3(0, 0, 1);
const PREY_COLOR = new THREE.Color(0xffd166);
const PREDATOR_COLOR = new THREE.Color(0xff4422);
const RIM_COLOR = new THREE.Color(0x5fd8ff);
const RIM_POWER = 3.0;
const RIM_STRENGTH = 0.6;
const PREDATOR_SCALE = 5.4; // 3× the old 1.8; keep in sync with sim's eat radius
const PREDATOR_GLOW = 0.2; // dimmed emissive colour, no more 12–16 pulse

// Quelle: Fresnel-Term nach Schlick-Approximation, C. Schlick (1994), An Inexpensive BRDF Model for Physically-based Rendering
function addRimLight(material, color, power, strength) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.rimColor = { value: color };
    shader.uniforms.rimPower = { value: power };
    shader.uniforms.rimStrength = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimPower;\nuniform float rimStrength;')
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight += rimColor * rimStrength * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), rimPower);
        #include <opaque_fragment>`);
  };
}

// Quelle: three.js MeshMatcapMaterial, https://threejs.org/docs/#api/en/materials/MeshMatcapMaterial
function createMatcapTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size * 0.35, size * 0.3, 0, size * 0.5, size * 0.5, size * 0.5);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.25, '#c8dcec');
  gradient.addColorStop(0.7, '#4a6f8f');
  gradient.addColorStop(1, '#0c1a2a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Demo renderer for the Zig simulation: instanced cones driven by the
 * exported render buffer. Population sizes come from Zig, not from JS.
 * `settings` currently only carries the visual fish scale.
 */
export async function addZigSchool(scene, agents, settings = {}, follow) {
  const sim = await ZigSimulation.create({ seed: SEED });
  const prey = sim.prey;
  const predators = sim.predators;

  const geometry = createFishGeometry();
  const fishMap = createFishTexture();
  const material = new THREE.MeshPhysicalMaterial({
    map: fishMap,
    side: THREE.DoubleSide,
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.3,
  });
  const predatorMaterial = material.clone();
  material.color.copy(PREY_COLOR);
  predatorMaterial.color.copy(PREDATOR_COLOR);
  predatorMaterial.emissive.copy(PREDATOR_COLOR).multiplyScalar(PREDATOR_GLOW);
  predatorMaterial.emissiveMap = fishMap;
  addCaustics(material, 0.8);
  addCaustics(predatorMaterial, 0.8);
  addSwimWag(material);
  addSwimWag(predatorMaterial);
  addRimLight(material, RIM_COLOR, RIM_POWER, RIM_STRENGTH);
  addRimLight(predatorMaterial, RIM_COLOR, RIM_POWER, RIM_STRENGTH);

  const matcap = new THREE.MeshMatcapMaterial({ matcap: createMatcapTexture(), map: fishMap, side: THREE.DoubleSide });
  const predatorMatcap = matcap.clone();
  predatorMatcap.color.copy(PREDATOR_COLOR).multiplyScalar(1.5);
  addCaustics(matcap, 0.8);
  addCaustics(predatorMatcap, 0.8);
  addSwimWag(matcap);
  addSwimWag(predatorMatcap);
  addRimLight(matcap, RIM_COLOR, RIM_POWER, RIM_STRENGTH);
  addRimLight(predatorMatcap, RIM_COLOR, RIM_POWER, RIM_STRENGTH);

  const instanced = (mat, n) => {
    const mesh = new THREE.InstancedMesh(geometry, mat, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const preyMesh = instanced(material, prey);
  const predatorMesh = instanced(predatorMaterial, predators);

  addEventListener('keydown', e => {
    if (e.code !== 'KeyM') return;
    const useMatcap = preyMesh.material === material;
    preyMesh.material = useMatcap ? matcap : material;
    predatorMesh.material = useMatcap ? predatorMatcap : predatorMaterial;
  });

  let glowing = false;
  addEventListener('keydown', e => {
    if (e.code === 'KeyG') glowing = !glowing;
  });

  const dummy = new THREE.Object3D();
  const direction = new THREE.Vector3();
  let time = 0;
  const scaleSetting = settings.scale ?? 1;

  agents.push({
    update(dt) {
      sim.step(dt);

      const data = sim.render; // refreshed view, safe after wasm growth
      const ids = sim.ids;
      const count = sim.count;
      let p = 0;
      let q = 0;
      let followIndex = -1;
      for (let i = 0; i < count; i++) {
        const b = i * RENDER_STRIDE;
        const isPredator = data[b + 7] > 0.5;

        dummy.position.set(data[b], data[b + 1], data[b + 2]);

        direction.set(data[b + 3], data[b + 4], data[b + 5]);
        if (direction.lengthSq() > 1e-6) {
          dummy.quaternion.setFromUnitVectors(FORWARD, direction.normalize());
          if (ids[i] === follow?.id) follow.direction.copy(direction);
        }

        const scale = (isPredator ? PREDATOR_SCALE : 0.9 + (ids[i] % 5) * 0.04) * scaleSetting;
        dummy.scale.setScalar(scale);
        if (ids[i] === follow?.id) {
          followIndex = i;
          follow.position.copy(dummy.position);
          follow.size = scale * FISH_LENGTH;
        }
        dummy.updateMatrix();
        if (isPredator) predatorMesh.setMatrixAt(q++, dummy.matrix);
        else preyMesh.setMatrixAt(p++, dummy.matrix);
      }
      if (follow && (followIndex < 0 || follow.advance)) {
        follow.id = ids[(followIndex + 1) % count];
        follow.advance = false;
      }
      preyMesh.count = p;
      predatorMesh.count = q;
      preyMesh.instanceMatrix.needsUpdate = true;
      predatorMesh.instanceMatrix.needsUpdate = true;
      // Dim pulse by default; KeyG switches on the bright debug glow.
      predatorMaterial.emissiveIntensity = glowing
        ? 12 + 4 * Math.sin(time * 3)
        : 1.2 + 0.4 * Math.sin(time * 3);
      time += dt;
      fishUniforms.fishTime.value = time;
    },
  });

  return {
    restart: () => sim.reset({ seed: SEED }),
  };
}
