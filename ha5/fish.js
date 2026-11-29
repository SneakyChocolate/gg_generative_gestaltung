import * as THREE from 'three';

export const FISH_LENGTH = 0.6;
const LENGTH = FISH_LENGTH;
const HALF_HEIGHT = 0.085;
const HALF_WIDTH = 0.048;
const BODY_END = 0.85;
const RINGS = 14;
const SIDES = 10;
const BODY_V_MIN = 0.22;
const FIN_V_MIN = 0.02;
const FIN_V_SPAN = 0.16;

const bodyZ = s => LENGTH / 2 - s * BODY_END * LENGTH;

function bodyRadius(s) {
  const belly = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.65)), 0.7);
  return belly * 0.86 + 0.14 * s * s * s;
}

function buildBody(out) {
  const first = out.positions.length / 3;
  for (let i = 0; i <= RINGS + 1; i++) {
    const closing = i === RINGS + 1;
    const s = closing ? 1 : i / RINGS;
    const r = closing ? 0 : bodyRadius(s);
    for (let j = 0; j <= SIDES; j++) {
      const theta = -Math.PI + (j / SIDES) * 2 * Math.PI;
      const back = Math.cos(theta) > 0 ? 1 : 0.92;
      out.positions.push(Math.sin(theta) * HALF_WIDTH * r, Math.cos(theta) * HALF_HEIGHT * r * back, bodyZ(s));
      out.uvs.push(s, BODY_V_MIN + (1 - BODY_V_MIN) * (1 - Math.abs(theta) / Math.PI));
    }
  }
  for (let i = 0; i <= RINGS; i++) {
    for (let j = 0; j < SIDES; j++) {
      const a = first + i * (SIDES + 1) + j;
      const b = a + SIDES + 1;
      out.index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return first;
}

function smoothSeam(geometry, first) {
  const normal = geometry.attributes.normal;
  for (let i = 0; i <= RINGS + 1; i++) {
    const a = first + i * (SIDES + 1);
    const b = a + SIDES;
    const nx = normal.getX(a) + normal.getX(b);
    const ny = normal.getY(a) + normal.getY(b);
    const nz = normal.getZ(a) + normal.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    normal.setXYZ(a, nx / len, ny / len, nz / len);
    normal.setXYZ(b, nx / len, ny / len, nz / len);
  }
}

function addFin(out, bases, tips) {
  const first = out.positions.length / 3;
  const n = bases.length;
  bases.forEach((p, i) => {
    out.positions.push(...p);
    out.uvs.push(i / (n - 1), FIN_V_MIN);
  });
  tips.forEach((p, i) => {
    out.positions.push(...p);
    out.uvs.push(i / (n - 1), FIN_V_MIN + FIN_V_SPAN);
  });
  for (let i = 0; i < n - 1; i++) {
    const a = first + i;
    const b = first + n + i;
    out.index.push(a, a + 1, b, a + 1, b + 1, b);
  }
}

const lerp = (a, b, t) => a + (b - a) * t;
const steps = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

function buildFins(out) {
  const topY = s => HALF_HEIGHT * bodyRadius(s) - 0.004;
  const dorsalBase = steps(4, u => { const s = lerp(0.28, 0.66, u); return [0, topY(s), bodyZ(s)]; });
  const dorsalTip = steps(4, u => {
    const s = lerp(0.28, 0.66, u);
    return [0, topY(s) + 0.01 + 0.055 * Math.pow(1 - u, 0.8) * (u < 0.1 ? 0.6 + 6 * u : 1), bodyZ(s) - 0.03 - 0.06 * u];
  });
  addFin(out, dorsalBase, dorsalTip);

  const bellyY = s => -HALF_HEIGHT * bodyRadius(s) * 0.92 + 0.004;
  const analBase = steps(3, u => { const s = lerp(0.58, 0.76, u); return [0, bellyY(s), bodyZ(s)]; });
  const analTip = steps(3, u => { const s = lerp(0.58, 0.76, u); return [0, bellyY(s) - 0.05 * (1 - u * 0.7), bodyZ(s) - 0.03]; });
  addFin(out, analBase, analTip);

  const tailZ = bodyZ(1);
  const tailBase = steps(6, u => [0, lerp(-0.014, 0.014, u), tailZ + 0.01]);
  const tailTip = steps(6, u => {
    const edge = Math.abs(u - 0.5) * 2;
    return [0, lerp(-0.13, 0.13, u), tailZ - 0.05 - 0.1 * edge];
  });
  addFin(out, tailBase, tailTip);

  [-1, 1].forEach(side => {
    const s0 = 0.2;
    const x = HALF_WIDTH * bodyRadius(s0) * 0.9 * side;
    const base = steps(2, u => [x, -0.02, bodyZ(s0 + u * 0.05)]);
    const tip = steps(2, u => [x + 0.065 * side, -0.05 - 0.01 * u, bodyZ(s0 + u * 0.05) - 0.065]);
    addFin(out, base, tip);
  });
}

export function createFishGeometry() {
  const out = { positions: [], uvs: [], index: [] };
  const bodyFirst = buildBody(out);
  buildFins(out);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(out.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(out.uvs, 2));
  geometry.setIndex(out.index);
  geometry.computeVertexNormals();
  smoothSeam(geometry, bodyFirst);
  return geometry;
}

function paintBody(ctx, w, h) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, '#2c4a5e');
  gradient.addColorStop(0.28, '#5f8199');
  gradient.addColorStop(0.55, '#b4c7d1');
  gradient.addColorStop(0.8, '#e4ecef');
  gradient.addColorStop(1, '#f4f7f7');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(30, 60, 80, 0.14)';
  ctx.fillRect(0, h * 0.3, w, h * 0.06);

  const row = 10;
  const col = 12;
  ctx.lineWidth = 1.2;
  for (let y = 0, r = 0; y < h + row; y += row, r++) {
    for (let x = (r % 2) * (col / 2) - col; x < w + col; x += col) {
      const shade = y / h;
      ctx.strokeStyle = `rgba(${20 + 60 * shade}, ${40 + 70 * shade}, ${60 + 70 * shade}, 0.22)`;
      ctx.beginPath();
      ctx.arc(x, y, col * 0.6, -0.5, 0.5 + Math.PI * 0.1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(x + 2, y - 2, 3, 2);
    }
  }

  for (let i = 0; i < 1800; i++) {
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(10,25,40,0.08)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.random() * w, y, 2, 2);
  }

  const headFade = ctx.createLinearGradient(0, 0, w * 0.14, 0);
  headFade.addColorStop(0, 'rgba(15, 30, 45, 0.45)');
  headFade.addColorStop(1, 'rgba(15, 30, 45, 0)');
  ctx.fillStyle = headFade;
  ctx.fillRect(0, 0, w * 0.14, h);

  ctx.strokeStyle = 'rgba(20, 35, 50, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w * 0.19, h * 0.62, w * 0.02, h * 0.38, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  const ex = w * 0.085;
  const ey = h * 0.5;
  ctx.fillStyle = '#e8c860';
  ctx.beginPath();
  ctx.arc(ex, ey, h * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#05080b';
  ctx.beginPath();
  ctx.arc(ex, ey, h * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(ex - h * 0.02, ey - h * 0.03, h * 0.02, 0, Math.PI * 2);
  ctx.fill();
}

function paintFin(ctx, w, h) {
  const gradient = ctx.createLinearGradient(0, h, 0, 0);
  gradient.addColorStop(0, '#6f8fa3');
  gradient.addColorStop(1, '#2a4558');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 14) {
    ctx.fillStyle = x % 28 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 4, h);
  }
}

export function createFishTexture() {
  const width = 1024;
  const height = 640;
  const bodyHeight = Math.round(height * (1 - BODY_V_MIN));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, bodyHeight);
  ctx.clip();
  paintBody(ctx, width, bodyHeight);
  ctx.restore();

  ctx.save();
  ctx.translate(0, bodyHeight);
  ctx.beginPath();
  ctx.rect(0, 0, width, height - bodyHeight);
  ctx.clip();
  paintFin(ctx, width, height - bodyHeight);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export const fishUniforms = { fishTime: { value: 0 } };

export function addSwimWag(material) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.fishTime = fishUniforms.fishTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float fishTime;')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        float wagBack = clamp(0.12 - transformed.z, 0.0, 1.0);
        float wagPhase = fishTime * 7.0 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.5;
        transformed.x += sin(wagPhase - transformed.z * 8.0) * 0.2 * wagBack * wagBack;`);
  };
}
