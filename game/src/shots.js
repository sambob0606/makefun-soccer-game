// shots.js — the screenshot presets. A screenshot is a real render of the
// game's own code: the ?shot= parameter only picks a deterministic game
// state (positions, score, clock) and freezes the clock, so the frame the
// browser captures is exactly what a player would see mid-match.
import { PITCH } from './pitch.js';

export function applyShot(game, shot) {
  const { match, ball, ember, harbor } = game;
  const midX = (PITCH.left + PITCH.right) / 2;
  const midY = (PITCH.top + PITCH.bottom) / 2;

  if (shot === 'start') {
    match.state = 'title';
    match.stateTime = 0;
    match.scoreEmber = 0;
    match.scoreHarbor = 0;
    match.clock = 120;
    ball.x = midX; ball.y = midY; ball.vx = 0; ball.vy = 0; ball.lift = 0;
    return;
  }
  if (shot === 'play') {
    match.state = 'play';
    match.stateTime = 0;
    match.scoreEmber = 1;
    match.scoreHarbor = 0;
    match.clock = 83; // 01:23 left, second half of a lively match.
    // A move building down the right: Ember's forward has the ball.
    const fwd = ember.players[4];
    fwd.x = 640; fwd.y = 300;
    ball.x = 668; ball.y = 292; ball.vx = 60; ball.vy = -20; ball.lift = 0.15;
    harbor.players[1].x = 700; harbor.players[1].y = 260;
    harbor.players[3].x = 690; harbor.players[3].y = 340;
    harbor.players[0].x = 852; harbor.players[0].y = 330;
    ember.players[3].x = 560; ember.players[3].y = 380;
    game.controlled = fwd;
    return;
  }
  if (shot === 'goal') {
    match.state = 'goal';
    match.stateTime = 0.8;
    match.scoreEmber = 2;
    match.scoreHarbor = 1;
    match.clock = 41;
    match.lastScorer = 'ember';
    match.goalFlash = 1;
    match.message = 'GOAL! Ember FC score!';
    ball.x = PITCH.right - 4; ball.y = midY - 12; ball.vx = 0; ball.vy = 0; ball.lift = 0.4;
    ember.players[4].x = 700; ember.players[4].y = midY - 40;
    harbor.players[0].x = 856; harbor.players[0].y = midY + 30;
    game.controlled = ember.players[4];
    return;
  }
  if (shot === 'end') {
    match.state = 'fulltime';
    match.stateTime = 0;
    match.scoreEmber = 3;
    match.scoreHarbor = 2;
    match.clock = 0;
    match.message = 'Full time — Ember FC win it!';
    ball.x = midX; ball.y = midY; ball.vx = 0; ball.vy = 0; ball.lift = 0;
    game.controlled = ember.players[3];
    return;
  }
}
