(() => {
  const P = JSON.parse(document.getElementById('dane').textContent), $ = id => document.getElementById(id), el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n };
  const store = { get() { try { return JSON.parse(localStorage.getItem('krzyzowka') || '{}') } catch { return {} } }, set(v) { try { localStorage.setItem('krzyzowka', JSON.stringify(v)) } catch {} } };
  const saved = store.get(); let L = 0, slot = 0, pos = 0, cells = {}, bad = new Set(), sure = 0;
  const count = n => { try { window.goatcounter.count({ path: 'lamiglowka-' + n, title: n, event: true }) } catch {} }, once = (id, n) => { if (!(saved.log ||= {})[id + n]) { saved.log[id + n] = 1; count(id.replace(/-\d+$/, '') + '-' + n) } };
  const show = ch => ch === 'ẞ' ? 'ß' : ch, puzzle = () => P[L], letters = () => (saved[puzzle().id] ||= {}), word = i => puzzle().slots[i], key = c => c.join(',');
  const right = i => word(i).cells.every((c, k) => letters()[key(c)] === word(i).answer[k]);
  const at = c => puzzle().slots.map((s, i) => [i, s.cells.findIndex(d => key(d) === key(c))]).filter(x => x[1] >= 0);

  const searching = () => !!puzzle().rows, foundOf = () => (letters().found ||= []);
  P.forEach((p, i) => { const b = el('button', '', p.label); b.onclick = () => { L = i; open() }; $('levels').append(b) });
  (P[0].keys || ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNMẞ']).map((r, i, all) => i === all.length - 1 ? [...r, '⌫'] : [...r]).forEach(row => { const d = el('div'); row.forEach(k => { const b = el('button', k === '⌫' ? 'wide' : '', show(k)); if (k === '⌫') b.setAttribute('aria-label', 'Usuń literę'); b.onclick = () => k === '⌫' ? erase() : type(k); d.append(b) }); $('keys').append(d) });

  let anchor = null;
  function openSearch() {
    const p = puzzle(), board = $('board'); anchor = null; cells = {}; learned('');
    [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', i === L));
    $('play').dataset.kind = 'search'; $('hint').textContent = 'Pokaż pierwszą literę'; $('lists').className = 'lists find';
    board.className = 'board search'; board.style.gridTemplateColumns = `repeat(${p.w}, minmax(0, 1fr))`; board.replaceChildren();
    p.rows.forEach((row, r) => [...row].forEach((ch, c) => { const b = el('button', '', show(ch)), k = r + ',' + c; b.setAttribute('aria-label', `wiersz ${r + 1}, kolumna ${c + 1}, ${show(ch)}`); b.onclick = () => tap(k); cells[k] = b; board.append(b) }));
    drawSearch();
  }
  function drawSearch() {
    const p = puzzle(), done = new Set(foundOf()), green = new Set(p.words.filter((_, i) => done.has(i)).flatMap(w => w.cells.map(key)));
    for (const [k, b] of Object.entries(cells)) b.className = (green.has(k) ? 'found ' : '') + (k === anchor ? 'here' : '');
    $('lists').replaceChildren(...p.words.map((w, i) => { const x = el('p'); x.append(el('span', '', w.pl)); if (done.has(i)) x.append(el('b', '', w.de)); return x })); store.set(saved);
  }
  function tap(k) {
    if (anchor === null || anchor === k) { anchor = anchor === k ? null : k; return drawSearch() }
    const i = puzzle().words.findIndex(w => { const a = key(w.cells[0]), b = key(w.cells[w.cells.length - 1]); return (a === anchor && b === k) || (a === k && b === anchor) });
    if (i < 0) { learned('Tu nie ma słowa z listy. Spróbuj od innej litery.'); anchor = k; return drawSearch() }
    if (!foundOf().includes(i)) foundOf().push(i);
    anchor = null; const all = foundOf().length === puzzle().words.length; learned(all ? puzzle().done || 'Wszystkie słowa znalezione!' : puzzle().words[i].gloss, true); once(puzzle().id, 'start'); if (all) once(puzzle().id, 'koniec'); drawSearch();
  }
  function open() {
    if (searching()) return openSearch();
    const p = puzzle(), starts = {}, marks = new Set(p.phrase.cells.map(key)), used = new Set(p.slots.flatMap(s => s.cells.map(key)));
    p.slots.forEach(s => starts[key(s.cells[0])] = s.nr);
    [...$('levels').children].forEach((b, i) => b.setAttribute('aria-pressed', i === L));
    const board = $('board'); board.className = 'board'; $('lists').className = 'lists'; $('hint').textContent = 'Podpowiedz literę'; $('play').dataset.kind = 'cross'; board.replaceChildren(); board.style.gridTemplateColumns = `repeat(${p.w}, minmax(0, 1fr))`; cells = {};
    for (let r = 0; r < p.h; r++) for (let c = 0; c < p.w; c++) {
      const k = r + ',' + c; if (!used.has(k)) { board.append(el('div')); continue }
      const b = el('button'); b.append(el('span')); if (starts[k]) b.append(el('small', '', starts[k])); if (marks.has(k)) b.append(el('i'));
      b.tabIndex = -1; b.onclick = () => pick([r, c]); cells[k] = b; board.append(b);
    }
    const lists = $('lists'); lists.replaceChildren();
    for (const dir of ['poziomo', 'pionowo']) { const box = el('div'), ol = el('ol'); box.append(el('h3', '', dir.toUpperCase()), ol);
      p.slots.forEach((s, i) => { if (s.dir !== dir) return; const li = el('li'), b = el('button'); b.append(el('b', '', s.nr), el('span', '', s.clue)); b.onclick = () => { go(i); $('board').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }; li.append(b); li.dataset.i = i; ol.append(li) }); lists.append(box) }
    bad.clear(); learned(''); const first = p.slots.findIndex((_, i) => !right(i)); go(first < 0 ? 0 : first);
  }
  function go(i, p) { slot = i; if (p === undefined) { p = word(i).cells.findIndex(c => !letters()[key(c)]); if (p < 0) p = 0 } pos = p; draw() }
  function pick(c) { const o = at(c), here = o.find(x => x[0] === slot); let n = here || o[0]; if (here && pos === here[1] && o.length > 1) n = o.find(x => x[0] !== slot); go(n[0], n[1]) }
  function draw() {
    const s = word(slot), inWord = new Set(s.cells.map(key)), l = letters();
    for (const [k, b] of Object.entries(cells)) { b.firstChild.textContent = l[k] ? show(l[k]) : ''; b.className = (inWord.has(k) ? 'word ' : '') + (bad.has(k) ? 'bad ' : '') + (k === key(s.cells[pos]) ? 'here' : ''); b.tabIndex = k === key(s.cells[pos]) ? 0 : -1; b.setAttribute('aria-label', `wiersz ${+k.split(',')[0] + 1}, kolumna ${+k.split(',')[1] + 1}, ${l[k] ? show(l[k]) : 'pusta'}`) }
    $('clue-nr').textContent = `${s.nr} ${s.dir} · ${s.cells.length} liter${s.cells.length < 5 ? 'y' : ''}`; $('clue-text').textContent = s.clue;
    document.querySelectorAll('#lists li').forEach(li => { li.className = (+li.dataset.i === slot ? 'now ' : '') + (right(+li.dataset.i) ? 'done' : '') });
    const ph = puzzle().phrase, box = $('phrase'); let n = 0; box.replaceChildren(el('strong', '', 'HASŁO'));
    ph.words.forEach(len => { const d = el('div'); for (let i = 0; i < len; i++) { const ch = l[key(ph.cells[n++])]; d.append(el('span', '', ch ? show(ch) : '')) } box.append(d) });
    const ok = ph.cells.every((c, i) => l[key(c)] === ph.answer[i]); box.className = 'phrase' + (ok ? ' ok' : ''); box.append(el('em', '', ok ? `${ph.de} ${ph.pl}` : ph.hint)); store.set(saved);
  }
  function learned(t, ok) { $('learned').textContent = t; $('learned').className = 'learned' + (ok ? ' ok' : '') }
  function put(c, ch) {
    const before = new Set(at(c).filter(x => right(x[0])).map(x => x[0])); letters()[key(c)] = ch; bad.delete(key(c));
    const fresh = at(c).map(x => x[0]).filter(i => right(i) && !before.has(i)); if (fresh.length) learned(fresh.map(i => word(i).gloss).join('   '), true);
    once(puzzle().id, 'start'); if (puzzle().slots.every((_, i) => right(i))) { learned('Rozwiązane! Wszystkie słowa się zgadzają.', true); once(puzzle().id, 'koniec') } return fresh.includes(slot);
  }
  function type(ch) { const s = word(slot); if (put(s.cells[pos], ch)) { const n = puzzle().slots.length; for (let k = 1; k < n; k++) if (!right((slot + k) % n)) return go((slot + k) % n) } if (pos < s.cells.length - 1) pos++; draw() }
  function erase() { const s = word(slot); if (!letters()[key(s.cells[pos])] && pos) pos--; delete letters()[key(s.cells[pos])]; bad.delete(key(s.cells[pos])); draw() }
  const move = d => go((slot + d + puzzle().slots.length) % puzzle().slots.length);
  $('prev').onclick = () => move(-1); $('next').onclick = () => move(1);
  $('hint').onclick = () => { if (searching()) { const i = puzzle().words.findIndex((_, k) => !foundOf().includes(k)); if (i < 0) return; anchor = key(puzzle().words[i].cells[0]); learned(`Szukaj: ${puzzle().words[i].pl}. Zaczyna się od zaznaczonej litery.`); return drawSearch() } const s = word(slot); let i = pos; if (letters()[key(s.cells[i])] === s.answer[i]) i = s.cells.findIndex((c, k) => letters()[key(c)] !== s.answer[k]); if (i < 0) return move(1); pos = i; type(s.answer[i]) };
  $('check').onclick = () => { bad = new Set(puzzle().slots.flatMap(s => s.cells.map((c, i) => letters()[key(c)] && letters()[key(c)] !== s.answer[i] ? key(c) : 0)).filter(Boolean)); learned(bad.size ? `Do poprawy: ${bad.size}` : 'Wszystkie wpisane litery są dobre.', !bad.size); draw() };
  $('clear').onclick = e => { if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = 'Na pewno wyczyścić?'; setTimeout(() => e.target.textContent = 'Wyczyść', 4000); return } sure = 0; e.target.textContent = 'Wyczyść'; saved[puzzle().id] = {}; bad.clear(); learned(''); searching() ? openSearch() : go(0) };
  document.addEventListener('keydown', e => { if (searching() || e.metaKey || (e.ctrlKey !== e.altKey)) return; const ch = e.key === 'ß' ? 'ẞ' : e.key.toUpperCase(), s = word(slot), here = s.cells[pos], step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (e.key.length === 1 && /^[A-ZÄÖÜẞĄĆĘŁŃÓŚŹŻ]$/.test(ch)) { e.preventDefault(); type(ch) } else if (e.key === 'Backspace') { e.preventDefault(); erase() }
    else if (step && e.target.closest?.('.board')) { e.preventDefault(); const c = [here[0] + step[0], here[1] + step[1]]; if (cells[key(c)]) { const o = at(c), n = o.find(x => x[0] === slot) || o.find(x => (word(x[0]).dir === 'poziomo') === !step[0]) || o[0]; go(n[0], n[1]); cells[key(c)].focus() } } });
  document.querySelectorAll('.sheet').forEach(b => b.onclick = () => { const z = b.classList.toggle('zoom'); b.setAttribute('aria-pressed', z); if (z) b.scrollLeft = 0 });
  open();
})();
