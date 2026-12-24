const LEGS = [0.7, 1.5]
const ANTENNAE = [1.35, 0.7]
const EYES = [0.6, 1.6]
const HEAD = [0.9, 1.1]
const GASTER = [0.85, 1.1]

const lerp = ([from, to], t) => from + (to - from) * t
const positionIn = ([minimum, maximum], value) => (value - minimum) / (maximum - minimum)

export function formOf({ speed, sight, drunk, size }, ranges) {
  const seeing = positionIn(ranges.sight, sight)
  return {
    legs: lerp(LEGS, positionIn(ranges.speed, speed)),
    antennae: lerp(ANTENNAE, positionIn(ranges.drunk, drunk)),
    eyes: lerp(EYES, seeing),
    head: lerp(HEAD, seeing),
    size,
  }
}

export const gasterOf = (energy, fullEnergy) => lerp(GASTER, energy / fullEnergy)
