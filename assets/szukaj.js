/* „Znajdziesz Tosię?”: zabawa na scenie „Klify z jaskinią” z książki. Bez bibliotek i bez zapisywania czegokolwiek. */
(function () {
  var d = document.querySelector('[data-szukaj]');
  if (!d) return;
  var scena = d.querySelector('.scena'), obraz = d.querySelector('.obraz'), wynik = d.querySelector('.wynik'),
      pokaz = document.querySelector('.pokaz'), koniec = document.querySelector('.koniec'),
      cele = [].slice.call(d.querySelectorAll('.cel')), t = JSON.parse(d.getAttribute('data-szukaj')), zaczeta = false;
  var KREDKA = 'M58 5C30 0 5 17 4 48c-1 31 20 48 47 48 29 0 46-19 45-48C95 18 71 1 41 9';

  function licz(nazwa) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: nazwa, title: document.title, event: true });
  }
  function kolko(c) {
    c.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="bialy" pathLength="1" d="' + KREDKA + '"/><path class="kredka" pathLength="1" d="' + KREDKA + '"/></svg>');
  }
  function odswiez() {
    d.querySelectorAll('.pasek li').forEach(function (li) {
      var g = li.getAttribute('data-grupa'), w = cele.filter(function (c) { return c.getAttribute('data-grupa') === g; }),
          ile = w.filter(function (c) { return c.classList.contains('jest'); }).length;
      li.querySelector('small').textContent = w.length > 1 ? t.licznik.replace('{n}', ile).replace('{z}', w.length) : (ile ? t.jest : t.szukaj);
      li.classList.toggle('jest', ile === w.length);
    });
  }
  function znaleziony(c, sam) {
    if (c.classList.contains('jest')) return;
    c.classList.add('jest');
    if (!sam) c.classList.add('pokazane');
    kolko(c);
    odswiez();
    var zostalo = cele.filter(function (x) { return !x.classList.contains('jest'); }).length;
    if (sam) wynik.textContent = c.getAttribute('aria-label') + '. ' + t.jest;
    if (!zostalo) {
      pokaz.hidden = true;
      if (sam) { koniec.hidden = false; wynik.textContent = koniec.textContent; licz('gra-komplet'); }
    }
  }
  cele.forEach(function (c) {
    c.addEventListener('click', function () {
      if (!zaczeta) { zaczeta = true; licz('gra-start'); }
      znaleziony(c, true);
    });
  });
  obraz.addEventListener('click', function (e) {
    if (e.target.closest('.cel')) return;
    var r = obraz.getBoundingClientRect(), k = document.createElement('span');
    k.className = 'pudlo';
    k.style.left = (e.clientX - r.left) + 'px';
    k.style.top = (e.clientY - r.top) + 'px';
    obraz.appendChild(k);
    setTimeout(function () { k.remove(); }, 650);
  });
  pokaz.addEventListener('click', function () { cele.forEach(function (c) { znaleziony(c, false); }); licz('gra-pokaz'); });
  odswiez();
  pokaz.hidden = false;
  /* telefon: zacznij od środka sceny, żeby trzeba było się rozejrzeć */
  scena.scrollLeft = Math.max(0, (scena.scrollWidth - scena.clientWidth) * 0.52);
})();
