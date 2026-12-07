// main.js — the bootstrap: input, the game loop, and the rules that tie the
// modules together. One frame: read the keys, move the players, move the
// ball, let the match decide what happens next, draw it all.
import { PITCH } from './pitch.js';
import { makeBall, updateBall, kick } from './ball.js';
import { makeTeam, nearestToBall, updatePlayer, collideWithBall, shootAtGoal, passToMate } from './players.js';
import { makeMatch, startMatch, resetPositions, updateMatch, registerGoal } from './match.js';
import { drawWorld } from './render.js';
import { ensureAudio, playKick, playPass, playWhistle, playGoalCheer } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  match: makeMatch(),
  ball: makeBall(),
  ember: makeTeam('ember', 1),
  harbor: makeTeam('harbor', -1),
  controlled: null,
  shotMode: null,
};
game.controlled = game.ember.players[3];

// ---- input: keyboard and mouse -------------------------------------------
const keys = new Set();
const input = { left: false, right: false, up: false, down: false, sprint: false };

function syncInput() {
  input.left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
  input.right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
  input.up = keys.has('ArrowUp') || keys.has('w') || keys.has('W');
  input.down = keys.has('ArrowDown') || keys.has('s') || keys.has('S');
  input.sprint = keys.has('Shift');
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  ensureAudio();
  keys.add(e.key);
  syncInput();
  if (e.key === 'Enter' && game.match.state === 'title') {
    startMatch(game.match);
    resetPositions(game.ember, game.harbor, game.ball);
    playWhistle(false);
  }
  if ((e.key === 'r' || e.key === 'R') && game.match.state === 'fulltime') {
    startMatch(game.match);
    resetPositions(game.ember, game.harbor, game.ball);
    playWhistle(false);
  }
  // X passes to the best-placed mate; Space shoots at goal.
  if ((e.key === 'x' || e.key === 'X') && game.match.state === 'play') tryPass();
  if (e.key === ' ' && game.match.state === 'play') tryShoot();
});
window.addEventListener('keyup', (e) => { keys.delete(e.key); syncInput(); });

canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * PITCH.width;
  const my = ((e.clientY - rect.top) / rect.height) * PITCH.height;
  if (game.match.state === 'title') {
    startMatch(game.match);
    resetPositions(game.ember, game.harbor, game.ball);
    playWhistle(false);
    return;
  }
  if (game.match.state !== 'play') return;
  // Clicking the pitch shoots the ball toward the mouse.
  const p = game.controlled;
  const d = Math.hypot(game.ball.x - p.x, game.ball.y - p.y);
  if (d < 60) {
    kick(game.ball, mx - game.ball.x, my - game.ball.y, 560);
    playKick(560);
  }
});

function nearBall() {
  const p = game.controlled;
  return Math.hypot(game.ball.x - p.x, game.ball.y - p.y) < 46;
}

function tryPass() {
  if (!nearBall()) return;
  if (passToMate(game.controlled, game.ember, game.ball)) playPass();
}

function tryShoot() {
  if (!nearBall()) return;
  shootAtGoal(game.controlled, game.ball);
  playKick(620);
}

// ---- the loop ------------------------------------------------------------
let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  const match = game.match;

  if (game.shotMode) {
    // Screenshot mode: hold the preset state still so the capture is stable.
    drawWorld(ctx, game, elapsed);
    requestAnimationFrame(frame);
    return;
  }

  if (match.state === 'play') {
    // The human always controls Ember's nearest player to the ball.
    game.controlled = nearestToBall(game.ember, game.ball);
    updatePlayer(game.controlled, input, game.ball, dt);
    for (const p of game.ember.players) {
      if (p !== game.controlled) updatePlayer(p, null, game.ball, dt);
    }
    for (const p of game.harbor.players) updatePlayer(p, null, game.ball, dt);
    // Harbor's nearest player shoots when close enough, passes otherwise.
    const har = nearestToBall(game.harbor, game.ball);
    const harD = Math.hypot(game.ball.x - har.x, game.ball.y - har.y);
    if (harD < 40) {
      const goalX = PITCH.left;
      const distGoal = Math.hypot(game.ball.x - goalX, game.ball.y - 300);
      if (distGoal < 260 && Math.random() < dt * 2.2) shootAtGoal(har, game.ball);
      else if (Math.random() < dt * 0.9) passToMate(har, game.harbor, game.ball);
    }
    for (const p of [...game.ember.players, ...game.harbor.players]) collideWithBall(p, game.ball);
    const goal = updateBall(game.ball, dt);
    if (goal) {
      const scorer = registerGoal(match, goal);
      playGoalCheer();
      playWhistle(true);
      void scorer;
    }
  }
  const ended = updateMatch(match, dt, () => resetPositions(game.ember, game.harbor, game.ball));
  if (ended === 'fulltime') playWhistle(true);

  drawWorld(ctx, game, elapsed);
  requestAnimationFrame(frame);
}

// Screenshot presets (?shot=start|play|goal|end) freeze the game for capture.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shotMode = shot;
  applyShot(game, shot);
}

drawWorld(ctx, game, 0);
requestAnimationFrame(frame);
