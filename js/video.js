/* Molfar — відео під заголовком (.vid): звук і пауза. Коли в .vid__m стоятиме <video>, кнопки керуватимуть ним */
(function () {
  var vid = document.getElementById('vid');
  if (!vid) return;
  var film = vid.querySelector('video');
  document.getElementById('vid-snd').addEventListener('click', function () {
    var on = this.classList.toggle('is-alt');
    this.setAttribute('aria-label', on ? 'Вимкнути звук' : 'Увімкнути звук');
    if (film) film.muted = !on;
  });
  document.getElementById('vid-stop').addEventListener('click', function () {
    var off = this.classList.toggle('is-alt');
    this.setAttribute('aria-label', off ? 'Увімкнути відео' : 'Зупинити відео');
    vid.classList.toggle('is-off', off);
    if (film) film[off ? 'pause' : 'play']();
  });
})();
