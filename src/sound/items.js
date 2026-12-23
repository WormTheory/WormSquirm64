// The sound of each item going off, by its key (sim/items/list.js). Each is handed the two things noises are made of
// (audio.js) and k, how loud: 1 for a player on this screen, less for anyone else's. (Lightning makes its own.)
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
};
