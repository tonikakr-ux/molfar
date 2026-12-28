/* Molfar — меню: «Послуги» розкриваються дропдауном у меню (≤1279). На десктопі — звичайне посилання. */
(function () {
  var nav = document.querySelector('.st-hd header nav');
  var btn = nav && nav.querySelector('a.h6-nv[aria-controls="nav-sub"]');
  if (!btn) return;
  var mq = window.matchMedia('(max-width: 1279px)');
  var set = function (o) { nav.classList.toggle('svc-open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); };
  btn.addEventListener('click', function (e) {
    if (!mq.matches) return;
    e.preventDefault(); e.stopPropagation();
    set(!nav.classList.contains('svc-open'));
  });
  /* меню закрили — дропдаун теж згортається */
  new MutationObserver(function () { if (!document.body.classList.contains('nav-open')) set(false); })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();

/* Molfar — меню «C» на десктопі (css/nav-brk.css): «[ Меню ]» по центру сторінки.
   Ховер, клік або Enter — дужки роз'їжджаються, між ними видно пункти (.is-open).
   Наведення на пункт — дужки стискаються до нього: --l і --r, зсув від країв меню. */
(function () {
  var nav = document.querySelector('.st-hd header nav');
  var word = nav && nav.querySelector('.nav-word');
  if (!word) return;
  var mq = window.matchMedia('(min-width: 1280px)');
  var items = Array.prototype.slice.call(nav.querySelectorAll('a.h6-nv'));
  var timer, ready = 0, on = null;

  var pick = function (a) {
    if (a === on) return;
    on = a;
    items.forEach(function (x) { x.classList.toggle('is-on', x === a); });
    nav.classList.toggle('has-on', !!a);
    nav.style.setProperty('--l', (a ? a.offsetLeft : 0) + 'px');
    nav.style.setProperty('--r', (a ? a.offsetLeft + a.offsetWidth - nav.offsetWidth : 0) + 'px');
  };
  var set = function (o) {
    clearTimeout(timer);
    if (o === nav.classList.contains('is-open')) return;
    /* поки дужки роз'їжджаються, пункт під курсором їх не перехоплює */
    if (o) ready = Date.now() + 500;
    pick(null);
    nav.classList.toggle('is-open', o);
    word.setAttribute('aria-expanded', o ? 'true' : 'false');
  };
  var later = function () { clearTimeout(timer); timer = setTimeout(function () { set(false); }, 250); };

  word.addEventListener('mouseenter', function () { if (mq.matches) set(true); });
  word.addEventListener('click', function () { if (mq.matches) { set(true); items[0].focus({ preventScroll: true }); } });
  nav.addEventListener('mouseenter', function () { clearTimeout(timer); });
  nav.addEventListener('mouseleave', later);
  items.forEach(function (a) {
    a.addEventListener('mousemove', function () { if (mq.matches && Date.now() > ready) pick(a); });
    a.addEventListener('focus', function () { if (mq.matches && a.matches(':focus-visible')) pick(a); });
  });
  nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) set(false); });
  nav.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !nav.classList.contains('is-open')) return;
    set(false); word.focus({ preventScroll: true });
  });
  /* дотик поза меню */
  document.addEventListener('pointerdown', function (e) { if (!nav.contains(e.target)) set(false); });
  /* вікно звузили — на планшеті й мобайлі своє меню */
  mq.addEventListener('change', function () { set(false); });
})();
