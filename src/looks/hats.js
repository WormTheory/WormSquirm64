// The hats that fall in the Raining Hats event, in the order the rules number them (sim/states.js, HATS). Each is put into
// a group standing at the origin, for a head one unit in radius, and is about HAT_HIGH tall as far as stacking goes.
import { lam, part, model, melt, BALL, BOX, CONE, TUBE } from './build.js';

export const HAT_HIGH = 0.82;
const brim = (g, mat, r, y = 0.05) => part(g, TUBE, mat, 0, y, 0, r, 0.1, r);

const HAT_LOOKS = [
  // A bowler.
  (g) => { const felt = lam(0x24242c); brim(g, felt, 1); part(g, BALL, felt, 0, 0.2, 0, 0.68, 0.72, 0.68); part(g, TUBE, lam(0x6a1828), 0, 0.2, 0, 0.7, 0.14, 0.7); },
  // A party hat.
  (g) => { part(g, CONE, lam(0xf050a0), 0, 0.62, 0, 0.62, 1.24, 0.62); part(g, CONE, lam(0xf8e040), 0, 0.72, 0, 0.44, 0.5, 0.44); part(g, BALL, lam(0x40c8f0), 0, 1.24, 0, 0.17); },
  // A cowboy's.
  (g) => { const hide = lam(0xb07838); brim(g, hide, 1.25); for (const s of [-1, 1]) part(g, BOX, hide, s * 1.05, 0.2, 0, 0.16, 0.34, 1.5, 0, 0, s * -0.5); part(g, TUBE, hide, 0, 0.42, 0, 0.62, 0.7, 0.62); part(g, BOX, lam(0x7a4c1c), 0, 0.78, 0, 0.26, 0.12, 0.9); part(g, TUBE, lam(0x3a2010), 0, 0.18, 0, 0.65, 0.12, 0.65); },
  // A traffic cone.
  (g) => { const orange = lam(0xf07010); part(g, BOX, orange, 0, 0.05, 0, 1.6, 0.1, 1.6); part(g, CONE, orange, 0, 0.7, 0, 0.62, 1.3, 0.62); part(g, TUBE, lam(0xf8f8f0), 0, 0.58, 0, 0.42, 0.24, 0.42); },
  // A chef's.
  (g) => { const white = lam(0xfcfcf8); part(g, TUBE, white, 0, 0.26, 0, 0.62, 0.52, 0.62); for (let k = 0; k < 5; k++) part(g, BALL, white, 0.42 * Math.cos(k * 1.257), 0.72, 0.42 * Math.sin(k * 1.257), 0.42); part(g, BALL, white, 0, 0.9, 0, 0.46); },
  // A fez, with its tassel.
  (g) => { const red = lam(0xc01828); part(g, TUBE, red, 0, 0.4, 0, 0.6, 0.8, 0.6); part(g, BOX, lam(0xf0c030), 0.3, 0.83, 0, 0.62, 0.05, 0.05); part(g, BOX, lam(0xf0c030), 0.62, 0.55, 0, 0.12, 0.52, 0.12); },
];
export const makeHat = (n) => melt(model(HAT_LOOKS[n % HAT_LOOKS.length]));
// All six, one of them showing: for something that may be any of them, and is handed round.
export const makeAnyHat = () => { const g = model(() => {}); HAT_LOOKS.forEach((_, n) => g.add(makeHat(n))); return g; };
export const showHat = (m, n) => m.children.forEach((h, k) => { h.visible = k === n; });
