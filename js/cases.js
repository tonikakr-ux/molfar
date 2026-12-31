/* Molfar — курсор «[ Переглянути ]»: один на весь сайт (кейси й картки послуг), лише миша. Стилі — css/cases.css.
   Червоний квадрат біля курсора розрізається на дві дужки, між ними відкривається слово. Між сусідніми рядками
   дужки не закриваються, а переїжджають. Над своїми посиланнями й поза рядком — змикаються назад у квадрат.
   Натискання — дужки стискаються до слова. Рух — rAF зі згладжуванням, однаковий на 60 і 120 Гц. */
(function () {
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var ROW = '#v2-cases .pf-row, #v2-services .srv-row', OWN = '.srv-chip, .srv-go, .srv-ttl a';
  if (!document.querySelector('#v2-cases, #v2-services')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = document.createElement('div');
  cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<span class="cur__b"><span class="cur__t">Переглянути</span><i class="cur__k cur__k--l"></i><i class="cur__k cur__k--r"></i></span>';
  document.body.appendChild(cur);

  var mx = -1, my = -1, x = 0, y = 0, raf = 0, last = 0, open = false;
  var zoom = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1; };
  function place() { cur.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'; }
  function tick(now) {
    var dt = Math.min(64, now - last || 16); last = now;
    var k = reduce ? 1 : 1 - Math.exp(-dt / 55), z = zoom(), tx = mx / z, ty = my / z;
    x += (tx - x) * k; y += (ty - y) * k; place();
    if (Math.abs(tx - x) + Math.abs(ty - y) > .1) raf = requestAnimationFrame(tick); else raf = 0;
  }
  function look(el) {
    var row = el && el.closest ? el.closest(ROW) : null, on = !!row && !el.closest(OWN);
    if (on && !open) { var z = zoom(); x = mx / z; y = my / z; place(); }
    open = on;
    cur.classList.toggle('is-on', on);
    if (!on) cur.classList.remove('is-down');
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; look(e.target); }, { passive: true });
  /* сторінку гортають, миша стоїть: під курсором уже інший рядок */
  var q = false;
  window.addEventListener('scroll', function () {
    if (q || mx < 0) return; q = true;
    requestAnimationFrame(function () { q = false; look(document.elementFromPoint(mx, my)); });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mx = my = -1; look(null); });
  document.addEventListener('pointerdown', function () { if (open) cur.classList.add('is-down'); });
  document.addEventListener('pointerup', function () { cur.classList.remove('is-down'); });
  document.addEventListener('dragend', function () { cur.classList.remove('is-down'); });
})();
