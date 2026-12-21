/* Molfar — шаблон сторінки послуги. Усе спільне (меню, FAQ, кроки, SEO-текст, рух, сервісні картки, форма)
   дають js/main.js, js/motion.js, js/menu.js, js/audit.js. Тут лише шкала терміну в «Як ми працюємо». */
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
