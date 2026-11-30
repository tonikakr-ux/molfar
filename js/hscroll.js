/* Лінія прогресу під горизонтальними стрічками карток (блог, відгуки, галузі, портфоліо).
   Сіра доріжка #d6d6d6, червоний повзунок #e22121. З'являється під час гортання,
   ховається через 0,8 с після зупинки. Стоїть на 12px нижче карток. */
(function () {
  var SELECTORS = ['#v2-blog .bl-grid', '.tc-grid', '.ind-track', '.pf-imgs'];
  var GAP = 12;

  function setup(el) {
    if (el.dataset.hs) return;
    el.dataset.hs = '1';
    var bar = document.createElement('div');
    bar.className = 'hs-bar';
    bar.setAttribute('aria-hidden', 'true');
    var thumb = document.createElement('i');
    bar.appendChild(thumb);
    el.insertAdjacentElement('afterend', bar);

    var timer;
    function place() {
      // лінія завжди на GAP px під стрічкою, хоч би який gap у батьківського блоку
      var ps = getComputedStyle(el.parentElement);
      var stacked = (ps.display.indexOf('flex') > -1 && ps.flexDirection.indexOf('column') === 0) || ps.display.indexOf('grid') > -1;
      var gap = stacked ? parseFloat(ps.rowGap) || 0 : 0;
      // зсув без зміни розкладки: працює і у flex, і в grid
      bar.style.top = (GAP - gap) + 'px';
    }
    function update() {
      var max = el.scrollWidth - el.clientWidth;
      bar.hidden = max <= 1;
      if (max <= 1) return;
      var w = Math.max(el.clientWidth / el.scrollWidth, 0.08);
      var x = (el.scrollLeft / max) * (1 - w) / w;
      thumb.style.width = (w * 100) + '%';
      thumb.style.transform = 'translateX(' + (x * 100) + '%)';
    }
    el.addEventListener('scroll', function () {
      update();
      bar.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(function () { bar.classList.remove('on'); }, 800);
    }, { passive: true });
    window.addEventListener('resize', function () { place(); update(); });
    place();
    update();
  }

  function init() {
    SELECTORS.forEach(function (s) {
      document.querySelectorAll(s).forEach(setup);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
