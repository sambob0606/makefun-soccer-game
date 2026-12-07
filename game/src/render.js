// render.js — everything the eye sees on top of the pitch: the scoreboard
// and clock, the title and full-time screens, the goal celebration and the
// confetti the crowd throws when the ball crosses the line.
import { PITCH, drawCrowd, drawGoals, drawPitch } from './pitch.js';
import { drawBall } from './ball.js';
import { drawPlayer, TEAMS } from './players.js';
import { clockText, scoreText } from './match.js';

const confettiRand = (() => {
  let seed = 777;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
})();

const CONFETTI = [];
for (let i = 0; i < 160; i++) {
  CONFETTI.push({
    x: confettiRand() * PITCH.width,
    y: confettiRand() * PITCH.height,
    hue: Math.floor(confettiRand() * 360),
    size: 4 + confettiRand() * 5,
    fall: 40 + confettiRand() * 90,
    sway: confettiRand() * Math.PI * 2,
  });
}

function drawConfetti(ctx, t) {
  for (const c of CONFETTI) {
    const y = (c.y + t * c.fall) % PITCH.height;
    const x = c.x + Math.sin(t * 2 + c.sway) * 18;
    ctx.fillStyle = `hsl(${c.hue} 80% 60%)`;
    ctx.fillRect(x, y, c.size, c.size * 0.6);
  }
}

export function drawScoreboard(ctx, match) {
  const w = 420;
  const h = 54;
  const x = (PITCH.width - w) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(8,20,12,0.85)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Ember side.
  ctx.fillStyle = TEAMS.ember.color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('EMBER FC', x + 78, y + 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(String(match.scoreEmber), x + 78, y + 38);
  // Harbor side.
  ctx.fillStyle = TEAMS.harbor.color;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('HARBOR UTD', x + w - 78, y + 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(String(match.scoreHarbor), x + w - 78, y + 38);
  // Clock in the middle.
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(clockText(match), x + w / 2, y + 20);
  ctx.fillStyle = '#b9d8bf';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(match.state === 'fulltime' ? 'FULL TIME' : '2:00 MATCH', x + w / 2, y + 42);
  void scoreText;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function banner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(8,20,12,0.72)';
  ctx.fillRect(0, 190, PITCH.width, 190);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, PITCH.width / 2, 258);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(sub, PITCH.width / 2, 322);
}

export function drawWorld(ctx, game, t) {
  const { match, ball, ember, harbor, controlled } = game;
  drawCrowd(ctx, match.goalFlash);
  drawPitch(ctx);
  drawGoals(ctx);
  for (const p of ember.players) drawPlayer(ctx, p, p === controlled);
  for (const p of harbor.players) drawPlayer(ctx, p, false);
  drawBall(ctx, ball);
  drawScoreboard(ctx, match);

  if (match.state === 'title') {
    banner(ctx, 'STREET STRIKERS', 'Ember FC vs Harbor United — press Enter or click to kick off');
    ctx.fillStyle = '#d7ecd9';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows to move · X pass · Space shoot · Shift sprint', PITCH.width / 2, 352);
  } else if (match.state === 'kickoff') {
    ctx.fillStyle = 'rgba(8,20,12,0.55)';
    ctx.fillRect(0, 260, PITCH.width, 70);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.message, PITCH.width / 2, 295);
  } else if (match.state === 'goal') {
    drawConfetti(ctx, match.stateTime);
    banner(ctx, 'GOAL!', match.message);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(scoreText(match), PITCH.width / 2, 352);
  } else if (match.state === 'fulltime') {
    banner(ctx, 'FULL TIME', match.message);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Ember FC ${match.scoreEmber} — ${match.scoreHarbor} Harbor United`, PITCH.width / 2, 352);
    ctx.fillStyle = '#d7ecd9';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R to play again', PITCH.width / 2, 382);
  } else if (match.state === 'play' && match.goalFlash > 0.05) {
    drawConfetti(ctx, t);
  }
}
