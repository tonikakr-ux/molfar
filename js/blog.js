/* Molfar — блог. Без JS сторінка працює повністю: усі статті видно, фільтр і сторінки — звичайні посилання. */
(function () {
  /* плейсхолдери (статті й посилання без адреси) не прокручують сторінку вгору */
  document.addEventListener('click', function (e) {
    if (e.target.closest('a[data-placeholder]')) e.preventDefault();
  });

  /* мобайл: активна категорія в стрічці одразу в кадрі */
  var list = document.querySelector('.bp-filter ul'), cur = list && list.querySelector('[aria-current]');
  if (cur && list.scrollWidth > list.clientWidth) {
    list.scrollLeft += cur.getBoundingClientRect().left - list.getBoundingClientRect().left;
  }

  /* поле AI-агента: довша підказка там, де вона вміщується */
  var ask = document.querySelector('[data-placeholder-wide]');
  if (ask) {
    var short = ask.placeholder, wide = window.matchMedia('(min-width:768px)');
    var set = function () { ask.placeholder = wide.matches ? ask.dataset.placeholderWide : short; };
    set(); wide.addEventListener('change', set);
  }

  /* «Показати ще» замість номерів сторінок: на десктопі спершу 9 статей (сторінка 1), на мобайлі 6.
     Клік відкриває приховані картки й довантажує наступну сторінку списку (/blog/page/2/) на цю саму.
     Номери сторінок лишаються в коді для пошуковиків, для роботи без JS і на випадок, якщо сторінка не завантажилась. */
  var grid = document.querySelector('.bp-grid[data-total]');
  if (grid) {
    var box = grid.parentNode, total = +grid.dataset.total;
    var next = box.querySelector('.bp-pager [rel=next]'), url = next && next.href;
    var mobile = window.matchMedia('(max-width:767px)');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'more-btn more-btn--light bp-more';
    btn.innerHTML = '<span class="more-btn__l">Показати ще</span><sup class="more-btn__n"></sup>';
    var visible = function () { return mobile.matches && grid.classList.contains('is-short') ? Math.min(6, grid.children.length) : grid.children.length; };
    var draw = function () {
      var left = total - visible();
      btn.hidden = left <= 0; btn.lastChild.textContent = left;
    };
    grid.classList.add('is-short'); box.classList.add('is-more'); grid.insertAdjacentElement('afterend', btn);
    draw(); mobile.addEventListener('change', draw);
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-busy') === 'true') return;
      var from = visible();
      var done = function () {
        grid.classList.remove('is-short'); draw();
        window.dispatchEvent(new Event('scroll'));
        var a = grid.children[from] && grid.children[from].querySelector('a'); if (a) a.focus({ preventScroll: true });
      };
      if (!url) return done();
      btn.setAttribute('aria-busy', 'true');
      fetch(url).then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html'), more = doc.querySelector('.bp-pager [rel=next]');
        [].forEach.call(doc.querySelectorAll('.bp-grid > *'), function (card) {
          /* адреси на сторінці 2 відносні до неї */
          card.querySelectorAll('a[href],img[src]').forEach(function (n) {
            var k = n.localName === 'a' ? 'href' : 'src'; n.setAttribute(k, new URL(n.getAttribute(k), url).href);
          });
          card.removeAttribute('data-mo'); card.querySelectorAll('[data-mo]').forEach(function (n) { n.removeAttribute('data-mo'); });
          grid.appendChild(document.adoptNode(card));
        });
        url = more ? new URL(more.getAttribute('href'), url).href : null;
        btn.removeAttribute('aria-busy'); done();
      }).catch(function () { location.href = url; });
    });
  }
})();
