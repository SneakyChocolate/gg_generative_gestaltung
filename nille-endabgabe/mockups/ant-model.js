import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { tube } from './shared.js';

export const CASTES = {
  sammlerin: { head: 1, gaster: 1, legs: 1 },
  spaeherin: { head: 0.9, gaster: 0.85, legs: 1.2 },
  wassertraegerin: { head: 0.95, gaster: 1.35, legs: 1 },
  waechterin: { head: 1.5, gaster: 1, legs: 1.05 },
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function segmentedLathe(length, radius, rings, ringDepth) {
  const pts = [];
  for (let k = 0; k <= 32; k++) {
    const t = k / 32;
    const r = Math.sin(Math.PI * t) ** 0.8 * radius * (1 - ringDepth * Math.max(0, Math.sin(t * Math.PI * rings)) ** 8);
    pts.push(new THREE.Vector2(Math.max(r, 0.001), t * length));
  }
  return new THREE.LatheGeometry(pts, 32).rotateX(Math.PI / 2);
}

function cuticleNormalMap() {
  const n = 256, h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.sin(x * 0.45 + Math.sin(y * 0.05) * 3) * 0.25;
  for (let k = 0; k < 900; k++) {
    const cx = Math.random() * n, cy = Math.random() * n, r = 1.5 + Math.random() * 2.5;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1) h[((y + n) % n) * n + ((x + n) % n)] -= (1 - d * d);
    }
  }
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x - 1 + n) % n)];
    const dy = h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x];
    const v = new THREE.Vector3(-dx, -dy, 1).normalize();
    data.set([(v.x * 0.5 + 0.5) * 255, (v.y * 0.5 + 0.5) * 255, (v.z * 0.5 + 0.5) * 255, 255], (y * n + x) * 4);
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function buildAntModel(caste = 'sammlerin') {
  const p = CASTES[caste];
  const group = new THREE.Group();
  const normalMap = cuticleNormalMap();

  const clay = new THREE.MeshStandardMaterial({ color: '#9a958c', roughness: 0.85 });
  const body = {
    head: new THREE.MeshPhysicalMaterial({ color: '#1c0f0b' }),
    thorax: new THREE.MeshPhysicalMaterial({ color: '#5a2414' }),
    gaster: new THREE.MeshPhysicalMaterial({ color: '#2a140d' }),
    limb: new THREE.MeshPhysicalMaterial({ color: '#3b1c12' }),
    tarsus: new THREE.MeshPhysicalMaterial({ color: '#3b1c12' }),
    eye: new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.1, clearcoat: 1 }),
  };

  const gasterGeo = segmentedLathe(1.3 * p.gaster, 0.5 * p.gaster, 5, 0.12).translate(0, 0.55, -1.75 * p.gaster - 0.05);
  const thoraxGeo = segmentedLathe(1.1, 0.24, 2, 0.25).translate(0, 0.62, -0.35);
  thoraxGeo.scale(1, 1.15, 1);
  const petiole = new THREE.SphereGeometry(0.13, 16, 12).scale(1, 1.4, 1).translate(0, 0.62, -0.48);
  const headGeo = new THREE.SphereGeometry(0.33 * p.head, 32, 24).scale(1.05, 0.85, 1).translate(0, 0.72, 0.95 + 0.1 * p.head);

  const parts = {
    gaster: new THREE.Mesh(gasterGeo, clay),
    thorax: new THREE.Mesh(mergeGeometries([thoraxGeo, petiole]), clay),
    head: new THREE.Mesh(headGeo, clay),
  };

  const limbGeos = [], tarsusGeos = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const hip = v3(s * 0.12, 0.5, 0.35 - i * 0.32);
      const knee = v3(s * 0.5 * p.legs, 0.78, hip.z + (1 - i) * 0.5);
      const ankle = v3(s * 0.82 * p.legs, 0.14, hip.z + (1 - i) * 1.05);
      limbGeos.push(tube(hip, knee, 0.045), tube(knee, ankle, 0.03), new THREE.SphereGeometry(0.045, 10, 8).translate(knee.x, knee.y, knee.z));
      let a = ankle;
      for (let t = 0; t < 5; t++) {
        const b = v3(a.x + s * 0.07 * p.legs, Math.max(0, a.y - 0.03), a.z + (1 - i) * 0.05);
        tarsusGeos.push(tube(a, b, 0.022 - t * 0.002));
        a = b;
      }
    }
    const headZ = 0.95 + 0.1 * p.head;
    const base = v3(s * 0.15, 0.85, headZ + 0.22), elbow = v3(s * 0.45, 1.35, headZ + 0.45);
    limbGeos.push(tube(base, elbow, 0.035));
    let a = elbow;
    for (let t = 0; t < 10; t++) {
      const b = v3(a.x + s * 0.03, a.y - 0.02 + t * 0.002, a.z + 0.11);
      limbGeos.push(tube(a, b, 0.032 + t * 0.002));
      a = b;
    }
    const mandible = new THREE.TorusGeometry(0.16 * p.head, 0.035, 8, 16, Math.PI * 0.7)
      .rotateX(Math.PI / 2).rotateY(s > 0 ? Math.PI * 0.15 : Math.PI * 0.15 + Math.PI * 0.3)
      .translate(s * 0.08, 0.58, headZ + 0.3 * p.head);
    limbGeos.push(mandible);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09 * p.head, 16, 12).scale(0.7, 1, 1), body.eye);
    eye.position.set(s * 0.3 * p.head, 0.78, headZ + 0.08);
    group.add(eye);
  }
  parts.limb = new THREE.Mesh(mergeGeometries(limbGeos), clay);
  parts.tarsus = new THREE.Mesh(mergeGeometries(tarsusGeos), clay);
  for (const m of Object.values(parts)) { m.castShadow = true; group.add(m); }

  const hairGeo = new THREE.CylinderGeometry(0.003, 0.007, 0.07, 3).translate(0, 0.035, 0);
  const hairs = new THREE.InstancedMesh(hairGeo, new THREE.MeshStandardMaterial({ color: '#e6d6b8', roughness: 0.5 }), 540);
  const dummy = new THREE.Object3D(), pos = new THREE.Vector3(), nrm = new THREE.Vector3();
  let h = 0;
  for (const [mesh, count] of [[parts.gaster, 320], [parts.head, 120], [parts.thorax, 100]]) {
    const sampler = new MeshSurfaceSampler(mesh).build();
    for (let k = 0; k < count; k++, h++) {
      sampler.sample(pos, nrm);
      dummy.position.copy(pos);
      dummy.lookAt(pos.clone().add(nrm).add(v3(0, 0, -0.6)));
      dummy.rotateX(Math.PI / 2);
      dummy.scale.setScalar(0.6 + Math.random() * 0.8);
      dummy.updateMatrix();
      hairs.setMatrixAt(h, dummy.matrix);
    }
  }
  hairs.visible = false;
  group.add(hairs);

  const pigment = new THREE.Color('#b23a48');

  function setPhase(phase) {
    for (const [name, mesh] of Object.entries(parts)) {
      if (phase === 1) { mesh.material = clay; continue; }
      const m = body[name];
      m.normalMap = normalMap;
      m.normalScale = new THREE.Vector2(0.6, 0.6);
      m.roughness = phase >= 3 ? 0.42 : 0.6;
      m.clearcoat = phase >= 3 ? 1 : 0;
      m.clearcoatRoughness = 0.18;
      m.transmission = 0;
      if (name === 'gaster' && phase >= 5) {
        m.transmission = 0.85;
        m.thickness = 1.2;
        m.ior = 1.4;
        m.attenuationColor = pigment;
        m.attenuationDistance = 0.2;
        m.color.set('#f3e2d6');
      } else if (name === 'gaster') m.color.set('#2a140d');
      if (name === 'tarsus') m.color.copy(phase >= 6 ? pigment : new THREE.Color('#3b1c12'));
      m.needsUpdate = true;
      mesh.material = m;
    }
    hairs.visible = phase >= 4;
  }

  function setPigment(hex) {
    pigment.set(hex);
  }

  setPhase(6);
  return { group, setPhase, setPigment };
}
