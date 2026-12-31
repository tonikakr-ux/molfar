/* Molfar — курсор «[ Переглянути ]»: один на весь сайт (кейси й картки послуг), лише миша. Стилі — css/cases.css.
   Червоний квадрат біля курсора розрізається на дві дужки, між ними відкривається слово. Між сусідніми рядками
   дужки не закриваються, а переїжджають. Над фото слово ховається, а дужки беруть фото в рамку. Над своїми посиланнями й поза рядком — змикаються назад у квадрат.
   Натискання — дужки стискаються до слова. Рух — rAF зі згладжуванням, однаковий на 60 і 120 Гц. */
(function () {
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var ROW = '#v2-cases .pf-row, #v2-services .srv-row', OWN = '.srv-chip, .srv-go, .srv-ttl a', PHOTO = '.pf-imgs, .srv-media';
  if (!document.querySelector('#v2-cases, #v2-services')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* два шари з однаковою геометрією: темне слово і червоні дужки */
  var layers = ['ink', 'red'].map(function (n) {
    var d = document.createElement('div');
    d.className = 'cur cur--' + n; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<span class="cur__b"><span class="cur__t">Переглянути</span><i class="cur__k cur__k--l"></i><i class="cur__k cur__k--r"></i></span>';
    document.body.appendChild(d); return d;
  });
  var each = function (fn) { layers.forEach(fn); };
  var cls = function (c, v) { each(function (d) { d.classList.toggle(c, v); }); };

  var mx = -1, my = -1, x = 0, y = 0, raf = 0, last = 0, open = false, pic = null, size = '', lane = null;
  var zoom = function () { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1; };
  function place() { each(function (d) { d.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'; }); }
  function setSize(w, h) {
    var s = Math.round(w) + '/' + Math.round(h); if (s === size) return; size = s;
    each(function (d) { d.style.setProperty('--cw', Math.round(w) + 'px'); d.style.setProperty('--ch', Math.round(h) + 'px'); });
  }
  /* вільна смуга рядка: від назви й тегів до фото. Слово не виходить за неї */
  function bounds(w) {
    var lo = -1e5, hi = 1e5;
    if (!lane) return [lo, hi];
    lane.querySelectorAll('.pf-name, .pf-tag, .srv-ttl a, .srv-chip').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.width) lo = Math.max(lo, r.right + 16 + w / 2); });
    var ph = lane.querySelector(lane.matches('.srv-row:not(.srv-on)') ? '.none' : PHOTO), first = ph && (ph.matches('.pf-imgs') ? ph.querySelector('img') : ph);
    if (first) hi = first.getBoundingClientRect().left - 16 - w / 2;
    return hi < lo ? [lo, lo] : [lo, hi];
  }
  /* куди їхати: за мишею або в центр фото; дужки стають у проміжок одразу за його краями */
  function target() {
    var z = zoom();
    if (!pic) { var w = layers[0].querySelector('.cur__t').offsetWidth + 36, l = bounds(w * z); setSize(w, 16); return [Math.max(l[0], Math.min(l[1], mx)) / z, my / z]; }
    var r = pic.getBoundingClientRect(), right = Math.min(r.right, document.documentElement.clientWidth - 8);
    setSize((right - r.left) / z + 8, r.height / z);
    return [(r.left + right) / 2 / z, (r.top + r.height / 2) / z];
  }
  function tick(now) {
    var dt = Math.min(64, now - last || 16); last = now;
    var k = reduce ? 1 : 1 - Math.exp(-dt / (pic ? 90 : 55)), t = target();
    x += (t[0] - x) * k; y += (t[1] - y) * k; place();
    if (Math.abs(t[0] - x) + Math.abs(t[1] - y) > .1) raf = requestAnimationFrame(tick); else raf = 0;
  }
  function look(el) {
    var row = el && el.closest ? el.closest(ROW) : null, on = !!row && !el.closest(OWN);
    var strip = on && el.closest(PHOTO);
    /* між двома фото в стрічці рамка лишається на попередньому */
    if (!strip) pic = null; else if (el.matches('.pf-imgs img')) pic = el; else if (el.closest('.srv-media')) pic = el.closest('.srv-media');
    if (on) lane = row;
    if (on && !open) { var t = target(); x = t[0]; y = t[1]; place(); }
    open = on;
    cls('is-on', on); cls('is-frame', on && !!pic);
    if (!on) cls('is-down', false);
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
  document.addEventListener('pointerdown', function () { if (open) cls('is-down', true); });
  document.addEventListener('pointerup', function () { cls('is-down', false); });
  document.addEventListener('dragend', function () { cls('is-down', false); });
})();
