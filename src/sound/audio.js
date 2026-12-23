// All sound is made on the spot with the Web Audio API. Browsers only allow sound after
// a tap or key press, so nothing exists until unlock() is called from one.
import { settings } from '../ui/settings.js';

let ctx = null, noiseBuf = null, sfxGain = null, musicGain = null, musicBus = null;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Everything goes out through a limiter, so that thunder over a busy bar with both sliders right up is loud, and not a crackle.
    // (It turns everything up a little, by itself, and the 0.77 takes that off again.)
    const out = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -4; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.002; limit.release.value = 0.12;
    out.gain.value = 0.77; out.connect(limit); limit.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.connect(out);
    // The music goes through a compressor (so a busy bar can't get too loud) and picks up a faint echo for a bit of room.
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -18; squash.ratio.value = 4; squash.connect(out);
    musicGain = ctx.createGain(); musicGain.connect(squash);
    musicBus = ctx.createGain(); musicBus.connect(musicGain);
    const echo = ctx.createDelay(0.5), back = ctx.createGain(), wet = ctx.createGain();
    echo.delayTime.value = 0.19; back.gain.value = 0.25; wet.gain.value = 0.2;
    musicBus.connect(echo); echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(musicGain);
    applyVolume();
  } catch (e) { ctx = null; }
}
// The two volume sliders in the options (0 to 10 each).
export function applyVolume() {
  if (!ctx) return;
  sfxGain.gain.value = (settings.sfx ?? 8) / 8;
  musicGain.gain.value = (settings.music ?? 6) / 6;
}
export const audioCtx = () => ctx;
export const musicOut = () => musicBus;

// The two things every noise is made of. A tone: a wave (sine, triangle, square or sawtooth) sliding from one pitch to
// another, dying away; when: how many seconds from now it starts.
export function tone(type, f0, f1, dur, vol, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
}

// A wet little squelch, different every time. vol is lower for the other worms.
export function squelch(vol = 0.2) {
  if (!ctx) return;
  const f = 120 + Math.random() * 260;
  tone('sawtooth', f, f * (0.3 + Math.random() * 1.6), 0.12 + Math.random() * 0.12, vol);
  const t = ctx.currentTime, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 500 + Math.random() * 1500; bp.Q.value = 3;
  g.gain.setValueAtTime(vol * 0.8, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  s.connect(bp).connect(g).connect(sfxGain); s.start(t); s.stop(t + 0.16);
}
export const beep = (high) => tone('square', high ? 880 : 440, high ? 880 : 440, high ? 0.5 : 0.18, 0.12);
export const lapJingle = () => [660, 880, 1100].forEach((f, i) => tone('square', f, f, 0.1, 0.1, i * 0.09));
export const finishJingle = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, 0.16, 0.12, i * 0.13));

// And a burst of noise, with the top (lowpass), the bottom (highpass) or both (bandpass) taken off it: thuds, splashes and the like.
export function burst(freq, dur, vol, type = 'lowpass', when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; // (looped: some of these outlast the recording)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(sfxGain); s.start(t); s.stop(t + dur + 0.02);
}
export const itemJingle = () => [988, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.07, 0.09, i * 0.06));
export const hit = (vol = 0.2) => { burst(900, 0.18, vol); tone('square', 300, 90, 0.2, vol * 0.5); };
export const zap = () => { tone('sawtooth', 1800, 80, 0.5, 0.14); burst(4000, 0.3, 0.12, 'highpass'); };
export const fallWhistle = (vol = 0.1) => tone('sine', 900, 120, 0.9, vol);
export const hurt = (vol = 0.12) => tone('square', 700 + Math.random() * 300, 380, 0.13, vol);
export const stomp = (vol = 0.3) => { burst(220, 0.45, vol); tone('sine', 90, 35, 0.4, vol); };
export const squash = () => tone('sawtooth', 500, 60, 0.35, 0.16);
// The frog's tongue: a wet slap, and a slurp.
export const slurp = (vol = 0.14) => { burst(1600, 0.08, vol); tone('sine', 240, 980, 0.28, vol * 0.8, 0.05); };
export const caw = () => [0, 0.22].forEach((w) => tone('sawtooth', 1100, 620, 0.16, 0.12, w));
export const gulp = () => { tone('sine', 260, 90, 0.25, 0.2); tone('sine', 180, 320, 0.15, 0.15, 0.28); };
// How an event starts: its few notes, or, if it has something better, whatever that does (looks/events).
export const sting = (notes = []) => (typeof notes === 'function' ? notes(tone, burst) : notes.forEach((f, i) => tone('square', f, f, 0.16, 0.1, i * 0.14)));

// Menu noises: moving between things, choosing one, going back, and a slider's click.
export function ui(kind) {
  if (kind === 'move') tone('square', 660, 660, 0.04, 0.06);
  else if (kind === 'select') { tone('square', 880, 880, 0.06, 0.08); tone('square', 1320, 1320, 0.09, 0.08, 0.06); }
  else if (kind === 'back') { tone('square', 520, 520, 0.06, 0.07); tone('square', 330, 330, 0.09, 0.07, 0.06); }
  else if (kind === 'tick') tone('square', 990, 990, 0.025, 0.05);
}
export const sizzle = (vol = 0.12) => burst(5000, 0.7, vol, 'highpass');
export const splash = (vol = 0.15) => { burst(1400, 0.5, vol, 'bandpass'); tone('sine', 500, 180, 0.3, vol * 0.5); };
// The wolf's howl (or, back: true, a whimper as the curse lifts), its bite with the victim's yelp, and the hand's three pats after.
export function howl(back) {
  if (back) { tone('sine', 620, 300, 0.7, 0.12); return; }
  tone('sine', 300, 760, 0.7, 0.16); tone('sine', 760, 700, 0.9, 0.16, 0.7); tone('sine', 700, 380, 0.5, 0.12, 1.6);
}
export function bite(vol = 0.15) {
  // A snarl, the snap of jaws, something wet, and a yelp; then, once the hand has come, its three pats.
  tone('sawtooth', 240, 80, 0.34, vol); tone('sawtooth', 247, 86, 0.34, vol * 0.7);
  burst(1800, 0.07, vol * 1.2, 'highpass'); burst(420, 0.32, vol * 1.1);
  tone('sine', 140, 50, 0.3, vol * 0.9, 0.05);
  tone('square', 1100, 480, 0.24, vol * 0.6, 0.14);
  for (const w of [3.1, 3.65, 4.2]) tone('sine', 190, 120, 0.09, vol * 0.5, w);
}
// Stuck in glue; whirled up by the tornado; the ground shaking.
export const glued = (vol = 0.12) => { burst(400, 0.25, vol); tone('sine', 180, 110, 0.25, vol * 0.7); };
export const twirl = (vol = 0.14) => { burst(900, 1.2, vol, 'bandpass'); tone('sine', 300, 900, 1.1, vol * 0.5); };
export const rumble = (vol = 0.25) => { burst(140, 0.8, vol); tone('sawtooth', 55, 38, 0.8, vol * 0.6); };
// A bubble bursting, and a hailstone landing.
export const pop = (vol = 0.14) => { tone('square', 1500, 300, 0.07, vol); burst(3000, 0.06, vol, 'highpass'); };
export const hailHit = () => burst(2600, 0.07, 0.05, 'bandpass');
// The knife coming down; a cash register; and the monkey.
export const chop = () => { burst(1800, 0.09, 0.22, 'highpass'); tone('square', 180, 70, 0.14, 0.16, 0.02); };
// A chain going on: links rattling, and the lock.
export const clank = () => { for (let i = 0; i < 5; i++) tone('square', 2200 + (i % 2) * 700, 1800, 0.04, 0.07, i * 0.06); tone('triangle', 520, 180, 0.18, 0.2, 0.34); burst(3000, 0.08, 0.12, 'highpass', 0.34); };
// One letter of a worm talking: a short note in its voice. v: { wave, pitch, spread, slide, growl }; code: the letter,
// which decides how far from the voice's pitch this note is (the same letter always sounds the same).
export function blip(v, code) {
  const k = ((code * 2654435761) >>> 0) / 4294967296, f = v.pitch * (1 + v.spread * (k * 2 - 1)), len = Math.min(0.11, 1.6 / v.rate);
  tone(v.wave, f, f * v.slide, len, 0.1);
  if (v.growl) tone('square', f * 0.5 * 1.03, f * 0.5 * v.slide, len, 0.07);
}
// A hiccup.
export const hic = (vol = 0.1) => tone('sine', 380, 1100, 0.07, vol);
// A mutation taking: a rising computer warble.
export const mutate = () => { for (let i = 0; i < 6; i++) tone('square', 300 + i * 140, 360 + i * 140, 0.06, 0.07, i * 0.055); tone('sawtooth', 90, 180, 0.4, 0.08); };
// A jab from a syringe; and a glass tank bursting.
export const jab = () => { tone('sine', 1500, 700, 0.12, 0.12); tone('square', 300, 520, 0.2, 0.06, 0.08); };
export const smash = () => { burst(5200, 0.35, 0.22, 'highpass'); burst(1200, 0.18, 0.2); for (let i = 0; i < 6; i++) tone('triangle', 2600 + i * 420, 1800, 0.07, 0.06, 0.03 + i * 0.04); };
export const kaching = () => { tone('square', 1319, 1319, 0.06, 0.12); tone('square', 1976, 1976, 0.3, 0.12, 0.07); burst(6000, 0.2, 0.06, 'highpass'); };
export const ook = (vol = 0.12) => { tone('square', 520, 760, 0.08, vol); tone('square', 520, 820, 0.08, vol, 0.11); tone('square', 900, 600, 0.12, vol, 0.22); };
