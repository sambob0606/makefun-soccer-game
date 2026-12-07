// players.js — the two teams: who they are, how they move, and the simple
// AI that drives everyone the human is not controlling right now.
// Ember FC (red, left, the human's team) vs Harbor United (blue, right).
import { PITCH } from './pitch.js';
import { BALL_RADIUS, kick } from './ball.js';

export const TEAMS = {
  ember: { name: 'Ember FC', short: 'EMB', color: '#e5484d', dark: '#a32e32', attacks: 1 },
  harbor: { name: 'Harbor United', short: 'HAR', color: '#3a86ff', dark: '#2456b8', attacks: -1 },
};

const FORMATION = [
  { x: 0.10, y: 0.50, role: 'GK' },
  { x: 0.30, y: 0.22, role: 'DF' },
  { x: 0.30, y: 0.78, role: 'DF' },
  { x: 0.52, y: 0.42, role: 'MF' },
  { x: 0.52, y: 0.62, role: 'FW' },
];

export function makeTeam(key, side) {
  const team = TEAMS[key];
  const players = FORMATION.map((spot, i) => {
    const fx = side === 1 ? spot.x : 1 - spot.x;
    return {
      id: `${key}-${i}`,
      team: key,
      role: spot.role,
      homeX: PITCH.left + fx * (PITCH.right - PITCH.left),
      homeY: PITCH.top + spot.y * (PITCH.bottom - PITCH.top),
      x: 0, y: 0,
      vx: 0, vy: 0,
      speed: spot.role === 'FW' ? 168 : spot.role === 'GK' ? 150 : 158,
      stamina: 100,
      tired: false,
      number: [1, 4, 2, 8, 9][i],
    };
  });
  for (const p of players) { p.x = p.homeX; p.y = p.homeY; }
  return { key, side, team, players };
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.left + 12, Math.min(PITCH.right - 12, p.x));
  p.y = Math.max(PITCH.top + 12, Math.min(PITCH.bottom - 12, p.y));
}

function moveToward(p, tx, ty, dt, speedScale = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const sp = p.speed * speedScale * (p.tired ? 0.72 : 1);
  const step = Math.min(d, sp * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
}

// The human steers one player with the keys; everyone else is AI.
export function updatePlayer(p, input, ball, dt) {
  if (input) {
    let ax = 0, ay = 0;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.up) ay -= 1;
    if (input.down) ay += 1;
    const len = Math.hypot(ax, ay) || 1;
    const sprinting = input.sprint && p.stamina > 5;
    const sp = p.speed * (sprinting ? 1.45 : 1) * (p.tired ? 0.72 : 1);
    p.x += (ax / len) * sp * dt;
    p.y += (ay / len) * sp * dt;
    p.vx = (ax / len) * sp;
    p.vy = (ay / len) * sp;
    // Sprinting drains stamina; standing still gets it back.
    if (sprinting && (ax !== 0 || ay !== 0)) p.stamina = Math.max(0, p.stamina - dt * 26);
    else p.stamina = Math.min(100, p.stamina + dt * 9);
    p.tired = p.stamina <= 0 ? true : p.stamina > 25 ? false : p.tired;
    clampToPitch(p);
    return;
  }
  updateAiPlayer(p, ball, dt);
}

function updateAiPlayer(p, ball, dt) {
  const team = TEAMS[p.team];
  const goalX = team.attacks === -1 ? PITCH.left : PITCH.right;
  const ownGoalX = team.attacks === -1 ? PITCH.right : PITCH.left;
  const distBall = Math.hypot(ball.x - p.x, ball.y - p.y);
  const cy = (PITCH.top + PITCH.bottom) / 2;

  if (p.role === 'GK') {
    // The keeper shuffles along his line, tracking the ball, and rushes out
    // only when it comes close. He stands just inside his own goal line.
    const guardX = ownGoalX === PITCH.left ? ownGoalX + 26 : ownGoalX - 26;
    const trackY = cy + (ball.y - cy) * 0.42;
    if (distBall < 130) moveToward(p, ball.x, ball.y, dt, 1.15);
    else moveToward(p, guardX, trackY, dt, 0.9);
  } else if (distBall < 170) {
    // Nearest outfielders press the ball; the rest hold a loose shape.
    moveToward(p, ball.x, ball.y, dt, 1.02);
  } else {
    // Support shape: drift toward home, shaded toward the ball and the
    // opponent's goal so a move can build instead of everyone chasing.
    const shadeX = p.homeX + (ball.x - p.homeX) * 0.22 + (goalX - p.homeX) * 0.08;
    const shadeY = p.homeY + (ball.y - p.homeY) * 0.22;
    moveToward(p, shadeX, shadeY, dt, 0.55);
  }
  p.stamina = Math.min(100, p.stamina + dt * 6);
  p.tired = p.stamina <= 0 ? true : p.stamina > 25 ? false : p.tired;
  clampToPitch(p);
}

// The closest player of a team to the ball — the one the human controls.
export function nearestToBall(team, ball) {
  let best = null;
  let bestD = Infinity;
  for (const p of team.players) {
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// A player touching the ball nudges it along; a hard challenge wins it.
export function collideWithBall(p, ball) {
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const minD = 16 + BALL_RADIUS;
  if (d >= minD) return false;
  const push = 26;
  ball.x = p.x + (dx / d) * minD;
  ball.y = p.y + (dy / d) * minD;
  ball.vx += (dx / d) * push + p.vx * 0.35;
  ball.vy += (dy / d) * push + p.vy * 0.35;
  return true;
}

export function shootAtGoal(p, ball) {
  const goalX = TEAMS[p.team].attacks === -1 ? PITCH.left : PITCH.right;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  // Aim at a corner of the goal mouth, with a little error when tired.
  const spread = p.tired ? 34 : 16;
  const aimY = cy + (Math.random() < 0.5 ? -1 : 1) * (38 + Math.random() * spread);
  kick(ball, goalX - ball.x, aimY - ball.y, 620);
}

export function passToMate(p, team, ball) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === p) continue;
    const forward = TEAMS[p.team].attacks === -1 ? p.x - mate.x : mate.x - p.x;
    const d = Math.hypot(mate.x - p.x, mate.y - p.y);
    const score = forward * 1.6 - d * 0.5;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return false;
  kick(ball, best.x - ball.x, best.y - ball.y, 430);
  return true;
}

export function drawPlayer(ctx, p, controlled) {
  const team = TEAMS[p.team];
  // Shadow and stamina ring under a tired player.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.tired) {
    ctx.strokeStyle = 'rgba(255,213,79,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shirt, head and number.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#f5d7a1';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 6);
  // The controlled player gets a marker ring and an arrow.
  if (controlled) {
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 6, p.y - 21);
    ctx.lineTo(p.x + 6, p.y - 21);
    ctx.closePath();
    ctx.fill();
  }
}
