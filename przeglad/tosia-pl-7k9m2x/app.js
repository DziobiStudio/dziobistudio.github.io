(function () {
  "use strict";

  const STORAGE_KEY = "tosia_draft_review_pl_v1";
  const DATA = window.TOSIA_DRAFTS;
  const VERDICT_LABEL = {
    ok: "Super, do ilustracji",
    fix: "Do poprawy",
    hold: "Wstrzymać",
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { activeId: DATA.items[0].id, items: {} };
  }

  let state = loadState();
  let onlyAnnotated = false;
  let editing = null; // { itemId, blockId, isOverall, quote, label }
  let selectedTag = "Tekst";

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function itemState(itemId) {
    if (!state.items[itemId]) {
      state.items[itemId] = { verdict: "", overallNote: "", notes: {} };
    }
    return state.items[itemId];
  }

  function currentItem() {
    return DATA.items.find((x) => x.id === state.activeId) || DATA.items[0];
  }

  const els = {
    bookSelect: document.getElementById("bookSelect"),
    filterBtn: document.getElementById("filterBtn"),
    noteCount: document.getElementById("noteCount"),
    exportBtn: document.getElementById("exportBtn"),
    itemBadge: document.getElementById("itemBadge"),
    itemSubtitle: document.getElementById("itemSubtitle"),
    itemTitle: document.getElementById("itemTitle"),
    itemNotes: document.getElementById("itemNotes"),
    overallNoteBtn: document.getElementById("overallNoteBtn"),
    overallNoteBox: document.getElementById("overallNoteBox"),
    spreadList: document.getElementById("spreadList"),
    emptyFilter: document.getElementById("emptyFilter"),
    showAllBtn: document.getElementById("showAllBtn"),
    genInfo: document.getElementById("genInfo"),
    composerBackdrop: document.getElementById("composerBackdrop"),
    composerTitle: document.getElementById("composerTitle"),
    composerQuote: document.getElementById("composerQuote"),
    tagPicker: document.getElementById("tagPicker"),
    composerText: document.getElementById("composerText"),
    deleteNoteBtn: document.getElementById("deleteNoteBtn"),
    cancelComposer: document.getElementById("cancelComposer"),
    closeComposer: document.getElementById("closeComposer"),
    saveNoteBtn: document.getElementById("saveNoteBtn"),
    exportBackdrop: document.getElementById("exportBackdrop"),
    closeExport: document.getElementById("closeExport"),
    exportPreview: document.getElementById("exportPreview"),
    exportStatus: document.getElementById("exportStatus"),
    copyReportBtn: document.getElementById("copyReportBtn"),
    downloadMdBtn: document.getElementById("downloadMdBtn"),
    mailtoBtn: document.getElementById("mailtoBtn"),
    downloadJsonBtn: document.getElementById("downloadJsonBtn"),
    clearCurrentBtn: document.getElementById("clearCurrentBtn"),
  };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function populateSelect() {
    els.bookSelect.textContent = "";
    DATA.items.forEach((item) => {
      const st = itemState(item.id);
      const count = Object.keys(st.notes).length + (st.overallNote ? 1 : 0);
      const label = item.menuLabel || item.title;
      const opt = el("option", null, count ? `${label} (${count})` : label);
      opt.value = item.id;
      if (item.id === state.activeId) opt.selected = true;
      els.bookSelect.appendChild(opt);
    });
  }

  function render() {
    const item = currentItem();
    state.activeId = item.id;
    const st = itemState(item.id);
    populateSelect();

    const noteTotal = Object.keys(st.notes).length + (st.overallNote ? 1 : 0);
    els.noteCount.textContent = String(noteTotal);
    els.filterBtn.classList.toggle("active", onlyAnnotated);
    els.genInfo.textContent = `Zaktualizowano: ${DATA.generatedAt}`;

    els.itemBadge.textContent = item.badge;
    els.itemSubtitle.textContent = item.subtitle;
    els.itemTitle.textContent = item.title;

    els.itemNotes.textContent = "";
    (item.notes || []).forEach((line) => {
      els.itemNotes.appendChild(el("p", null, line));
    });

    document.querySelectorAll(".chip[data-verdict]").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.verdict === st.verdict);
    });

    if (st.overallNote) {
      els.overallNoteBox.hidden = false;
      els.overallNoteBox.textContent = `Uwaga ogólna: ${st.overallNote}`;
      els.overallNoteBtn.textContent = "Edytuj uwagę ogólną";
    } else {
      els.overallNoteBox.hidden = true;
      els.overallNoteBtn.textContent = "+ Uwaga ogólna";
    }

    els.spreadList.textContent = "";
    let shown = 0;

    item.spreads.forEach((spread) => {
      const spreadNoteCount = spread.pages.reduce(
        (acc, p) => acc + p.blocks.filter((b) => st.notes[b.id]).length,
        0
      );
      if (onlyAnnotated && spreadNoteCount === 0) return;
      shown += 1;

      const card = el("article", "spread-card");
      const head = el("div", "spread-head");
      head.appendChild(el("h2", null, spread.heading));
      if (spreadNoteCount > 0) {
        head.appendChild(
          el("span", "spread-count", spreadNoteCount === 1 ? "1 uwaga" : `${spreadNoteCount} uwagi`)
        );
      }
      card.appendChild(head);

      const grid = el("div", spread.pages.length > 1 ? "spread-grid two-col" : "spread-grid");
      spread.pages.forEach((page) => {
        const col = el("div", page.type === "obraz" ? "page-col is-image" : "page-col");
        const pLabel = el("div", "page-label");
        pLabel.appendChild(
          el("span", null, page.type === "obraz" ? `s. ${page.page} · Ilustracja` : `s. ${page.page} · ${page.title}`)
        );
        if (page.image) {
          pLabel.appendChild(el("span", "scene-id", page.image));
        }
        col.appendChild(pLabel);

        if (page.img) {
          const fig = el("figure", "sketch");
          const im = document.createElement("img");
          im.src = page.img;
          im.alt = `Szkic: ${page.title}`;
          im.loading = "lazy";
          fig.appendChild(im);
          fig.appendChild(el("figcaption", null, page.imgNote));
          col.appendChild(fig);
        }

        if (!page.blocks.length && page.image) {
          const placeholder = el("button", "block kind-opis");
          placeholder.type = "button";
          const fakeId = `${item.id}:s${String(page.page).padStart(2, "0")}:img`;
          const note = st.notes[fakeId];
          if (note) placeholder.classList.add("has-note");
          const row = el("div", "block-row");
          const txtWrap = el("div");
          txtWrap.appendChild(el("div", "block-tag", "Ilustracja (brak opisu w pliku)"));
          txtWrap.appendChild(el("div", null, `Scena: ${page.image}`));
          row.appendChild(txtWrap);
          row.appendChild(el("span", "block-plus", note ? "✓" : "+"));
          placeholder.appendChild(row);
          if (note) {
            const ni = el("div", "note-inline");
            ni.appendChild(el("strong", null, note.tag));
            ni.appendChild(document.createTextNode(note.text));
            placeholder.appendChild(ni);
          }
          placeholder.addEventListener("click", () =>
            openComposer({
              itemId: item.id,
              blockId: fakeId,
              isOverall: false,
              label: `s. ${page.page} · Ilustracja (${page.image})`,
              quote: `Ilustracja: ${page.image}`,
              defaultTag: "Ilustracja",
            })
          );
          col.appendChild(placeholder);
        }

        page.blocks.forEach((b) => {
          const note = st.notes[b.id];
          const btn = el("button", `block kind-${b.kind}`);
          btn.type = "button";
          if (note) {
            btn.classList.add("has-note");
            if (note.tag === "Super!") btn.classList.add("tag-super");
          }

          const row = el("div", "block-row");
          const content = el("div");
          if (b.kind !== "tekst" || b.label !== "Tekst") {
            content.appendChild(el("div", "block-tag", b.label));
          }
          content.appendChild(el("div", null, b.text));
          row.appendChild(content);
          row.appendChild(el("span", "block-plus", note ? "✓" : "+"));
          btn.appendChild(row);

          if (note) {
            const ni = el("div", note.tag === "Super!" ? "note-inline tag-super" : "note-inline");
            ni.appendChild(el("strong", null, note.tag));
            ni.appendChild(document.createTextNode(note.text));
            btn.appendChild(ni);
          }

          btn.addEventListener("click", () =>
            openComposer({
              itemId: item.id,
              blockId: b.id,
              isOverall: false,
              label: `${spread.heading} · ${b.label}`,
              quote: b.text,
              defaultTag: b.kind === "opis" ? "Ilustracja" : "Tekst",
            })
          );
          col.appendChild(btn);
        });

        grid.appendChild(col);
      });

      card.appendChild(grid);
      els.spreadList.appendChild(card);
    });

    els.emptyFilter.hidden = shown > 0;
  }

  function openComposer(opts) {
    editing = opts;
    const st = itemState(opts.itemId);
    const existing = opts.isOverall ? null : st.notes[opts.blockId];
    els.composerTitle.textContent = opts.isOverall
      ? "Uwaga ogólna"
      : existing
      ? "Edytuj uwagę"
      : "Dodaj uwagę";
    els.composerQuote.textContent = opts.quote;
    els.composerQuote.hidden = opts.isOverall;
    els.tagPicker.hidden = opts.isOverall;

    if (opts.isOverall) {
      els.composerText.value = st.overallNote || "";
      els.deleteNoteBtn.hidden = !st.overallNote;
    } else {
      selectedTag = existing ? existing.tag : opts.defaultTag || "Tekst";
      document.querySelectorAll(".tag").forEach((t) => {
        t.classList.toggle("selected", t.dataset.tag === selectedTag);
      });
      els.composerText.value = existing ? existing.text : "";
      els.deleteNoteBtn.hidden = !existing;
    }

    els.composerBackdrop.hidden = false;
    setTimeout(() => els.composerText.focus(), 40);
  }

  function closeComposer() {
    els.composerBackdrop.hidden = true;
    editing = null;
  }

  function saveComposer() {
    if (!editing) return;
    const st = itemState(editing.itemId);
    const text = els.composerText.value.trim();
    if (editing.isOverall) {
      st.overallNote = text;
    } else if (!text) {
      delete st.notes[editing.blockId];
    } else {
      st.notes[editing.blockId] = {
        tag: selectedTag,
        text,
        label: editing.label,
        quote: editing.quote.slice(0, 180),
        ts: new Date().toISOString(),
      };
    }
    saveState();
    closeComposer();
    render();
  }

  function deleteComposerNote() {
    if (!editing) return;
    const st = itemState(editing.itemId);
    if (editing.isOverall) {
      st.overallNote = "";
    } else {
      delete st.notes[editing.blockId];
    }
    saveState();
    closeComposer();
    render();
  }

  function buildReportMarkdown(scope) {
    const targets =
      scope === "all"
        ? DATA.items.filter((item) => {
            const st = itemState(item.id);
            return st.verdict || st.overallNote || Object.keys(st.notes).length > 0;
          })
        : [currentItem()];

    const lines = [
      `# Uwagi Karoliny — Drafty PL (Tosia)`,
      `Data: ${new Date().toLocaleString("pl-PL")}`,
      "",
    ];

    if (!targets.length) {
      lines.push("Brak zapisanych uwag.");
      return lines.join("\n");
    }

    targets.forEach((item) => {
      const st = itemState(item.id);
      lines.push(`## ${item.title}`);
      lines.push(`- Ocena: ${st.verdict ? VERDICT_LABEL[st.verdict] : "(nie wybrano)"}`);
      if (st.overallNote) {
        lines.push(`- Uwaga ogólna: ${st.overallNote}`);
      }
      const noteIds = Object.keys(st.notes);
      if (!noteIds.length) {
        lines.push("- Brak uwag punktowych.");
      } else {
        lines.push("");
        noteIds.forEach((id, idx) => {
          const n = st.notes[id];
          lines.push(`${idx + 1}. **[${n.tag}] ${n.label}**`);
          if (n.quote) lines.push(`   > „${n.quote}”`);
          lines.push(`   - Uwaga: ${n.text}`);
        });
      }
      lines.push("");
    });

    return lines.join("\n");
  }

  function currentScope() {
    const checked = document.querySelector('input[name="scope"]:checked');
    return checked ? checked.value : "current";
  }

  function openExport() {
    els.exportStatus.textContent = "";
    els.exportPreview.value = buildReportMarkdown(currentScope());
    els.exportBackdrop.hidden = false;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Events
  els.bookSelect.addEventListener("change", () => {
    state.activeId = els.bookSelect.value;
    onlyAnnotated = false;
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  els.filterBtn.addEventListener("click", () => {
    onlyAnnotated = !onlyAnnotated;
    render();
  });

  els.showAllBtn.addEventListener("click", () => {
    onlyAnnotated = false;
    render();
  });

  document.querySelectorAll(".chip[data-verdict]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const st = itemState(currentItem().id);
      st.verdict = st.verdict === btn.dataset.verdict ? "" : btn.dataset.verdict;
      saveState();
      render();
    });
  });

  els.overallNoteBtn.addEventListener("click", () => {
    openComposer({
      itemId: currentItem().id,
      blockId: "__overall__",
      isOverall: true,
      label: "Uwaga ogólna",
      quote: "",
    });
  });
  els.overallNoteBox.addEventListener("click", () => {
    openComposer({
      itemId: currentItem().id,
      blockId: "__overall__",
      isOverall: true,
      label: "Uwaga ogólna",
      quote: "",
    });
  });

  document.querySelectorAll(".tag").forEach((t) => {
    t.addEventListener("click", () => {
      selectedTag = t.dataset.tag;
      document.querySelectorAll(".tag").forEach((x) => {
        x.classList.toggle("selected", x === t);
      });
    });
  });

  els.saveNoteBtn.addEventListener("click", saveComposer);
  els.deleteNoteBtn.addEventListener("click", deleteComposerNote);
  els.cancelComposer.addEventListener("click", closeComposer);
  els.closeComposer.addEventListener("click", closeComposer);
  els.composerBackdrop.addEventListener("click", (e) => {
    if (e.target === els.composerBackdrop) closeComposer();
  });
  els.composerText.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") saveComposer();
  });

  els.exportBtn.addEventListener("click", openExport);
  els.closeExport.addEventListener("click", () => (els.exportBackdrop.hidden = true));
  els.exportBackdrop.addEventListener("click", (e) => {
    if (e.target === els.exportBackdrop) els.exportBackdrop.hidden = true;
  });
  document.querySelectorAll('input[name="scope"]').forEach((r) => {
    r.addEventListener("change", () => {
      els.exportPreview.value = buildReportMarkdown(currentScope());
      els.exportStatus.textContent = "";
    });
  });

  els.copyReportBtn.addEventListener("click", async () => {
    const text = els.exportPreview.value;
    try {
      await navigator.clipboard.writeText(text);
      els.exportStatus.textContent = "Skopiowane — wklej Wojtkowi w wiadomości.";
    } catch (_) {
      els.exportPreview.select();
      document.execCommand("copy");
      els.exportStatus.textContent = "Skopiowane — wklej Wojtkowi w wiadomości.";
    }
  });

  els.downloadMdBtn.addEventListener("click", () => {
    const name = `uwagi_tosia_${currentScope() === "all" ? "wszystkie" : currentItem().id}.md`;
    downloadFile(name, els.exportPreview.value, "text/markdown;charset=utf-8");
    els.exportStatus.textContent = `Pobrano plik ${name}`;
  });

  els.downloadJsonBtn.addEventListener("click", () => {
    const name = `uwagi_tosia_${new Date().toISOString().slice(0, 10)}.json`;
    downloadFile(name, JSON.stringify(state, null, 2), "application/json;charset=utf-8");
    els.exportStatus.textContent = `Pobrano plik ${name}`;
  });

  els.mailtoBtn.addEventListener("click", () => {
    const subject = encodeURIComponent(`Uwagi Tosia PL — ${currentItem().title}`);
    const body = encodeURIComponent(els.exportPreview.value);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  });

  els.clearCurrentBtn.addEventListener("click", () => {
    const item = currentItem();
    if (!confirm(`Usunąć wszystkie uwagi dla „${item.title}”?`)) return;
    state.items[item.id] = { verdict: "", overallNote: "", notes: {} };
    saveState();
    els.exportPreview.value = buildReportMarkdown(currentScope());
    els.exportStatus.textContent = "Wyczyszczono uwagi dla bieżącej pozycji.";
    render();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.composerBackdrop.hidden) closeComposer();
      if (!els.exportBackdrop.hidden) els.exportBackdrop.hidden = true;
    }
  });

  render();
})();
