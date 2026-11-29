import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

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

export const agents = [];

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  agents.forEach(a => a.update?.(dt));
  controls.update();
  renderer.render(scene, camera);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
