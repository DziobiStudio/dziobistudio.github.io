/* Karta do wypróbowania na /de/: przycisk (albo dotknięcie karty) odwraca ją na polski, a potem daje następne słowo. */
(function () {
  var d = document.querySelector('[data-karty]');
  if (!d) return;
  var k = JSON.parse(d.getAttribute('data-karty')), karta = d.querySelector('button.kf'), napis = d.querySelector('.pod-karta span'), przycisk = d.querySelector('.pod-karta .btn'), nr = 0, polski = false, start = false;
  function el(t, klasa, tekst) { var e = document.createElement(t); if (klasa) e.className = klasa; if (tekst) e.textContent = tekst; return e; }
  function rysuj() {
    var x = k[nr], b = el('b');
    if (polski) b.textContent = x[3];
    else { if (x[0]) { b.append(el('i', x[0], x[0]), ' '); } b.append(x[1]); }
    karta.replaceChildren(el('s', x[0] || 'inne'), b);
    karta.append(el('small', '', polski ? (x[0] + ' ' + x[1]).trim() : '[' + x[2] + ']'));
    karta.setAttribute('aria-label', polski ? 'Po polsku: ' + x[3] : 'Po niemiecku: ' + (x[0] + ' ' + x[1]).trim() + '. Dotknij, żeby odwrócić.');
    przycisk.textContent = polski ? 'Następne słowo' : 'Odwróć na polski';
    napis.textContent = (nr + 1) + ' z ' + k.length;
  }
  function obroc(co) {
    if (!start) { start = true; var g = window.goatcounter; if (g && g.count) g.count({ path: 'fiszka-proba', title: document.title, event: true }); }
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { co(); return rysuj(); }
    karta.classList.add('bokiem');
    setTimeout(function () { co(); rysuj(); karta.classList.remove('bokiem'); }, 170);
  }
  /* karta odwraca się tam i z powrotem; przycisk prowadzi po kolei: niemiecki, polski, następne słowo */
  karta.addEventListener('click', function () { obroc(function () { polski = !polski; }); });
  przycisk.addEventListener('click', function () {
    obroc(function () { if (polski) nr = (nr + 1) % k.length; polski = !polski; });
  });
  przycisk.hidden = false;
  rysuj();
})();
