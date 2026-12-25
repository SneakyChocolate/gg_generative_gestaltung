// Texel snapping after Valient (2008), Stable Rendering of Cascaded Shadow Maps, ShaderX6
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const SUN_ELEVATION = THREE.MathUtils.degToRad(20)
const SUN_AZIMUTH = THREE.MathUtils.degToRad(-120)
const SUN_DISTANCE = 30
const SHADOW_MAP_SIZE = 2048
const SHADOW_HALF_WIDTH = { min: 2, max: 22 }
const SHADOW_WIDTH_PER_DISTANCE = 1.7
const SHADOW_STEPS_PER_DOUBLING = 4
const SHADOW_ASPECT = 2
const SHADOW_BIAS_TEXELS = 1.3

const NIGHT_EXPOSURE = 0.75
const DAY_LIGHT = {
  sun: new THREE.Color('#ffbf78'),
  sky: new THREE.Color('#bcd4ff'),
  haze: new THREE.Color(1, 1, 1),
}
const NIGHT_LIGHT = {
  sun: new THREE.Color('#d4c0c0'),
  sky: new THREE.Color('#90acff'),
  haze: new THREE.Color(0.55, 0.72, 1.1),
}

const SUN_DIRECTION = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - SUN_ELEVATION, Math.PI / 2 - SUN_AZIMUTH)

export function createLights(renderer, scene, litGroup) {
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture
  pmrem.dispose()

  const sun = new THREE.DirectionalLight(DAY_LIGHT.sun, 12)
  sun.castShadow = true
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 2 * SUN_DISTANCE
  const sky = new THREE.HemisphereLight(DAY_LIGHT.sky, '#3b2a1e', 1.1)
  litGroup.add(sun, sun.target, sky)

  const lightToWorld = new THREE.Matrix4().lookAt(SUN_DIRECTION, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP)
  const worldToLight = lightToWorld.clone().transpose()

  return {
    update(focus, viewDistance, night) {
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1, NIGHT_EXPOSURE, night)
      sun.color.lerpColors(DAY_LIGHT.sun, NIGHT_LIGHT.sun, night)
      sky.color.lerpColors(DAY_LIGHT.sky, NIGHT_LIGHT.sky, night)
      scene.fog.color.lerpColors(DAY_LIGHT.haze, NIGHT_LIGHT.haze, night)
      const { shadow, target } = sun
      const { min, max } = SHADOW_HALF_WIDTH
      const step = Math.ceil(SHADOW_STEPS_PER_DOUBLING * Math.log2(SHADOW_WIDTH_PER_DISTANCE * viewDistance))
      const halfWidth = THREE.MathUtils.clamp(2 ** (step / SHADOW_STEPS_PER_DOUBLING), min, max)
      const texel = 2 * halfWidth / SHADOW_MAP_SIZE
      if (shadow.camera.right !== halfWidth) {
        const halfHeight = halfWidth / SHADOW_ASPECT
        Object.assign(shadow.camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight })
        shadow.camera.updateProjectionMatrix()
        shadow.normalBias = SHADOW_BIAS_TEXELS * texel
        shadow.bias = -SHADOW_BIAS_TEXELS * texel / (shadow.camera.far - shadow.camera.near)
      }
      target.position.copy(focus).applyMatrix4(worldToLight)
      target.position.x = Math.round(target.position.x / texel) * texel
      target.position.y = Math.round(target.position.y / texel * SHADOW_ASPECT) * texel / SHADOW_ASPECT
      target.position.applyMatrix4(lightToWorld)
      sun.position.copy(target.position).addScaledVector(SUN_DIRECTION, SUN_DISTANCE)
    },
  }
}
