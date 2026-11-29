# ember-clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Radenlingga/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Radenlingga/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash is an original two-player fighting game: Kira the Ember Fox against Bram the Stone Warden, duelling on a dusk shrine stage. Two players share one keyboard, with separate control schemes, health and energy bars, rounds and a 60-second timer, light and heavy attacks, blocks, jumps, meter-powered special projectiles, hitstop, particles, screen shake, synthesized sound, a menu, a how-to screen, a result screen, and a VS CPU mode for one player.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network request: every file the game loads sits under `game/`.

## Controls

Player 1 (Kira): A/D move, W jump, S block, F light, G heavy, H special (full meter).
Player 2 (Bram): Arrow keys move and jump, Down block, comma light, period heavy, slash special (full meter).
Mouse: click the menu buttons, rematch, or back to the menu. Enter starts a 2-player match, C starts VS CPU.

## Files

- `game/index.html` — the page, a 1280x720 canvas
- `game/style.css` — page styling
- `game/src/game.js` — match state machine, main loop, screenshot scenes
- `game/src/config.js` — arena, timing, controls, attack data, fighter stats
- `game/src/fighters.js` — fighter state and procedural vector sprites
- `game/src/combat.js` — attacks, hits, blocks, projectiles, knockback
- `game/src/ai.js` — the CPU opponent
- `game/src/fx.js` — particles, floating text, shake, flashes
- `game/src/audio.js` — synthesized sound effects and music (WebAudio, no files)
- `game/src/input.js` — keyboard and mouse input, two players on one keyboard
- `game/src/render.js` — stage, HUD, menus, banners
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game running in a browser

---

<sub>Entered on [make.fun](https://make.fun/?ref=5stmzyrm&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
