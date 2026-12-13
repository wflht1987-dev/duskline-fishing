# Duskline

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wflht1987-dev/duskline-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wflht1987-dev/duskline-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) on make.fun.

One lake, three evenings, 1,800 coins. You fish from a dock as afternoon slides
through golden hour and dusk into night, and every cast moves the clock. Hold to
charge the cast — farther throws reach deeper, rarer water — then read the
bobber: small dips are nibbles that scare the fish if you strike, the full
plunge with a splash is the bite. Hook it and the fight is tension: hold to reel
inside the green, release when the fish turns and surges, because holding
through a surge snaps the line and slack lets it spit the hook.

Three spots change what bites (Reed Shallows, Sunken Pines, Moonlit Deep), and
so does the hour: ten species from Glass Minnow to the glowing Aurora Eel rise
at different times, each drawn like itself and recorded in a fish guide with
counts and personal-best weights. The day journal logs every catch with its
time and price — what the day was worth — and selling the creel funds the tackle
shop: rods that cast farther, bait that tilts luck toward rare fish, line that
widens the safe tension band, and a lantern that wakes the night bite. Earn
1,800 coins by the end of day three, then keep fishing. Progress persists in
localStorage; sound is generated WebAudio, no audio files.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Hold SPACE or mouse to charge, release to cast; SPACE/click strikes on the
plunge and holds to reel. `1/2/3` change spot, `L` journal + shop (`S` sells),
`G` fish guide, `H` help, `M` mute. `?seed=N` fixes the lake;
`?shot=cover|fight|catch|log&seed=20261213` stages the screenshot scenes in
`shots.json`. `node test.mjs` plays the real rules headlessly: 70 autopilot
casts, nibble/snap/economy/species/day-cycle checks.

Static and offline: `game/index.html` plus ES modules under `game/src/`, split
by job — `config.js` (spots, clock, tuning), `species.js` (the ten fish and
where they bite), `world.js` (cast, bobber, hook, tension fight, day cycle),
`shop.js` (tackle tiers, ledger, selling), `scene.js` (sky by the clock, lake,
dock, angler, fish art), `panels.js` (HUD, tension bar, catch card, journal +
shop, fish guide), `render.js`, `input.js`, `audio.js`, `shots.js`, `main.js`,
`random.js`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library in `vendor/`.
