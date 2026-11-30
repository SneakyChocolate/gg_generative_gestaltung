// Gemeinsame Wasserwerte und GLSL-Chunks (Integrationsvertrag, material/06-tickets-erweiterungen.md).
import * as THREE from 'three';
import { causticUniforms, causticChunk } from './caustics.js';

// sigma_B passend zur Wasserfarbe 0x0e2a36 (Kuestenwasser, G/B ~ 0.62): was nach ~90 Einheiten uebrig bleibt,
// hat denselben Farbton wie das Streulicht. Mit 0.006 (Hochsee) wurden Strahlen und Fenster koenigsblau.
const ABSORB_SIGMA = new THREE.Vector3(0.06, 0.018, 0.013);
const ABSORB_STRENGTH = 1;
const ABSORB_DEPTH_RANGE = 100;
const FLOW_SCALE = 0.05;
const FLOW_SPEED = 0.1;
const FLOW_STRENGTH = 0.35;
const SKY_COLOR = new THREE.Color(1.0, 0.96, 0.88).multiplyScalar(0.4);
const SURFACE_WAVE = 0.2;
const SURFACE_WAVE_COUNT = 12;
const SURFACE_WAVE_K0 = 0.8;
const SURFACE_WAVE_LACUNARITY = 1.25;
const SURFACE_WAVE_GAIN = 0.92;
const DEEP_REFLECTION = 0.55;
const WINDOW_CAUSTIC = 0.35;

export const waterUniforms = {
  uTime: { value: 0 },
  uAbsorb: { value: ABSORB_SIGMA },
  uAbsorbStrength: { value: ABSORB_STRENGTH },
  uDepthRange: { value: ABSORB_DEPTH_RANGE },
  uSurfaceY: { value: 0 },
  uWaterColor: { value: new THREE.Color() },
  uFlowScale: { value: FLOW_SCALE },
  uFlowSpeed: { value: FLOW_SPEED },
  uFlowStrength: { value: FLOW_STRENGTH },
  uFlowMix: { value: 1 },
};

// T11 – Quellen: Jensen & Christensen (1998), Efficient Simulation of Light Transport in Scenes with
// Participating Media using Photon Maps, SIGGRAPH; Preetham, Shirley, Smits (1999), A Practical Analytic Model
// for Daylight, SIGGRAPH. Beer-Lambert: T(d) = exp(-sigma * d) pro Farbkanal.
export const absorbChunk = /* glsl */`
uniform vec3 uAbsorb;
uniform float uAbsorbStrength;
uniform float uDepthRange;
uniform float uSurfaceY;
uniform vec3 uWaterColor;

// Beer-Lambert ueber die volle Weglaenge. Fuer Licht, das von der Oberflaeche kommt: es durchquert
// die ganze Wassersaeule, der Tiefenfaktor der Objekte gilt dafuer nicht.
vec3 pathTransmission(float dist) {
  return mix(vec3(1.0), exp(-uAbsorb * dist), uAbsorbStrength);
}

vec3 transmission(float dist, float worldY) {
  float depthFactor = 1.0 - smoothstep(uSurfaceY - uDepthRange, uSurfaceY, worldY);
  return pathTransmission(dist * depthFactor);
}

// Was verschluckt wird, ersetzt das Streulicht des Wassers: Fernes laeuft in die Wasserfarbe
// (wie Fog und Hintergrund) statt nach Schwarz.
vec3 inscatter(vec3 color, vec3 t) {
  return color * t + uWaterColor * (1.0 - t);
}

vec3 absorb(vec3 color, float dist, float worldY) {
  return inscatter(color, transmission(dist, worldY));
}

// Mittlere Hoehe des Sichtstrahls, damit die Wassersaeule zwischen Kamera und Fragment zaehlt.
vec3 waterTransmission(vec3 worldPos) {
  return transmission(distance(cameraPosition, worldPos), 0.5 * (worldPos.y + cameraPosition.y));
}

vec3 waterAbsorb(vec3 color, vec3 worldPos) {
  return absorb(color, distance(cameraPosition, worldPos), 0.5 * (worldPos.y + cameraPosition.y));
}
`;

// T16 – Quellen: Bridson, Hourihan, Nordenstam (2007), Curl-Noise for Procedural Fluid Flow, SIGGRAPH;
// Stam (1999), Stable Fluids, SIGGRAPH. Simplex-Noise: Ian McEwan, Stefan Gustavson, Ashima Arts (2011),
// webgl-noise, MIT-Lizenz, https://github.com/ashima/webgl-noise/blob/master/src/noise3D.glsl
export const flowChunk = /* glsl */`
uniform float uTime;
uniform float uFlowScale;
uniform float uFlowSpeed;
uniform float uFlowStrength;
uniform float uFlowMix;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

// Curl des Skalarfelds psi in der x-z-Ebene: divergenzfrei, Partikel klumpen nicht.
vec3 waterFlow(vec2 xz) {
  const float e = 0.01;
  vec2 q = xz * uFlowScale;
  float t = uTime * uFlowSpeed;
  float dPsiDz = snoise(vec3(q.x, q.y + e, t)) - snoise(vec3(q.x, q.y - e, t));
  float dPsiDx = snoise(vec3(q.x + e, q.y, t)) - snoise(vec3(q.x - e, q.y, t));
  return vec3(dPsiDz, 0.0, -dPsiDx) / (2.0 * e) * uFlowStrength;
}
`;

// Haengt sich in die onBeforeCompile-Kette; Reihenfolge laut Vertrag: nach Caustics, vor Rim Light.
export function addAbsorption(material) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    Object.assign(shader.uniforms, waterUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;')
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vec4 waterWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          waterWorld = instanceMatrix * waterWorld;
        #endif
        vWaterWorld = (modelMatrix * waterWorld).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;\n' + absorbChunk)
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight = waterAbsorb(outgoingLight, vWaterWorld);
        #include <opaque_fragment>`);
  };
}

// T12 – Quellen: Tessendorf (2001), Simulating Ocean Water, SIGGRAPH Course Notes; Snellius-Brechung
// Wasser (1.33) -> Luft (1.0); Fresnel nach Schlick (1994), An Inexpensive BRDF Model for Physically-based Rendering.
// Schlick vom dichteren Medium aus mit dem Winkel auf der Luftseite: R steigt zum Grenzwinkel stetig auf 1,
// das Fenster dunkelt also zum Rand hin ab statt hart abzubrechen. Jenseits des Grenzwinkels: Totalreflexion.
export function createSnellSurface(surfaceY) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShaderMaterial({
    uniforms: {
      ...waterUniforms,
      skyColor: { value: SKY_COLOR },
      waveStrength: { value: SURFACE_WAVE },
      deepReflection: { value: DEEP_REFLECTION },
      windowCaustic: { value: WINDOW_CAUSTIC },
      causticTime: causticUniforms.causticTime,
      causticSurfaceY: causticUniforms.causticSurfaceY,
      causticSunDir: causticUniforms.causticSunDir,
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    },
    fog: true,
    vertexShader: /* glsl */`
      #include <fog_pars_vertex>
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform vec3 skyColor;
      uniform float waveStrength;
      uniform float deepReflection;
      uniform float windowCaustic;
      varying vec3 vWorld;
      #include <fog_pars_fragment>
      ${absorbChunk}
      ${causticChunk}
      const float ETA = 1.333;
      const float F0 = 0.0201;
      void main() {
        vec2 p = vWorld.xz;
        float t = uTime;
        float dist = distance(cameraPosition, vWorld);
        float farBlur = smoothstep(60.0, 220.0, dist);
        vec2 slope = vec2(0.0);
        float px = length(fwidth(p));
        for (int i = 0; i < ${SURFACE_WAVE_COUNT}; i++) {
          float k = ${SURFACE_WAVE_K0.toFixed(3)} * pow(${SURFACE_WAVE_LACUNARITY.toFixed(3)}, float(i));
          float angle = float(i) * 2.39996 + 0.4;
          vec2 dir = vec2(cos(angle), sin(angle));
          // Quelle: Tiefwasser-Dispersion omega = sqrt(g k), Tessendorf (2001)
          float phase = k * dot(dir, p) - sqrt(9.81 * k) * t + float(i) * 1.7;
          float antiAlias = 1.0 - smoothstep(1.0, 2.5, k * px);
          slope += dir * pow(${SURFACE_WAVE_GAIN.toFixed(3)}, float(i)) * cos(phase) * antiAlias;
        }
        slope /= ${Math.sqrt((1 - SURFACE_WAVE_GAIN ** (2 * SURFACE_WAVE_COUNT)) / (1 - SURFACE_WAVE_GAIN ** 2)).toFixed(3)};
        // Weit weg ebnet die Oberflaeche aus: weiche Kante statt harter Wellen/Snell-Fenster.
        slope *= 1.0 - 0.8 * farBlur;
        vec3 n = normalize(vec3(slope.x * waveStrength, -1.0, slope.y * waveStrength));
        vec3 toEye = normalize(cameraPosition - vWorld);
        float cosTheta = clamp(dot(toEye, n), 0.0, 1.0);
        float sinT2 = ETA * ETA * (1.0 - cosTheta * cosTheta);
        float cosT = sqrt(max(1.0 - sinT2, 0.0));
        float fresnel = sinT2 >= 1.0 ? 1.0 : F0 + (1.0 - F0) * pow(1.0 - cosT, 5.0);
        vec3 deep = uWaterColor * mix(deepReflection, 1.0, smoothstep(0.0, 250.0, dist));
        // causticAt mit Tiefe verschmiert die Brennlinien und nimmt Kontrast raus.
        vec3 sky = skyColor * (1.0 + windowCaustic * causticAt(p, dist));
        gl_FragColor = vec4(inscatter(mix(sky, deep, fresnel), pathTransmission(dist)), 1.0);
        #include <fog_fragment>
      }`,
  }));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = surfaceY;
  return mesh;
}
