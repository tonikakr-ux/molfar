/* Molfar — сторінка галузі: вибір пакета вписується в поле задачі форми; вкладки інтеграцій. */
(function () {
  var task = document.getElementById('f-task');
  if (!task) return;
  var base = task.value;
  Array.prototype.slice.call(document.querySelectorAll('[data-pack]')).forEach(function (a) {
    a.addEventListener('click', function () {
      if (task.value.indexOf(base) === 0) task.value = base + 'Пакет: «' + a.dataset.pack + '». ';
    });
  });
})();

/* Інтеграції: вкладка підсвічує системи свого напряму, решта сірішає. «Усі» — без виділення. */
(function () {
  var bar = document.querySelector('.in-int__tabs');
  if (!bar) return;
  var tabs = [].slice.call(bar.children), items = [].slice.call(document.querySelectorAll('.in-int__i'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      var g = t.dataset.g;
      tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === t); });
      items.forEach(function (i) {
        i.classList.toggle('is-hit', !!g && i.dataset.g === g);
        i.classList.toggle('is-dim', !!g && i.dataset.g !== g);
      });
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    });
  });
})();
