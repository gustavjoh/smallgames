// Pärlfärger, plattformer och omvandling från emoji till pärlmönster.

export const PALETTE = [
  { id: "vit", name: "Vit", hex: "#f7f6f1" },
  { id: "ljusgra", name: "Ljusgrå", hex: "#c9cbcf" },
  { id: "gra", name: "Grå", hex: "#8c9096" },
  { id: "morkgra", name: "Mörkgrå", hex: "#4e5258" },
  { id: "svart", name: "Svart", hex: "#1f1f24" },
  { id: "rod", name: "Röd", hex: "#d7263d" },
  { id: "morkrod", name: "Mörkröd", hex: "#8e1b2b" },
  { id: "rosa", name: "Rosa", hex: "#f06fa6" },
  { id: "ljusrosa", name: "Ljusrosa", hex: "#f7b8cf" },
  { id: "hud", name: "Persika", hex: "#f2c9a0" },
  { id: "ljusbrun", name: "Ljusbrun", hex: "#c98f5b" },
  { id: "brun", name: "Brun", hex: "#8a5530" },
  { id: "morkbrun", name: "Mörkbrun", hex: "#4d2e1c" },
  { id: "orange", name: "Orange", hex: "#f2812b" },
  { id: "gul", name: "Gul", hex: "#f9d034" },
  { id: "ljusgul", name: "Ljusgul", hex: "#fbea8c" },
  { id: "ljusgron", name: "Ljusgrön", hex: "#9bd56a" },
  { id: "gron", name: "Grön", hex: "#2fa84f" },
  { id: "morkgron", name: "Mörkgrön", hex: "#1d6b3a" },
  { id: "turkos", name: "Turkos", hex: "#2cc1c0" },
  { id: "ljusbla", name: "Ljusblå", hex: "#8dc8f0" },
  { id: "bla", name: "Blå", hex: "#2f6fd6" },
  { id: "morkbla", name: "Mörkblå", hex: "#1f3478" },
  { id: "ljuslila", name: "Ljuslila", hex: "#c6a6e8" },
  { id: "lila", name: "Lila", hex: "#7e4db8" },
];
export const COLOR = Object.fromEntries(PALETTE.map((c) => [c.id, c]));

export const SHAPES = [
  { id: "square", name: "Fyrkant", icon: "■" },
  { id: "circle", name: "Rund", icon: "●" },
  { id: "heart", name: "Hjärta", icon: "♥" },
  { id: "star", name: "Stjärna", icon: "★" },
  { id: "hex", name: "Sexkant", icon: "⬢" },
];

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toLab = ([r, g, b]) => {
  const lin = (v) => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * .4124 + G * .3576 + B * .1805) / .95047), y = f(R * .2126 + G * .7152 + B * .0722), z = f((R * .0193 + G * .1192 + B * .9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const LAB = Object.fromEntries(PALETTE.map((c) => [c.id, toLab(hexRgb(c.hex))]));
const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const nearest = (lab, ids = PALETTE.map((c) => c.id)) => ids.reduce((best, id) => (dist(lab, LAB[id]) < dist(lab, LAB[best]) ? id : best), ids[0]);

// Är cellen (x, y) en pinne på plattan med formen shape?
export function makeMask(shape, n) {
  const star = [];
  for (let k = 0; k < 10; k++) { const r = k % 2 ? .5 : 1.06, a = -Math.PI / 2 + k * Math.PI / 5; star.push([r * Math.cos(a), r * Math.sin(a) + .08]); }
  const inPoly = (x, y, poly) => { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } return inside; };
  const mask = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = ((x + .5) / n) * 2 - 1, v = ((y + .5) / n) * 2 - 1;
    let ok = true;
    if (shape === "circle") ok = u * u + v * v <= 1.02;
    if (shape === "hex") ok = Math.abs(u) <= .93 && Math.abs(u) * .5 + Math.abs(v) * .866 <= .93;
    if (shape === "star") ok = inPoly(u, v, star);
    if (shape === "heart") { const hx = u * 1.25, hy = -(v * 1.25) + .2, q = hx * hx + hy * hy - 1; ok = q * q * q - hx * hx * hy * hy * hy <= 0; }
    mask.push(ok);
  }
  return mask;
}

// Största fyrkant (i celler) som får plats helt inuti masken.
function innerSquare(mask, n) {
  const sum = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sum[y + 1][x + 1] = (mask[y * n + x] ? 1 : 0) + sum[y][x + 1] + sum[y + 1][x] - sum[y][x];
  for (let k = n; k > 0; k--) {
    let best = null;
    for (let y = 0; y + k <= n; y++) for (let x = 0; x + k <= n; x++) {
      if (sum[y + k][x + k] - sum[y][x + k] - sum[y + k][x] + sum[y][x] !== k * k) continue;
      const off = Math.abs(x + k / 2 - n / 2) + Math.abs(y + k / 2 - n / 2) * .5;
      if (!best || off < best.off) best = { x, y, k, off };
    }
    if (best) return best;
  }
  return { x: 0, y: 0, k: n };
}

// Rita emojin stort, hitta dess kanter och returnera en tät kvadratisk bild.
function renderEmoji(emoji) {
  const size = 320, canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `${size * .7}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.fillText(emoji, size / 2, size / 2 + size * .04);
  const data = ctx.getImageData(0, 0, size, size).data;
  let x0 = size, y0 = size, x1 = -1, y1 = -1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[(y * size + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const side = Math.max(x1 - x0, y1 - y0) + 1, cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2;
  return { canvas, sx: cx - side / 2, sy: cy - side / 2, side };
}

// Gör om en emoji till ett pärlmönster: en lista med färg-id (eller null) per cell.
export function emojiPattern(emoji, shape, n, maxColors = 9) {
  const img = renderEmoji(emoji);
  if (!img) return null;
  const mask = makeMask(shape, n), inner = innerSquare(mask, n);
  // Låt motivet gå lite utanför den inre fyrkanten – kanterna klipps av plattans form.
  const grow = { square: 1, circle: 1.12, hex: 1.12, heart: 1.25, star: 1.3 }[shape] || 1;
  const k0 = Math.min(n, Math.round(inner.k * grow)), mid = (v) => Math.max(0, Math.min(n - k0, Math.round(v + inner.k / 2 - k0 / 2)));
  const box = { x: mid(inner.x), y: mid(inner.y), k: k0 };
  const S = 10, k = box.k, work = document.createElement("canvas");
  work.width = work.height = k * S;
  const wctx = work.getContext("2d", { willReadFrequently: true });
  wctx.imageSmoothingQuality = "high";
  wctx.drawImage(img.canvas, img.sx, img.sy, img.side, img.side, 0, 0, k * S, k * S);
  const px = wctx.getImageData(0, 0, k * S, k * S).data;
  const pattern = new Array(n * n).fill(null), labs = new Array(n * n).fill(null);
  for (let cy = 0; cy < k; cy++) for (let cx = 0; cx < k; cx++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = ((cy * S + y) * k * S + cx * S + x) * 4, al = px[i + 3];
      r += px[i] * al; g += px[i + 1] * al; b += px[i + 2] * al; a += al;
    }
    if (a / (S * S * 255) < .42) continue;
    const idx = (box.y + cy) * n + box.x + cx;
    if (!mask[idx]) continue;
    labs[idx] = toLab([r / a, g / a, b / a]);
    pattern[idx] = nearest(labs[idx]);
  }
  // Färre färger blir lättare att pärla: slå ihop de ovanligaste färgerna.
  for (;;) {
    const counts = {};
    pattern.forEach((c) => { if (c) counts[c] = (counts[c] || 0) + 1; });
    const used = Object.keys(counts).sort((p, q) => counts[p] - counts[q]);
    if (used.length <= 1) break;
    const rare = used[0];
    if (used.length <= maxColors && counts[rare] > 1) break;
    const keep = used.slice(1);
    pattern.forEach((c, i) => { if (c === rare) pattern[i] = nearest(labs[i], keep); });
  }
  return pattern.some(Boolean) ? pattern : null;
}

// Rita ett mönster (eller en platta) som små pärlor på en canvas.
export function drawBeads(canvas, cells, mask, n, { cell = 8, holes = true, background = "#eef2fa", under = null, radius = .47, melted = false } = {}) {
  canvas.width = canvas.height = n * cell;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  mask.forEach((m, i) => { if (m) { ctx.fillStyle = background; ctx.fillRect((i % n) * cell, Math.floor(i / n) * cell, cell, cell); } });
  if (under) {
    ctx.globalAlpha = .28;
    under.forEach((c, i) => { if (c && !cells[i]) { ctx.fillStyle = COLOR[c].hex; ctx.beginPath(); ctx.arc((i % n) * cell + cell / 2, Math.floor(i / n) * cell + cell / 2, cell * .3, 0, Math.PI * 2); ctx.fill(); } });
    ctx.globalAlpha = 1;
  }
  if (melted) { drawMelted(ctx, cells, n, cell); return; }
  cells.forEach((c, i) => {
    const x = (i % n) * cell, y = Math.floor(i / n) * cell;
    if (!c) return;
    ctx.fillStyle = COLOR[c].hex;
    ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, cell * radius, 0, Math.PI * 2); ctx.fill();
    if (holes) { ctx.globalCompositeOperation = "destination-out"; ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, cell * .14, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = "source-over"; }
  });
}


// Strukna pärlor: varje pärla plattas ut och flyter ihop med grannarna,
// hålen krymper till små prickar.
function drawMelted(ctx, cells, n, cell) {
  const at = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? cells[y * n + x] : null);
  const h = cell / 2, w = cell * .42;
  // Varje pärla ritas bara inom sin egen ruta: en rund kärna, och mot varje
  // granne flyter den ut till kanten. Där båda grannarna i ett hörn finns blir
  // hörnet helt fyllt, så pärlorna smälter ihop.
  cells.forEach((c, i) => {
    if (!c) return;
    const x = i % n, y = Math.floor(i / n), cx = x * cell + h, cy = y * cell + h;
    ctx.fillStyle = COLOR[c].hex;
    ctx.beginPath(); ctx.arc(cx, cy, h, 0, Math.PI * 2); ctx.fill();
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      const side = at(x + dx, y), updown = at(x, y + dy), qx = dx > 0 ? cx : cx - h, qy = dy > 0 ? cy : cy - h;
      if (side && updown) { ctx.fillRect(qx, qy, h, h); continue; }
      if (side) ctx.fillRect(qx, dy > 0 ? cy : cy - w, h, w);
      if (updown) ctx.fillRect(dx > 0 ? cx : cx - w, qy, w, h);
    }
  });
  ctx.globalCompositeOperation = "destination-out";
  cells.forEach((c, i) => { if (c) { ctx.beginPath(); ctx.arc((i % n) * cell + h, Math.floor(i / n) * cell + h, cell * .07, 0, Math.PI * 2); ctx.fill(); } });
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#ffffff1f";
  cells.forEach((c, i) => { if (c) { ctx.beginPath(); ctx.arc((i % n) * cell + h * .8, Math.floor(i / n) * cell + h * .8, cell * .2, 0, Math.PI * 2); ctx.fill(); } });
}
