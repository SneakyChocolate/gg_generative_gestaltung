// Quellen: Kenny Mitchell (2007), Volumetric Light Scattering as a Post-Process, GPU Gems 3 Kap. 13,
// https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
// Aufbau als eigener Pass angelehnt an three.js webgl_postprocessing_godrays / GodRaysShader.js (r160),
// https://github.com/mrdoob/three.js/blob/r160/examples/webgl_postprocessing_godrays.html
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { causticUniforms, causticChunk } from './caustics.js';
import { waterUniforms, absorbChunk } from './water.js';

const SAMPLES = 64;
// Strahlenpuffer wird nach dem Scatter separabel weichgezeichnet (Radius in Texeln des Puffers).
const BLUR_RADIUS = 4;
const BLUR_SIGMA = 2.0;

const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const scatterShader = {
  uniforms: {
    tOcclusion: { value: null },
    lightUv: { value: new THREE.Vector2() },
    march: { value: 1 },
    density: { value: 0.9 },
    decay: { value: 0.97 },
    exposure: { value: 1.0 },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tOcclusion;
    uniform vec2 lightUv;
    uniform float march;
    uniform float density;
    uniform float decay;
    uniform float exposure;
    varying vec2 vUv;
    // Quelle: Jorge Jimenez (2014), Next Generation Post Processing in Call of Duty: Advanced Warfare, SIGGRAPH,
    // http://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare
    float interleavedGradientNoise(vec2 pixel) {
      return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
    }
    void main() {
      vec2 delta = (vUv - lightUv) * march * density / float(${SAMPLES});
      vec2 uv = vUv + delta * interleavedGradientNoise(gl_FragCoord.xy);
      float illumination = 1.0;
      vec3 color = vec3(0.0);
      float visibleWeight = 0.0;
      for (int i = 0; i < ${SAMPLES}; i++) {
        uv -= delta;
        if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
          color += texture2D(tOcclusion, uv).rgb * illumination;
          visibleWeight += illumination;
        }
        illumination *= decay;
      }
      // Mittel ueber die sichtbaren Samples statt Summe: sonst werden die Strahlen staerker,
      // sobald die Oberflaeche beim Hochschauen mehr Bildflaeche einnimmt.
      float fullWeight = (1.0 - pow(decay, float(${SAMPLES}))) / max(1.0 - decay, 1e-5);
      gl_FragColor = vec4(color / max(visibleWeight, 0.5 * fullWeight) * exposure, 1.0);
    }`,
};

// Separabler Gauß (erst horizontal, dann vertikal). Quelle: Daniel Rákos (2010), Efficient Gaussian blur with linear sampling,
// https://www.rastergrid.com/blog/2010/09/efficient-gaussian-blur-with-linear-sampling/
const blurShader = {
  uniforms: {
    tInput: { value: null },
    texelStep: { value: new THREE.Vector2() },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tInput;
    uniform vec2 texelStep;
    varying vec2 vUv;
    void main() {
      vec3 sum = vec3(0.0);
      float total = 0.0;
      for (int i = -${BLUR_RADIUS}; i <= ${BLUR_RADIUS}; i++) {
        float w = exp(-float(i * i) / ${(2 * BLUR_SIGMA * BLUR_SIGMA).toFixed(2)});
        sum += texture2D(tInput, vUv + texelStep * float(i)).rgb * w;
        total += w;
      }
      gl_FragColor = vec4(sum / total, 1.0);
    }`,
};

const blendShader = {
  uniforms: {
    tDiffuse: { value: null },
    tRays: { value: null },
    tDepth: { value: null },
    rayColor: { value: new THREE.Color(0xffffff) },
    intensity: { value: 1.0 },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 500 },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform sampler2D tRays;
    uniform sampler2D tDepth;
    uniform vec3 rayColor;
    uniform float intensity;
    uniform float cameraNear;
    uniform float cameraFar;
    varying vec2 vUv;
    float viewDistance(float depth) {
      float z = depth * 2.0 - 1.0;
      return (2.0 * cameraNear * cameraFar) / (cameraFar + cameraNear - z * (cameraFar - cameraNear));
    }
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      // Strahlen erst hinter der nahen Szene sichtbar, sonst wirken sie wie ein Filter vor der Linse.
      float dist = viewDistance(texture2D(tDepth, vUv).x);
      float depthFade = smoothstep(20.0, 90.0, dist);
      vec3 rays = texture2D(tRays, vUv).rgb * rayColor * intensity * depthFade;
      gl_FragColor = vec4(texel.rgb + rays, texel.a);
    }`,
};

const MAX_LIGHT_RADIUS = 1.2;
// Gleiches Muster wie die Boden-Caustics, nur gröber: die Kanten waeren bei 1/4 Aufloesung zu duenn fuer Strahlen.
const BEAM_SCALE = 0.35;
const BEAM_GAIN = 1.6;

// Bildschirmfuellende Lichtquelle: statt einer echten Ebene an der Oberflaeche wird der
// Schnittpunkt des Blickstrahls mit y = surfaceY analytisch berechnet. So ist das Lichtfeld
// auch vorhanden, wenn die Oberflaeche ausserhalb des Blickfelds liegt.
const sourceShader = {
  uniforms: {
    ...waterUniforms,
    causticTime: causticUniforms.causticTime,
    causticSurfaceY: causticUniforms.causticSurfaceY,
    causticSunDir: causticUniforms.causticSunDir,
    projectionInverse: { value: new THREE.Matrix4() },
    cameraWorld: { value: new THREE.Matrix4() },
    cameraPos: { value: new THREE.Vector3() },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    varying vec2 vUv;
    uniform mat4 projectionInverse;
    uniform mat4 cameraWorld;
    uniform vec3 cameraPos;
    const float BEAM_SCALE = ${BEAM_SCALE.toFixed(2)};
    const float BEAM_GAIN = ${BEAM_GAIN.toFixed(2)};
    ${absorbChunk}
    ${causticChunk}
    void main() {
      vec4 clip = vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
      vec4 view = projectionInverse * clip;
      vec3 dir = normalize((cameraWorld * vec4(view.xyz / view.w, 0.0)).xyz);
      float depth = max(causticSurfaceY - cameraPos.y, 0.0);
      float t = min(depth / max(abs(dir.y), 0.15), 200.0);
      // Abwaerts gerichtete Strahlen nutzen den Rueckweg nach oben, damit auch dort Licht ankommt.
      // Breiter Uebergang am Horizont, sonst wischt das Muster in einem schmalen Band ueber 400 Einheiten.
      float side = smoothstep(-0.15, 0.15, dir.y) * 2.0 - 1.0;
      vec2 p = cameraPos.xz + dir.xz * side * t;
      float spots = BEAM_GAIN * caustic(p * BEAM_SCALE);
      gl_FragColor = vec4(spots * pathTransmission(depth), 1.0);
    }`,
};

export class GodRaysPass extends Pass {
  constructor(scene, camera, surfaceY, hidden, strength = 0.02, resolution = 0.5) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.hidden = hidden;
    this.strength = strength;
    this.resolution = resolution;
    this.surfaceY = surfaceY;

    this.occlusionTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.occlusionTarget.depthTexture = new THREE.DepthTexture(1, 1);
    this.raysTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.blurTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.blackMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });

    this.source = new FullScreenQuad(new THREE.ShaderMaterial({ ...sourceShader, depthTest: false, depthWrite: false }));

    this.scatter = new FullScreenQuad(new THREE.ShaderMaterial(scatterShader));
    this.scatter.material.uniforms.tOcclusion.value = this.occlusionTarget.texture;
    this.blur = new FullScreenQuad(new THREE.ShaderMaterial(blurShader));
    this.blend = new FullScreenQuad(new THREE.ShaderMaterial(blendShader));
    this.blend.material.uniforms.tRays.value = this.raysTarget.texture;
    this.blend.material.uniforms.tDepth.value = this.occlusionTarget.depthTexture;

    this.view = new THREE.Vector3();
  }

  setSize(width, height) {
    const w = Math.max(1, Math.round(width * this.resolution));
    const h = Math.max(1, Math.round(height * this.resolution));
    this.occlusionTarget.setSize(w, h);
    this.raysTarget.setSize(w, h);
    this.blurTarget.setSize(w, h);
  }

  blurPass(renderer, source, target, dx, dy) {
    const { width, height } = source;
    const uniforms = this.blur.material.uniforms;
    uniforms.tInput.value = source.texture;
    uniforms.texelStep.value.set(dx / width, dy / height);
    renderer.setRenderTarget(target);
    this.blur.render(renderer);
  }

  updateLight() {
    const camera = this.camera;
    camera.updateMatrixWorld();
    const source = this.source.material.uniforms;
    source.projectionInverse.value.copy(camera.projectionMatrixInverse);
    source.cameraWorld.value.copy(camera.matrixWorld);
    source.cameraPos.value.copy(camera.position);
    this.blend.material.uniforms.cameraNear.value = camera.near;
    this.blend.material.uniforms.cameraFar.value = camera.far;
    // Sonne als Punkt im Unendlichen: projizierte Richtung aus dem View-Space. Statt die Richtung zu
    // normieren (Springt beim Kreuzen der Blickachse um 180 Grad) wird ein stetig saettigender Offset
    // verwendet. |depth| haelt den Wert auch beim Wechsel vor/hinter der Kamera kontinuierlich.
    this.view.copy(causticUniforms.causticSunDir.value).transformDirection(camera.matrixWorldInverse);
    const e = camera.projectionMatrix.elements;
    const depth = Math.abs(this.view.z);
    const sx = this.view.x * e[0] / (depth + 0.5);
    const sy = this.view.y * e[5] / (depth + 0.5);
    const planar = Math.hypot(sx, sy);
    const scale = MAX_LIGHT_RADIUS / (MAX_LIGHT_RADIUS + planar);
    const uniforms = this.scatter.material.uniforms;
    uniforms.lightUv.value.set(0.5 + sx * scale, 0.5 + sy * scale);
    uniforms.march.value = 1;
    this.blend.material.uniforms.intensity.value = this.strength;
  }

  render(renderer, writeBuffer, readBuffer) {
    this.updateLight();
    const visible = this.blend.material.uniforms.intensity.value > 0;

    if (visible) {
      const { background, fog } = this.scene;
      const autoClear = renderer.autoClear;
      const wasVisible = this.hidden.map(o => o.visible);
      this.hidden.forEach(o => (o.visible = false));
      // Eigene Occluder (userData.occluder) behalten Wedeln und Strömung, sonst stehen die Silhouetten still.
      const swapped = [];
      this.scene.traverseVisible(o => {
        if (!o.isMesh) return;
        swapped.push(o, o.material);
        o.material = o.userData.occluder ?? this.blackMaterial;
      });
      this.scene.background = null;
      this.scene.fog = null;
      renderer.autoClear = false;
      renderer.setRenderTarget(this.occlusionTarget);
      renderer.clear();
      this.source.render(renderer);
      renderer.render(this.scene, this.camera);
      renderer.autoClear = autoClear;
      this.scene.background = background;
      this.scene.fog = fog;
      for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
      this.hidden.forEach((o, i) => (o.visible = wasVisible[i]));

      renderer.setRenderTarget(this.raysTarget);
      this.scatter.render(renderer);
      this.blurPass(renderer, this.raysTarget, this.blurTarget, 1, 0);
      this.blurPass(renderer, this.blurTarget, this.raysTarget, 0, 1);
    }

    this.blend.material.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.blend.render(renderer);
  }

  dispose() {
    this.occlusionTarget.depthTexture.dispose();
    this.occlusionTarget.dispose();
    this.raysTarget.dispose();
    this.blurTarget.dispose();
    this.blackMaterial.dispose();
    this.source.dispose();
    this.scatter.dispose();
    this.blur.dispose();
    this.blend.dispose();
  }
}
