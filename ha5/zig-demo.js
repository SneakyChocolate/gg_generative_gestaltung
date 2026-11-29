import * as THREE from 'three';
import { ZigSimulation } from './wasm.js';

const FORWARD = new THREE.Vector3(0, 0, 1);

/**
 * Small demonstration: a school of cones whose positions and velocities are
 * updated by Zig. Replace this module later with your real fish rendering.
 */
export async function addZigSchool(scene, agents, count = 64, tank = { x: 60, y: 30, z: 40 }) {
  const sim = await ZigSimulation.create(count);
  const s = sim.stride;
  const data = sim.agents;

  for (let i = 0; i < count; i++) {
    const b = i * s;
    data[b] = (Math.random() - 0.5) * tank.x;
    data[b + 1] = (Math.random() - 0.5) * tank.y;
    data[b + 2] = (Math.random() - 0.5) * tank.z;
    data[b + 3] = (Math.random() - 0.5) * 4;
    data[b + 4] = (Math.random() - 0.5) * 4;
    data[b + 5] = (Math.random() - 0.5) * 4;
  }

  const geometry = new THREE.ConeGeometry(0.35, 1.8, 6);
  geometry.rotateX(Math.PI / 2); // cone points along +Z, like the velocity
  const mesh = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.5 }),
    count,
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const velocity = new THREE.Vector3();
  const target = new Float32Array([0, 0, 0]);

  agents.push({
    update(dt) {
      sim.step(dt, target);
      const a = sim.agents; // re-read in case wasm memory grew
      for (let i = 0; i < count; i++) {
        const b = i * s;
        dummy.position.set(a[b], a[b + 1], a[b + 2]);
        velocity.set(a[b + 3], a[b + 4], a[b + 5]);
        if (velocity.lengthSq() > 1e-6) {
          dummy.quaternion.setFromUnitVectors(FORWARD, velocity.normalize());
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  });
}
