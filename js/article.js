/* Molfar — сторінка статті: зміст. Без JS зміст розкритий, а посилання працюють як звичайні якорі. */
(function () {
  var toc = document.querySelector('.ar-toc');
  if (!toc) return;
  var box = toc.querySelector('details'), links = Array.prototype.slice.call(toc.querySelectorAll('a'));
  var narrow = window.matchMedia('(max-width:1279px)');

  /* до 1279px зміст — згорнутий блок над текстом; на десктопі завжди відкритий збоку */
  var fit = function () { box.open = !narrow.matches; };
  fit(); narrow.addEventListener('change', fit);
  toc.addEventListener('click', function (e) { if (narrow.matches && e.target.closest('a')) box.open = false; });
  box.querySelector('summary').tabIndex = narrow.matches ? 0 : -1;
  narrow.addEventListener('change', function () { box.querySelector('summary').tabIndex = narrow.matches ? 0 : -1; });

  /* лінія прогресу. Активний розділ: останній заголовок, що пройшов верхню чверть екрана */
  var heads = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
  var label = toc.querySelector('.ar-toc__now');
  var now = null, queued = false;
  var mark = function () {
    queued = false;
    var line = window.innerHeight * 0.25, k = 0;
    heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top <= line) k = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) k = heads.length - 1;
    if (k === now) return;
    now = k;
    label.textContent = links[k].textContent;
    links.forEach(function (a, i) { a.classList.toggle('is-read', i < k); if (i === k) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  var on = function () { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  window.addEventListener('scroll', on, { passive: true });
  window.addEventListener('resize', on);
  mark();
})();

/* Схожі статті на мобайлі: слайдер. Без JS картки гортаються пальцем, кнопок не видно. */
(function () {
  var nav = document.querySelector('.ar-rel__nav');
  if (!nav) return;
  var track = nav.previousElementSibling, prev = nav.children[0], next = nav.children[1];
  var still = window.matchMedia('(prefers-reduced-motion:reduce)');
  var go = function (dir) {
    var card = track.firstElementChild, step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    track.scrollBy({ left: dir * step, behavior: still.matches ? 'auto' : 'smooth' });
  };
  var state = function () {
    prev.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
  };
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  track.addEventListener('scroll', state, { passive: true });
  window.addEventListener('resize', state);
  nav.hidden = false; state();
})();
