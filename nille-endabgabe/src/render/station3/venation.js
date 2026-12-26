// Runions, Fuhrer, Lane, Federl, Rolland-Lagan, Prusinkiewicz (2005), Modeling and visualization of leaf venation patterns, ACM TOG 24(3), https://www.algorithmicbotany.org/papers/venation.sig2005.html
// Path length as part of the distance after Rodkaew, Chongstitvatana, Siripant, Lursinsap (2003), Particle systems for plant modeling, PMA03
import { poissonDisk, smoothstep } from './noise.js'

const MIDRIB = { spacing: 0.02, step: 0.005, reach: 1, pathWeight: 0 }
const SIDE_VEINS = { spacing: 0.02, step: 0.005, reach: 1, pathWeight: 0.6 }
const SIDE_VEIN_RISE = [0.08, 0.13]
const NET = [
  { spacing: 0.07, step: 0.005, reach: 0.2, pathWeight: 0.5 },
  { spacing: 0.034, step: 0.004, reach: 0.1, pathWeight: 0.35 },
  { spacing: 0.0135, step: 0.003, reach: 0.045, pathWeight: 0.3 },
  { spacing: 0.0056, step: 0.002, reach: 0.018, pathWeight: 0.25 },
]
const SOURCE_TRIES = 7
const TIP_RADIUS = 0.0007
const PIPE_EXPONENT = 3

const distanceOf = (dx, dy) => Math.sqrt(dx * dx + dy * dy)

function growTowards(sources, { spacing, step, reach, pathWeight }, nodes) {
  const columns = Math.ceil(1 / reach) + 2
  const cells = Array.from({ length: columns * columns }, () => [])
  const cellOf = (value) => Math.floor(value / reach) + 1
  const pending = sources.map(([x, y]) => ({ x, y, node: -1, cost: Infinity, reached: false }))
  for (const source of pending) cells[cellOf(source.y) * columns + cellOf(source.x + 0.5)].push(source)

  const costFrom = (source, x, y, path) => distanceOf(source.x - x, source.y - y) + pathWeight * path
  const attract = (node) => {
    const { x, y, path } = nodes[node]
    const column = cellOf(x + 0.5)
    const row = cellOf(y)
    for (let j = row - 1; j <= row + 1; j++)
      for (let i = column - 1; i <= column + 1; i++)
        for (const source of cells[j * columns + i] ?? []) {
          if (source.reached) continue
          const cost = costFrom(source, x, y, path)
          if (cost - pathWeight * path < spacing / 2) source.reached = true
          else if (cost < source.cost) Object.assign(source, { node, cost })
        }
  }
  for (let node = 0; node < nodes.length; node++) attract(node)

  let waiting = pending
  while ((waiting = waiting.filter(({ reached, node }) => !reached && node >= 0)).length) {
    const pulls = new Map()
    for (const source of waiting) {
      if (!pulls.has(source.node)) pulls.set(source.node, [])
      pulls.get(source.node).push(source)
    }
    for (const [parent, pulling] of pulls) {
      const { x, y, path } = nodes[parent]
      const grow = (towards) => {
        let dx = 0
        let dy = 0
        for (const source of towards) {
          const distance = distanceOf(source.x - x, source.y - y)
          dx += (source.x - x) / distance
          dy += (source.y - y) / distance
        }
        const length = distanceOf(dx, dy) || 1
        return { x: x + step * dx / length, y: y + step * dy / length, parent, path: path + step }
      }
      const together = grow(pulling)
      const helps = pulling.some((source) => costFrom(source, together.x, together.y, together.path) < source.cost)
      nodes.push(helps ? together : grow([pulling.reduce((a, b) => (a.cost < b.cost ? a : b))]))
    }
    for (let node = nodes.length - pulls.size; node < nodes.length; node++) attract(node)
  }
}

export function growVeins(random, halfWidthAt, lobeTips) {
  const nodes = [{ x: 0, y: 0, parent: -1, path: 0 }]
  growTowards(Array.from({ length: 10 }, (_, i) => [0.004 * (random() - 0.5), (i + 1) / 10]), MIDRIB, nodes)
  const sideVeins = lobeTips.flatMap((t) => [-1, 1].map((side) => ({
    side,
    tip: t + 0.03 * (random() - 0.5),
    rise: random.range(...SIDE_VEIN_RISE),
    bow: random.range(-0.005, 0.018),
  })))
  for (const s of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1]) {
    growTowards(sideVeins.map(({ side, tip, rise, bow }) => [
      side * s * 0.95 * halfWidthAt(tip),
      tip - rise * (1 - s) - bow * Math.sin(Math.PI * s) + 0.006 * (random() - 0.5),
    ]), SIDE_VEINS, nodes)
  }
  const widest = Math.max(...Array.from({ length: 50 }, (_, i) => halfWidthAt(i / 50)))
  for (const order of NET) {
    const sources = poissonDisk(2 * widest, 1, order.spacing, random, SOURCE_TRIES)
      .map(([x, y]) => [x - widest, y])
      .filter(([x, y]) => Math.abs(x) < halfWidthAt(y) - 0.3 * order.spacing)
    growTowards(sources, order, nodes)
  }
  const flow = new Float64Array(nodes.length)
  for (let i = nodes.length - 1; i > 0; i--) {
    flow[i] ||= 1
    flow[nodes[i].parent] += flow[i]
  }
  nodes.forEach((node, i) => { node.radius = TIP_RADIUS * flow[i] ** (1 / PIPE_EXPONENT) })
  return nodes
}

export function drawVeins(nodes, halfWidthAt, width, height) {
  const image = new Float32Array(width * height)
  const thickest = nodes[0].radius
  const halfWidths = Float32Array.from({ length: height }, (_, row) => Math.max(halfWidthAt((row + 0.5) / height), 1e-3))
  for (let i = 1; i < nodes.length; i++) {
    const { x, y, parent, radius } = nodes[i]
    const from = nodes[parent]
    const dx = x - from.x
    const dy = y - from.y
    const strength = Math.min((radius / thickest) ** 0.22, 1)
    const edge = Math.max(1.5 * radius, 1.8 / height)
    const lastRow = Math.min(Math.ceil((Math.max(y, from.y) + edge) * height), height - 1)
    for (let row = Math.max(Math.floor((Math.min(y, from.y) - edge) * height), 0); row <= lastRow; row++) {
      const across = width / (2 * halfWidths[row])
      const py = (row + 0.5) / height - from.y
      const last = Math.min(Math.ceil((Math.max(x, from.x) + edge) * across + width / 2), width - 1)
      for (let column = Math.max(Math.floor((Math.min(x, from.x) - edge) * across + width / 2), 0); column <= last; column++) {
        const px = (column + 0.5 - width / 2) / across - from.x
        const t = Math.min(Math.max((px * dx + py * dy) / (dx * dx + dy * dy), 0), 1)
        const vein = strength * smoothstep(edge, 0.3 * edge, distanceOf(px - t * dx, py - t * dy))
        const texel = row * width + column
        if (vein > image[texel]) image[texel] = vein
      }
    }
  }
  return image
}
