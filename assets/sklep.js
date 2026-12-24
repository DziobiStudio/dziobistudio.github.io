/* Sklep z kraju czytelnika jako pierwszy: w Polsce Amazon.pl, gdzie indziej Amazon.de. Bez skryptu pierwszy jest Amazon.de. */
(function () {
  var wPolsce = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Warsaw';
  document.querySelectorAll('a[href*="//www.amazon.pl/dp/"]').forEach(function (pl) {
    var de = pl.parentNode.querySelector('a[href*="//www.amazon.de/dp/"]');
    if (!de) return;
    if (wPolsce) de.before(pl); else pl.before(de);
  });
})();
