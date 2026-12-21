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

  /* мобайл: перші 6 карток, решта — за кнопкою (css/blog.css, .is-short) */
  var grid = document.querySelector('.bp-grid[data-more]');
  if (grid) {
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'bp-more'; btn.textContent = 'Показати ще';
    grid.classList.add('is-short'); grid.insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', function () {
      grid.classList.remove('is-short'); btn.remove();
      window.dispatchEvent(new Event('scroll'));
      var a = grid.children[6].querySelector('a'); if (a) a.focus({ preventScroll: true });
    });
  }
})();
