[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/sambob0606/makefun-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/sambob0606/makefun-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

# Street Strikers

A complete, original 2D soccer game that plays offline in a desktop browser
from its own static files. Built for the
[make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).

**Ember FC vs Harbor United**, 5-a-side, 2-minute matches. You control the
Ember player nearest the ball; everyone else is driven by a small AI that
presses, holds shape, passes forward and shoots when it smells a goal.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no dependencies.

- **WASD / arrow keys** — move
- **X** — pass to the best-placed mate
- **Space** — shoot at goal
- **Shift** — sprint (drains stamina; a tired player is slower and less accurate)
- **Click the pitch** — shoot toward the mouse
- **Enter** — kick off · **R** — play again after full time

## What is in the game

- A marked pitch with penalty areas, centre circle, corner arcs, two goals
  with nets, and a crowd that bounces when a goal goes in
- A scoreboard and a match clock; the match can end (full-time screen with
  the result and a restart)
- Ball physics: friction, lift on a hard shot, bounces off the touchlines,
  goal-mouth detection
- Passing, pressing, shooting and stamina that reward building a move
  instead of chasing the ball
- Synthesized sound (WebAudio, no audio files): kicks, passes, whistles and
  a goal cheer with a rising crowd bed
- Confetti and a GOAL! banner when the ball crosses the line

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, stdlib only)
- `game/index.html` + `game/style.css` — page shell
- `game/src/main.js` — bootstrap, input, game loop
- `game/src/pitch.js` — pitch, goals, crowd
- `game/src/ball.js` — ball physics
- `game/src/players.js` — teams, movement, AI, passing and shooting
- `game/src/match.js` — clock, score, match states
- `game/src/render.js` — scoreboard, banners, confetti
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — deterministic screenshot states (`?shot=start|play|goal|end`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
