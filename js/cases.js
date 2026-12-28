/* Портфоліо (головна, галузі, послуги й підпослуги): курсор «[ Переглянути ]» над рядком кейсу (лише миша), як у картках послуг.
   Стилі — css/cases.css. Рядок — це посилання, тож клік веде на кейс без додаткового коду. */
(function () {
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  Array.prototype.slice.call(document.querySelectorAll('#v2-cases .pf-row')).forEach(function (row) {
    var cur = document.createElement('span');
    cur.className = 'pf-cur'; cur.setAttribute('aria-hidden', 'true'); cur.textContent = 'Переглянути';
    row.appendChild(cur);
    row.addEventListener('pointermove', function (e) {
      var r = row.getBoundingClientRect(), z = row.offsetWidth ? r.width / row.offsetWidth : 1;
      row.style.setProperty('--cx', ((e.clientX - r.left) / z).toFixed(1) + 'px');
      row.style.setProperty('--cy', ((e.clientY - r.top) / z).toFixed(1) + 'px');
      row.classList.toggle('on-img', !!e.target.closest('.pf-imgs'));
      row.classList.add('is-cur');
    });
    row.addEventListener('pointerleave', function () { row.classList.remove('is-cur', 'on-img'); });
  });
})();
