import * as THREE from 'three';
import { ZigSimulation } from './wasm.js';

const FORWARD = new THREE.Vector3(0, 0, 1);
const PREY_COLOR = new THREE.Color(0xffd166);
const PREDATOR_COLOR = new THREE.Color(0xff4422);

/**
 * Demo renderer for the Zig simulation: instanced cones driven by the
 * exported render buffer. Your teammates can replace this file with the real
 * fish models without changing the Zig/wasm API.
 */
export async function addZigSchool(scene, agents, prey = 500, predators = 3) {
  const sim = await ZigSimulation.create({ seed: 1234, prey, predators });
  const count = sim.count;

  const geometry = new THREE.ConeGeometry(0.35, 1.8, 6);
  geometry.rotateX(Math.PI / 2); // cone points along +Z, like the velocity
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;

  for (let i = 0; i < count; i++) {
    mesh.setColorAt(i, i < prey ? PREY_COLOR : PREDATOR_COLOR);
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const direction = new THREE.Vector3();

  agents.push({
    update(dt) {
      sim.step(dt);

      const data = sim.render; // refreshed view, safe after wasm growth
      const ids = sim.ids;
      for (let i = 0; i < count; i++) {
        const b = i * 8;
        const isPredator = data[b + 7] > 0.5;

        dummy.position.set(data[b], data[b + 1], data[b + 2]);

        direction.set(data[b + 3], data[b + 4], data[b + 5]);
        if (direction.lengthSq() > 1e-6) {
          dummy.quaternion.setFromUnitVectors(FORWARD, direction.normalize());
        }

        const scale = isPredator ? 1.8 : 0.9 + (ids[i] % 5) * 0.04;
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  });

  return sim;
}
