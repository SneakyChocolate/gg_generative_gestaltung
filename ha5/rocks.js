// Quellen: Inigo Quilez, Smooth Minimum, https://iquilezles.org/articles/smin/ (gerundete Kanten zwischen den Schnittebenen)
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { addCaustics } from './caustics.js';
import { addAbsorption } from './water.js';
import { fbm3, poissonDisk, smoothMin } from './noise.js';

const VARIANTS = 4;

function createRockGeometry(random, seed) {
  const planes = Array.from({ length: 8 }, () => ({
    normal: new THREE.Vector3(random() * 2 - 1, random() * 1.4 - 0.5, random() * 2 - 1).normalize(),
    distance: 0.62 + random() * 0.3,
  }));
  const sphere = new THREE.IcosahedronGeometry(1, 8);
  sphere.deleteAttribute('normal');
  sphere.deleteAttribute('uv');
  const geometry = mergeVertices(sphere);

  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const direction = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize();
    let radius = 1;
    planes.forEach(({ normal, distance }) => {
      const facing = direction.dot(normal);
      if (facing > 0.001) radius = smoothMin(radius, distance / facing, 0.12);
    });
    const detail = fbm3(direction.x * 2.2 + seed, direction.y * 2.2, direction.z * 2.2, 4);
    radius *= 1 + 0.24 * (detail - 0.5);
    direction.multiplyScalar(radius).multiply({ x: 1, y: 0.75, z: 0.9 });
    position.setXYZ(i, direction.x, direction.y, direction.z);

    const strata = 0.5 + 0.5 * Math.sin(direction.y * 9 + detail * 6);
    const shade = 0.035 + 0.06 * strata + 0.03 * fbm3(direction.x * 6, direction.y * 6, direction.z * 6 + seed, 2);
    color.setRGB(shade * 1.1, shade, shade * 0.9);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createRocks(heightAt, vent, random) {
  const geometries = Array.from({ length: VARIANTS }, (_, i) => createRockGeometry(random, i * 13.7));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  addCaustics(material, 0.3);
  addAbsorption(material);

  const footprints = [];
  const placements = Array.from({ length: VARIANTS }, () => []);
  const place = (x, z, size) => {
    placements[Math.floor(random() * VARIANTS)].push({ x, z, size, y: heightAt(x, z) - 0.25 * size });
    footprints.push({ x, z, radius: size * 1.2 });
  };

  poissonDisk(140, 140, 18, random)
    .map(([px, pz]) => [px - 70, pz - 70])
    .filter(([x, z]) => Math.hypot(x - vent.x, z - vent.z) > 8)
    .forEach(([x, z]) => {
      place(x, z, 1.5 + random() * 3.5);
      const companions = 3 + Math.floor(random() * 7);
      for (let i = 0; i < companions; i++) {
        const angle = random() * Math.PI * 2;
        const distance = 2 + random() * 4;
        place(x + Math.cos(angle) * distance, z + Math.sin(angle) * distance, 0.25 + random() * 0.95);
      }
    });

  for (let i = 0; i < 16; i++) {
    const angle = random() * Math.PI * 2;
    const distance = 2.4 + random() * 2.1;
    place(vent.x + Math.cos(angle) * distance, vent.z + Math.sin(angle) * distance, 0.4 + random() * 0.7);
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const meshes = geometries.map((geometry, variant) => {
    const mesh = new THREE.InstancedMesh(geometry, material, placements[variant].length);
    placements[variant].forEach(({ x, y, z, size }, i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set((random() - 0.5) * 0.5, random() * Math.PI * 2, (random() - 0.5) * 0.5);
      dummy.scale.set(size, size * (0.7 + random() * 0.4), size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.setScalar(0.8 + random() * 0.5));
    });
    return mesh;
  });
  meshes.footprints = footprints;
  return meshes;
}
