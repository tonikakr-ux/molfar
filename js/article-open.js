/* Molfar — відкриття статті з картки: фото переїжджає на своє місце в статті.
   Наведення: дві дужки розходяться від центру фото до його країв (css/blog.css, .ao-b), стаття завантажується наперед.
   Клік: звичайний перехід за посиланням, без затримок. Фото в дужках росте й стає обкладинкою, решта сторінки темніє,
   навколо проявляється стаття. Наприкінці дужки гаснуть, а по краю фото згортається червона лінія.
   Працює на View Transitions між сторінками (Chrome, Edge, Safari 18.2+): рух і криві — у css/blog.css, скрипт лише дає імена.
   В інших браузерах, з «меншим рухом» чи без JS — миттєвий перехід без анімації. */
(function () {
  var KEY = 'molfar-article-open';
  var still = window.matchMedia('(prefers-reduced-motion:reduce)');

  /* ---------- Звідки йдемо ---------- */
  var link = function (e) { return e.target.closest && e.target.closest('.bl-card a.bl-card__link'); };
  var photo = function (a) { return a.closest('.bl-card').querySelector('.bl-card__img'); };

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
    var ph = photo(a); if (!ph || !ph.querySelector('.ao-b')) return;
    if (opened) opened.classList.remove('is-open');
    opened = ph; ph.classList.add('is-open'); /* на телефоні наведення немає — дужки з'являються від дотику */
  });

  /* частини, що переїжджають: фото й дві дужки. Імена даємо лише на час переходу */
  var name = function (box, on) {
    var b = box.querySelectorAll('.ao-b');
    box.style.viewTransitionName = on ? 'ar-photo' : '';
    b[0].style.viewTransitionName = on ? 'ar-br-l' : '';
    b[1].style.viewTransitionName = on ? 'ar-br-r' : '';
  };

  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    var a = opened && opened.closest('.bl-card').querySelector('a.bl-card__link');
    if (!a || a.href !== to || e.activation.navigationType === 'traverse' || still.matches) { e.viewTransition.skipTransition(); return; }
    try { sessionStorage.setItem(KEY, to); } catch (err) { e.viewTransition.skipTransition(); return; }
    name(opened, true);
  });

  /* «Назад»: список без сліду переходу */
  window.addEventListener('pageshow', function () { if (opened) { name(opened, false); opened.classList.remove('is-open'); } opened = null; });

  /* ---------- Куди прийшли. Скрипт стоїть на початку body, тож обробник є ще до першого кадру ---------- */
  window.addEventListener('pagereveal', function (e) {
    var from = null;
    try { from = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (err) { /* без сховища — без анімації */ }
    if (!e.viewTransition) return;
    var cover = document.getElementById('ar-cover');
    if (from !== location.href || !cover || still.matches) { e.viewTransition.skipTransition(); return; }

    document.documentElement.classList.add('ao-in');
    cover.insertAdjacentHTML('beforeend', '<i class="ao-b ao-b--l"></i><i class="ao-b ao-b--r"></i><i class="ao-ln"></i>');
    name(cover, true);
    var end = function () { name(cover, false); cover.classList.add('is-landed'); setTimeout(function () { cover.querySelectorAll('i').forEach(function (n) { n.remove(); }); }, 700); };
    e.viewTransition.finished.then(end, end);
  });
})();
