import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { addZigSchool, banking, fishCausticScale, fishSpeed } from './zig-demo.js';
import { waterUniforms, absorbChunk, flowChunk, createSnellSurface } from './water.js';
import { causticUniforms } from './caustics.js';
import { createSeabed } from './seabed.js';
import { plantUniforms } from './plants.js';
import { GodRaysPass } from './godrays.js';
import { createDebugPanel } from './debug.js';
import { createPerf } from './perf.js';
import { createCameraPath } from './camera-path.js';
import { createFollowCam } from './follow-cam.js';
import { createHelp } from './help.js';

const WATER_COLOR = 0x0e2a36;
export const TANK = new THREE.Vector3(60, 30, 40);
const SURFACE_Y = 105;
const SHADOW_INTERVAL = 3;
const MSAA_SAMPLES = 4;
const SNOW_FLOW_DISPLACE = 2.5;
const KEY_ABSORPTION = 'Digit1';
const KEY_SNELL = 'Digit2';
const KEY_FLOW = 'Digit5';
const KEY_TRANSLUCENCY = 'Digit6';
const KEY_SPORE = 'Digit7';

const scene = new THREE.Scene();
scene.background = new THREE.Color(WATER_COLOR);
scene.fog = new THREE.FogExp2(WATER_COLOR, 0.015);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 0, 55);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.shadowMap.autoUpdate = false;
document.body.appendChild(renderer.domElement);

// Unterwasser-Umgebung statt Landhimmel-HDRI: hell zur Oberflaeche, Wasserfarbe am Horizont, dunkel nach unten.
// Quelle: three.js PMREMGenerator.fromScene, https://threejs.org/docs/#api/en/extras/PMREMGenerator
const pmrem = new THREE.PMREMGenerator(renderer);
const environment = new THREE.Scene();
environment.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {
    water: { value: new THREE.Color(WATER_COLOR) },
    surface: { value: new THREE.Color(0.45, 0.75, 0.85) },
  },
  vertexShader: /* glsl */`
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 water;
    uniform vec3 surface;
    varying vec3 vDir;
    void main() {
      float y = normalize(vDir).y;
      vec3 color = mix(water, surface, smoothstep(0.0, 1.0, y)) * mix(1.0, 0.2, smoothstep(0.0, -0.7, y));
      gl_FragColor = vec4(color, 1.0);
    }`,
})));
scene.environment = pmrem.fromScene(environment, 0.04).texture;
pmrem.dispose();

// Quelle: three.js EffectComposer, https://threejs.org/docs/#examples/en/postprocessing/EffectComposer
// antialias wirkt nur ohne Composer; bei Pixel Ratio 2 kostet MSAA ~13 fps, dort aus.
// Quelle: three.js WebGLRenderTarget.samples, https://threejs.org/docs/#api/en/renderers/WebGLRenderTarget
const samples = renderer.getPixelRatio() < 2 ? MSAA_SAMPLES : 0;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples }));
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
// Quelle: three.js UnrealBloomPass, https://threejs.org/docs/#examples/en/postprocessing/UnrealBloomPass
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.4, 0.85));
// Quelle: three.js ShaderPass, https://threejs.org/docs/#examples/en/postprocessing/EffectComposer
const waterPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float time;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv + 0.0012 * vec2(
        sin(vUv.y * 23.0 + time * 1.3) + sin(vUv.y * 41.0 - time * 0.9),
        sin(vUv.x * 19.0 - time * 1.1) + sin(vUv.x * 37.0 + time * 0.7));
      gl_FragColor = texture2D(tDiffuse, uv);
    }`,
});
waterPass.name = 'water';
composer.addPass(waterPass);
// Quelle: three.js VignetteShader, https://github.com/mrdoob/three.js/blob/r160/examples/jsm/shaders/VignetteShader.js
const vignettePass = new ShaderPass(VignetteShader);
vignettePass.name = 'vignette';
composer.addPass(vignettePass);
composer.addPass(new OutputPass());

let postprocessing = true;
addEventListener('keydown', e => {
  if (e.code === 'KeyP') postprocessing = !postprocessing;
});

const controls = new PointerLockControls(camera, renderer.domElement);
renderer.domElement.addEventListener('click', () => controls.lock());

// Population counts come from sim.zig; only visual settings live here.
const fish = { scale: 1 };
const followCam = createFollowCam(camera);
createHelp();
const path = createCameraPath(camera);
const sigma = waterUniforms.uAbsorb.value;
const debug = createDebugPanel(camera, fish, {
  onShow: () => controls.unlock(),
  path,
  params: [
    ['absorb', 0, 1, 0.05, waterUniforms.uAbsorbStrength, 'value'],
    ['sigma R', 0, 0.4, 0.005, sigma, 'x'],
    ['sigma G', 0, 0.15, 0.002, sigma, 'y'],
    ['sigma B', 0, 0.05, 0.001, sigma, 'z'],
    ['depth range', 20, 200, 5, waterUniforms.uDepthRange, 'value'],
    ['flow', 0, 1.5, 0.05, waterUniforms.uFlowStrength, 'value'],
    ['flow scale', 0.01, 0.2, 0.005, waterUniforms.uFlowScale, 'value'],
    ['flow speed', 0, 0.5, 0.01, waterUniforms.uFlowSpeed, 'value'],
    ['bank gain', 0, 1, 0.01, banking, 'gain'],
    ['roll max', 0, 1, 0.01, banking, 'rollMax'],
    ['fish caustic', 1, 8, 0.1, fishCausticScale, 'value'],
    ['fish speed', 0, 1, 0.01, fishSpeed, 'value'],
    ['translucency', 0, 2, 0.05, plantUniforms.translucency, 'value'],
  ],
});
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'KeyO') debug.toggle();
  if (e.code === 'KeyK') path.add();
  if (e.code === 'KeyL') path.playing ? path.stop() : path.play();
  if (e.code === 'KeyX') path.clear();
  if (e.code === 'KeyE' && debug.open) path.exportJson();
});
path.loadDefault();

const SPEED = 15;
const keys = new Set();
addEventListener('keydown', e => keys.add(e.code));
addEventListener('keyup', e => keys.delete(e.code));
const axis = (pos, neg) => keys.has(pos) - keys.has(neg);

function moveCamera(dt) {
  controls.moveForward(axis('KeyW', 'KeyS') * SPEED * dt);
  controls.moveRight(axis('KeyD', 'KeyA') * SPEED * dt);
  camera.position.y += axis('Space', 'ShiftLeft') * SPEED * dt;
}

scene.add(new THREE.HemisphereLight(0x4a8ab0, 0x02121c, 0.5));
const sun = new THREE.DirectionalLight(0xcfeeff, 2.0);
sun.position.set(20, 60, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 200 });
sun.shadow.radius = 6;
sun.shadow.blurSamples = 16;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.3;
scene.add(sun);

const seabed = createSeabed(scene, -TANK.y / 2);
causticUniforms.causticSurfaceY.value = SURFACE_Y;
causticUniforms.causticSunDir.value.copy(sun.position).normalize();
waterUniforms.uSurfaceY.value = SURFACE_Y;
waterUniforms.uWaterColor.value.set(WATER_COLOR);
const surface = createSnellSurface(SURFACE_Y);
scene.add(surface);
const savedAbsorb = { value: 0 };
const savedFlow = { value: 0 };
const savedTranslucency = { value: 0 };
const swap = (uniform, saved) => { [uniform.value, saved.value] = [saved.value, uniform.value]; };
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === KEY_ABSORPTION) swap(waterUniforms.uAbsorbStrength, savedAbsorb);
  if (e.code === KEY_SNELL) surface.visible = !surface.visible;
  if (e.code === KEY_FLOW) swap(waterUniforms.uFlowMix, savedFlow);
  if (e.code === KEY_TRANSLUCENCY) swap(plantUniforms.translucency, savedTranslucency);
  if (e.code === KEY_SPORE) seabed.spores.visible = !seabed.spores.visible;
});
renderer.shadowMap.needsUpdate = true;

// Quelle: three.js Points + ShaderMaterial, https://threejs.org/docs/#api/en/objects/Points, https://threejs.org/docs/#api/en/materials/ShaderMaterial
const SNOW_COUNT = 4000;
const SNOW_BOX = 40;
const snowPositions = new Float32Array(SNOW_COUNT * 3).map(() => Math.random() * SNOW_BOX);
const snowGeometry = new THREE.BufferGeometry();
snowGeometry.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(snowGeometry, new THREE.ShaderMaterial({
  uniforms: {
    time: { value: 0 },
    box: { value: SNOW_BOX },
    drift: { value: new THREE.Vector3(0.15, -0.35, 0.1) },
    scale: { value: innerHeight * renderer.getPixelRatio() / 2 },
    flowDisplace: { value: SNOW_FLOW_DISPLACE },
    ...waterUniforms,
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  },
  fog: true,
  vertexShader: /* glsl */`
    #include <fog_pars_vertex>
    uniform float time;
    uniform float box;
    uniform vec3 drift;
    uniform float scale;
    uniform float flowDisplace;
    varying float vAlpha;
    varying vec3 vWorld;
    ${flowChunk}
    vec3 wrap(vec3 p) {
      vec3 halfBox = vec3(box * 0.5);
      return mod(p - cameraPosition + halfBox, box) + cameraPosition - halfBox;
    }
    void main() {
      vec3 p = wrap(position + time * drift);
      float edge = 1.0 - smoothstep(box * 0.3, box * 0.5, length(p - cameraPosition));
      p = wrap(p + waterFlow(p.xz) * uFlowMix * flowDisplace * edge);
      vWorld = p;
      vec4 mv = viewMatrix * vec4(p, 1.0);
      float dist = -mv.z;
      vAlpha = smoothstep(0.3, 4.0, dist) * (1.0 - smoothstep(box * 0.25, box * 0.5, length(p - cameraPosition)));
      gl_PointSize = 0.12 * scale / max(dist, 0.1);
      gl_Position = projectionMatrix * mv;
      vec4 mvPosition = mv;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    #include <fog_pars_fragment>
    varying float vAlpha;
    varying vec3 vWorld;
    ${absorbChunk}
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = (1.0 - smoothstep(0.1, 0.5, d)) * vAlpha * 0.25;
      gl_FragColor = vec4(waterAbsorb(vec3(0.2, 0.3, 0.34), vWorld), a);
      #include <fog_fragment>
    }`,
  transparent: true,
  depthWrite: false,
}));
snow.frustumCulled = false;
scene.add(snow);
composer.insertPass(new GodRaysPass(scene, camera, SURFACE_Y, [snow, seabed.bubbles, seabed.spores, surface]), 1);

// Quelle: Jimenez et al. (2016), Practical Real-Time Strategies for Accurate Indirect Occlusion, SIGGRAPH; three.js GTAOPass
const ambientOcclusion = new GTAOPass(scene, camera, innerWidth, innerHeight);
ambientOcclusion.updateGtaoMaterial({ radius: 2.5 });
ambientOcclusion.blendIntensity = 0.9;
const showAll = ambientOcclusion.overrideVisibility.bind(ambientOcclusion);
ambientOcclusion.overrideVisibility = () => {
  showAll();
  seabed.aoHidden.forEach(o => (o.visible = false));
};
composer.insertPass(ambientOcclusion, 1);

const perf = createPerf(renderer, { composer, toggles: { ...seabed.toggles, snow } });
window.perf = perf;

export const agents = [];

const clock = new THREE.Clock();
let frame = 0;
renderer.setAnimationLoop(() => {
  perf.begin();
  const dt = clock.getDelta();
  if (++frame % SHADOW_INTERVAL === 0) renderer.shadowMap.needsUpdate = true;
  agents.forEach(a => a.update?.(dt));
  if (path.playing) path.update(dt);
  else if (followCam.active) followCam.update(dt);
  else moveCamera(dt);
  debug.update();
  waterPass.uniforms.time.value = clock.elapsedTime;
  snow.material.uniforms.time.value = clock.elapsedTime;
  causticUniforms.causticTime.value = clock.elapsedTime;
  waterUniforms.uTime.value = clock.elapsedTime;
  seabed.update(clock.elapsedTime);
  if (postprocessing) composer.render(dt);
  else perf.time('scene', () => renderer.render(scene, camera));
  perf.end();
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  snow.material.uniforms.scale.value = innerHeight * renderer.getPixelRatio() / 2;
});

// Demo: agents whose simulation runs in the Zig wasm module.
addZigSchool(scene, agents, fish, followCam).catch(error => console.error(error));
