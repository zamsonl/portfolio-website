import rows from './land.js'

const rad = Math.PI / 180
function point(lon, lat) {
  const r = Math.cos(lat * rad)
  return [r * Math.sin(lon * rad), Math.sin(lat * rad), r * Math.cos(lon * rad)]
}
const kl = point(101.69, 3.14)
function route(lon, lat) {
  const end = point(lon, lat)
  return Array.from({ length: 64 }, (_, i) => {
    const t = i / 63
    const p = kl.map((v, k) => v * (1 - t) + end[k] * t)
    const scale = (1 + Math.sin(t * Math.PI) * 0.19) / Math.hypot(...p)
    return p.map((v) => scale * v)
  })
}

export function connect(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dots = []
  rows.forEach((ranges, row) => {
    const lat = -89 + 1.25 * row,
      delta = 1.25 / Math.cos(lat * rad)
    for (let i = 0; i < ranges.length; i += 2) {
      for (let j = ranges[i]; j <= ranges[i + 1]; j++) dots.push(point(j * delta, lat))
    }
  })
  const links = [
    [139.7, 35.68],
    [55.3, 25.2],
    [151, -34],
    [31, -25],
    [78, 28],
    [121, 14],
    [37, 55],
    [106, -6],
    [127, 37],
    [14, 48],
    [113, -31],
  ].map((v) => route(...v))
  let frame,
    active = false,
    still = true,
    angle = 0,
    pitch = 0,
    yaw = 0,
    last = 0
  let width,
    height,
    progress = 1
  const host = canvas.parentNode
  function draw() {
    ctx.clearRect(0, 0, width, height)
    const r = Math.min(width * 0.345, height * 0.447)
    const cx = width * 0.5,
      cy = height * 0.53
    const a = (100 - 46 * (1 - progress) + Math.sin(angle * 0.34) * 19 + yaw) * rad
    const b = (15 + pitch) * rad
    const c = Math.cos(a),
      s = Math.sin(a),
      d = Math.cos(b),
      h = Math.sin(b)
    function project([x, y, z]) {
      const front = x * s + z * c
      return [cx + r * (x * c - z * s), cy - r * (y * d - front * h), y * h + front * d]
    }
    function circle(x, y, r, fill) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.41)
    for (const [stop, color] of [
      [0, '#100d27'],
      [0.59, '#231445'],
      [0.69, '#432979'],
      [0.706, '#9160eb'],
      [0.71, '#6733c788'],
      [0.8, '#6d31df33'],
      [1, '#43158500'],
    ])
      glow.addColorStop(stop, color)
    circle(cx, cy, r * 1.41, glow)
    for (const p of dots) {
      const [x, y, z] = project(p)
      if (z < 0) continue
      ctx.fillStyle = z > 0.82 ? '#cfb2ff' : z > 0.38 ? '#a887ee' : '#8e6be5'
      const size = Math.max(1, r * 0.0102)
      ctx.fillRect(x, y, size * Math.min(1, z + 0.27), size)
    }
    links.forEach((link, index) => {
      const coords = link.map(project)
      const phase = (angle * 0.32 + index * 0.391) % 1
      const first = coords[0],
        end = coords.at(-1)
      if (first[2] < 0) return
      const color = index % 3 === 0 ? '#ff6d97' : index % 3 === 1 ? '#85d6ff' : '#d4afff'
      ctx.strokeStyle = color + 'a1'
      ctx.lineWidth = 0.95
      ctx.beginPath()
      for (const [x, y, z] of coords) {
        if (z < 0 && Math.hypot(x - cx, y - cy) < r) break
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      if (end[2] > 0) circle(end[0], end[1], 2.25, color)
      const [x, y, z] = coords[Math.floor(phase * 63)]
      if (z > 0) {
        circle(x, y, 6, color + '40')
        circle(x, y, 2.2, 'white')
      }
    })
    const [x, y] = project(kl)
    const ripple = (angle * 0.62) % 1
    circle(x, y, 9 + 24 * ripple, 'rgba(255,186,248,' + (1 - ripple) * 0.34 + ')')
    circle(x, y, 5.2, '#fff')
    ctx.font = '500 ' + Math.max(10, Math.min(13, r * 0.059)) + 'px Mono, monospace'
    const label = 'KUALA LUMPUR'
    const tw = ctx.measureText(label).width + 18
    ctx.fillStyle = '#100e20'
    ctx.fillRect(x - tw / 2, y + 14, tw, 24)
    ctx.fillStyle = '#f7eeff'
    ctx.textAlign = 'center'
    ctx.fillText(label, x, y + 30)
  }
  function tick(t) {
    frame = 0
    if (!active || document.hidden || document.querySelector('dialog[open]')) return
    if (t - last >= 32 || still) {
      angle += still ? 0 : Math.min(t - last, 65) * 0.001
      last = t
      draw()
    }
    if (!still) wake()
  }
  function wake() {
    if (!frame && active) frame = requestAnimationFrame(tick)
  }
  function resize() {
    width = canvas.offsetWidth
    height = canvas.offsetHeight
    const scale = Math.min(2, devicePixelRatio)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    wake()
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([e]) => {
    active = e.isIntersecting
    wake()
  }).observe(canvas)
  document.addEventListener('visibilitychange', wake)
  document.querySelectorAll('dialog').forEach((el) => el.addEventListener('close', wake))
  host.addEventListener('pointermove', (e) => {
    if (still || e.pointerType !== 'mouse') return
    const rect = host.getBoundingClientRect()
    yaw = (e.clientX / innerWidth - 0.5) * 24
    pitch = ((e.clientY - rect.top) / rect.height - 0.5) * 18
  })
  return {
    motion(stop) {
      still = stop
      if (stop) {
        yaw = pitch = angle = 0
        progress = 1
      }
      wake()
    },
    scroll(t) {
      progress = t
    },
  }
}
