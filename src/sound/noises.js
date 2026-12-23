// Noises that more than one thing makes use of: events (looks/events, cues and stings), items and mutations. Each is
// handed the two things noises are made of (audio.js), and k, how loud: 1 for something that's happened to a player on
// this screen, less for anyone else.
const notes = (wave, len, step, vol) => (...list) => (tone, burst, k = 1) => list.forEach((f, i) => tone(wave, f, f, len, vol * k, i * step));
export const tune = notes('square', 0.12, 0.09, 0.09); // a few quick notes, one after another
export const tada = tune(523, 659, 784, 1047, 1047);
export const sad = (tone, burst, k = 1) => [392, 370, 349, 311].forEach((f, i) => tone('sawtooth', f, i === 3 ? f * 0.8 : f * 0.97, i === 3 ? 0.7 : 0.2, 0.09 * k, i * 0.24)); // wah, wah, wah, waaah

// Weather and wreckage.
export const thunder = (tone, burst, k = 1) => { burst(6000, 0.14, 0.24 * k, 'highpass'); tone('sawtooth', 1500, 60, 0.3, 0.1 * k); burst(150, 1.5, 0.45 * k, 'lowpass', 0.08); tone('sawtooth', 70, 30, 1.1, 0.14 * k, 0.1); };
export const boom = (tone, burst, k = 1) => { burst(170, 1.6, 0.55 * k); burst(2600, 0.35, 0.18 * k, 'bandpass'); tone('sine', 85, 26, 1.2, 0.4 * k); };
export const crunch = (tone, burst, k = 1) => { for (let i = 0; i < 4; i++) burst(1400 - i * 220, 0.16, 0.2 * k, 'bandpass', i * 0.05); burst(300, 0.4, 0.2 * k); };
export const thud = (tone, burst, k = 1) => { burst(260, 0.22, 0.26 * k); tone('sine', 120, 45, 0.2, 0.22 * k); };
export const whoosh = (tone, burst, k = 1) => { burst(1100, 0.4, 0.15 * k, 'bandpass'); tone('sine', 260, 760, 0.3, 0.05 * k); };
export const fizz = (tone, burst, k = 1) => { for (let i = 0; i < 5; i++) { burst(5200, 0.05, 0.14 * k, 'highpass', i * 0.06); tone('square', 120 + (i % 2) * 55, 110, 0.05, 0.08 * k, i * 0.06); } };
export const splat = (tone, burst, k = 1) => { burst(800, 0.15, 0.28 * k); tone('sine', 280, 70, 0.18, 0.14 * k); };
export const poof = (tone, burst, k = 1) => { burst(700, 0.45, 0.24 * k, 'bandpass'); tone('sine', 500, 1500, 0.2, 0.08 * k, 0.05); };

// Things with bells, horns and springs.
export const ding = (tone, burst, k = 1) => { tone('triangle', 1760, 1750, 0.55, 0.13 * k); tone('sine', 3520, 3500, 0.3, 0.05 * k); };
export const dong = (tone, burst, k = 1) => { tone('triangle', 660, 655, 0.7, 0.16 * k); tone('sine', 1330, 1320, 0.4, 0.05 * k); };
export const buzzer = (tone, burst, k = 1) => { tone('sawtooth', 155, 150, 0.45, 0.1 * k); tone('square', 158, 152, 0.45, 0.06 * k); };
export const honk = (tone, burst, k = 1) => { tone('sawtooth', 340, 300, 0.12, 0.1 * k); tone('square', 430, 330, 0.13, 0.07 * k, 0.01); };
export const parp = (tone, burst, k = 1) => { tone('sawtooth', 210, 190, 0.3, 0.12 * k); tone('sawtooth', 264, 238, 0.3, 0.09 * k); };
export const boing = (tone, burst, k = 1) => { tone('sine', 180, 720, 0.14, 0.17 * k); tone('sine', 720, 300, 0.3, 0.11 * k, 0.14); };
export const twang = (tone, burst, k = 1) => { for (let i = 0; i < 7; i++) tone('sawtooth', 330 - i * 34, 240 - i * 26, 0.09, 0.13 * k * (1 - i * 0.1), i * 0.055); };
export const clang = (tone, burst, k = 1) => { tone('triangle', 1240, 1180, 0.6, 0.15 * k); tone('square', 1870, 1700, 0.18, 0.06 * k); burst(3200, 0.08, 0.14 * k, 'highpass'); };
export const clunk = (tone, burst, k = 1) => { tone('square', 150, 80, 0.12, 0.13 * k); burst(700, 0.09, 0.16 * k); };
export const hiss = (tone, burst, k = 1) => burst(4200, 0.6, 0.13 * k, 'highpass');
export const brakes = (tone, burst, k = 1) => { tone('sawtooth', 1500, 1050, 0.45, 0.05 * k); burst(3400, 0.4, 0.08 * k, 'highpass'); };
export const whistle = (tone, burst, k = 1) => { for (const f of [466, 554, 698]) { tone('triangle', f, f * 0.985, 0.5, 0.11 * k); tone('triangle', f, f * 0.97, 0.9, 0.11 * k, 0.6); } };
export const siren = (tone, burst, k = 1) => { for (let i = 0; i < 6; i++) tone('square', i % 2 ? 587 : 784, i % 2 ? 587 : 784, 0.2, 0.08 * k, i * 0.2); };
export const coin = (tone, burst, k = 1) => { tone('square', 988, 988, 0.05, 0.07 * k); tone('square', 1319, 1319, 0.22, 0.07 * k, 0.05); };
export const till = (tone, burst, k = 1) => { tone('square', 1319, 1319, 0.06, 0.12 * k); tone('square', 1976, 1976, 0.3, 0.12 * k, 0.07); burst(6000, 0.2, 0.06 * k, 'highpass'); };

// Going up, going down, and other goings-on.
export const climb = (tone, burst, k = 1) => [392, 440, 494, 523, 587, 659, 698, 784].forEach((f, i) => tone('square', f, f, 0.08, 0.08 * k, i * 0.1));
export const slide = (tone, burst, k = 1) => tone('sine', 1100, 180, 0.9, 0.13 * k);
export const glug = (tone, burst, k = 1) => { for (let i = 0; i < 4; i++) tone('sine', 190 - i * 22, 330 - i * 40, 0.13, 0.16 * k, i * 0.13); burst(500, 0.5, 0.1 * k, 'bandpass'); };
export const spurt = (tone, burst, k = 1) => { burst(1500, 0.35, 0.18 * k, 'bandpass'); tone('sine', 160, 700, 0.16, 0.15 * k); };
export const beam = (tone, burst, k = 1) => { for (let i = 0; i < 8; i++) tone('sine', 500 + i * 60, i % 2 ? 640 + i * 60 : 420 + i * 60, 0.13, 0.09 * k, i * 0.12); };
export const spook = (tone, burst, k = 1) => { tone('sine', 330, 560, 0.5, 0.12 * k); tone('sine', 560, 300, 0.8, 0.12 * k, 0.45); tone('triangle', 334, 566, 0.5, 0.04 * k); };
export const glitch = (tone, burst, k = 1) => { for (let i = 0; i < 4; i++) { const f = 200 + Math.random() * 2400; tone('square', f, f, 0.03, 0.06 * k, i * 0.03); } burst(6000, 0.05, 0.08 * k, 'highpass', 0.05); };
export const raspberry = (tone, burst, k = 1) => { for (let i = 0; i < 9; i++) tone('sawtooth', 130 - i * 5, 96 - i * 4, 0.045, 0.14 * k, i * 0.04); };
export const buzz = (tone, burst, k = 1) => { tone('sawtooth', 190, 215, 0.35, 0.07 * k); tone('sawtooth', 215, 180, 0.35, 0.07 * k, 0.33); };
export const ow = (tone, burst, k = 1) => tone('square', 900, 420, 0.22, 0.1 * k);
export const woof = (tone, burst, k = 1) => { for (const w of [0, 0.2]) { tone('sawtooth', 340, 130, 0.12, 0.16 * k, w); burst(700, 0.09, 0.14 * k, 'bandpass', w); } };
export const meow = (tone, burst, k = 1) => { tone('sawtooth', 480, 860, 0.16, 0.07 * k); tone('sawtooth', 860, 430, 0.42, 0.07 * k, 0.15); };
export const chomp = (tone, burst, k = 1) => { burst(2000, 0.07, 0.24 * k, 'highpass'); burst(420, 0.25, 0.22 * k); tone('sine', 170, 55, 0.24, 0.18 * k, 0.03); };
export const scrub = (tone, burst, k = 1) => { for (let i = 0; i < 6; i++) { burst(i % 2 ? 2600 : 1700, 0.09, 0.14 * k, 'bandpass', i * 0.1); tone('sine', 900 + (i % 2) * 300, 1100 + (i % 2) * 300, 0.06, 0.05 * k, i * 0.1 + 0.03); } };
export const snip = (tone, burst, k = 1) => { for (const w of [0, 0.16]) { burst(5200, 0.05, 0.2 * k, 'highpass', w); tone('triangle', 2400, 1700, 0.06, 0.12 * k, w); } };
export const tick = (tone, burst, k = 1) => tone('square', 990, 990, 0.025, 0.05 * k);
