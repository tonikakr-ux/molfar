/* Molfar — сцени «Про нас»: колонки, обличчя зі стрічкою імен. Стилі — css/scenes.css. */
(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Колонки й обличчя: у кожній сцені завжди активна одна */
  ['.sc-c__i', '.sc-t__i'].forEach(function (sel) {
    var list = $$(sel);
    list.forEach(function (m) {
      var on = function () {
        list.forEach(function (x) {
          if (x.parentNode !== m.parentNode) return;
          x.classList.toggle('is-on', x === m);
          var b = x.querySelector('.sc-c__k button'); if (b) b.setAttribute('aria-expanded', String(x === m));
        });
      };
      m.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
      m.addEventListener('focusin', on); m.addEventListener('click', on);
    });
  });

  /* Стрічка імен: їде сама, гортається пальцем, мишею чи коліщатком, має паузу */
  var stop = document.querySelector('.sc-t__p'), off = calm;
  if (stop) {
    var paint = function () { stop.classList.toggle('is-off', off); stop.setAttribute('aria-label', off ? 'Запустити рядки з іменами' : 'Зупинити рядки з іменами'); };
    stop.addEventListener('click', function () { off = !off; paint(); }); paint();
    $$('.sc-t__q > div').forEach(function (lane, i) {
      var ul = lane.firstElementChild, x = 0, hold = false, until = 0, last = 0, seen = false, drag = null, dir = i ? -1 : 1;
      var wrap = function () { var w = ul.offsetWidth; if (x >= w) x -= w; else if (x < 0) x += w; };
      if (i) x = ul.offsetWidth / 2;
      lane.scrollLeft = x;
      new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) { last = 0; requestAnimationFrame(run); } }).observe(lane);
      function run(t) {
        if (!seen) return;
        var dt = last ? Math.min(50, t - last) : 0; last = t;
        if (off || hold || drag || t < until) { x = lane.scrollLeft; if (!off) { var o = x; wrap(); if (o !== x) lane.scrollLeft = x; } }
        else { x += dir * dt * .05; wrap(); lane.scrollLeft = x; }
        requestAnimationFrame(run);
      }
      var rest = function () { until = performance.now() + 2000; };
      lane.addEventListener('mouseenter', function () { hold = true; }); lane.addEventListener('mouseleave', function () { hold = false; });
      lane.addEventListener('focusin', function () { hold = true; }); lane.addEventListener('focusout', function () { hold = false; });
      ['touchstart', 'touchmove', 'touchend', 'wheel'].forEach(function (n) { lane.addEventListener(n, rest, { passive: true }); });
      /* перетягування мишею; після нього клік по імені не спрацьовує */
      var moved = false;
      lane.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { drag = { x: e.clientX, s: lane.scrollLeft }; moved = false; } });
      addEventListener('pointermove', function (e) { if (!drag) return; var d = e.clientX - drag.x; if (Math.abs(d) > 4) { moved = true; lane.classList.add('is-drag'); } if (moved) lane.scrollLeft = drag.s - d; });
      addEventListener('pointerup', function () { drag = null; lane.classList.remove('is-drag'); });
      lane.addEventListener('dragstart', function (e) { e.preventDefault(); });
      lane.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } });
    });
  }
})();
