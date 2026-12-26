// Copy of ant-studio/ant-v2.js with the preset from ant-studio/ant.js, without the studio panel functions (layers, preset switch, exploded view)
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cuticleMaterial, shellMaterial, PART } from './ant-material-v2.js';

export const PRESETS = {
  'Rote Waldameise': { head: '#2a0f09', meso: '#6e2512', gaster: '#0f0a08', leg: '#4a1d10', margin: '#7a4426', trans: '#ff5a2a', rough: 0.45, coat: 0.8, irid: 0, sheen: 0.3, hair: '#d8c49a' },
};

const V3 = THREE.Vector3;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

function sdEllipsoid(x, y, z, rx, ry, rz) {
  const k0 = len3(x / rx, y / ry, z / rz), k1 = len3(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}

function sdCapsuleZ(x, y, z, z0, z1, r) {
  const t = Math.min(z1, Math.max(z0, z));
  return len3(x, y, z - t) - r;
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

export const TERGITE_FRONT = 0.32, TERGITE_LEN = 0.27;
export const TROCHANTER_HEIGHT = 0.375;
export const GASTER_LIFT = 0.45;

export const sphereRays = (widthSegments, heightSegments) => () => new THREE.SphereGeometry(1, widthSegments, heightSegments);

const VERTICES_PER_STEP = 256;
const DEATH_HEIGHT = 0.44;
const DEATH_PULL = 0.4;
const MAX_FOOT_DRIFT = 0.45;

export const STUDIO_DETAIL = {
  gaster: sphereRays(128, 96), petiole: sphereRays(128, 96), meso: sphereRays(128, 96), head: sphereRays(128, 96),
  normalStep: 0.002, limb: [16, 16], joint: [16, 16], eye: [64, 48], ocellus: [16, 12], mandible: [28, 12], teeth: 6, claw: [6, 10], hairs: true,
};

function partSDFs(f) {
  const hs = f.head, gs = f.gaster;
  return {
    gaster(x, y, z) {
      let d = sdEllipsoid(x, y, z, 0.46 * gs, 0.4 * gs, 0.6 * gs);
      const z0 = TERGITE_FRONT * gs, L = TERGITE_LEN * gs;
      if (z < z0 && z > -0.62 * gs) {
        const s = ((z0 - z) / L) % 1;
        d += 0.026 * gs * smoothstep(0, 0.09, s) * (1 - s) ** 2 * smoothstep(-0.32 * gs, 0.02 * gs, y);
      }
      return smin(d, sdEllipsoid(x, y + 0.04, z - 0.55 * gs, 0.11, 0.11, 0.12), 0.1);
    },
    petiole(x, y, z) {
      let d = sdEllipsoid(x, y - 0.06, z, 0.09, 0.17, 0.05);
      d = smax(d, -sdEllipsoid(x, y - 0.24, z, 0.035, 0.05, 0.2), 0.02);
      return smin(d, sdCapsuleZ(x, y + 0.02, z, -0.12, 0.12, 0.042), 0.05);
    },
    meso(x, y, z) {
      let d = sdEllipsoid(x, y - 0.04, z - 0.28, 0.17, 0.16, 0.22);
      d = smin(d, sdEllipsoid(x, y - 0.02, z, 0.13, 0.14, 0.22), 0.16);
      d = smin(d, sdEllipsoid(x, y, z + 0.27, 0.13, 0.145, 0.17), 0.14);
      d = smin(d, sdEllipsoid(x, y + 0.06, z - 0.5, 0.08, 0.08, 0.12), 0.08);
      d = smin(d, sdEllipsoid(x, y, z - 0.58, 0.05, 0.05, 0.12), 0.05);
      return d + 0.018 * Math.exp(-(((z + 0.15) / 0.045) ** 2)) * (y > 0 ? 1 : 0.3);
    },
    head(x, y, z) {
      const ax = Math.abs(x);
      let d = sdEllipsoid(x, y, z, 0.3 * hs, 0.165 * hs, 0.26 * hs);
      d = smin(d, sdEllipsoid(ax - 0.12 * hs, y - 0.005 * hs, z + 0.08 * hs, 0.18 * hs, 0.155 * hs, 0.19 * hs), 0.07 * hs);
      d = smax(d, -sdEllipsoid(x, y, z + 0.33 * hs, 0.065 * hs, 0.25 * hs, 0.085 * hs), 0.05 * hs);
      d = smin(d, sdEllipsoid(x, y + 0.05 * hs, z - 0.2 * hs, 0.15 * hs, 0.07 * hs, 0.11 * hs), 0.05 * hs);
      const carina = Math.exp(-(((ax - 0.06 * hs) / (0.014 * hs)) ** 2)) * smoothstep(0, 0.1 * hs, y) * smoothstep(-0.05 * hs, 0.15 * hs, z);
      return d - 0.008 * hs * carina;
    },
  };
}

function layout(f) {
  return {
    meso: new V3(0, 0, 0),
    petiole: new V3(0, -0.04, -0.52),
    gasterPivot: new V3(0, -0.02, -0.64),
    gaster: new V3(0, 0.02, -0.62 * f.gaster),
    neck: new V3(0, 0.04, 0.56),
    head: new V3(0, 0.03, 0.26 * f.head + 0.06),
  };
}

function* sdfMesh(sdf, maxR, bodyOffset, bodySDF, rays, e) {
  const geo = rays(sdf);
  const pos = geo.attributes.position, nrm = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const origin = geo.attributes.aOrigin ?? new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const ao = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    if (i % VERTICES_PER_STEP === 0) yield;
    const dx = pos.getX(i), dy = pos.getY(i), dz = pos.getZ(i);
    const ox = origin.getX(i), oy = origin.getY(i), oz = origin.getZ(i);
    let lo = 0, hi = maxR;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (sdf(ox + dx * mid, oy + dy * mid, oz + dz * mid) < 0) lo = mid; else hi = mid;
    }
    const x = ox + dx * lo, y = oy + dy * lo, z = oz + dz * lo;
    pos.setXYZ(i, x, y, z);
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const gl = len3(gx, gy, gz) || 1;
    const nx = gx / gl, ny = gy / gl, nz = gz / gl;
    nrm.setXYZ(i, nx, ny, nz);
    let occ = 0, sca = 1;
    for (let k = 0; k < 5; k++) {
      const h = 0.01 + 0.09 * (k / 4);
      occ += (h - bodySDF(x + bodyOffset.x + nx * h, y + bodyOffset.y + ny * h, z + bodyOffset.z + nz * h)) * sca;
      sca *= 0.85;
    }
    ao[i] = Math.min(1, Math.max(0.15, 1 - 2.2 * occ));
  }
  geo.deleteAttribute('aOrigin');
  geo.setAttribute('normal', nrm);
  geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
  return geo;
}

const withAO = (geo, v = 1) => {
  geo.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(v), 1));
  return geo;
};

function roundSeg([steps, radial], len, r0, r1, bulge = 0, flatten = 1) {
  const pts = [new THREE.Vector2(0.0001, -r0 * 0.6)];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const r = (r0 + (r1 - r0) * t) * (1 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.4)));
    pts.push(new THREE.Vector2(r, t * len));
  }
  pts.push(new THREE.Vector2(0.0001, len + r1 * 0.6));
  const g = new THREE.LatheGeometry(pts, radial);
  if (flatten !== 1) g.scale(1, 1, flatten);
  g.computeVertexNormals();
  return withAO(g);
}

function sweep(curve, steps, ring, widthAt, heightAt) {
  const pos = [], uv = [], idx = [];
  const up = new V3(0, 1, 0), side = new V3(), nUp = new V3();
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const p = curve.getPoint(t), tan = curve.getTangent(t);
    side.crossVectors(tan, up).normalize();
    nUp.crossVectors(side, tan).normalize();
    const w = widthAt(t), h = heightAt(t);
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      pos.push(p.x + side.x * Math.cos(a) * w + nUp.x * Math.sin(a) * h, p.y + side.y * Math.cos(a) * w + nUp.y * Math.sin(a) * h, p.z + side.z * Math.cos(a) * w + nUp.z * Math.sin(a) * h);
      uv.push(j / ring, t);
    }
  }
  for (let k = 0; k < steps; k++) {
    for (let j = 0; j < ring; j++) {
      const a = k * ring + j, b = k * ring + ((j + 1) % ring), c = a + ring, d = b + ring;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function mandibleGeo(hs, [steps, ring], teeth) {
  const curve = new THREE.QuadraticBezierCurve3(new V3(0, 0, 0), new V3(0.035 * hs, -0.005 * hs, 0.13 * hs), new V3(-0.085 * hs, -0.015 * hs, 0.235 * hs));
  const blade = sweep(curve, steps, ring, (t) => 0.042 * hs * (1 - t * 0.75) + 0.002, (t) => 0.026 * hs * (1 - t * 0.6) + 0.002);
  const parts = [blade];
  const tan = new V3(), side = new V3();
  for (let k = 0; k < teeth; k++) {
    const t = 0.42 + k * 0.095;
    const p = curve.getPoint(t);
    curve.getTangent(t, tan);
    side.crossVectors(tan, new V3(0, 1, 0)).normalize().negate();
    const w = 0.042 * hs * (1 - t * 0.75);
    const tooth = new THREE.ConeGeometry(0.011 * hs * (1 - k * 0.08), 0.03 * hs, 6);
    tooth.translate(0, 0.015 * hs, 0);
    tooth.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), side.clone().addScaledVector(tan, 0.4).normalize()));
    tooth.translate(p.x + side.x * w * 0.8, p.y, p.z + side.z * w * 0.8);
    parts.push(tooth.toNonIndexed());
  }
  parts[0] = parts[0].toNonIndexed();
  const g = mergeGeometries(parts.map((p) => { p.deleteAttribute('normal'); return p; }));
  g.computeVertexNormals();
  return withAO(g);
}

function hairGeo(len) {
  const g = new THREE.CylinderGeometry(0.001, 0.003, len, 3, 4).translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getY(i) / len) ** 2 * len * 0.35);
  g.computeVertexNormals();
  return g;
}

function clawGeo([radial, tubular], size) {
  const curve = new THREE.QuadraticBezierCurve3(new V3(), new V3(0.022, 0.018, 0).multiplyScalar(size), new V3(0.042, -0.004, 0).multiplyScalar(size));
  const thickness = (t) => 0.006 * size * (1 - 0.8 * t);
  return withAO(sweep(curve, tubular, radial, thickness, thickness));
}

const n1 = (x) => (Math.sin(x) + 0.5 * Math.sin(2.3 * x + 1.7) + 0.25 * Math.sin(4.7 * x + 0.3)) / 1.75;
const _up = new V3(0, 1, 0), _right = new V3(1, 0, 0), _d = new V3();
function place(mesh, a, b, len) {
  _d.subVectors(b, a);
  const dist = _d.length();
  mesh.position.copy(a);
  mesh.quaternion.setFromUnitVectors(_up, _d.divideScalar(dist || 1));
  if (len) mesh.scale.y = dist / len;
}

function ik(a, c, la, lb, pole, out) {
  const dir = new V3().subVectors(c, a);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3);
  dir.normalize();
  const cosA = THREE.MathUtils.clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1);
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return out.copy(a).addScaledVector(dir, la * cosA).addScaledVector(perp, la * Math.sqrt(1 - cosA * cosA));
}

export function createAnt(form, presetName, detail = STUDIO_DETAIL) {
  const steps = buildAnt(form, presetName, detail);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

export function* buildAnt(form, presetName, detail = STUDIO_DETAIL) {
  const f = { head: 1, eyes: 1, antennae: 1, gaster: 1, legs: 1, ...form };
  const P = PRESETS[presetName];
  const L = layout(f);
  const sdf = partSDFs(f);
  const bodySDF = (x, y, z) => Math.min(
    sdf.meso(x - L.meso.x, y - L.meso.y, z - L.meso.z),
    sdf.petiole(x - L.petiole.x, y - L.petiole.y, z - L.petiole.z),
    sdf.gaster(x - L.gasterPivot.x - L.gaster.x, y - L.gasterPivot.y - L.gaster.y, z - L.gasterPivot.z - L.gaster.z),
    sdf.head(x - L.neck.x - L.head.x, y - L.neck.y - L.head.y, z - L.neck.z - L.head.z),
    y + 0.62,
  );

  const gs = f.gaster;
  const bands = new THREE.Vector4(0, 1, 2, 3).multiplyScalar(-TERGITE_LEN).addScalar(TERGITE_FRONT + 0.02).multiplyScalar(gs);
  const mats = {
    gaster: cuticleMaterial(PART.gaster, { color: P.gaster, cellScale: 55, thin: 0.25, bandZ: bands, margin: P.margin, trans: P.trans, sheen: P.sheen }),
    meso: cuticleMaterial(PART.meso, { color: P.meso, cellScale: 62, thin: 0.35, stria: 1, trans: P.trans }),
    petiole: cuticleMaterial(PART.meso, { color: P.meso, cellScale: 70, thin: 0.6, trans: P.trans }),
    head: cuticleMaterial(PART.head, { color: P.head, cellScale: 70, thin: 0.3, stria: 0.8, trans: P.trans }),
    leg: cuticleMaterial(PART.leg, { color: P.leg, cellScale: 95, thin: 0.6, trans: P.trans }),
    mandible: cuticleMaterial(PART.leg, { color: P.leg, cellScale: 120, thin: 0.5, trans: P.trans, clearcoat: 0.5 }),
    eye: cuticleMaterial(PART.eye, { color: '#1a120c', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, thin: 0, facet: 16 }),
    ocellus: cuticleMaterial(PART.leg, { color: '#2a1a10', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, thin: 0.2, cellScale: 400 }),
  };
  const cuticles = Object.values(mats);
  const special = new Set([mats.eye, mats.ocellus]);
  for (const m of cuticles) {
    if (special.has(m)) continue;
    m.roughness = P.rough;
    m.clearcoat = P.coat;
    m.iridescence = P.irid;
  }
  mats.mandible.roughness = Math.min(1, P.rough + 0.12);

  const root = new THREE.Group();
  const body = new THREE.Group();
  const bodyHeight = 0.62 + TROCHANTER_HEIGHT * (f.legs - 1);
  body.position.y = bodyHeight;
  root.add(body);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };

  const meso = mesh(yield* sdfMesh(sdf.meso, 0.8, L.meso, bodySDF, detail.meso, detail.normalStep), mats.meso);
  const petiole = mesh(yield* sdfMesh(sdf.petiole, 0.4, L.petiole, bodySDF, detail.petiole, detail.normalStep), mats.petiole);
  petiole.position.copy(L.petiole);
  const gasterPivot = new THREE.Group();
  gasterPivot.position.copy(L.gasterPivot);
  const gaster = mesh(yield* sdfMesh(sdf.gaster, 1.2 * gs, L.gasterPivot.clone().add(L.gaster), bodySDF, detail.gaster, detail.normalStep), mats.gaster);
  gaster.position.copy(L.gaster);
  gasterPivot.add(gaster);
  const neck = new THREE.Group();
  neck.position.copy(L.neck);
  const head = mesh(yield* sdfMesh(sdf.head, 0.7 * f.head, L.neck.clone().add(L.head), bodySDF, detail.head, detail.normalStep), mats.head);
  head.position.copy(L.head);
  neck.add(head);
  body.add(meso, petiole, gasterPivot, neck);

  const hs = f.head;
  const mandibles = [], eyes = [], ocelli = [];
  for (const s of [-1, 1]) {
    const eye = mesh(withAO(new THREE.SphereGeometry(1, ...detail.eye)), mats.eye);
    eye.scale.set(0.038, 0.058, 0.078).multiplyScalar(hs * f.eyes);
    eye.position.set(s * 0.272 * hs, 0.035 * hs, 0.05 * hs);
    eye.rotation.y = s * 0.3;
    head.add(eye);
    eyes.push(eye);
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.08 * hs, -0.07 * hs, 0.25 * hs);
    const mand = mesh(mandibleGeo(hs, detail.mandible, detail.teeth), mats.mandible);
    mand.scale.x = -s;
    pivot.add(mand);
    head.add(pivot);
    mandibles.push({ s, pivot, blade: mand });
  }
  for (const [x, z] of [[0, 0.0], [-0.035, -0.055], [0.035, -0.055]]) {
    const oc = mesh(withAO(new THREE.SphereGeometry(0.013 * hs, ...detail.ocellus)), mats.ocellus);
    oc.position.set(x * hs, 0.158 * hs, z * hs);
    head.add(oc);
    ocelli.push(oc);
  }

  const hairMat = new THREE.MeshStandardMaterial({ color: P.hair, roughness: 0.4 });
  const addHairs = (target, count, len, comb) => {
    const s2 = new MeshSurfaceSampler(target).build();
    const im = new THREE.InstancedMesh(hairGeo(len), hairMat, count);
    const o = new THREE.Object3D(), p = new V3(), n = new V3();
    for (let k = 0; k < count; k++) {
      s2.sample(p, n);
      o.position.copy(p);
      o.quaternion.setFromUnitVectors(_up, n.clone().add(new V3(0, 0, -comb)).normalize());
      o.rotateY(Math.random() * 0.6 - 0.3);
      o.scale.setScalar(0.6 + Math.random() * 0.8);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    }
    im.castShadow = true;
    target.add(im);
  };
  if (detail.hairs) {
    yield;
    addHairs(gaster, 110, 0.075, 1.2);
    yield;
    addHairs(meso, 24, 0.06, 0.8);
    yield;
    addHairs(head, 26, 0.05, 0.8);
    yield;
    const SHELLS = 12;
    const shellMat = shellMaterial(P.hair, SHELLS);
    const shells = new THREE.InstancedMesh(gaster.geometry.clone(), shellMat, SHELLS);
    shells.geometry.setAttribute('aShell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, k) => k + 1), 1));
    gaster.add(shells);
  }

  const legs = [];
  const legGroup = new THREE.Group();
  root.add(legGroup);
  const lf = f.legs;
  const coxaLen = 0.14, femurLen = 0.55 * lf, tibiaLen = 0.52 * lf, tarsLens = [0.12, 0.07, 0.06, 0.05, 0.06].map((v) => v * lf);
  const tarsTotal = tarsLens.reduce((a, b) => a + b, 0);
  const restFeet = [[0.72, 0.98], [0.92, 0.12], [0.86, -0.9]];
  const coxaDirs = [[0.35, -0.9, 0.35], [0.45, -0.9, 0], [0.4, -0.9, -0.35]];
  const ankleOffsets = [[-0.16, 0.13, -0.14], [-0.2, 0.13, 0], [-0.16, 0.13, 0.16]];
  const tarsusPoint = (leg, w, out) => {
    out.copy(leg.ankleOff).multiplyScalar(1 - w);
    out.y += Math.sin(Math.PI * w) * 0.035 * lf;
    return out;
  };
  const legHairGeo = hairGeo(0.035);
  const segHairs = (segMesh, len, radius, count) => {
    const im = new THREE.InstancedMesh(legHairGeo, hairMat, count);
    const o = new THREE.Object3D();
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2, y = (0.1 + Math.random() * 0.85) * len;
      o.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
      o.quaternion.setFromUnitVectors(_up, new V3(Math.cos(a), 1.6, Math.sin(a)).normalize());
      o.scale.setScalar(0.6 + Math.random() * 0.6);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    }
    segMesh.add(im);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      yield;
      const hip = new V3(s * 0.08, -0.12, [0.28, 0.02, -0.22][i]);
      const coxaDir = new V3(s * coxaDirs[i][0], coxaDirs[i][1], coxaDirs[i][2]).normalize();
      const troch = hip.clone().addScaledVector(coxaDir, coxaLen);
      const home = new V3(s * restFeet[i][0], 0, restFeet[i][1]).sub(troch).multiplyScalar(lf).add(troch).setY(0);
      const leg = {
        s, i, hip, coxaDir, home,
        rest: home.clone(),
        ankleOff: new V3(s * ankleOffsets[i][0], ankleOffsets[i][1], ankleOffsets[i][2]).multiplyScalar(lf),
        phaseOff: ((i + (s > 0 ? 1 : 0)) % 2) * 0.5,
        foot: new V3(), anchor: new V3(), lift: new V3(), planted: false, lifted: false, fallen: null,
        fidget: null,
        coxa: mesh(roundSeg(detail.limb, coxaLen, 0.06, 0.045, 0.15), mats.leg),
        femur: mesh(roundSeg(detail.limb, femurLen, 0.046, 0.028, 0.35, 0.75), mats.leg),
        tibia: mesh(roundSeg(detail.limb, tibiaLen, 0.024, 0.026, 0.05), mats.leg),
        tarsi: tarsLens.map((l, k) => mesh(roundSeg(detail.joint, l, (0.018 - k * 0.0015) * lf, (0.014 - k * 0.0012) * lf, 0.15), mats.leg)),
      };
      const spur = mesh(withAO(new THREE.ConeGeometry(0.007, 0.06, 6).translate(0, 0.03, 0)), mats.leg);
      spur.position.set(0, tibiaLen * 0.97, 0.012);
      spur.rotation.x = Math.PI * 0.82;
      leg.tibia.add(spur);
      const last = leg.tarsi[leg.tarsi.length - 1];
      const lastJoint = tarsusPoint(leg, 1 - tarsLens[4] / tarsTotal, new V3());
      const toLastTarsus = new THREE.Quaternion().setFromUnitVectors(_up, lastJoint.clone().negate().normalize()).invert();
      const footYaw = Math.atan2(lastJoint.z, -lastJoint.x);
      for (const c of [-1, 1]) {
        const claw = mesh(clawGeo(detail.claw, lf), mats.leg);
        claw.position.y = tarsLens[4];
        claw.quaternion.copy(toLastTarsus).multiply(new THREE.Quaternion().setFromAxisAngle(_up, footYaw + c * 0.5));
        last.add(claw);
      }
      if (detail.hairs) {
        segHairs(leg.femur, femurLen, 0.035, 10);
        segHairs(leg.tibia, tibiaLen, 0.024, 14);
      }
      leg.foot.copy(leg.rest);
      legGroup.add(leg.coxa, leg.femur, leg.tibia, ...leg.tarsi);
      legs.push(leg);
    }
  }

  yield;
  const antennae = [];
  const scapeLen = 0.22 * f.antennae;
  const funLens = [0.07, 0.045, 0.046, 0.048, 0.05, 0.052, 0.054, 0.057, 0.06, 0.064, 0.08].map((v) => v * f.antennae);
  const funRadius = (k) => (0.0095 + k * 0.0006 + (k >= 8 ? (k - 7) * 0.0018 : 0)) * f.antennae;
  for (const s of [-1, 1]) {
    antennae.push({
      s,
      socket: new V3(s * 0.075 * hs, 0.065 * hs, 0.17 * hs),
      scape: [[0.011, 0.012, 0.02], [0.012, 0.015, 0.04]].map(([r0, r1, bulge]) => mesh(roundSeg(detail.limb, scapeLen, r0 * f.antennae, r1 * f.antennae, bulge), mats.leg)),
      fun: funLens.map((l, k) => mesh(roundSeg(detail.joint, l, funRadius(k) * 0.85, funRadius(k), 0.3), mats.leg)),
    });
    head.add(...antennae[antennae.length - 1].scape, ...antennae[antennae.length - 1].fun);
  }

  const state = { phase: 0, gait: 0, stride: 0, heading: 0, fidgetTimer: 1 };
  const tmp = { hip: new V3(), troch: new V3(), ankle: new V3(), knee: new V3(), pole: new V3(), p: new V3(), a: new V3(), b: new V3() };
  const duty = 0.55;

  function stanceStart(leg) {
    return leg.rest.clone().setZ(leg.rest.z + state.stride * 0.5);
  }

  function footTarget(leg, dt, worldMode) {
    const out = tmp.p.copy(leg.rest);
    if (state.gait > 0.01) {
      leg.fidget = null;
      const u = (state.phase + leg.phaseOff) % 1;
      if (worldMode) {
        if (u < duty) {
          if (!leg.planted) { leg.anchor.copy(root.localToWorld(stanceStart(leg))); leg.planted = true; }
          return out.copy(root.worldToLocal(leg.anchor.clone())).setY(0);
        }
        if (leg.planted) { leg.lift.copy(leg.anchor); leg.planted = false; }
        const w = (u - duty) / (1 - duty), e = w * w * (3 - 2 * w);
        const land = root.localToWorld(stanceStart(leg));
        out.copy(root.worldToLocal(new V3().lerpVectors(leg.lift, land, e)));
        out.y = Math.sin(Math.PI * w) * 0.12 * state.gait * f.legs;
        return out;
      }
      leg.planted = false;
      if (u < duty) {
        out.z += state.stride * (0.5 - u / duty);
      } else {
        const w = (u - duty) / (1 - duty), e = w * w * (3 - 2 * w);
        out.z += state.stride * (-0.5 + e);
        out.y = Math.sin(Math.PI * w) * 0.12 * state.gait * f.legs;
        out.x -= leg.s * Math.sin(Math.PI * w) * 0.05;
      }
    } else if (leg.fidget) {
      leg.planted = false;
      const fd = leg.fidget;
      fd.t += dt / fd.dur;
      const w = Math.min(fd.t, 1);
      out.lerpVectors(fd.from, fd.to, w * w * (3 - 2 * w));
      out.y = Math.sin(Math.PI * w) * 0.08;
      if (fd.t >= 1) { leg.rest.copy(fd.to); leg.fidget = null; }
    }
    return out;
  }

  function groundedFoot(local, anim, out) {
    root.localToWorld(out.copy(local).setY(0));
    out.y += (anim.heightAt(out.x, out.z) - out.y) * anim.grounding;
    return out;
  }

  function externalFoot(leg, anim) {
    const u = (anim.phase + leg.phaseOff) % 1;
    const local = tmp.p.copy(leg.rest);
    if (u < duty) {
      local.z += anim.stride * (0.5 - u / duty);
      if (!leg.planted) {
        root.localToWorld(leg.anchor.copy(local));
        leg.planted = true;
      }
      const drift = root.worldToLocal(tmp.a.copy(leg.anchor)).setY(0).sub(local);
      if (drift.length() > MAX_FOOT_DRIFT * f.legs) root.localToWorld(leg.anchor.copy(local).add(drift.setLength(MAX_FOOT_DRIFT * f.legs)));
      return root.worldToLocal(groundedFoot(root.worldToLocal(tmp.a.copy(leg.anchor)), anim, tmp.b));
    }
    const w = (u - duty) / (1 - duty), e = w * w * (3 - 2 * w);
    if (leg.planted) {
      leg.lift.copy(leg.anchor);
      leg.planted = false;
      leg.lifted = true;
    } else if (!leg.lifted) {
      root.localToWorld(leg.lift.copy(local).setZ(local.z - anim.stride * 0.5));
      leg.lifted = true;
    }
    const from = groundedFoot(root.worldToLocal(tmp.a.copy(leg.lift)), anim, new V3());
    const to = groundedFoot(local.setZ(local.z + anim.stride * 0.5), anim, new V3());
    const out = root.worldToLocal(from.lerp(to, e));
    out.y += Math.sin(Math.PI * w) * 0.12 * f.legs;
    out.x -= leg.s * Math.sin(Math.PI * w) * 0.05;
    return out;
  }

  function collapsedFoot(leg, anim) {
    leg.fallen ??= leg.foot.clone();
    const local = tmp.p.copy(leg.rest).sub(tmp.a.copy(leg.hip).setY(0)).multiplyScalar(1 - DEATH_PULL).add(tmp.a);
    local.lerpVectors(leg.fallen, local, anim.dead);
    return root.worldToLocal(groundedFoot(local, anim, tmp.b));
  }

  function poseLegToFoot(leg, footPoint) {
    const foot = leg.foot.copy(footPoint);
    tmp.hip.copy(leg.hip).applyMatrix4(body.matrix);
    tmp.troch.copy(leg.coxaDir).applyQuaternion(body.quaternion).multiplyScalar(coxaLen).add(tmp.hip);
    const footW = tmp.a.copy(foot);
    tmp.ankle.copy(footW).add(leg.ankleOff);
    tmp.pole.set(leg.s * 0.7, 1, leg.i === 0 ? 0.3 : leg.i === 2 ? -0.3 : 0);
    ik(tmp.troch, tmp.ankle, femurLen, tibiaLen, tmp.pole, tmp.knee);
    place(leg.coxa, tmp.hip, tmp.troch);
    place(leg.femur, tmp.troch, tmp.knee);
    place(leg.tibia, tmp.knee, tmp.ankle, tibiaLen);
    let prev = tmp.b.copy(tmp.ankle), acc = 0;
    for (let k = 0; k < leg.tarsi.length; k++) {
      acc += tarsLens[k];
      const w = acc / tarsTotal;
      const next = tarsusPoint(leg, w, new V3()).add(footW);
      place(leg.tarsi[k], prev, next, tarsLens[k]);
      prev = next;
    }
  }

  let antennaRest = null;
  const turnAbout = (segment, rest, pivot, turn) => {
    segment.position.copy(rest.position).sub(pivot).applyQuaternion(turn).add(pivot);
    segment.quaternion.copy(rest.quaternion).premultiply(turn);
  };

  function swingAntennae(anim) {
    const restOf = (segment) => ({ segment, position: segment.position.clone(), quaternion: segment.quaternion.clone() });
    antennaRest ??= antennae.map((a) => ({ scape: a.scape.map(restOf), fun: a.fun.map(restOf) }));
    const alive = 1 - anim.dead;
    antennae.forEach((a, k) => {
      const seed = 40 * anim.seed + a.s;
      const t = anim.time;
      const yaw = (0.18 * a.s * Math.sin(2 * Math.PI * anim.phase) + 0.16 * (Math.sin(2.3 * t + seed) + 0.5 * Math.sin(5.1 * t + 1.7 * seed))) * alive;
      const pitch = 0.2 * (Math.sin(3.1 * t + 2 * seed) + 0.6 * Math.sin(7.3 * t + seed)) * alive - 0.5 * anim.dead;
      const turn = new THREE.Quaternion().setFromAxisAngle(_up, yaw);
      const nod = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -pitch);
      const { scape, fun } = antennaRest[k];
      for (const rest of scape) turnAbout(rest.segment, rest, a.socket, turn);
      for (const rest of fun) {
        turnAbout(rest.segment, rest, fun[0].position, nod);
        turnAbout(rest.segment, { position: rest.segment.position.clone(), quaternion: rest.segment.quaternion.clone() }, a.socket, turn);
      }
    });
  }

  let trunkRest = null;
  const bendJoint = (joint, rest, yaw, pitch) => {
    joint.quaternion.setFromAxisAngle(_right, pitch).multiply(rest).premultiply(new THREE.Quaternion().setFromAxisAngle(_up, yaw));
  };

  function bendTrunk({ head, yaw, pitch, nod }, alive) {
    trunkRest ??= [neck, gasterPivot, petiole].map((joint) => joint.quaternion.clone());
    bendJoint(neck, trunkRest[0], -head * alive, nod * alive);
    bendJoint(gasterPivot, trunkRest[1], yaw * alive, pitch * alive);
    bendJoint(petiole, trunkRest[2], 0.4 * yaw * alive, 0);
  }

  function drive(anim) {
    root.updateMatrixWorld(true);
    const turn = 2 * Math.PI * anim.phase;
    const sway = Math.sin(turn) * (1 - anim.dead);
    body.position.set(0, THREE.MathUtils.lerp(bodyHeight + Math.sin(2 * turn) * 0.014 + anim.ride, DEATH_HEIGHT, anim.dead), 0);
    body.rotation.set(-0.03 + 0.05 * anim.dead, 0.03 * sway, 0.035 * sway + 0.1 * anim.dead);
    body.updateMatrix();
    for (const leg of legs) poseLegToFoot(leg, anim.dead > 0 ? collapsedFoot(leg, anim) : externalFoot(leg, anim));
    swingAntennae(anim);
    bendTrunk(anim.bend, 1 - anim.dead);
  }

  function update(dt, t, anim) {
    if (anim.mode === 'extern') return drive(anim);
    state.gait += ((anim.mode === 'stehen' ? 0 : 1) - state.gait) * Math.min(1, dt * 3);
    const speed = anim.speed * state.gait;
    const freq = 1.6 + anim.speed * 1.4;
    state.phase = (state.phase + dt * freq * Math.max(state.gait, 0.0001)) % 1;
    state.stride = speed * duty / freq;
    const walking = anim.mode === 'laufen';

    if (walking) {
      const r = Math.hypot(root.position.x - (anim.homeX ?? 0), root.position.z);
      state.heading += n1(t * 0.35 + (anim.seed ?? 0)) * 0.9 * dt;
      if (r > 5) {
        const back = Math.atan2((anim.homeX ?? 0) - root.position.x, -root.position.z);
        state.heading += Math.atan2(Math.sin(back - state.heading), Math.cos(back - state.heading)) * dt * 0.8;
      }
      root.rotation.y = state.heading;
      root.position.x += Math.sin(state.heading) * speed * dt;
      root.position.z += Math.cos(state.heading) * speed * dt;
    }
    root.updateMatrixWorld(true);

    if (state.gait < 0.05 && (state.fidgetTimer -= dt) < 0) {
      const leg = legs[Math.floor(Math.random() * legs.length)];
      const base = leg.home.clone();
      leg.fidget = { t: 0, dur: 0.35, from: leg.foot.clone(), to: base.add(new V3((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.16)) };
      state.fidgetTimer = 0.8 + Math.random() * 2.5;
    }

    const bob = Math.sin(state.phase * Math.PI * 4) * 0.014 * state.gait;
    body.position.set(0, bodyHeight + bob + Math.sin(t * 1.3) * 0.004 * (1 - state.gait), 0);
    body.rotation.set(-0.03 + Math.sin(state.phase * Math.PI * 4 + 1) * 0.012 * state.gait, Math.sin(state.phase * Math.PI * 2) * 0.03 * state.gait, Math.sin(state.phase * Math.PI * 2) * 0.035 * state.gait);
    body.updateMatrix();

    neck.rotation.set(0.18 + n1(t * 0.45 + 3) * 0.1 + state.gait * 0.08, n1(t * 0.5) * 0.18 * (1 - state.gait * 0.6), n1(t * 0.37 + 9) * 0.05);
    gasterPivot.rotation.x = -0.12 + GASTER_LIFT * Math.max(0, 1 - f.legs) + n1(t * 0.3 + 7) * 0.05 - bob * 2;
    gaster.scale.setScalar(1 + Math.sin(t * 1.7) * 0.008);

    for (const { s, pivot } of mandibles) {
      pivot.rotation.set(0.35, s * (0.05 + Math.max(0, n1(t * 0.9 + 5) - 0.55) * 1.1), 0);
    }

    for (const leg of legs) poseLegToFoot(leg, footTarget(leg, dt, walking));

    for (const a of antennae) {
      const s = a.s, w = state.gait;
      const tap = Math.max(0, Math.sin(t * 2.1 + s * 1.3)) ** 6;
      const yaw = 0.48 + n1(t * 0.8 + s * 10) * 0.22 + Math.sin(state.phase * Math.PI * 2 + (s > 0 ? Math.PI : 0)) * 0.25 * w;
      const pitch = 0.6 + n1(t * 0.6 + s * 4) * 0.14 - w * 0.1;
      const dirOf = (yw, pt) => new V3(s * Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt));
      const mid = a.socket.clone().addScaledVector(dirOf(yaw, pitch), scapeLen);
      const elbow = mid.clone().addScaledVector(dirOf(yaw + 0.06, pitch - 0.14), scapeLen);
      place(a.scape[0], a.socket, mid);
      place(a.scape[1], mid, elbow);
      let yaw2 = 0.1 + n1(t * 1.1 + s * 6) * 0.2;
      let pitch2 = -0.02 + n1(t * 0.7 + s * 2) * 0.18 - tap * (1 - w) * 0.45 - w * 0.2;
      let p = elbow;
      for (let k = 0; k < a.fun.length; k++) {
        const next = p.clone().addScaledVector(dirOf(yaw2, pitch2), funLens[k]);
        place(a.fun[k], p, next);
        p = next;
        pitch2 -= 0.028 + 0.03 * Math.sin(t * 3.2 + s - k * 0.55) * (0.4 + w * 0.6) + k * 0.004;
        yaw2 -= 0.015 + 0.012 * Math.sin(t * 2.3 + s * 2 - k * 0.5);
      }
    }
  }

  function dispose() {
    root.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose());
    });
  }

  const anatomy = { meso, petiole, gasterPivot, gaster, neck, head, eyes, ocelli, mandibles, legs, antennae };
  return { root, body, update, dispose, state, anatomy };
}
