import * as THREE from 'three';

const STORAGE_KEY = 'ha5-camera-path';
const SECONDS_PER_SEGMENT = 4;

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function save(checkpoints) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checkpoints));
  } catch {
    // storage blocked: path lives until reload
  }
}

/**
 * Camera checkpoints. add() stores the current pose, play() flies through all
 * of them: Catmull-Rom spline for position, slerp for orientation.
 */
export function createCameraPath(camera) {
  let checkpoints = load();
  let curve = null;
  let quats = [];
  let playing = false;
  let elapsed = 0;

  return {
    get playing() {
      return playing;
    },
    get status() {
      return `${checkpoints.length} checkpoints${playing ? ' · playing' : ''}`;
    },
    add() {
      checkpoints.push({ p: camera.position.toArray(), q: camera.quaternion.toArray() });
      save(checkpoints);
    },
    clear() {
      checkpoints = [];
      save(checkpoints);
      playing = false;
    },
    play() {
      if (checkpoints.length < 2) return;
      curve = new THREE.CatmullRomCurve3(checkpoints.map(k => new THREE.Vector3(...k.p)));
      quats = checkpoints.map(k => new THREE.Quaternion(...k.q));
      elapsed = 0;
      playing = true;
    },
    stop() {
      playing = false;
    },
    exportJson() {
      const blob = new Blob([JSON.stringify({ checkpoints }, null, 2)], { type: 'application/json' });
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'camera-path.json' });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href));
    },
    importJson(text) {
      const list = JSON.parse(text).checkpoints;
      if (!Array.isArray(list) || !list.every(k => k.p?.length === 3 && k.q?.length === 4)) {
        throw new Error('not a camera path file');
      }
      checkpoints = list;
      save(checkpoints);
      playing = false;
    },
    async loadDefault() {
      try {
        const response = await fetch('camera-path.json');
        if (response.ok) this.importJson(await response.text());
      } catch (error) {
        console.error(error);
      }
    },
    update(dt) {
      if (!playing) return;
      elapsed += dt;
      const segments = checkpoints.length - 1;
      const u = Math.min(elapsed / (segments * SECONDS_PER_SEGMENT), 1);
      const x = u * segments;
      const i = Math.min(Math.floor(x), segments - 1);
      camera.position.copy(curve.getPoint(u));
      camera.quaternion.slerpQuaternions(quats[i], quats[i + 1], x - i);
      if (u === 1) playing = false;
    },
  };
}
