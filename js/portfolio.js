/* Molfar — сторінка «Портфоліо» (portfolio.html). Стилі — css/portfolio.css.
   1. Таби за типом проєкту. Вибір пишеться в адресу: portfolio.html?type=shop|portal|image|land.
   2. «Показати ще»: на вкладці «Усі» спершу 10 кейсів, на мобайлі 6. */
(function () {
  var box = document.querySelector('.pl');
  if (!box) return;
  var rows = [].slice.call(box.querySelectorAll('.pf-row'));
  var tabs = [].slice.call(box.querySelectorAll('.pl-tab'));
  var more = box.querySelector('.pl-more'), btn = more.querySelector('button');
  var num = more.querySelector('.more-btn__n'), count = document.getElementById('pl-count');
  var mobile = window.matchMedia('(max-width:767px)'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Таби й «Показати ще» ---------- */
  var type = '', all = false;
  var draw = function (say) {
    var found = rows.filter(function (r) { return !type || r.dataset.type === type; });
    var limit = type || all ? found.length : Math.min(found.length, mobile.matches ? 6 : 10);
    rows.forEach(function (r) { r.hidden = found.indexOf(r) < 0 || found.indexOf(r) >= limit; });
    tabs.forEach(function (t) {
      var on = t.dataset.type === type;
      t.classList.toggle('on', on); t.setAttribute('aria-pressed', on);
    });
    btn.hidden = limit >= found.length; more.classList.toggle('is-done', btn.hidden);
    num.textContent = found.length - limit;
    if (say) count.textContent = 'Показано ' + limit + ' з ' + found.length;
    box.classList.add('is-on');
    return found;
  };
  var fromUrl = function () {
    var t = new URLSearchParams(location.search).get('type') || '';
    type = tabs.some(function (b) { return b.dataset.type === t; }) ? t : '';
  };
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      type = t.dataset.type; draw(true);
      history.replaceState(history.state, '', location.pathname + (type ? '?type=' + type : '') + location.hash);
      /* таб натиснули з середини списку — повертаємо до його початку */
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView();
      var strip = t.parentNode;
      if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    });
  });
  btn.addEventListener('click', function () {
    var next = rows.filter(function (r) { return r.hidden; })[0];
    all = true; draw(true);
    if (next) next.focus({ preventScroll: true });
  });
  mobile.addEventListener('change', function () { draw(); });
  fromUrl(); draw();
})();
