[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Kopler12/sunny-plot-garden/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Kopler12/sunny-plot-garden/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# 🌻 Sunny Plot — a pocket gardening game

Plant seeds, water them every day, harvest at the peak, and sell your crops
across four seasons. A complete original gardening game that runs offline in
a desktop browser from static files — no build step, no network requests.

## How to play

- **Plant:** pick a seed in the Seed Pouch (keys `1`–`6`), click an empty plot.
- **Water:** grab the watering can (`Q`) and click a planted plot. Crops only
  grow on watered days — rain waters the whole garden for free.
- **Harvest:** pick up the basket (`E`) and click a `READY!` crop.
- **Sell:** press **SELL ALL** in the Harvest Basket panel, or buy more seeds
  with the `+` button on any seed row.
- **End the day:** press **END DAY** or `Space`. The season changes every 7
  days; each season makes two crops grow twice as fast, and winter slows
  almost everything down — except the Moon Pumpkin.
- **Clear:** the shovel (`R`) removes a withered or unwanted plant.

## The garden

- **4 beds × 6 plots**, each with its own soil moisture (💧 drops), growth
  stage (sprout → bush → bloom → ripe) and wither timer — leave a crop dry
  for two days and it withers.
- **6 original crops:** Ruby Tomato, Golden Carrot, Emerald Lettuce,
  Starberry, Sunpetal and Moon Pumpkin, each with its own grow time, price
  and season bonus — the real choice is what to plant now versus what the
  season rewards.
- **Season calendar** across the top bar: 28 day-cells, four seasons, the
  current day highlighted, plus the weather (sunny / cloudy / rainy).
- **Goal:** reach 500 coins and become a Master Gardener. Sounds are
  synthesised live with WebAudio — no audio files.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshots are staged deterministically with `?shot=cover|plant|harvest|season`
(see `game/src/shots.js` and `shots.json`); every screenshot is a real render
of this game's own code.

## Layout

- `game/index.html` + `game/style.css` — page chrome and canvas
- `game/src/config.js` — crops, seasons, tuning
- `game/src/world.js` — garden state and the rules of growing
- `game/src/input.js` — mouse/keyboard and hit areas
- `game/src/render.js` — every pixel: beds, plants, panels, calendar
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — game loop and wiring
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed. Built for the make.fun best gardening game bounty.
