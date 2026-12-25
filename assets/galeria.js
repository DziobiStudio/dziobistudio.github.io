/* „Zajrzyj do środka”: strony przesuwa się w bok, a po powiększeniu przechodzi do następnych bez wychodzenia (palec, strzałki, klawiatura).
   Bez skryptu zostają zwykłe łącza do obrazów. */
(function () {
  var tasma = document.querySelector('.tasma');
  if (!tasma) return;
  var ul = tasma.querySelector('ul'), lacza = [].slice.call(ul.querySelectorAll('a')), okno, tor, napis, powieksz, poprz, nast, nr = 0, wpis = false;
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var T = en
    ? { label: 'Sample interior pages', zin: 'Zoom in', zout: 'Zoom out', close: 'Close', prev: 'Previous page', next: 'Next page', of: ' of ' }
    : { label: 'Strony ze środka zeszytu', zin: 'Powiększ', zout: 'Zmniejsz', close: 'Zamknij', prev: 'Poprzednia strona', next: 'Następna strona', of: ' z ' };
  var plynnie = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';

  /* taśma ze stronami */
  var l = tasma.querySelector('.lewo'), p = tasma.querySelector('.prawo');
  function strzalki() { l.hidden = ul.scrollLeft < 8; p.hidden = ul.scrollLeft > ul.scrollWidth - ul.clientWidth - 8; }
  function przesun(o) { ul.scrollBy({ left: o * ul.clientWidth * 0.8, behavior: plynnie }); }
  l.addEventListener('click', function () { przesun(-1); });
  p.addEventListener('click', function () { przesun(1); });
  ul.addEventListener('scroll', strzalki, { passive: true });
  addEventListener('resize', strzalki);
  strzalki();
  if (!window.HTMLDialogElement) return;

  /* powiększenie na cały ekran */
  function guzik(klasa, tekst, opis, co) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = klasa;
    b.textContent = tekst;
    if (opis) b.setAttribute('aria-label', opis);
    b.addEventListener('click', co);
    return b;
  }
  function zbuduj() {
    okno = document.createElement('dialog');
    okno.className = 'podglad';
    okno.setAttribute('aria-label', T.label);
    var belka = document.createElement('div');
    belka.className = 'belka';
    napis = document.createElement('span');
    napis.setAttribute('role', 'status');
    powieksz = guzik('', T.zin, '', function () { duze(!okno.classList.contains('duze')); });
    belka.append(napis, powieksz, guzik('', T.close, '', function () { okno.close(); }));
    tor = document.createElement('div');
    tor.className = 'tor';
    lacza.forEach(function (a) {
      var d = document.createElement('div'), i = new Image();
      d.className = 'plansza';
      i.alt = a.querySelector('img').alt;
      i.setAttribute('data-src', a.href);
      i.addEventListener('click', function () { duze(!okno.classList.contains('duze')); });
      d.appendChild(i);
      tor.appendChild(d);
    });
    poprz = guzik('strz lewo', '', T.prev, function () { idz(nr - 1); });
    nast = guzik('strz prawo', '', T.next, function () { idz(nr + 1); });
    okno.append(belka, tor, poprz, nast);
    document.body.appendChild(okno);
    tor.addEventListener('scroll', function () { ustaw(Math.round(tor.scrollLeft / tor.clientWidth)); }, { passive: true });
    okno.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); idz(nr + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); idz(nr - 1); }
    });
    okno.addEventListener('close', function () {
      document.documentElement.style.overflow = '';
      if (wpis) { wpis = false; history.back(); }
      lacza[nr].closest('li').scrollIntoView({ block: 'nearest', inline: 'center' });
      lacza[nr].focus({ preventScroll: true });
    });
    /* przycisk „wstecz” w telefonie zamyka powiększenie zamiast wychodzić ze strony */
    addEventListener('popstate', function () { if (okno.open) { wpis = false; okno.close(); } });
  }
  function duze(tak) {
    okno.classList.toggle('duze', tak);
    powieksz.textContent = tak ? T.zout : T.zin;
    tor.scrollLeft = nr * tor.clientWidth;
  }
  function ustaw(n) {
    nr = Math.max(0, Math.min(lacza.length - 1, n));
    napis.textContent = (nr + 1) + T.of + lacza.length + ' · ' + lacza[nr].closest('li').querySelector('span').textContent;
    /* bieżąca strona i sąsiednie, reszta dopiero gdy będzie potrzebna */
    [].slice.call(tor.querySelectorAll('img'), Math.max(0, nr - 1), nr + 3).forEach(function (i) { if (!i.getAttribute('src')) i.src = i.getAttribute('data-src'); });
    poprz.hidden = nr === 0;
    nast.hidden = nr === lacza.length - 1;
  }
  function idz(n) {
    if (n < 0 || n >= lacza.length) return;
    tor.scrollTo({ left: n * tor.clientWidth, behavior: plynnie });
  }
  lacza.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!okno) zbuduj();
      okno.showModal();
      document.documentElement.style.overflow = 'hidden';
      try { history.pushState({ podglad: 1 }, ''); wpis = true; } catch (x) { wpis = false; }
      duze(false);
      tor.scrollLeft = i * tor.clientWidth;
      ustaw(i);
    });
  });
})();
