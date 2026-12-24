/* Molfar — відкриття статті з картки: «квадрат → дужки → фото».
   Список: на фото картки з'являється червоний квадрат, ріжеться навпіл, половинки роз'їжджаються в дужки
   й розкривають фото на весь екран. Стаття: фото опускається на своє місце, над ним з'являється заголовок.
   Між сторінками кадр той самий: фото передається через sessionStorage, тож білого блимання немає.
   Без JS, з «меншим рухом», у новій вкладці чи коли щось пішло не так — звичайний перехід за посиланням. */
(function () {
  var KEY = 'molfar-article-open', EASE = 'cubic-bezier(.7,0,.2,1)', OUT = 700, IN = 850;
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion:reduce)');
  if (!root.animate) return;

  var view = function () { return { x: 0, y: 0, w: root.clientWidth, h: window.innerHeight }; };
  var inset = function (r, v) { return 'inset(' + r.y + 'px ' + (v.w - r.x - r.w) + 'px ' + (v.h - r.y - r.h) + 'px ' + r.x + 'px)'; };
  /* transform, за якого фото nw×nh заповнює r як object-fit:cover з object-position px, py */
  var fit = function (nw, nh, r, px, py) {
    var s = Math.max(r.w / nw, r.h / nh);
    return [r.x + (r.w - nw * s) * px, r.y + (r.h - nh * s) * py, s];
  };
  var css = function (f) { return 'translate(' + f[0] + 'px,' + f[1] + 'px) scale(' + f[2] + ')'; };
  /* та сама крива EASE, порахована вручну */
  var ease = function (x) {
    if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
    var lo = 0, hi = 1, t = x;
    for (var i = 0; i < 20; i++) { t = (lo + hi) / 2; if (3 * (1 - t) * (1 - t) * t * .7 + 3 * (1 - t) * t * t * .2 + t * t * t < x) lo = t; else hi = t; }
    return 3 * (1 - t) * t * t + t * t * t;
  };
  var mix = function (a, b, e) { return a + (b - a) * e; };
  /* фото, його рамка й лінія — в одному циклі: окремими анімаціями браузер розводить їх на кадр */
  var glide = function (o, from, to, v, pics, ms, delay, done) {
    var t0 = null;
    var step = function (now) {
      if (t0 === null) t0 = now + delay;
      var e = ease((now - t0) / ms), y = mix(from.y, to.y, e);
      o.ph.style.clipPath = inset({ x: mix(from.x, to.x, e), y: y, w: mix(from.w, to.w, e), h: mix(from.h, to.h, e) }, v);
      pics.forEach(function (p) { p.el.style.transform = css(p.a.map(function (n, i) { return mix(n, p.b[i], e); })); });
      o.ln.style.transform = 'translateY(' + (y - 2) + 'px)';
      if (now - t0 < ms) requestAnimationFrame(step); else if (done) done();
    };
    step(performance.now()); /* перший кадр — одразу, без спалаху */
  };
  var run = function (el, frames, ms, delay) {
    return el.animate(frames, { duration: ms, delay: delay || 0, easing: EASE, fill: 'both' });
  };
  var photo = function (src, w, h) {
    var i = new Image(w, h); i.alt = ''; i.decoding = 'sync'; i.src = src;
    i.style.width = w + 'px'; i.style.height = h + 'px';
    return i;
  };
  var layer = function () {
    var o = document.createElement('div'); o.className = 'ao'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="ao__bg"></div><div class="ao__ph"><div class="ao__sh"></div></div><div class="ao__ln"></div>' +
      '<div class="ao__b ao__b--l"><i></i></div><div class="ao__b ao__b--r"><i></i></div>';
    var q = function (c) { return o.querySelector(c); };
    return { el: o, bg: q('.ao__bg'), ph: q('.ao__ph'), sh: q('.ao__sh'), ln: q('.ao__ln'), l: q('.ao__b--l'), r: q('.ao__b--r') };
  };
  /* дужки біля країв екрана; out — за краєм */
  var edges = function (o, v, out) {
    var w = o.l.offsetWidth, h = o.l.offsetHeight, gap = out ? -w - 8 : (v.w < 768 ? 20 : 40), y = (v.h - h) / 2;
    return { w: w, h: h, l: 'translate(' + gap + 'px,' + y + 'px)', r: 'translate(' + (v.w - gap - w) + 'px,' + y + 'px)' };
  };

  /* ---------- Список: відкриваємо картку ---------- */
  var busy = false, current = null;
  var clear = function () { if (current) current.el.remove(); current = null; busy = false; };
  var link = function (e) { return e.target.closest && e.target.closest('.bl-card a.bl-card__link'); };

  /* стаття довантажується, щойно палець чи курсор торкнувся картки */
  var fetched = {};
  var warm = function (e) {
    var a = link(e); if (!a || fetched[a.href]) return;
    fetched[a.href] = true;
    var p = document.createElement('link'); p.rel = 'prefetch'; p.href = a.href; document.head.appendChild(p);
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('pointerdown', warm, { passive: true });

  document.addEventListener('click', function (e) {
    var a = link(e);
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || still.matches) return;
    if (busy) { e.preventDefault(); return; }
    var img = a.closest('.bl-card').querySelector('.bl-card__img img');
    if (a.origin !== location.origin || !img || !img.complete || !img.naturalWidth) return;
    var nw = img.naturalWidth, nh = img.naturalHeight, src = img.currentSrc || img.src;
    try {
      var k = Math.min(1, 1280 / nw), c = document.createElement('canvas');
      c.width = Math.round(nw * k); c.height = Math.round(nh * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      sessionStorage.setItem(KEY, JSON.stringify({ path: a.pathname, src: c.toDataURL('image/jpeg', .82), w: nw, h: nh, t: Date.now() }));
    } catch (err) { return; }
    e.preventDefault(); busy = true;

    var v = view(), b = img.getBoundingClientRect(), from = { x: b.left, y: b.top, w: b.width, h: b.height };
    var o = current = layer(), pic = photo(src, nw, nh);
    o.ln.remove(); o.ph.insertBefore(pic, o.sh); document.body.appendChild(o.el);
    var to = edges(o, v), w = to.w, h = to.h, cx = from.x + from.w / 2, cy = from.y + from.h / 2;
    /* половинка квадрата 12×24 біля центру фото */
    var cut = (h - 24) / 2, half = w - 12, D = 130;
    run(o.bg, [{ opacity: 0 }, { opacity: 1 }], OUT * .7, D);
    run(o.sh, [{ opacity: 0 }, { opacity: .4 }], OUT, D);
    glide(o, from, v, v, [{ el: pic, a: fit(nw, nh, from, .5, .5), b: fit(nw, nh, v, .5, .5) }], OUT, D);
    run(o.l, [{ transform: 'translate(' + (cx - 12) + 'px,' + (cy - h / 2) + 'px)', clipPath: 'inset(' + cut + 'px ' + half + 'px ' + cut + 'px 0)' }, { transform: to.l, clipPath: 'inset(0 0 0 0)' }], OUT, D);
    run(o.r, [{ transform: 'translate(' + (cx + 12 - w) + 'px,' + (cy - h / 2) + 'px)', clipPath: 'inset(' + cut + 'px 0 ' + cut + 'px ' + half + 'px)' }, { transform: to.r, clipPath: 'inset(0 0 0 0)' }], OUT, D);
    [o.l, o.r].forEach(function (x) { run(x.firstChild, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 300, D + 300); });
    setTimeout(function () { location.href = a.href; }, D + OUT);
    setTimeout(clear, 8000); /* сторінка так і не відкрилася — повертаємо список */
  });
  /* «Назад» із кешу браузера: шар прибрано */
  window.addEventListener('pageshow', function (e) { if (e.persisted) clear(); });

  /* ---------- Стаття: приймаємо фото. Скрипт стоїть на початку body, тому шар є вже в першому кадрі ---------- */
  var got = null;
  try { got = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (err) { return; }
  if (!got || got.path !== location.pathname || Date.now() - got.t > 10000 || still.matches || location.hash) return;

  var o = layer(), v = view(), pic = photo(got.src, got.w, got.h);
  root.classList.add('ao-wait');
  o.ln.style.visibility = 'hidden';
  o.ph.insertBefore(pic, o.sh); document.body.appendChild(o.el);
  var place = function () {
    v = view(); var e = edges(o, v);
    pic.style.transform = css(fit(got.w, got.h, v, .5, .5));
    o.l.style.transform = e.l; o.r.style.transform = e.r;
    o.l.firstChild.style.transform = o.r.firstChild.style.transform = 'scaleX(0)';
  };
  place();

  var started = false;
  var settle = function () {
    if (started) return; started = true;
    place();
    var cover = document.querySelector('.ar-cover'), img = cover && cover.querySelector('img');
    if (!cover) { root.classList.remove('ao-wait'); o.el.remove(); return; }
    var b = cover.getBoundingClientRect(), to = { x: b.left, y: b.top, w: b.width, h: b.height };
    var pos = getComputedStyle(img).objectPosition.split(' ').map(function (p) { return parseFloat(p) / 100; });
    var pics = [], move = function (el, w, h) { pics.push({ el: el, a: fit(w, h, v, .5, .5), b: fit(w, h, to, pos[0], pos[1]) }); };
    o.bg.remove(); o.ln.style.visibility = '';
    move(pic, got.w, got.h);
    /* фото картки й обкладинка можуть бути різними — перетікають під час руху */
    if (img.complete && img.naturalWidth) {
      var real = photo(img.currentSrc || img.src, img.naturalWidth, img.naturalHeight);
      o.ph.insertBefore(real, o.sh); move(real, img.naturalWidth, img.naturalHeight);
      run(real, [{ opacity: 0 }, { opacity: 1 }], IN * .5);
    }
    run(o.sh, [{ opacity: .4 }, { opacity: 0 }], IN);
    var out = edges(o, v, true);
    run(o.l, [{ transform: o.l.style.transform }, { transform: out.l }], 450);
    run(o.r, [{ transform: o.r.style.transform }, { transform: out.r }], 450);
    root.classList.remove('ao-wait'); root.classList.add('ao-in');
    o.el.style.pointerEvents = 'none';
    glide(o, v, to, v, pics, IN, 0, function () {
      o.ph.remove(); /* під ним уже справжня обкладинка */
      var y = 'translateY(' + (to.y - 2) + 'px)';
      run(o.ln, [{ transform: y + ' scaleX(1)' }, { transform: y + ' scaleX(0)' }], 450).finished.then(function () { o.el.remove(); });
    });
    setTimeout(function () { root.classList.remove('ao-in'); }, 2200);
  };
  /* шрифти впливають на висоту заголовка, а отже й на місце фото; довше 0,5 с не чекаємо */
  document.addEventListener('DOMContentLoaded', function () {
    var go = function () { requestAnimationFrame(function () { setTimeout(settle, 60); }); };
    document.fonts && document.fonts.ready ? document.fonts.ready.then(go) : go();
    setTimeout(settle, 500);
  });
})();
