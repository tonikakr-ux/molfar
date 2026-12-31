/* Molfar — сторінка «Вакансії» (vacancies.html): фільтр за напрямом. Цифри в фільтрі рахуються з рядків.
   Вибір пишеться в адресу: vacancies.html?dir=dev|design|analytics|marketing. Стилі — css/vacancies.css. */
(function () {
  var bar = document.querySelector('.vc-f');
  if (!bar) return;
  var tabs = [].slice.call(bar.querySelectorAll('button'));
  var rows = [].slice.call(document.querySelectorAll('.vc-i'));
  var say = document.getElementById('vc-count');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var of = function (d) { return rows.filter(function (r) { return !d || r.dataset.dir === d; }); };
  function draw(d) {
    var found = of(d);
    rows.forEach(function (r) { r.hidden = found.indexOf(r) < 0; });
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.dataset.dir === d); });
    return found.length;
  }
  tabs.forEach(function (t) {
    t.querySelector('span').textContent = of(t.dataset.dir).length;
    t.addEventListener('click', function () {
      var d = t.dataset.dir;
      say.textContent = 'Показано вакансій: ' + draw(d);
      history.replaceState(history.state, '', location.pathname + (d ? '?dir=' + d : '') + location.hash);
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    });
  });
  var start = new URLSearchParams(location.search).get('dir') || '';
  draw(tabs.some(function (t) { return t.dataset.dir === start; }) ? start : '');
})();
