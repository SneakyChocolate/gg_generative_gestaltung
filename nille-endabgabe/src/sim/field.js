// Trail map: deposit, diffuse, decay after Jones 2010, Characteristics of pattern formation and evolution
// in approximations of Physarum transport networks, Artificial Life 16(2)

const CHANNELS = 3

export function createField(n, worldSize) {
  const size = n * n * CHANNELS
  return { n, worldSize, data: new Float32Array(size), scratch: new Float32Array(size) }
}

const toGrid = (field, coordinate) => (coordinate / field.worldSize + 0.5) * field.n - 0.5

export function deposit(field, x, y, c, amount) {
  const { n, data } = field
  const gx = Math.round(toGrid(field, x))
  const gy = Math.round(toGrid(field, y))
  if (gx < 0 || gy < 0 || gx >= n || gy >= n) return
  const i = (gy * n + gx) * CHANNELS + c
  data[i] += amount * (1 - data[i])
}

function weightedCell(field, gx, gy, w0, w1, w2) {
  const { n, data } = field
  if (gx < 0 || gy < 0 || gx >= n || gy >= n) return 0
  const i = (gy * n + gx) * CHANNELS
  return w0 * data[i] + w1 * data[i + 1] + w2 * data[i + 2]
}

export function sampleWeighted(field, x, y, w0, w1, w2) {
  const gx = toGrid(field, x)
  const gy = toGrid(field, y)
  const x0 = Math.floor(gx)
  const y0 = Math.floor(gy)
  const fx = gx - x0
  const fy = gy - y0
  const top = (1 - fx) * weightedCell(field, x0, y0, w0, w1, w2) + fx * weightedCell(field, x0 + 1, y0, w0, w1, w2)
  const bottom = (1 - fx) * weightedCell(field, x0, y0 + 1, w0, w1, w2) + fx * weightedCell(field, x0 + 1, y0 + 1, w0, w1, w2)
  return (1 - fy) * top + fy * bottom
}

export function sample(field, x, y, c) {
  return sampleWeighted(field, x, y, c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0)
}

function diffuseAndDecayChannel(field, c, mix, keep) {
  const { n, data, scratch } = field
  const row = n * CHANNELS
  for (let gy = 0; gy < n; gy++) {
    for (let gx = 0; gx < n; gx++) {
      const i = gy * row + gx * CHANNELS + c
      const left = gx > 0 ? data[i - CHANNELS] : 0
      const right = gx < n - 1 ? data[i + CHANNELS] : 0
      scratch[i] = (left + data[i] + right) / 3
    }
  }
  for (let gy = 0; gy < n; gy++) {
    for (let gx = 0; gx < n; gx++) {
      const i = gy * row + gx * CHANNELS + c
      const up = gy > 0 ? scratch[i - row] : 0
      const down = gy < n - 1 ? scratch[i + row] : 0
      const blurred = (up + scratch[i] + down) / 3
      data[i] = (data[i] + mix * (blurred - data[i])) * keep
    }
  }
}

export function updateField(field, dt, params) {
  for (let c = 0; c < CHANNELS; c++) {
    diffuseAndDecayChannel(field, c, params.diffuse * dt, Math.exp(-dt / params.tau[c]))
  }
}
