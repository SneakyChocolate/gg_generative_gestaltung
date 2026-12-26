// Gather blur after Gustafsson (2018), Bokeh depth of field in a single pass, https://blog.voxagon.se/2018/05/04/bokeh-depth-of-field-in-single-pass.html
// Samples turned per pixel with interleaved gradient noise after Jimenez (2014), Next Generation Post Processing in Call of Duty: Advanced Warfare, SIGGRAPH
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { CopyShader } from 'three/addons/shaders/CopyShader.js'

const APERTURE_MAX = 0.024
const MAX_BLUR = 0.017
const TAPS = 40
const AO = { radius: 0.1, distanceExponent: 1.5, thickness: 0.1, scale: 1, samples: 10 }
const AO_INTENSITY = 0.7
const AO_HEIGHT = [1.5, 5]
const BLOOM = { strength: 0.12, radius: 0.35, threshold: 0.85 }
const BLOOM_FULL_DOF = 0.2
const ENGAGE_SECONDS = 1

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const DEPTH_OF_FIELD = /* glsl */ `
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 texel;
uniform float focus;
uniform float strength;
uniform float maxRadius;
uniform float cameraNear;
uniform float cameraFar;
varying vec2 vUv;

float radiusAt(float depth) {
  return min(abs(1.0 + focus / perspectiveDepthToViewZ(depth, cameraNear, cameraFar)) * strength, maxRadius);
}

void main() {
  float centerDepth = texture2D(tDepth, vUv).x;
  float centerRadius = radiusAt(centerDepth);
  vec3 color = texture2D(tColor, vUv).rgb;
  float total = 1.0;
  float turn = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 1; i < ${TAPS}; i++) {
    float reach = maxRadius * sqrt(float(i) / ${TAPS}.0);
    float angle = 2.39996323 * float(i) + turn;
    vec2 uv = vUv + vec2(cos(angle), sin(angle)) * reach * texel;
    float depth = texture2D(tDepth, uv).x;
    float radius = radiusAt(depth);
    if (depth > centerDepth) radius = min(radius, 2.0 * centerRadius);
    color += mix(color / total, texture2D(tColor, uv).rgb, smoothstep(reach - 1.0, reach + 1.0, radius));
    total += 1.0;
  }
  gl_FragColor = vec4(color / total, 1.0);
}`

function createTarget(options) {
  return new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, ...options })
}

export function createPost(renderer, scene, camera) {
  const sceneTarget = createTarget({ depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1), samples: 4 })
  sceneTarget.isXRRenderTarget = true
  sceneTarget.texture.colorSpace = THREE.SRGBColorSpace
  sceneTarget.texture.internalFormat = 'RGBA8'
  const aoTarget = createTarget()
  const lensTarget = createTarget()

  const gtao = new GTAOPass(scene, camera)
  gtao.setGBuffer(sceneTarget.depthTexture)
  gtao.updateGtaoMaterial(AO)
  gtao.updatePdMaterial({ samples: 8 })
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold)

  const lens = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: null },
      tDepth: { value: sceneTarget.depthTexture },
      texel: { value: new THREE.Vector2() },
      focus: { value: 1 },
      strength: { value: 0 },
      maxRadius: { value: 0 },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
    },
    vertexShader: VERTEX,
    fragmentShader: DEPTH_OF_FIELD,
  })
  const copy = new THREE.ShaderMaterial({ ...CopyShader, uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms) })
  const quad = new FullScreenQuad()
  const background = new THREE.Color()

  function draw(material, target) {
    quad.material = material
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }

  let color = sceneTarget
  const createPass = (name, render) => ({ name, visible: true, enabled: false, render })

  const geometry = createPass('scene', (view, target) => {
    const original = scene.background
    if (target && original) scene.background = background.copy(original).convertLinearToSRGB()
    renderer.setRenderTarget(target)
    renderer.render(scene, view)
    scene.background = original
  })
  const occlusion = createPass('ao', () => {
    gtao.render(renderer, aoTarget, sceneTarget)
    color = aoTarget
  })
  const depthOfField = createPass('dof', () => {
    lens.uniforms.tColor.value = color.texture
    draw(lens, lensTarget)
  })
  const bloom = createPass('bloom', () => bloomPass.render(renderer, null, lensTarget))
  const output = createPass('output', () => {
    copy.uniforms.tDiffuse.value = lensTarget.texture
    draw(copy, null)
  })

  const size = new THREE.Vector2()
  function setSize() {
    const { x, y } = renderer.getDrawingBufferSize(size)
    for (const target of [sceneTarget, aoTarget, lensTarget]) target.setSize(x, y)
    gtao.setSize(Math.round(x / 2), Math.round(y / 2))
    bloomPass.setSize(x, y)
    lens.uniforms.texel.value.set(1 / x, 1 / y)
    lens.uniforms.maxRadius.value = MAX_BLUR * y
  }
  setSize()

  let engaged = 0

  function frame(strength, focus, height) {
    const near = 1 - THREE.MathUtils.smoothstep(height, ...AO_HEIGHT)
    const presence = Math.min(strength / BLOOM_FULL_DOF, 1)
    gtao.blendIntensity = AO_INTENSITY * presence * near
    bloomPass.strength = BLOOM.strength * presence
    lens.uniforms.focus.value = focus
    lens.uniforms.strength.value = depthOfField.visible ? strength * APERTURE_MAX * size.y : 0

    const active = strength > 0
    occlusion.enabled = active && occlusion.visible && gtao.blendIntensity > 0
    depthOfField.enabled = output.enabled = active
    bloom.enabled = active && bloom.visible

    color = sceneTarget
    geometry.render(camera, active ? sceneTarget : null)
    for (const pass of [occlusion, depthOfField, bloom, output]) if (pass.enabled) pass.render()
  }

  return {
    passes: [geometry, occlusion, depthOfField, bloom, output],
    setSize,
    warmUp(view) {
      geometry.render(view, sceneTarget)
      for (const pass of [occlusion, depthOfField, bloom, output]) pass.render()
    },
    render(dt, { settled, dof, focus, height }) {
      engaged = settled ? Math.min(engaged + dt / ENGAGE_SECONDS, 1) : 0
      frame(dof * engaged, focus, height)
    },
  }
}
