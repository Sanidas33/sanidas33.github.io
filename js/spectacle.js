/* Drinks By Neat — homepage enhancements (progressive; the page is complete without this file). */
(function () {
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = w.matchMedia('(pointer: fine)').matches;
  var sda = w.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  var raf = w.requestAnimationFrame.bind(w);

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

  /* 2. Story: glass fill fallback + active chapter */
  var story = d.querySelector('.sx-story');
  if (story) {
    var glass = d.querySelector('.sx-story__pin'), rail = d.querySelector('.sx-story__rail');
    if (!sda || reduce) {
      var ticking = false;
      var setFill = function () {
        ticking = false;
        var r = story.getBoundingClientRect(), vh = w.innerHeight;
        var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
        story.style.setProperty('--fill', reduce ? 1 : p.toFixed(3));
      };
      setFill();
      if (!reduce) w.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(setFill); } }, { passive: true });
    }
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
  }

  /* 3. Real numbers count in (only existing figures; final text is the original) */
  if (!reduce && 'IntersectionObserver' in w) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        nio.unobserve(e.target);
        var el = e.target, txt = el.textContent, m = txt.match(/\d+/);
        if (!m) return;
        /* The real text never changes: an aria-hidden overlay does the counting, then is removed. */
        var ov = d.createElement('strong'); ov.className = 'sx-count'; ov.setAttribute('aria-hidden', 'true');
        el.parentNode.appendChild(ov); el.style.visibility = 'hidden';
        var end = +m[0], start = end >= 20 ? 50 : 0, t0 = performance.now(), dur = 1100;
        (function step(now) {
          var k = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
          ov.textContent = txt.replace(m[0], String(Math.round(start + (end - start) * ease)));
          if (k < 1) raf(step); else { el.style.visibility = ''; ov.remove(); }
        })(t0);
      });
    }, { threshold: .6 });
    d.querySelectorAll('.sx-proof strong').forEach(function (s) { nio.observe(s); });
  }

  /* 4. Tasting flight: buttons + mouse drag (touch/trackpad scroll natively) */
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

  /* 5. Desktop craft: light-disc cursor + magnetic buttons */
  if (fine && !reduce) {
    var cur = d.createElement('div'); cur.className = 'sx-cursor'; cur.setAttribute('aria-hidden', 'true'); cur.style.opacity = '0';
    d.body.appendChild(cur);
    var cx = 0, cy = 0, tx = 0, ty = 0, running = false;
    var loop = function () {
      cx += (tx - cx) * .22; cy += (ty - cy) * .22;
      cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > .3) raf(loop); else running = false;
    };
    w.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY; cur.style.opacity = '1';
      cur.classList.toggle('is-big', !!(e.target.closest && e.target.closest('a, button, summary, .sx-flight__track')));
      if (!running) { running = true; raf(loop); }
    }, { passive: true });
    d.addEventListener('mouseleave', function () { cur.style.opacity = '0'; });

    d.querySelectorAll('.hero__cta .btn, .cta-band .btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * .25, y = (e.clientY - r.top - r.height / 2) * .35;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* 6. Hero pour: WebGL, loaded only after the page has loaded and gone idle */
  var canvas = d.getElementById('pour');
  var conn = navigator.connection || {};
  if (canvas && !reduce && !conn.saveData && !(navigator.deviceMemory && navigator.deviceMemory <= 2)) {
    var go = function () { import('/js/liquid.js?v=20261223d').then(function (m) { m.start(canvas); }).catch(function () {}); };
    var idle = function () { (w.requestIdleCallback || function (f) { setTimeout(f, 200); })(go, { timeout: 2500 }); };
    if (d.readyState === 'complete') idle(); else w.addEventListener('load', idle, { once: true });
  }
})();
