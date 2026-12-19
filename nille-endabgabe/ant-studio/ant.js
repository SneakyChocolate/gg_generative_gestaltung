import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { cuticleMaterial, shellMaterial, PART } from './ant-material.js';

export const PRESETS = {
  'Rote Waldameise': { head: '#2a0f09', meso: '#6e2512', gaster: '#0f0a08', leg: '#4a1d10', margin: '#7a4426', trans: '#ff5a2a', rough: 0.45, coat: 0.8, irid: 0, sheen: 0.3, hair: '#d8c49a' },
  'Rossameise': { head: '#0d0b0a', meso: '#14100e', gaster: '#0e0c0b', leg: '#1e1411', margin: '#4a3420', trans: '#b04a1c', rough: 0.35, coat: 1, irid: 0.2, sheen: 0.5, hair: '#e0c27a' },
  'Weberameise': { head: '#b4521a', meso: '#c8661e', gaster: '#d98838', leg: '#c46a22', margin: '#f2b862', trans: '#ffae4a', rough: 0.4, coat: 0.7, irid: 0, sheen: 0.2, hair: '#f3e0b0' },
  'Metallameise': { head: '#0d3320', meso: '#123b22', gaster: '#0f2a1c', leg: '#3e2418', margin: '#2d5236', trans: '#7a3a20', rough: 0.28, coat: 1, irid: 1, sheen: 0, hair: '#c8c8b0' },
  'Atelier': { head: '#1c0f0b', meso: '#4a1e12', gaster: '#2a140d', leg: '#3b1c12', margin: '#b23a48', trans: '#ff4a5a', rough: 0.42, coat: 0.9, irid: 0, sheen: 0.2, hair: '#e6d6b8' },
};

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

function partSDFs(f) {
  const hs = f.head, gs = f.gaster;
  return {
    gaster(x, y, z) {
      let d = sdEllipsoid(x, y, z, 0.46 * gs, 0.4 * gs, 0.6 * gs);
      for (const zb of [0.3, 0.03, -0.25]) {
        d += 0.016 * gs * Math.exp(-(((z - zb * gs) / (0.03 * gs)) ** 2)) * smoothstep(-0.3 * gs, 0.05 * gs, y);
      }
      return smin(d, sdEllipsoid(x, y + 0.04, z - 0.55 * gs, 0.11, 0.11, 0.12), 0.1);
    },
    petiole(x, y, z) {
      const d = sdEllipsoid(x, y - 0.05, z, 0.085, 0.16, 0.055);
      return smin(d, sdCapsuleZ(x, y + 0.02, z, -0.12, 0.12, 0.045), 0.05);
    },
    meso(x, y, z) {
      let d = sdEllipsoid(x, y - 0.04, z - 0.28, 0.17, 0.16, 0.22);
      d = smin(d, sdEllipsoid(x, y - 0.02, z, 0.13, 0.14, 0.22), 0.16);
      d = smin(d, sdEllipsoid(x, y, z + 0.27, 0.13, 0.145, 0.17), 0.14);
      d = smin(d, sdEllipsoid(x, y + 0.06, z - 0.5, 0.08, 0.08, 0.12), 0.08);
      return d + 0.018 * Math.exp(-(((z + 0.15) / 0.045) ** 2)) * (y > 0 ? 1 : 0.3);
    },
    head(x, y, z) {
      let d = sdEllipsoid(x, y, z, 0.29 * hs, 0.21 * hs, 0.26 * hs);
      d = smin(d, sdEllipsoid(Math.abs(x) - 0.1 * hs, y - 0.02 * hs, z + 0.07 * hs, 0.19 * hs, 0.18 * hs, 0.2 * hs), 0.08 * hs);
      d = smin(d, sdEllipsoid(x, y + 0.07 * hs, z - 0.21 * hs, 0.14 * hs, 0.08 * hs, 0.1 * hs), 0.06 * hs);
      return smax(d, -sdEllipsoid(x, y - 0.12 * hs, z + 0.3 * hs, 0.07 * hs, 0.06 * hs, 0.06 * hs), 0.04 * hs);
    },
  };
}

function layout(f) {
  return {
    meso: new THREE.Vector3(0, 0, 0),
    petiole: new THREE.Vector3(0, -0.04, -0.52),
    gasterPivot: new THREE.Vector3(0, -0.02, -0.64),
    gaster: new THREE.Vector3(0, 0.02, -0.62 * f.gaster),
    neck: new THREE.Vector3(0, 0.04, 0.56),
    head: new THREE.Vector3(0, 0.04, 0.27 * f.head + 0.06),
  };
}

function sdfMesh(sdf, maxR, bodyOffset, bodySDF) {
  const geo = new THREE.SphereGeometry(1, 112, 80);
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const ao = new Float32Array(pos.count);
  const e = 0.002;
  for (let i = 0; i < pos.count; i++) {
    let dx = pos.getX(i), dy = pos.getY(i), dz = pos.getZ(i);
    let lo = 0, hi = maxR;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (sdf(dx * mid, dy * mid, dz * mid) < 0) lo = mid; else hi = mid;
    }
    const x = dx * lo, y = dy * lo, z = dz * lo;
    pos.setXYZ(i, x, y, z);
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const gl = len3(gx, gy, gz) || 1;
    const nx = gx / gl, ny = gy / gl, nz = gz / gl;
    nrm.setXYZ(i, nx, ny, nz);
    let occ = 0, sca = 1;
    for (let k = 0; k < 5; k++) {
      const h = 0.01 + 0.09 * (k / 4);
      const bx = x + bodyOffset.x + nx * h, by = y + bodyOffset.y + ny * h, bz = z + bodyOffset.z + nz * h;
      occ += (h - bodySDF(bx, by, bz)) * sca;
      sca *= 0.85;
    }
    ao[i] = Math.min(1, Math.max(0.15, 1 - 2.2 * occ));
  }
  geo.setAttribute('aAO', new THREE.BufferAttribute(ao, 1));
  return geo;
}

const withAO = (geo, v = 1) => {
  geo.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(v), 1));
  return geo;
};

function roundSeg(len, r0, r1, bulge = 0) {
  const pts = [new THREE.Vector2(0.0001, -r0 * 0.6)];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14;
    const r = (r0 + (r1 - r0) * t) * (1 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.4)));
    pts.push(new THREE.Vector2(r, t * len));
  }
  pts.push(new THREE.Vector2(0.0001, len + r1 * 0.6));
  return withAO(new THREE.LatheGeometry(pts, 14));
}

function mandibleGeo(hs) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.04 * hs, 0.12 * hs, -0.05 * hs, 0.22 * hs);
  const teeth = 6;
  for (let k = 0; k < teeth; k++) {
    const t = k / teeth;
    const x = -0.05 * hs - t * 0.035 * hs, y = 0.22 * hs - t * 0.17 * hs;
    s.lineTo(x - 0.014 * hs, y - 0.01 * hs);
    s.lineTo(x - 0.006 * hs, y - 0.028 * hs);
  }
  s.lineTo(-0.075 * hs, 0.02 * hs);
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03 * hs, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.008, bevelSegments: 3 });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return withAO(g);
}

function hairGeo(len) {
  const g = new THREE.CylinderGeometry(0.0012, 0.0035, len, 3, 4).translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - (p.getY(i) / len) ** 2 * len * 0.35);
  g.computeVertexNormals();
  return g;
}

const n1 = (x) => (Math.sin(x) + 0.5 * Math.sin(2.3 * x + 1.7) + 0.25 * Math.sin(4.7 * x + 0.3)) / 1.75;
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
function place(mesh, a, b, len) {
  _d.subVectors(b, a);
  const dist = _d.length();
  mesh.position.copy(a);
  mesh.quaternion.setFromUnitVectors(_up, _d.divideScalar(dist || 1));
  if (len) mesh.scale.y = dist / len;
}

function ik(a, c, la, lb, pole, out) {
  const dir = new THREE.Vector3().subVectors(c, a);
  const d = THREE.MathUtils.clamp(dir.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3);
  dir.normalize();
  const cosA = THREE.MathUtils.clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1);
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return out.copy(a).addScaledVector(dir, la * cosA).addScaledVector(perp, la * Math.sqrt(1 - cosA * cosA));
}

export function createAnt(form, presetName) {
  const f = { head: 1, gaster: 1, legs: 1, ...form };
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

  const mats = {
    gaster: cuticleMaterial(PART.gaster, { color: P.gaster, cellScale: 55, thin: 0.25, bandZ: new THREE.Vector4(0.3, 0.03, -0.25, 99).multiplyScalar(f.gaster), margin: P.margin, trans: P.trans, sheen: P.sheen }),
    meso: cuticleMaterial(PART.meso, { color: P.meso, cellScale: 62, thin: 0.35, stria: 1, trans: P.trans }),
    petiole: cuticleMaterial(PART.meso, { color: P.meso, cellScale: 70, thin: 0.6, trans: P.trans }),
    head: cuticleMaterial(PART.head, { color: P.head, cellScale: 70, thin: 0.3, stria: 0.6, trans: P.trans }),
    leg: cuticleMaterial(PART.leg, { color: P.leg, cellScale: 95, thin: 0.6, trans: P.trans }),
    mandible: cuticleMaterial(PART.leg, { color: P.head, cellScale: 110, thin: 0.4, trans: P.trans, side: THREE.DoubleSide, clearcoat: 0.3 }),
    eye: cuticleMaterial(PART.eye, { color: '#0d0907', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, thin: 0 }),
  };
  const cuticles = Object.values(mats);
  for (const m of cuticles) {
    if (m !== mats.eye) {
      m.roughness = P.rough;
      m.clearcoat = P.coat;
      m.iridescence = P.irid;
    }
  }

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.62;
  root.add(body);

  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };

  const meso = mesh(sdfMesh(sdf.meso, 0.8, L.meso, bodySDF), mats.meso);
  const petiole = mesh(sdfMesh(sdf.petiole, 0.4, L.petiole, bodySDF), mats.petiole);
  petiole.position.copy(L.petiole);
  const gasterPivot = new THREE.Group();
  gasterPivot.position.copy(L.gasterPivot);
  const gasterOffset = L.gasterPivot.clone().add(L.gaster);
  const gaster = mesh(sdfMesh(sdf.gaster, 1.2 * f.gaster, gasterOffset, bodySDF), mats.gaster);
  gaster.position.copy(L.gaster);
  gasterPivot.add(gaster);
  const neck = new THREE.Group();
  neck.position.copy(L.neck);
  const headOffset = L.neck.clone().add(L.head);
  const head = mesh(sdfMesh(sdf.head, 0.7 * f.head, headOffset, bodySDF), mats.head);
  head.position.copy(L.head);
  neck.add(head);
  body.add(meso, petiole, gasterPivot, neck);

  const eyes = [], mandibles = [];
  for (const s of [-1, 1]) {
    const eye = mesh(withAO(new THREE.SphereGeometry(1, 48, 32)), mats.eye);
    eye.scale.set(0.055, 0.075, 0.095).multiplyScalar(f.head);
    eye.position.set(s * 0.255 * f.head, 0.05 * f.head, 0.04 * f.head);
    eye.rotation.y = s * 0.35;
    head.add(eye);
    eyes.push(eye);
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.085 * f.head, -0.09 * f.head, 0.25 * f.head);
    const mand = mesh(mandibleGeo(f.head), mats.mandible);
    mand.scale.x = -s;
    pivot.add(mand);
    head.add(pivot);
    mandibles.push({ s, pivot });
  }

  const hairs = [];
  const hairMat = new THREE.MeshStandardMaterial({ color: P.hair, roughness: 0.4 });
  const addHairs = (target, count, len, comb) => {
    const sampler = new MeshSurfaceSampler(target).build();
    const im = new THREE.InstancedMesh(hairGeo(len), hairMat, count);
    const o = new THREE.Object3D(), p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let k = 0; k < count; k++) {
      sampler.sample(p, n);
      o.position.copy(p);
      o.quaternion.setFromUnitVectors(_up, n.clone().add(new THREE.Vector3(0, 0, -comb)).normalize());
      o.rotateY(Math.random() * 0.6 - 0.3);
      o.scale.setScalar(0.6 + Math.random() * 0.8);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    }
    im.castShadow = true;
    target.add(im);
    hairs.push(im);
  };
  addHairs(gaster, 110, 0.075, 1.2);
  addHairs(meso, 24, 0.06, 0.8);
  addHairs(head, 30, 0.05, 0.8);

  const SHELLS = 12;
  const shellMat = shellMaterial(P.hair, SHELLS);
  const shells = new THREE.InstancedMesh(gaster.geometry, shellMat, SHELLS);
  shells.geometry = gaster.geometry.clone();
  shells.geometry.setAttribute('aShell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, k) => k + 1), 1));
  for (let k = 0; k < SHELLS; k++) shells.setMatrixAt(k, new THREE.Matrix4());
  gaster.add(shells);

  const legs = [];
  const legGroup = new THREE.Group();
  root.add(legGroup);
  const lf = f.legs;
  const coxaLen = 0.14, femurLen = 0.55 * lf, tibiaLen = 0.52 * lf, tarsLens = [0.12, 0.07, 0.06, 0.05, 0.06].map((v) => v * lf);
  const tarsTotal = tarsLens.reduce((a, b) => a + b, 0);
  const restFeet = [[0.72, 0.98], [0.92, 0.12], [0.86, -0.9]];
  const coxaDirs = [[0.35, -0.9, 0.35], [0.45, -0.9, 0], [0.4, -0.9, -0.35]];
  const ankleOffsets = [[-0.16, 0.13, -0.14], [-0.2, 0.13, 0], [-0.16, 0.13, 0.16]];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = {
        s, i,
        hip: new THREE.Vector3(s * 0.08, -0.12, [0.28, 0.02, -0.22][i]),
        coxaDir: new THREE.Vector3(s * coxaDirs[i][0], coxaDirs[i][1], coxaDirs[i][2]).normalize(),
        rest: new THREE.Vector3(s * restFeet[i][0] * lf, 0, restFeet[i][1] * lf),
        ankleOff: new THREE.Vector3(s * ankleOffsets[i][0], ankleOffsets[i][1], ankleOffsets[i][2]).multiplyScalar(lf),
        phaseOff: ((i + (s > 0 ? 1 : 0)) % 2) * 0.5,
        foot: new THREE.Vector3(),
        fidget: null,
        coxa: mesh(roundSeg(coxaLen, 0.06, 0.045, 0.15), mats.leg),
        femur: mesh(roundSeg(femurLen, 0.042, 0.03, 0.3), mats.leg),
        tibia: mesh(roundSeg(tibiaLen, 0.027, 0.023, 0.05), mats.leg),
        tarsi: tarsLens.map((l, k) => mesh(roundSeg(l, 0.019 - k * 0.0015, 0.016 - k * 0.0015, 0.1), mats.leg)),
        claw: mesh(withAO(new THREE.ConeGeometry(0.012, 0.05, 6).translate(0, 0.025, 0)), mats.leg),
      };
      leg.foot.copy(leg.rest);
      legGroup.add(leg.coxa, leg.femur, leg.tibia, ...leg.tarsi, leg.claw);
      legs.push(leg);
    }
  }

  const antennae = [];
  const funLens = [0.075, 0.05, 0.05, 0.052, 0.054, 0.056, 0.058, 0.06, 0.062, 0.065, 0.085];
  for (const s of [-1, 1]) {
    const a = {
      s,
      socket: new THREE.Vector3(s * 0.09 * f.head, 0.04 * f.head, 0.2 * f.head),
      scape: mesh(roundSeg(0.44, 0.015, 0.019, 0.05), mats.leg),
      fun: funLens.map((l, k) => mesh(roundSeg(l, 0.013 + k * 0.0009, 0.015 + k * 0.0011, 0.18), mats.leg)),
    };
    head.add(a.scape, ...a.fun);
    antennae.push(a);
  }

  const state = { phase: 0, gait: 0, stride: 0, travelled: 0, heading: 0, fidgetTimer: 1, explode: 0 };
  const tmp = {
    hip: new THREE.Vector3(), troch: new THREE.Vector3(), ankle: new THREE.Vector3(), knee: new THREE.Vector3(),
    pole: new THREE.Vector3(), q: new THREE.Quaternion(), p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(),
  };

  function footTarget(leg, dt, t) {
    const out = tmp.p.copy(leg.rest);
    if (state.gait > 0.01) {
      const u = (state.phase + leg.phaseOff) % 1, duty = 0.55;
      if (u < duty) {
        out.z += state.stride * (0.5 - u / duty);
      } else {
        const w = (u - duty) / (1 - duty), e = w * w * (3 - 2 * w);
        out.z += state.stride * (-0.5 + e);
        out.y = Math.sin(Math.PI * w) * 0.12 * state.gait * f.legs;
        out.x -= leg.s * Math.sin(Math.PI * w) * 0.05;
      }
      leg.fidget = null;
    } else if (leg.fidget) {
      const fd = leg.fidget;
      fd.t += dt / fd.dur;
      const w = Math.min(fd.t, 1);
      out.lerpVectors(fd.from, fd.to, w * w * (3 - 2 * w));
      out.y = Math.sin(Math.PI * w) * 0.08;
      if (fd.t >= 1) { leg.rest.copy(fd.to); leg.fidget = null; }
    }
    return out;
  }

  function update(dt, t, anim) {
    const targetGait = anim.mode === 'stehen' ? 0 : 1;
    state.gait += (targetGait - state.gait) * Math.min(1, dt * 3);
    const speed = anim.speed * state.gait;
    const freq = 1.6 + anim.speed * 1.4;
    state.phase = (state.phase + dt * freq * Math.max(state.gait, 0.0001)) % 1;
    state.stride = speed * 0.55 / freq;
    state.explode += (anim.explode - state.explode) * Math.min(1, dt * 6);
    const ex = state.explode;

    if (anim.mode === 'laufen') {
      const r = Math.hypot(root.position.x, root.position.z);
      state.heading += n1(t * 0.35) * 0.9 * dt;
      if (r > 5) {
        const back = Math.atan2(-root.position.x, -root.position.z);
        state.heading += Math.atan2(Math.sin(back - state.heading), Math.cos(back - state.heading)) * dt * 0.8;
      }
      root.rotation.y = state.heading;
      root.position.x += Math.sin(state.heading) * speed * dt;
      root.position.z += Math.cos(state.heading) * speed * dt;
    }
    state.travelled += speed * dt;

    if (state.gait < 0.05 && (state.fidgetTimer -= dt) < 0) {
      const leg = legs[Math.floor(Math.random() * legs.length)];
      const base = new THREE.Vector3(leg.s * restFeet[leg.i][0] * lf, 0, restFeet[leg.i][1] * lf);
      leg.fidget = { t: 0, dur: 0.35, from: leg.foot.clone(), to: base.add(new THREE.Vector3((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.16)) };
      state.fidgetTimer = 0.8 + Math.random() * 2.5;
    }

    const bob = Math.sin(state.phase * Math.PI * 4) * 0.014 * state.gait;
    body.position.set(0, 0.62 + bob + ex * 0.35 + Math.sin(t * 1.3) * 0.004 * (1 - state.gait), 0);
    body.rotation.set(-0.03 + Math.sin(state.phase * Math.PI * 4 + 1) * 0.012 * state.gait, Math.sin(state.phase * Math.PI * 2) * 0.03 * state.gait, Math.sin(state.phase * Math.PI * 2) * 0.035 * state.gait);
    body.updateMatrix();

    neck.position.copy(L.neck).add(new THREE.Vector3(0, 0, ex * 0.5));
    neck.rotation.set(0.2 + n1(t * 0.45 + 3) * 0.1 + state.gait * 0.08, n1(t * 0.5) * 0.18 * (1 - state.gait * 0.6), 0);
    gasterPivot.position.copy(L.gasterPivot).add(new THREE.Vector3(0, 0, -ex * 0.6));
    gasterPivot.rotation.x = -0.12 + n1(t * 0.3 + 7) * 0.05 - bob * 2;
    gaster.scale.setScalar(1 + Math.sin(t * 1.7) * 0.008);
    petiole.position.copy(L.petiole).add(new THREE.Vector3(0, 0, -ex * 0.3));

    for (const { s, pivot } of mandibles) {
      pivot.rotation.set(0.45, s * (0.1 + Math.max(0, n1(t * 0.9 + 5) - 0.55) * 1.2), 0);
      pivot.position.z = 0.25 * f.head + ex * 0.15;
    }

    for (const leg of legs) {
      const spread = new THREE.Vector3(leg.s * ex * 0.45, 0, 0);
      tmp.hip.copy(leg.hip).applyMatrix4(body.matrix).add(spread);
      tmp.troch.copy(leg.coxaDir).applyQuaternion(body.quaternion).multiplyScalar(coxaLen).add(tmp.hip);
      const foot = footTarget(leg, dt, t);
      leg.foot.copy(foot);
      const footW = tmp.a.copy(foot).add(spread);
      tmp.ankle.copy(footW).add(leg.ankleOff);
      tmp.pole.set(leg.s * 0.7, 1, leg.i === 0 ? 0.3 : leg.i === 2 ? -0.3 : 0);
      ik(tmp.troch, tmp.ankle, femurLen, tibiaLen, tmp.pole, tmp.knee);
      place(leg.coxa, tmp.hip, tmp.troch);
      place(leg.femur, tmp.troch, tmp.knee);
      place(leg.tibia, tmp.knee, tmp.ankle);
      let prev = tmp.b.copy(tmp.ankle);
      let acc = 0;
      for (let k = 0; k < leg.tarsi.length; k++) {
        acc += tarsLens[k];
        const w = acc / tarsTotal;
        const next = new THREE.Vector3().lerpVectors(tmp.ankle, footW, w);
        next.y += Math.sin(Math.PI * w) * 0.035;
        place(leg.tarsi[k], prev, next, tarsLens[k]);
        prev = next;
      }
      leg.claw.position.copy(prev);
      leg.claw.quaternion.copy(leg.tarsi[leg.tarsi.length - 1].quaternion);
    }

    for (const a of antennae) {
      const s = a.s, w = state.gait;
      const tap = Math.max(0, Math.sin(t * 2.1 + s * 1.3)) ** 6;
      const yaw = 0.5 + n1(t * 0.8 + s * 10) * 0.25 + Math.sin(state.phase * Math.PI * 2 + (s > 0 ? Math.PI : 0)) * 0.25 * w;
      const pitch = 0.62 + n1(t * 0.6 + s * 4) * 0.15 - w * 0.1;
      const dir = new THREE.Vector3(s * Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const elbow = a.socket.clone().addScaledVector(dir, 0.44 + ex * 0.2);
      place(a.scape, a.socket, elbow);
      let yaw2 = 0.15 + n1(t * 1.1 + s * 6) * 0.2;
      let pitch2 = -0.05 + n1(t * 0.7 + s * 2) * 0.2 - tap * (1 - w) * 0.45 - w * 0.2;
      let p = elbow;
      for (let k = 0; k < a.fun.length; k++) {
        const d2 = new THREE.Vector3(s * Math.sin(yaw2) * Math.cos(pitch2), Math.sin(pitch2), Math.cos(yaw2) * Math.cos(pitch2));
        const next = p.clone().addScaledVector(d2, funLens[k]);
        place(a.fun[k], p, next);
        p = next;
        pitch2 -= 0.03;
        yaw2 -= 0.02;
      }
    }
  }

  function applyPreset(name) {
    const Q = PRESETS[name];
    const set = (m, c) => m.color.set(c);
    set(mats.gaster, Q.gaster); set(mats.meso, Q.meso); set(mats.petiole, Q.meso); set(mats.head, Q.head); set(mats.leg, Q.leg); set(mats.mandible, Q.leg);
    for (const m of cuticles) {
      m.userData.local.uTransColor.value.set(Q.trans);
      if (m === mats.eye) continue;
      m.roughness = Q.rough;
      m.userData.local.uMarginColor.value.set(Q.margin);
    }
    mats.mandible.roughness = 0.62;
    hairMat.color.set(Q.hair);
    shellMat.color.set(Q.hair);
    return Q;
  }

  function setLayers(L2, Q) {
    for (const m of cuticles) {
      if (m === mats.eye) continue;
      m.clearcoat = L2.wachs ? Q.coat : 0;
      m.iridescence = L2.irisieren ? Math.max(Q.irid, 0.6) * (Q.irid > 0 ? 1 : 0.5) : 0;
      m.wireframe = L2.drahtgitter;
    }
    mats.eye.wireframe = L2.drahtgitter;
    mats.gaster.sheen = L2.samt ? Math.max(Q.sheen, 0.3) : 0;
    for (const h of hairs) h.visible = L2.borsten;
    shells.visible = L2.feinhaar;
  }

  function dispose() {
    root.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose());
    });
  }

  return { root, body, update, applyPreset, setLayers, dispose, state };
}
