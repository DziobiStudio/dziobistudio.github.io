/* Zabawa na otwartej książce („Klify z jaskinią”) i przewracana kartka: po znalezieniu wszystkiego i 3 sekundach widać stronę z lupą.
   Bez bibliotek i bez zapisywania czegokolwiek. */
(function () {
  var d = document.querySelector('[data-szukaj]');
  if (!d) return;
  function q(s) { return d.querySelector(s); }
  var ks = q('.ks'), r1 = q('.r1'), r2 = q('.r2'), lupa = q('.cala'), scena = q('.scena'), obraz = q('.obraz'), wynik = q('.wynik'),
      cele = [].slice.call(d.querySelectorAll('.cel')), t = JSON.parse(d.getAttribute('data-szukaj')), zaczeta = false, trwa = false, zegar = 0;
  var KOLKO = 'M58 5C30 0 5 17 4 48c-1 31 20 48 47 48 29 0 46-19 45-48C95 18 71 1 41 9', PTASZEK = 'M8 56C20 64 28 76 36 92 48 58 66 30 94 8';
  /* co widać nad i pod książką na każdym etapie */
  var ETAPY = { gra: ['.przed', '.pokaz'], koniec: ['.koniec'], pokazane: ['.zaznaczone', '.przewroc'], lupa: ['.po', '.zobacz', '.jeszcze'] };

  function licz(nazwa) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: nazwa, title: document.title, event: true });
  }
  function etap(n) {
    ['.przed', '.pokaz', '.koniec', '.zaznaczone', '.przewroc', '.po', '.zobacz', '.jeszcze'].forEach(function (s) { q(s).hidden = ETAPY[n].indexOf(s) < 0; });
  }
  function rysuj(gdzie, wzor, klasa, styl) {
    gdzie.insertAdjacentHTML('beforeend', '<svg class="' + klasa + '" style="' + (styl || '') + '" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="bialy" pathLength="1" d="' + wzor + '"/><path class="kredka" pathLength="1" d="' + wzor + '"/></svg>');
  }
  function odhacz(c) {
    /* ptaszek kredką na pasku: przy muszelkach po jednym na każdą */
    var g = c.getAttribute('data-grupa'), li = q('.pasek li[data-grupa="' + g + '"]'), w = cele.filter(function (x) { return x.getAttribute('data-grupa') === g; }),
        ile = w.filter(function (x) { return x.classList.contains('jest'); }).length;
    rysuj(li.querySelector('.rys'), PTASZEK, 'ptaszek' + (c.classList.contains('pokazane') ? ' pokazane' : ''),
      w.length > 1 ? 'width:36%;height:56%;top:34%;left:' + (ile - 1) * 32 + '%' : 'width:54%;height:66%;top:34%;left:48%');
    li.querySelector('small').textContent = w.length > 1 ? ile + '/' + w.length : t.jest;
  }
  function zaladujLupe() { if (!lupa.getAttribute('src')) lupa.src = lupa.getAttribute('data-src'); }

  function znaleziony(c, sam) {
    if (c.classList.contains('jest')) return;
    c.classList.add('jest');
    if (!sam) c.classList.add('pokazane');
    rysuj(c, KOLKO, '');
    odhacz(c);
    if (sam) wynik.textContent = c.getAttribute('aria-label') + ': ' + t.jest;
    if (cele.some(function (x) { return !x.classList.contains('jest'); })) return;
    if (!sam) return etap('pokazane');
    etap('koniec');
    wynik.textContent = q('.koniec').textContent;
    licz('gra-komplet');
    zegar = setTimeout(function () { gdyWidac(function () { przewroc(true); }); }, 3000);
  }
  function gdyWidac(fn) {
    var r = ks.getBoundingClientRect(), widac = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (widac > Math.min(r.height, innerHeight) * 0.45) return fn();
    addEventListener('scroll', function () { gdyWidac(fn); }, { once: true, passive: true });
  }

  function poKartce(naprzod) {
    r1.hidden = naprzod;
    r2.hidden = !naprzod;
    ks.classList.toggle('lupa', naprzod);
    ks.classList.remove('obraca');
    trwa = false;
    ks.style.minHeight = '';
    if (naprzod) {
      etap('lupa');
      wynik.textContent = t.lupa;
      r2.scrollLeft = 0;
      r2.focus({ preventScroll: true });
      licz('gra-kartka');
    } else {
      etap('gra');
      naSrodek();
    }
  }
  function strona(zrodlo, klasa, pusta) {
    var f = document.createElement('div');
    f.className = klasa;
    if (!pusta) f.appendChild(zrodlo.cloneNode(true));
    return f;
  }
  function przewroc(naprzod) {
    if (trwa) return;
    trwa = true;
    clearTimeout(zegar);
    zaladujLupe();
    (lupa.decode ? lupa.decode().catch(function () {}) : Promise.resolve()).then(function () {
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) return poKartce(naprzod);
      var tel = matchMedia('(max-width:760px)').matches, k = document.createElement('div'), cien = document.createElement('i'), przesun;
      if (tel) ks.style.minHeight = ks.offsetHeight + 'px';
      r1.hidden = r2.hidden = false;
      if (!naprzod) naSrodek();
      przesun = scena.scrollLeft;
      k.className = 'kartka' + (naprzod ? '' : ' wraca');
      k.setAttribute('aria-hidden', 'true');
      k.inert = true;
      k.appendChild(strona(r1, 'przod'));
      k.appendChild(strona(r2, 'tyl', tel));
      cien.className = 'cien';
      ks.classList.add('obraca');
      ks.appendChild(k);
      ks.appendChild(cien);
      if (tel) k.querySelector('.scena').scrollLeft = przesun;
      function gotowe() {
        if (!k.parentNode) return;
        k.remove();
        cien.remove();
        poKartce(naprzod);
      }
      k.addEventListener('animationend', function (e) { if (e.target === k && e.animationName === 'obrot') gotowe(); });
      setTimeout(gotowe, 2600);
    });
  }
  function odNowa() {
    cele.forEach(function (c) { c.classList.remove('jest', 'pokazane'); c.innerHTML = ''; });
    d.querySelectorAll('.r1 .ptaszek').forEach(function (p) { p.remove(); });
    d.querySelectorAll('.r1 .pasek small').forEach(function (m) { m.textContent = ''; });
    zaczeta = false;
    przewroc(false);
  }
  /* telefon: zacznij od środka sceny, żeby trzeba było się rozejrzeć */
  function naSrodek() { scena.scrollLeft = Math.max(0, (scena.scrollWidth - scena.clientWidth) * 0.52); }

  cele.forEach(function (c) {
    c.addEventListener('click', function () {
      if (!zaczeta) { zaczeta = true; licz('gra-start'); }
      zaladujLupe();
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
  q('.pokaz').addEventListener('click', function () { zaladujLupe(); cele.forEach(function (c) { znaleziony(c, false); }); licz('gra-pokaz'); });
  q('.przewroc').addEventListener('click', function () { przewroc(true); });
  q('.jeszcze').addEventListener('click', odNowa);
  etap('gra');
  naSrodek();
})();
