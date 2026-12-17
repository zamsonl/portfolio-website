// The glass and culture move together in a five-second Blender turntable.
(() => {
  const figure = document.querySelector('.sandbox');
  const stage = figure.querySelector('.stage');
  const poster = stage.querySelector('img');
  const film = stage.querySelector('video');
  const hint = figure.querySelector('#stage-hint');
  const story = document.querySelector('#story');
  const choices = figure.querySelector('.families');
  const buttons = [...choices.querySelectorAll('button')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const descriptions = {
    rat: 'A crimson sphere covered in hooked spines',
    ransomware: 'A violet knot of branching tendrils dotted with amber lights',
    infostealer: 'A translucent cyan bell trailing violet filaments',
    spyware: 'A ring of eyes and ivory fangs wound in dark tendrils'
  };
  let visible = false, playing = false, selected, drag, moved = false, turn = 0;
  let requestedTurn = null;
  const idleHint = 'Click or press Enter to open the selected case study.';
  const turnHint = 'Drag horizontally or use the arrow keys to rotate. Home resets the view. ' + idleHint;

  function reveal() {
    if (!film.getAttribute('src') || film.readyState < 2) return;
    film.hidden = false;
    poster.hidden = true;
  }

  function stop() {
    playing = false;
    film.pause();
  }

  function rewind() {
    requestedTurn = null;
    film.hidden = true;
    poster.hidden = false;
    if (film.hasAttribute('src')) {
      film.removeAttribute('src');
      film.load();
    }
  }

  function loadTurn() {
    if (!film.hasAttribute('src')) film.src = 'assets/' + selected + '-turn.mp4?v=3';
  }

  function playback() {
    if (!playing || !visible || story.open || document.hidden) {
      film.pause();
      return;
    }
    loadTurn();
    film.play().catch(error => {
      // Background tabs and a quick change of family can interrupt play().
      if (error.name !== 'AbortError') playing = false;
    });
  }

  function choose(button) {
    stop();
    rewind();
    turn = 0;
    selected = button.dataset.family;
    figure.dataset.selected = selected;
    buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    stage.dataset.show = selected === 'rat' ? 'lab' : selected;
    const name = button.textContent.trim();
    stage.setAttribute('aria-label', 'Inspect ' + name);
    poster.alt = descriptions[selected] + ' in a glass chamber labelled ' + name;
    poster.src = 'assets/' + selected + '-case.webp?v=3';
    const supported = Boolean(film.canPlayType('video/mp4'));
    stage.classList.toggle('active', supported);
    hint.textContent = supported ? turnHint : idleHint;
    playing = supported && !motion.matches && !navigator.connection?.saveData;
    playback();
  }

  // Skip intermediate pointer positions if the decoder is still seeking.
  function seek() {
    if (requestedTurn === null || !film.duration || film.seeking) return;
    const target = requestedTurn;
    requestedTurn = null;
    film.currentTime = Math.min(film.duration - 1 / 24, target * film.duration);
  }
  function rotate(value) {
    stop();
    turn = ((value % 1) + 1) % 1;
    requestedTurn = turn;
    loadTurn();
    seek();
  }
  film.addEventListener('loadedmetadata', seek);
  film.addEventListener('seeked', () => { reveal(); seek(); });
  film.addEventListener('playing', reveal);
  film.addEventListener('ended', () => { stop(); rewind(); turn = 0; });
  film.addEventListener('error', () => {
    stop();
    rewind();
    stage.classList.remove('active');
    hint.textContent = idleHint;
  });
  stage.addEventListener('pointerdown', event => {
    moved = false;
    if (!stage.classList.contains('active') || !event.isPrimary || event.button !== 0) return;
    if (playing && film.duration) turn = film.currentTime / film.duration;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, turn};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!moved && Math.hypot(dx,event.clientY - drag.y) < 6) return;
    moved = true;
    rotate(drag.turn + dx / stage.clientWidth);
  });
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  stage.addEventListener('click', event => {
    if (event.detail && moved) event.stopPropagation();
  });
  stage.addEventListener('keydown', event => {
    if (!stage.classList.contains('active')) return;
    if (playing && film.duration) turn = film.currentTime / film.duration;
    if (event.key === 'ArrowLeft') rotate(turn - 1/12);
    else if (event.key === 'ArrowRight') rotate(turn + 1/12);
    else if (event.key === 'Home') { stop(); rewind(); turn = 0; }
    else return;
    event.preventDefault();
  });
  buttons.forEach(button => button.addEventListener('click', () => choose(button)));
  const id = new URLSearchParams(location.search).get('family');
  choose(buttons.find(button => button.dataset.family === id) || buttons[0]);
  choices.hidden = false;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  }).observe(stage);
  new MutationObserver(playback).observe(story, {attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange', playback);
  motion.addEventListener('change', () => { stop(); rewind(); turn = 0; });
})();
