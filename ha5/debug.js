import * as THREE from 'three';
import { MAX_AGENTS } from './wasm.js';

const DEG = 180 / Math.PI;
const euler = new THREE.Euler();
const dir = new THREE.Vector3();

function slider(label, min, max, step, value) {
  const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value });
  const output = document.createElement('output');
  const row = document.createElement('label');
  row.append(label, input, output);
  return { row, input, output };
}

/**
 * Debug overlay, toggled with O. Shows the camera pose for planning camera
 * moves and tunes the fish school live. `settings` = { prey, predators, scale }.
 * onCountChange runs when prey or predators change; onShow runs when opened.
 */
export function createDebugPanel(camera, settings, { onCountChange, onShow, path }) {
  const root = document.createElement('div');
  root.id = 'debug';
  root.hidden = true;

  const pose = document.createElement('pre');
  const prey = slider('prey ', 0, MAX_AGENTS, 10, settings.prey);
  const predators = slider('predators ', 0, MAX_AGENTS, 1, settings.predators);
  const scale = slider('fish size ', 0.2, 3, 0.05, settings.scale);
  const load = Object.assign(document.createElement('input'), { type: 'file', accept: '.json' });
  load.addEventListener('change', async () => {
    if (load.files[0]) path.importJson(await load.files[0].text());
  });
  const loadRow = document.createElement('label');
  loadRow.append('path file ', load);
  root.append(pose, prey.row, predators.row, scale.row, loadRow);
  document.body.append(root);

  const show = (output, value) => { output.textContent = value; };
  show(prey.output, settings.prey);
  show(predators.output, settings.predators);
  show(scale.output, settings.scale.toFixed(2));

  prey.input.addEventListener('input', () => {
    settings.prey = +prey.input.value;
    show(prey.output, settings.prey);
  });
  prey.input.addEventListener('change', onCountChange);
  predators.input.addEventListener('input', () => {
    settings.predators = +predators.input.value;
    show(predators.output, settings.predators);
  });
  predators.input.addEventListener('change', onCountChange);
  scale.input.addEventListener('input', () => {
    settings.scale = +scale.input.value;
    show(scale.output, settings.scale.toFixed(2));
  });

  const fmt = v => v.toFixed(2).padStart(7);

  return {
    toggle() {
      root.hidden = !root.hidden;
      if (!root.hidden) onShow?.();
    },
    update() {
      if (root.hidden) return;
      const p = camera.position;
      euler.setFromQuaternion(camera.quaternion, 'YXZ');
      camera.getWorldDirection(dir);
      pose.textContent =
        `pos  x ${fmt(p.x)}  y ${fmt(p.y)}  z ${fmt(p.z)}\n` +
        `dir  x ${fmt(dir.x)}  y ${fmt(dir.y)}  z ${fmt(dir.z)}\n` +
        `yaw ${fmt(euler.y * DEG)}°  pitch ${fmt(euler.x * DEG)}°  roll ${fmt(euler.z * DEG)}°\n` +
        `path  ${path.status}  (K add · L play · X clear · E export)`;
    },
  };
}
