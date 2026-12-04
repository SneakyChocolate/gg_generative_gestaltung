// Quellen: Jos Stam (1996), Random Caustics: Natural Textures and Turbulent Water;
// Evan Wallace (2011), Rendering Realtime Caustics in WebGL, https://medium.com/@evanwallace/rendering-realtime-caustics-in-webgl-2a99a29a0b2c
// Voronoi (hash2, animierte Feature-Punkte, F2 - F1 als Kantenabstand) angelehnt an Inigo Quilez, https://iquilezles.org/articles/voronoilines/
import * as THREE from 'three';

// Eine Wasseroberflaeche fuer alle Lichteffekte: Boden-Caustics, God Rays und Snell's Window
// nutzen dasselbe Muster caustic() und dieselbe Sonnenrichtung.
export const causticUniforms = {
  causticTime: { value: 0 },
  causticSurfaceY: { value: 0 },
  causticSunDir: { value: new THREE.Vector3(0, 1, 0) },
};

// Mit der Tiefe verschmieren die Brennlinien (Sonnenscheibe, Streuung) und der Kontrast faellt,
// die mittlere Helligkeit bleibt: Caustics verteilen Licht nur um.
const CAUSTIC_EDGE = 0.4;
const CAUSTIC_EDGE_DEEP = 0.65;
const CAUSTIC_SOFT_DEPTH = 60.0;
const CAUSTIC_FLATTEN = 0.25;
const CAUSTIC_MEAN = 0.41;

export const causticChunk = /* glsl */`
uniform float causticTime;
uniform float causticSurfaceY;
uniform vec3 causticSunDir;

vec2 causticHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float causticEdge(vec2 p, float t) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = 0.5 + 0.5 * sin(t + 6.2831 * causticHash(n + g));
    float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; }
    else if (d < f2) f2 = d;
  }
  return f2 - f1;
}

float causticLayer(vec2 p, float t, float width) {
  p += 0.35 * sin(p.yx * 1.7 + t * 0.6);
  return pow(1.0 - smoothstep(0.0, width, causticEdge(p, t)), 3.0);
}

// Breitere Linie, gleicher Lichtfluss: Mittelwert waechst ~linear mit width, daher * EDGE / width.
float causticAt(vec2 xz, float depth) {
  float soft = 1.0 - exp(-depth / ${CAUSTIC_SOFT_DEPTH.toFixed(2)});
  float width = mix(${CAUSTIC_EDGE.toFixed(2)}, ${CAUSTIC_EDGE_DEEP.toFixed(2)}, soft);
  float a = causticLayer(xz * 0.22, causticTime * 0.55, width);
  float b = causticLayer(mat2(0.8, -0.6, 0.6, 0.8) * xz * 0.31 + 17.3, causticTime * -0.8, width);
  float c = (0.5 * (a + b) + a * b) * ${CAUSTIC_EDGE.toFixed(2)} / width;
  return mix(c, ${CAUSTIC_MEAN.toFixed(2)}, soft * ${CAUSTIC_FLATTEN.toFixed(2)});
}

float caustic(vec2 xz) {
  return causticAt(xz, 0.0);
}

// Punkt der Oberflaeche, von dem das Sonnenlicht zu world gebrochen wird.
vec2 causticSurfacePoint(vec3 world) {
  return world.xz + causticSunDir.xz / causticSunDir.y * (causticSurfaceY - world.y);
}
`;

const fragmentFunctions = causticChunk + /* glsl */`
uniform float causticStrength;
uniform float causticScale;
uniform float causticWrap;
varying vec3 vCausticWorld;
`;

// scale: Musterdichte, Fische brauchen feinere Zellen als der Boden (T13).
// wrap: 1 = Licht unabhaengig von der Normalen, fuer senkrechte, durchscheinende Pflanzenblaetter.
export function addCaustics(material, strength, scale = { value: 1 }, wrap = 0) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    shader.uniforms.causticScale = scale;
    shader.uniforms.causticTime = causticUniforms.causticTime;
    shader.uniforms.causticSurfaceY = causticUniforms.causticSurfaceY;
    shader.uniforms.causticSunDir = causticUniforms.causticSunDir;
    shader.uniforms.causticStrength = typeof strength === 'object' ? strength : { value: strength };
    shader.uniforms.causticWrap = { value: wrap };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCausticWorld;')
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vec4 causticWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          causticWorld = instanceMatrix * causticWorld;
        #endif
        vCausticWorld = (modelMatrix * causticWorld).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + fragmentFunctions)
      .replace('#include <opaque_fragment>', /* glsl */`
        float causticUp = clamp(mix(dot((vec4(normal, 0.0) * viewMatrix).xyz, causticSunDir), 1.0, causticWrap), 0.0, 1.0);
        float causticDepth = max(causticSurfaceY - vCausticWorld.y, 0.0);
        outgoingLight += vec3(0.4, 0.7, 0.85) * causticAt(causticSurfacePoint(vCausticWorld) * causticScale, causticDepth) * causticUp * causticStrength * exp(-causticDepth * 0.015);
        #include <opaque_fragment>`);
  };
}
