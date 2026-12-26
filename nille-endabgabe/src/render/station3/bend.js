// Damped springs for head, gaster and body height. Secondary motion only adds what the walk cycle lacks, after
// Zhang et al. 2020, Complementary Dynamics, ACM TOG 39(6)
// Small vertical movement of the body after Reinhardt & Blickhan 2014, Level locomotion in wood ants, J. Exp. Biol. 217(13)

const DT = 1 / 30
const HEAD_LEAD = 0.13
const HEAD_LIMIT = 0.38
const HEAD_FOLLOW = 0.3
const GASTER_LAG = 0.16
const GASTER_LIMIT = 0.45
const PITCH_LAG = 0.12
const PITCH_LIMIT = 0.22
const STIFFNESS = 14
const DAMPING = 0.4
const RIDE_STIFFNESS = 7
const SHORTEST_CROUCH = 0.4
const DEEPEST_CROUCH = 0.05
const HIGHEST_RISE = 0.003
const WALKING_CROUCH = 0.25
const LOADED_CROUCH = 0.6
const LOADED_NOD = 1.2
const NOD_FOLLOW = 0.1

const clamp = (value, limit) => Math.min(Math.max(value, -limit), limit)

export const crouchOf = (legs) => DEEPEST_CROUCH * Math.min(1, legs - SHORTEST_CROUCH)

export const createRide = (crouch) => ({ height: -WALKING_CROUCH * crouch, speed: 0, climb: 0, nod: 0 })

export function rideStep(ride, climb, crouch, isLoaded) {
  const target = -(isLoaded ? LOADED_CROUCH : WALKING_CROUCH) * crouch
  ride.speed += ride.climb - climb
  ride.climb = climb
  ride.speed += (RIDE_STIFFNESS * RIDE_STIFFNESS * (target - ride.height) - 2 * RIDE_STIFFNESS * ride.speed) * DT
  const height = ride.height + ride.speed * DT
  ride.height = Math.min(Math.max(height, -crouch), HIGHEST_RISE)
  if (ride.height !== height) ride.speed = 0
  ride.nod += ((isLoaded ? LOADED_NOD * crouch : 0) - ride.nod) * NOD_FOLLOW
}

export const createBend = () => ({ head: 0, yaw: 0, yawSpeed: 0, pitch: 0, pitchSpeed: 0 })

const pull = (target, angle, speed) => STIFFNESS * STIFFNESS * (target - angle) - 2 * DAMPING * STIFFNESS * speed

export function bendStep(bend, turnRate, pitchRate) {
  bend.head += (clamp(HEAD_LEAD * turnRate, HEAD_LIMIT) - bend.head) * HEAD_FOLLOW
  bend.yawSpeed += pull(clamp(GASTER_LAG * turnRate, GASTER_LIMIT), bend.yaw, bend.yawSpeed) * DT
  bend.yaw = clamp(bend.yaw + bend.yawSpeed * DT, GASTER_LIMIT)
  bend.pitchSpeed += pull(clamp(PITCH_LAG * pitchRate, PITCH_LIMIT), bend.pitch, bend.pitchSpeed) * DT
  bend.pitch = clamp(bend.pitch + bend.pitchSpeed * DT, PITCH_LIMIT)
}
