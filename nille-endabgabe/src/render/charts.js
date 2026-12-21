import * as THREE from 'three'

const WIDTH = 512
const HEIGHT = 320
const PANEL_WIDTH = 12
const PANEL_HEIGHT = 7.5
const PLOT = { left: 44, right: 492, top: 62, bottom: 290 }
const PAPER = '#f4f1e8'
const INK = '#222'
const FONT = 'system-ui, -apple-system, sans-serif'
const LINE_WIDTH = 2.5
const HEADROOM = 1.1
const GROW_SECONDS = 0.5

function plotValue(value, range) {
  return range ? (value - range[0]) / (range[1] - range[0]) : value
}

export function createChart(title, series) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(PANEL_WIDTH, PANEL_HEIGHT),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )

  let drawnLength = -1
  let drawnGrowth = -1
  let grownAt = 0

  function drawFrame() {
    context.fillStyle = PAPER
    context.fillRect(0, 0, WIDTH, HEIGHT)
    context.fillStyle = INK
    context.font = `600 22px ${FONT}`
    context.textBaseline = 'alphabetic'
    context.fillText(title, 20, 34)
    context.strokeStyle = INK
    context.lineWidth = 1.5
    context.beginPath()
    context.moveTo(PLOT.left, PLOT.top)
    context.lineTo(PLOT.left, PLOT.bottom)
    context.lineTo(PLOT.right, PLOT.bottom)
    context.stroke()
  }

  function drawLegend() {
    if (series.length < 2) return
    context.font = `15px ${FONT}`
    context.textBaseline = 'middle'
    let x = PLOT.left + 12
    for (const { label, color } of series) {
      context.fillStyle = color
      context.fillRect(x, 48, 14, 4)
      context.fillStyle = INK
      context.fillText(label, x + 19, 50)
      x += 30 + context.measureText(label).width
    }
  }

  function drawLines(stats, length, growth) {
    let max = 1
    for (const { key, range } of series) {
      for (const value of stats[key]) {
        const plotted = plotValue(value, range)
        if (plotted > max) max = plotted
      }
    }
    const width = PLOT.right - PLOT.left
    const height = PLOT.bottom - PLOT.top
    const xAt = (i) => PLOT.left + (i * width) / (length - 1)
    const yAt = (value) => PLOT.bottom - (value / (max * HEADROOM)) * height
    context.lineWidth = LINE_WIDTH
    context.lineJoin = 'round'
    context.lineCap = 'round'
    for (const { key, range, color } of series) {
      const values = stats[key]
      context.strokeStyle = color
      context.beginPath()
      let penDown = false
      for (let i = 0; i < length; i++) {
        const value = plotValue(values[i], range)
        if (!Number.isFinite(value)) {
          penDown = false
          continue
        }
        let x = xAt(i)
        let y = yAt(value)
        const isGrowing = i === length - 1 && penDown
        if (isGrowing) {
          const previousX = xAt(i - 1)
          const previousY = yAt(plotValue(values[i - 1], range))
          x = previousX + (x - previousX) * growth
          y = previousY + (y - previousY) * growth
        }
        if (penDown) context.lineTo(x, y)
        else context.moveTo(x, y)
        penDown = true
      }
      context.stroke()
    }
  }

  return {
    mesh,
    update(stats, time) {
      const length = stats[series[0].key].length
      if (length !== drawnLength) {
        drawnLength = length
        drawnGrowth = -1
        grownAt = time
      }
      const growth = Math.min((time - grownAt) / GROW_SECONDS, 1)
      if (growth === drawnGrowth) return
      drawnGrowth = growth
      drawFrame()
      drawLegend()
      if (length >= 2) drawLines(stats, length, growth)
      texture.needsUpdate = true
    },
  }
}
