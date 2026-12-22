# RIBBONFUEL — Your Drift Is Both Your Fuel and Your Weapon · 24×9×8 = 1,728 Races

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Ldz177/makefun-best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Ldz177/makefun-best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**The hook:** drifting paints a glowing ribbon on the road behind your kart. That ribbon is
**both your boost fuel** — drive over your own ribbon next lap to charge the RIBBONFUEL meter —
**and your weapon** — any rival who crosses it spins out. Rivals paint ribbons too, so the
track slowly turns into a glowing minefield of everyone's best corners. Release a charged
drift to spend the fuel as boost.

**The content:** 24 procedural circuits × 9 sky/weather moods (Sunrise GP, Neon Night, Aurora
Ice, Volcano Ash…) × 8 kart builds (Comet, Viper, Phantom, Marshmallow…) = **1,728 races**.
Every circuit is generated from a seed and machine-validated before it can be raced: closed
loop, bounded curvature, ordered checkpoints, and a simulated AI lap that must finish
(24/24 pass, AI laps 17.8–31.8s). The track-select screen shows the validated count live.

## How to play

- **Menu:** ←→↑↓ or click to pick a circuit, **A/D** sky mood, **Q/E** kart build, **Enter** to race.
- **Drive:** ↑/W gas, ↓/S brake, ←→ steer (mouse click uses your item).
- **Drift:** hold **Space/Shift + steer** — you paint ribbon and charge fuel; **release** to boost.
- **Items:** drive through a `?` box row, press **E** — Rocket Boost, Bubble Shield, Slick Bomb
  (paints a wide ribbon trap), Ribbon Magnet (fuel to 100%), Star Surge.
- 3 laps vs 7 rubber-banding AI rivals, live standings, minimap, lap/position/speed HUD,
  countdown start, results screen with cup points, then Enter for the next race.
- **P** pause, **R** restart, **M** mute. Sound is synthesized with WebAudio — no audio files.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Static files only (`game/index.html` + ES modules), no network, no external assets, all art
drawn with canvas paths at runtime. Deterministic screenshot scenes: `?shot=drift|grid|night|finish&seed=1`
(see `shots.json`). Build the make.fun dossier with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

<sub>Entered on [make.fun](https://make.fun/?ref=Ldz177&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
