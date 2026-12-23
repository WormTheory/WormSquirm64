// All sound is made on the spot with the Web Audio API. Browsers only allow sound after
// a tap or key press, so nothing exists until unlock() is called from one.
import { settings } from './settings.js';

let ctx = null, noiseBuf = null, sfxGain = null, musicGain = null, musicBus = null;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    sfxGain = ctx.createGain(); sfxGain.connect(ctx.destination);
    // The music goes through a compressor (so a busy bar can't get too loud) and picks up a faint echo for a bit of room.
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -18; squash.ratio.value = 4; squash.connect(ctx.destination);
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

function tone(type, f0, f1, dur, vol, when = 0) {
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

// A burst of filtered noise: thuds, splashes and the like.
function burst(freq, dur, vol, type = 'lowpass') {
  if (!ctx) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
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
export const eventSting = (kind) => ({ rain: [392, 330, 262], heat: [523, 554, 587], bird: [880, 660, 880], stomp: [196, 147, 98], moon: [220, 208, 147, 139],
  twister: [330, 392, 330, 392], quake: [98, 92, 98, 87], frost: [1047, 988, 880, 784],
  hail: [784, 784, 659, 784], dizzy: [523, 370, 523, 370],
  split: [330, 330, 247], check: [784, 988, 1175, 1568], brand: [440, 415, 392, 370], monkey: [659, 784, 659, 784, 988] }[kind] || [])
  .forEach((f, i) => tone('square', f, f, 0.16, 0.1, i * 0.14));

// Menu noises: moving between things, choosing one, going back, and a slider's click.
export function ui(kind) {
  if (kind === 'move') tone('square', 660, 660, 0.04, 0.06);
  else if (kind === 'select') { tone('square', 880, 880, 0.06, 0.08); tone('square', 1320, 1320, 0.09, 0.08, 0.06); }
  else if (kind === 'back') { tone('square', 520, 520, 0.06, 0.07); tone('square', 330, 330, 0.09, 0.07, 0.06); }
  else if (kind === 'tick') tone('square', 990, 990, 0.025, 0.05);
}
export const sizzle = (vol = 0.12) => burst(5000, 0.7, vol, 'highpass');
export const splash = (vol = 0.15) => { burst(1400, 0.5, vol, 'bandpass'); tone('sine', 500, 180, 0.3, vol * 0.5); };
// The sound of an item going off, by its number (see ITEMS in sim/items.js): boost, peel, pebble, homing pebble, star, lightning, mole.
export function itemUse(item, k = 1) {
  if (item === 0) { burst(1200, 0.5, 0.16 * k, 'bandpass'); tone('sawtooth', 180, 720, 0.45, 0.1 * k); }
  else if (item === 1) tone('sine', 520, 160, 0.22, 0.14 * k);
  else if (item === 2 || item === 3) { tone('square', 240, 520, 0.12, 0.1 * k); if (item === 3) tone('square', 700, 900, 0.3, 0.06 * k, 0.12); }
  else if (item === 4) [659, 784, 988, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.1 * k, i * 0.07));
  else if (item === 6) { burst(300, 0.4, 0.14 * k); tone('sine', 140, 60, 0.4, 0.12 * k); }
  else if (item === 7) { burst(500, 0.3, 0.12 * k); tone('sine', 220, 90, 0.3, 0.1 * k); }                      // glue: a glop
  else if (item === 8) { tone('sine', 400, 1200, 0.22, 0.12 * k); tone('sine', 1200, 400, 0.22, 0.12 * k, 0.05); }  // switcheroo: two notes crossing
  else if (item === 9) { tone('sine', 200, 900, 0.18, 0.16 * k); tone('sine', 900, 500, 0.3, 0.1 * k, 0.18); }      // spring: boing
  else if (item === 10) tone('sine', 500, 1400, 0.35, 0.1 * k);                                                    // bubble: a rising blip
  else if (item === 11) { tone('sawtooth', 70, 160, 0.6, 0.16 * k); burst(200, 0.5, 0.12 * k); }                    // giant: a swelling growl
  else if (item === 12) { burst(260, 0.4, 0.16 * k); tone('sine', 110, 60, 0.35, 0.12 * k); }                       // compost: a wet thud
  else if (item === 13) for (let i = 0; i < 4; i++) burst(6000, 0.05, 0.1 * k, 'highpass');                         // salt: a shake
  else if (item === 14) { tone('sine', 1400, 500, 0.2, 0.1 * k); for (let i = 0; i < 8; i++) tone('square', 900, 900, 0.02, 0.06 * k, 0.2 + i * 0.04); } // hook: a cast and a reel
  else if (item === 15) tone('triangle', 300, 700, 0.25, 0.1 * k);                                                  // umbrella: opening
  else if (item === 16) { tone('sine', 700, 500, 0.1, 0.1 * k); tone('sine', 500, 700, 0.1, 0.1 * k, 0.1); }        // decoy: a squeak
  else if (item === 17) tone('sawtooth', 120, 480, 0.5, 0.09 * k);                                                  // magnet: a hum rising
  else if (item === 18) burst(2400, 0.8, 0.16 * k, 'bandpass');                                                     // hose: a hiss
  else if (item === 19) { tone('sine', 1800, 2400, 0.18, 0.12 * k); tone('sine', 2400, 1800, 0.25, 0.12 * k, 0.18); } // whistle
  else if (item === 20) { burst(500, 0.12, 0.14 * k); burst(500, 0.12, 0.14 * k); tone('sine', 160, 90, 0.5, 0.1 * k); } // shovel: digging
  else if (item === 21) [520, 440, 360].forEach((f, i) => tone('sine', f, f * 0.4, 0.18, 0.12 * k, i * 0.09));      // a bunch of peels
  else if (item === 22) { tone('sawtooth', 300, 1500, 0.5, 0.12 * k); burst(3000, 0.5, 0.08 * k, 'highpass'); }     // hot sauce: a scream of steam
  else if (item === 23) [1760, 2217, 2637].forEach((f, i) => tone('sine', f, f, 0.2, 0.07 * k, i * 0.05));          // mirror: a glint
  else if (item === 24) tone('sine', 300, 900, 0.08, 0.14 * k);                                                     // hiccups
  else if (item === 25) { tone('square', 1319, 1319, 0.05, 0.08 * k); tone('square', 1976, 1976, 0.2, 0.08 * k, 0.06); } // coupon: a small till
  else if (item === 26) { tone('sine', 500, 520, 0.3, 0.08 * k); burst(3000, 0.06, 0.08 * k, 'highpass'); }         // egg: a crack to come
}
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
export const clank = () => { for (let i = 0; i < 5; i++) tone('square', 2200 + (i % 2) * 700, 1800, 0.04, 0.07, i * 0.06); tone('triangle', 520, 180, 0.18, 0.2, 0.34); burst(3000, 0.08, 0.12, 'highpass'); };
// One letter of a worm talking: a short note in its voice. v: { wave, pitch, spread, slide, growl }; code: the letter,
// which decides how far from the voice's pitch this note is (the same letter always sounds the same).
export function blip(v, code) {
  const k = ((code * 2654435761) >>> 0) / 4294967296, f = v.pitch * (1 + v.spread * (k * 2 - 1)), len = Math.min(0.11, 1.6 / v.rate);
  tone(v.wave, f, f * v.slide, len, 0.1);
  if (v.growl) tone('square', f * 0.5 * 1.03, f * 0.5 * v.slide, len, 0.07);
}
// Hooves on the road: two knocks, like coconut shells.
export const clop = (vol = 0.1) => { tone('triangle', 900, 500, 0.05, vol * 1.5); tone('triangle', 700, 400, 0.05, vol * 1.5, 0.09); };
// A hiccup.
export const hic = (vol = 0.1) => tone('sine', 380, 1100, 0.07, vol);
// A mutation taking: a rising computer warble.
export const mutate = () => { for (let i = 0; i < 6; i++) tone('square', 300 + i * 140, 360 + i * 140, 0.06, 0.07, i * 0.055); tone('sawtooth', 90, 180, 0.4, 0.08); };
// A jab from a syringe; and a glass tank bursting.
export const jab = () => { tone('sine', 1500, 700, 0.12, 0.12); tone('square', 300, 520, 0.2, 0.06, 0.08); };
export const smash = () => { burst(5200, 0.35, 0.22, 'highpass'); burst(1200, 0.18, 0.2); for (let i = 0; i < 6; i++) tone('triangle', 2600 + i * 420, 1800, 0.07, 0.06, 0.03 + i * 0.04); };
export const kaching = () => { tone('square', 1319, 1319, 0.06, 0.12); tone('square', 1976, 1976, 0.3, 0.12, 0.07); burst(6000, 0.2, 0.06, 'highpass'); };
export const ook = (vol = 0.12) => { tone('square', 520, 760, 0.08, vol); tone('square', 520, 820, 0.08, vol, 0.11); tone('square', 900, 600, 0.12, vol, 0.22); };
