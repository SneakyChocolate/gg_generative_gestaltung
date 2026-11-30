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

float causticLayer(vec2 p, float t) {
  p += 0.35 * sin(p.yx * 1.7 + t * 0.6);
  return pow(1.0 - smoothstep(0.0, 0.4, causticEdge(p, t)), 3.0);
}

float caustic(vec2 xz) {
  float a = causticLayer(xz * 0.22, causticTime * 0.55);
  float b = causticLayer(mat2(0.8, -0.6, 0.6, 0.8) * xz * 0.31 + 17.3, causticTime * -0.8);
  return 0.5 * (a + b) + a * b;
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
    shader.uniforms.causticStrength = { value: strength };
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
        outgoingLight += vec3(0.4, 0.7, 0.85) * caustic(causticSurfacePoint(vCausticWorld) * causticScale) * causticUp * causticStrength * exp(-max(causticSurfaceY - vCausticWorld.y, 0.0) * 0.015);
        #include <opaque_fragment>`);
  };
}
