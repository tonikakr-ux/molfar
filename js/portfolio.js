/* Molfar — сторінка «Портфоліо» (portfolio.html). Стилі — css/portfolio.css.
   1. Таби за типом проєкту. Вибір пишеться в адресу: portfolio.html?type=shop|portal|image|land.
   2. «Показати ще»: на вкладці «Усі» спершу 10 кейсів, на мобайлі 6.
   3. AI-агент: підбирає два схожі кейси за ключовими словами з ANSWERS нижче. Назву, посилання й обкладинку
      бере з рядка кейсу на сторінці. Справжньої моделі поки немає: щоб підключити її, замініть функцію find. */
(function () {
  var box = document.querySelector('.pl');
  if (!box) return;
  var rows = [].slice.call(box.querySelectorAll('.pf-row'));
  var tabs = [].slice.call(box.querySelectorAll('.pl-tab'));
  var more = box.querySelector('.pl-more'), btn = more.querySelector('button');
  var num = more.querySelector('.pl-more__n'), count = document.getElementById('pl-count');
  var mobile = window.matchMedia('(max-width:767px)'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1–2. Таби й «Показати ще» ---------- */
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

  /* ---------- 3. AI-агент. Факти — зі сторінок кейсів на molfar.net ---------- */
  var ANSWERS = [
    { re: /1\s*[сc](?![а-яіїєґa-z])|crm|облік|інтеграц/i, text: 'В обох проєктах сайт обмінюється з 1С даними про товари, наявність і замовлення.',
      cases: { keepstyle: 'Асортимент, ціни й наявність приходять з 1С, замовлення — у 1С і CRM.', mt: 'Обмін із 1С: товари, наявність у філіях, замовлення.' } },
    { re: /b2b|опт(?!им)|гурт|дилер|партнер/i, text: 'Гуртові клієнти працюють через сайт: зі своїми цінами й статусами замовлень.',
      cases: { rost: 'Клієнт сам оформлює замовлення й бачить, на якому воно етапі.', mt: 'Знижки рахуються за статусом покупця: роздріб чи гурт.' } },
    { re: /журнал|видан|видав|передплат|підписк|статт/i, text: 'Обидва журнали перейшли в електронний формат.',
      cases: { ohorona: 'Доступ за передплатою, рідер, онлайн-консультації.', agro: 'Електронна версія журналу для аграріїв.' } },
    { re: /онов|редизайн|старий|старого/i, text: 'Тут сайт уже був: ми оновили дизайн і додали функції.',
      cases: { pelts: 'Новий дизайн і сторінки, які Google може індексувати.', amgood: 'Новий дизайн і більше функцій.' } },
    { re: /кордон|європ|сша|експорт|мов[аи]|валют|одяг|магазин/i, text: 'Обидва магазини підлаштовуються під країну покупця.',
      cases: { keepstyle: 'Геозони: у кожній своя мова, оплата й доставка.', ethicall: 'Валюта й мова визначаються за місцем покупця.' } }
  ];
  var find = function (q) { return ANSWERS.filter(function (a) { return a.re.test(q); })[0]; };

  var ai = document.querySelector('.pl-ai'), form = ai.querySelector('.pl-ask'), input = form.querySelector('input');
  var chips = [].slice.call(ai.querySelectorAll('.pl-chip')), out = ai.querySelector('.pl-ans'), cards = out.querySelector('.pl-ans__c'), timer;
  var card = function (id, why) {
    var row = box.querySelector('[data-case="' + id + '"]'), a = document.createElement('a');
    a.className = 'pl-card'; a.href = row.href;
    a.innerHTML = '<img alt=""><span class="pl-card__b"><h3></h3><p></p></span>';
    a.querySelector('img').src = row.querySelector('.pf-imgs img:last-of-type').src;
    a.querySelector('h3').textContent = row.querySelector('.pf-name').textContent;
    a.querySelector('p').textContent = why;
    return a;
  };
  var answer = function (q) {
    clearTimeout(timer);
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.textContent === q); });
    out.hidden = false; out.classList.add('is-wait');
    timer = setTimeout(function () {
      var a = find(q);
      out.classList.remove('is-wait');
      out.querySelector('.pl-ans__h').textContent = a ? 'Є два схожі кейси' : 'Точного збігу немає';
      out.querySelector('.pl-ans__p').textContent = a ? a.text : 'Розкажіть про задачу менеджеру: підкажемо, що з нашого досвіду вам підійде.';
      cards.replaceChildren.apply(cards, a ? Object.keys(a.cases).map(function (id) { return card(id, a.cases[id]); }) : []);
    }, calm ? 0 : 1200);
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (q) answer(q); else input.focus();
  });
  chips.forEach(function (c) { c.addEventListener('click', function () { input.value = c.textContent; answer(c.textContent); }); });
})();
