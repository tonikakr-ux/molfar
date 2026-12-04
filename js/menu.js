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

/* Molfar — ховер меню «квадрат → дужки» (css/nav-brk.css): ширина кожного пункту в --w,
   щоб половинки квадрата стартували з центру пункту. */
(function () {
  var items = document.querySelectorAll('.st-hd header nav a.h6-nv');
  if (!items.length) return;
  var set = function () { items.forEach(function (a) { a.style.setProperty('--w', a.offsetWidth + 'px'); }); };
  set();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
  window.addEventListener('resize', set);
})();
