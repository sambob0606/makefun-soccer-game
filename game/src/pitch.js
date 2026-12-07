// pitch.js — the ground, its markings, the goals and the crowd around it.
// Everything here is drawn fresh every frame from the same constants, so a
// screenshot always shows the same pitch.
export const PITCH = {
  width: 960,
  height: 600,
  // Playable area inside the touchlines.
  left: 70,
  right: 890,
  top: 60,
  bottom: 540,
  goalWidth: 110,
  goalDepth: 26,
};

const STRIPES = 12;

// A tiny deterministic pseudo-random generator so the crowd dots and the
// grass blades never change between runs or screenshots.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const crowdRand = mulberry32(20261207);
const CROWD = [];
for (let i = 0; i < 420; i++) {
  CROWD.push({
    x: crowdRand() * PITCH.width,
    y: crowdRand() < 0.5 ? 8 + crowdRand() * 34 : 556 + crowdRand() * 34,
    hue: Math.floor(crowdRand() * 360),
    r: 2 + crowdRand() * 2.4,
    excited: crowdRand(),
  });
}

export function drawCrowd(ctx, excitement) {
  for (const fan of CROWD) {
    const bounce = excitement > 0 ? Math.sin(Date.now() / 90 + fan.x) * 3 * excitement * fan.excited : 0;
    ctx.fillStyle = `hsl(${fan.hue} 65% ${excitement > 0.4 ? 62 : 48}%)`;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + bounce, fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand rails.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 46); ctx.lineTo(PITCH.width, 46);
  ctx.moveTo(0, 554); ctx.lineTo(PITCH.width, 554);
  ctx.stroke();
}

export function drawPitch(ctx) {
  const { left, right, top, bottom } = PITCH;
  // Mowed stripes.
  const stripeW = (right - left) / STRIPES;
  for (let i = 0; i < STRIPES; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(left + i * stripeW, top, stripeW + 1, bottom - top);
  }
  // Touchlines and halfway line.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.beginPath();
  ctx.moveTo((left + right) / 2, top);
  ctx.lineTo((left + right) / 2, bottom);
  ctx.stroke();
  // Centre circle and spot.
  ctx.beginPath();
  ctx.arc((left + right) / 2, (top + bottom) / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc((left + right) / 2, (top + bottom) / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas and six-yard boxes, both ends.
  for (const side of [1, -1]) {
    const x = side === 1 ? left : right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(x, (top + bottom) / 2 - 110, dir * 120, 220);
    ctx.strokeRect(x, (top + bottom) / 2 - 58, dir * 48, 116);
    ctx.beginPath();
    ctx.arc(x + dir * 84, (top + bottom) / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(x, side === 1 ? top : top, 14, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, bottom, 14, -Math.PI / 2, 0);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const { left, right, top, bottom, goalWidth, goalDepth } = PITCH;
  const cy = (top + bottom) / 2;
  for (const side of [1, -1]) {
    const x = side === 1 ? left : right;
    const gx = side === 1 ? x - goalDepth : x;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(gx, cy - goalWidth / 2, goalDepth, goalWidth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(30,60,40,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalDepth / 5) * i, cy - goalWidth / 2);
      ctx.lineTo(gx + (goalDepth / 5) * i, cy + goalWidth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - goalWidth / 2 + (goalWidth / 9) * i);
      ctx.lineTo(gx + goalDepth, cy - goalWidth / 2 + (goalWidth / 9) * i);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 3, cy - goalWidth / 2 - 3, 6, 6);
    ctx.fillRect(x - 3, cy + goalWidth / 2 - 3, 6, 6);
  }
}

// Where a goal mouth sits, for the ball and the match logic.
export function goalMouth(side) {
  const { left, right, top, bottom, goalWidth } = PITCH;
  return {
    x: side === 1 ? left : right,
    top: (top + bottom) / 2 - goalWidth / 2,
    bottom: (top + bottom) / 2 + goalWidth / 2,
  };
}
