// Orthographic projection matching the Blender camera. The traces start
// beneath the four rows of pins on a plane at the base of the socket.
export function circuit(board) {
  const canvas = board.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  const layer = document.createElement('canvas'),
    ink = layer.getContext('2d')
  let radius,
    ratio,
    id = 0,
    time = 0,
    last = 0,
    visible = false,
    paused = false,
    mode = 'purple'
  const paths = []
  const palette = {
    purple: ['#ff347a', '#7351ff', '#477eff', '#c378ff'],
    red: ['#fe2946', '#ff783d', '#ff2567', '#e92245'],
    blue: ['#2672ff', '#49bcff', '#41e3ff', '#3c57ff'],
  }
  let seed = 286
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let j = 0; j < 4; j++) {
    const angle = (j * Math.PI) / 2
    function pin(u, v) {
      let x = u * Math.cos(angle) + v * Math.sin(angle),
        y = u * Math.sin(angle) - v * Math.cos(angle)
      return [0.903 * x + 0.429 * y, 0.308 * x - 0.648 * y + 0.552]
    }
    for (let i = -18; i <= 18; i++) {
      if (i % 6 === 0 && i !== 0) continue
      const u = i * 0.131,
        len = 3.42 + random() * 0.32 + Math.abs(i % 6) * 0.13
      const bend = i * 0.075
      const end = random() > 0.35 ? 9.5 : len + Math.abs(bend) + 0.4 + random() * 1.6
      const points = [pin(u, 2.91), pin(u, len), pin(u + bend, len + Math.abs(bend)), pin(u + bend, end)]
      const path = new Path2D()
      let length = 0
      points.forEach(([x, y], index) => {
        if (!index) path.moveTo(x, y)
        else {
          path.lineTo(x, y)
          length += Math.hypot(x - points[index - 1][0], y - points[index - 1][1])
        }
      })
      paths.push({
        path,
        points,
        length,
        color: j === 3 || (j === 0 && i <= 0) ? 0 : j === 1 || (j === 2 && i < 0) ? 2 : 3,
        delay: random(),
        speed: random() * 0.22 + 0.13,
        active: random() < 0.37,
        hot: random(),
      })
    }
  }
  function coordinates(c) {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, 2 * radius, 2 * radius)
    c.setTransform(ratio, 0, 0, ratio, radius, radius * 0.945)
    c.lineCap = 'round'
    c.lineJoin = 'round'
  }
  function background() {
    coordinates(ink)
    for (const { path, hot, color, points } of paths) {
      ink.lineWidth = hot > 0.78 ? 0.026 : 0.013
      ink.strokeStyle = palette[mode][color] + (hot > 0.78 ? '8a' : '58')
      ink.stroke(path)
      const [x, y] = points[3]
      ink.beginPath()
      ink.arc(x, y, 0.05, 0, Math.PI * 2)
      ink.stroke()
      if (hot < 0.46) {
        const [a, b] = points[2]
        ink.fillStyle = palette[mode][color] + '57'
        ink.fillRect(a - 0.035, b - 0.035, 0.07, 0.07)
      }
    }
  }
  function draw() {
    coordinates(ctx)
    ctx.save()
    ctx.resetTransform()
    ctx.drawImage(layer, 0, 0)
    ctx.restore()
    const f = radius / 820
    for (const { active, path, color, delay, speed, length } of paths) {
      if (!active) continue
      const tint = palette[mode][color]
      const start = ((time * speed + delay) % 1) * (length + 1) - 0.6
      ctx.setLineDash([0.43, length + 1.5])
      ctx.lineDashOffset = -start
      ctx.lineWidth = 0.065
      ctx.strokeStyle = tint + '4f'
      ctx.stroke(path)
      ctx.lineWidth = 0.027
      ctx.strokeStyle = tint
      ctx.shadowColor = tint
      ctx.shadowBlur = 8 * f
      ctx.stroke(path)
      ctx.setLineDash([0.095, length + 1.5])
      ctx.lineDashOffset = -start - 0.32
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 0.021
      ctx.stroke(path)
      ctx.shadowBlur = 0
    }
  }
  function resize() {
    radius = Math.min(1296, Math.round(board.clientWidth * Math.min(2, devicePixelRatio)))
    if (!radius) return
    ratio = (radius * (board.querySelector('.chip').offsetWidth / board.offsetWidth)) / 8.85
    canvas.width = canvas.height = layer.width = layer.height = 2 * radius
    background()
    draw()
  }
  function tick(t) {
    id = 0
    if (!visible || paused || document.hidden || document.querySelector('dialog[open]')) return
    if (t - last > 32) {
      time += Math.min(0.06, (t - last) * 0.001)
      draw()
      last = t
    }
    wake()
  }
  function wake() {
    if (!id && visible && !paused) id = requestAnimationFrame(tick)
  }
  new ResizeObserver(resize).observe(board)
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    wake()
  }).observe(board)
  document.addEventListener('visibilitychange', wake)
  document.querySelectorAll('dialog').forEach((el) => el.addEventListener('close', wake))
  return {
    focus(team) {
      mode = team
      background()
      draw()
    },
    motion(stop) {
      paused = stop
      wake()
    },
  }
}
