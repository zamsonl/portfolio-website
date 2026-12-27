import { connect } from './globe.js'
// Artwork shared by the project index and the expanded investigations.
const q = (node, selector) => node.querySelector(selector)
const list = (node, selector) => Array.from(node.querySelectorAll(selector))
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const img = (src) => '<img loading="lazy" draggable="false" alt="" src="' + src + '">'
const svg = (viewBox, body) => '<svg aria-hidden="true" viewBox="' + viewBox + '">' + body + '</svg>'
const layers = (name) =>
  '<span class="layers">' + many(3, (i) => img('edition/' + name + i + '.webp?v=2')) + '</span>'
const railLabels = ['Infostealer', 'Genuine installer']

function terminal() {
  return (
    '<span class="monitor">' +
    img('edition/console.webp') +
    '<span class="phosphor">' +
    img('assets/c2-console-full.png') +
    '<i></i></span></span>'
  )
}

function network() {
  const paths = [
    'M50 31 V48 L116 102 H148 L209 163',
    'M200 31 V69 L243 112 V151',
    'M350 31 V71 L292 129 V153',
    'M500 31 V48 L428 111 H397 L341 167',
  ]
  const wires = paths
    .map(
      (d, i) =>
        '<g style="--i:' +
        i +
        '"><path d="' +
        d +
        '"/><path class="bit" pathLength="100" d="' +
        d +
        '"/><circle cx="' +
        (50 + i * 150) +
        '" cy="31" r="3.5"/></g>',
    )
    .join('')
  return (
    svg(
      '0 0 550 200',
      wires +
        ['FortiGate', 'Wi-Fi', 'Zeek', 'Windows']
          .map((s, i) => '<text x="' + (50 + i * 150) + '" y="16">' + s + '</text>')
          .join(''),
    ) + layers('stack')
  )
}

function rotor() {
  const blades = many(
    16,
    (i) =>
      '<path transform="rotate(' +
      i * 22.5 +
      ')" d="M-9 -11 Q-21 -33 -10 -46 Q-3 -50 7 -48 Q-8 -32 0 -14Z" />',
  )
  return (
    '<span class="rotor">' +
    svg(
      '-50 -50 100 100',
      blades + '<circle r="16"/><circle r="14"/><path d="M-5 4l4 -8 M0 4l4 -8 M5 4l4 -8" />',
    ) +
    '</span>'
  )
}

function timeBand(i) {
  const x = i ? 200 : 0,
    width = i ? 43.14 : 600
  const rails = many(16, (j) => {
    const y = 7 + j * 2.6
    let d = 'M' + x + ' ' + y
    for (let k = 1; k <= 60; k++) {
      const t = k / 60
      const wave = Math.sin(t * 15 + j * 0.21) * Math.sin(t * Math.PI)
      d += ' L' + (x + t * width).toFixed(1) + ' ' + (y + wave * 5).toFixed(1)
    }
    return '<path d="' + d + '"/>'
  })
  return (
    '<span class="time-label">' +
    railLabels[i] +
    '<b>' +
    (i ? '11 s' : '2 min 33 s') +
    '</b></span><span class="time-band">' +
    svg('0 0 600 54', rails) +
    '</span>'
  )
}

function trace() {
  return (
    '<span class="bands">' +
    timeBand(0) +
    timeBand(1) +
    '<span class="cursor"></span><span class="time-label clock"><span>14:31:37</span><span>14:34:10</span></span></span>'
  )
}

// Six switches share the same two rendered sheets. The deck stays fixed as the caps move.
function switches() {
  return (
    '<div class="checkins" role="group" aria-label="Select a check-in in the 60-second replay">' +
    many(
      6,
      (i) =>
        '<button type="button" style="--index:' +
        i +
        '" aria-pressed="false" aria-label="Check-in ' +
        (i + 1) +
        ' at ' +
        (10 * i + 5) +
        ' seconds"></button>',
    ) +
    '</div>'
  )
}

export function checkins(root, output, select) {
  const keys = list(root, '.checkins button')
  keys.forEach((key, index) => key.addEventListener('click', () => select(index + 1)))
  return (count) => {
    keys.forEach((key, i) => {
      key.classList.toggle('lit', i < count)
      key.setAttribute('aria-pressed', String(i === count - 1))
    })
    output.textContent = count === 6 ? 'Wazuh alert' : count + ' of 6'
    output.classList.toggle('alert', count === 6)
  }
}

const tools = [
  ['Qwen', 'edition/qwen-mark.svg'],
  ['Ollama', 'edition/ollama-mark.svg'],
  ['Kaggle', 'edition/kaggle-mark.svg'],
  ['Colab', 'edition/colab-mark.svg'],
  ['Claude Code', 'edition/claude-mark.svg'],
  ['Kiro', 'assets/kiro-logo-transparent.svg'],
  ['Bionic', 'assets/bionic.png'],
  ['Bonsai', 'assets/bonsai.svg'],
]
function gpu() {
  const marks = tools
    .map(([name, src]) => '<span title="' + name + '">' + img(src) + '<span>' + name + '</span></span>')
    .join('')
  return (
    '<span class="board-gpu">' +
    img('edition/gpu0.webp') +
    rotor() +
    rotor() +
    '</span><span class="tool-marks">' +
    marks +
    '</span>'
  )
}

const graphics = {
  lab: terminal,
  vsix: () => layers('module'),
  rack: network,
  switches,
  trace,
  gpu,
  store: () => '<span class="store-window">' + img('assets/ezforge-january-2027.png') + '<i></i></span>',
  screens: () =>
    '<span class="display-stack">' +
    ['alert-console', 'traffic-map', 'packet-highway'].map((f) => img('assets/' + f + '.jpg')).join('') +
    '</span>',
}

function render(root) {
  for (const node of list(root, '[data-scene]')) {
    node.innerHTML = graphics[node.dataset.scene]()
    if (node.closest('article')) node.classList.add('running')
  }
}

// Limit repeating CSS animations to exhibits that are in view.
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) e.target.classList.toggle('running', e.isIntersecting)
})

function setupGallery(root) {
  for (const gallery of list(root, '[data-gallery]')) {
    const tabs = list(gallery, '.rail button'),
      panes = list(gallery, '.gallery-panes > *')
    gallery.dataset.index = 0
    tabs.forEach((tab, index) =>
      tab.addEventListener('click', () => {
        if (tab.getAttribute('aria-pressed') === 'true') return
        const from = +gallery.dataset.index
        gallery.dataset.index = index
        tabs.forEach((t, i) => {
          t.setAttribute('aria-pressed', String(i === index))
          panes[i].hidden = i !== index
        })
        if (canMove()) {
          const dir = index > from ? 1 : -1
          panes[index].animate(
            [
              {
                opacity: 0.3,
                transform:
                  'translateX(' +
                  dir * 26 +
                  'px) rotate(' +
                  (gallery.classList.contains('certs') ? dir * 3 : 0) +
                  'deg)',
              },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 440, easing: 'cubic-bezier(.2,.8,.25,1)' },
          )
        }
      }),
    )
  }
}

function canMove() {
  return (
    !document.documentElement.classList.contains('still') &&
    window.gsap &&
    !matchMedia('(prefers-reduced-motion:reduce)').matches
  )
}

function bindIncident(root, context) {
  const range = q(root, '.scrub'),
    seconds = list(root, '[data-second]'),
    trace = q(root, '.bands')
  const descriptions = [
    'The infostealer starts.',
    'Both processes are running.',
    'The installer has finished.',
    'The infostealer stops after 153 seconds.',
  ]
  function update() {
    const t = +range.value
    const stamp = new Date((14 * 3600 + 31 * 60 + 37 + t) * 1000).toISOString().slice(11, 19)
    const moment = t < 51 ? 0 : t < 62 ? 1 : t < 153 ? 2 : 3
    const text =
      descriptions[moment] +
      (t >= 62 && t < 153
        ? ' The infostealer runs for another ' + (153 - t) + (t === 152 ? ' second.' : ' seconds.')
        : '')
    q(root, 'time').textContent = stamp
    trace.style.setProperty('--elapsed', (100 * t) / 153 + '%')
    range.setAttribute('aria-valuetext', stamp + ' · ' + text)
    q(root, '.finding').textContent = text
    seconds.forEach((b, i) => b.setAttribute('aria-pressed', String(moment === i)))
  }
  let tween
  function seek(v, seconds) {
    tween?.kill()
    if (!canMove()) {
      range.value = v
      update()
      return
    }
    context.add(() => {
      tween = gsap.to(range, { value: v, duration: seconds, ease: 'power2.inOut', onUpdate: update })
    })
  }
  range.addEventListener('input', () => {
    tween?.kill()
    update()
  })
  seconds.forEach((b) => b.addEventListener('click', () => seek(+b.dataset.second, 0.52)))
  range.value = canMove() ? 0 : 62
  update()
  if (canMove()) seek(62, 1.65)
}

function bindReplay(root, context) {
  const block = q(root, '.pulse-demo'),
    btn = q(block, '.replay-pulse')
  let tween, count
  const paint = checkins(block, q(block, '[data-count]'), (value) => {
    tween?.kill()
    step(value)
  })
  function step(value) {
    if (count === value) return
    count = value
    paint(count)
    if (!canMove()) btn.textContent = count === 6 ? 'Start over' : 'Next event'
  }
  function restart() {
    if (!canMove()) {
      step(count === 6 ? 1 : count + 1)
      return
    }
    tween?.kill()
    context.add(() => {
      const clock = { now: 0 }
      tween = gsap.to(clock, {
        now: 60,
        duration: 3.25,
        ease: 'none',
        onUpdate() {
          step(Math.floor((clock.now + 5) / 10))
        },
      })
    })
  }
  btn.addEventListener('click', restart)
  if (canMove()) restart()
  else step(6)
}

export function prepareStudy(root, sheet) {
  render(root)
  setupGallery(root)
  const context = window.gsap?.context(() => {}, root)
  const progress = q(sheet, '.read-meter')
  function track() {
    const total = sheet.scrollHeight - sheet.clientHeight
    progress.style.transform = 'scaleX(' + (total > 0 ? sheet.scrollTop / total : 0) + ')'
  }
  sheet.addEventListener('scroll', track, { passive: true })
  const resize = new ResizeObserver(track)
  resize.observe(root)
  track()
  if (q(root, '.scrub')) bindIncident(root, context)
  if (q(root, '.pulse-demo')) bindReplay(root, context)
  const toggle = q(root, '.toggle-layer')
  toggle?.addEventListener('click', () => {
    const packed = toggle.parentNode.classList.toggle('packed')
    toggle.setAttribute('aria-pressed', String(!packed))
    toggle.textContent = packed ? 'Inspect module' : 'Close package'
  })
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.classList.add('arrived')
        observer.unobserve(target)
      }
    },
    { root: sheet, rootMargin: '0px 0px -5% 0px' },
  )
  for (const el of list(root, '.skill, figure, .numbers, .instrument')) observer.observe(el)
  return () => {
    resize.disconnect()
    observer.disconnect()
    sheet.removeEventListener('scroll', track)
    context?.revert()
  }
}

function badge() {
  const card = document.querySelector('.pass')
  const portrait = q(card, '.print')
  // Synthetic linework on the back of the pass.
  portrait.innerHTML = many(16, (i) => {
    const radius = 4 + i * 3.72
    let d = ''
    const start = i * 2.4,
      end = start + Math.PI * 2 - (i % 4 === 0 ? 0 : 0.17)
    for (let step = 0; step <= 96; step++) {
      const t = start + ((end - start) * step) / 96
      const a = radius * Math.cos(t),
        b = radius * 1.15 * Math.sin(t)
      const x = 94 + a - 0.24 * b + 6 * Math.sin(b * 0.058)
      const y =
        67 +
        b +
        5 * Math.sin(a * 0.063) +
        Math.sin(0.1 * b - 0.09 * a) -
        Math.max(0, b - 21) * 0.15 * Math.cos(a * 0.1)
      const broken = i % 3 !== 0 && step === 17 + ((i * 39) % 65)
      d += (step && !broken ? ' L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2)
    }
    return '<path d="' + d + '"/>'
  })
  card.addEventListener('click', () =>
    card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true')),
  )
  card.addEventListener('pointermove', (e) => {
    if (!canMove() || e.pointerType !== 'mouse') return
    const b = card.getBoundingClientRect()
    card.style.setProperty('--pitch', (0.5 - (e.clientY - b.top) / b.height) * 18 + 'deg')
    card.style.setProperty('--tilt', ((e.clientX - b.left) / b.width - 0.5) * 22 + 'deg')
  })
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--pitch')
    card.style.removeProperty('--tilt')
  })
}

export function portfolio() {
  render(document)
  setupGallery(document)
  badge()
  const globe = connect(document.querySelector('.wave'))
  list(document, '.art,.array,.pass-hanger').forEach((el) => seen.observe(el))
  return {
    motion(stop) {
      globe?.motion(stop)
    },
    scroll() {
      const scrub = (el, end = 'top 33%') => ({
        trigger: el,
        start: 'top 97%',
        end,
        scrub: 0.52,
        invalidateOnRefresh: true,
      })
      for (const art of list(document, '.art')) {
        const trigger = scrub(art)
        const tl = gsap.timeline({ scrollTrigger: trigger, defaults: { ease: 'power2.out' } })
        switch (art.dataset.scene) {
          case 'lab':
            tl.from('.monitor', { rotationY: -31, rotationX: 12, yPercent: 17, scale: 0.71 })
              .from('.phosphor', { clipPath: 'inset(50% 0 50% 0)', ease: 'power3.inOut' }, 0.15)
              .from('.phosphor img', { yPercent: 25 }, 0.26)
            break
          case 'vsix':
            tl.from(q(art, '.layers img:first-child'), { yPercent: -16, xPercent: -10 }, 0)
              .from(q(art, '.layers img:last-child'), { yPercent: 34, xPercent: 7 }, 0)
              .from(q(art, '.layers img:nth-child(2)'), { xPercent: -25, yPercent: 4, opacity: 0 }, 0.21)
            break
          case 'trace':
            tl.fromTo(q(art, '.bands'), { '--elapsed': '0%' }, { '--elapsed': '100%', ease: 'none' })
            break
          case 'screens':
            tl.from(list(art, 'img'), { yPercent: 62, rotation: -9, scale: 0.92, stagger: 0.14 })
            break
          case 'gpu':
            tl.from(q(art, '.board-gpu'), { xPercent: 33, rotation: 14, rotationY: -25 })
              .from(list(art, '.tool-marks > span'), { yPercent: 80, opacity: 0, stagger: 0.04 }, 0.05)
            break
          case 'store':
            tl.from(q(art, '.store-window'), { yPercent: 42, rotate: 5 })
            break
        }
      }
      gsap.from('.array .layers img', {
        xPercent: 24,
        yPercent: -50,
        opacity: 0,
        stagger: 0.16,
        ease: 'power2.out',
        scrollTrigger: scrub('.array', 'center 55%'),
      })
      gsap.from('.array svg', { opacity: 0, y: 24, scrollTrigger: scrub('.array', 'center 55%') })
      gsap.from('.pass-hanger', {
        yPercent: -50,
        rotate: 18,
        transformOrigin: '50% 0',
        ease: 'power2.out',
        scrollTrigger: scrub('.pass-hanger', 'center 60%'),
      })
      gsap.from('.details > *', {
        x: 45,
        opacity: 0.1,
        stagger: 0.18,
        scrollTrigger: scrub('.details', 'bottom 85%'),
      })
      gsap.from('.wave', {
        scale: 0.76,
        yPercent: 25,
        opacity: 0.26,
        scrollTrigger: { ...scrub('footer', 'bottom bottom'), onUpdate: (t) => globe?.scroll(t.progress) },
      })
    },
  }
}
