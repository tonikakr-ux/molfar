/* =========================================================================
   Molfar — AI-асистент у хедері, варіант A4 (04.12.2026). Стилі: css/ai.css.

   Відповідь. Бекенду поки немає, тому відповідь складається на сторінці:
   запит порівнюється з коротким довідником послуг, галузей, кейсів і статей
   (KB нижче), і асистент показує збіги та одне речення-відповідь.
   Щоб підключити справжню модель, задайте до цього скрипта
     window.MOLFAR_AI_ENDPOINT = 'https://…';
   Скрипт надішле POST {q} і чекає JSON:
     {answer: "текст", links: [{cat: "Послуги"|"Галузі"|"Кейси", title, href}]}
   Якщо запит не вдався, працює локальний пошук.
   ========================================================================= */
(function () {
  var header = document.querySelector('.st-hd header');
  if (!header) return;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- довідник: що є на сайті ---------- */
  var S = '#v2-services', I = '#v2-industries', C = '#v2-cases', B = '#v2-blog';
  /* посилання на секції головної: на інших сторінках (audit.html) ведуть на index.html#… */
  /* сторінки в папках (blog/…): шлях до кореня беремо з адреси самого скрипта (../js/ai.js → ../) */
  var root = ((document.currentScript && document.currentScript.getAttribute('src')) || '').match(/^(?:\.\.\/)*/)[0];
  var page = function (h) { if (/^([a-z]+:|\/)/i.test(h)) return h; return h.charAt(0) !== '#' ? root + h : document.getElementById(h.slice(1)) ? h : root + 'index.html' + h; };
  var KB = [
    ['Послуги', 'Бізнес-аналітика', S, 'аналіт вимог дослідж стратег бізнес'],
    ['Послуги', 'Аудит продукту', 'audit.html', 'аудит перевір помилк ux юзабіл'],
    ['Послуги', 'Розробка вебзастосунків', S, 'розроб сайт вебзастос застосун crm кабінет запис портал магазин next react backend'],
    ['Послуги', 'Супровід продуктів', S, 'супров підтрим оновл хостинг підтримк'],
    ['Послуги', 'Дизайн', S, 'дизайн ui ux макет інтерфейс figma редизайн'],
    ['Послуги', 'Інтеграції', S, 'інтегр 1c api crm оплат платіж erp синхрон'],
    ['Послуги', 'Маркетинг та SEO', S, 'seo маркет просув реклам трафік пошук google швидк'],
    ['Послуги', 'Мобільні застосунки', S, 'мобіл flutter ios android застосун'],
    ['Галузі', 'Медицина', 'industry-medicine.html', 'медиц клінік лікар пацієнт запис стомат здоров'],
    ['Галузі', 'Фармацевтика', 'industry-pharma.html', 'фарм аптек препарат лік'],
    ['Галузі', 'Fashion-індустрія', 'industry-fashion.html', 'fashion фешн одяг мод бренд взут'],
    ['Галузі', 'Сервісний бізнес', 'industry-service.html', 'сервіс послуг салон замовл запис бронюв'],
    ['Галузі', 'Видавництва', 'industry-publishing.html', 'видав книг медіа контент журнал'],
    ['Галузі', 'Меблі та фурнітура', 'industry-furniture.html', 'меблі фурніт конфігур каталог'],
    ['Галузі', 'Промислова продукція', 'industry-industrial.html', 'промисл виробн завод b2b обладн'],
    ['Галузі', 'Логістика', 'industry-logistics.html', 'логіст доставк склад вантаж'],
    ['Кейси', 'РОСТ — B2B-магазин меблів', C, 'рост меблі b2b магазин опт'],
    ['Кейси', 'KeepStyle — e-commerce у фешн', C, 'keepstyle фешн одяг магазин e-commerce інтернет'],
    ['Кейси', 'Охорона праці — медіапортал', C, 'охорон праці медіа портал контент'],
    ['Кейси', 'Rebate Finance — фінансовий сервіс', C, 'rebate фінанс сервіс банк кредит'],
    ['Кейси', 'Topotronix — промисловий маркетплейс', C, 'topotronix промисл маркетплейс b2b'],
    ['Статті', 'Скільки коштує інтернет-магазин', B, 'кошт ціна вартість скільки бюджет магазин кошторис'],
    ['Статті', 'Next.js чи WordPress', B, 'next wordpress cms корпорат'],
    ['Статті', 'Core Web Vitals і SEO', B, 'швидк seo vitals core']
  ].map(function (r) { return { cat: r[0], title: r[1], href: r[2], kw: r[3].split(' ') }; });

  var stems = function (q) {
    return q.toLowerCase().replace(/[^a-zа-яіїєґ0-9\-]+/gi, ' ').split(' ')
      .filter(function (w) { return w.length > 2; });
  };
  var score = function (e, words) {
    var s = 0;
    words.forEach(function (w) {
      e.kw.forEach(function (k) { if (w.indexOf(k) === 0) s++; });
    });
    return s;
  };
  var local = function (q) {
    var words = stems(q);
    var hits = KB.map(function (e) { return { e: e, s: score(e, words) }; })
      .filter(function (h) { return h.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    var top = function (cat, fb) {
      var h = hits.filter(function (x) { return x.e.cat === cat; })[0];
      return h ? h.e : (fb ? KB.filter(function (e) { return e.title === fb; })[0] : null);
    };
    var srv = top('Послуги', 'Розробка вебзастосунків'), ind = top('Галузі'), cs = top('Кейси'), art = top('Статті');
    var price = /кошт|ціна|ціни|вартіст|скільки|бюджет/i.test(q);
    var answer;
    if (price) answer = 'Вартість залежить від обсягу й інтеграцій. Орієнтир дасть калькулятор нижче, а точний кошторис підготуємо після короткої розмови.';
    else if (ind && srv) answer = 'Маємо досвід у галузі «' + ind.title + '». Почнемо з напряму «' + srv.title + '» і підберемо рішення під ваші процеси.';
    else if (hits.length) answer = 'Найближче до вашого запиту — «' + hits[0].e.title + '». Нижче все, що знайшлося на сайті.';
    else answer = 'Точного збігу не знайшлося. Опишіть задачу детальніше або обговоріть її з менеджером: відповімо протягом дня.';
    var links = [srv, ind || top('Галузі', 'Сервісний бізнес'), cs || art || top('Кейси', 'РОСТ — B2B-магазин меблів')]
      .filter(Boolean).map(function (e) { return { cat: e.cat, title: e.title, href: e.href }; });
    if (price) links = [srv, art || ind, { cat: 'Калькулятор', title: 'Порахувати вартість', href: '#v2-quiz' }]
      .filter(Boolean).map(function (e) { return { cat: e.cat, title: e.title, href: e.href }; });
    return { answer: answer, links: links };
  };
  var ask = function (q) {
    var url = window.MOLFAR_AI_ENDPOINT;
    if (!url) return Promise.resolve(local(q));
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: q }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { return d && d.answer ? d : local(q); })
      .catch(function () { return local(q); });
  };

  /* ---------- розмітка ---------- */
  var ICON = '<svg class="ai-ic" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path class="ai-ic__big" d="M10 3.5c.5 4 2.3 5.9 6.5 6.5-4.2.6-6 2.5-6.5 6.5-.5-4-2.3-5.9-6.5-6.5 4.2-.6 6-2.5 6.5-6.5z" fill="currentColor"/><path d="M18 13.5c.25 2 1.1 2.9 3 3.2-1.9.3-2.75 1.2-3 3.2-.25-2-1.1-2.9-3-3.2 1.9-.3 2.75-1.2 3-3.2z" fill="currentColor"/></svg>';
  var X = '<svg class="ai-x" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  var CH = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor"/></svg>';
  var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };

  /* десктоп: перша клітинка в групі «кабінет / мова» */
  var group = header.querySelector(':scope > div > div');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ai-btn';
  btn.setAttribute('aria-label', 'Запитати AI-асистента'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'ai-pn');
  btn.innerHTML = ICON + X + '<span class="ai-tip" aria-hidden="true">AI-пошук: опишіть, що потрібно <kbd>/</kbd></span>';
  if (group) { group.style.position = 'relative'; group.insertBefore(btn, group.firstChild); }

  /* <1280: кнопка «AI-пошук» у хедері */
  var mbtn = document.createElement('button');
  mbtn.type = 'button'; mbtn.className = 'ai-m'; mbtn.setAttribute('aria-label', 'AI-пошук');
  mbtn.setAttribute('aria-expanded', 'false'); mbtn.setAttribute('aria-controls', 'ai-pn');
  mbtn.innerHTML = ICON + X + '<span class="ai-m__lbl">AI-пошук</span><span class="ai-m__close">Закрити</span>';
  var burger = header.querySelector('.nav-burger');
  header.insertBefore(mbtn, burger || null);

  var dim = document.createElement('div'); dim.className = 'ai-dim';
  var pn = document.createElement('div');
  pn.className = 'ai-pn'; pn.id = 'ai-pn'; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', 'AI-пошук по сайту');
  pn.innerHTML =
    '<span class="ai-pn__line" aria-hidden="true"></span><div class="ai-pn__in">' +
    '<form class="ai-f" role="search"><span class="ai-f__ic" aria-hidden="true">' + ICON + '</span>' +
    '<input class="ai-f__in" type="text" name="q" autocomplete="off" maxlength="300" placeholder="Опишіть, що вам потрібно" aria-label="Запит до AI-асистента">' +
    '<button class="ai-f__go" type="submit" aria-label="Надіслати запит">' + CH + '</button></form>' +
    '<div class="ai-out" aria-live="polite"></div></div>';
  document.body.appendChild(dim); document.body.appendChild(pn);

  var form = pn.querySelector('.ai-f'), input = pn.querySelector('.ai-f__in'), out = pn.querySelector('.ai-out');
  var CHIPS = ['Скільки коштує інтернет-магазин?', 'Кейси у фармацевтиці', 'Мобільний застосунок на Flutter'];
  var showChips = function () {
    out.innerHTML = '<div class="ai-chips">' + CHIPS.map(function (c) { return '<button type="button" class="ai-chip">' + esc(c) + '</button>'; }).join('') + '</div>';
    out.querySelectorAll('.ai-chip').forEach(function (b) { b.onclick = function () { input.value = b.textContent; submit(); }; });
  };

  /* ---------- відкриття / закриття ---------- */
  var opener = null;
  var setTop = function () {
    var b = header.getBoundingClientRect().bottom;
    document.documentElement.style.setProperty('--ai-top', Math.max(0, Math.round(b)) + 'px');
  };
  var setOpen = function (o, from) {
    if (o) {
      if (window.scrollY > 0) window.scrollTo(0, 0);
      setTop(); opener = from || btn;
      if (!out.children.length) showChips();
    }
    document.body.classList.toggle('ai-open', o);
    [btn, mbtn].forEach(function (b) { b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    btn.setAttribute('aria-label', o ? 'Закрити AI-пошук' : 'Запитати AI-асистента');
    if (o) setTimeout(function () { input.focus(); }, rm ? 0 : 300);
    else if (opener) opener.focus();
  };
  var isOpen = function () { return document.body.classList.contains('ai-open'); };
  btn.addEventListener('click', function () { setOpen(!isOpen(), btn); });
  mbtn.addEventListener('click', function () { setOpen(!isOpen(), mbtn); });
  dim.addEventListener('click', function () { setOpen(false); });
  window.addEventListener('resize', function () { if (isOpen()) setTop(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) setOpen(false);
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === '/' && !typing && !isOpen()) { e.preventDefault(); setOpen(true, btn); }
  });
  pn.addEventListener('click', function (e) { var a = e.target.closest('a[href^="#"]'); if (a) setOpen(false); });

  /* ---------- запит → «думає» → відповідь ---------- */
  var busy = false;
  var submit = function () {
    var q = input.value.trim();
    if (!q || busy) { input.focus(); return; }
    busy = true;
    out.innerHTML = '<span class="ai-think" aria-label="AI шукає відповідь"><i></i><i></i><i></i></span>';
    var dots = out.querySelectorAll('.ai-think i'), k = 0;
    var iv = setInterval(function () { dots.forEach(function (d, i) { d.classList.toggle('on', i === k % 3); }); k++; }, 220);
    var wait = new Promise(function (r) { setTimeout(r, rm ? 0 : 1200); });
    Promise.all([ask(q), wait]).then(function (res) {
      clearInterval(iv); busy = false; render(res[0]);
    });
  };
  form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  /* поле AI-агента на самій сторінці (блог): відкриває панель і одразу ставить запитання */
  document.querySelectorAll('form[data-ai-ask]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var own = f.querySelector('input'), q = own.value.trim();
      setOpen(true, own);
      if (q) { input.value = q; submit(); }
    });
  });

  var render = function (d) {
    var cats = {};
    (d.links || []).forEach(function (l) { (cats[l.cat] = cats[l.cat] || []).push(l); });
    out.innerHTML =
      '<div class="ai-ans"><span class="ai-mk"><span class="ai-up ai-ans__t">' + esc(d.answer) + '</span></span>' +
      '<span class="ai-mk"><span class="ai-up"><a class="ai-cta" href="' + page('#v2-form') + '"><span class="ai-cta__l">Обговорити проєкт</span><span class="ai-cta__t">' + CH + '</span></a></span></span></div>' +
      '<div class="ai-cats">' + Object.keys(cats).map(function (c) {
        return '<div class="ai-mk"><div class="ai-up"><span class="ai-cat__n">' + esc(c) + '</span>' +
          cats[c].map(function (l) { return '<a class="ai-cat__a" href="' + esc(page(l.href)) + '"><span>' + esc(l.title) + '</span>' + CH + '</a>'; }).join('') +
          '</div></div>';
      }).join('') + '</div>' +
      '<span class="ai-note">Відповіді AI можуть бути неточними.</span>';
    var ups = out.querySelectorAll('.ai-up');
    var delays = [0, 700, 700, 770, 840];
    requestAnimationFrame(function () {
      ups.forEach(function (u, i) { setTimeout(function () { u.classList.add('in'); }, rm ? 0 : (delays[i] != null ? delays[i] : 840 + (i - 4) * 70)); });
    });
  };

  /* ---------- зірочка повертається на 90° раз на 4 с; підказка — один раз ---------- */
  if (!rm) {
    var icons = document.querySelectorAll('.ai-btn .ai-ic, .ai-m .ai-ic'), turn = 0;
    setInterval(function () {
      turn++;
      icons.forEach(function (s) { var p = s.querySelector('.ai-ic__big'); p.style.transform = 'rotate(' + (turn * 90) + 'deg)'; });
    }, 4000);
  }
  try {
    if (!sessionStorage.getItem('ai-tip')) {
      var tip = btn.querySelector('.ai-tip');
      setTimeout(function () { if (!isOpen()) tip.classList.add('is-on'); }, 3500);
      setTimeout(function () { tip.classList.remove('is-on'); }, 8500);
      sessionStorage.setItem('ai-tip', '1');
    }
  } catch (e) {}
})();
