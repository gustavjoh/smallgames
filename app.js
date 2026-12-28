import { memoryGame } from "./games/memory/game.js";
import { spellingGame } from "./games/stavning/game.js";
import { countGame } from "./games/rakna/game.js";
import { diceGame } from "./games/tarning/game.js";
import { pomperipossaGame } from "./games/pomperipossa/game.js";
import { shadowGame } from "./games/skuggor/game.js";
import { beadGame } from "./games/parlplatta/game.js";
import { letterRainGame } from "./games/bokstavsregn/game.js";
import { installBanner } from "./install.js";

const app = document.querySelector("#app");

// iPad/iPhone zoomar in vid dubbeltryck. Stoppa det andra trycket i ett snabbt
// dubbeltryck, men låt knappar ändå få sitt klick så att snabba tryck fungerar.
let lastTap = 0;
document.addEventListener("touchend", (e) => {
  const now = Date.now(), quick = now - lastTap < 350;
  lastTap = now;
  if (!quick || e.touches.length || e.changedTouches.length !== 1) return;
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  e.preventDefault();
  e.target.closest("button, a, label, summary, [role='button']")?.click();
}, { passive: false });

function hub() {
  app.innerHTML = `
    <section class="shell"><header><span class="logo material-symbols-outlined">sports_esports</span><div><p>VÄLJ ETT SPEL</p><h1>Smallgames</h1></div></header>
    <div class="intro"><span class="material-symbols-outlined">celebration</span><h2>Små spel, stor spelglädje.</h2><p>Välj en favorit och börja spela direkt. Fler spel dyker upp här allt eftersom.</p></div>
    <div class="library"><article class="game-tile"><i>🧠</i><div><h2>Memory</h2><p>Hitta par snabbast och samla flest poäng.</p></div><button data-game="memory"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile spelling-tile"><i>✏️</i><div><h2>Stavning</h2><p>Se emojin och bygg ordet bokstav för bokstav.</p></div><button data-game="spelling"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile count-tile"><i>🔢</i><div><h2>Räkna</h2><p>Räkna emojier och välj rätt siffra.</p></div><button data-game="count"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile dice-tile"><i>🎲</i><div><h2>Tärning</h2><p>Kasta 1–5 tärningar och sortera dem i ordning.</p></div><button data-game="dice"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile pomp-tile"><i>🪄</i><div><h2>Pomperipossa</h2><p>Se emojierna försvinna – gissa vilken som saknas.</p></div><button data-game="pomp"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile shadow-tile"><i>🌑</i><div><h2>Skuggor</h2><p>Titta på skuggan och hitta vem den tillhör.</p></div><button data-game="shadow"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile bead-tile"><i>🟠</i><div><h2>Pärlplatta</h2><p>Dra pärlor från högarna och pärla en emoji.</p></div><button data-game="beads"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article>
    <article class="game-tile rain-tile"><i>🌧️</i><div><h2>Bokstavsregn</h2><p>Bokstäver faller från himlen – tryck så att ordet bildas.</p></div><button data-game="rain"><span class="material-symbols-outlined">play_arrow</span>Spela</button></article></div></section>`;
  installBanner(app.querySelector(".shell"));
  app.querySelector("[data-game='memory']").addEventListener("click", () => memoryGame(app, hub));
  app.querySelector("[data-game='spelling']").addEventListener("click", () => spellingGame(app, hub));
  app.querySelector("[data-game='count']").addEventListener("click", () => countGame(app, hub));
  app.querySelector("[data-game='dice']").addEventListener("click", () => diceGame(app, hub));
  app.querySelector("[data-game='shadow']").addEventListener("click", () => shadowGame(app, hub));
  app.querySelector("[data-game='beads']").addEventListener("click", () => beadGame(app, hub));
  app.querySelector("[data-game='rain']").addEventListener("click", () => letterRainGame(app, hub));
  app.querySelector("[data-game='pomp']").addEventListener("click", () => pomperipossaGame(app, hub));
}

hub();
