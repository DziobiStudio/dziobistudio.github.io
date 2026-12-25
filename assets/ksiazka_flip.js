/* Interaktywny podgląd "Look inside" w formie otwartej książki z przewracaniem kartek ([05.34], 2026-12-25).
   Desktop (>640px): otwarta rozkładówka (lewa + prawa strona), cień grzbietu i 3D przewracanie kartki po kliknięciu.
   Telefon (<=640px): pojedyncza czytelna strona z gestem przesunięcia palcem i przyciskami Poprzednia/Następna.
   Zero bibliotek zewnętrznych, pełne wsparcie klawiatury i powiększenia na pełny ekran. */
(function () {
  var books = [].slice.call(document.querySelectorAll('[data-flipbook]'));
  if (!books.length) return;

  var pl = (document.documentElement.lang || '').toLowerCase().indexOf('pl') === 0;
  var T = pl
    ? { prev: 'Poprzednia', next: 'Następna', spread: 'Rozkładówka', page: 'Strona', of: 'z', zoom: 'Powiększ', close: 'Zamknij', hint: 'Kliknij stronę lub użyj przycisków, aby przewrócić kartkę.' }
    : { prev: 'Previous', next: 'Next', spread: 'Spread', page: 'Page', of: 'of', zoom: 'Zoom in', close: 'Close', hint: 'Click a page or use the arrows to flip through.' };

  function licz(ev) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: ev, title: document.title, event: true });
  }

  /* Wspólny lekki dialog powiększenia na pełny ekran */
  var dlg = null, dlgImg = null, dlgCap = null, dlgPrev = null, dlgNext = null, dlgState = null;
  function ensureDlg() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'flip-dlg';
    dlg.innerHTML =
      '<div class="flip-dlg-bar"><span class="flip-dlg-cap"></span>' +
      '<button type="button" class="flip-dlg-prev" aria-label="' + T.prev + '">&#8592;</button>' +
      '<button type="button" class="flip-dlg-next" aria-label="' + T.next + '">&#8594;</button>' +
      '<button type="button" class="flip-dlg-close">' + T.close + '</button></div>' +
      '<div class="flip-dlg-stage"><img alt=""></div>';
    document.body.appendChild(dlg);
    dlgImg = dlg.querySelector('img');
    dlgCap = dlg.querySelector('.flip-dlg-cap');
    dlgPrev = dlg.querySelector('.flip-dlg-prev');
    dlgNext = dlg.querySelector('.flip-dlg-next');
    dlg.querySelector('.flip-dlg-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('flip-dlg-stage')) dlg.close(); });
    dlgPrev.addEventListener('click', function () { moveDlg(-1); });
    dlgNext.addEventListener('click', function () { moveDlg(1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveDlg(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveDlg(1); }
    });
  }
  function showDlg(pages, idx) {
    ensureDlg();
    dlgState = { pages: pages, idx: idx };
    renderDlg();
    if (!dlg.open) dlg.showModal();
  }
  function moveDlg(delta) {
    if (!dlgState) return;
    var n = dlgState.idx + delta;
    if (n < 0 || n >= dlgState.pages.length) return;
    dlgState.idx = n;
    renderDlg();
  }
  function renderDlg() {
    var p = dlgState.pages[dlgState.idx];
    dlgImg.src = p.hi || p.src;
    dlgImg.alt = p.alt || '';
    dlgCap.textContent = (p.label ? p.label + ' — ' : '') + (dlgState.idx + 1) + ' ' + T.of + ' ' + dlgState.pages.length;
    dlgPrev.disabled = dlgState.idx <= 0;
    dlgNext.disabled = dlgState.idx >= dlgState.pages.length - 1;
  }

  books.forEach(function (root) {
    var data;
    try { data = JSON.parse(root.getAttribute('data-flipbook')); } catch (_) { return; }
    var pages = data.pages || [];
    if (pages.length < 2) return;
    var slug = data.slug || 'book';
    var mq = window.matchMedia('(max-width: 640px)');
    var idx = 0;
    var busy = false;
    var counted = false;

    var stage = root.querySelector('.flip-book');
    var leftBtn = root.querySelector('.flip-side-l');
    var rightBtn = root.querySelector('.flip-side-r');
    var imgL = leftBtn.querySelector('img');
    var imgR = rightBtn.querySelector('img');
    var tagL = leftBtn.querySelector('.flip-tag');
    var tagR = rightBtn.querySelector('.flip-tag');
    var prevBtn = root.querySelector('.flip-prev');
    var nextBtn = root.querySelector('.flip-next');
    var zoomBtn = root.querySelector('.flip-zoom-btn');
    var counter = root.querySelector('.flip-count');
    var caption = root.querySelector('.flip-cap');
    var dotsWrap = root.querySelector('.flip-dots');

    function isMobile() { return mq.matches; }
    function stepSize() { return isMobile() ? 1 : 2; }
    function maxStart() { return isMobile() ? pages.length - 1 : Math.max(0, pages.length - 2); }
    function clampIndex(n) {
      if (!isMobile()) n = n - (n % 2);
      return Math.max(0, Math.min(maxStart(), n));
    }

    function preload(i) {
      [i, i + 1, i + 2, i + 3].forEach(function (k) {
        if (pages[k]) { var im = new Image(); im.src = pages[k].src; }
      });
    }

    function buildDots() {
      var total = isMobile() ? pages.length : Math.ceil(pages.length / 2);
      var active = isMobile() ? idx : Math.floor(idx / 2);
      dotsWrap.innerHTML = '';
      for (var i = 0; i < total; i++) {
        (function (pos) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'flip-dot' + (pos === active ? ' active' : '');
          b.setAttribute('aria-label', (isMobile() ? T.page : T.spread) + ' ' + (pos + 1));
          b.addEventListener('click', function () {
            var target = isMobile() ? pos : pos * 2;
            if (target !== idx) flipTo(target);
          });
          dotsWrap.appendChild(b);
        })(i);
      }
    }

    function paint() {
      idx = clampIndex(idx);
      var pL = pages[idx];
      var pR = pages[idx + 1] || pL;
      imgL.src = pL.src;
      imgL.alt = pL.alt || '';
      tagL.textContent = pL.label || '';
      tagL.hidden = !pL.label;

      if (!isMobile()) {
        imgR.src = pR.src;
        imgR.alt = pR.alt || '';
        tagR.textContent = pR.label || '';
        tagR.hidden = !pR.label;
      }

      var atStart = idx <= 0;
      var atEnd = idx >= maxStart();
      prevBtn.disabled = atStart;
      nextBtn.disabled = atEnd;
      leftBtn.classList.toggle('can-turn', !atStart);
      rightBtn.classList.toggle('can-turn', !atEnd);

      if (isMobile()) {
        counter.textContent = T.page + ' ' + (idx + 1) + ' ' + T.of + ' ' + pages.length;
        caption.textContent = pL.cap || '';
      } else {
        var sp = Math.floor(idx / 2) + 1;
        var spTot = Math.ceil(pages.length / 2);
        counter.textContent = T.spread + ' ' + sp + ' ' + T.of + ' ' + spTot;
        caption.textContent = pL.cap || pR.cap || '';
      }
      buildDots();
      preload(idx);
    }

    function flipTo(target) {
      if (busy) return;
      target = clampIndex(target);
      if (target === idx) return;
      if (!counted) { counted = true; licz('look-inside-flip-' + slug); }

      var forward = target > idx;
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (isMobile() || reduce) {
        idx = target;
        paint();
        return;
      }

      /* 3D przewracanie kartki po grzbiecie na desktopie */
      busy = true;
      var oldL = pages[idx], oldR = pages[idx + 1];
      var newL = pages[target], newR = pages[target + 1];

      var leaf = document.createElement('div');
      leaf.className = 'flip-leaf ' + (forward ? 'fwd' : 'bwd');
      leaf.setAttribute('aria-hidden', 'true');
      var frontSrc = forward ? oldR.src : oldL.src;
      var backSrc = forward ? newL.src : newR.src;
      leaf.innerHTML =
        '<div class="flip-face flip-front"><img src="' + frontSrc + '" alt=""></div>' +
        '<div class="flip-face flip-back"><img src="' + backSrc + '" alt=""></div>';

      /* Pod spodem od razu odsłaniamy stronę docelową po stronie, z której rusza kartka */
      if (forward) {
        imgR.src = newR.src;
        imgR.alt = newR.alt || '';
        tagR.textContent = newR.label || '';
        tagR.hidden = !newR.label;
      } else {
        imgL.src = newL.src;
        imgL.alt = newL.alt || '';
        tagL.textContent = newL.label || '';
        tagL.hidden = !newL.label;
      }

      stage.classList.add('flipping');
      stage.appendChild(leaf);

      function finish() {
        if (!leaf.parentNode) return;
        leaf.remove();
        stage.classList.remove('flipping');
        idx = target;
        busy = false;
        paint();
      }
      leaf.addEventListener('animationend', finish, { once: true });
      setTimeout(finish, 750);
    }

    prevBtn.addEventListener('click', function () { flipTo(idx - stepSize()); });
    nextBtn.addEventListener('click', function () { flipTo(idx + stepSize()); });
    leftBtn.addEventListener('click', function () {
      if (isMobile()) { showDlg(pages, idx); }
      else if (idx > 0) { flipTo(idx - 2); }
      else { showDlg(pages, idx); }
    });
    rightBtn.addEventListener('click', function () {
      if (idx < maxStart()) { flipTo(idx + 2); }
      else { showDlg(pages, idx + 1); }
    });
    if (zoomBtn) {
      zoomBtn.addEventListener('click', function () {
        licz('look-inside-zoom-' + slug);
        showDlg(pages, idx);
      });
    }

    /* Klawiatura na kontenerze */
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); flipTo(idx + stepSize()); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); flipTo(idx - stepSize()); }
    });

    /* Przesuwanie palcem na telefonie */
    var touchX = 0;
    stage.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 42) {
        if (dx < 0) flipTo(idx + stepSize());
        else flipTo(idx - stepSize());
      }
    }, { passive: true });

    if (mq.addEventListener) mq.addEventListener('change', paint);
    paint();
  });
})();
