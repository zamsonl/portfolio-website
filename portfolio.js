'use strict';

// A fresh visit always starts on the hero. The research tab is an explicit
// choice inside Work, never a landing page left over from an earlier visit.
history.scrollRestoration = 'manual';
const reloading = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (location.hash === '#research' || (reloading && ['#work','#purple'].includes(location.hash))) {
  history.replaceState(null, '', location.pathname + location.search);
}

const one = selector => document.querySelector(selector);
const nav = one('.nav');
const menu = one('.nav__toggle');
const small = matchMedia('(max-width: 760px)');
const sections = [...document.querySelectorAll('main > section, footer.closing')];
const links = [...nav.querySelectorAll('.nav__links a')];

function toggleMenu(show) {
  nav.classList.toggle('is-open', show);
  menu.setAttribute('aria-expanded', String(show));
  menu.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
  if (show) links[0].focus();
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) toggleMenu(false);
});
small.addEventListener('change', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (!nav.classList.contains('is-open')) return;
  if (event.key === 'Escape') {
    toggleMenu(false);
    menu.focus();
  } else if (event.key === 'Tab') {
    const first = nav.querySelector('.home-link');
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      menu.focus();
    } else if (!event.shiftKey && document.activeElement === menu) {
      event.preventDefault();
      first.focus();
    }
  }
});

// The background follows the same section boundaries as the navigation.
// Blend only the two neighbouring colours and keep the gallery's dark base.
const backdrop = document.createElement('div');
backdrop.className = 'backdrop';
backdrop.setAttribute('aria-hidden','true');
const washes = sections.slice(1).map(section => {
  const layer = document.createElement('span');
  layer.className = 'wash-' + section.id;
  backdrop.append(layer);
  return layer;
});
document.body.prepend(backdrop);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const labWash = document.createElement('div');
const labWave = document.createElement('div');
labWash.className = 'lab-wash';
labWave.className = 'lab-wave';
labWash.append(labWave);
backdrop.append(one('.dial'), labWash);

// Nest the radar in the work layer so the normal scroll fade also clears it.
one('.wash-work').append(one('#radar').content.cloneNode(true));
const researchWash = one('.research-wash');
function setResearch(selected) {
  document.body.classList.toggle('blue-team', selected);
  if (!selected || reduceMotion.matches || !researchWash.animate) return;
  const timing = {duration: 920, easing: 'cubic-bezier(.22,.56,.28,1)'};
  researchWash.animate({clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)']}, timing);
  one('.scan-front').animate({
    transform: ['translateX(0)', 'translateX(100vw)'],
    opacity: [0, 1, .84, 0]
  }, timing);
  one('.sweep').animate({transform: ['rotate(-280deg)', 'rotate(80deg)']},
    {duration: 1600, easing: 'cubic-bezier(.34,.1,.14,1)'});
}

// Draw a folded waveform for the incident illustration. The case itself uses
// measured time intervals, kept separate from this decorative signal.
const signal = one('.signal-lines');
for (let i = 0; i < 34; i++) {
  const line = document.createElementNS('http://www.w3.org/2000/svg','path');
  const t = i / 33;
  const x = 8 + t * 64;
  const y = 162 - t * 77;
  const peak = 28 + 72 * Math.sin(Math.PI * t) ** 2;
  const d = [];
  for (let j = 0; j <= 80; j++) {
    const u = j / 80;
    const ridge = Math.exp(-((u - .48 - .1 * Math.cos(t*5)) ** 2) * 112);
    const ripple = 8 * Math.sin(22*u - t*6) * Math.sin(Math.PI * u);
    d.push((j ? 'L' : 'M') + (x + u * 144).toFixed(1) + ' ' + (y + u * 47 - ridge * peak + ripple).toFixed(1));
  }
  line.setAttribute('d', d.join(''));
  signal.prepend(line);
}

// The lab colour sits over the scroll palette until the reader moves on.
let labOrigin = null;
function leaveLab() {
  if (labOrigin === null) return;
  labOrigin = null;
  document.body.classList.remove('red-team');
}
function stopWave() {
  labWash.getAnimations?.({subtree:true}).forEach(animation => animation.cancel());
  researchWash.getAnimations?.({subtree:true}).forEach(animation => animation.cancel());
}
reduceMotion.addEventListener('change', stopWave);
function revealLab(button, event) {
  const rect = button.getBoundingClientRect();
  const pointer = event.detail > 0;
  const x = pointer ? event.clientX : rect.left + rect.width / 2;
  const y = pointer ? event.clientY : rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.06;
  const active = labOrigin !== null;
  labOrigin = scrollY;
  stopWave();
  document.body.classList.add('red-team');
  if (reduceMotion.matches || !labWash.animate) return;

  // One expanding front. A second press repeats the light without resetting the colour.
  const timing = {duration: 920, easing: 'cubic-bezier(.24,.56,.28,1)'};
  const circle = r => 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)';
  if (!active) labWash.animate({clipPath:[circle(0), circle(radius)]}, timing);
  const scale = 2 * radius / Math.max(innerWidth, innerHeight);
  labWave.style.left = x + 'px';
  labWave.style.top = y + 'px';
  labWave.animate({
    transform: ['translate(-50%,-50%) scale(0)', 'translate(-50%,-50%) scale(' + scale + ')'],
    opacity: [1, .92, 0]
  }, timing);
}

function paintBackdrop(tops, bottom) {
  const height = innerHeight;
  const to = bottom ? washes.length : tops.findLastIndex(top => top <= height * .95);
  // Short sections finish their fade before the next one starts entering.
  const end = tops[to + 1] ?? document.documentElement.scrollHeight - scrollY;
  const range = Math.min(height * .82, (end - tops[to]) * .88);
  const distance = height * .95 - tops[to];
  const progress = bottom ? 1 : Math.min(1, Math.max(0, distance / range));
  const mix = reduceMotion.matches ? Number(progress >= .5) : progress * progress * (3 - 2 * progress);
  washes.forEach((layer, i) => {
    const opacity = i === to - 1 ? mix : i === to - 2 && mix < 1 ? 1 : 0;
    const value = String(Math.round(opacity * 1000) / 1000);
    if (layer.style.opacity !== value) layer.style.opacity = value;
  });
}

let active;
function markSection() {
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const tops = sections.map(el => el.getBoundingClientRect().top);
  const idx = bottom ? sections.length - 1 : tops.findLastIndex(top => top <= innerHeight * .35);
  paintBackdrop(tops, bottom);
  window.paintScenes?.(tops, bottom);
  nav.classList.toggle('scrolled', scrollY > 12);
  const current = sections[idx]?.id === 'work'
    ? ({'tab-lab':'purple','tab-research':'research','tab-ezforge':'projects','tab-models':'ai-workflow'})[one('.project-list [aria-selected=true]').id]
    : sections[idx]?.id;
  if (active === current) return;
  active = current;
  links.forEach(link => {
    if (link.hash === '#' + current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
let pending = false;
function scheduleSection() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; markSection(); });
}
addEventListener('scroll', scheduleSection, {passive:true});
addEventListener('resize', scheduleSection);
reduceMotion.addEventListener('change', scheduleSection);
new ResizeObserver(scheduleSection).observe(document.body);
markSection();

// One project stays visible. The keyboard order follows the current layout.
const list = one('.project-list');
const tabs = [...list.children];
const twoColumns = matchMedia('(max-width:960px)');
function updateOrientation() {
  list.setAttribute('aria-orientation', twoColumns.matches ? 'horizontal' : 'vertical');
}
updateOrientation();
twoColumns.addEventListener('change', updateOrientation);
function selectProject(index) {
  leaveLab();
  setResearch(tabs[index].id === 'tab-research');
  tabs.forEach((tab,n) => {
    tab.tabIndex = n === index ? 0 : -1;
    tab.setAttribute('aria-selected', String(n === index));
    document.getElementById(tab.getAttribute('aria-controls')).hidden = n !== index;
  });
  markSection();
}

// A tap on the glass opens the selected case. The scene consumes drag clicks.
function inspectSpecimen(stage, event) {
  selectProject(tabs.indexOf(one('#tab-lab')));
  if (location.hash !== '#purple') history.pushState(null, '', '#purple');
  one('.projects').scrollIntoView({behavior:'instant', block:'start'});
  const launch = one('#panel-lab [data-lab-theme]');
  launch.focus({preventScroll:true});
  revealLab(launch, event);
  showStory(stage.dataset.show, launch);
}

// Keep the new cases in view even when the tab list stacks above them.
function frameResearch(behavior) {
  const projects = list.parentElement;
  const top = nav.offsetHeight + 24;
  const bottom = projects.getBoundingClientRect().bottom;
  if (bottom <= innerHeight && projects.getBoundingClientRect().top >= top) return;
  const intro = one('.work-intro');
  const target = bottom - intro.getBoundingClientRect().top + top + 24 <= innerHeight ? intro : projects;
  target.scrollIntoView({behavior, block:'start'});
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', event => {
    selectProject(index);
    if (tab.id === 'tab-lab') revealLab(tab, event);
    if (tab.id === 'tab-research') frameResearch(reduceMotion.matches ? 'instant' : 'smooth');
  });
  tab.addEventListener('keydown', event => {
    const last = tabs.length - 1;
    const up = twoColumns.matches ? (index < 2 ? last : index - 2) : index - 1;
    const down = twoColumns.matches ? (index === last ? 0 : Math.min(last,index+2)) : index+1;
    const keys = {ArrowUp:up, ArrowDown:down, ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:last};
    if (!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    const next = (keys[event.key]+tabs.length)%tabs.length;
    selectProject(next);
    tabs[next].focus();
  });
});

const story = one('#story');
const viewer = one('#viewer');
const photo = viewer.querySelector('img');
const content = story.querySelector('.content');
const back = story.querySelector('[data-back]');
const category = story.querySelector('.bar .eyeline');
const trail = [];
let stopReplay;

// Capture before close handlers run so the click that dismisses a dialog
// never doubles as the first click back on the portfolio.
document.addEventListener('click', event => {
  if (viewer.open) return;
  const launch = event.target.closest('[data-lab-theme]');
  if (launch) revealLab(launch, event);
  else if (!story.open) leaveLab();
}, true);
addEventListener('scroll', () => {
  if (story.open || viewer.open) return;
  if (scrollY === 0 && one('#panel-lab').hidden) selectProject(tabs.indexOf(one('#tab-lab')));
  if (labOrigin === null) return;
  // Ignore small shifts when focus returns to the button or the mobile toolbar resizes.
  if (Math.abs(scrollY - labOrigin) > Math.min(80, innerHeight * .1)) leaveLab();
}, {passive:true});

function jumpTo(element) {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({preventScroll:true});
  story.scrollTop += element.getBoundingClientRect().top - story.getBoundingClientRect().top
    - story.querySelector('.bar').offsetHeight - 22;
}

// Keep the previous passage and its focus position when following a case reference.
function showStory(id, trigger, part) {
  const source = document.getElementById('story-' + id);
  if (!source) return;
  if (story.open && id === story.dataset.current && part) {
    jumpTo(content.querySelector('#' + part));
    return;
  }
  if (story.open) {
    trail.push({id:story.dataset.current, nodes:[...content.childNodes], title:category.textContent,
      scroll:story.scrollTop, focus:trigger, stop:stopReplay});
    stopReplay?.();
  }
  story.dataset.current = id;
  category.textContent = source.dataset.category;
  content.replaceChildren(source.content.cloneNode(true));
  if (id === 'skills') setupSkills();
  for (const slot of content.querySelectorAll('[data-fragment]')) {
    slot.replaceWith(document.getElementById(slot.dataset.fragment).content.cloneNode(true));
  }
  back.hidden = !trail.length;
  const replay = content.querySelector('.replay');
  stopReplay = undefined;
  if (replay) {
    replay.append(one('#replay-controls').content.cloneNode(true));
    stopReplay = setupReplay(replay);
  }
  if (!story.open) story.showModal();
  else back.focus({preventScroll:true});
  story.scrollTop = 0;
  if (part) jumpTo(content.querySelector('#' + part));
}

back.addEventListener('click', () => {
  const prev = trail.pop();
  if (!prev) return;
  stopReplay?.();
  stopReplay = prev.stop;
  story.dataset.current = prev.id;
  category.textContent = prev.title;
  content.replaceChildren(...prev.nodes);
  back.hidden = !trail.length;
  prev.focus?.focus({preventScroll:true});
  story.scrollTop = prev.scroll;
});

function setupSkills() {
  const choices = [...content.querySelectorAll('.skill-switch [role=tab]')];
  const panels = choices.map(tab => content.querySelector('#' + tab.getAttribute('aria-controls')));
  function select(index) {
    choices.forEach((tab, i) => {
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === index));
      panels[i].hidden = i !== index;
    });
    story.scrollTop = 0;
  }
  choices.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const columns = small.matches ? 2 : 1;
      const destinations = {ArrowUp:i-columns, ArrowDown:i+columns, ArrowLeft:i-1,
        ArrowRight:i+1, Home:0, End:choices.length-1};
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const next = (destinations[event.key]+choices.length) % choices.length;
      select(next);
      choices[next].focus({preventScroll:true});
    });
  });
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-close')) button.closest('dialog').close();
  if (button.dataset.typo) {
    const quiz = button.closest('.typo-test');
    quiz.querySelectorAll('button').forEach(option => option.setAttribute('aria-pressed',String(option === button)));
    quiz.querySelector('[role=status]').textContent = (button.dataset.typo === 'yes'
      ? 'You spotted it. ' : 'That matches the saved address. ') +
      'The lookalike replaces the last letter l in “portal” with the number 1.';
  }
  if (button.matches('.sandbox .stage')) inspectSpecimen(button, event);
  else if (button.dataset.show) showStory(button.dataset.show, button, button.dataset.part);
  if (button.dataset.zoom) {
    const label = button.querySelector('img')?.alt || button.getAttribute('aria-label')?.replace(/^Enlarge /, '') || button.innerText;
    photo.alt = label;
    photo.src = button.dataset.zoom;
    one('#image-label').textContent = label;
    viewer.showModal();
  }
});
for (const panel of [story,viewer]) {
  panel.addEventListener('click', event => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  });
}
story.addEventListener('close', () => {
  if (story.open) return;
  if (labOrigin !== null) labOrigin = scrollY;
  stopReplay?.();
  stopReplay = undefined;
  trail.length = 0;
  content.replaceChildren();
});
photo.addEventListener('click', () => viewer.classList.toggle('full'));
viewer.addEventListener('close', () => {
  viewer.classList.remove('full');
  photo.removeAttribute('src');
});

function setupReplay(panel) {
  const events = [...panel.querySelectorAll('li')];
  const play = panel.querySelector('[data-play]');
  const step = panel.querySelector('[data-step]');
  const status = panel.querySelector('[role=status]');
  let timer, count = 0;
  function update() {
    events.forEach((el,i) => el.classList.toggle('lit', i < count));
    step.disabled = count === events.length;
    play.textContent = timer ? 'Pause' : step.disabled ? 'Replay' : count ? 'Resume' : 'Play sequence';
    if (panel.hasAttribute('data-rule')) {
      step.textContent = 'Step through it';
      play.textContent = timer ? 'Pause sequence' : count && !step.disabled ? 'Resume sequence' : 'Play sequence';
      status.textContent = step.disabled
        ? 'Sixth in the window: Potential beacon: repeated outbound SSL · 100002 · level 12'
        : 'Each connection: Outbound SSL to a tunnel edge · 100001 · level 3';
      return;
    }
    const detail = events[count-1]?.dataset.detail;
    status.textContent = count ? count + ' of ' + events.length + ' · ' + detail : 'Waiting for the first event.';
  }
  function stop() { clearInterval(timer); timer = undefined; }
  function advance() {
    if (count < events.length) count++;
    if (count === events.length) stop();
    update();
  }
  play.onclick = () => {
    if (timer) { stop(); update(); return; }
    if (count === events.length) count = 0;
    timer = setInterval(advance, 850);
    advance();
  };
  step.onclick = () => { stop(); advance(); };
  panel.querySelector('[data-reset]').onclick = () => { stop(); count = 0; update(); };
  update();
  return () => { stop(); update(); };
}

let messageTimer;
one('.copy').addEventListener('click', async () => {
  const status = one('.feedback');
  const link = one('.email-row a');
  clearTimeout(messageTimer);
  try {
    await navigator.clipboard.writeText(link.href.slice('mailto:'.length));
    status.textContent = 'Email address copied';
  } catch {
    const selection = getSelection();
    const range = document.createRange();
    range.selectNodeContents(link.firstChild);
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Email selected. Use your device’s copy command.';
  }
  messageTimer = setTimeout(() => status.textContent = '', 3200);
});

// Direct links from the hosted site and résumé select the matching project or case.
const bookmarks = new Map([
  ['#soc', ['experience']],
  ['#soc-live', ['work', 'dashboards', 'dashboards']],
  ['#purple', ['work', 'lab']],
  ['#aiqou', ['work', 'research', 'aiqou']],
  ['#installer', ['work', 'research', 'installer']],
  ['#phishing', ['work', 'lab', 'lab', 'awareness']],
  ['#rule', ['work', 'lab', 'lab', 'rule']],
  ['#samples', ['work', 'lab', 'samples']],
  ['#projects', ['work', 'ezforge', 'ezforge']],
  ['#ai-workflow', ['work', 'models', 'models']],
  ['#claude', ['work', 'models', 'models']],
  ['#skills', ['about', null, 'skills']],
  ['#case-purple', ['work', 'lab', 'lab']],
  ['#case-soc', ['experience', null, 'palmgold']],
  ['#case-projects', ['work', 'ezforge', 'ezforge']],
  ['#case-about', ['about', null, 'training']],
  ...[0,1,2].map(i => ['#case-sample-'+i, ['work', 'lab', 'sample-'+i]])
]);
function followBookmark() {
  if (['#top','#work','#research',''].includes(location.hash)) {
    selectProject(tabs.indexOf(one('#tab-lab')));
    if (location.hash !== '#work') window.scrollTo({top:0, behavior:'instant'});
    return;
  }
  const target = bookmarks.get(location.hash);
  if (!target) return;
  const [section, project, details, part] = target;
  if (project) selectProject(tabs.indexOf(document.getElementById('tab-' + project)));
  document.getElementById(section).scrollIntoView({behavior:details || reduceMotion.matches ? 'instant' : 'smooth'});
  if (project === 'research') frameResearch('instant');
  if (details) showStory(details, null, part);
}
addEventListener('hashchange', () => {
  if (viewer.open) viewer.close();
  if (story.open) story.close();
  followBookmark();
});
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && bookmarks.has(anchor.hash) && !event.defaultPrevented &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (location.hash !== anchor.hash) history.pushState(null, '', anchor.hash);
    followBookmark();
  }
});
followBookmark();
addEventListener('pageshow', () => {
  if (!location.hash || location.hash === '#top') followBookmark();
});
