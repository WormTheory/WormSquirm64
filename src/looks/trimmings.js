// What a worm wears that isn't a mutation: each character's own accessory, and the marks that events leave.
// Everything's built round a ball of the body one unit in radius, facing +z, and handed to the WormView's builder b:
//   b.put(seg, fill, opts)    hangs something off one ball of the body, by its number (counted from the tail if it's
//                             negative). fill(g) puts the shapes in, and can return a function (time, w) to move them
//   b.top(high, fill, opts)   the same for something on top of the head, high units tall: each goes on top of the last,
//                             so nothing's ever inside anything else
//   b.every(step, fill)       one for every so many balls, all the way down
// opts.on(w): whether it's there just now (always, if this isn't given).
import * as THREE from '../../vendor/three.module.min.js';
import { isSpare } from '../sim/worm.js';
import { lam, part, BALL, BOX, CONE, TUBE } from './build.js';

const BAND = new THREE.TorusGeometry(1, 0.2, 5, 12), glossy = (color, emissive) => new THREE.MeshLambertMaterial({ color, emissive });

// By the name each character's entry gives (characters.js). A piece cut off a worm, or a clone, goes without.
const ACCESSORIES = {
  tophat: (b, o) => b.top(1.35, (g) => { const felt = lam(0x181818); part(g, TUBE, felt, 0, 0.06, 0, 0.85, 0.12, 0.85); part(g, TUBE, felt, 0, 0.6, 0, 0.52, 1, 0.52); part(g, TUBE, lam(0xa02030), 0, 0.24, 0, 0.55, 0.2, 0.55); }, o),
  bow: (b, o) => b.top(0.45, (g) => { const silk = lam(0xf04890); for (const s of [-1, 1]) part(g, CONE, silk, s * 0.34, 0.2, 0, 0.4, 0.68, 0.4, 0, 0, s * Math.PI / 2); part(g, BALL, silk, 0, 0.2, 0, 0.16); }, o),
  sprout: (b, o) => b.top(0.7, (g) => { part(g, TUBE, lam(0x406020), 0, 0.3, 0, 0.08, 0.6, 0.08); part(g, CONE, lam(0x48b030), 0.28, 0.62, 0, 0.28, 0.68, 0.28, 0, 0, -1.1); }, o),
  horns: (b, o) => b.top(0.3, (g) => { for (const s of [-1, 1]) part(g, CONE, lam(0xf0e8c0), s * 0.5, 0.15, -0.1, 0.2, 0.75, 0.2, 0, 0, -s * 0.35); }, o),
  stache: (b, o) => b.put(0, (g) => { for (const s of [-1, 1]) part(g, CONE, lam(0x201008), s * 0.34, -0.1, 0.86, 0.2, 0.74, 0.2, 0, 0, s * (-Math.PI / 2 - 0.3)); }, o),
  // Worm X: a black hood over the top and back of the head (the eyes show through it), with a white band round it. And
  // the mark: a black X on a yellow patch, just behind the head.
  mask: (b, o) => {
    b.put(0, (g) => { part(g, BALL, lam(0x141418), 0, 0.2, -0.3, 1.15, 1.1, 1.15); part(g, new THREE.CylinderGeometry(1.2, 1.2, 0.16, 9), lam(0xf4f4f4), 0, 0.08, -0.3); }, o);
    b.put(1, (g) => { part(g, new THREE.CylinderGeometry(0.62, 0.62, 0.1, 8), lam(0xf8d020), 0, 0.9, 0); for (const s of [-1, 1]) part(g, BOX, lam(0x101010), 0, 0.93, 0, 0.2, 0.14, 1, 0, s * 0.78); }, o);
  },
};

// Where plasters go, in the order they're stuck on: which ball of the body, and how far round its side; and the same for
// a worm with few balls to stick them on. (Not the fourth ball, which is the scarlet letter's, nor the two before it,
// which have Worm X's mark and a wedding band: nothing sits on anything else.)
const PLASTER_AT = [[4, 0], [6, 0], [5, 0.95], [7, 0], [5, -0.95], [8, 0], [6, 1.5]], CLOSER = [[4, 0], [5, 0], [4, 1.5], [5, -1.5], [4, -1.5], [5, 1.5], [3, 1.5]];

// The marks.
export function marks(b) {
  // The scarlet letter: a red A made of three strips, stuck flat on its back.
  b.put(3, (g) => { const red = lam(0xe01818); for (const s of [-1, 1]) part(g, BOX, red, s * 0.22, 0.93, 0, 0.24, 0.14, 1.25, 0, s * 0.35); part(g, BOX, red, 0, 0.93, 0.15, 0.55, 0.14, 0.2); }, { on: (w) => w.scarlet, turn: Math.PI });
  // Married: a gold band, round it just behind the head.
  b.put(2, (g) => { part(g, BAND, glossy(0xf8c820, 0x402800), 0, 0, 0, 1.1); }, { on: (w) => w.wed >= 0 });
  // A makeover: a wig, and lipstick.
  b.top(0.35, (g) => { const hair = lam(0xf8d040); part(g, BALL, hair, 0, -0.1, -0.25, 1.1, 0.7, 1.05); for (const s of [-1, 1]) part(g, BALL, hair, s * 0.85, -0.8, -0.3, 0.42, 0.9, 0.5); part(g, BALL, lam(0xe01848), 0, -1.15, 0.95, 0.42, 0.16, 0.2); }, { on: (w) => w.glam });
  // The plasters the hand sticks on a bitten worm: one more each time, each in a place of its own.
  for (const [few, places] of [[false, PLASTER_AT], [true, CLOSER]]) places.forEach(([seg, round], k) => b.put(seg, (g) => {
    const lean = new THREE.Group(), p = new THREE.Group();
    part(p, BOX, lam(0xe8c090), 0, 0, 0, 1.5, 0.2, 0.62); part(p, BOX, lam(0xf8f0e0), 0, 0, 0, 0.55, 0.24, 0.55);
    p.position.y = 0.92; p.rotation.y = (k % 2 ? -1 : 1) * (0.25 + 0.2 * k); lean.rotation.z = round; lean.add(p); g.add(lean);
  }, { on: (w, v) => v.plasters > k && v.n < 9 === few }));
}
export const accessory = (b, char) => { if (ACCESSORIES[char.acc]) ACCESSORIES[char.acc](b, { on: (w) => !isSpare(w) }); };
export const wolfKit = (b) => b.put(0, (g) => {
  // What the blood moon gives it: ears, a snout with fangs, and a clawed paw each side.
  const fur = lam(0x2e2420), bone = lam(0xf4f0e0);
  for (const s of [-1, 1]) {
    part(g, CONE, fur, s * 0.52, 1.05, -0.16, 0.32, 0.84, 0.32, 0, 0, -s * 0.25); part(g, CONE, bone, s * 0.2, -0.24, 1.45, 0.1, 0.4, 0.1, Math.PI);
    part(g, BOX, fur, s * 1.2, -0.2, 0.6, 0.4, 0.4, 1.1);
    for (const c of [-0.14, 0, 0.14]) part(g, CONE, bone, s * 1.2 + c, -0.2, 1.33, 0.07, 0.44, 0.07, Math.PI / 2);
  }
  part(g, CONE, fur, 0, 0.04, 1.2, 0.44, 1, 0.44, Math.PI / 2);
}, { on: (w, v) => v.wolf });
