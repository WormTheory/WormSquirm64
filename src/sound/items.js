// The sound of each item going off, by its key (sim/items/list.js). Each is handed the two things noises are made of
// (audio.js) and k, how loud: 1 for a player on this screen, less for anyone else's. (Lightning makes its own.)
import { beam, boing, boom, buzz, clang, clunk, coin, crunch, ding, dong, fizz, glug, hiss, poof, raspberry, sad, snip, splat, spook, tada, thud, till, tune, twang, whoosh } from './noises.js';

export const ITEM_SOUNDS = {
  BOOST: (tone, burst, k) => { burst(1200, 0.5, 0.16 * k, 'bandpass'); tone('sawtooth', 180, 720, 0.45, 0.1 * k); },                            // a whoosh
  PEEL: (tone, burst, k) => tone('sine', 520, 160, 0.22, 0.14 * k),
  PEBBLE: (tone, burst, k) => tone('square', 240, 520, 0.12, 0.1 * k),                                                                         // a toss
  HOMING: (tone, burst, k) => { tone('square', 240, 520, 0.12, 0.1 * k); tone('square', 700, 900, 0.3, 0.06 * k, 0.12); },
  STAR: (tone, burst, k) => [659, 784, 988, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.1 * k, i * 0.07)),                       // a fanfare
  MOLE: (tone, burst, k) => { burst(300, 0.4, 0.14 * k); tone('sine', 140, 60, 0.4, 0.12 * k); },
  GLUE: (tone, burst, k) => { burst(500, 0.3, 0.12 * k); tone('sine', 220, 90, 0.3, 0.1 * k); },                                                // a glop
  SWAP: (tone, burst, k) => { tone('sine', 400, 1200, 0.22, 0.12 * k); tone('sine', 1200, 400, 0.22, 0.12 * k, 0.05); },                      // two notes crossing
  SPRING: (tone, burst, k) => { tone('sine', 200, 900, 0.18, 0.16 * k); tone('sine', 900, 500, 0.3, 0.1 * k, 0.18); },                          // boing
  BUBBLE: (tone, burst, k) => tone('sine', 500, 1400, 0.35, 0.1 * k),
  GIANT: (tone, burst, k) => { tone('sawtooth', 70, 160, 0.6, 0.16 * k); burst(200, 0.5, 0.12 * k); },                                          // a swelling growl
  COMPOST: (tone, burst, k) => { burst(260, 0.4, 0.16 * k); tone('sine', 110, 60, 0.35, 0.12 * k); },                                           // a wet thud
  SALT: (tone, burst, k) => { for (let i = 0; i < 4; i++) burst(6000, 0.05, 0.1 * k, 'highpass', i * 0.09); },                                  // a shake
  HOOK: (tone, burst, k) => { tone('sine', 1400, 500, 0.2, 0.1 * k); for (let i = 0; i < 8; i++) tone('square', 900, 900, 0.02, 0.06 * k, 0.2 + i * 0.04); }, // a cast and a reel
  BROLLY: (tone, burst, k) => { burst(900, 0.12, 0.12 * k, 'bandpass'); tone('triangle', 300, 700, 0.25, 0.1 * k); },                         // opening
  DECOY: (tone, burst, k) => { tone('sine', 700, 500, 0.1, 0.1 * k); tone('sine', 500, 700, 0.1, 0.1 * k, 0.1); },                              // a squeak
  MAGNET: (tone, burst, k) => tone('sawtooth', 120, 480, 0.5, 0.09 * k),                                                                       // a hum rising
  HOSE: (tone, burst, k) => burst(2400, 0.8, 0.16 * k, 'bandpass'),                                                                            // a hiss
  WHISTLE: (tone, burst, k) => { tone('sine', 1800, 2400, 0.18, 0.12 * k); tone('sine', 2400, 1800, 0.25, 0.12 * k, 0.18); },
  SHOVEL: (tone, burst, k) => { for (let i = 0; i < 3; i++) burst(500, 0.12, 0.14 * k, 'lowpass', i * 0.17); tone('sine', 160, 90, 0.5, 0.1 * k); }, // digging
  BUNCH: (tone, burst, k) => [520, 440, 360].forEach((f, i) => tone('sine', f, f * 0.4, 0.18, 0.12 * k, i * 0.09)),
  SAUCE: (tone, burst, k) => { tone('sawtooth', 300, 1500, 0.5, 0.12 * k); burst(3000, 0.5, 0.08 * k, 'highpass'); },                           // a scream of steam
  MIRROR: (tone, burst, k) => [1760, 2217, 2637].forEach((f, i) => tone('sine', f, f, 0.2, 0.07 * k, i * 0.05)),                                // a glint
  HICCUPS: (tone, burst, k) => tone('sine', 300, 900, 0.08, 0.14 * k),
  COUPON: (tone, burst, k) => { tone('square', 1319, 1319, 0.05, 0.08 * k); tone('square', 1976, 1976, 0.2, 0.08 * k, 0.06); },                 // a small till
  EGG: (tone, burst, k) => { tone('sine', 500, 520, 0.3, 0.08 * k); burst(3000, 0.06, 0.08 * k, 'highpass'); },                                 // a crack to come
  JETPACK: (tone, burst, k) => { burst(420, 2.3, 0.3 * k, 'bandpass'); burst(2400, 2.1, 0.12 * k, 'highpass'); tone('sawtooth', 70, 190, 1.2, 0.12 * k); }, // two and a half seconds of roar
  POGO: boing,
  KEY: (tone, burst, k) => { for (let i = 0; i < 9; i++) { burst(2600, 0.03, 0.2 * k, 'bandpass', i * 0.07); burst(5200, 0.02, 0.12 * k, 'highpass', i * 0.07); tone('square', 420 + i * 45, 420 + i * 45, 0.03, 0.07 * k, i * 0.07); } }, // wound up, notch by notch
  SURF: (tone, burst, k) => { burst(700, 2.4, 0.24 * k, 'bandpass'); [330, 415, 494, 659].forEach((f, i) => tone('sawtooth', f, f * 1.02, 0.12, 0.07 * k, i * 0.1)); },     // the sea, and a twang of guitar
  PLUNGER: (tone, burst, k) => { whoosh(tone, burst, k); tone('sine', 160, 60, 0.12, 0.3 * k, 0.12); burst(500, 0.1, 0.2 * k, 'lowpass', 0.12); },     // thwup
  TEA: (tone, burst, k) => { glug(tone, burst, 0.7 * k); ding(tone, burst, 0.7 * k); },
  BOX: (tone, burst, k) => { thud(tone, burst, 0.8 * k); burst(700, 0.2, 0.2 * k, 'bandpass', 0.06); },
  INSURANCE: (tone, burst, k) => { for (let i = 0; i < 5; i++) burst(3600, 0.05, 0.1 * k, 'highpass', i * 0.07); thud(tone, burst, 0.9 * k); dong(tone, burst, 0.6 * k); },  // a signature and a stamp
  PILL: glug,
  DICE: (tone, burst, k) => { for (let i = 0; i < 8; i++) { burst(1800, 0.03, 0.17 * k, 'bandpass', i * 0.075 + (i % 3) * 0.02); tone('square', 700 + (i % 3) * 140, 600, 0.03, 0.06 * k, i * 0.075); } }, // a rattle
  REMOTE: (tone, burst, k) => { for (let i = 0; i < 6; i++) tone('square', i % 2 ? 1480 : 1110, i % 2 ? 1480 : 1110, 0.05, 0.08 * k, i * 0.07); buzz(tone, burst, 0.8 * k); },
  SHEARS: (tone, burst, k) => { tone('triangle', 1700, 2900, 0.22, 0.1 * k); burst(5200, 0.2, 0.12 * k, 'highpass'); },                         // the blades, opening
  DOLL: (tone, burst, k) => { spook(tone, burst, 0.9 * k); for (let i = 0; i < 6; i++) burst(500, 0.05, 0.14 * k, 'lowpass', i * 0.12); },
  ANCHOR: (tone, burst, k) => { for (let i = 0; i < 10; i++) { burst(2400, 0.03, 0.14 * k, 'bandpass', i * 0.04); tone('square', 260, 240, 0.02, 0.07 * k, i * 0.04); } }, // the chain, running out
  KARAOKE: (tone, burst, k) => { [523, 523, 784, 784, 880, 880, 784].forEach((f, i) => { tone('sawtooth', f * (1 + 0.03 * Math.sin(i * 4)), f * 0.97, 0.2, 0.1 * k, i * 0.23); tone('square', f / 2, f / 2, 0.16, 0.04 * k, i * 0.23); }); }, // flat, and with feeling
  MAGNIFIER: (tone, burst, k) => { beam(tone, burst, 0.7 * k); hiss(tone, burst, 0.7 * k); },
  BOOMERANG: (tone, burst, k) => { for (let i = 0; i < 7; i++) burst(900 + i * 90, 0.09, 0.2 * k, 'bandpass', i * 0.11); },                      // whup, whup, whup
  BOWLING: (tone, burst, k) => { thud(tone, burst, 1.2 * k); burst(190, 2.2, 0.36 * k); tone('sine', 62, 74, 2, 0.16 * k); },                    // a long low roll
  POTATO: (tone, burst, k) => { hiss(tone, burst, k); for (let i = 0; i < 4; i++) tone('sine', 1150, 1600, 0.08, 0.1 * k, 0.1 + i * 0.12); },    // ooh, ooh, ooh, ooh
  HOLES: (tone, burst, k) => { for (const w of [0, 0.22]) { tone('sine', 900, 120, 0.2, 0.18 * k, w); burst(400, 0.1, 0.2 * k, 'lowpass', w + 0.14); } }, // fwip, fwip
  TRAMPOLINE: (tone, burst, k) => { clunk(tone, burst, 0.8 * k); boing(tone, burst, k); },
  WHOOPEE: (tone, burst, k) => { for (let i = 0; i < 4; i++) burst(1000, 0.14, 0.16 * k, 'bandpass', i * 0.17); tone('sine', 300, 500, 0.6, 0.05 * k); }, // somebody blowing it up
  PINATA: (tone, burst, k) => [659, 784, 880, 784, 659, 784].forEach((f, i) => { tone('sawtooth', f, f, 0.09, 0.08 * k, i * 0.1); tone('sawtooth', f * 0.75, f * 0.75, 0.09, 0.06 * k, i * 0.1); }), // trumpets
  FIREWORK: (tone, burst, k) => { tone('sine', 420, 2600, 1.05, 0.13 * k); burst(4200, 1, 0.1 * k, 'highpass'); },                              // going up
  PRESENTS: (tone, burst, k) => { for (let i = 0; i < 8; i++) { const w = i * 0.11; tone('triangle', 2637, 2600, 0.09, 0.08 * k, w); burst(7000, 0.05, 0.07 * k, 'highpass', w); } }, // sleigh bells
  ALARM: (tone, burst, k) => { for (let i = 0; i < 22; i++) tone('square', i % 2 ? 1980 : 1640, i % 2 ? 1980 : 1640, 0.045, 0.13 * k, i * 0.05); },
  VACUUM: (tone, burst, k) => { tone('sawtooth', 90, 230, 0.4, 0.12 * k); tone('sawtooth', 230, 236, 2.1, 0.1 * k, 0.38); burst(1300, 2.5, 0.2 * k, 'bandpass'); },
};
// And of what it does later on, by the name of it (sim/acts.js, gadget; looks/items.js has what's seen).
export const ITEM_CUES = {
  boing, unstuck: (tone, burst, k) => { tone('sine', 240, 900, 0.07, 0.22 * k); burst(900, 0.08, 0.2 * k); },              // a cork
  refreshed: (tone, burst, k) => { tone('sine', 700, 420, 0.5, 0.12 * k); tune(784, 988, 1175, 1568)(tone, burst, k); },  // aaah
  unbox: crunch, claim: till, hop: (tone, burst, k) => tone('square', 300, 620, 0.1, 0.09 * k),
  jail: (tone, burst, k) => { clang(tone, burst, k); clang(tone, burst, 0.7 * k); sad(tone, burst, 0.6 * k); },
  snip: (tone, burst, k) => { snip(tone, burst, k); clang(tone, burst, 0.4 * k); }, clang: (tone, burst, k) => { boom(tone, burst, 0.4 * k); clang(tone, burst, k); },
  singe: (tone, burst, k) => { hiss(tone, burst, 0.7 * k); fizz(tone, burst, 0.4 * k); },
  catch: (tone, burst, k) => { burst(1500, 0.06, 0.25 * k, 'bandpass'); tone('square', 660, 990, 0.08, 0.08 * k, 0.05); },          // smack
  pins: (tone, burst, k) => { for (let i = 0; i < 6; i++) { burst(1900 + (i * 733) % 900, 0.05, 0.2 * k, 'bandpass', i * 0.035); tone('triangle', 900 + (i * 377) % 500, 700, 0.05, 0.12 * k, i * 0.035); } },
  strike: (tone, burst, k) => { ITEM_CUES.pins(tone, burst, 1.3 * k); boom(tone, burst, 0.4 * k); tada(tone, burst, k); },
  pass: (tone, burst, k) => { tone('sine', 1200, 1700, 0.09, 0.12 * k); tone('sine', 1700, 1200, 0.09, 0.12 * k, 0.1); },          // ooh, ooh
  mash: (tone, burst, k) => { boom(tone, burst, 0.8 * k); splat(tone, burst, 1.4 * k); }, pipe: (tone, burst, k) => [523, 392, 330, 262, 196].forEach((f, i) => tone('square', f, f * 0.8, 0.07, 0.1 * k, i * 0.065)),
  rip: (tone, burst, k) => { burst(2600, 0.35, 0.28 * k, 'bandpass'); twang(tone, burst, 0.7 * k); }, whoopee: (tone, burst, k) => raspberry(tone, burst, 1.7 * k),
  whack: (tone, burst, k) => { thud(tone, burst, k); tone('triangle', 520, 380, 0.12, 0.12 * k); }, burst: (tone, burst, k) => { crunch(tone, burst, k); tada(tone, burst, k); coin(tone, burst, k); },
  bag: (tone, burst, k) => { poof(tone, burst, 1.4 * k); boom(tone, burst, 0.4 * k); }, unwrap: (tone, burst, k) => { for (let i = 0; i < 3; i++) burst(4200, 0.09, 0.14 * k, 'highpass', i * 0.08); ding(tone, burst, k); },
  bang: (tone, burst, k) => { boom(tone, burst, k); for (let i = 0; i < 12; i++) burst(5200, 0.04, 0.13 * k, 'highpass', 0.35 + i * 0.07); },
};
