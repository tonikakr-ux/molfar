/* Molfar — сторінка «Про нас»: карта клієнтів. */
(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Географія: наведення, фокус або дотик на назві підсвічує територію на карті, і навпаки */
  var geo = document.querySelector('.ab-geo');
  if (geo) {
    var picked = null;
    var show = function (c) {
      $$('[data-c]', geo).forEach(function (el) { el.classList.toggle('is-on', !!c && el.getAttribute('data-c') === c); });
    };
    $$('[data-c]', geo).forEach(function (el) {
      var c = el.getAttribute('data-c');
      el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(c); });
      el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(picked); });
    });
    $$('.ab-geo__b', geo).forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-c'); picked = picked === c ? null : c;
        $$('.ab-geo__b', geo).forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-c') === picked)); });
        show(picked);
      });
    });
  }
})();
