// Each print has its own coordinate system. Only draw the visible prints,
// and only while scroll or pointer position is changing.
const { sin, cos, PI } = Math,
  tau = 2 * PI
function knot(c, w, h, t, coil = false) {
  const k = Math.min(w * 0.49, h * (coil ? 0.52 : 0.76)),
    count = coil ? 82 : 248
  const parts = []
  function point(a) {
    const b = coil ? 1 : 2
    const rad = coil ? 0.62 : 0.57 + 0.19 * cos(3 * a + 0.32)
    let x = rad * cos(a * b),
      y = rad * sin(a * b),
      z = coil ? 0.26 * sin(3 * a + t) : 0.34 * sin(3 * a + 0.32)
    const u = coil ? 0.73 + sin(t) * 0.26 : 0.64 + sin(t) * 0.35,
      f = t * 0.51
    ;[y, z] = [y * cos(u) - z * sin(u), y * sin(u) + z * cos(u)]
    return [x * cos(f) - y * sin(f), y * cos(f) + x * sin(f), z]
  }
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count + 0.006 * t,
      [x, y, z] = point(a),
      q = point(a + 0.001)
    const dx = q[0] - x,
      dy = q[1] - y,
      dz = q[2] - z
    const size = (coil ? 0.255 + 0.06 * cos(4 * a + t) : 0.268) * (1 + z * 0.18)
    parts.push({
      x: x * k,
      y: y * k,
      z,
      r: k * size,
      slant: Math.atan2(dy, dx),
      s: Math.max(0.045, Math.abs(dz) / Math.hypot(dx, dy, dz)),
      hot: coil && i < 8,
    })
  }
  parts.sort((a, b) => a.z - b.z)
  c.translate(w * 0.5, h * 0.5)
  // Light on the edges of machined discs
  const steel = c.createLinearGradient(0, -k * 0.93, k * 0.32, k * 0.65)
  for (const [p, val] of [
    [0, '#484843'],
    [0.14, '#161616'],
    [0.26, '#d1d1ca'],
    [0.38, '#333'],
    [0.45, '#151515'],
    [0.6, '#8f8f8b'],
    [0.75, '#373738'],
    [0.88, '#d5d4d0'],
    [1, '#222'],
  ])
    steel.addColorStop(p, val)
  for (const { x, y, z, r, s, slant, hot } of parts) {
    c.beginPath()
    c.ellipse(x, y, r * s, r, slant, 0, tau)
    c.fillStyle = hot ? '#ff510d' : z < -0.1 ? '#0d0d0b' : '#181817'
    c.fill()
    c.lineWidth = Math.max(0.9, k * (coil ? 0.005 : 0.0028))
    c.strokeStyle = hot ? '#922a0a' : steel
    c.stroke()
  }
}
function terrain(c, w, h, t) {
  c.translate(w * 0.5, h * 0.53)
  c.rotate(-0.21)
  const layers = 86
  for (let i = 0; i < layers; i++) {
    const v = (i / layers) * 2 - 1
    c.beginPath()
    for (let j = 0; j <= 200; j++) {
      const x = j / 100 - 1
      const a = x + 0.13 * sin(5 * v + t) + 0.07 * sin(t)
      const amp = Math.exp(-a * a * 9 - v * v * 2.7)
      const y =
        v * 0.43 -
        amp * (0.49 + 0.16 * sin(19 * x + 8 * v + t * 2) + 0.14 * sin(14 * v + t)) +
        0.07 * sin(v * 7 + 7 * x - t)
      c.lineTo(x * w * 0.74, y * h)
    }
    c.strokeStyle = i % 13 === 0 ? '#fff' : '#a4f2ff'
    c.lineWidth = i % 13 === 0 ? 1.8 : 1
    c.stroke()
    c.lineTo(w, h)
    c.lineTo(-w, h)
    c.closePath()
    c.fillStyle = '#1239ee'
    c.fill()
  }
}
function echo(c, w, h, t) {
  c.translate(w / 2, h / 2)
  c.rotate(-0.33 + t * 0.11)
  const k = Math.min(w, h) * 0.48
  for (let i = 0; i < 75; i++) {
    const d = 0.99 - i / 101,
      a = d * 4 + t
    c.beginPath()
    c.ellipse(sin(a) * k * 0.23, cos(a) * k * 0.08, d * k, d * k * 0.82, a * 0.34, 0, tau)
    c.strokeStyle = '#11110f'
    c.lineWidth = 0.009 * k
    c.stroke()
  }
  c.beginPath()
  c.arc(sin(0.26 * 4 + t) * 0.23 * k, cos(0.26 * 4 + t) * 0.08 * k, 0.195 * k, 0, tau)
  c.fillStyle = '#ff500b'
  c.fill()
}
function lattice(c, w, h, t) {
  c.translate(w / 2, h / 2)
  const k = Math.min(w, h) * 0.49
  const cells = []
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++)
      for (let z = -6; z <= 6; z++) {
        const d = Math.hypot(i, j, z)
        if (d > 6.3 || d < 4.5) continue
        const a = 0.46 * t + z * 0.11,
          b = t * 0.36 + 0.28
        const x = i * cos(a) - j * sin(a),
          y = i * sin(a) + j * cos(a)
        const v = y * cos(b) - z * sin(b),
          depth = z * cos(b) + y * sin(b)
        cells.push([depth, (x * k) / 7.3, (v * k) / 7.3, k * 0.037 * (1 + depth / 12), z === 0])
      }
  cells.sort((a, b) => a[0] - b[0])
  for (const [d, x, y, r, light] of cells) {
    c.fillStyle = light ? '#f9f9f2' : '#211933'
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
}
const draw = { torus: knot, terrain, echo, lattice, coil: (...args) => knot(...args, true) }
export function prints(motion) {
  const all = Array.from(document.querySelectorAll('[data-art]'))
  const active = new Set(),
    invalid = new Set(all)
  let frame = 0
  function paint() {
    frame = 0
    for (const canvas of active) {
      const b = canvas.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio, 2, 2000 / b.width)
      const t = motion.paused ? 1.35 : (3.8 * (innerHeight - b.top)) / (innerHeight + b.height)
      if (!invalid.has(canvas) && Math.abs(canvas.time - t) < 0.002) continue
      invalid.delete(canvas)
      canvas.time = t
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h) continue
      const c = canvas.getContext('2d')
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, w, h)
      draw[canvas.dataset.art](c, w, h, t)
    }
  }
  function update() {
    if (!frame && active.size) frame = requestAnimationFrame(paint)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? active.add(e.target) : active.delete(e.target)
      update()
    },
    { rootMargin: '180px' },
  )
  all.forEach((el) => observer.observe(el))
  addEventListener('scroll', update, { passive: true })
  addEventListener('resize', () => {
    all.forEach((el) => invalid.add(el))
    update()
  })
  return update
}
