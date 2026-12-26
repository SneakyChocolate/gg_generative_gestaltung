// Checkpoints after ../../ha5/camera-path.js, follow camera with exponential smoothing after ../../ha5/follow-cam.js
// Centripetal Catmull-Rom: Yuksel, Schaefer, Keyser 2011, Parameterization and applications of Catmull-Rom curves, CAD 43(7)
import * as THREE from 'three'
import { traceRoad } from './road.js'
import { ANCESTOR_FRAME } from './ancestors.js'
import { GENE_FIELDS } from '../sim/agents.js'
import { metabolicCost } from '../sim/life.js'
import { describeWorld } from '../sim/world.js'
import { ENTRANCES, MAIN_ENTRANCE } from '../render/station3/nest.js'

const S = 30 / 4000
const GROUND_CLEARANCE = 0.2
const OBSTACLE_REACH = 1.4
const OBSTACLE_HEIGHT = 1.6
const OBSTACLE_SLOPE = 1.5
const AIM_DISTANCE = 3
const FOCUS_LIMIT = 60
const TANGENT_SPAN = 2
const FOLLOW_RATE = 16
const TURN_RATE = 0.6
const FOOD_HEIGHT = 0.5
const SETTLE_RATE = 1.5
const FOOD_REACH = 0.35
const PAIR_LIFT_FADE = [1, 3]
const HERO_SPACE = 110
const HERO_NEST_DISTANCE = 6.5
const HERO_SECONDS = 24
const HERO_HUNGER = 1.5
const HERO_YOUNG_DAYS = 2
const HERO_LEAD_SECONDS = 4
const NIGHTFALL_MARGIN = 1.5
const FAREWELL_SECONDS = 1.2
const MOURNING_SECONDS = 2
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
  const focusPoint = new THREE.Vector3()
  let dof = 0
  const hero = { chosen: false, id: null, isInside: false, position: new THREE.Vector3(), yaw: 0 }
  const portrait = keyframes.findIndex((keyframe) => keyframe.event === 'chooseHero')
  const finale = keyframes.findIndex((keyframe) => keyframe.event === 'buildAncestors')
  let waited = 0
  let departure = null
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

  function chooseHero(alpha, near) {
    const { count, id, x, y, heading, gSpeed, gSight, energy, age, maxAge, job, carrying, inside } = sim.agents
    const { genes, DAY_SECONDS, E_REPRO } = sim.params
    let best = null
    const secondsHome = (i, px, pz) => Math.min(...ENTRANCES.map((entrance) => Math.hypot(px - entrance.x, pz - entrance.z))) / (gSpeed[i] * S)
    const secondsInView = (i, px, pz) => {
      const isHomeward = carrying[i] || energy[i] >= E_REPRO || Math.hypot(px, pz) < gSight[i] * S + NIGHTFALL_MARGIN
      const secondsFed = energy[i] / (HERO_HUNGER * metabolicCost(sim.agents, i, sim.params))
      return Math.min(maxAge[i] - age[i], secondsFed, isHomeward ? secondsHome(i, px, pz) : Infinity)
    }
    const neighborsOf = (i) => {
      let neighbors = 0
      for (let j = 0; j < count; j++) if (!inside[j] && Math.hypot(x[j] - x[i], y[j] - y[i]) < HERO_SPACE) neighbors++
      return neighbors - 1
    }
    for (let i = 0; i < count; i++) {
      const pose = world.antPose(id[i], alpha)
      if (!pose?.visible) continue
      const px = x[i] * S
      const pz = y[i] * S
      const distinction = Math.max(...Object.entries(genes).map(([gene, [low, high]]) => Math.abs((sim.agents[GENE_FIELDS[gene]][i] - low) / (high - low) - 0.5)))
      const penalty = 0.3 * Math.abs(Math.hypot(px, pz) - HERO_NEST_DISTANCE)
        + 0.6 * Math.hypot(px - near.x, pz - near.z)
        - 3 * distinction
        + 0.8 * neighborsOf(i)
        + (job[i] === 0 ? 0 : 10)
        + (carrying[i] ? 0 : 6)
        + (age[i] < HERO_YOUNG_DAYS * DAY_SECONDS ? 0 : 2)
        + 3 * Math.max(0, HERO_SECONDS - secondsInView(i, px, pz))
        + (places.some((place) => Math.hypot(px - place.x, pz - place.z) < OBSTACLE_REACH * place.r + 0.8) ? 10 : 0)
      if (!best || penalty < best.penalty) best = { penalty, id: id[i], position: pose.position.clone(), heading: pose.heading }
    }
    return best
  }

  const heroDue = () => neededAnchors().includes('hero')
    || (index === portrait - 1 && keyframeAt(index).travel + keyframeAt(index).hold - elapsed < HERO_LEAD_SECONDS)

  function updateHero(dt, alpha) {
    if (world.hero.dead && index < portrait) hero.chosen = false
    if (!hero.chosen) {
      if (!heroDue()) return
      const near = index === portrait - 1 ? resolve(keyframeAt(index)).position : camera.position
      const best = chooseHero(alpha, near)
      hero.chosen = true
      hero.id = best?.id ?? null
      hero.position.copy(best?.position ?? new THREE.Vector3(MAIN_ENTRANCE.x, world.heightAt(MAIN_ENTRANCE.x, MAIN_ENTRANCE.z), MAIN_ENTRANCE.z))
      hero.yaw = best?.heading ?? 0
      if (best) world.hero.select(best.id)
      return
    }
    const pose = hero.id === null ? null : world.antPose(hero.id, alpha)
    if (!pose) return
    hero.isInside = pose.isInside
    hero.position.lerp(pose.position, follow(FOLLOW_RATE, dt))
    const turning = sharedAnchor() === 'hero' || (arrived && keyframeAt(index).anchor === 'hero')
    if (turning) hero.yaw += turnTo(hero.yaw, pose.heading) * follow(TURN_RATE, dt)
  }

  function takeLeave(dt) {
    if (departure || keyframeAt(index).anchor !== 'hero') return false
    if (!world.hero.dead && !hero.isInside) return false
    waited += dt
    if (waited < (hero.isInside ? FAREWELL_SECONDS : MOURNING_SECONDS)) return true
    let next = index
    while (keyframeAt(next).anchor === 'hero') next++
    enter(next)
    departure = { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov, focus: focusPoint.toArray(), dof }
    elapsed = 0
    return false
  }

  function forgetHero() {
    hero.chosen = false
    hero.id = null
    hero.isInside = false
    waited = 0
  }

  function updateRoad() {
    if (!neededAnchors().includes('road')) road = null
    else road ??= traceRoad(sim, world.obstacles)
  }

  function frameOf(anchor, along) {
    if (anchor === 'hero') return { origin: hero.position, yaw: hero.yaw }
    if (anchor === 'ancestors') {
      const { x, z, yaw } = ANCESTOR_FRAME
      return { origin: new THREE.Vector3(x, world.heightAt(x, z), z), yaw }
    }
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

  function lensTarget({ focus: subject, anchor, along }) {
    if (subject === 'hero') return world.hero.shownId === null ? hero.position : world.hero.target.position
    if (subject === 'nest') return new THREE.Vector3(MAIN_ENTRANCE.x, world.heightAt(MAIN_ENTRANCE.x, MAIN_ENTRANCE.z), MAIN_ENTRANCE.z)
    if (!Array.isArray(subject)) return focus
    return place(new THREE.Vector3(...subject), new THREE.Quaternion(), anchor, along).position
  }

  function focusBetween(from, to, t) {
    const along = THREE.MathUtils.lerp(from.along ?? 0, to.along ?? 0, t)
    const travelling = sharedAnchor() === 'road'
    const start = lensTarget(travelling ? { ...from, anchor: 'road', along } : from)
    const end = lensTarget(travelling ? { ...to, along } : to)
    const distance = THREE.MathUtils.lerp(camera.position.distanceTo(start), camera.position.distanceTo(end), t)
    focusPoint.lerpVectors(start, end, t).sub(camera.position).setLength(distance).add(camera.position)
  }

  function poseBetween(from, to, t) {
    if (sharedAnchor()) {
      return place(
        new THREE.Vector3(...from.position).lerp(new THREE.Vector3(...to.position), t),
        new THREE.Quaternion(...from.quaternion).slerp(new THREE.Quaternion(...to.quaternion), t),
        to.anchor,
        THREE.MathUtils.lerp(from.along ?? 0, to.along ?? 0, t),
      )
    }
    const points = [-2, -1, 0, 1].map((offset) => resolve(offset === -1 ? from : keyframeAt(index + offset)))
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
    const awayFromPair = THREE.MathUtils.smoothstep(position.distanceTo(frameOf('ancestors').origin), ...PAIR_LIFT_FADE)
    raised = Math.max(liftAt(position.x, position.z) * awayFromPair, raised * (1 - follow(SETTLE_RATE, dt)))
    const floor = world.heightAt(position.x, position.z) + GROUND_CLEARANCE + raised
    if (position.y < floor) {
      const { focus: subject, anchor } = keyframeAt(index)
      const distance = subject === 'hero' ? position.distanceTo(hero.position)
        : anchor === 'ancestors' ? position.distanceTo(frameOf(anchor).origin) : AIM_DISTANCE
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
    departure = null
  }

  return {
    keyframes,
    focus,
    focusPoint,
    get dof() {
      return dof
    },
    paused: false,
    get shot() {
      return index
    },
    get atStation1() {
      return index < STATION_1_KEYFRAMES
    },
    setWorld(next) {
      world = next
      places = placesOf(next)
      forgetHero()
    },
    get subtitle() {
      const { anchor, subtitle } = keyframeAt(elapsed < keyframeAt(index).travel / 2 ? index - 1 : index)
      if (anchor === 'ancestors') return world.ancestors.labels
      return subtitle === 'world' ? describeWorld(sim.params) : subtitle
    },
    get blackness() {
      const { travel, hold } = keyframeAt(index)
      const left = travel + hold - elapsed - BLACK_SECONDS
      const closing = index === keyframes.length - 1 ? 1 - left / FADE_SECONDS : 0
      return THREE.MathUtils.clamp(Math.max(closing, 1 - sinceRestart / FADE_SECONDS), 0, 1)
    },
    update(dt, alpha) {
      const step = this.paused ? 0 : dt
      if (takeLeave(step)) return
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
      if (index >= finale - 2 && index <= finale) world.ancestors.prepare(index === finale)
      const from = departure ?? keyframeAt(index - 1)
      const t = elapsed < to.travel ? ease(elapsed / to.travel) : 1
      apply(poseBetween(from, to, t), THREE.MathUtils.lerp(from.fov, to.fov, t), step)
      dof = THREE.MathUtils.lerp(from.dof, to.dof, t)
      focusBetween(from, to, t)
    },
    jump(next) {
      if (next >= keyframes.length) return
      enter(next)
      sinceRestart = Infinity
      elapsed = keyframeAt(index).travel
      road = null
      forgetHero()
      world.hero.clear()
      raised = 0
      for (let back = 1; back <= keyframes.length; back++) {
        const { event } = keyframeAt(index - back)
        if (event !== 'morph' && event !== 'split') continue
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
