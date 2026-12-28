# Smallgames

En samling små spel som kör direkt i webbläsaren. Ingen installation, server
eller byggmiljö krävs för att spela.

## Spela

[Öppna Smallgames](https://gustavjoh.github.io/smallgames/)

## Innehåll

- Memory – hitta flest par.
- Stavning – stava enkla svenska emoji-ord för 3–6 år.
- Räkna – räkna emojier och välj rätt siffra.
- Tärning – kasta 1–5 tärningar och sortera dem i ordning.
- Pomperipossa – kom ihåg emojierna och gissa vilken som trollats bort.
- Skuggor – se en skugga och välj vilken emoji den tillhör.
- Pärlplatta – dra pärlor från färghögar till en platta (fyrkant, rund, hjärta, stjärna, sexkant) och pärla en emoji som gjorts om till pixlar, eller pärla fritt. Plattor kan sparas under Mina plattor, med eller utan strykning så att pärlorna smälter ihop.
- Bokstavsregn – bokstäver faller från himlen; tryck på dem i rätt ordning så att emojins ord bildas.

- `index.html` – spelhyllan
- `app.js` – navigation mellan spelen
- `styles.css` – gemensam design
- `games/` – ett spel per mapp

För att lägga till ett nytt spel skapas en ny mapp i `games/` med dess HTML-
rendering och logik. Lägg sedan till spelets kort i `app.js`.

GitHub Pages publicerar filerna direkt från `main`.
