/* Interaktywny podgląd "Look inside" w formie otwartej książki z 3D przewracaniem kartek ([05.34]/[05.35]).
   Desktop (>640px): otwarta rozkładówka (lewa + prawa strona), cień grzbietu i 3D przewracanie po kliknięciu.
   Telefon (<=640px): pojedyncza czytelna strona z gestem przesunięcia palcem (sprawdzana oś X vs Y).
   Bezpieczny DOM (createElement, zero innerHTML na ścieżkach), pełna dostępność ARIA i zachowany fokus kropek. */
(function () {
  var books = [].slice.call(document.querySelectorAll('[data-flipbook]'));
  if (!books.length) return;

  var pl = (document.documentElement.lang || '').toLowerCase().indexOf('pl') === 0;
  var T = pl
    ? { prev: 'Poprzednia', next: 'Następna', spread: 'Rozkładówka', page: 'Strona', of: 'z', close: 'Zamknij', zoom: 'Powiększ na pełny ekran', dlg: 'Podgląd strony na pełnym ekranie' }
    : { prev: 'Previous', next: 'Next', spread: 'Spread', page: 'Page', of: 'of', close: 'Close', zoom: 'Open full screen', dlg: 'Full screen page preview' };

  function licz(ev) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: ev, title: document.title, event: true });
  }

  /* Wspólny lekki dialog powiększenia na pełny ekran (dostępny dla czytników ekranu) */
  var dlg = null, dlgImg = null, dlgCap = null, dlgPrev = null, dlgNext = null, dlgState = null;
  function ensureDlg() {
    if (dlg) return;
    dlg = document.createElement('dialog');
    dlg.className = 'flip-dlg';
    dlg.setAttribute('aria-label', T.dlg);
    dlg.setAttribute('aria-modal', 'true');
    var bar = document.createElement('div');
    bar.className = 'flip-dlg-bar';
    dlgCap = document.createElement('span');
    dlgCap.className = 'flip-dlg-cap';
    dlgPrev = document.createElement('button');
    dlgPrev.type = 'button';
    dlgPrev.className = 'flip-dlg-prev';
    dlgPrev.setAttribute('aria-label', T.prev);
    dlgPrev.textContent = '\u2190';
    dlgNext = document.createElement('button');
    dlgNext.type = 'button';
    dlgNext.className = 'flip-dlg-next';
    dlgNext.setAttribute('aria-label', T.next);
    dlgNext.textContent = '\u2192';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'flip-dlg-close';
    closeBtn.textContent = T.close;
    bar.append(dlgCap, dlgPrev, dlgNext, closeBtn);

    var stage = document.createElement('div');
    stage.className = 'flip-dlg-stage';
    dlgImg = document.createElement('img');
    dlgImg.alt = '';
    stage.appendChild(dlgImg);

    dlg.append(bar, stage);
    document.body.appendChild(dlg);

    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === stage) dlg.close(); });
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
    dlgCap.textContent = (p.label ? p.label + ' \u00b7 ' : '') + (dlgState.idx + 1) + ' ' + T.of + ' ' + dlgState.pages.length;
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
    var lastDotMode = null;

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

    function preloadAll() {
      pages.forEach(function (p) {
        if (p && p.src) { var im = new Image(); im.src = p.src; }
      });
    }

    function syncDots() {
      var mob = isMobile();
      var total = mob ? pages.length : Math.ceil(pages.length / 2);
      var active = mob ? idx : Math.floor(idx / 2);
      if (lastDotMode !== mob || dotsWrap.children.length !== total) {
        lastDotMode = mob;
        dotsWrap.textContent = '';
        for (var i = 0; i < total; i++) {
          (function (pos) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'flip-dot';
            b.setAttribute('aria-label', (mob ? T.page : T.spread) + ' ' + (pos + 1));
            b.addEventListener('click', function () {
              var target = isMobile() ? pos : pos * 2;
              if (target !== idx) flipTo(target);
            });
            dotsWrap.appendChild(b);
          })(i);
        }
      }
      for (var j = 0; j < dotsWrap.children.length; j++) {
        var btn = dotsWrap.children[j];
        var isAct = j === active;
        btn.classList.toggle('active', isAct);
        if (isAct) btn.setAttribute('aria-current', 'true');
        else btn.removeAttribute('aria-current');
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

      var atStart = idx <= 0;
      var atEnd = idx >= maxStart();
      prevBtn.disabled = atStart;
      nextBtn.disabled = atEnd;
      leftBtn.classList.toggle('can-turn', !isMobile() && !atStart);
      rightBtn.classList.toggle('can-turn', !atEnd);

      /* Dostępne etykiety łączą opis strony (alt) z realną akcją kliknięcia */
      var actL = isMobile() || atStart ? T.zoom : T.prev;
      leftBtn.setAttribute('aria-label', (pL.alt ? pL.alt + ' \u00b7 ' : '') + actL);

      if (!isMobile()) {
        imgR.src = pR.src;
        imgR.alt = pR.alt || '';
        tagR.textContent = pR.label || '';
        tagR.hidden = !pR.label;
        var actR = atEnd ? T.zoom : T.next;
        rightBtn.setAttribute('aria-label', (pR.alt ? pR.alt + ' \u00b7 ' : '') + actR);
      }

      if (isMobile()) {
        counter.textContent = T.page + ' ' + (idx + 1) + ' ' + T.of + ' ' + pages.length;
        caption.textContent = pL.cap || '';
      } else {
        var sp = Math.floor(idx / 2) + 1;
        var spTot = Math.ceil(pages.length / 2);
        counter.textContent = T.spread + ' ' + sp + ' ' + T.of + ' ' + spTot;
        caption.textContent = pL.cap || pR.cap || '';
      }
      syncDots();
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

      /* 3D przewracanie kartki po grzbiecie na desktopie (bezpieczne createElement) */
      busy = true;
      var oldL = pages[idx], oldR = pages[idx + 1];
      var newL = pages[target], newR = pages[target + 1];

      var leaf = document.createElement('div');
      leaf.className = 'flip-leaf ' + (forward ? 'fwd' : 'bwd');
      leaf.setAttribute('aria-hidden', 'true');

      var fFront = document.createElement('div');
      fFront.className = 'flip-face flip-front';
      var iFront = document.createElement('img');
      iFront.src = forward ? oldR.src : oldL.src;
      iFront.alt = '';
      fFront.appendChild(iFront);

      var fBack = document.createElement('div');
      fBack.className = 'flip-face flip-back';
      var iBack = document.createElement('img');
      iBack.src = forward ? newL.src : newR.src;
      iBack.alt = '';
      fBack.appendChild(iBack);

      leaf.append(fFront, fBack);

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
      leaf.addEventListener('animationend', function (e) { if (e.target === leaf) finish(); });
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

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); flipTo(idx + stepSize()); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); flipTo(idx - stepSize()); }
    });

    /* Przesuwanie palcem na telefonie z weryfikacją osi (pionowy scroll nie przewraca kartki) */
    var touchX = 0, touchY = 0;
    stage.addEventListener('touchstart', function (e) {
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) flipTo(idx + stepSize());
        else flipTo(idx - stepSize());
      }
    }, { passive: true });

    if (mq.addEventListener) mq.addEventListener('change', paint);
    preloadAll();
    paint();
  });
})();
