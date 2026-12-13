# Dawnwater Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ArtoClank/fishing-game-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ArtoClank/fishing-game-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One lake, one day, eight kinds of fish. Dawnwater Angler is a complete
browser fishing game: pick a spot (Willow Dock, Reed Beds, Deep Channel),
aim with the mouse, charge and release to cast onto a feeding ring, read
the bobber — nibbles lie, the plunge is real — then fight the fish on a
tension meter, easing off when it runs. Every catch lands in the log and
the creel; sell the day's fish at the tackle shed and upgrade rod, line
and bait, each of which changes how you fish. Dawn and dusk bite best,
species keep their own hours and haunts, and the day ends at last light
with a summary of what it was worth.

## Play

Serve `game/` with any static file server and open `index.html`
(no network, no build step, no assets — art and sound are generated in
code). Keyboard and mouse: hold SPACE/mouse to charge a cast, release to
throw, strike on the plunge, hold to reel. Keys 1–3 change spot,
B opens the shop, M mutes, P pauses to the title card. A strike in the
first blink of the bobber's plunge is a perfect hook: calmer tension,
shorter fight.

## Structure

- `game/src/main.js` — state, frame loop, input, line/bobber/fight drawing
- `game/src/world.js` — dawn-to-dusk sky and water, spot scenery, the angler
- `game/src/species.js` — eight species, when/where they feed, fish drawing
- `game/src/fishing.js` — cast, bite, hook and tension-fight state machine
- `game/src/shop.js` — gear tiers and tackle-shed transactions
- `game/src/hud.js` — clock bar, catch log panel, meters, cards, shop, summary
- `game/src/audio.js` — synthesised WebAudio sound, no audio files
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`

Screenshots in `screenshots/` are real renders of the game in a browser
(`?shot=cover|bite|caught|shop&seed=7` stages those moments).

## Entry

Built for the make.fun `best-fishing-game-20261213-1200` bounty
("Make the best fishing game"). Original names, art and sound throughout.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
