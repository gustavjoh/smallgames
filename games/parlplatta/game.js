import { PALETTE, COLOR, SHAPES, makeMask, emojiPattern, drawBeads } from "./pixel.js";

const MOTIFS = ["🐱", "🐶", "🦊", "🐸", "🐷", "🐼", "🐙", "🦄", "🐞", "🦋", "🐠", "🐥", "🍓", "🍉", "🍄", "🌻", "🌈", "⭐", "❤️", "🚀", "🚗", "⚽", "🎈", "😀"];
const SIZES = [{ n: 12, name: "Liten", note: "12 × 12" }, { n: 16, name: "Mellan", note: "16 × 16" }, { n: 22, name: "Stor", note: "22 × 22" }];
const FREE = "fri";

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
    app.innerHTML = `<section class="shell bead-shell"><header><span class="logo material-symbols-outlined">grid_on</span><div><p>PYSSEL</p><h1>Pärlplatta</h1></div><button class="icon-btn material-symbols-outlined" data-home aria-label="Till spelhyllan">home</button></header>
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
    app.querySelectorAll("[data-motif]").forEach((b) => b.onclick = () => { setup.motif = b.dataset.motif; app.querySelector("[data-own]").value = ""; mark("[data-motif]", b); preview(); });
    app.querySelectorAll("[data-shape]").forEach((b) => b.onclick = () => { setup.shape = b.dataset.shape; mark("[data-shape]", b); preview(); });
    app.querySelectorAll("[data-size]").forEach((b) => b.onclick = () => { setup.size = +b.dataset.size; mark("[data-size]", b); preview(); });
    const own = app.querySelector("[data-own]");
    own.oninput = () => { const g = firstGrapheme(own.value); if (!g) return; setup.motif = g; mark("[data-motif]", null); preview(); };
    app.querySelector("[data-start]").onclick = () => { const p = currentPattern(); if (p !== undefined) play(p); };
    preview();
  };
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
  const play = (pattern) => {
    clearTimers();
    const n = setup.size, mask = makeMask(setup.shape, n), free = !pattern;
    const board = new Array(n * n).fill(null);
    const need = free ? {} : pattern.reduce((acc, c) => (c && (acc[c] = (acc[c] || 0) + 1), acc), {});
    const colors = free ? PALETTE.map((c) => c.id) : Object.keys(need).sort((a, b) => need[b] - need[a]);
    const total = free ? 0 : pattern.filter(Boolean).length;
    let selected = colors[0], tool = "bead", hints = !free && n <= 16, done = false;

    const pile = (id) => {
      const dots = Array.from({ length: 11 }, (_, k) => { const row = k < 5 ? 0 : k < 9 ? 1 : 2, col = k < 5 ? k : k < 9 ? k - 5 : k - 9, w = [5, 4, 2][row]; return `<i style="left:${(col - (w - 1) / 2) * 15 + 50}%;bottom:${row * 11 + 6}px;--r:${(k * 47) % 40 - 20}deg"></i>`; }).join("");
      return `<button type="button" class="bead-pile" data-color="${id}" style="--c:${COLOR[id].hex}" aria-label="${COLOR[id].name}"><span class="bead-heap">${dots}</span><small>${COLOR[id].name}</small>${free ? "" : `<b data-left="${id}"></b>`}</button>`;
    };
    app.innerHTML = `<section class="shell bead-shell bead-playing"><header><span class="logo material-symbols-outlined">grid_on</span><div><p>${free ? "FRITT PÄRLANDE" : `PÄRLA ${setup.motif}`}</p><h1>Pärlplatta</h1></div><button class="icon-btn material-symbols-outlined" data-back aria-label="Välj ny bild">arrow_back</button><button class="icon-btn material-symbols-outlined bead-home" data-home aria-label="Till spelhyllan">home</button></header>
    <div class="bead-play">
      <div class="bead-board-wrap">
        <div class="bead-status">${free ? `<span>Gör vad du vill! När du är klar – stryk plattan.</span>` : `<span class="bead-progress"><i></i></span><b data-progress></b>`}</div>
        <div class="bead-plate shape-${setup.shape}" style="--n:${n}">${mask.map((m, i) => `<div class="${m ? "peg" : "nopeg"}" data-i="${i}"></div>`).join("")}<span class="bead-iron material-symbols-outlined" aria-hidden="true">iron</span></div>
      </div>
      <aside class="bead-side">
        ${free ? "" : `<div class="bead-help"><canvas aria-label="Hjälpbild"></canvas><div><p>HJÄLPBILD</p><button type="button" class="bead-toggle" data-hints><span class="material-symbols-outlined">visibility</span><span data-hint-label></span></button></div></div>`}
        <div class="bead-tools"><button type="button" data-tool="bead"><span class="material-symbols-outlined">radio_button_checked</span>Pärla</button><button type="button" data-tool="erase"><span class="material-symbols-outlined">ink_eraser</span>Plocka bort</button><button type="button" data-clear aria-label="Töm plattan"><span class="material-symbols-outlined">delete_sweep</span></button></div>
        <div class="bead-piles ${free ? "many" : ""}">${colors.map(pile).join("")}</div>
        ${free ? `<button class="primary bead-finish" data-finish><span class="material-symbols-outlined">iron</span> Stryk plattan</button>` : ""}
      </aside>
    </div>
    <p class="bead-tip">Dra en pärla från en hög till plattan – eller tryck på en färg och sedan på pinnarna. Dra med fingret för att pärla många i rad.</p></section>`;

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
      app.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("selected", b.dataset.tool === tool));
      app.querySelectorAll("[data-color]").forEach((b) => b.classList.toggle("selected", tool === "bead" && b.dataset.color === selected));
      if (free) { app.querySelector("[data-finish]").disabled = !board.some(Boolean); return; }
      let right = 0;
      const placed = {};
      board.forEach((c, i) => { if (c && c === pattern[i]) { right++; placed[c] = (placed[c] || 0) + 1; } });
      app.querySelector("[data-progress]").textContent = `${right} / ${total}`;
      app.querySelector(".bead-progress i").style.width = `${(right / total) * 100}%`;
      colors.forEach((c) => { const left = need[c] - (placed[c] || 0), el = app.querySelector(`[data-left="${c}"]`); el.textContent = left ? left : "✓"; el.classList.toggle("ok", !left); });
      app.querySelector("[data-hint-label]").textContent = hints ? "Dölj prickar" : "Visa prickar";
      if (right === total && board.every((c, i) => !c || c === pattern[i])) finish();
    };
    const place = (i, color) => {
      if (done || !mask[i] || board[i] === color) return;
      board[i] = color; paint(i);
      if (color) { cells[i].classList.add("pop"); }
      update();
    };
    const cellAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest?.("[data-i]"); return el && plate.contains(el) ? +el.dataset.i : -1; };

    // Rita med fingret/musen direkt på plattan.
    let drawing = false, last = -1;
    const stroke = (e) => { const i = cellAt(e.clientX, e.clientY); if (i < 0 || i === last) return; last = i; place(i, tool === "erase" ? null : selected); };
    plate.addEventListener("pointerdown", (e) => { if (done) return; e.preventDefault(); drawing = true; last = -1; plate.setPointerCapture(e.pointerId); stroke(e); });
    plate.addEventListener("pointermove", (e) => { if (drawing) stroke(e); });
    const stop = () => { drawing = false; };
    plate.addEventListener("pointerup", stop); plate.addEventListener("pointercancel", stop);

    // Dra en pärla från en hög.
    app.querySelectorAll("[data-color]").forEach((btn) => {
      btn.addEventListener("pointerdown", (e) => {
        if (done) return;
        e.preventDefault();
        const id = btn.dataset.color, ghost = document.createElement("span");
        selected = id; tool = "bead"; update();
        ghost.className = "bead-drag"; ghost.style.setProperty("--c", COLOR[id].hex);
        const move = (ev) => { ghost.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`; plate.querySelector(".drop")?.classList.remove("drop"); const i = cellAt(ev.clientX, ev.clientY); if (i >= 0 && mask[i]) cells[i].classList.add("drop"); };
        move(e); document.body.append(ghost);
        const end = (ev) => {
          removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
          ghost.remove(); plate.querySelector(".drop")?.classList.remove("drop");
          if (ev.type === "pointerup") { const i = cellAt(ev.clientX, ev.clientY); if (i >= 0) place(i, id); }
        };
        addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
      });
      btn.onclick = (e) => e.preventDefault();
    });
    app.querySelectorAll("[data-tool]").forEach((b) => b.onclick = () => { tool = b.dataset.tool; update(); });
    app.querySelector("[data-clear]").onclick = () => { if (done || !board.some(Boolean)) return; if (!confirm("Ta bort alla pärlor från plattan?")) return; board.fill(null); cells.forEach((_, i) => paint(i)); update(); };
    const hintBtn = app.querySelector("[data-hints]");
    if (hintBtn) hintBtn.onclick = () => { hints = !hints; cells.forEach((_, i) => paint(i)); update(); };
    if (free) app.querySelector("[data-finish]").onclick = () => finish();
    app.querySelector("[data-home]").onclick = home;
    app.querySelector("[data-back]").onclick = () => { clearTimers(); renderSetup(); };

    // Stryk plattan och fira.
    const finish = () => {
      if (done) return; done = true;
      cells.forEach((el) => el.classList.remove("ghost", "wrong"));
      plate.classList.add("ironing");
      later(() => plate.classList.add("ironed"), 900);
      later(() => {
        const modal = document.createElement("div");
        modal.className = "modal";
        modal.innerHTML = `<div><span class="material-symbols-outlined">auto_awesome</span><p>STRUKEN OCH KLAR</p><h2>Snyggt pärlat!</h2><canvas class="bead-result"></canvas><p>${free ? "Vilket konstverk!" : `Du satte alla ${total} pärlor på rätt plats.`}</p><button class="secondary" data-save><span class="material-symbols-outlined">download</span> Spara bild</button><button class="primary" data-again>Pärla igen</button><button class="secondary" data-hub>Till hyllan</button></div>`;
        app.append(modal);
        const result = modal.querySelector(".bead-result");
        drawBeads(result, board, mask, n, { cell: 24, holes: false, background: "#00000000" });
        modal.querySelector("[data-save]").onclick = () => { const a = document.createElement("a"); a.download = "parlplatta.png"; a.href = result.toDataURL("image/png"); a.click(); };
        modal.querySelector("[data-again]").onclick = () => { clearTimers(); renderSetup(); };
        modal.querySelector("[data-hub]").onclick = home;
      }, 1900);
    };

    cells.forEach((_, i) => paint(i));
    update();
  };

  renderSetup();
}
