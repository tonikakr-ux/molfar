/* Molfar — «світло вимикається»: сторінка темніє, поки темна секція ([data-pg="dark"])
   перетинає середину екрана. Стилі — css/theme-scroll.css. */
(function () {
  var r = document.documentElement;
  var dark = document.querySelectorAll('[data-pg="dark"]');
  if (!dark.length || !('IntersectionObserver' in window)) return;
  if (!(window.CSS && CSS.registerProperty)) return;               /* без @property колір не анімується */
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  r.classList.add('ts');
  var on = [];
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var i = on.indexOf(e.target);
      if (e.isIntersecting && i < 0) on.push(e.target);
      if (!e.isIntersecting && i > -1) on.splice(i, 1);
    });
    r.classList.toggle('pg-dark', on.length > 0);
    /* перший стан — без анімації, далі з переходом */
    if (!r.classList.contains('ts-go')) requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add('ts-go'); }); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  for (var k = 0; k < dark.length; k++) io.observe(dark[k]);
})();
