# The Ninth Lantern

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xfari/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0xfari/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder in vanilla JavaScript. You are the keeper
of the ninth lantern, climbing a drowned lighthouse one landing at a time.
Chart a branching route of battles, elites, rests, shops, and mysteries;
draft a deck of ember-lit pages; read every enemy's intent before it lands;
and face the Unlit King at the top. Death is permanent, every run is seeded,
and no two climbs draft the same deck.

## What's inside

- **Branching map** — 8 landings of 3 rooms each (battle / elite / rest /
  shop / mystery) converging on a boss fight, with route planning that
  actually matters: detour for relics and healing, or race the King lean.
- **Turn-based card combat** — 5-card hands, 3 Flame a turn, draw / discard /
  exhaust piles with counters, Block, and seven statuses (Strength,
  Dexterity, Exposed, Dimmed, Smolder, Thorns, Regen). Enemies telegraph
  exact intents: attack numbers, Block, buffs, and hexes.
- **Deckbuilding** — 34 distinct cards across starter/common/uncommon/rare,
  draft 1 of 3 after every victory, card upgrades, a shop that sells cards
  and relics and burns pages out of your deck, 9 passive relics, and
  choice-driven mystery events.
- **A full bestiary** — 6 regular enemies, 2 elites, and the Unlit King,
  each with its own move pattern, plus victory/defeat screens with scoring.
- **Polish** — procedural card/enemy art (CSS + inline SVG, no assets),
  floating damage numbers, screen shake, synthesized WebAudio cues with a
  mute toggle, keyboard play (1–5 cards, E end turn, H help), and seeded
  runs (`?seed=YOURSEED` replays a run exactly).

## Run it

No build step, no dependencies, no network requests — everything under
`game/` is static and offline.

```sh
node serve.ts --port 8123
# then open http://localhost:8123/
```

Or serve the `game/` folder with any static file server and open
`index.html` in a desktop browser.

Screenshot scenes (deterministic): `?shot=play&seed=1`,
`?shot=map&seed=1`, `?shot=reward&seed=1`, `?shot=boss&seed=1`.

## Layout

- `game/index.html`, `game/style.css` — shell and presentation.
- `game/src/cards.js`, `enemies.js`, `relics.js`, `events.js` — game data.
- `game/src/combat.js` — the turn engine (pure state, no DOM).
- `game/src/map.js`, `state.js`, `random.js` — chart, run state, seeded RNG.
- `game/src/render.js`, `input.js`, `audio.js`, `shots.js`, `main.js` —
  screens, keyboard, sound, screenshot scenes, and the conductor.
- `main.ts` — copies `game/` + `screenshots/` to the output directory and
  writes `dossier.json` for the make.fun harness.
- `screenshots/` — captures of the game; the first by name is the cover.

## License

MIT — see [LICENSE](LICENSE).
