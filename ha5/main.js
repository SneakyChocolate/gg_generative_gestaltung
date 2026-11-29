import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { addZigSchool } from './zig-demo.js';

const WATER_COLOR = 0x0a4a6e;
export const TANK = new THREE.Vector3(60, 30, 40);

const scene = new THREE.Scene();
scene.background = new THREE.Color(WATER_COLOR);
scene.fog = new THREE.FogExp2(WATER_COLOR, 0.02);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 0, 55);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new PointerLockControls(camera, renderer.domElement);
renderer.domElement.addEventListener('click', () => controls.lock());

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

scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x0a2a3e, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(10, 40, 10);
scene.add(sun);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -TANK.y / 2;
scene.add(floor);

const reference = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xff5533 })
);
reference.position.set(0, -TANK.y / 2 + 2.5, 0);
scene.add(reference);

export const agents = [];

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  agents.forEach(a => a.update?.(dt));
  moveCamera(dt);
  renderer.render(scene, camera);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Demo: agents whose simulation runs in the Zig wasm module.
addZigSchool(scene, agents, 64, TANK).catch(error => console.error(error));
