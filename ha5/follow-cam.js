import * as THREE from 'three';

const KEY_TOGGLE = 'KeyC';
const KEY_VIEW = 'KeyV';
const KEY_NEXT = 'KeyN';
const DEFAULT_FOV = 60;
const MIN_FOV = 20;
const MAX_FOV = 100;
const MIN_DISTANCE = 0.5;
const MAX_DISTANCE = 30;
const ZOOM_SPEED = 0.001;
const SMOOTHING = 6;

/**
 * Follow-fish camera. The simulation fills id/position/direction/size each
 * frame; update() places the camera. C toggles, V first/third person,
 * N next fish, mouse wheel zooms (distance in third person, fov in first).
 */
export function createFollowCam(camera) {
  const follow = {
    active: false,
    firstPerson: false,
    id: -1,
    advance: false,
    position: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, 1),
    size: 1,
    update,
  };
  let distance = 4;
  const smoothDirection = new THREE.Vector3(0, 0, 1);
  const target = new THREE.Vector3();
  const look = new THREE.Vector3();
  const lookMatrix = new THREE.Matrix4();
  const lookQuaternion = new THREE.Quaternion();

  function setFov(fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  addEventListener('keydown', e => {
    if (e.repeat) return;
    if (e.code === KEY_TOGGLE) {
      follow.active = !follow.active;
      smoothDirection.copy(follow.direction);
      if (!follow.active) setFov(DEFAULT_FOV);
    }
    if (e.code === KEY_VIEW && follow.active) {
      follow.firstPerson = !follow.firstPerson;
      setFov(DEFAULT_FOV);
    }
    if (e.code === KEY_NEXT) follow.advance = true;
  });

  addEventListener('wheel', e => {
    if (!follow.active) return;
    const factor = Math.exp(e.deltaY * ZOOM_SPEED);
    if (follow.firstPerson) setFov(THREE.MathUtils.clamp(camera.fov * factor, MIN_FOV, MAX_FOV));
    else distance = THREE.MathUtils.clamp(distance * factor, MIN_DISTANCE, MAX_DISTANCE);
  });

  function update(dt) {
    const blend = 1 - Math.exp(-SMOOTHING * dt);
    smoothDirection.lerp(follow.direction, blend).normalize();

    if (follow.firstPerson) {
      target.copy(follow.position).addScaledVector(smoothDirection, follow.size * 0.5);
      look.copy(target).add(smoothDirection);
      camera.position.copy(target);
    } else {
      target.copy(follow.position).addScaledVector(smoothDirection, -distance);
      target.y += distance * 0.25;
      look.copy(follow.position);
      camera.position.lerp(target, blend);
    }
    lookMatrix.lookAt(camera.position, look, camera.up);
    lookQuaternion.setFromRotationMatrix(lookMatrix);
    camera.quaternion.slerp(lookQuaternion, follow.firstPerson ? 1 : blend);
  }

  return follow;
}
