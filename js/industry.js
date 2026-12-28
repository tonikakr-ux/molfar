/* Molfar — сторінка галузі: вибір пакета вписується в поле задачі форми. */
(function () {
  var task = document.getElementById('f-task');
  if (!task) return;
  var base = task.value;
  Array.prototype.slice.call(document.querySelectorAll('[data-pack]')).forEach(function (a) {
    a.addEventListener('click', function () {
      if (task.value.indexOf(base) === 0) task.value = base + 'Пакет: «' + a.dataset.pack + '». ';
    });
  });
})();
