/* Molfar — «Послуги»: активний рядок визначає скрол, а не курсор.
   Активний — останній рядок, що вже прилип у стопці (на мобайлі, де стопки немає, —
   останній, що доскролили до 40% висоти екрана). Йому ставиться клас .srv-on. */
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll('#v2-services .srv-row'));
  if (!rows.length) return;
  var current = -1, queued = false;
  function check() {
    queued = false;
    var active = 0;
    rows.forEach(function (row, i) {
      var cs = getComputedStyle(row), top = parseFloat(cs.top);
      var line = cs.position === 'sticky' && !isNaN(top) ? top + 2 : window.innerHeight * 0.4;
      if (row.getBoundingClientRect().top <= line) active = i;
    });
    if (active === current) return;
    if (current > -1) rows[current].classList.remove('srv-on');
    rows[active].classList.add('srv-on');
    current = active;
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(check); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  check();
})();
