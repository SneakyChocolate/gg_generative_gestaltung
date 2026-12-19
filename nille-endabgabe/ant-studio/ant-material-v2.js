import * as THREE from 'three';

import { U } from './ant-material.js';
export { U };

export { PART } from './ant-material.js';

const GLSL_COMMON = /* glsl */`
  varying vec3 vObj;
  varying float vAO;
  uniform float uDebug, uMicro, uPunct, uStria, uBump, uBands, uAO, uTransStrength;
  uniform vec3 uTransLightDir;
  uniform float uPart, uThin, uCellScale, uStriaMask;
  uniform vec4 uBandZ;
  uniform vec3 uMarginColor, uTransColor;
  uniform float uFacet;

  vec3 hash3(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453123);
  }

  vec3 voronoi(vec3 x) {
    vec3 p = floor(x), f = fract(x);
    float f1 = 8.0, f2 = 8.0, id = 0.0;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec3 b = vec3(float(i), float(j), float(k));
      vec3 h = hash3(p + b);
      vec3 r = b + h - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; id = h.x; } else if (d < f2) { f2 = d; }
    }
    return vec3(sqrt(f1), sqrt(f2), id);
  }

  float vnoise(vec3 x) {
    vec3 p = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(p).x, n100 = hash3(p + vec3(1, 0, 0)).x, n010 = hash3(p + vec3(0, 1, 0)).x, n110 = hash3(p + vec3(1, 1, 0)).x;
    float n001 = hash3(p + vec3(0, 0, 1)).x, n101 = hash3(p + vec3(1, 0, 1)).x, n011 = hash3(p + vec3(0, 1, 1)).x, n111 = hash3(p + vec3(1, 1, 1)).x;
    return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
  }

  float hexDist(vec2 p) {
    p = abs(p);
    return max(dot(p, normalize(vec2(1.0, 1.7320508))), p.x);
  }

  vec4 hexCell(vec2 uv) {
    vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
    vec2 a = mod(uv, r) - h, b = mod(uv - h, r) - h;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    return vec4(g, uv - g);
  }

  vec3 perturbNormal(vec3 surfPos, vec3 n, vec2 dHdxy, float faceDir) {
    vec3 sx = dFdx(surfPos), sy = dFdy(surfPos);
    vec3 r1 = cross(sy, n), r2 = cross(n, sx);
    float det = dot(sx, r1) * faceDir;
    vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
    return normalize(abs(det) * n - grad);
  }
`;

export function cuticleMaterial(part, opts) {
  const m = new THREE.MeshPhysicalMaterial({
    color: opts.color,
    roughness: opts.roughness ?? 0.45,
    metalness: 0,
    clearcoat: opts.clearcoat ?? 0.8,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.22,
    iridescence: opts.iridescence ?? 0,
    iridescenceIOR: 1.7,
    iridescenceThicknessRange: [250, 650],
    sheen: opts.sheen ?? 0,
    sheenColor: new THREE.Color(opts.sheenColor ?? '#c9a46a'),
    sheenRoughness: 0.6,
    side: opts.side ?? THREE.FrontSide,
  });
  const local = {
    uPart: { value: part },
    uThin: { value: opts.thin ?? 0.3 },
    uCellScale: { value: opts.cellScale ?? 60 },
    uStriaMask: { value: opts.stria ?? 0 },
    uBandZ: { value: opts.bandZ ?? new THREE.Vector4(99, 99, 99, 99) },
    uMarginColor: { value: new THREE.Color(opts.margin ?? '#6b3a22') },
    uTransColor: { value: new THREE.Color(opts.trans ?? '#ff5a2a') },
    uFacet: { value: opts.facet ?? 15 },
  };
  m.userData.local = local;

  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, local);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aAO;\nvarying vec3 vObj;\nvarying float vAO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;\nvAO = aAO;');

    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <color_fragment>', /* glsl */`
        #include <color_fragment>
        float H = 0.0, edge = 1.0, cellId = 0.5, band = 0.0;
        float lod = 1.0 - smoothstep(0.25, 0.9, length(fwidth(vObj * uCellScale)));
        if (uPart > 3.5) {
          vec3 d = normalize(vObj);
          vec2 sph = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * uFacet;
          vec4 hc = hexCell(sph);
          float r = hexDist(hc.xy);
          H = (1.0 - r * r * 3.5) * uMicro * 1.6;
          edge = smoothstep(0.4, 0.5, r);
          cellId = hash3(vec3(hc.zw, 1.0)).x;
          diffuseColor.rgb *= mix(1.0, 0.35, edge * uMicro);
          diffuseColor.rgb *= 0.85 + 0.3 * cellId;
        } else {
          vec3 v = voronoi(vObj * uCellScale);
          edge = v.y - v.x;
          cellId = v.z;
          vec3 q = voronoi(vObj * uCellScale * 0.28 + 17.0);
          float fine = uMicro * smoothstep(0.0, 0.22, edge) * 0.6;
          fine -= uPunct * smoothstep(0.16, 0.0, q.x) * 1.4;
          fine += uStria * uStriaMask * 0.5 * sin(vObj.x * uCellScale * 2.2 + vnoise(vObj * 9.0) * 4.0);
          float lodCoarse = 1.0 - smoothstep(0.25, 0.9, length(fwidth(vObj * uCellScale * 0.3)));
          vec3 vc = voronoi(vObj * uCellScale * 0.3 + 5.0);
          float coarse = uMicro * smoothstep(0.0, 0.3, vc.y - vc.x) * 0.5 - uPunct * smoothstep(0.2, 0.0, vc.x) * 0.6;
          float dents = (vnoise(vObj * 7.0) - 0.5) * 1.2 * uMicro;
          H = fine * lod + coarse * lodCoarse * (1.0 - lod * 0.5) * 2.2 + dents;
          float cellTint = (cellId - 0.5) * 0.14 * uMicro * lod;
          diffuseColor.rgb *= 1.0 + cellTint;
          diffuseColor.rgb *= mix(1.0, 0.8, (1.0 - smoothstep(0.0, 0.12, edge)) * uMicro * lod);
          vec4 bz = abs(vec4(vObj.z) - uBandZ);
          float bandD = min(min(bz.x, bz.y), min(bz.z, bz.w));
          band = uBands * exp(-pow(bandD / 0.035, 2.0)) * smoothstep(-0.3, 0.05, vObj.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, uMarginColor, band * 0.85);
        }
        diffuseColor.rgb *= mix(1.0, vAO, uAO);
        vec3 albedoDbg = diffuseColor.rgb;
      `)
      .replace('#include <roughnessmap_fragment>', /* glsl */`
        #include <roughnessmap_fragment>
        float roughVar = (vnoise(vObj * 16.0) - 0.5) * 0.3 + (vnoise(vObj * 55.0) - 0.5) * 0.12;
        roughnessFactor = clamp(roughnessFactor + (1.0 - smoothstep(0.0, 0.15, edge)) * 0.25 * uMicro - band * 0.15 + roughVar * uMicro, 0.05, 1.0);
      `)
      .replace('#include <lights_physical_fragment>', /* glsl */`
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoatRoughness = clamp(material.clearcoatRoughness + (vnoise(vObj * 9.0) - 0.4) * 0.25 * uMicro, 0.02, 1.0);
        #endif
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        #include <normal_fragment_maps>
        float hScaled = H * 0.0025 * uBump;
        normal = perturbNormal(-vViewPosition, normal, vec2(dFdx(hScaled), dFdy(hScaled)), faceDirection);
      `)
      .replace('#include <opaque_fragment>', /* glsl */`
        vec3 Lt = normalize(uTransLightDir);
        vec3 Vt = normalize(vViewPosition);
        float trans = pow(clamp(dot(Vt, -(Lt + normal * 0.35)), 0.0, 1.0), 3.0);
        trans *= uTransStrength * (uThin + band * 0.8) * mix(1.0, vAO, 0.7);
        outgoingLight += uTransColor * diffuseColor.rgb * trans * 4.0;
        #include <opaque_fragment>
      `)
      .replace('#include <dithering_fragment>', /* glsl */`
        #include <dithering_fragment>
        if (uDebug > 0.5 && uDebug < 1.5) gl_FragColor = vec4(albedoDbg, 1.0);
        if (uDebug > 1.5 && uDebug < 2.5) gl_FragColor = vec4(normal * 0.5 + 0.5, 1.0);
        if (uDebug > 2.5 && uDebug < 3.5) gl_FragColor = vec4(vec3(H * 0.4 + 0.5), 1.0);
        if (uDebug > 3.5 && uDebug < 4.5) gl_FragColor = vec4(vec3(vAO), 1.0);
        if (uDebug > 4.5) gl_FragColor = vec4(uTransColor * diffuseColor.rgb * trans * 4.0, 1.0);
      `);
  };
  return m;
}

export function shellMaterial(color, layers) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  m.userData.local = { uShellLen: { value: 0.012 }, uDensity: { value: 0.14 }, uLayers: { value: layers } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.local);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aShell;\nuniform float uShellLen, uLayers;\nvarying vec3 vObj;\nvarying float vShell;')
      .replace('#include <begin_vertex>', /* glsl */`
        #include <begin_vertex>
        vObj = position;
        vShell = aShell / uLayers;
        transformed += normal * vShell * uShellLen;
        transformed.z -= vShell * vShell * uShellLen * 1.6;
      `);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDensity;\nvarying vec3 vObj;\nvarying float vShell;\nfloat h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }')
      .replace('#include <alphatest_fragment>', /* glsl */`
        vec3 cell = vObj * 230.0;
        float n = h13(floor(cell));
        float r = length(fract(cell) - 0.5);
        if (n > uDensity || r > (1.0 - vShell) * 0.45) discard;
        diffuseColor.rgb *= 0.25 + vShell * 0.6;
      `);
  };
  return m;
}
