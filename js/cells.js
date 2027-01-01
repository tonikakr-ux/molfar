/* Molfar — плоска сітка комірок (.cg, css/cells.css): активна завжди одна — та, на яку навели, клікнули
   чи перейшли з клавіатури. Вужче 1024px усе видно одразу, перемикання немає. */
(function () {
  var wide = window.matchMedia('(min-width: 1024px)');
  [].slice.call(document.querySelectorAll('.cg')).forEach(function (g) {
    var list = [].slice.call(g.querySelectorAll('.cg__c:not(.cg__c--all)'));
    list.forEach(function (c) {
      var on = function () { if (wide.matches) list.forEach(function (x) { x.classList.toggle('is-on', x === c); }); };
      c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
      c.addEventListener('focusin', on); c.addEventListener('click', on);
    });
    /* комірки без посилання отримують фокус лише там, де опис сховано */
    var tab = function () { list.forEach(function (x) { if (x.tagName === 'A') return; if (wide.matches) x.tabIndex = 0; else x.removeAttribute('tabindex'); }); };
    wide.addEventListener('change', tab); tab();
  });
})();
