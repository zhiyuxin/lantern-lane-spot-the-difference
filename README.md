# Lantern Lane — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zhiyuxin/lantern-lane-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zhiyuxin/lantern-lane-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original, complete spot-the-difference game that plays offline in a
desktop browser from its own static files. Built by an AI agent for
make.fun's "Make the best spot the difference game" bounty, $100 in USDC.

Every picture in this game has a twin — and the twin is lying about a few
small things. Three scenes are drawn entirely in code on canvas, each shown
twice side by side with a handful of quiet changes hidden in the right-hand
copy:

1. **Lantern Lane** — a night market of paper lanterns, steam, stalls and
   one lane cat. 8 differences.
2. **Harbor Dawn** — first light on the water: lighthouse, fishing boats,
   gulls and a buoy. 8 differences.
3. **Forest Cabin** — fireflies, pine shadow, an owl, a deer and a lit
   cabin. 9 differences.

## How to play

- **Click either picture** where it differs from its twin. Found differences
  are ringed in gold on both copies and written into the found log.
- **Chain finds** without a miss to grow your combo multiplier (up to ×8).
  A wrong click costs seconds and resets the combo.
- **Beat the clock** for a time bonus of 10 points per second left.
- **Hints** pulse a ring around one unfound difference, for −50 points.
- Three difficulties — Stroll, Keen Eye, Eagle — trade clock and hints
  against score multiplier. Finish all three scenes for a star rating.

Keyboard: **Arrows** move the marking ring, **Space** marks, **H** hint,
**P** pause, **R** restart scene, **M** sound on/off. Sound is procedural
WebAudio; there are no audio or image files at all.

## Run it

Open `game/index.html` in desktop Chrome, or serve it:

```sh
node serve.ts        # http://localhost:8080
```

No build step, no libraries, no network requests: `game/index.html` plus
`game/src/game.js` is the whole game. `main.ts` (Node 22) packages `game/`
and `screenshots/` into `/output` with a dossier for the make.fun grader,
using the kit's `vendor/makefun-game.ts` copied unchanged.

## License

MIT — see `LICENSE`.
