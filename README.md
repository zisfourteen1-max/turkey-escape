# Gobble Dash — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zisfourteen1-max/turkey-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zisfourteen1-max/turkey-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original turkey escape game for make.fun's `turkey-run-game-01` bounty.
Thanksgiving is coming: the farmer has the oven hot and the carving knife sharp.
Run 1500 m through the farmyard, the barn and the kitchen, and make it to the
forest before he catches you.

## How to play

- **Space / W / ↑ or click** — jump (over fences, hay bales, crates, ovens)
- **↓ / S** — slide under a high thrown knife
- **Shift** — dash (drains stamina, puts distance on the farmer)
- **H** — hide in a nearby haystack (the farmer runs past)
- **← → / A D** — lean forward or back
- **P** — pause, **M** — mute, **R** — run again after an end screen

Corn slows the farmer down, a golden feather is worth +50, a heart restores a
life. The farmer throws carving knives as he closes in; hit an obstacle or a
knife and you lose a life and he gains ground. Lose all 3 lives, or let the
pursuit meter fill, and you're caught. Reach 1500 m and you escape to the forest.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — no build step, no network requests. All art is drawn on
canvas and all sound is synthesised with the Web Audio API.

## Layout

- `game/` — the playable game (`index.html` + `src/`: config, random, input,
  audio, world, render, shots, main)
- `screenshots/` — real renders of the game's own code (title, farmyard run,
  kitchen run, escaped end screen)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=hzxjewxt&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
