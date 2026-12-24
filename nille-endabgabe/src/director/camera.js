// Checkpoints after ../../ha5/camera-path.js, follow camera with exponential smoothing after ../../ha5/follow-cam.js
// Centripetal Catmull-Rom: Yuksel, Schaefer, Keyser 2011, Parameterization and applications of Catmull-Rom curves, CAD 43(7)
import * as THREE from 'three'
import { traceRoad } from './road.js'

const S = 30 / 4000
const GROUND_CLEARANCE = 0.2
const OBSTACLE_REACH = 1.4
const OBSTACLE_HEIGHT = 1.6
const OBSTACLE_SLOPE = 1.5
const AIM_DISTANCE = 3
const FOCUS_LIMIT = 60
const TANGENT_SPAN = 2
const FOLLOW_RATE = 16
const HANDOVER_RATE = 0.8
const HANDOVER_RECOVERY = 0.5
const HANDOVER_REACH = 4
const TURN_RATE = 0.6
const FOOD_HEIGHT = 0.5
const SETTLE_RATE = 1.5
const FOOD_REACH = 0.35
const HERO_NEST_DISTANCE = 5.5
const HERO_LIFE_SECONDS = 30
const FADE_SECONDS = 1.5
const BLACK_SECONDS = 0.2
const STATION_1_KEYFRAMES = 2
const UP = new THREE.Vector3(0, 1, 0)

const ease = (t) => THREE.MathUtils.smoothstep(t, 0, 1)
const follow = (rate, dt) => 1 - Math.exp(-rate * dt)
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function level(quaternion) {
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion)
  const flat = right.clone().setY(0).normalize()
  return quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(right, flat))
}

export function createDirector(camera, { keyframes, sim, world, onEvent, onBlack }) {
  const placesOf = ({ obstacles }) => obstacles.map(({ x, y, r }) => ({ x: x * S, z: y * S, r: r * S }))
  let places = placesOf(world)
  const focus = new THREE.Vector3()
  const hero = { id: null, position: new THREE.Vector3(), yaw: 0, rate: FOLLOW_RATE }
  let road = null
  let raised = 0
  let index = 0
  let elapsed = keyframes[0].travel
  let arrived = false
  let sinceRestart = Infinity

  const keyframeAt = (i) => keyframes[(i + keyframes.length) % keyframes.length]

  function sharedAnchor() {
    const { anchor } = keyframeAt(index)
    return anchor && keyframeAt(index - 1).anchor === anchor ? anchor : null
  }

  function neededAnchors() {
    const shared = sharedAnchor()
    return shared ? [shared] : [-2, -1, 0, 1].map((offset) => keyframeAt(index + offset).anchor)
  }

  function chooseHero(alpha, near, nearWeight) {
    const { count, id, x, y, heading, energy, age, maxAge, gDrunk, job } = sim.agents
    let best = null
    for (let i = 0; i < count; i++) {
      const pose = world.antPose(id[i], alpha)
      if (!pose?.visible) continue
      const px = x[i] * S
      const pz = y[i] * S
      const nestDistance = Math.hypot(px, pz)
      const outward = (Math.cos(heading[i]) * px + Math.sin(heading[i]) * pz) / (nestDistance || 1)
      const penalty = Math.abs(nestDistance - HERO_NEST_DISTANCE)
        + nearWeight * Math.hypot(px - near.x, pz - near.z)
        + gDrunk[i] + (1 - outward) + (job[i] === 0 ? 0 : 1)
        + (maxAge[i] - age[i] < HERO_LIFE_SECONDS ? 20 : 0)
        + (energy[i] < sim.params.E_START / 2 || energy[i] >= sim.params.E_REPRO ? 5 : 0)
        + (places.some((place) => Math.hypot(px - place.x, pz - place.z) < OBSTACLE_REACH * place.r + 0.8) ? 10 : 0)
      if (!best || penalty < best.penalty) best = { penalty, id: id[i], pose: { position: pose.position.clone(), heading: pose.heading } }
    }
    return best
  }

  function updateHero(dt, alpha) {
    if (!neededAnchors().includes('hero')) {
      hero.id = null
      return
    }
    if (hero.id === null) {
      const chosen = chooseHero(alpha, camera.position, 0.5)
      if (!chosen) return
      hero.id = chosen.id
      hero.rate = FOLLOW_RATE
      hero.position.copy(chosen.pose.position)
      hero.yaw = chosen.pose.heading
      return
    }
    let pose = world.antPose(hero.id, alpha)
    if (!pose?.visible) {
      const heir = chooseHero(alpha, hero.position, HANDOVER_REACH)
      if (!heir) return
      hero.id = heir.id
      hero.rate = HANDOVER_RATE
      pose = heir.pose
    }
    hero.rate += (FOLLOW_RATE - hero.rate) * follow(HANDOVER_RECOVERY, dt)
    hero.position.lerp(pose.position, follow(hero.rate, dt))
    const turning = sharedAnchor() === 'hero' || (arrived && keyframeAt(index).anchor === 'hero')
    if (turning) hero.yaw += turnTo(hero.yaw, pose.heading) * follow(TURN_RATE, dt)
  }

  function updateRoad() {
    if (!neededAnchors().includes('road')) road = null
    else road ??= traceRoad(sim, world.obstacles)
  }

  function frameOf(anchor, along) {
    if (anchor === 'hero') return { origin: hero.position, yaw: hero.yaw }
    const length = road.getLength()
    const span = TANGENT_SPAN / length
    const ahead = road.getPointAt(Math.min(along + span, 1))
    const behind = road.getPointAt(Math.max(along - span, 0))
    const origin = road.getPointAt(along)
    origin.y = world.heightAt(origin.x, origin.z)
    return { origin, yaw: Math.atan2(ahead.z - behind.z, ahead.x - behind.x) }
  }

  function place(position, quaternion, anchor, along) {
    if (!anchor) return { position, quaternion }
    const { origin, yaw } = frameOf(anchor, along)
    const turn = new THREE.Quaternion().setFromAxisAngle(UP, -yaw)
    return { position: position.applyQuaternion(turn).add(origin), quaternion: quaternion.premultiply(turn) }
  }

  const resolve = (keyframe) => place(new THREE.Vector3(...keyframe.position), new THREE.Quaternion(...keyframe.quaternion), keyframe.anchor, keyframe.along)

  function poseBetween(from, to, t) {
    if (sharedAnchor()) {
      return place(
        new THREE.Vector3(...from.position).lerp(new THREE.Vector3(...to.position), t),
        new THREE.Quaternion(...from.quaternion).slerp(new THREE.Quaternion(...to.quaternion), t),
        to.anchor,
        THREE.MathUtils.lerp(from.along ?? 0, to.along ?? 0, t),
      )
    }
    const points = [-2, -1, 0, 1].map((offset) => resolve(keyframeAt(index + offset)))
    const curve = new THREE.CatmullRomCurve3(points.map((point) => point.position), false, 'centripetal')
    return {
      position: curve.getPoint((1 + t) / 3),
      quaternion: points[1].quaternion.slerp(points[2].quaternion, t),
    }
  }

  const liftNear = (distance, reach, height) => height * (1 - THREE.MathUtils.smoothstep(distance, reach, reach + OBSTACLE_SLOPE))

  function liftAt(x, z) {
    let lift = 0
    for (const { x: px, z: pz, r } of places) lift = Math.max(lift, liftNear(Math.hypot(x - px, z - pz), OBSTACLE_REACH * r, Math.min(1.2 * r, OBSTACLE_HEIGHT)))
    for (const source of sim.food) {
      if (source.amount > 0) lift = Math.max(lift, liftNear(Math.hypot(x - source.x * S, z - source.y * S), FOOD_REACH, FOOD_HEIGHT))
    }
    return lift
  }

  function apply({ position, quaternion }, fov, dt) {
    camera.position.copy(position)
    camera.quaternion.copy(level(quaternion))
    raised = Math.max(liftAt(position.x, position.z), raised * (1 - follow(SETTLE_RATE, dt)))
    const floor = world.heightAt(position.x, position.z) + GROUND_CLEARANCE + raised
    if (position.y < floor) {
      const distance = keyframeAt(index).focus === 'hero' ? position.distanceTo(hero.position) : AIM_DISTANCE
      const aim = new THREE.Vector3(0, 0, -distance).applyQuaternion(camera.quaternion).add(position)
      camera.position.y = floor
      camera.lookAt(aim)
    }
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const forward = camera.getWorldDirection(new THREE.Vector3())
    const reach = forward.y < 0 ? Math.min(-camera.position.y / forward.y, FOCUS_LIMIT) : FOCUS_LIMIT
    focus.copy(camera.position).addScaledVector(forward, Math.max(reach, 0))
  }

  function enter(next) {
    index = (next + keyframes.length) % keyframes.length
    arrived = false
  }

  return {
    keyframes,
    focus,
    paused: false,
    get atStation1() {
      return index < STATION_1_KEYFRAMES
    },
    setWorld(next) {
      world = next
      places = placesOf(next)
    },
    get subtitle() {
      return keyframeAt(elapsed < keyframeAt(index).travel / 2 ? index - 1 : index).subtitle
    },
    get blackness() {
      const { travel, hold } = keyframeAt(index)
      const left = travel + hold - elapsed - BLACK_SECONDS
      const closing = index === keyframes.length - 1 ? 1 - left / FADE_SECONDS : 0
      return THREE.MathUtils.clamp(Math.max(closing, 1 - sinceRestart / FADE_SECONDS), 0, 1)
    },
    update(dt, alpha) {
      const step = this.paused ? 0 : dt
      elapsed += step
      sinceRestart += step
      while (elapsed >= keyframeAt(index).travel + keyframeAt(index).hold) {
        elapsed -= keyframeAt(index).travel + keyframeAt(index).hold
        if (index < keyframes.length - 1) {
          enter(index + 1)
          continue
        }
        this.jump(0)
        sinceRestart = 0
        onBlack()
      }
      const to = keyframeAt(index)
      if (!arrived && elapsed >= to.travel) {
        arrived = true
        if (to.event) onEvent(to.event, false)
      }
      updateRoad()
      updateHero(step, alpha)
      if (neededAnchors().includes('hero') && hero.id === null) return
      const from = keyframeAt(index - 1)
      const t = elapsed < to.travel ? ease(elapsed / to.travel) : 1
      apply(poseBetween(from, to, t), THREE.MathUtils.lerp(from.fov, to.fov, t), step)
    },
    jump(next) {
      if (next >= keyframes.length) return
      enter(next)
      sinceRestart = Infinity
      elapsed = keyframeAt(index).travel
      road = null
      hero.id = null
      raised = 0
      for (let back = 1; back <= keyframes.length; back++) {
        const { event } = keyframeAt(index - back)
        if (event !== 'morph' && event !== 'unmorph') continue
        onEvent(event, true)
        break
      }
    },
    add() {
      const keyframe = {
        position: camera.position.toArray(),
        quaternion: camera.quaternion.toArray(),
        fov: camera.fov,
        travel: 4,
        hold: 2,
        subtitle: '',
        focus: [0, 0, 0],
        dof: 0,
        event: null,
      }
      keyframes.splice(index + 1, 0, keyframe)
    },
    toJson() {
      return `[\n${keyframes.map((keyframe) => `  ${JSON.stringify(keyframe)}`).join(',\n')}\n]\n`
    },
  }
}
