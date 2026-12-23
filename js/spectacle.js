/* Drinks By Neat — homepage enhancements (progressive; the page is complete without this file).
   Subtle by design: text reveals, the active chapter in the index, and the case-study flight. */
(function () {
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sda = w.CSS && CSS.supports && CSS.supports('animation-timeline: view()');

  /* 1. Reveal fallback (browsers without scroll-driven animations) */
  if (!reduce && !sda && 'IntersectionObserver' in w) {
    var rv = d.querySelectorAll('.rv');
    root.classList.add('sx-io');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < w.innerHeight) el.classList.add('is-in'); io.observe(el); });
    /* Safety: never leave text hidden (crawlers, odd viewports) */
    setTimeout(function () { rv.forEach(function (el) { el.classList.add('is-in'); }); io.disconnect(); }, 3000);
  }

  /* 2. Story: highlight the chapter being read in the index */
  var items = d.querySelectorAll('.sx-story__index li');
  if ('IntersectionObserver' in w && items.length) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        items.forEach(function (li) { li.classList.toggle('is-on', li.getAttribute('data-for') === e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    d.querySelectorAll('.sx-ch').forEach(function (ch) { cio.observe(ch); });
  }

  /* 3. Tasting flight: buttons + mouse drag (touch/trackpad scroll natively) */
  var track = d.getElementById('flight');
  if (track) {
    d.querySelectorAll('.sx-flight__btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = track.querySelector('.sx-flight__item');
        var step = item ? item.getBoundingClientRect().width + 32 : 400;
        track.scrollBy({ left: step * +b.getAttribute('data-dir'), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var down = false, moved = 0, sx = 0, sl = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft; });
    w.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) { track.classList.add('is-drag'); track.scrollLeft = sl - dx; }
    });
    w.addEventListener('pointerup', function () { if (!down) return; down = false; setTimeout(function () { track.classList.remove('is-drag'); }, 0); });
    track.addEventListener('click', function (e) { if (moved > 4) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
})();
