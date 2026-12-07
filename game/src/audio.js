// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network. The context is created on the first user gesture, never before,
// so a headless screenshot run stays silent and never throws.
let ctx = null;
let crowdGain = null;

export function ensureAudio() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(ctx.destination);
    startCrowdBed();
    return true;
  } catch {
    return false;
  }
}

// A soft looping crowd bed: filtered noise, quiet until a goal lifts it.
function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 480;
  filter.Q.value = 0.6;
  const bed = ctx.createGain();
  bed.gain.value = 0.05;
  src.connect(filter).connect(bed).connect(crowdGain);
  src.start();
}

function blip(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch { /* sound is decoration; never break the game */ }
}

export function playKick(power) {
  blip(150 + power * 0.1, 0.09, 'triangle', 0.25, 60);
}

export function playPass() {
  blip(420, 0.07, 'sine', 0.18, 620);
}

export function playWhistle(long) {
  if (!ctx) return;
  blip(2350, long ? 0.9 : 0.35, 'square', 0.06);
  setTimeout(() => blip(2350, long ? 0.9 : 0.35, 'square', 0.06), long ? 120 : 0);
}

export function playGoalCheer() {
  if (!ctx || !crowdGain) return;
  try {
    crowdGain.gain.cancelScheduledValues(ctx.currentTime);
    crowdGain.gain.setValueAtTime(0.9, ctx.currentTime);
    crowdGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2.8);
  } catch { /* ignore */ }
  blip(523, 0.4, 'sine', 0.2, 784);
  setTimeout(() => blip(659, 0.4, 'sine', 0.2, 880), 140);
  setTimeout(() => blip(784, 0.6, 'sine', 0.22, 1046), 280);
}
