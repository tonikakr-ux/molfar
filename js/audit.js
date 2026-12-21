/* Molfar — сторінка «Аудит сайту»: сервісні картки видів аудиту (поява, лічильник цін, параллакс),
   лінія прогресу під кейсами, рекомендації → картка аудиту, вибір аудиту → поле «Що потрібно зробити?» у формі.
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

  progressBar($('#au-cases .bl-grid'));

  /* --- Види аудиту: сервісні картки (.au-svc) --- */
  var cards = $$('.au-svc');
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* лінії ілюстрацій малюються самі: кожна фігура отримує pathLength=1 */
  $$('.au-svc__vis svg path, .au-svc__vis svg rect, .au-svc__vis svg circle').forEach(function (el) {
    if (el.closest('clipPath') || el.hasAttribute('data-nodraw') || el.classList.contains('af')) return;
    el.setAttribute('pathLength', '1');
  });

  /* ціна рахується від 0 */
  function count(el) {
    var to = +el.dataset.to, t0 = performance.now();
    function tick(t) {
      var k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(tick);
    }
    el.textContent = '0'; requestAnimationFrame(tick);
  }

  if (reduce || !('IntersectionObserver' in window)) {
    cards.forEach(function (c) { c.classList.add('in', 'done'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; })
        .sort(function (a, b) { return cards.indexOf(a) - cards.indexOf(b); });
      batch.forEach(function (c, i) {
        io.unobserve(c);
        var d = i * 120;
        c.style.setProperty('--d', d + 'ms');
        c.classList.add('in');
        setTimeout(function () { $$('.au-svc__num', c).forEach(count); }, d + 800);
        setTimeout(function () { c.classList.add('done'); }, d + 2700);
      });
    }, { rootMargin: '0px 0px -20% 0px' });
    cards.forEach(function (c) {
      $$('.au-svc__num', c).forEach(function (n) { n.textContent = '0'; });
      io.observe(c);
    });
  }

  /* параллакс шарів ілюстрації й світла пляма за курсором */
  if (!reduce && fine) {
    cards.forEach(function (card) {
      var v = $('.au-svc__vis', card);
      card.addEventListener('pointermove', function (e) {
        var r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        v.style.setProperty('--mx', ((x - 0.5) * 2).toFixed(3));
        v.style.setProperty('--my', ((y - 0.5) * 2).toFixed(3));
        v.style.setProperty('--px', (x * 100).toFixed(1) + '%');
        v.style.setProperty('--py', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        v.style.setProperty('--mx', 0); v.style.setProperty('--my', 0);
        v.style.setProperty('--px', '50%'); v.style.setProperty('--py', '50%');
      });
    });
  }

  /* --- «Рекомендуємо» → потрібна картка аудиту з підсвіткою --- */
  function pick(card) {
    $$('.au-svc.is-picked').forEach(function (c) { c.classList.remove('is-picked'); });
    void card.offsetWidth;
    card.classList.add('is-picked');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#audit-"]');
    if (!a) return;
    var card = $(a.getAttribute('href'));
    if (!card) return;
    e.preventDefault();
    card.scrollIntoView({ behavior: behavior, block: 'center' });
    pick(card);
    if (history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
  });

  /* --- пряме посилання на картку (audit.html#audit-ux з головної) --- */
  var deep = /^#audit-[a-z]+$/.test(location.hash) && $(location.hash);
  if (deep) {
    window.addEventListener('load', function () { deep.scrollIntoView({ block: 'center' }); pick(deep); });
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
