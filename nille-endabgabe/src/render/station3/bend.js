// Damped springs for head and gaster. Secondary motion only adds what the walk cycle lacks, after
// Zhang et al. 2020, Complementary Dynamics, ACM TOG 39(6)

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

const clamp = (value, limit) => Math.min(Math.max(value, -limit), limit)

export const createBend = () => ({ head: 0, yaw: 0, yawSpeed: 0, pitch: 0, pitchSpeed: 0 })

const pull = (target, angle, speed) => STIFFNESS * STIFFNESS * (target - angle) - 2 * DAMPING * STIFFNESS * speed

export function bendStep(bend, turnRate, pitchRate) {
  bend.head += (clamp(HEAD_LEAD * turnRate, HEAD_LIMIT) - bend.head) * HEAD_FOLLOW
  bend.yawSpeed += pull(clamp(GASTER_LAG * turnRate, GASTER_LIMIT), bend.yaw, bend.yawSpeed) * DT
  bend.yaw = clamp(bend.yaw + bend.yawSpeed * DT, GASTER_LIMIT)
  bend.pitchSpeed += pull(clamp(PITCH_LAG * pitchRate, PITCH_LIMIT), bend.pitch, bend.pitchSpeed) * DT
  bend.pitch = clamp(bend.pitch + bend.pitchSpeed * DT, PITCH_LIMIT)
}
