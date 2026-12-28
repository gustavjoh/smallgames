const WORDS = [
  ["⛵", "BÅT"], ["☀️", "SOL"], ["🚗", "BIL"], ["🐭", "MUS"], ["🦊", "RÄV"], ["🏠", "HUS"], ["🚂", "TÅG"], ["🥚", "ÄGG"], ["👁️", "ÖGA"], ["👂", "ÖRA"], ["🧀", "OST"], ["🐑", "FÅR"], ["🐍", "ORM"], ["🌹", "ROS"],
  ["🐱", "KATT"], ["🐟", "FISK"], ["🐶", "HUND"], ["🌙", "MÅNE"], ["🐷", "GRIS"], ["🚌", "BUSS"], ["⚽", "BOLL"], ["🌳", "TRÄD"], ["✋", "HAND"], ["👃", "NÄSA"], ["🐔", "HÖNA"], ["🛏️", "SÄNG"], ["🪑", "STOL"], ["🦆", "ANKA"],
  ["🍌", "BANAN"], ["🍎", "ÄPPLE"], ["🐸", "GRODA"], ["🚀", "RAKET"], ["🐻", "BJÖRN"], ["🦁", "LEJON"], ["🍐", "PÄRON"], ["🥕", "MOROT"], ["👑", "KRONA"], ["🦉", "UGGLA"], ["🦋", "FJÄRIL"], ["🎈", "BALLONG"], ["⭐", "STJÄRNA"],
];
const LETTERS = "ABDEFGHIJKLMNOPRSTUVYÅÄÖ".split("");
const SPAWN_MS = 650, GROUND = 18, GAP = 6;
const random = (items) => items[Math.floor(Math.random() * items.length)];
function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

export function letterRainGame(app, hub) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let emoji = "", word = "", position = 0, done = 0, columns = 5;
  let queue = [], fallen = [], recent = [];
  let frame, lastTime = 0, spawnIn = 0, idle = 0;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const stop = () => { cancelAnimationFrame(frame); timers.forEach(clearTimeout); timers.clear(); };

  app.innerHTML = `<section class="shell rain-shell"><header><span class="logo material-symbols-outlined">rainy</span><div><p>ORDLEK</p><h1>Bokstavsregn</h1></div><button class="icon-btn material-symbols-outlined" data-home aria-label="Till spelhyllan">home</button></header><section class="rain-game"><div class="rain-top"><div class="rain-emoji" aria-hidden="true"></div><div class="rain-slots" aria-label="Ordet som ska stavas"></div><p class="rain-count" aria-label="Klarade ord">⭐ <b>0</b></p></div><div class="rain-sky"><div class="rain-clouds" aria-hidden="true"><i>☁️</i><i>☁️</i><i>☁️</i></div><div class="rain-letters"></div><div class="rain-ground" aria-hidden="true"></div></div><p class="rain-help">Tryck på bokstäverna i rätt ordning</p><p class="sr-only" aria-live="polite"></p></section></section>`;
  const $ = (selector) => app.querySelector(selector);
  const game = $(".rain-game"), sky = $(".rain-sky"), layer = $(".rain-letters"), slots = $(".rain-slots"), live = $("[aria-live]");
  $("[data-home]").onclick = () => { stop(); hub(); };

  // Korta ord och få extrabokstäver först, sedan lite svårare.
  const pickWord = () => {
    const longest = done < 4 ? 3 : done < 9 ? 4 : 7;
    const choices = WORDS.filter(([, w]) => w.length <= longest && !recent.includes(w));
    [emoji, word] = random(choices);
    recent = [...recent, word].slice(-8);
  };
  const nextRound = () => {
    pickWord();
    position = 0; idle = 0; spawnIn = 0; fallen = [];
    const extras = shuffle(LETTERS.filter((letter) => !word.includes(letter))).slice(0, Math.min(5, 2 + Math.floor(done / 4)));
    queue = shuffle([...word, ...extras]);
    columns = sky.clientWidth < 480 ? 5 : 7;
    layer.replaceChildren();
    game.classList.remove("rain-complete");
    $(".rain-emoji").textContent = emoji;
    slots.innerHTML = [...word].map(() => "<span></span>").join("");
    slots.style.setProperty("--n", word.length);
    slots.children[0].classList.add("current");
  };

  const spawn = () => {
    const heights = Array.from({ length: columns }, (_, col) => fallen.filter((item) => item.col === col).length);
    const lowest = Math.min(...heights);
    const col = random(heights.flatMap((height, index) => height === lowest ? [index] : []));
    const letter = queue.shift(), el = document.createElement("button");
    el.className = "rain-letter"; el.type = "button";
    el.setAttribute("aria-label", `Bokstaven ${letter}`);
    el.innerHTML = `<span>${letter}</span>`;
    const item = { letter, col, el, y: null, landed: false, busy: false };
    // Bokstaven rör sig, så reagera direkt när fingret nuddar den. Click finns kvar för tangentbord.
    el.addEventListener("pointerdown", (e) => { if (e.button === 0) choose(item); });
    el.addEventListener("click", (e) => { if (e.detail === 0) choose(item); });
    fallen.push(item); layer.append(el);
  };

  const tick = (time) => {
    const dt = Math.min(50, time - (lastTime || time)) / 1000; lastTime = time;
    spawnIn -= dt * 1000;
    if (queue.length && spawnIn <= 0) { spawn(); spawnIn = SPAWN_MS; }
    const cell = sky.clientWidth / columns, size = Math.min(cell - GAP, 74), speed = sky.clientHeight * .42;
    const floors = Array(columns).fill(sky.clientHeight - GROUND - size);
    layer.style.setProperty("--size", `${size}px`);
    fallen.forEach((item) => {
      const floor = floors[item.col];
      if (item.y === null) item.y = calm ? floor : -size;
      item.y = Math.min(floor, item.y + speed * dt);
      const landed = item.y >= floor;
      if (landed !== item.landed) { item.landed = landed; item.el.classList.toggle("landed", landed); }
      item.el.style.transform = `translate(${item.col * cell + (cell - size) / 2}px,${item.y}px)`;
      floors[item.col] = item.y - size - GAP;
    });
    // Tipsa om nästa bokstav när barnet väntat en stund och allt har landat.
    if (position < word.length && !queue.length && fallen.every((item) => item.landed)) {
      idle += dt;
      if (idle > 6 && !layer.querySelector(".hint")) fallen.find((item) => item.letter === word[position])?.el.classList.add("hint");
    }
    frame = requestAnimationFrame(tick);
  };

  const choose = (item) => {
    if (item.busy || position >= word.length) return;
    item.busy = true; idle = 0;
    layer.querySelector(".hint")?.classList.remove("hint");
    if (item.letter !== word[position]) {
      item.el.classList.add("wrong"); live.textContent = "Prova en annan bokstav.";
      later(() => { item.el.classList.remove("wrong"); item.busy = false; }, 600);
      return;
    }
    const slot = slots.children[position], from = item.el.getBoundingClientRect(), to = slot.getBoundingClientRect();
    position++;
    const complete = position === word.length;
    slot.classList.remove("current");
    slots.children[position]?.classList.add("current");
    fallen = fallen.filter((other) => other !== item);
    item.el.remove();
    live.textContent = item.letter;

    const flyer = document.createElement("span");
    flyer.className = "rain-flyer"; flyer.textContent = item.letter;
    flyer.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    flyer.style.setProperty("--x", `${to.left + to.width / 2 - from.left - from.width / 2}px`);
    flyer.style.setProperty("--y", `${to.top + to.height / 2 - from.top - from.height / 2}px`);
    game.append(flyer);
    later(() => { flyer.remove(); slot.textContent = item.letter; slot.classList.add("filled"); if (complete) celebrate(); }, calm ? 0 : 420);
  };

  const celebrate = () => {
    done++; queue = [];
    $(".rain-count b").textContent = done;
    live.textContent = `Bra! ${word}`;
    game.classList.add("rain-complete");
    later(nextRound, 2000);
  };

  nextRound();
  frame = requestAnimationFrame(tick);
}
