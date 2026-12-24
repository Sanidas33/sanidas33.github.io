/* Homepage only. The page reads fully without this file.
   It loads the 3D station (about 650 KB with its textures) only when the section is close,
   and only on wide screens, unless the visitor opens it themselves. */
(function () {
  var run = document.getElementById('how');
  var station = document.getElementById('station');
  if (!run || !station || !('IntersectionObserver' in window)) return;

  var steps = [].slice.call(run.querySelectorAll('.step'));
  var openBtn = run.querySelector('.run__open');
  var replay = station.querySelector('.station__replay');
  var wide = window.matchMedia('(min-width: 62rem)');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var saver = navigator.connection && navigator.connection.saveData;
  var api = null, loading = false, opened = false, active = 0, poster = null, onScreen = false;

  function webgl() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
  }
  function stillFor(i) { var img = steps[i].querySelector('.step__still img'); return img ? img.getAttribute('src') : ''; }

  // The still drawing fills the stage until the model is ready, and stays there if WebGL is missing.
  function showPoster() {
    if (api) return;
    if (!poster) {
      poster = new Image();
      poster.className = 'station__poster';
      poster.alt = '';
      poster.decoding = 'async';
      station.insertBefore(poster, station.firstChild);
    }
    poster.src = stillFor(active);
  }

  function load() {
    if (api || loading) return;
    loading = true;
    showPoster();
    if (!webgl()) return;
    import('/assets/home/station.min.js')
      .then(function (m) {
        return m.mount(station, {
          // On wide screens the text column covers the left side, so the drawing is centred in what is left.
          shift: function () { return wide.matches ? (steps[1].getBoundingClientRect().right + 8) / window.innerWidth / 2 : 0; }
        });
      })
      .then(function (a) {
        api = a;
        a.jump(active);
        a.setVisible(onScreen);
        station.classList.add('is-live');
        a.replay();
      })
      .catch(function () { /* the still drawing stays */ });
  }

  function setActive(i) {
    active = i;
    steps.forEach(function (s, n) { s.classList.toggle('is-on', n === i); });
    if (replay) replay.hidden = i === 0;
    if (api) api.go(i); else if (poster) showPoster();
  }

  function layout() {
    var stage = opened || (wide.matches && !calm.matches);
    run.classList.toggle('is-stage', stage);
    openBtn.hidden = stage || calm.matches || !webgl();
    if (api) { api.setVisible(stage && onScreen); if (stage) api.resize(); }
    if (stage) near.observe(run); else near.disconnect();
  }

  // Load when the drawing is about one screen away.
  var near = new IntersectionObserver(function (entries) {
    if (entries.some(function (e) { return e.isIntersecting; })) {
      near.disconnect();
      if (saver && !opened) { showPoster(); return; }
      load();
    }
  }, { rootMargin: '700px 0px' });

  // Stop drawing whenever the section is off screen.
  new IntersectionObserver(function (entries) {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (api) api.setVisible(onScreen && run.classList.contains('is-stage'));
  }).observe(station.parentNode);

  // The step crossing the reading line is the one on the drawing.
  function watchSteps() {
    return new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(steps.indexOf(e.target)); });
    }, { rootMargin: wide.matches ? '-50% 0px -49% 0px' : '-70% 0px -29% 0px' });
  }
  var reading = watchSteps();
  steps.forEach(function (s) { reading.observe(s); });

  openBtn.addEventListener('click', function () {
    opened = true;
    layout();
    load();
    station.parentNode.scrollIntoView({ block: 'start', behavior: 'auto' });
  });
  replay.addEventListener('click', function () { if (api) api.replay(); });

  if (window.matchMedia('(hover: hover)').matches) {
    station.parentNode.parentNode.addEventListener('pointermove', function (e) {
      if (!api || !onScreen || calm.matches) return;
      api.pointer(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
    }, { passive: true });
  }

  var t = 0;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      if (api && run.classList.contains('is-stage')) api.resize();
    }, 120);
  });
  function modeChange() {
    reading.disconnect();
    reading = watchSteps();
    steps.forEach(function (s) { reading.observe(s); });
    layout();
  }
  wide.addEventListener('change', modeChange);
  calm.addEventListener('change', modeChange);
  layout();
})();
