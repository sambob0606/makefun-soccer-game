// match.js — the match itself: its states, its clock, its score, and what a
// goal does to the crowd. A match is 2 minutes of play; the clock only runs
// while the ball is live.
import { PITCH } from './pitch.js';

export const MATCH_LENGTH_SEC = 120;

export function makeMatch() {
  return {
    state: 'title', // title | kickoff | play | goal | fulltime
    scoreEmber: 0,
    scoreHarbor: 0,
    clock: MATCH_LENGTH_SEC,
    stateTime: 0,
    lastScorer: null, // 'ember' | 'harbor' | null
    goalFlash: 0,
    message: '',
  };
}

export function startMatch(match) {
  match.state = 'kickoff';
  match.stateTime = 0;
  match.scoreEmber = 0;
  match.scoreHarbor = 0;
  match.clock = MATCH_LENGTH_SEC;
  match.lastScorer = null;
  match.goalFlash = 0;
  match.message = 'Kick off!';
}

export function resetPositions(ember, harbor, ball, scorerSide) {
  // After a goal the conceding team kicks off; at the start Ember does.
  for (const team of [ember, harbor]) {
    for (const p of team.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0; p.vy = 0;
    }
  }
  ball.x = (PITCH.left + PITCH.right) / 2;
  ball.y = (PITCH.top + PITCH.bottom) / 2;
  ball.vx = 0; ball.vy = 0; ball.lift = 0;
  void scorerSide;
}

export function updateMatch(match, dt, onGoal) {
  match.stateTime += dt;
  if (match.state === 'play') {
    match.clock = Math.max(0, match.clock - dt);
    if (match.clock <= 0) {
      match.state = 'fulltime';
      match.stateTime = 0;
      match.message = match.scoreEmber === match.scoreHarbor
        ? 'Full time — all square!'
        : match.scoreEmber > match.scoreHarbor
          ? 'Full time — Ember FC win it!'
          : 'Full time — Harbor United win it!';
      return 'fulltime';
    }
  }
  if (match.state === 'kickoff' && match.stateTime > 0.9) {
    match.state = 'play';
    match.stateTime = 0;
  }
  if (match.state === 'goal' && match.stateTime > 2.6) {
    match.state = 'kickoff';
    match.stateTime = 0;
    onGoal();
  }
  if (match.goalFlash > 0) match.goalFlash = Math.max(0, match.goalFlash - dt * 0.5);
  return null;
}

export function registerGoal(match, side) {
  // side 'goal-left' means the ball crossed Ember's goal line: Harbor score.
  const scorer = side === 'goal-left' ? 'harbor' : 'ember';
  if (scorer === 'ember') match.scoreEmber += 1;
  else match.scoreHarbor += 1;
  match.lastScorer = scorer;
  match.state = 'goal';
  match.stateTime = 0;
  match.goalFlash = 1;
  match.message = scorer === 'ember' ? 'GOAL! Ember FC score!' : 'GOAL! Harbor United score!';
  return scorer;
}

export function clockText(match) {
  const total = Math.ceil(match.clock);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function scoreText(match) {
  return `${match.scoreEmber} - ${match.scoreHarbor}`;
}
