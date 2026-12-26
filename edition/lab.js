import { circuit } from './circuit.js'
import Lenis from './lenis.js'
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const html = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const board = circuit($('.board'))
const teams = {
  red: [
    'Offensive security',
    'Malware development',
    'I build C++ and Rust samples and run them in isolated Windows VMs. I compare the logs with what I saw in my console.',
    'Malware lab',
    'lab',
  ],
  purple: [
    'Purple team',
    'Malware research',
    'I develop malware in an isolated lab, then write detection rules for the activity Wazuh missed.',
    'Malware lab',
    'lab',
  ],
  blue: [
    'Blue team',
    'Detection engineering',
    'At Palmgold, I used Zeek’s DNS logs to work out which PC was behind a shared firewall address.',
    'SOC case study',
    'palmgold',
  ],
}
let chosen = 'purple',
  paused = reduced.matches,
  animation
let machine,
  engine,
  scroll,
  position = 0
const chip = $('.chip')
const poster = chip.querySelector('img')
const traces = $('.board > canvas')
$('.model').addEventListener('webglcontextlost', () => queueMicrotask(present))
function present() {
  machine?.(position, Math.max(0, shown), html.dataset.team, paused)
  if (!machine || paused || !chip.parentNode.classList.contains('live')) {
    const src = 'edition/' + html.dataset.team + '.webp'
    if (poster.getAttribute('src') !== src) poster.src = src
  }
}
async function enableProcessor() {
  if (navigator.connection?.saveData || engine) return
  engine = import('./processor.js')
  try {
    machine = await (await engine).processor($('.model'))
    present()
  } catch (error) {
    // Keep the pre-rendered version on devices without working WebGL.
    console.warn('Using the still render.', error)
  }
}
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
function time() {
  $('time').textContent = clock.format(new Date())
}
time()
setInterval(time, 1000)
function theme(name) {
  if (html.dataset.team === name) return
  html.dataset.team = name
  board.focus(name)
  present()
}
function select(name) {
  if (chosen === name) return
  chosen = name
  theme(name)
  const [team, field, description, title, id] = teams[name]
  $$('.teams button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.focus === name)))
  $('.role h2').innerHTML = team + '<span> · </span>' + field
  $('.role p').textContent = description
  $('.secondary').firstChild.textContent = title + ' '
  $('.secondary').dataset.case = id
  if (!paused) {
    $('.role').animate(
      [
        { opacity: 0.12, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 330, easing: 'ease-out' },
    )
  }
}
$$('[data-focus]').forEach((b) => b.addEventListener('click', () => select(b.dataset.focus)))
const menu = $('.menu')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
  $('nav').classList.toggle('open', open)
}
menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggle(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('nav').classList.contains('open')) {
    toggle(false)
    menu.focus()
  }
})
const events = $$('.timeline li')
let shown = -1
function update(progress) {
  position = progress
  const count = Math.max(0, Math.min(6, Math.floor((progress - 0.39) * 12)))
  if (count !== shown) {
    events.forEach((li, i) => li.classList.toggle('lit', i < count))
    $('output').textContent = count === 6 ? 'Wazuh alert' : count + ' / 6 events'
    shown = count
  }
  const auto = progress > 0.25
  theme(!auto ? chosen : count === 6 ? 'blue' : count > 2 ? 'purple' : 'red')
  present()
  if (machine) {
    const fraction = Math.min(1, progress * 5)
    traces.style.opacity = 1 - fraction * 0.68
    chip.classList.toggle('inspecting', progress > 0.03)
  }
}
function advance(time) {
  scroll?.raf(time * 1000)
}
function setup() {
  if (!window.ScrollTrigger || !window.gsap) return
  gsap.registerPlugin(ScrollTrigger)
  ScrollTrigger.config({ ignoreMobileResize: true })
  if (matchMedia('(pointer:fine)').matches) {
    scroll = new Lenis({ lerp: 0.12, smoothWheel: true, autoRaf: false })
    scroll.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(advance)
    gsap.ticker.lagSmoothing(0)
  }
  enableProcessor()
  animation = gsap.matchMedia()
  animation.add(
    { wide: '(min-width:901px)', compact: '(max-width:900px)', short: '(max-height:599px)' },
    (context) => {
      const { compact, short } = context.conditions
      update(0)
      if (!short) {
        const t = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.story',
            start: 'top top',
            end: 'bottom bottom',
            scrub: scroll ? 0.2 : 0.32,
            invalidateOnRefresh: true,
          },
          onUpdate: () => update(t.progress()),
        })
        t.to('.dock,.teams', { autoAlpha: 0, y: 22, duration: 0.14 }, 0)
          .to('.headline', { autoAlpha: 0, yPercent: compact ? 0 : -50, y: -72, duration: 0.21 }, 0)
          .fromTo(
            '.device',
            { xPercent: -50, yPercent: compact ? 0 : -50, x: 0, y: 0, scale: 1 },
            {
              xPercent: -50,
              yPercent: compact ? 0 : -50,
              x: () => (compact ? 0 : -$('.scene').clientWidth * 0.51),
              y: () =>
                compact
                  ? $('.scene').offsetHeight * 0.24 - $('.device').offsetTop - $('.device').offsetHeight * 0.5
                  : innerHeight * 0.045,
              scale: compact ? 0.9 : 0.88,
              duration: 0.39,
              ease: 'power2.inOut',
            },
            0.035,
          )
          .fromTo(
            '.replay',
            { yPercent: compact ? 0 : -50, autoAlpha: 0, y: 48 },
            { yPercent: compact ? 0 : -50, autoAlpha: 1, y: 0, duration: 0.2 },
            0.32,
          )
          .to('.timeline', { opacity: 1, duration: 0.1 }, 0.9)
      }
      for (const item of $$('.project,.job,.bio,.section-head,.exp h2,.profile .details,footer h2')) {
        gsap.from(item, {
          y: 38,
          opacity: 0,
          duration: 0.68,
          ease: 'power2.out',
          scrollTrigger: { trigger: item, start: 'top 96%', once: true },
        })
      }
      for (const item of $$('.project')) {
        gsap.fromTo(
          item.querySelector('.art'),
          { '--inspect': '0%' },
          {
            '--inspect': '100%',
            ease: 'none',
            scrollTrigger: { trigger: item, start: 'top bottom', end: 'top 32%', scrub: 0.37 },
          },
        )
      }
      gsap.fromTo(
        '.rack',
        { yPercent: 14, rotation: -4 },
        {
          yPercent: -6,
          rotation: 1,
          ease: 'none',
          scrollTrigger: { trigger: '.office', start: 'top bottom', end: 'bottom 8%', scrub: 0.54 },
        },
      )
      gsap.fromTo(
        '.evidence',
        { y: 25 },
        {
          y: -12,
          scrollTrigger: { trigger: '.job', start: 'top bottom', end: 'bottom 25%', scrub: 0.4 },
        },
      )
    },
  )
}
function setMotion(stop) {
  paused = stop
  html.classList.toggle('still', paused)
  $('.motion').setAttribute('aria-pressed', String(!stop))
  $('.motion').textContent = stop ? 'Motion off' : 'Motion on'
  board.motion(stop)
  if (paused) {
    animation?.revert()
    scroll?.destroy()
    scroll = null
    window.gsap?.ticker.remove(advance)
    update(0)
  } else setup()
}
$('.motion').addEventListener('click', () => setMotion(!paused))
reduced.addEventListener('change', (e) => setMotion(e.matches))
function init() {
  setMotion(reduced.matches || !window.ScrollTrigger)
  document.fonts.ready.then(() => window.ScrollTrigger?.refresh())
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
else init()

function showMore(show) {
  $('#other').hidden = !show
  $('.expand').setAttribute('aria-expanded', String(show))
  $('.expand span').textContent = show ? '−' : '+'
  window.ScrollTrigger?.refresh()
}
$('.expand').addEventListener('click', () => showMore($('#other').hidden))
function revealHash() {
  if (['#workflow', '#projects'].includes(location.hash)) {
    showMore(true)
    $(location.hash).scrollIntoView()
  }
}
addEventListener('hashchange', revealHash)
revealHash()
for (const link of $$('a[href^="#"]')) {
  link.addEventListener('click', (e) => {
    const dest = $(link.hash)
    if (!dest || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (location.hash !== link.hash) history.pushState(null, '', link.hash)
    if (scroll) scroll.scrollTo(dest, { duration: 1.08, easing: (t) => 1 - Math.pow(1 - t, 4) })
    else dest.scrollIntoView({ behavior: paused ? 'instant' : 'smooth' })
    if (link.hash !== '#signal') {
      if (!dest.hasAttribute('tabindex')) dest.tabIndex = -1
      dest.focus({ preventScroll: true })
    }
  })
}
const sheet = $('#case'),
  view = $('#view'),
  article = $('article')
const back = $('.return')
let skillsOffset = 0
function readCase(name, fromSkills = false) {
  const template = $('#case-' + name)
  article.replaceChildren(template.content.cloneNode(true))
  article.querySelector('h2').id = 'case-name'
  sheet.dataset.current = name
  back.hidden = !fromSkills
  $('.bar .micro').textContent = template.dataset.section
  if (!sheet.open) {
    scroll?.stop()
    sheet.showModal()
  } else {
    const heading = article.querySelector('h2')
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }
  sheet.scrollTop = 0
}
for (const button of $$('[data-case]')) {
  button.setAttribute('aria-haspopup', 'dialog')
  button.addEventListener('click', () => readCase(button.dataset.case))
}
article.addEventListener('click', (e) => {
  const link = e.target.closest('[data-read]')
  if (!link) return
  skillsOffset = sheet.scrollTop
  readCase(link.dataset.read, true)
})
back.addEventListener('click', () => {
  const name = sheet.dataset.current
  readCase('skills')
  sheet.scrollTop = skillsOffset
  article.querySelector('[data-read="' + name + '"]').focus({ preventScroll: true })
})
document.addEventListener('click', (e) => {
  const zoom = e.target.closest('.zoom')
  if (!zoom) return
  const img = zoom.querySelector('img')
  $('#view img').src = img.dataset.full || img.src
  $('#view img').alt = img.alt
  scroll?.stop()
  view.showModal()
})
for (const modal of [sheet, view]) {
  modal.addEventListener('close', () => {
    if (!sheet.open && !view.open) scroll?.start()
  })
  modal.querySelector('.close').addEventListener('click', () => modal.close())
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const b = modal.getBoundingClientRect()
    if (
      modal === view ||
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      modal.close()
  })
}
sheet.addEventListener('close', () => article.replaceChildren())
view.addEventListener('close', () => $('#view img').removeAttribute('src'))
