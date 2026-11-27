# Gobble, Gobble, Gone

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/2780qq/gobble-gobble-gone/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/2780qq/gobble-gobble-gone/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A Thanksgiving escape: the farmer is behind you with a cleaver, the ovens are up ahead, and the
kitchen door is three stages away. Jump the knives, clear the ovens, dash when the bar is full.

Entered in make.fun's [best turkey escape game](https://make.fun/bounty/turkey-run-game-01) bounty.

## Play it

```sh
cd app && python3 -m http.server 8080
```

| Key | Does |
|---|---|
| Space / W / ↑ | jump, and again in the air |
| Shift / S / ↓ | slide under a low knife |
| D / → | dash, once the bar refills |
| R | run again after being caught or escaping |

## How it is built

Plain ES modules, no library, no image files, no audio files: the sound is a small synth.

- `app/src/config.js` — the screen, the autumn palette, the three stages and the tuning
- `app/src/run.js` — the run's state and every rule over it: jumps, dashes, hazards, the farmer
- `app/src/draw.js` — the farm, the kitchen, the turkey, the farmer, the HUD and the two end screens
- `app/src/main.js` — the page, the keys, the loop and the synth

`main.ts` copies `app/` and `screenshots/` to `/output` and writes `dossier.json`.

## Licence

MIT
