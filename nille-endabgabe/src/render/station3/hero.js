// The studio model from hero/ant-v2.js stands in for one instance of the near level while it is large on screen
import * as THREE from 'three'
import { buildAnt, STUDIO_DETAIL, TERGITE_FRONT } from './hero/ant-v2.js'
import { createCrumb, gripPoint, PRESET_NAME, STUDIO_LENGTH } from './bakeAnt.js'
import { createHeroCrumbMaterial, createHeroLimbShadow, jobTintsOf, matchHeroMaterial, shapeHeroCrumb, STANCE_TRAVEL } from './antMaterial.js'
import { ANT_LENGTH } from './crowd.js'
import { smoothstep } from './noise.js'

const BUILD_MILLISECONDS = 6
const SHOW_PIXELS = 150
const HIDE_PIXELS = 130
const FULL_HAIR_PIXELS = 320
const GROUNDING_SECONDS = 0.4
const COLLAPSE_SECONDS = 1.6
const UPLOAD_VERTICES = 12000
const SHELL_DENSITY = 0.14
const CRUMB_SEGMENTS = [40, 28]
const SEED_KIND = 2
const SMALLEST_LENGTH = 0.01

const TO_COLONY = new THREE.Matrix4().makeRotationY(Math.PI / 2)

function disposeAnt({ ant, crumb, limbShadow }) {
  limbShadow.dispose()
  for (const material of crumb.userData.materials) material.dispose()
  ant.root.traverse((object) => {
    if (object.isInstancedMesh) object.dispose()
  })
  ant.dispose()
}

export function createStudio(renderer, group, { tune, buildMilliseconds = BUILD_MILLISECONDS } = {}) {
  const holder = new THREE.Group()
  holder.matrixAutoUpdate = false
  holder.visible = false
  group.add(holder)

  let model = null
  let steps = null

  function clear() {
    if (model) {
      holder.remove(model.ant.root)
      const old = model
      old.compiled.then(() => disposeAnt(old))
    }
    model = steps = null
    holder.visible = false
  }

  function dress(ant, gasterBuilt, job, camera) {
    const [tint, accent] = jobTintsOf(job)
    const uniforms = { uJobStrength: { value: 0 }, uGasterScale: { value: gasterBuilt }, uAntLength: { value: 1 }, uFar: { value: 1 }, uJobTint: { value: tint }, uJobAccent: { value: accent } }
    const { gaster, neck, mandibles } = ant.anatomy
    const materials = new Set()
    const hairs = []
    ant.root.traverse((object) => {
      if (!object.isMesh) return
      materials.add(object.material)
      if (object.isInstancedMesh) hairs.push({ mesh: object, count: object.count })
    })
    for (const material of materials) matchHeroMaterial(material, uniforms, material === gaster.material)
    tune?.(materials, uniforms)

    const limbShadow = createHeroLimbShadow()
    const { legs, antennae } = ant.anatomy
    for (const limb of [...legs.flatMap((leg) => [leg.coxa, leg.femur, leg.tibia, ...leg.tarsi]), ...antennae.flatMap((antenna) => [...antenna.scape, ...antenna.fun])]) limb.customDepthMaterial = limbShadow

    ant.root.updateMatrixWorld(true)
    const geometry = createCrumb(gripPoint(mandibles), CRUMB_SEGMENTS)
    const occlusion = geometry.attributes.aAO.array
    geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: occlusion.length * 3 }, (_, i) => occlusion[Math.floor(i / 3)]), 3))
    geometry.computeBoundingBox()
    const center = geometry.boundingBox.getCenter(new THREE.Vector3())
    geometry.translate(-center.x, -center.y, -center.z)
    const crumb = new THREE.Mesh(geometry, createHeroCrumbMaterial(false))
    const seedMaterial = createHeroCrumbMaterial(true)
    crumb.userData.grip = neck.worldToLocal(center)
    crumb.userData.materials = [crumb.material, seedMaterial]
    crumb.castShadow = crumb.receiveShadow = true
    neck.add(crumb)

    holder.add(ant.root)
    const waiting = []
    ant.root.traverse((object) => {
      if (!object.isMesh) return
      object.layers.disable(0)
      waiting.push(object)
    })
    let scene = group
    while (scene.parent) scene = scene.parent
    const warm = new THREE.Mesh(geometry, seedMaterial)
    const compiled = Promise.all([renderer.compileAsync(ant.root, camera, scene), renderer.compileAsync(warm, camera, scene)])
    model = { ant, limbShadow, crumb, uniforms, hairs, gasterBuilt, ready: false, compiled, waiting }
    const built = model
    compiled.then(() => { built.ready = true })
  }

  function build({ form, gaster, job }, camera) {
    steps ??= { generator: buildAnt({ ...form, gaster }, PRESET_NAME, STUDIO_DETAIL), gaster }
    if (steps.ant) return dress(steps.ant, steps.gaster, job, camera)
    const until = performance.now() + buildMilliseconds
    do {
      const { value, done } = steps.generator.next()
      if (!done) continue
      value.update(0, 0, { mode: 'stehen', speed: 0 })
      steps.ant = value
      return
    } while (performance.now() < until)
  }

  function upload() {
    let vertices = 0
    while (model.waiting.length && vertices < UPLOAD_VERTICES) {
      const mesh = model.waiting.shift()
      mesh.layers.enable(0)
      mesh.frustumCulled = false
      vertices += mesh.geometry.attributes.position.count * (mesh.count ?? 1)
    }
    holder.visible = true
    holder.matrix.makeScale(0, 0, 0)
    holder.updateMatrixWorld(true)
  }

  const isLoaded = () => Boolean(model?.ready) && model.waiting.length === 0

  return {
    holder,
    get model() {
      return model
    },
    get loaded() {
      return isLoaded()
    },
    advance(subject, camera) {
      if (!model) build(subject, camera)
      else if (model.ready && model.waiting.length) upload()
      else return isLoaded()
      return false
    },
    place(length, position, camera) {
      const { uniforms, hairs } = model
      uniforms.uAntLength.value = length
      const detail = smoothstep(SHOW_PIXELS, FULL_HAIR_PIXELS, pixelsOf(length, position, camera))
      uniforms.uFar.value = 1 - detail
      for (const { mesh, count } of hairs) {
        const { local } = mesh.material.userData
        mesh.count = local ? (detail > 0 ? count : 0) : Math.round(count * detail)
        if (local) local.uDensity.value = SHELL_DENSITY * detail
      }
      holder.matrix.scale(new THREE.Vector3().setScalar(length / STUDIO_LENGTH)).setPosition(position).multiply(TO_COLONY)
      holder.updateMatrixWorld(true)
    },
    clear,
  }
}

const pixelsOf = (length, position, camera) => length * innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(position))

export function createHero(crowd, heightAt, renderer) {
  const group = new THREE.Group()
  const studio = createStudio(renderer, group)
  const { holder } = studio
  const target = new THREE.Object3D()
  group.add(target)

  let id = null
  let shown = false
  let shownSeconds = 0
  let deadSeconds = 0
  let last = null
  let updatedAt = null

  function clear() {
    studio.clear()
    last = id = null
    shown = false
    shownSeconds = deadSeconds = 0
  }

  function carry(walker) {
    const { crumb } = studio.model
    const isSeed = walker.carried === SEED_KIND
    crumb.visible = walker.carried > 0
    crumb.material = crumb.userData.materials[isSeed ? 1 : 0]
    crumb.position.copy(crumb.userData.grip)
    crumb.position.z += shapeHeroCrumb(crumb, isSeed)
  }

  function pose(elapsed, time, camera) {
    const { walker, position, up, forward, side, length, phase, head, yaw, pitch, ride, nod } = last
    holder.matrix.makeBasis(forward, up, side)
    studio.place(length, position, camera)

    const { ant, gasterBuilt } = studio.model
    shownSeconds += elapsed
    ant.anatomy.gasterPivot.scale.setScalar(walker.gaster / gasterBuilt)
    ant.update(elapsed, time, {
      mode: 'extern',
      phase,
      stride: STANCE_TRAVEL * STUDIO_LENGTH * walker.form.legs,
      time,
      seed: walker.seed,
      bend: { head, yaw, pitch, nod },
      ride: ride * STUDIO_LENGTH,
      heightAt,
      grounding: smoothstep(0, GROUNDING_SECONDS, shownSeconds),
      dead: smoothstep(0, COLLAPSE_SECONDS, deadSeconds),
    })
    carry(walker)
  }

  return {
    group,
    target,
    select(next) {
      if (next === id) return
      clear()
      id = next
    },
    clear,
    get id() {
      return id
    },
    get building() {
      return Boolean(last) && !studio.loaded
    },
    get shownId() {
      return shown ? id : null
    },
    get dead() {
      return deadSeconds > 0
    },
    update(alpha, time, camera) {
      const elapsed = Math.min(time - (updatedAt ?? time), 0.1)
      updatedAt = time
      if (id === null) return
      const placed = crowd.walkerOf(id, alpha)
      if (placed) {
        const { position, up, forward, side } = placed
        last = { ...placed, position: position.clone(), up: up.clone(), forward: forward.clone(), side: side.clone() }
      } else {
        if (!last) return
        deadSeconds += elapsed
      }
      const loaded = studio.advance(last.walker, camera)

      const length = ANT_LENGTH * last.walker.form.size
      target.position.copy(last.position).addScaledVector(last.forward, 0.3 * length).addScaledVector(last.up, 0.2 * length)

      const large = pixelsOf(length, last.position, camera) > (shown ? HIDE_PIXELS : SHOW_PIXELS)
      const next = loaded && last.wave === 1 && last.length > SMALLEST_LENGTH && (large || deadSeconds > 0)
      if (next && !shown) {
        shownSeconds = 0
        for (const leg of studio.model.ant.anatomy.legs) leg.planted = leg.lifted = false
      }
      shown = next
      if (loaded) holder.visible = shown
      if (shown) pose(elapsed, time, camera)
    },
    dispose: clear,
  }
}
