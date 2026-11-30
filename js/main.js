/* Molfar — інтерактив головної: галузі, технології, «Як ми працюємо»,
   «Читати більше», дропдаун способу зв'язку, бургер, кнопка «вгору». */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var desktop = window.matchMedia('(min-width: 900px)');

  /* Галузі: відкривається картка під курсором; без курсора — автоперемикання */
  var track = $('.ind-track');
  if (track) {
    var cards = $$('.ind-card', track), hovered = false, timer;
    track.classList.add('js');
    var mobile = window.matchMedia('(max-width: 767px)');
    /* мобайл: ?ind=a — вертикальний акордеон, за замовчуванням (b) — картка + смуга наступної */
    /* варіант A можна відкрити через ?ind=a або #ind-a (у Claude-артефакті працює лише хеш) */
    var mode = (location.search.match(/[?&]ind=(a|b)/) || location.hash.match(/^#ind-(a|b)$/) || [])[1] || 'b';
    var ctrl = $('.ind-ctrl'), cnt = ctrl && $('.ind-cnt b', ctrl), prog = ctrl && $('.ind-prog i', ctrl);
    var idx = function () { return cards.findIndex(function (x) { return x.classList.contains('on'); }); };
    var open = function (c) {
      cards.forEach(function (x) { x.classList.toggle('on', x === c); });
      var i = cards.indexOf(c), n = cards.length;
      cards.forEach(function (x, j) { x.classList.toggle('nx', j === (i + 1) % n); });
      if (cnt) cnt.textContent = (i < 9 ? '0' : '') + (i + 1);
      if (prog) prog.style.width = ((i + 1) / n * 100) + '%';
    };
    var step = function (d) { open(cards[(idx() + d + cards.length) % cards.length]); };
    open(cards[Math.max(idx(), 0)]);
    var applyMode = function () {
      track.classList.toggle('m-a', mobile.matches && mode === 'a');
      track.classList.toggle('m-b', mobile.matches && mode === 'b');
    };
    applyMode();
    if (mobile.addEventListener) mobile.addEventListener('change', applyMode);
    cards.forEach(function (c) {
      c.addEventListener('mouseenter', function () { if (desktop.matches) open(c); });
      c.addEventListener('focus', function () { if (desktop.matches || c.matches(':focus-visible')) open(c); });
      /* на мобайлі перший тап по закритій галузі відкриває її, а не переходить за посиланням */
      c.addEventListener('click', function (e) {
        if (mobile.matches && !c.classList.contains('on')) { e.preventDefault(); open(c); }
      });
    });
    if (ctrl) {
      $('.ind-prev', ctrl).addEventListener('click', function () { step(-1); });
      $('.ind-next', ctrl).addEventListener('click', function () { step(1); });
    }
    /* свайп у варіанті B */
    var x0 = null, y0 = 0;
    track.addEventListener('touchstart', function (e) { if (!track.classList.contains('m-b')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    track.addEventListener('mouseenter', function () { hovered = true; track.classList.add('hovering'); });
    track.addEventListener('mouseleave', function () { hovered = false; track.classList.remove('hovering'); });
    /* червона лінія зверху — таймлайн: коли дійшла до кінця, показуємо наступну галузь */
    track.addEventListener('animationend', function (e) {
      if (e.animationName !== 'indTimeline' || hovered || !desktop.matches) return;
      var i = cards.indexOf(e.target);
      if (i > -1 && e.target.classList.contains('on')) open(cards[(i + 1) % cards.length]);
    });
  }

  /* Технології: таби */
  var tabs = $$('.tk-tabs .tc-tab'), grids = $$('.tk-grid');
  tabs.forEach(function (t, i) {
    t.setAttribute('aria-selected', t.classList.contains('on'));
    t.addEventListener('click', function () {
      tabs.forEach(function (x, j) { x.classList.toggle('on', j === i); x.setAttribute('aria-selected', j === i); });
      grids.forEach(function (g, j) { g.style.display = j === i ? 'grid' : 'none'; });
    });
  });

  /* Як ми працюємо: кроки-акордеон (один відкритий) */
  var steps = $$('.sa-row');
  steps.forEach(function (r) {
    r.setAttribute('aria-expanded', r.classList.contains('on'));
    r.addEventListener('click', function () {
      steps.forEach(function (x) { var on = x === r; x.classList.toggle('on', on); x.setAttribute('aria-expanded', on); });
    });
  });

  /* SEO-блок: «Читати більше» */
  var seoBtn = $('.seo-btn'), seoBox = $('.seo-box');
  if (seoBtn && seoBox) seoBtn.addEventListener('click', function () {
    var o = seoBox.classList.toggle('open');
    seoBtn.textContent = o ? 'Згорнути −' : 'Читати більше +';
    seoBtn.setAttribute('aria-expanded', o);
  });

  /* Меню: бургер у хедері (планшет) і кнопка «Меню» в нижній панелі (мобайл) */
  var toggles = $$('.nav-burger, .dock-menu');
  var setNav = function (o) {
    document.body.classList.toggle('nav-open', o);
    toggles.forEach(function (b) { b.setAttribute('aria-expanded', o); b.setAttribute('aria-label', o ? 'Закрити меню' : 'Меню'); });
  };
  toggles.forEach(function (b) {
    b.removeAttribute('onclick');
    b.addEventListener('click', function (e) { e.stopPropagation(); setNav(!document.body.classList.contains('nav-open')); });
  });
  var mainNav = $('.st-hd header nav');
  if (mainNav) mainNav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('click', function (e) {
    if (document.body.classList.contains('nav-open') && mainNav && !mainNav.contains(e.target)) setNav(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* Технології (мобайл): стрілка, що гортає таби, ховається в кінці стрічки */
  var txTabs = $('#v2-tech .tx__tabs');
  if (txTabs) {
    var txBody = txTabs.parentNode, more = document.createElement('button');
    more.type = 'button'; more.className = 'tx__more'; more.setAttribute('aria-label', 'Більше категорій'); more.tabIndex = -1;
    more.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z" fill="currentColor"/></svg>';
    txTabs.insertAdjacentElement('afterend', more);
    var txEnd = function () { txBody.classList.toggle('is-end', txTabs.scrollLeft + txTabs.clientWidth >= txTabs.scrollWidth - 8); };
    txTabs.addEventListener('scroll', txEnd, { passive: true }); window.addEventListener('resize', txEnd); txEnd();
    more.addEventListener('click', function () { txTabs.scrollBy({ left: Math.round(txTabs.clientWidth * 0.6), behavior: 'smooth' }); });
    /* підказка «тут гортається»: коли таби вперше з'являються на екрані, стрічка злегка зсувається і повертається */
    if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var peek = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || txTabs.scrollWidth <= txTabs.clientWidth + 8) return;
        peek.disconnect();
        setTimeout(function () {
          txTabs.scrollTo({ left: 72, behavior: 'smooth' });
          setTimeout(function () { txTabs.scrollTo({ left: 0, behavior: 'smooth' }); }, 700);
        }, 400);
      }, { threshold: 1 });
      peek.observe(txTabs);
    }
    $$('.tx__tab', txTabs).forEach(function (t) {
      t.addEventListener('click', function () { t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
    });
  }

  /* Футер (мобайл): «Послуги», «Галузі», «Компанія» — дропдауни */
  var ftCols = $$('.fl6 > div:nth-child(2) > div'), mobileFt = window.matchMedia('(max-width: 767px)');
  ftCols.forEach(function (col, i) {
    var h = $('.mono.lb', col), ul = $('ul', col); if (!h || !ul) return;
    ul.id = ul.id || 'ft-list-' + i;
    h.setAttribute('aria-controls', ul.id);
    h.insertAdjacentHTML('beforeend', '<svg class="lb-chev" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" fill="currentColor"/></svg>');
    var sync = function () {
      if (mobileFt.matches) { h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', col.classList.contains('open')); }
      else { h.removeAttribute('role'); h.removeAttribute('tabindex'); h.removeAttribute('aria-expanded'); }
    };
    var tog = function () { if (!mobileFt.matches) return; col.classList.toggle('open'); sync(); };
    h.addEventListener('click', tog);
    h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    if (mobileFt.addEventListener) mobileFt.addEventListener('change', sync);
    sync();
  });

  /* Кнопка «вгору» */
  var up = $('.ft-up');
  if (up) up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* Дропдаун «Як з вами зв'язатися?» у фірмовому стилі (нативний select лишається для форми) */
  $$('select#f-contact').forEach(function (sel) {
    var wrap = document.createElement('div'); wrap.className = 'dd';
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    var lbl = sel.id && $('label[for="' + sel.id + '"]'); if (lbl) { lbl.id = lbl.id || sel.id + '-l'; btn.setAttribute('aria-labelledby', lbl.id + ' ' + sel.id + '-v'); }
    var val = document.createElement('span'); val.id = sel.id + '-v'; btn.appendChild(val);
    btn.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" fill="currentColor"/></svg>');
    var list = document.createElement('ul'); list.className = 'dd-list'; list.setAttribute('role', 'listbox'); list.tabIndex = -1;
    var opts = Array.prototype.map.call(sel.options, function (o, i) {
      var li = document.createElement('li'); li.className = 'dd-opt'; li.setAttribute('role', 'option');
      li.textContent = o.textContent; li.addEventListener('click', function () { pick(i); close(); btn.focus(); });
      li.addEventListener('mousemove', function () { hl(i); });
      list.appendChild(li); return li;
    });
    wrap.appendChild(btn); wrap.appendChild(list); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    var cur = sel.selectedIndex;
    function pick(i) { sel.selectedIndex = i; val.textContent = sel.options[i].textContent; opts.forEach(function (o, j) { o.setAttribute('aria-selected', j === i); }); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    function hl(i) { cur = i; opts.forEach(function (o, j) { o.classList.toggle('hl', j === i); }); }
    function openL() { wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); hl(sel.selectedIndex); }
    function close() { wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    pick(sel.selectedIndex);
    btn.addEventListener('click', function () { wrap.classList.contains('open') ? close() : openL(); });
    btn.addEventListener('keydown', function (e) {
      var o = wrap.classList.contains('open');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!o) return openL(); hl((cur + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length); }
      else if ((e.key === 'Enter' || e.key === ' ') && o) { e.preventDefault(); pick(cur); close(); }
      else if (e.key === 'Escape') close();
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) close(); });
  });
})();


/* Футер «Запитати AI»: лише фронтенд. Claude, ChatGPT і Perplexity приймають запит у URL;
   Gemini такого параметра не має — копіюємо запит у буфер і показуємо підказку. */
(function () {
  var box = document.querySelector('.ai-ex');
  if (!box) return;
  var prompt = box.getAttribute('data-prompt') || '';
  var q = encodeURIComponent(prompt);
  var urls = {
    claude: 'https://claude.ai/new?q=' + q,
    chatgpt: 'https://chatgpt.com/?q=' + q,
    perplexity: 'https://www.perplexity.ai/search?q=' + q,
    gemini: 'https://gemini.google.com/app'
  };
  var toast = document.querySelector('.ai-toast'), tId;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(tId); tId = setTimeout(function () { toast.classList.remove('on'); }, 3200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
      document.body.removeChild(t);
    });
  }
  Array.prototype.forEach.call(box.querySelectorAll('.ai-ex-btn'), function (a) {
    var id = a.getAttribute('data-ai');
    if (urls[id]) a.href = urls[id];
    if (id !== 'gemini') return;
    a.addEventListener('click', function () {
      copy(prompt).then(function () { say('Запит скопійовано — вставте його в Gemini (Ctrl/⌘ + V)'); },
        function () { say('Відкриваємо Gemini — запитайте про Molfar'); });
    });
  });
})();
