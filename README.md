# mf-fishing-1214

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/chillboy67/mf-fishing-1214/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/chillboy67/mf-fishing-1214/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Lanternwater — a day on the dock.** A complete original fishing game that
plays offline in a desktop browser from its own static files: pick a spot
(reed shallows, open water, or the deep channel), charge the cast into a
golden feeding ring, strike the instant the bobber plunges, then read the
fish — hold to reel, ease off when it surges, or the line snaps. Land it in
the creel, sell the catch at the tackle shop, upgrade rod, line, creel,
lantern and bait, and close each day with the market cart and a species log
of all ten fish, from pale minnows at dawn to the lantern koi and the
moonmoth fish that rise at dusk. Sky, water, weather and light change with
the hour; every sound is synthesised with WebAudio; no network requests, no
external assets, all art drawn in canvas.

## Run it

```sh
# play: serve the game folder and open it in a desktop browser
python3 -m http.server 8080 --directory game
# then visit http://localhost:8080

# hand-in build: copies game/ + screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: ◀ ▶ choose spot · hold/release SPACE or mouse to cast, strike and
reel · Q cycle bait · B tackle shop & catch log · S sell creel · P pause ·
M mute.

Source layout: `game/index.html` plus one job per file under `game/src/` —
`species.js` (the ten fish and where/when they bite), `sound.js` (WebAudio
synth), `fishpaint.js` (drawing each species), `scene.js` (sky, water, dock,
angler), `play.js` (the day loop and cast states), `render.js` (HUD, shop,
catch card, ledger), `main.js` (boot). `?shot=1..4` stages the four moments
in `screenshots/`, which are real browser renders of this code.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
