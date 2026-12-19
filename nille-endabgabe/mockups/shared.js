import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const angleTo = (h, target) => Math.atan2(Math.sin(target - h), Math.cos(target - h));
export const turn = (h, target, rate) => h + clamp(angleTo(h, target), -rate, rate);

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.5 },
    uGrain: { value: 0.04 },
    uAberration: { value: 0.004 },
    uLift: { value: new THREE.Color(0, 0, 0) },
    uGain: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: `varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse;
    uniform float uTime, uVignette, uGrain, uAberration;
    uniform vec3 uLift, uGain;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      vec2 o = d * uAberration * dot(d, d) * 4.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv - o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + o).b);
      c = c * uGain + uLift;
      c *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(d * vec2(1.0, 0.8)) * 1.3);
      c += (hash(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5) * uGrain * (0.3 + c);
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

export function createStage(o) {
  const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.AgXToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure ?? 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(o.background);
  scene.fog = new THREE.FogExp2(o.background, o.fog ?? 0.01);

  const camera = new THREE.PerspectiveCamera(o.fov ?? 32, innerWidth / innerHeight, 0.1, 600);
  camera.position.set(...o.camera);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...(o.target ?? [0, 0, 0]));
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = o.autoRotate ?? 0.25;
  controls.maxPolarAngle = Math.PI * 0.47;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: o.aperture ?? 0.002, maxblur: o.maxblur ?? 0.01 });
  composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), ...(o.bloom ?? [0.6, 0.6, 0.6]));
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  for (const [k, v] of Object.entries(o.grade ?? {})) grade.uniforms[k].value = v;
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    composer.setSize(innerWidth, innerHeight);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'h') document.querySelector('.caption')?.classList.toggle('hidden');
    if (e.key === ' ') controls.autoRotate = !controls.autoRotate;
  });

  const clock = new THREE.Clock();
  const time = { value: 0 };
  const start = (update) => renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 1 / 30);
    time.value += dt;
    update(dt, time.value);
    controls.update();
    bokeh.uniforms.focus.value = camera.position.distanceTo(controls.target);
    grade.uniforms.uTime.value = time.value;
    composer.render();
  });

  return { renderer, scene, camera, controls, composer, bokeh, bloom, grade, time, start };
}

export function tube(a, b, r) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r * 0.7, r, len, 6, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

export function blob(x, y, z, sx, sy, sz) {
  const g = new THREE.SphereGeometry(1, 14, 10);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return g;
}

const tag = (g, leg) => {
  g.setAttribute('aLeg', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(leg), 1));
  return g;
};
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function antGeometry() {
  const parts = [
    tag(blob(0, 0.34, -0.52, 0.26, 0.22, 0.36), -1),
    tag(blob(0, 0.3, -0.16, 0.06, 0.07, 0.07), -1),
    tag(blob(0, 0.3, 0.04, 0.11, 0.1, 0.22), -1),
    tag(blob(0, 0.34, 0.38, 0.16, 0.14, 0.15), -1),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const hip = v3(s * 0.08, 0.3, 0.14 - i * 0.13);
      const knee = v3(s * 0.38, 0.46, hip.z + (1 - i) * 0.18);
      const foot = v3(s * 0.66, 0, hip.z + (1 - i) * 0.42);
      const gait = (i + (s > 0 ? 1 : 0)) % 2;
      parts.push(tag(tube(hip, knee, 0.03), gait), tag(tube(knee, foot, 0.022), gait));
    }
    const a0 = v3(s * 0.06, 0.4, 0.48), a1 = v3(s * 0.18, 0.62, 0.66), a2 = v3(s * 0.3, 0.5, 0.98);
    parts.push(tag(tube(a0, a1, 0.018), -1), tag(tube(a1, a2, 0.014), -1));
  }
  return mergeGeometries(parts);
}

export function spiderGeometry() {
  const parts = [
    tag(blob(0, 0.55, 0.3, 0.42, 0.34, 0.48), -1),
    tag(blob(0, 0.7, -0.65, 0.62, 0.52, 0.78), -1),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hip = v3(s * 0.28, 0.5, 0.55 - i * 0.22);
      const knee = v3(s * 1.1, 1.35, hip.z + (1.5 - i) * 0.4);
      const foot = v3(s * 1.95, 0, hip.z + (1.5 - i) * 0.95);
      const gait = (i + (s > 0 ? 1 : 0)) % 2;
      parts.push(tag(tube(hip, knee, 0.07), gait), tag(tube(knee, foot, 0.05), gait));
    }
  }
  return mergeGeometries(parts);
}

export function createSwarm(geometry, count, material) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const phaseAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  const glowAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute('aPhase', phaseAttr);
  geometry.setAttribute('aGlow', glowAttr);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);

  material.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float aLeg;\nattribute float aPhase;\nattribute vec3 aGlow;\nvarying vec3 vGlow;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vGlow = aGlow;
        if (aLeg >= 0.0) {
          float w = aPhase + aLeg * 3.14159;
          float k = smoothstep(0.1, 0.66, abs(position.x));
          transformed.z += sin(w) * 0.16 * k;
          transformed.y += max(0.0, cos(w)) * 0.08 * k;
        }`);
    s.fragmentShader = 'varying vec3 vGlow;\n' +
      s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };

  const swarm = {
    mesh, count,
    x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count),
    h: new Float32Array(count), tilt: new Float32Array(count),
    speed: new Float32Array(count), phase: new Float32Array(count),
    scale: new Float32Array(count).fill(1),
    glow: glowAttr.array, color: mesh.instanceColor.array,
  };

  swarm.move = (i, dt) => {
    swarm.x[i] += Math.sin(swarm.h[i]) * swarm.speed[i] * dt;
    swarm.z[i] += Math.cos(swarm.h[i]) * swarm.speed[i] * dt;
  };

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3(), sc = new THREE.Vector3();
  swarm.sync = (dt, gaitRate = 6) => {
    for (let i = 0; i < count; i++) {
      swarm.phase[i] += swarm.speed[i] * dt * gaitRate;
      phaseAttr.array[i] = swarm.phase[i];
      e.set(swarm.tilt[i], swarm.h[i], 0);
      m.compose(p.set(swarm.x[i], swarm.y[i], swarm.z[i]), q.setFromEuler(e), sc.setScalar(swarm.scale[i]));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    phaseAttr.needsUpdate = true;
    glowAttr.needsUpdate = true;
  };

  return swarm;
}

export class Field {
  constructor(n, size) {
    this.n = n;
    this.size = size;
    this.v = new Float32Array(n * n);
    this.tmp = new Float32Array(n * n);
  }

  cell(x, z) {
    const n = this.n;
    const i = Math.floor((x / this.size + 0.5) * n), j = Math.floor((z / this.size + 0.5) * n);
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
  }

  get(x, z) {
    const c = this.cell(x, z);
    return c < 0 ? 0 : this.v[c];
  }

  add(x, z, a) {
    const c = this.cell(x, z);
    if (c >= 0) this.v[c] += a;
  }

  each(x, z, r, fn) {
    const n = this.n, cs = this.size / n;
    const ci = (x / this.size + 0.5) * n, cj = (z / this.size + 0.5) * n, rc = r / cs;
    for (let j = Math.max(0, Math.floor(cj - rc)); j <= Math.min(n - 1, Math.ceil(cj + rc)); j++) {
      for (let i = Math.max(0, Math.floor(ci - rc)); i <= Math.min(n - 1, Math.ceil(ci + rc)); i++) {
        const d2 = ((i - ci) ** 2 + (j - cj) ** 2) / (rc * rc);
        if (d2 < 1) fn(j * n + i, (1 - d2) * (1 - d2));
      }
    }
  }

  splat(x, z, r, a) {
    this.each(x, z, r, (c, w) => { this.v[c] += a * w; });
  }

  scale(x, z, r, f) {
    this.each(x, z, r, (c, w) => { this.v[c] *= 1 - (1 - f) * w; });
  }

  blur(decay) {
    const { n, v, tmp } = this;
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const c = j * n + i;
        tmp[c] = (v[c] * 4 + v[c - 1] + v[c + 1] + v[c - n] + v[c + n]) * 0.125 * decay;
      }
    }
    this.v = tmp;
    this.tmp = v;
  }
}

export class Wave {
  constructor(n, size) {
    this.cur = new Field(n, size);
    this.prev = new Field(n, size);
  }

  get(x, z) { return this.cur.get(x, z); }

  poke(x, z, r, a) { this.cur.splat(x, z, r, a); }

  step(damp) {
    const n = this.cur.n, h = this.cur.v, p = this.prev.v;
    for (let j = 1; j < n - 1; j++) {
      for (let i = 1; i < n - 1; i++) {
        const c = j * n + i;
        p[c] = ((h[c - 1] + h[c + 1] + h[c - n] + h[c + n]) * 0.5 - p[c]) * damp;
      }
    }
    [this.cur, this.prev] = [this.prev, this.cur];
  }
}

export class Hash {
  constructor(cell) {
    this.cell = cell;
    this.map = new Map();
  }

  key(cx, cz) { return (cx + 1000) * 4096 + cz + 1000; }

  clear() { this.map.clear(); }

  insert(i, x, z) {
    const k = this.key(Math.floor(x / this.cell), Math.floor(z / this.cell));
    let list = this.map.get(k);
    if (!list) this.map.set(k, (list = []));
    list.push(i);
  }

  near(x, z, fn) {
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const list = this.map.get(this.key(cx + a, cz + b));
        if (list) for (const i of list) fn(i);
      }
    }
  }
}

export function sense(field, x, z, h, dist, spread) {
  const l = field.get(x + Math.sin(h + spread) * dist, z + Math.cos(h + spread) * dist);
  const c = field.get(x + Math.sin(h) * dist, z + Math.cos(h) * dist);
  const r = field.get(x + Math.sin(h - spread) * dist, z + Math.cos(h - spread) * dist);
  if (c >= l && c >= r) return 0;
  return l > r ? 1 : -1;
}
