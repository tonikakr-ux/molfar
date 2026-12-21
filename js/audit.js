/* Molfar — сторінка «Аудит сайту»: стрічка видів аудиту (стрілки, клавіатура, лінія прогресу),
   рекомендації → картка аудиту, вибір аудиту → поле «Що потрібно зробити?» у формі.
   Спільний інтерактив (меню, FAQ, кроки, форма, рух) дає js/main.js, js/motion.js, js/menu.js. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var behavior = reduce ? 'auto' : 'smooth';

  /* --- лінія прогресу під стрічками: та сама .hs-bar, що й у js/hscroll.js головної --- */
  var GAP = 12;
  function progressBar(el) {
    if (!el || el.dataset.hs) return;
    el.dataset.hs = '1';
    var bar = document.createElement('div'); bar.className = 'hs-bar'; bar.setAttribute('aria-hidden', 'true');
    var thumb = document.createElement('i'); bar.appendChild(thumb);
    el.insertAdjacentElement('afterend', bar);
    var timer;
    function place() {
      var ps = getComputedStyle(el.parentElement);
      var stacked = (ps.display.indexOf('flex') > -1 && ps.flexDirection.indexOf('column') === 0) || ps.display.indexOf('grid') > -1;
      var gap = stacked ? parseFloat(ps.rowGap) || 0 : 0;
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
      update(); bar.classList.add('on');
      clearTimeout(timer); timer = setTimeout(function () { bar.classList.remove('on'); }, 800);
    }, { passive: true });
    window.addEventListener('resize', function () { place(); update(); });
    place(); update();
  }

  /* --- стрічка видів аудиту --- */
  var rail = $('#au-rail');
  var arrows = $$('.au-arrow');
  function step() {
    var cards = rail.children;
    if (cards.length < 2) return 0;
    return cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
  }
  function edges() {
    if (!arrows.length) return;
    arrows[0].setAttribute('aria-disabled', rail.scrollLeft < 2 ? 'true' : 'false');
    arrows[1].setAttribute('aria-disabled', rail.scrollWidth - rail.clientWidth - rail.scrollLeft < 2 ? 'true' : 'false');
  }
  function move(dir, byPage) {
    var s = step(); if (s <= 0) return;
    var count = byPage ? Math.max(1, Math.floor(rail.clientWidth / s)) : 1;
    var pos = rail.scrollLeft / s;
    var cur = dir < 0 ? Math.ceil(pos - 0.01) : Math.floor(pos + 0.01);
    rail.scrollTo({ left: (cur + dir * count) * s, behavior: behavior });
  }
  if (rail) {
    arrows.forEach(function (b) {
      b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') move(+b.dataset.dir, true); });
    });
    rail.addEventListener('keydown', function (e) {
      if (e.target !== rail || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); rail.scrollTo({ left: e.key === 'Home' ? 0 : rail.scrollWidth, behavior: behavior }); }
    });
    rail.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    edges();
    progressBar(rail);
  }
  progressBar($('#au-cases .bl-grid'));

  /* --- «Рекомендуємо» → секція аудитів і потрібна картка в стрічці --- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#audit-"]');
    if (!a || !rail) return;
    var card = $(a.getAttribute('href'));
    if (!card) return;
    e.preventDefault();
    $('#au-audits').scrollIntoView({ behavior: behavior });
    rail.scrollTo({ left: card.offsetLeft - rail.offsetLeft, behavior: behavior });
    $$('.au-card.is-picked').forEach(function (c) { c.classList.remove('is-picked'); });
    card.classList.add('is-picked');
    if (history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
  });

  /* --- пряме посилання на картку (audit.html#audit-ux з головної): прокрутити стрічку до неї --- */
  var deep = /^#audit-[a-z]+$/.test(location.hash) && $(location.hash);
  if (deep && rail) {
    deep.classList.add('is-picked');
    window.addEventListener('load', function () {
      rail.scrollTo({ left: deep.offsetLeft - rail.offsetLeft });
      $('#au-audits').scrollIntoView();
    });
  }

  /* --- «Замовити аудит» у картці → форма з назвою аудиту в полі задачі --- */
  var task = $('#f-task');
  $$('[data-audit]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!task) return;
      var line = 'Аудит: ' + btn.dataset.audit;
      var rest = task.value.replace(/^Аудит: .*(\n|$)/, '');
      task.value = line + (rest ? '\n' + rest : '\n');
      setTimeout(function () { var n = $('#f-name'); if (n) n.focus({ preventScroll: true }); }, reduce ? 0 : 600);
    });
  });
})();

/* Перший екран: скан лінзою — старт, коли шари фото декодовано (страховка 3 с) */
(function () {
  var hero = document.querySelector('.au-scan');
  if (!hero || !document.documentElement.classList.contains('mo')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var done = false;
  function start() { if (done) return; done = true; requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add('is-in'); }); }); }
  var safety = setTimeout(start, 3000);
  var imgs = Array.prototype.slice.call(hero.querySelectorAll('img'));
  Promise.all(imgs.map(function (i) { return i.decode ? i.decode().catch(function () {}) : null; })).then(function () { clearTimeout(safety); start(); });
})();
