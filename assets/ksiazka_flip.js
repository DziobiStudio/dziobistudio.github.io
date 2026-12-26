/* Interaktywny podgląd "Look inside" w formie otwartej książki z 3D przewracaniem kartek ([05.34]/[05.35]/[05.37]).
   Desktop (>640px): otwarta rozkładówka (lewa + prawa strona), cień grzbietu i 3D przewracanie w podglądzie ORAZ na pełnym ekranie (+ przełącznik 1:1).
   Telefon (<=640px): pojedyncza czytelna strona z gestem przesunięcia palcem (sprawdzana oś X vs Y).
   Bezpieczny DOM (createElement, zero innerHTML na ścieżkach), pełna dostępność ARIA i zachowany fokus kropek. */
(function () {
  var books = [].slice.call(document.querySelectorAll('[data-flipbook]'));
  if (!books.length) return;

  var mq = window.matchMedia('(max-width: 640px)');
  var pl = (document.documentElement.lang || '').toLowerCase().indexOf('pl') === 0;
  var T = pl
    ? {
        prev: 'Poprzednia',
        next: 'Następna',
        spread: 'Rozkładówka',
        page: 'Strona',
        of: 'z',
        close: 'Zamknij',
        zoom: 'Powiększ na pełny ekran',
        dlg: 'Podgląd książki na pełnym ekranie',
        single: '1:1',
        singleAria: 'Przełącz na widok pojedynczej strony 1:1',
        book3d: 'Książka 3D',
        book3dAria: 'Wróć do otwartej książki 3D'
      }
    : {
        prev: 'Previous',
        next: 'Next',
        spread: 'Spread',
        page: 'Page',
        of: 'of',
        close: 'Close',
        zoom: 'Open full screen',
        dlg: 'Full screen book preview',
        single: '1:1',
        singleAria: 'Switch to single page 1:1 view',
        book3d: '3D Book',
        book3dAria: 'Return to 3D open book view'
      };

  function licz(ev) {
    var g = window.goatcounter;
    if (g && g.count) g.count({ path: ev, title: document.title, event: true });
  }

  var hiReady = Object.create(null);
  function hiKey(slug, url) { return slug + '|' + url; }
  function bestSrc(p, slug) {
    if (!p) return '';
    return (p.hi && hiReady[hiKey(slug, p.hi)] === true) ? p.hi : (p.src || p.hi || '');
  }
  function warmHi(pages, slug, onReady) {
    pages.forEach(function (p) {
      if (!p || !p.hi || p.hi === p.src) return;
      var k = hiKey(slug, p.hi);
      if (hiReady[k] === true || hiReady[k] === 'loading') return;
      hiReady[k] = 'loading';
      var im = new Image();
      im.onload = function () {
        hiReady[k] = true;
        if (onReady) onReady();
      };
      im.onerror = function () { hiReady[k] = false; };
      im.src = p.hi;
    });
  }

  /* Wspólny dialog pełnoekranowy z realnym efektem 3D otwartej książki (desktop) + widokiem pojedynczej strony 1:1 */
  var dlg = null, dlgStage = null, dlgBook = null, dlgLeft = null, dlgRight = null;
  var dlgImgL = null, dlgImgR = null, dlgTagL = null, dlgTagR = null;
  var dlgSingleImg = null, dlgCap = null, dlgPrev = null, dlgNext = null, dlgModeBtn = null;
  var dlgState = null;

  function makeSide(cls) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'flip-side ' + cls;
    var im = document.createElement('img');
    im.alt = '';
    var tag = document.createElement('span');
    tag.className = 'flip-tag';
    btn.append(im, tag);
    return { btn: btn, img: im, tag: tag };
  }

  function dlgIsBook() {
    return !mq.matches && !(dlgState && dlgState.single);
  }
  function dlgStep() { return dlgIsBook() ? 2 : 1; }
  function dlgMaxStart() {
    if (!dlgState) return 0;
    var n = dlgState.pages.length;
    return dlgIsBook() ? Math.max(0, n - 2) : n - 1;
  }
  function dlgClamp(i) {
    if (dlgIsBook()) i = i - (i % 2);
    return Math.max(0, Math.min(dlgMaxStart(), i));
  }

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
    dlgModeBtn = document.createElement('button');
    dlgModeBtn.type = 'button';
    dlgModeBtn.className = 'flip-dlg-mode';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'flip-dlg-close';
    closeBtn.textContent = T.close;
    bar.append(dlgCap, dlgPrev, dlgNext, dlgModeBtn, closeBtn);

    dlgStage = document.createElement('div');
    dlgStage.className = 'flip-dlg-stage';

    dlgBook = document.createElement('div');
    dlgBook.className = 'flip-book flip-dlg-book';
    var sL = makeSide('flip-side-l');
    var sR = makeSide('flip-side-r');
    dlgLeft = sL.btn; dlgImgL = sL.img; dlgTagL = sL.tag;
    dlgRight = sR.btn; dlgImgR = sR.img; dlgTagR = sR.tag;
    var spine = document.createElement('div');
    spine.className = 'flip-spine';
    spine.setAttribute('aria-hidden', 'true');
    dlgBook.append(dlgLeft, dlgRight, spine);

    dlgSingleImg = document.createElement('img');
    dlgSingleImg.className = 'flip-dlg-single';
    dlgSingleImg.alt = '';

    dlgStage.append(dlgBook, dlgSingleImg);
    dlg.append(bar, dlgStage);
    document.body.appendChild(dlg);

    closeBtn.addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === dlgStage) dlg.close(); });
    dlgPrev.addEventListener('click', function () { moveDlg(-dlgStep()); });
    dlgNext.addEventListener('click', function () { moveDlg(dlgStep()); });
    dlgModeBtn.addEventListener('click', function () {
      if (!dlgState || dlgState.busy) return;
      dlgState.single = !dlgState.single;
      dlgState.idx = dlgClamp(dlgState.idx);
      renderDlg();
    });
    dlgLeft.addEventListener('click', function () {
      if (!dlgState) return;
      if (dlgState.idx > 0) moveDlg(-2);
      else if (!mq.matches) { dlgState.single = true; renderDlg(); }
    });
    dlgRight.addEventListener('click', function () {
      if (!dlgState) return;
      if (dlgState.idx < dlgMaxStart()) moveDlg(2);
      else if (!mq.matches) { dlgState.single = true; dlgState.idx = Math.min(dlgState.pages.length - 1, dlgState.idx + 1); renderDlg(); }
    });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveDlg(-dlgStep()); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveDlg(dlgStep()); }
    });
    dlg.addEventListener('close', function () {
      if (dlgState && dlgState.onSync) dlgState.onSync(dlgState.idx);
    });

    var tx = 0, ty = 0;
    dlgStage.addEventListener('touchstart', function (e) {
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
    }, { passive: true });
    dlgStage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx;
      var dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) moveDlg(dlgStep());
        else moveDlg(-dlgStep());
      }
    }, { passive: true });

    if (mq.addEventListener) {
      mq.addEventListener('change', function () {
        if (dlg && dlg.open && dlgState && !dlgState.busy) {
          dlgState.idx = dlgClamp(dlgState.idx);
          renderDlg();
        }
      });
    }
  }

  function showDlg(pages, idx, slug, rootEl, onSync) {
    ensureDlg();
    var flipAr = rootEl && rootEl.style.getPropertyValue('--flip-ar');
    var pageAr = rootEl && rootEl.style.getPropertyValue('--page-ar');
    if (flipAr) dlg.style.setProperty('--flip-ar', flipAr);
    else dlg.style.removeProperty('--flip-ar');
    if (pageAr) dlg.style.setProperty('--page-ar', pageAr);
    else dlg.style.removeProperty('--page-ar');

    dlgBook.classList.remove('flipping');
    [].slice.call(dlgBook.querySelectorAll('.flip-leaf')).forEach(function (el) { el.remove(); });
    dlgState = { pages: pages, idx: idx, slug: slug, single: false, busy: false, onSync: onSync };
    dlgState.idx = dlgClamp(idx);
    renderDlg();
    if (!dlg.open) dlg.showModal();
    warmHi(pages, slug, function () {
      if (dlg && dlg.open && dlgState && dlgState.slug === slug && !dlgState.busy) renderDlg();
    });
  }

  function renderDlg() {
    if (!dlgState) return;
    var pages = dlgState.pages;
    var slug = dlgState.slug;
    var bookMode = dlgIsBook();
    dlgState.idx = dlgClamp(dlgState.idx);
    dlg.classList.toggle('is-single', !bookMode);

    dlgModeBtn.hidden = mq.matches;
    if (!mq.matches) {
      dlgModeBtn.textContent = bookMode ? T.single : T.book3d;
      dlgModeBtn.setAttribute('aria-label', bookMode ? T.singleAria : T.book3dAria);
      dlgModeBtn.setAttribute('aria-pressed', bookMode ? 'false' : 'true');
    }

    var atStart = dlgState.idx <= 0;
    var atEnd = dlgState.idx >= dlgMaxStart();
    dlgPrev.disabled = atStart;
    dlgNext.disabled = atEnd;

    if (bookMode) {
      var pL = pages[dlgState.idx];
      var pR = pages[dlgState.idx + 1] || pL;
      dlgImgL.src = bestSrc(pL, slug);
      dlgImgL.alt = pL.alt || '';
      dlgTagL.textContent = pL.label || '';
      dlgTagL.hidden = !pL.label;
      dlgImgR.src = bestSrc(pR, slug);
      dlgImgR.alt = pR.alt || '';
      dlgTagR.textContent = pR.label || '';
      dlgTagR.hidden = !pR.label;

      dlgLeft.classList.toggle('can-turn', !atStart);
      dlgRight.classList.toggle('can-turn', !atEnd);
      dlgLeft.setAttribute('aria-label', (pL.alt ? pL.alt + ' \u00b7 ' : '') + (atStart ? T.singleAria : T.prev));
      dlgRight.setAttribute('aria-label', (pR.alt ? pR.alt + ' \u00b7 ' : '') + (atEnd ? T.singleAria : T.next));

      var sp = Math.floor(dlgState.idx / 2) + 1;
      var spTot = Math.ceil(pages.length / 2);
      var lbl = pL.label && pR.label && pL !== pR ? (pL.label + ' / ' + pR.label + ' \u00b7 ') : (pL.label ? pL.label + ' \u00b7 ' : '');
      dlgCap.textContent = lbl + T.spread + ' ' + sp + ' ' + T.of + ' ' + spTot;
    } else {
      var p = pages[dlgState.idx];
      dlgSingleImg.src = bestSrc(p, slug);
      dlgSingleImg.alt = p.alt || '';
      dlgCap.textContent = (p.label ? p.label + ' \u00b7 ' : '') + (dlgState.idx + 1) + ' ' + T.of + ' ' + pages.length;
    }
  }

  function moveDlg(delta) {
    if (!dlgState || dlgState.busy) return;
    var target = dlgClamp(dlgState.idx + delta);
    if (target === dlgState.idx) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!dlgIsBook() || reduce) {
      dlgState.idx = target;
      renderDlg();
      return;
    }

    /* 3D przewracanie kartki na pełnym ekranie (ten sam mechanizm bez innerHTML) */
    dlgState.busy = true;
    var pages = dlgState.pages;
    var slug = dlgState.slug;
    var forward = target > dlgState.idx;
    var oldL = pages[dlgState.idx], oldR = pages[dlgState.idx + 1] || oldL;
    var newL = pages[target], newR = pages[target + 1] || newL;

    var leaf = document.createElement('div');
    leaf.className = 'flip-leaf ' + (forward ? 'fwd' : 'bwd');
    leaf.setAttribute('aria-hidden', 'true');

    var fFront = document.createElement('div');
    fFront.className = 'flip-face flip-front';
    var iFront = document.createElement('img');
    iFront.src = bestSrc(forward ? oldR : oldL, slug);
    iFront.alt = '';
    fFront.appendChild(iFront);

    var fBack = document.createElement('div');
    fBack.className = 'flip-face flip-back';
    var iBack = document.createElement('img');
    iBack.src = bestSrc(forward ? newL : newR, slug);
    iBack.alt = '';
    fBack.appendChild(iBack);

    leaf.append(fFront, fBack);

    if (forward) {
      dlgImgR.src = bestSrc(newR, slug);
      dlgImgR.alt = newR.alt || '';
      dlgTagR.textContent = newR.label || '';
      dlgTagR.hidden = !newR.label;
    } else {
      dlgImgL.src = bestSrc(newL, slug);
      dlgImgL.alt = newL.alt || '';
      dlgTagL.textContent = newL.label || '';
      dlgTagL.hidden = !newL.label;
    }

    dlgBook.classList.add('flipping');
    dlgBook.appendChild(leaf);

    function finish() {
      if (!leaf.parentNode) return;
      leaf.remove();
      dlgBook.classList.remove('flipping');
      if (dlgState) {
        dlgState.idx = target;
        dlgState.busy = false;
        renderDlg();
      }
    }
    leaf.addEventListener('animationend', function (e) { if (e.target === leaf) finish(); });
    setTimeout(finish, 750);
  }

  books.forEach(function (root) {
    var data;
    try { data = JSON.parse(root.getAttribute('data-flipbook')); } catch (_) { return; }
    var pages = data.pages || [];
    if (pages.length < 2) return;
    var slug = data.slug || 'book';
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

    function openFullScreen(startIdx) {
      licz('look-inside-zoom-' + slug);
      showDlg(pages, startIdx, slug, root, function (newIdx) {
        if (!busy) { idx = clampIndex(newIdx); paint(); }
      });
    }

    prevBtn.addEventListener('click', function () { flipTo(idx - stepSize()); });
    nextBtn.addEventListener('click', function () { flipTo(idx + stepSize()); });
    leftBtn.addEventListener('click', function () {
      if (isMobile()) { openFullScreen(idx); }
      else if (idx > 0) { flipTo(idx - 2); }
      else { openFullScreen(idx); }
    });
    rightBtn.addEventListener('click', function () {
      if (idx < maxStart()) { flipTo(idx + 2); }
      else { openFullScreen(idx); }
    });
    if (zoomBtn) {
      zoomBtn.addEventListener('click', function () { openFullScreen(idx); });
    }

    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); flipTo(idx + stepSize()); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); flipTo(idx - stepSize()); }
    });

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
