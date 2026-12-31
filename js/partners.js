/* Molfar — сторінка «Партнерам»: моделі співпраці, вибір моделі з карток, форма партнера */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  /* Моделі: одна картка завжди активна */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.pt-m__i'));
  cards.forEach(function (card) {
    function on() { cards.forEach(function (c) { c.classList.toggle('is-on', c === card); }); }
    card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
    card.addEventListener('focusin', on);
    card.addEventListener('click', on);
  });

  /* Відео під заголовком: звук і пауза. Коли в .pt-vid__m стоятиме <video>, кнопки керуватимуть ним */
  var vid = $('pt-vid');
  if (vid) {
    var film = vid.querySelector('video');
    $('pt-vid-snd').addEventListener('click', function () {
      var on = this.classList.toggle('is-alt');
      this.setAttribute('aria-label', on ? 'Вимкнути звук' : 'Увімкнути звук');
      if (film) film.muted = !on;
    });
    $('pt-vid-stop').addEventListener('click', function () {
      var off = this.classList.toggle('is-alt');
      this.setAttribute('aria-label', off ? 'Увімкнути відео' : 'Зупинити відео');
      vid.classList.toggle('is-off', off);
      if (film) film[off ? 'pause' : 'play']();
    });
  }

  /* Клік по плитці «хто ви» або по кнопці моделі одразу позначає варіант у формі */
  document.querySelectorAll('[data-who],[data-model]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (!$('pt-ok').hidden) again();
      var r = $(a.dataset.who ? 'p-who-' + a.dataset.who : 'p-model-' + a.dataset.model);
      if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  });

  var form = $('pt-form'), ok = $('pt-ok'), err = $('pt-err');
  function again() { ok.hidden = true; form.hidden = false; }
  function bad(el) {
    if (el.id === 'p-phone') return el.value.replace(/\D/g, '').length < 9;
    return !el.value.trim() || !el.checkValidity();
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var wrong = ['p-name', 'p-phone', 'p-email'].map($).filter(function (el) {
      var w = el.required ? bad(el) : !!el.value && !el.checkValidity();
      if (w) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'pt-err'); }
      else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      return w;
    });
    err.hidden = !wrong.length;
    if (wrong.length) {
      err.textContent = { 'p-name': 'Вкажіть ім’я.', 'p-phone': 'Перевірте номер телефону.', 'p-email': 'Перевірте email.' }[wrong[0].id];
      wrong[0].focus(); return;
    }
    form.reset(); form.hidden = true; ok.hidden = false; ok.focus();
  });
  /* Моделей можна вибрати кілька; «Ще не знаю» знімає решту, і навпаки */
  form.addEventListener('input', function (e) {
    if (e.target.name !== 'model' || !e.target.checked) return;
    var any = e.target.value === 'any';
    form.querySelectorAll('[name="model"]').forEach(function (m) { if (m !== e.target && (any || m.value === 'any')) m.checked = false; });
  });
  form.addEventListener('input', function (e) { if (e.target.removeAttribute) e.target.removeAttribute('aria-invalid'); err.hidden = true; });
  $('pt-again').addEventListener('click', function () { again(); $('p-name').focus(); });
})();
