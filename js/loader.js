/* Molfar — лоадер у першому екрані (L3). Відсоток реальний: шрифти + фото першого екрана,
   згладжений; мінімум ~1.6 с, максимум 3 с. Лише коли <html> має .ldr (ставить інлайн-скрипт). */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('ldr')) return;
  root.classList.add('ldr-ready');
  var st = document.querySelector('.st');
  var digits = Array.prototype.slice.call(document.querySelectorAll('.ldr-d'));
  var stage = document.querySelector('.ldr-stage');
  if (!st || digits.length !== 3) { root.classList.remove('ldr'); return; }

  var DUR = 1600, MAX = 3000;
  var fontsOk = false, imgOk = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fontsOk = true; }); else fontsOk = true;
  var pst = st.querySelector('.pst'), m = pst && getComputedStyle(pst).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
  if (m) {
    var img = new Image();
    img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(function () { imgOk = true; }, function () { imgOk = true; }); };
    img.onerror = function () { imgOk = true; };
    img.src = m[1];
  } else imgOk = true;

  /* та сама крива, що й у статистиці: швидкий старт, плавне доїжджання */
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var t0 = performance.now(), shown = 0, last = '';
  requestAnimationFrame(function () { root.classList.add('ldr-go'); });

  function frame(now) {
    var el = now - t0;
    var cap = el > MAX ? 1 : (!fontsOk ? 0.34 : (!imgOk ? 0.8 : 1));
    var target = Math.min(ease(Math.min(1, el / DUR)), cap);
    shown += (target - shown) * 0.2;
    if (target === 1 && 1 - shown < 0.004) shown = 1;
    st.style.setProperty('--p', shown.toFixed(4));
    var s = String(Math.round(shown * 100)); while (s.length < 3) s = '0' + s;
    if (s !== last) { for (var i = 0; i < 3; i++) digits[i].textContent = s[i]; last = s; }
    if (stage) stage.textContent = fontsOk && el > 300 ? '[ ФОТО ]' : '[ ШРИФТИ ]';
    if (shown < 1) { requestAnimationFrame(frame); return; }
    root.classList.add('ldr-out');
    try { sessionStorage.setItem('mf-ldr', '1'); } catch (e) {}
    setTimeout(function () {
      root.classList.remove('ldr', 'ldr-go', 'ldr-out', 'ldr-ready');
      st.style.removeProperty('--p');
    }, 2600);
  }
  requestAnimationFrame(frame);
})();
