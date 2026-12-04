import * as THREE from 'three';
import { ZigSimulation, RENDER_STRIDE } from './wasm.js';
import { addCaustics } from './caustics.js';
import { addAbsorption } from './water.js';
import { FISH_LENGTH, createFishGeometry, createFishTexture, addSwimWag, fishUniforms } from './fish.js';

const SEED = 1234;
const FORWARD = new THREE.Vector3(0, 0, 1);
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const MAX_VERTICAL_HEADING = 0.99; // avoids a degenerate up basis when heading straight up/down
const PREY_COLOR = new THREE.Color(0xffd166);
const PREDATOR_COLOR = new THREE.Color(0xff4422);
const RIM_COLOR = new THREE.Color(0x5fd8ff);
const RIM_POWER = 3.0;
const RIM_STRENGTH = 0.6;
const PREDATOR_SCALE = 5.4; // 3× the old 1.8; keep in sync with sim's eat radius
const PREDATOR_GLOW = 0.2; // dimmed emissive colour, no more 12–16 pulse
const FISH_CAUSTIC_SCALE = 4.5; // Bodenzellen 3–4.5 Einheiten -> ca. 0.7–1.0 auf dem Fisch (T13)
const BANK_GAIN = 0.25;
const BANK_ROLL_MAX = 0.5;
const BANK_PREDATOR_ROLL_MAX = 0.15; // Räuber kaum geneigt: träge, nicht flatterhaft wie Beute
const BANK_RESPONSE = 6;
const KEY_BANKING = 'Digit3';
const KEY_FISH_CAUSTICS = 'Digit4';
const KEY_FISH_CAUSTICS_OFF = 'Digit7';
const KEY_FISH_FRESNEL = 'Digit8';
const FISH_CAUSTIC_STRENGTH = 0.4;
const FISH_SPEED_STEPS = [1, 0.2, 0];

export const fishCausticScale = { value: FISH_CAUSTIC_SCALE };
const fishCausticStrength = { value: FISH_CAUSTIC_STRENGTH };
const fishRimStrength = { value: RIM_STRENGTH };
export const fishSpeed = { value: 1 };
export const banking = {
  enabled: true,
  gain: BANK_GAIN,
  rollMax: BANK_ROLL_MAX,
  predatorRollMax: BANK_PREDATOR_ROLL_MAX,
};

// Quelle: Fresnel-Term nach Schlick-Approximation, C. Schlick (1994), An Inexpensive BRDF Model for Physically-based Rendering
// Setzt addAbsorption voraus: der Rand wird mit derselben Transmission gedaempft, ferne Fische leuchten nicht mehr cyan.
function addRimLight(material, color, power, strength) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.rimColor = { value: color };
    shader.uniforms.rimPower = { value: power };
    shader.uniforms.rimStrength = strength;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimPower;\nuniform float rimStrength;')
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight += rimColor * rimStrength * waterTransmission(vWaterWorld) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), rimPower);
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
  addCaustics(material, fishCausticStrength, fishCausticScale);
  addCaustics(predatorMaterial, fishCausticStrength, fishCausticScale);
  addSwimWag(material);
  addSwimWag(predatorMaterial);
  addAbsorption(material);
  addAbsorption(predatorMaterial);
  addRimLight(material, RIM_COLOR, RIM_POWER, fishRimStrength);
  addRimLight(predatorMaterial, RIM_COLOR, RIM_POWER, fishRimStrength);

  const matcap = new THREE.MeshMatcapMaterial({ matcap: createMatcapTexture(), map: fishMap, side: THREE.DoubleSide });
  const predatorMatcap = matcap.clone();
  predatorMatcap.color.copy(PREDATOR_COLOR).multiplyScalar(1.5);
  addCaustics(matcap, fishCausticStrength, fishCausticScale);
  addCaustics(predatorMatcap, fishCausticStrength, fishCausticScale);
  addSwimWag(matcap);
  addSwimWag(predatorMatcap);
  addAbsorption(matcap);
  addAbsorption(predatorMatcap);
  addRimLight(matcap, RIM_COLOR, RIM_POWER, fishRimStrength);
  addRimLight(predatorMatcap, RIM_COLOR, RIM_POWER, fishRimStrength);

  const occluder = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  addSwimWag(occluder);

  const instanced = (mat, n) => {
    const mesh = new THREE.InstancedMesh(geometry, mat, n);
    mesh.userData.occluder = occluder;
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
    if (e.code === 'KeyT') fishSpeed.value = FISH_SPEED_STEPS[(FISH_SPEED_STEPS.indexOf(fishSpeed.value) + 1) % FISH_SPEED_STEPS.length];
    if (e.code === KEY_BANKING) banking.enabled = !banking.enabled;
    if (e.code === KEY_FISH_CAUSTICS_OFF) fishCausticStrength.value = FISH_CAUSTIC_STRENGTH - fishCausticStrength.value;
    if (e.code === KEY_FISH_FRESNEL) fishRimStrength.value = RIM_STRENGTH - fishRimStrength.value;
    if (e.code === KEY_FISH_CAUSTICS) fishCausticScale.value = fishCausticScale.value === 1 ? FISH_CAUSTIC_SCALE : 1;
  });

  // T14 – Quelle: Tu & Terzopoulos (1994), Artificial Fishes: Physics, Locomotion, Perception, Behavior, SIGGRAPH.
  // Zustand pro Slot: Slots sind in sim.zig fest, ids wachsen bei jedem Respawn. Neue id -> Zustand zurücksetzen.
  const slotIds = new Uint32Array(sim.count);
  const previousDirections = new Float32Array(sim.count * 3);
  const rolls = new Float32Array(sim.count);
  const rollQuaternion = new THREE.Quaternion();

  const dummy = new THREE.Object3D();
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const orientation = new THREE.Matrix4();
  let time = 0;
  const scaleSetting = settings.scale ?? 1;

  // omega = Winkel(dPrev, dNow) / dt, Vorzeichen aus cross(dPrev, dNow).y; Neigung folgt geglättet.
  function bank(i, id, isPredator, dt) {
    const b = i * 3;
    if (slotIds[i] !== id) {
      slotIds[i] = id;
      rolls[i] = 0;
      previousDirections[b] = direction.x;
      previousDirections[b + 1] = direction.y;
      previousDirections[b + 2] = direction.z;
    }
    const px = previousDirections[b];
    const py = previousDirections[b + 1];
    const pz = previousDirections[b + 2];
    const angle = Math.acos(THREE.MathUtils.clamp(px * direction.x + py * direction.y + pz * direction.z, -1, 1));
    const turn = Math.sign(pz * direction.x - px * direction.z);
    const omega = dt > 0 ? (angle / dt) * turn : 0;
    const rollMax = isPredator ? banking.predatorRollMax : banking.rollMax;
    const target = banking.enabled ? THREE.MathUtils.clamp(-omega * banking.gain, -rollMax, rollMax) : 0;
    rolls[i] += (target - rolls[i]) * (1 - Math.exp(-dt * BANK_RESPONSE));
    previousDirections[b] = direction.x;
    previousDirections[b + 1] = direction.y;
    previousDirections[b + 2] = direction.z;
    return rolls[i];
  }

  agents.push({
    update(dt) {
      dt *= fishSpeed.value;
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
          direction.normalize();
          // Keep the dorsal fin up: derive the basis from world up instead of the shortest rotation.
          forward.copy(direction);
          forward.y = THREE.MathUtils.clamp(forward.y, -MAX_VERTICAL_HEADING, MAX_VERTICAL_HEADING);
          forward.normalize();
          right.crossVectors(WORLD_UP, forward).normalize();
          up.crossVectors(forward, right);
          orientation.makeBasis(right, up, forward);
          dummy.quaternion.setFromRotationMatrix(orientation);
          dummy.quaternion.multiply(rollQuaternion.setFromAxisAngle(FORWARD, bank(i, ids[i], isPredator, dt)));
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
