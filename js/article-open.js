/* Molfar — відкриття статті з картки: «квадрат → дужки → стаття».
   Наведення: на фото картки червоний квадрат із дужками (css/blog.css, .ao-sq), стаття завантажується наперед.
   Клік: звичайний перехід за посиланням, без затримок і накладок. Браузер сам тримає стару сторінку,
   а квадрат розкривається до повного екрана: червоні половинки з дужками розходяться, між ними — жива стаття.
   Працює на View Transitions між сторінками (Chrome, Edge, Safari 18.2+). В інших браузерах, з «меншим рухом»
   чи без JS — миттєвий перехід без анімації. */
(function () {
  var KEY = 'molfar-article-open', EASE = 'cubic-bezier(.7,0,.2,1)', DUR = 800;
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion:reduce)');

  /* ---------- Звідки йдемо ---------- */
  var link = function (e) { return e.target.closest && e.target.closest('.bl-card a.bl-card__link'); };
  var square = function (a) { return a.closest('.bl-card').querySelector('.ao-sq'); };

  /* стаття наперед: HTML — speculationrules у head (Chrome), стилі, скрипти й обкладинка — у кеш для всіх */
  var warmed = {};
  var load = function (a) {
    if (!a || warmed[a.href] || a.origin !== location.origin) return;
    warmed[a.href] = true;
    fetch(a.href).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('link[rel=stylesheet],script[src],.ar-cover img').forEach(function (n) {
        fetch(new URL(n.getAttribute('href') || n.getAttribute('src'), a.href)).catch(function () {});
      });
    }).catch(function () { warmed[a.href] = false; });
  };
  var warm = function (e) { load(link(e)); };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('focusin', warm);
  document.addEventListener('touchstart', warm, { passive: true });

  /* на телефоні наведення немає, тож першу картку готуємо, щойно сторінка звільниться */
  window.addEventListener('load', function () {
    if (navigator.connection && navigator.connection.saveData) return;
    setTimeout(function () { load(document.querySelector('.bl-card a.bl-card__link')); }, 1200);
  });

  var opened = null;
  document.addEventListener('click', function (e) {
    var a = link(e);
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    var sq = square(a); if (!sq) return;
    if (opened) opened.classList.remove('is-open');
    opened = sq; sq.classList.add('is-open'); /* на телефоні наведення немає — квадрат з'являється від дотику */
  });

  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    var a = opened && opened.closest('.bl-card').querySelector('a.bl-card__link');
    if (!a || a.href !== to || e.activation.navigationType === 'traverse' || still.matches) { e.viewTransition.skipTransition(); return; }
    var b = opened.getBoundingClientRect();
    try { sessionStorage.setItem(KEY, JSON.stringify({ url: to, x: b.left, y: b.top, s: b.width })); } catch (err) { e.viewTransition.skipTransition(); }
  });

  /* «Назад»: список без відкритого квадрата */
  window.addEventListener('pageshow', function () { if (opened) opened.classList.remove('is-open'); opened = null; });

  /* ---------- Куди прийшли. Скрипт стоїть на початку body, тож обробник є ще до першого кадру ---------- */
  window.addEventListener('pagereveal', function (e) {
    var from = null;
    try { from = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (err) { /* без сховища — без анімації */ }
    if (!e.viewTransition) return;
    if (!from || from.url !== location.href || still.matches) { e.viewTransition.skipTransition(); return; }

    root.classList.add('ao-in');
    var w = root.clientWidth, h = window.innerHeight, cx = from.x + from.s / 2, cy = from.y + from.s / 2;
    var o = document.createElement('div'); o.className = 'ao'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="ao__d ao__d--l"><i></i></div><div class="ao__d ao__d--r"><i></i></div>';
    var l = o.firstChild, r = o.lastChild;
    l.style.width = cx + 'px'; r.style.left = cx + 'px';
    l.firstChild.style.top = r.firstChild.style.top = cy + 'px';
    document.body.appendChild(o);

    var end = function () { o.remove(); };
    e.viewTransition.ready.then(function () {
      var t = { duration: DUR, easing: EASE, fill: 'both' };
      var on = function (name) { return { duration: DUR, easing: EASE, fill: 'both', pseudoElement: '::view-transition-' + name + '(root)' }; };
      root.animate({ clipPath: ['inset(' + from.y + 'px ' + (w - from.x - from.s) + 'px ' + (h - from.y - from.s) + 'px ' + from.x + 'px)', 'inset(0px 0px 0px 0px)'] }, on('new'));
      root.animate({ opacity: [1, .25] }, on('old'));
      /* ширина, а не transform: так половинки рухаються в одному потоці з вікном; трохи відстають — видно червону рамку */
      t.delay = 70;
      l.animate({ width: [cx + 'px', '0px'] }, t);
      r.animate({ left: [cx + 'px', w + 'px'] }, t);
      [l, r].forEach(function (d) { var i = d.firstChild; i.animate({ height: [i.offsetHeight + 'px', '200px'] }, t); });
    }).catch(end);
    e.viewTransition.finished.then(end, end);
  });
})();
