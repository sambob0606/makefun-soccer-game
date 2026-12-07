// ball.js — the ball: its motion, friction, bounces and what a kick does.
// The ball never leaves the pitch by itself: touchlines bounce it back
// softly (street rules, no throw-ins), the goal mouths swallow it.
import { PITCH, goalMouth } from './pitch.js';

export const BALL_RADIUS = 9;

export function makeBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    vx: 0,
    vy: 0,
    // How high the ball is off the ground, 0..1, for a shot that rises.
    lift: 0,
    spin: 0,
  };
}

export function kick(ball, dx, dy, power) {
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * power;
  ball.vy = (dy / len) * power;
  ball.lift = Math.min(1, power / 900);
  ball.spin = (Math.random() - 0.5) * 0.02;
}

export function updateBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Rolling friction; a lifted ball keeps more of its speed.
  const friction = ball.lift > 0.05 ? 0.995 : 0.965;
  ball.vx *= Math.pow(friction, dt * 60);
  ball.vy *= Math.pow(friction, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }
  if (ball.lift > 0) ball.lift = Math.max(0, ball.lift - dt * 0.9);
  ball.spin += dt * 2;

  // Top and bottom touchlines bounce the ball back.
  if (ball.y - BALL_RADIUS < PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y + BALL_RADIUS > PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  // Behind the goals the ball bounces off the back wall, except through a
  // goal mouth, where it is a goal and the match logic takes over.
  const leftMouth = goalMouth(1);
  const rightMouth = goalMouth(-1);
  if (ball.x - BALL_RADIUS < PITCH.left) {
    if (ball.y > leftMouth.top && ball.y < leftMouth.bottom) return 'goal-left';
    ball.x = PITCH.left + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x + BALL_RADIUS > PITCH.right) {
    if (ball.y > rightMouth.top && ball.y < rightMouth.bottom) return 'goal-right';
    ball.x = PITCH.right - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  return null;
}

export function drawBall(ctx, ball) {
  const shadowScale = 1 - ball.lift * 0.45;
  const liftPx = ball.lift * 26;
  // Shadow stays on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS * 0.8, BALL_RADIUS * shadowScale, BALL_RADIUS * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted off the ground when it rises.
  const bx = ball.x;
  const by = ball.y - liftPx;
  const r = BALL_RADIUS * (1 + ball.lift * 0.12);
  ctx.fillStyle = '#f8f8f2';
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Spinning pentagon patches so the ball reads at speed.
  ctx.fillStyle = '#222';
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(ball.spin);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
