import { createCast } from './cast.js'
import { prints } from './prints.js'

const $ = (selector) => document.querySelector(selector)
const prefers = matchMedia('(prefers-reduced-motion: reduce)')
const state = { paused: prefers.matches, progress: 0 }
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
function localTime() {
  $('time').textContent = clock.format(new Date()) + ' MYT'
}
localTime()
setInterval(localTime, 1000)

const menu = $('.menu')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
  $('#nav').classList.toggle('open', open)
}
menu.addEventListener('click', () => toggle(menu.getAttribute('aria-expanded') === 'false'))
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggle(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    toggle(false)
    menu.focus()
  }
})

const repaint = prints(state)
const toggleMotion = $('.motion')
let animation,
  started = false
function animate() {
  if (!window.ScrollTrigger || !window.gsap) return
  gsap.registerPlugin(ScrollTrigger)
  ScrollTrigger.config({ ignoreMobileResize: true })
  animation = gsap.matchMedia()
  animation.add(
    {
      regular: '(min-width:761px)',
      mobile: '(max-width:760px)',
      portrait: '(max-aspect-ratio:19/20)',
      short: '(min-width:530px) and (max-height:550px)',
    },
    (ctx) => {
      const compact = !ctx.conditions.short && (ctx.conditions.mobile || ctx.conditions.portrait)
      const seq = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.intro',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.42,
          invalidateOnRefresh: true,
        },
      })
      seq
        .to('h1', { y: () => -Math.max(innerHeight * 0.57, innerWidth * 0.36), duration: 0.45 }, 0)
        .to('.identity,.turn,.scroll', { autoAlpha: 0, y: -45, duration: 0.25 }, 0)
        .fromTo(
          '.cast',
          { xPercent: -50, x: 0, y: 0, scale: 1 },
          {
            xPercent: -50,
            x: () => innerWidth * (compact ? 0.5 : 0.757) - $('.cast').offsetLeft,
            y: () =>
              compact
                ? innerHeight * 0.339 - ($('.cast').offsetTop + $('.cast').offsetHeight / 2)
                : -innerHeight * 0.09,
            scale: () =>
              compact
                ? Math.min(0.94, (innerHeight * 0.53) / $('.cast').offsetHeight)
                : Math.min(1.08, (innerWidth * 0.5) / $('.cast').offsetHeight),
            duration: 0.69,
            ease: 'power2.inOut',
          },
          0.015,
        )
        .to(state, { progress: 0.79, duration: 0.94 }, 0)
        .to('.motion', { autoAlpha: 0, duration: 0.18 }, 0.17)
        .to('.cast', { '--veil': compact ? '7%' : '30%', duration: 0.22 }, 0.18)
        .fromTo(
          '.statement',
          { autoAlpha: 0, y: 58, yPercent: compact ? 0 : -50 },
          { autoAlpha: 1, y: 0, yPercent: compact ? 0 : -50, duration: 0.37 },
          0.315,
        )

      gsap.utils.toArray('.piece').forEach((item, i) => {
        gsap.fromTo(
          item.querySelector('.frame'),
          { clipPath: 'inset(12% 4% 0% round 32px)' },
          {
            clipPath: 'inset(0% 0% 0% round 16px)',
            ease: 'none',
            scrollTrigger: { trigger: item, start: 'top 105%', end: 'top 54%', scrub: 0.35 },
          },
        )
        gsap.from(item.querySelector('.piece-caption'), {
          y: 20,
          opacity: 0,
          duration: 0.6,
          scrollTrigger: { trigger: item, start: 'bottom 106%', once: true },
        })
      })
      for (const el of gsap.utils.toArray('.section-title,.bio p,.record')) {
        gsap.from(el, {
          y: 42,
          autoAlpha: 0,
          ease: 'power2.out',
          duration: 0.8,
          scrollTrigger: { trigger: el, start: 'top 97%', once: true },
        })
      }
      gsap.from('.reach', {
        yPercent: 34,
        scale: 0.88,
        ease: 'none',
        scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.35 },
      })
    },
  )
}
function motion(paused) {
  state.paused = paused
  toggleMotion.setAttribute('aria-pressed', String(!paused))
  toggleMotion.querySelector('span').textContent = paused ? 'Motion off' : 'Motion on'
  document.documentElement.classList.toggle('still', paused)
  if (paused) {
    animation?.revert()
    state.progress = 0
  } else {
    if (!started) {
      started = true
      createCast($('.cast'), state).catch(() => $('.cast').classList.remove('live'))
    }
    state.wake?.()
    animate()
  }
  repaint()
}
toggleMotion.addEventListener('click', () => motion(!state.paused))
prefers.addEventListener('change', (e) => motion(e.matches))
function start() {
  motion(prefers.matches || !window.ScrollTrigger)
  document.fonts.ready.then(() => window.ScrollTrigger?.refresh())
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
else start()

// Use native scroll so links, the keyboard and direct URLs all reach the same sections.
const aliases = {
  samples: 'purple',
  models: 'workflow',
  training: 'about',
  lab: 'purple',
  ai: 'workflow',
  ezforge: 'projects',
  dashboards: 'demos',
}
function destination(id) {
  return document.getElementById(aliases[id] || id)
}
for (const a of document.querySelectorAll('a[href^="#"]')) {
  a.addEventListener('click', (e) => {
    const id = a.hash.slice(1),
      el = destination(id)
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (location.hash !== a.hash) history.pushState(null, '', a.hash)
    el.scrollIntoView({ behavior: state.paused ? 'instant' : 'smooth' })
    if (!el.hasAttribute('tabindex') && !el.matches('button')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  })
}
if (aliases[location.hash.slice(1)]) destination(location.hash.slice(1)).scrollIntoView()

const sheet = $('#case'),
  lightbox = $('#view'),
  article = $('article')
function openCase(id) {
  const source = document.getElementById('case-' + id)
  if (!source) return
  article.replaceChildren(source.content.cloneNode(true))
  article.querySelector('h2').id = 'case-name'
  sheet.dataset.current = id
  sheet.querySelector('.micro').textContent = source.dataset.section
  sheet.showModal()
  sheet.scrollTop = 0
}
document.querySelectorAll('[data-case]').forEach((btn) => {
  btn.setAttribute('aria-haspopup', 'dialog')
  btn.addEventListener('click', () => openCase(btn.dataset.case))
})
article.addEventListener('click', (e) => {
  const btn = e.target.closest('.zoom')
  if (!btn) return
  const picture = btn.querySelector('img'),
    full = lightbox.querySelector('img')
  full.src = picture.src
  full.alt = picture.alt
  lightbox.showModal()
})
for (const dialog of [sheet, lightbox]) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const b = dialog.getBoundingClientRect()
    if (
      dialog === lightbox ||
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      dialog.close()
  })
}
sheet.addEventListener('close', () => article.replaceChildren())
lightbox.addEventListener('close', () => lightbox.querySelector('img').removeAttribute('src'))
