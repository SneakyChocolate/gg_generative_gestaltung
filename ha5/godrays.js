// Quellen: Kenny Mitchell (2007), Volumetric Light Scattering as a Post-Process, GPU Gems 3 Kap. 13,
// https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
// Aufbau als eigener Pass angelehnt an three.js webgl_postprocessing_godrays / GodRaysShader.js (r160),
// https://github.com/mrdoob/three.js/blob/r160/examples/webgl_postprocessing_godrays.html
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { causticUniforms } from './caustics.js';

const SAMPLES = 64;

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
    density: { value: 0.9 },
    decay: { value: 0.97 },
    weight: { value: 0.04 },
    exposure: { value: 1.0 },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tOcclusion;
    uniform vec2 lightUv;
    uniform float density;
    uniform float decay;
    uniform float weight;
    uniform float exposure;
    varying vec2 vUv;
    void main() {
      vec2 delta = (vUv - lightUv) * density / float(${SAMPLES});
      vec2 uv = vUv + delta * fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453);
      float illumination = 1.0;
      vec3 color = vec3(0.0);
      for (int i = 0; i < ${SAMPLES}; i++) {
        uv -= delta;
        if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0)
          color += texture2D(tOcclusion, uv).rgb * illumination * weight;
        illumination *= decay;
      }
      gl_FragColor = vec4(color * exposure, 1.0);
    }`,
};

const blendShader = {
  uniforms: {
    tDiffuse: { value: null },
    tRays: { value: null },
    rayColor: { value: new THREE.Color(0x9fdcff) },
    intensity: { value: 1.0 },
  },
  vertexShader,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform sampler2D tRays;
    uniform vec3 rayColor;
    uniform float intensity;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      gl_FragColor = vec4(texel.rgb + texture2D(tRays, vUv).rgb * rayColor * intensity, texel.a);
    }`,
};

const surfaceShader = {
  uniforms: {
    causticTime: causticUniforms.causticTime,
  },
  vertexShader: /* glsl */`
    varying vec3 vWorld;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: /* glsl */`
    uniform float causticTime;
    varying vec3 vWorld;
    void main() {
      vec2 p = vWorld.xz;
      float t = causticTime;
      float n = sin(p.x * 0.31 + t * 0.4) * sin(p.y * 0.27 - t * 0.3) + 0.6 * sin((p.x - p.y) * 0.53 + t * 0.7);
      float spots = smoothstep(0.35, 1.1, n);
      float d = distance(vWorld, cameraPosition) * 0.008;
      gl_FragColor = vec4(vec3(spots * exp(-d * d)), 1.0);
    }`,
};

export class GodRaysPass extends Pass {
  constructor(scene, camera, surfaceY, hidden, strength = 1.0, resolution = 0.25) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.hidden = hidden;
    this.strength = strength;
    this.resolution = resolution;
    this.surfaceY = surfaceY;

    this.occlusionTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.raysTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.blackMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });

    this.lightScene = new THREE.Scene();
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShaderMaterial(surfaceShader));
    surface.rotation.x = Math.PI / 2;
    surface.position.y = surfaceY;
    this.lightScene.add(surface);

    this.scatter = new FullScreenQuad(new THREE.ShaderMaterial(scatterShader));
    this.scatter.material.uniforms.tOcclusion.value = this.occlusionTarget.texture;
    this.blend = new FullScreenQuad(new THREE.ShaderMaterial(blendShader));
    this.blend.material.uniforms.tRays.value = this.raysTarget.texture;

    this.forward = new THREE.Vector3();
    this.light = new THREE.Vector3();
  }

  setSize(width, height) {
    const w = Math.max(1, Math.round(width * this.resolution));
    const h = Math.max(1, Math.round(height * this.resolution));
    this.occlusionTarget.setSize(w, h);
    this.raysTarget.setSize(w, h);
  }

  updateLight() {
    const camera = this.camera;
    camera.getWorldDirection(this.forward);
    const horizontal = Math.hypot(this.forward.x, this.forward.z) || 1;
    this.light.set(this.forward.x / horizontal * 30, 0, this.forward.z / horizontal * 30).add(camera.position);
    this.light.y = camera.position.y + 45;
    const facing = this.forward.dot(this.light.clone().sub(camera.position).normalize());
    this.light.project(camera);
    this.scatter.material.uniforms.lightUv.value.set(this.light.x * 0.5 + 0.5, this.light.y * 0.5 + 0.5);
    this.blend.material.uniforms.intensity.value = this.strength * THREE.MathUtils.smoothstep(facing, 0.0, 0.35);
  }

  render(renderer, writeBuffer, readBuffer) {
    this.updateLight();
    const visible = this.blend.material.uniforms.intensity.value > 0;

    if (visible) {
      const { background, fog, overrideMaterial } = this.scene;
      const autoClear = renderer.autoClear;
      const wasVisible = this.hidden.map(o => o.visible);
      this.hidden.forEach(o => (o.visible = false));
      this.scene.background = null;
      this.scene.fog = null;
      this.scene.overrideMaterial = this.blackMaterial;
      renderer.autoClear = false;
      renderer.setRenderTarget(this.occlusionTarget);
      renderer.clear();
      renderer.render(this.lightScene, this.camera);
      renderer.render(this.scene, this.camera);
      renderer.autoClear = autoClear;
      this.scene.background = background;
      this.scene.fog = fog;
      this.scene.overrideMaterial = overrideMaterial;
      this.hidden.forEach((o, i) => (o.visible = wasVisible[i]));

      renderer.setRenderTarget(this.raysTarget);
      this.scatter.render(renderer);
    }

    this.blend.material.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.blend.render(renderer);
  }

  dispose() {
    this.occlusionTarget.dispose();
    this.raysTarget.dispose();
    this.blackMaterial.dispose();
    this.scatter.dispose();
    this.blend.dispose();
  }
}
