// The noises mutations make, by their keys (sim/genes/list.js). Each is handed the two things noises are made of (audio.js)
// and k, how loud: 1 for a player on this screen, less for anyone else's.
import { boing, coin, dong, fizz, hiss, raspberry, thud, twang } from './noises.js';

// When it's just done whatever it is that it does (sim/genes/deeds.js, and wherever else a worm's said to have done it).
export const DEED_SOUNDS = {
  glass: (tone, burst, k) => { burst(5200, 0.35, 0.22 * k, 'highpass'); for (let i = 0; i < 7; i++) tone('triangle', 2400 + (i * 733) % 1700, 1900, 0.09, 0.07 * k, 0.03 + i * 0.045); },
  lead: (tone, burst, k) => { tone('triangle', 196, 190, 0.9, 0.22 * k); tone('triangle', 311, 300, 0.6, 0.1 * k); burst(300, 0.1, 0.2 * k); },                         // bong: whatever it was didn't shift it
  electric: (tone, burst, k) => { fizz(tone, burst, k); tone('sawtooth', 2400, 90, 0.35, 0.12 * k, 0.05); burst(5000, 0.3, 0.16 * k, 'highpass', 0.05); },
  sleepy: (tone, burst, k) => { burst(260, 0.6, 0.13 * k); tone('sawtooth', 62, 95, 0.55, 0.09 * k); tone('sine', 900, 480, 0.6, 0.06 * k, 0.65); },                // a snore, and a whistle after it
  gold: coin,
  radio: (tone, burst, k) => { for (let i = 0; i < 9; i++) burst(4800, 0.012, 0.2 * k, 'highpass', i * i * 0.008); tone('square', 660, 1320, 0.2, 0.05 * k, 0.1); },   // a geiger counter having a fit
  vampire: (tone, burst, k) => { burst(1500, 0.3, 0.14 * k, 'bandpass'); tone('sine', 260, 900, 0.3, 0.1 * k); for (const f of [147, 175, 208]) tone('triangle', f, f, 0.7, 0.07 * k, 0.28); }, // a slurp, and a chord on the organ
  shrooms: (tone, burst, k) => { for (const [i, f] of [392, 523, 659].entries()) tone('sine', f, f * 1.25, 0.07, 0.11 * k, i * 0.06); },                              // pip, pip, pip
  puffer: (tone, burst, k) => { burst(900, 0.3, 0.14 * k, 'bandpass'); tone('sine', 140, 620, 0.32, 0.17 * k); tone('square', 620, 590, 0.1, 0.05 * k, 0.32); },
  tail: (tone, burst, k) => { tone('sine', 1400, 260, 0.08, 0.2 * k); burst(1200, 0.06, 0.2 * k); for (let i = 0; i < 5; i++) tone('sine', 500 - i * 50, 640 - i * 50, 0.05, 0.08 * k, 0.12 + i * 0.06); }, // a cork, and a wriggle
  third: (tone, burst, k) => { tone('sine', 784, 1568, 0.18, 0.09 * k); tone('sine', 1175, 1175, 0.4, 0.06 * k, 0.16); },
  parrot: (tone, burst, k) => { for (const [w, a, b] of [[0, 700, 1500], [0.14, 1500, 820], [0.34, 900, 1300], [0.44, 1300, 640]]) { tone('sawtooth', a, b, 0.13, 0.09 * k, w); tone('square', a * 1.5, b * 1.5, 0.12, 0.025 * k, w); } }, // squawk! squawk!
  thief: (tone, burst, k) => { tone('sine', 440, 990, 0.07, 0.12 * k); tone('sine', 990, 660, 0.09, 0.1 * k, 0.08); burst(3000, 0.12, 0.08 * k, 'bandpass', 0.05); },   // yoink
  trunk: (tone, burst, k) => { for (const [d, v] of [[1, 0.1], [1.26, 0.07]]) { tone('sawtooth', 310 * d, 470 * d, 0.16, v * k); tone('sawtooth', 470 * d, 390 * d, 0.34, v * k, 0.15); } }, // a trumpet, the elephant sort
  prop: (tone, burst, k) => { for (let i = 0; i < 12; i++) burst(300 + i * 25, 0.045, 0.2 * k, 'lowpass', i * 0.065); tone('sawtooth', 90, 210, 0.8, 0.07 * k); },
  gas: (tone, burst, k) => { raspberry(tone, burst, 1.1 * k); hiss(tone, burst, 0.5 * k); },
  peacock: (tone, burst, k) => { for (const w of [0, 0.42]) { tone('sawtooth', 620, 1080, 0.14, 0.08 * k, w); tone('sawtooth', 1080, 760, 0.22, 0.08 * k, w + 0.13); } burst(2600, 0.3, 0.06 * k, 'bandpass'); }, // may-AWE, may-AWE
  scales: (tone, burst, k) => { tone('triangle', 1900, 3300, 0.12, 0.13 * k); tone('sine', 3300, 3250, 0.5, 0.07 * k, 0.1); },                                      // ting!
  frosty: (tone, burst, k) => { for (let i = 0; i < 6; i++) tone('triangle', 1400 + i * 260, 1500 + i * 260, 0.06, 0.07 * k, i * 0.035); burst(6500, 0.4, 0.1 * k, 'highpass'); thud(tone, burst, 0.4 * k); },
  candle: hiss,
  gloves: (tone, burst, k) => { twang(tone, burst, 0.35 * k); burst(420, 0.12, 0.34 * k); tone('sine', 190, 60, 0.14, 0.26 * k); dong(tone, burst, 0.6 * k); },       // boxing: a thump, and the bell
  tache: (tone, burst, k) => { for (const w of [0, 0.13]) burst(2300 - w * 4000, 0.12, 0.15 * k, 'bandpass', w); },                                                   // swish, swish
  jelly: (tone, burst, k) => { for (let i = 0; i < 5; i++) tone('sine', i % 2 ? 330 : 210, i % 2 ? 210 : 330, 0.075, (0.17 - i * 0.025) * k, i * 0.075); },
};

// On top of the squelch it makes with every lunge. (w is the worm; these are heard a lot, so they're quiet.)
export const LUNGE_SOUNDS = {
  hooves: (tone, burst, k) => { tone('triangle', 900, 500, 0.05, 0.3 * k); tone('triangle', 700, 400, 0.05, 0.3 * k, 0.09); },                                       // two knocks, like coconut shells
  springy: (tone, burst, k) => boing(tone, burst, 0.28 * k),
  helium: (tone, burst, k) => { const f = 1300 + Math.random() * 900; tone('sine', f, f * 1.35, 0.06, 0.13 * k); tone('sine', f * 1.35, f, 0.05, 0.1 * k, 0.06); },    // a balloon being rubbed
  lead: (tone, burst, k) => { tone('sine', 82, 40, 0.16, 0.36 * k); burst(180, 0.12, 0.3 * k); },
  glass: (tone, burst, k) => { const f = 2100 + Math.random() * 900; tone('triangle', f, f, 0.16, 0.1 * k); },
  jelly: (tone, burst, k) => tone('sine', 190, 320, 0.12, 0.2 * k),
  accordion: (tone, burst, k, w) => { const chord = w.count % 2 ? [262, 330, 392] : [196, 247, 294]; for (const f of chord) { tone('sawtooth', f, f * 1.01, 0.3, 0.055 * k); tone('square', f * 1.006, f, 0.28, 0.02 * k); } }, // oom, pah
};
