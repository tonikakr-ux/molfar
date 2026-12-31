/* Molfar — шаблон сторінки послуги. Усе спільне (меню, FAQ, кроки, SEO-текст, рух, сервісні картки, форма)
   дають js/main.js, js/motion.js, js/menu.js, js/audit.js. Тут шкала терміну в «Як ми працюємо»
   і сцена «Чому Molfar». */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mo = document.documentElement.classList.contains('mo') && !reduce;
  [].slice.call(document.querySelectorAll('.sv-term')).forEach(function (t) {
    if (!mo || !('IntersectionObserver' in window)) { t.classList.add('is-on'); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.disconnect(); t.classList.add('is-on'); } });
    }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(t);
  });
})();

/* «Чому Molfar»: завжди розгорнута одна причина — та, на яку навели, клікнули чи перейшли з клавіатури */
(function () {
  var list = [].slice.call(document.querySelectorAll('.sv-why__i'));
  if (!list.length) return;
  var wide = window.matchMedia('(min-width: 1280px)');
  list.forEach(function (m) {
    var on = function () { if (wide.matches) list.forEach(function (x) { x.classList.toggle('is-on', x === m); }); };
    m.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
    m.addEventListener('focusin', on); m.addEventListener('click', on);
  });
  /* фокус потрібен лише там, де опис сховано */
  var tab = function () { list.forEach(function (x) { if (wide.matches) x.tabIndex = 0; else x.removeAttribute('tabindex'); }); };
  wide.addEventListener('change', tab); tab();
})();
