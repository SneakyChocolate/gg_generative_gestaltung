// mulberry32 copied from ../../ha5/noise.js, original: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
// gauss via Box-Muller: https://en.wikipedia.org/wiki/Box%E2%80%93Muller_transform

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRng(seed) {
  const rng = mulberry32(seed)
  rng.range = (a, b) => a + (b - a) * rng()
  rng.int = (n) => Math.floor(rng() * n)
  rng.gauss = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
  rng.pick = (array) => array[rng.int(array.length)]
  return rng
}
