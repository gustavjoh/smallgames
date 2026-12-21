import { PALETTE, COLOR, SHAPES, makeMask, emojiPattern, drawBeads } from "./pixel.js";
import { loadPlates, putPlate, removePlate, encode, decode, newId } from "./store.js";

const MOTIFS = ["🐱", "🐶", "🦊", "🐸", "🐷", "🐼", "🐙", "🦄", "🐞", "🦋", "🐠", "🐥", "🍓", "🍉", "🍄", "🌻", "🌈", "⭐", "❤️", "🚀", "🚗", "⚽", "🎈", "😀"];
const SIZES = [{ n: 12, name: "Liten", note: "12 × 12" }, { n: 16, name: "Mellan", note: "16 × 16" }, { n: 22, name: "Stor", note: "22 × 22" }];
const FREE = "fri";
const savePng = (canvas, name) => { const a = document.createElement("a"); a.download = name; a.href = canvas.toDataURL("image/png"); a.click(); };
const plateTitle = (r) => (r.motif === FREE ? "Fritt" : r.motif);

const firstGrapheme = (text) => {
  const t = text.trim();
  if (!t) return "";
  if (window.Intl && Intl.Segmenter) return [...new Intl.Segmenter("sv", { granularity: "grapheme" }).segment(t)][0].segment;
  return [...t][0];
};

export function beadGame(app, hub) {
  const setup = { motif: "🐱", shape: "square", size: 16 };
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const home = () => { clearTimers(); hub(); };

  // ---------- Startskärm ----------
  const renderSetup = () => {
    const custom = setup.motif !== FREE && !MOTIFS.includes(setup.motif) ? setup.motif : "";
    app.innerHTML = `<section class="shell bead-shell"><header><span class="logo material-symbols-outlined">grid_on</span><div><p>PYSSEL</p><h1>Pärlplatta</h1></div>${mineButton()}<button class="icon-btn material-symbols-outlined bead-home" data-home aria-label="Till spelhyllan">home</button></header>
    <div class="bead-setup">
      <div class="bead-setup-main">
        <fieldset><legend>1. Välj vad du vill pärla</legend>
          <div class="bead-motifs">${MOTIFS.map((m) => `<button type="button" data-motif="${m}" class="${setup.motif === m ? "selected" : ""}">${m}</button>`).join("")}</div>
          <div class="bead-own"><label>Egen emoji <input type="text" inputmode="text" autocomplete="off" placeholder="🙂" value="${custom}" data-own aria-label="Skriv eller klistra in en emoji"></label><button type="button" data-motif="${FREE}" class="bead-free ${setup.motif === FREE ? "selected" : ""}"><span class="material-symbols-outlined">palette</span>Fritt pärlande</button></div>
          <p class="bead-error" aria-live="polite"></p>
        </fieldset>
        <fieldset><legend>2. Välj platta</legend>
          <div class="choices bead-shapes">${SHAPES.map((s) => `<button type="button" data-shape="${s.id}" class="${setup.shape === s.id ? "selected" : ""}"><strong>${s.icon}</strong><small>${s.name}</small></button>`).join("")}</div>
        </fieldset>
        <fieldset><legend>3. Hur stor?</legend>
          <div class="choices">${SIZES.map((s) => `<button type="button" data-size="${s.n}" class="${setup.size === s.n ? "selected" : ""}"><strong>${s.name}</strong><small>${s.note}</small></button>`).join("")}</div>
        </fieldset>
      </div>
      <aside class="bead-preview"><p>SÅ HÄR BLIR DET</p><canvas aria-label="Förhandsvisning av pärlbilden"></canvas><small data-count></small><button class="primary" data-start><span class="material-symbols-outlined">play_arrow</span> Börja pärla</button></aside>
    </div></section>`;
    app.querySelector("[data-home]").onclick = home;
    app.querySelector("[data-mine]").onclick = () => gallery();
    app.querySelectorAll("[data-motif]").forEach((b) => b.onclick = () => { setup.motif = b.dataset.motif; app.querySelector("[data-own]").value = ""; mark("[data-motif]", b); preview(); });
    app.querySelectorAll("[data-shape]").forEach((b) => b.onclick = () => { setup.shape = b.dataset.shape; mark("[data-shape]", b); preview(); });
    app.querySelectorAll("[data-size]").forEach((b) => b.onclick = () => { setup.size = +b.dataset.size; mark("[data-size]", b); preview(); });
    const own = app.querySelector("[data-own]");
    own.oninput = () => { const g = firstGrapheme(own.value); if (!g) return; setup.motif = g; mark("[data-motif]", null); preview(); };
    app.querySelector("[data-start]").onclick = () => { const p = currentPattern(); if (p !== undefined) play(p); };
    preview();
  };
  const mineButton = () => { const k = loadPlates().length; return `<button type="button" class="bead-mine" data-mine><span class="material-symbols-outlined">collections</span>Mina plattor${k ? ` <b>${k}</b>` : ""}</button>`; };
  const mark = (sel, btn) => app.querySelectorAll(sel).forEach((b) => b.classList.toggle("selected", b === btn));
  const currentPattern = () => (setup.motif === FREE ? null : emojiPattern(setup.motif, setup.shape, setup.size) || undefined);
  const preview = () => {
    const mask = makeMask(setup.shape, setup.size), pattern = currentPattern(), err = app.querySelector(".bead-error"), count = app.querySelector("[data-count]");
    err.textContent = pattern === undefined ? "Den emojin gick inte att göra till pärlor. Prova en annan!" : "";
    app.querySelector("[data-start]").disabled = pattern === undefined;
    drawBeads(app.querySelector(".bead-preview canvas"), pattern || mask.map(() => null), mask, setup.size, { cell: 12 });
    if (pattern) { const colors = new Set(pattern.filter(Boolean)); count.textContent = `${pattern.filter(Boolean).length} pärlor · ${colors.size} färger`; }
    else count.textContent = pattern === null ? `${mask.filter(Boolean).length} pinnar att fylla som du vill` : "";
  };

  // ---------- Spelet ----------
  const play = (pattern, saved = null) => {
    clearTimers();
    const n = setup.size, mask = makeMask(setup.shape, n), free = !pattern;
    const board = saved ? decode(saved.board) : new Array(n * n).fill(null);
    const need = free ? {} : pattern.reduce((acc, c) => (c && (acc[c] = (acc[c] || 0) + 1), acc), {});
    const colors = free ? PALETTE.map((c) => c.id) : Object.keys(need).sort((a, b) => need[b] - need[a]);
    const total = free ? 0 : pattern.filter(Boolean).length;
    let recordId = saved ? saved.id : null, dirty = false, celebrated = false;
    let selected = null, erasing = false, hints = !free && n <= 16, done = false;

    const store = (ironed) => {
      recordId = recordId || newId();
      const ok = putPlate({ id: recordId, motif: setup.motif, shape: setup.shape, size: n, pattern: encode(pattern), board: encode(board), done: ironed });
      if (ok) dirty = false;
      return ok;
    };

    const pile = (id) => {
      const dots = Array.from({ length: 11 }, (_, k) => { const row = k < 5 ? 0 : k < 9 ? 1 : 2, col = k < 5 ? k : k < 9 ? k - 5 : k - 9, w = [5, 4, 2][row]; return `<i style="left:${(col - (w - 1) / 2) * 15 + 50}%;bottom:${row * 11 + 6}px;--r:${(k * 47) % 40 - 20}deg"></i>`; }).join("");
      return `<button type="button" class="bead-pile" data-color="${id}" style="--c:${COLOR[id].hex}" aria-label="${COLOR[id].name}"><span class="bead-heap">${dots}</span><small>${COLOR[id].name}</small>${free ? "" : `<b data-left="${id}"></b>`}</button>`;
    };
    app.innerHTML = `<section class="shell bead-shell bead-playing"><header><span class="logo material-symbols-outlined">grid_on</span><div><p>${free ? "FRITT PÄRLANDE" : `PÄRLA ${setup.motif}`}</p><h1>Pärlplatta</h1></div><button class="icon-btn material-symbols-outlined" data-back aria-label="Tillbaka">arrow_back</button><button class="icon-btn material-symbols-outlined bead-home" data-home aria-label="Till spelhyllan">home</button></header>
    <div class="bead-play">
      <div class="bead-board-wrap">
        <div class="bead-status">${free ? `<span>Gör vad du vill! Spara när du är klar.</span>` : `<span class="bead-progress"><i></i></span><b data-progress></b>`}</div>
        <div class="bead-plate shape-${setup.shape}" style="--n:${n}">${mask.map((m, i) => `<div class="${m ? "peg" : "nopeg"}" data-i="${i}"></div>`).join("")}<span class="bead-iron material-symbols-outlined" aria-hidden="true">iron</span></div>
      </div>
      <aside class="bead-side">
        ${free ? "" : `<div class="bead-help"><canvas aria-label="Hjälpbild"></canvas><div><p>HJÄLPBILD</p><button type="button" class="bead-toggle" data-hints><span class="material-symbols-outlined">visibility</span><span data-hint-label></span></button></div></div>`}
        <div class="bead-tools"><button type="button" data-erase aria-pressed="false"><span class="material-symbols-outlined">ink_eraser</span>Plocka bort</button><button type="button" data-clear aria-label="Töm plattan"><span class="material-symbols-outlined">delete_sweep</span></button></div>
        <div class="bead-piles ${free ? "many" : ""}">${colors.map(pile).join("")}</div>
        <button class="primary bead-finish" data-finish><span class="material-symbols-outlined">save</span> Spara plattan</button>
      </aside>
    </div>
    <p class="bead-tip">Tryck på en hög för att välja färg och tryck sedan på pinnarna där pärlorna ska sitta. Du kan också dra en pärla från högen. Vill du ta bort en pärla – tryck på <b>Plocka bort</b> och sedan på pärlan. När du sparar kan du välja att stryka plattan så att pärlorna smälter ihop.</p></section>`;

    const plate = app.querySelector(".bead-plate"), cells = [...plate.querySelectorAll("[data-i]")];
    if (!free) drawBeads(app.querySelector(".bead-help canvas"), pattern, mask, n, { cell: Math.max(6, Math.round(120 / n)) });

    const paint = (i) => {
      const el = cells[i], c = board[i], want = free ? null : pattern[i];
      el.className = mask[i] ? "peg" : "nopeg";
      el.style.removeProperty("--c"); el.style.removeProperty("--g");
      if (c) { el.classList.add("bead"); el.style.setProperty("--c", COLOR[c].hex); if (hints && !free && c !== want) el.classList.add("wrong"); }
      else if (hints && want) { el.classList.add("ghost"); el.style.setProperty("--g", COLOR[want].hex); }
    };
    const update = () => {
      const eraseBtn = app.querySelector("[data-erase]");
      eraseBtn.classList.toggle("selected", erasing); eraseBtn.setAttribute("aria-pressed", erasing);
      plate.classList.toggle("erasing", erasing);
      app.querySelectorAll("[data-color]").forEach((b) => b.classList.toggle("selected", !erasing && b.dataset.color === selected));
      app.querySelector("[data-finish]").disabled = done || !board.some(Boolean);
      if (free) return;
      let right = 0;
      const placed = {};
      board.forEach((c, i) => { if (c && c === pattern[i]) { right++; placed[c] = (placed[c] || 0) + 1; } });
      app.querySelector("[data-progress]").textContent = `${right} / ${total}`;
      app.querySelector(".bead-progress i").style.width = `${(right / total) * 100}%`;
      colors.forEach((c) => { const left = need[c] - (placed[c] || 0), el = app.querySelector(`[data-left="${c}"]`); el.textContent = left ? left : "✓"; el.classList.toggle("ok", !left); });
      app.querySelector("[data-hint-label]").textContent = hints ? "Dölj prickar" : "Visa prickar";
      const complete = right === total && board.every((c, i) => !c || c === pattern[i]);
      if (complete && !celebrated && !done) { celebrated = true; later(() => saveDialog({ complete: true }), 350); }
      if (!complete) celebrated = false;
    };
    const place = (i, color) => {
      if (done || !mask[i] || board[i] === color) return;
      board[i] = color; paint(i); dirty = true;
      if (color) cells[i].classList.add("pop");
      update();
    };
    const cellAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest?.("[data-i]"); return el && plate.contains(el) ? +el.dataset.i : -1; };

    // Ett tryck på plattan sätter en pärla i vald färg (eller tar bort en i
    // läget "Plocka bort"). Är ingen färg vald hoppar högarna till som påminnelse.
    const piles = app.querySelector(".bead-piles");
    const nudge = () => { piles.classList.remove("nudge"); void piles.offsetWidth; piles.classList.add("nudge"); };
    plate.addEventListener("pointerdown", (e) => {
      if (done) return;
      e.preventDefault();
      const i = cellAt(e.clientX, e.clientY);
      if (i < 0 || !mask[i]) return;
      if (erasing) { if (board[i]) place(i, null); } else if (selected) place(i, selected); else nudge();
    });

    // Dra en pärla från en hög.
    app.querySelectorAll("[data-color]").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        if (done) return;
        e.preventDefault();
        const id = btn.dataset.color, ghost = document.createElement("span");
        selected = id; erasing = false; update();
        ghost.className = "bead-drag"; ghost.style.setProperty("--c", COLOR[id].hex);
        const move = (ev) => { ghost.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`; plate.querySelector(".drop")?.classList.remove("drop"); const i = cellAt(ev.clientX, ev.clientY); if (i >= 0 && mask[i]) cells[i].classList.add("drop"); };
        move(e); document.body.append(ghost);
        const end = (ev) => {
          removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
          ghost.remove(); plate.querySelector(".drop")?.classList.remove("drop"); update();
          if (ev.type === "pointerup") { const i = cellAt(ev.clientX, ev.clientY); if (i >= 0) place(i, id); }
        };
        addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
      });
      btn.onclick = (e) => e.preventDefault();
    });
    app.querySelector("[data-erase]").onclick = () => { erasing = !erasing; update(); };
    app.querySelector("[data-clear]").onclick = () => { if (done || !board.some(Boolean)) return; if (!confirm("Ta bort alla pärlor från plattan?")) return; board.fill(null); cells.forEach((_, i) => paint(i)); dirty = true; update(); };
    const hintBtn = app.querySelector("[data-hints]");
    if (hintBtn) hintBtn.onclick = () => { hints = !hints; cells.forEach((_, i) => paint(i)); update(); };
    app.querySelector("[data-finish]").onclick = () => saveDialog({});
    const leave = (go) => () => {
      if (!done && dirty && board.some(Boolean)) return saveDialog({ leaving: go });
      clearTimers(); go();
    };
    app.querySelector("[data-home]").onclick = leave(home);
    app.querySelector("[data-back]").onclick = leave(saved ? () => gallery() : renderSetup);

    // Spara – med eller utan strykning.
    const saveDialog = ({ complete = false, leaving = null }) => {
      if (done) return;
      erasing = false; update();
      const modal = document.createElement("div");
      modal.className = "modal";
      const title = complete ? "Snyggt pärlat!" : leaving ? "Spara plattan?" : "Spara plattan";
      const text = complete ? `Alla ${total} pärlor sitter rätt. Vill du stryka plattan så att pärlorna smälter ihop?` : "Stryker du plattan smälter pärlorna ihop och den blir klar. Sparar du utan att stryka kan du pärla vidare sen.";
      modal.innerHTML = `<div><span class="material-symbols-outlined">${complete ? "auto_awesome" : "save"}</span><p>${complete ? "PLATTAN ÄR KLAR" : "MINA PLATTOR"}</p><h2>${title}</h2><p>${text}</p>
        <div class="bead-save-choices"><button class="primary" data-iron><span class="material-symbols-outlined">iron</span> Stryk och spara</button><button class="secondary" data-keep><span class="material-symbols-outlined">save</span> Spara utan att stryka</button>
        <button class="secondary bead-quiet" data-cancel>${leaving ? "Gå utan att spara" : "Pärla vidare"}</button></div><p class="bead-error" aria-live="polite"></p></div>`;
      app.append(modal);
      const failed = () => { modal.querySelector(".bead-error").textContent = "Det gick inte att spara här. Kanske är webbläsarens minne fullt?"; };
      modal.querySelector("[data-cancel]").onclick = () => { modal.remove(); if (leaving) { clearTimers(); leaving(); } };
      modal.querySelector("[data-keep]").onclick = () => {
        if (!store(false)) return failed();
        modal.remove();
        if (leaving) { clearTimers(); leaving(); } else toast("Plattan är sparad");
      };
      modal.querySelector("[data-iron]").onclick = () => { if (!store(true)) return failed(); modal.remove(); iron(); };
    };
    const toast = (text) => {
      const el = document.createElement("p");
      el.className = "bead-toast"; el.setAttribute("role", "status"); el.textContent = text;
      app.querySelector(".bead-shell").append(el);
      later(() => el.remove(), 2200);
    };

    // Stryk plattan: strykjärnet sveper över och pärlorna smälter ihop.
    const iron = () => {
      done = true; update();
      cells.forEach((el) => el.classList.remove("ghost", "wrong"));
      plate.classList.add("ironing");
      later(() => plate.classList.add("ironed"), 900);
      later(() => {
        const modal = document.createElement("div");
        modal.className = "modal";
        modal.innerHTML = `<div><span class="material-symbols-outlined">auto_awesome</span><p>STRUKEN OCH SPARAD</p><h2>Vilken fin platta!</h2><canvas class="bead-result"></canvas><p>Den finns nu bland <b>Mina plattor</b>.</p><button class="secondary" data-save><span class="material-symbols-outlined">download</span> Spara bild</button><button class="secondary" data-mine><span class="material-symbols-outlined">collections</span> Mina plattor</button><button class="primary" data-again>Pärla en ny</button></div>`;
        app.append(modal);
        const result = modal.querySelector(".bead-result");
        drawBeads(result, board, mask, n, { cell: 24, melted: true, background: "#00000000" });
        modal.querySelector("[data-save]").onclick = () => savePng(result, "parlplatta.png");
        modal.querySelector("[data-again]").onclick = () => { clearTimers(); renderSetup(); };
        modal.querySelector("[data-mine]").onclick = () => { clearTimers(); gallery(); };
      }, 1900);
    };

    cells.forEach((_, i) => paint(i));
    update();
  };

  // ---------- Mina plattor ----------
  const thumb = (canvas, r, px = 132) => {
    const mask = makeMask(r.shape, r.size), cell = Math.max(3, Math.floor(px / r.size));
    if (r.done) drawBeads(canvas, decode(r.board), mask, r.size, { cell, melted: true, background: "#00000000" });
    else drawBeads(canvas, decode(r.board), mask, r.size, { cell, under: decode(r.pattern) });
  };
  const status = (r) => {
    if (r.done) return `<em class="done"><span class="material-symbols-outlined">iron</span> Struken</em>`;
    const pattern = decode(r.pattern), board = decode(r.board);
    if (!pattern) return `<em>Ej struken · ${board.filter(Boolean).length} pärlor</em>`;
    return `<em>Ej struken · ${board.filter((c, i) => c && c === pattern[i]).length}/${pattern.filter(Boolean).length}</em>`;
  };

  const gallery = () => {
    clearTimers();
    const list = loadPlates();
    app.innerHTML = `<section class="shell bead-shell"><header><span class="logo material-symbols-outlined">collections</span><div><p>SPARADE</p><h1>Mina plattor</h1></div><button class="icon-btn material-symbols-outlined" data-back aria-label="Tillbaka">arrow_back</button><button class="icon-btn material-symbols-outlined bead-home" data-home aria-label="Till spelhyllan">home</button></header>
    ${list.length ? `<p class="bead-gallery-intro">Tryck på en platta som inte är struken för att pärla vidare, eller på en struken platta för att titta på den.</p>
    <div class="bead-gallery">${list.map((r) => `<article class="bead-card ${r.done ? "is-done" : ""}" data-id="${r.id}"><button type="button" class="bead-card-main" data-open="${r.id}"><canvas></canvas><span><strong>${plateTitle(r)}</strong>${status(r)}</span></button><button type="button" class="bead-card-del material-symbols-outlined" data-del="${r.id}" aria-label="Ta bort">delete</button></article>`).join("")}</div>`
    : `<div class="bead-empty"><span class="material-symbols-outlined">grid_on</span><h2>Inga plattor än</h2><p>Tryck på <b>Spara plattan</b> när du pärlar, så hamnar den här.</p><button class="primary" data-new>Börja pärla</button></div>`}
    </section>`;
    app.querySelector("[data-home]").onclick = home;
    app.querySelector("[data-back]").onclick = renderSetup;
    app.querySelector("[data-new]")?.addEventListener("click", renderSetup);
    list.forEach((r) => thumb(app.querySelector(`[data-id="${r.id}"] canvas`), r));
    app.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => open(list.find((x) => x.id === b.dataset.open)));
    app.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { if (confirm("Ta bort plattan?")) { removePlate(b.dataset.del); gallery(); } });
  };

  const open = (r) => {
    if (!r.done) {
      Object.assign(setup, { motif: r.motif, shape: r.shape, size: r.size });
      return play(decode(r.pattern), r);
    }
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.innerHTML = `<div><p>STRUKEN PLATTA</p><h2>${plateTitle(r)}</h2><canvas class="bead-result"></canvas><button class="secondary" data-save><span class="material-symbols-outlined">download</span> Spara bild</button>${r.motif !== FREE ? `<button class="secondary" data-again>Pärla igen</button>` : ""}<button class="primary" data-close>Stäng</button></div>`;
    app.append(modal);
    const canvas = modal.querySelector("canvas");
    drawBeads(canvas, decode(r.board), makeMask(r.shape, r.size), r.size, { cell: 24, melted: true, background: "#00000000" });
    modal.querySelector("[data-save]").onclick = () => savePng(canvas, "parlplatta.png");
    modal.querySelector("[data-close]").onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    modal.querySelector("[data-again]")?.addEventListener("click", () => { Object.assign(setup, { motif: r.motif, shape: r.shape, size: r.size }); play(decode(r.pattern)); });
  };

  renderSetup();
}
