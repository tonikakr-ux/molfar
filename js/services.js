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
      var cs = getComputedStyle(row), top = parseFloat(cs.top), rect = row.getBoundingClientRect();
      /* на екранах ширше 1920 сторінку масштабує html{zoom}: getBoundingClientRect дає масштабовані px,
         а computed top — ні, тому переводимо top у ті самі одиниці */
      var z = row.offsetHeight ? rect.height / row.offsetHeight : 1;
      var line = cs.position === 'sticky' && !isNaN(top) ? top * z + 2 : window.innerHeight * 0.4;
      if (rect.top <= line) active = i;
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

/* Планшет і мобайл (≤1023): теги — не більше 2 рядків, решта ховається в «+N».
   На десктопі показуємо як у розмітці (до 6 + «+N»). «+N» веде на сторінку послуги. */
(function () {
  var mq = window.matchMedia('(max-width:1023px)');
  var boxes = Array.prototype.slice.call(document.querySelectorAll('#v2-services .srv-chips'));
  if (!boxes.length) return;
  boxes.forEach(function (box) {
    var more = box.querySelector('.srv-chip--more');
    box._href = box.closest('.srv-row').querySelector('.srv-ttl a').getAttribute('href');
    if (more) more.href = box._href;
    box._base = more ? parseInt(more.textContent.replace(/\D/g, ''), 10) || 0 : 0;
    box._moreText = more ? more.textContent : '';
  });
  function rowsOf(els) {
    var tops = [];
    els.forEach(function (el) { if (el.style.display !== 'none' && tops.indexOf(el.offsetTop) < 0) tops.push(el.offsetTop); });
    return tops.length;
  }
  function apply() {
    boxes.forEach(function (box) {
      var chips = Array.prototype.slice.call(box.querySelectorAll('.srv-chip:not(.srv-chip--more)'));
      var more = box.querySelector('.srv-chip--more');
      chips.forEach(function (c) { c.style.display = ''; });
      if (more) { more.textContent = box._moreText; more.style.display = box._moreText ? '' : 'none'; }
      if (!mq.matches) return;
      if (!more) { more = document.createElement('a'); more.href = box._href; more.className = 'srv-chip srv-chip--more'; box.appendChild(more); box._moreText = ''; }
      var hidden = 0;
      function label() { more.textContent = '+' + (hidden + box._base); more.style.display = hidden + box._base ? '' : 'none'; }
      label();
      while (rowsOf(chips.concat(more)) > 2 && hidden < chips.length) {
        chips[chips.length - 1 - hidden].style.display = 'none';
        hidden++;
        label();
      }
    });
  }
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(apply, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
  apply();
})();

/* Курсор над карткою: «[ Переглянути ]» іде за мишею (лише миша; на сенсорі не показується).
   Над тегами, назвою й стрілкою ховається — там звичайні посилання. Клік по порожньому місцю картки
   веде туди ж, куди й назва. */
(function () {
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var own = '.srv-chip, .srv-go, .srv-ttl a';
  Array.prototype.slice.call(document.querySelectorAll('#v2-services .srv-row')).forEach(function (row) {
    row.addEventListener('pointermove', function (e) {
      if (e.target.closest(own)) { row.classList.remove('is-cur'); return; }
      var r = row.getBoundingClientRect(), z = row.offsetWidth ? r.width / row.offsetWidth : 1;
      row.style.setProperty('--cx', ((e.clientX - r.left) / z).toFixed(1) + 'px');
      row.style.setProperty('--cy', ((e.clientY - r.top) / z).toFixed(1) + 'px');
      row.classList.toggle('on-img', !!e.target.closest('.srv-media'));
      row.classList.add('is-cur');
    });
    row.addEventListener('pointerleave', function () { row.classList.remove('is-cur'); });
    row.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var link = row.querySelector('.srv-ttl a');
      if (link) link.click();
    });
  });
})();
