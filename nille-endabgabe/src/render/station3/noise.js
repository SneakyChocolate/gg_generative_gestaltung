// Copied from ../../ha5/noise.js. Sources: Inigo Quilez, Value Noise Derivatives, https://iquilezles.org/articles/morenoise/;
// Bridson (2007), Fast Poisson Disk Sampling in Arbitrary Dimensions, SIGGRAPH Sketches
export const smoothstep = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

export function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (x, y, z = 0) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

export function noise2(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
  const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

export function noise3(x, y, z) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const iz = Math.floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const uz = fz * fz * (3 - 2 * fz)
  const lerp = (a, b, t) => a + (b - a) * t
  const plane = (k) => lerp(
    lerp(hash(ix, iy, iz + k), hash(ix + 1, iy, iz + k), ux),
    lerp(hash(ix, iy + 1, iz + k), hash(ix + 1, iy + 1, iz + k), ux),
    uy,
  )
  return lerp(plane(0), plane(1), uz)
}

export function fbm3(x, y, z, octaves = 4) {
  let sum = 0
  let amp = 0.5
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x, y, z)
    x = x * 2.03 + 17
    y = y * 2.03 + 31
    z = z * 2.03 + 5
    amp *= 0.5
  }
  return sum
}

export function poissonDisk(width, height, minDist, random, tries = 20) {
  const cell = minDist / Math.SQRT2
  const gridW = Math.ceil(width / cell)
  const gridH = Math.ceil(height / cell)
  const grid = new Int32Array(gridW * gridH).fill(-1)
  const points = []
  const active = []

  const fits = (x, y) => {
    const gx = Math.floor(x / cell)
    const gy = Math.floor(y / cell)
    for (let j = Math.max(gy - 2, 0); j <= Math.min(gy + 2, gridH - 1); j++)
      for (let i = Math.max(gx - 2, 0); i <= Math.min(gx + 2, gridW - 1); i++) {
        const p = grid[j * gridW + i]
        if (p >= 0 && Math.hypot(points[p][0] - x, points[p][1] - y) < minDist) return false
      }
    return true
  }
  const add = (x, y) => {
    points.push([x, y])
    active.push(points.length - 1)
    grid[Math.floor(y / cell) * gridW + Math.floor(x / cell)] = points.length - 1
  }

  add(random() * width, random() * height)
  while (active.length) {
    const index = Math.floor(random() * active.length)
    const [px, py] = points[active[index]]
    let found = false
    for (let k = 0; k < tries && !found; k++) {
      const angle = random() * Math.PI * 2
      const radius = minDist * (1 + random())
      const x = px + Math.cos(angle) * radius
      const y = py + Math.sin(angle) * radius
      if (x < 0 || y < 0 || x >= width || y >= height || !fits(x, y)) continue
      add(x, y)
      found = true
    }
    if (!found) {
      active[index] = active[active.length - 1]
      active.pop()
    }
  }
  return points
}
