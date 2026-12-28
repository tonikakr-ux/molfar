/* Molfar — сторінка «Контакти»: запис на дзвінок, копіювання, годинник Києва.
   Підключається перед main.js: той перетворює select[data-dd] на фірмовий дропдаун. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KYIV = 'Europe/Kyiv';
  try { new Intl.DateTimeFormat('uk', { timeZone: KYIV }); } catch (e) { KYIV = 'Europe/Kiev'; }

  /* ---------- Помилки полів ---------- */
  function err(input, msg) {
    var fl = input.closest('.fl'), e = $('.ct-err', fl);
    fl.classList.toggle('is-bad', !!msg);
    input.setAttribute('aria-invalid', String(!!msg));
    e.textContent = msg || ''; e.hidden = !msg;
    return !msg;
  }
  var isMail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };

  /* ---------- Запис на дзвінок. Слоти демонстраційні: будні, 10:00–17:30 за Києвом. ---------- */
  var tzSel = $('#ct-tz'), grid = $('#ct-days'), slotsBox = $('#ct-slots'), dayT = $('#ct-dayt'), monT = $('#ct-mon');
  var prev = $('#ct-prev'), next = $('#ct-nextm'), book = $('#ct-bookf'), bookB = $('#ct-bookb');
  var DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'], day = null, slot = null, month = null, byDay = {};

  try {
    var mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    var known = $$('option', tzSel).filter(function (o) { return o.value === mine || (o.value === KYIV && mine === 'Europe/Kiev'); })[0];
    if (known) known.selected = true;
    else if (mine) {
      var o = document.createElement('option'); o.value = mine; o.textContent = 'Ваш час: ' + mine.split('/').pop().replace(/_/g, ' ');
      tzSel.insertBefore(o, tzSel.firstChild); o.selected = true;
    }
  } catch (e) { /* лишається Київ */ }

  function parts(ts, tz) {
    var r = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(ts)).forEach(function (p) { r[p.type] = p.value; });
    return { key: r.year + '-' + r.month + '-' + r.day, time: r.hour + ':' + r.minute, utc: Date.UTC(r.year, r.month - 1, r.day, r.hour, r.minute) };
  }
  function offset(ts, tz) { return Math.round(parts(ts, tz).utc / 6e4) - Math.floor(ts / 6e4); }
  function kyivTs(y, m, d, min) { var g = Date.UTC(y, m, d, 0, min); return g - offset(g, KYIV) * 6e4; }
  var slots = (function () {
    var out = [], t = parts(Date.now(), KYIV).key.split('-');
    for (var i = 1; i <= 42; i++) {
      var dt = new Date(Date.UTC(+t[0], t[1] - 1, +t[2] + i)), wd = dt.getUTCDay();
      if (wd === 0 || wd === 6) continue;
      for (var n = 0; n < 16; n++) if ((dt.getUTCDate() * 7 + n * 5) % 3) out.push(kyivTs(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), 600 + n * 30));
    }
    return out;
  })();
  var human = function (key, opt) { var k = key.split('-'); return new Intl.DateTimeFormat('uk', Object.assign({ timeZone: 'UTC' }, opt)).format(new Date(Date.UTC(k[0], k[1] - 1, k[2]))); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var utc = function (min) { var a = Math.abs(min); return 'UTC' + (min < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : ''); };

  function regroup() {
    byDay = {}; slots.forEach(function (ts) { var k = parts(ts, tzSel.value).key; (byDay[k] = byDay[k] || []).push(ts); });
    if (slot) day = parts(slot, tzSel.value).key;
    if (!byDay[day]) day = Object.keys(byDay)[0];
    month = day.slice(0, 7);
    drawCal(); drawSlots(); drawSum();
  }
  function drawCal() {
    var y = +month.slice(0, 4), m = +month.slice(5) - 1, keys = Object.keys(byDay);
    monT.textContent = cap(human(month + '-01', { month: 'long' })) + ' ' + y;
    prev.disabled = month <= keys[0].slice(0, 7); next.disabled = month >= keys[keys.length - 1].slice(0, 7);
    grid.textContent = '';
    DAYS.forEach(function (d) { var s = document.createElement('span'); s.textContent = d; grid.appendChild(s); });
    var lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (var d = 1; d <= len; d++) (function (d) {
      var k = month + '-' + String(d).padStart(2, '0'), b = document.createElement('button');
      b.type = 'button'; b.className = 'ct-d'; b.textContent = d; b.disabled = !byDay[k];
      b.setAttribute('aria-label', human(k, { weekday: 'long', day: 'numeric', month: 'long' }));
      b.setAttribute('aria-pressed', String(k === day));
      if (d === 1) b.style.gridColumnStart = lead + 1;
      b.addEventListener('click', function () { day = k; slot = null; drawCal(); drawSlots(); drawSum(); $$('.ct-d', grid)[d - 1].focus(); });
      grid.appendChild(b);
    })(d);
  }
  function drawSlots() {
    dayT.textContent = cap(human(day, { weekday: 'long', day: 'numeric', month: 'long' }));
    slotsBox.textContent = '';
    byDay[day].forEach(function (ts, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ct-s'; b.textContent = parts(ts, tzSel.value).time;
      b.setAttribute('aria-pressed', String(ts === slot));
      b.addEventListener('click', function () { slot = ts; drawSlots(); drawSum(); slotsBox.children[i].focus(); });
      slotsBox.appendChild(b);
    });
  }
  function drawSum() {
    var tz = tzSel.value, away = slot && offset(slot, tz) !== offset(slot, KYIV);
    $('#ct-sumw').textContent = cap(human(day, { weekday: 'long' }));
    $('#ct-sumday').textContent = human(day, { day: 'numeric', month: 'long' });
    $('#ct-whent').classList.toggle('is-empty', !slot);
    $('#ct-sumz').textContent = !slot ? 'Час' : away ? utc(offset(slot, tz)) + ', у Києві ' + parts(slot, KYIV).time : 'Час за Києвом';
    $('#ct-sumt').textContent = slot ? parts(slot, tz).time : 'Оберіть';
    bookB.disabled = !slot;
  }
  function shift(n) { var y = +month.slice(0, 4), m = +month.slice(5) - 1 + n; month = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7); drawCal(); }
  prev.addEventListener('click', function () { shift(-1); });
  next.addEventListener('click', function () { shift(1); });
  tzSel.addEventListener('change', regroup);
  regroup();

  var bName = $('#ct-bname'), bMail = $('#ct-bmail'), bOk = $('#ct-bok');
  [bName, bMail].forEach(function (f) { f.addEventListener('input', function () { if (f.closest('.fl').classList.contains('is-bad')) err(f, ''); }); });
  book.addEventListener('submit', function (e) {
    e.preventDefault(); if (!slot) return;
    var a = err(bName, bName.value.trim() ? '' : 'Напишіть, як до вас звертатися.'), b = err(bMail, isMail(bMail.value.trim()) ? '' : 'Перевірте email: на нього прийде посилання.');
    if (!a || !b) { (a ? bMail : bName).focus(); return; }
    $('#ct-bokt').textContent = 'Час обрано. Посилання на дзвінок прийде на ' + bMail.value.trim() + '.';
    book.hidden = true; bOk.hidden = false; $('#ct-bch').focus({ preventScroll: true });
  });
  $('#ct-bch').addEventListener('click', function () { bOk.hidden = true; book.hidden = false; slot = null; drawSlots(); drawSum(); });

  /* ---------- Копіювання ---------- */
  var tId;
  function say(t) { var toast = $('.ai-toast'); if (!toast) return; toast.textContent = t; toast.classList.add('on'); clearTimeout(tId); tId = setTimeout(function () { toast.classList.remove('on'); }, 2400); }
  $$('.ct-cp').forEach(function (b) {
    var v = b.getAttribute('data-copy'), bad = function () { say('Не вдалося скопіювати'); };
    b.addEventListener('click', function () {
      try {
        navigator.clipboard.writeText(v).then(function () {
          say('Скопійовано: ' + v); b.classList.add('is-ok'); setTimeout(function () { b.classList.remove('is-ok'); }, 1800);
        }, bad);
      } catch (e) { bad(); }
    });
  });

  /* ---------- Годинник Києва ---------- */
  function clock() { var t = parts(Date.now(), KYIV).time; $$('[data-clock]').forEach(function (e) { e.textContent = t; }); }
  clock(); setInterval(clock, 1e4);

  /* ---------- Введене не губиться, коли виходить нова версія сторінки ---------- */
  var hot = window.claude && window.claude.hot;
  var fields = $$('.ct-book input');
  if (hot && hot.snapshot) hot.snapshot(function () {
    return { day: day, slot: slot, f: fields.map(function (e) { return [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]; }) };
  });
  if (hot && hot.ready) hot.ready(function (d) {
    if (!d || !d.f) return;
    d.f.forEach(function (x) { var e = document.getElementById(x[0]); if (!e) return; if (typeof x[1] === 'boolean') e.checked = x[1]; else e.value = x[1]; });
    if (slots.indexOf(d.slot) > -1) slot = d.slot; if (byDay[d.day]) day = d.day;
    regroup();
  });
})();
