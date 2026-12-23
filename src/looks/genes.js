// What each mutation looks like, by its key (sim/genes/list.js has what each does). Every part of an entry can be left out:
//   grow(b, n)   puts its pieces on the body: n is how many of the mutation the worm has, and b the WormView's builder
//                (see trimmings.js), with b.base, the worm's own colour, b.dark, a dark shade of it, and b.skin, what
//                its balls are painted with
//   stand        how far it holds the worm off the ground
//   paint(c, k)  changes the colours the worm's painted in: c is one of the three (k: which)
//   glow(c, t, w) makes it shine when there's nothing more urgent for its glow to show: sets c, at time t
import * as THREE from '../../vendor/three.module.min.js';
import { lam, lit, part, both, BLACK, BALL, BOX, CONE } from './build.js';

const RING = new THREE.TorusGeometry(1, 0.09, 4, 9), WHITE = new THREE.MeshLambertMaterial({ color: 0xffffff });
// A bat's wing: a ragged triangle, drawn flat and stood up by whoever uses it.
const WING = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0.3); for (const [x, y] of [[0.5, 0.42], [0.36, 0.05], [0.22, 0.16], [0.08, -0.18], [-0.1, 0.06], [-0.3, -0.25], [-0.5, 0.3]]) sh.lineTo(x, y); return new THREE.ShapeGeometry(sh); })();

// Ways for limbs to move: legs swinging back and forth in turn, and wings or arms beating up and down.
const stride = (legs, phase) => (t) => legs.forEach((leg, k) => { leg.rotation.x = 0.6 * Math.sin(t * 11 + phase + k * Math.PI); });
const beat = (limbs, phase) => (t) => limbs.forEach((limb, k) => { limb.rotation.z = (k ? -1 : 1) * (0.25 + 0.55 * Math.sin(t * 13 + phase)); });
// Joints: a limb on each side of a ball, hinged at (x, y, z). fill(limb, side) puts the shapes in.
const pair = (g, x, y, z, fill) => both((s) => { const limb = new THREE.Group(); limb.position.set(s * x, y, z); fill(limb, s); g.add(limb); return limb; });
const times = (n, most, fn) => { for (let k = 0; k < Math.min(n, most); k++) fn(k); };
const eye = (g, x, y, z, r) => { part(g, BALL, WHITE, x, y, z, r); part(g, BALL, BLACK, x + Math.sign(x) * r * 0.06, y + r * 0.15, z + r * 0.85, r * 0.5); };

export default {
  // Spider legs: four thin black pairs, each bent at the knee. (More of the mutation, more pairs further back.)
  spider: { grow: (b, n) => times(n * 4, 12, (k) => b.put(2 + k, (g) => { const black = lam(0x181418), legs = pair(g, 0, 0, 0, (leg, s) => { part(leg, BOX, black, s * 1.2, 0.25, 0, 0.15, 1, 0.15, 0, 0, -s); part(leg, BOX, black, s * 1.8, -0.25, 0, 0.13, 1.6, 0.13, 0, 0, s * 0.26); }); return (t) => legs.forEach((leg, i) => { leg.rotation.y = 0.35 * Math.sin(t * 16 + k * 1.3 + i * Math.PI); }); })) },
  // A person's legs: a pair in trousers and shoes, under the middle. (More: more pairs.)
  human: { stand: 0.7, grow: (b, n) => times(n, 4, (k) => b.put([4, 2, 6, 3][k], (g) => stride(pair(g, 0.45, -0.5, 0, (leg) => { part(leg, BOX, lam(0x2c4a9a), 0, -0.8, 0, 0.36, 1.6, 0.36); part(leg, BOX, lam(0x5a2a14), 0, -1.6, 0.18, 0.42, 0.26, 0.8); }), k * 2))) },
  // A horse's legs: four, brown with dark hooves, a pair to the fore and a pair behind.
  horse: { stand: 0.7, grow: (b, n) => times(n * 2, 4, (k) => b.put(k % 2 ? -3 - (k >> 1) * 2 : 2 + (k >> 1) * 2, (g) => { const hide = lam(0x7a4a22); return stride(pair(g, 0.5, -0.4, 0, (leg) => { part(leg, BOX, hide, 0, -0.5, 0, 0.3, 1, 0.3); part(leg, BOX, hide, 0, -1.25, 0.05, 0.22, 0.7, 0.22); part(leg, BOX, lam(0x1c1410), 0, -1.68, 0.05, 0.32, 0.22, 0.36); }), k * 1.6); })) },
  // Bat wings: a dark pair that flap.
  wings: { grow: (b, n) => times(n, 3, (k) => b.put(2 + k * 2, (g) => { const skin = lam(0x3a2048, { side: THREE.DoubleSide }); return beat(pair(g, 0.6, 0.5, 0, (wing, s) => { part(wing, WING, skin, s * 2.6, 0, 0, s * 5.2, 3.4, 1, -Math.PI / 2); part(wing, BOX, lam(0x201028), s * 2.5, 0.03, 1, 5.2, 0.14, 0.14, 0, s * -0.36); }), k); })) },
  fin: { grow: (b, n) => times(n, 4, (k) => b.put(5 + k * 2, (g) => { part(g, CONE, lam(0x6a7a8a), 0, 1.9, -0.3, 0.2, 2.4, 1.3, -0.4); })) },
  // Bright warts, the colours of things that shouldn't be eaten.
  poison: { grow: (b, n) => b.every(1, (g, seg) => { const wart = lit(seg % 2 ? 0xc040f0 : 0x60e028); times(1 + n, 4, (j) => { const a = seg * 2.4 + j * 1.9; part(g, BALL, wart, Math.sin(a) * 0.82, 0.45 + 0.35 * Math.cos(j * 2.1 + seg), Math.cos(a) * 0.5, 0.2); }); }) },
  // Pale and sharp, all down its back.
  spikes: { grow: (b, n) => b.every(1, (g) => { for (const a of n > 1 ? [-1.1, -0.55, 0, 0.55, 1.1] : [-0.75, 0, 0.75]) part(g, CONE, lam(0xf4f0e0), Math.sin(a) * 1.25, Math.cos(a) * 1.25, 0, 0.16, 0.75, 0.16, 0, 0, -a); }) },
  // Tufts in a darker shade of its own colour, everywhere.
  fur: { grow: (b, n) => { const tuft = (g, seg) => { const hair = lam(b.dark); times(6 + n * 2, 14, (j) => { const a = -1.9 + (3.8 * ((j * 7 + seg * 3) % 11)) / 10, f = ((j * 5 + seg) % 7) / 7 - 0.5; part(g, CONE, hair, Math.sin(a) * 1.02, Math.cos(a) * 1.02, f * 0.9, 0.11, 0.42, 0.11, f * 0.9, 0, -a); }); }; b.put(0, (g) => tuft(g, 0)); b.every(1, tuft); } },
  // Another head: the first on the tail, looking back the way it came; any more sprout along its back.
  head: { grow: (b, n) => times(n, 5, (k) => {
    const s = k % 2 ? 1 : -1, face = (g) => { part(g, BALL, b.skin[0], 0, 0, 0, 1.08); for (const e of [-1, 1]) eye(g, e * 0.41, 0.45, 0.76, 0.32); };
    if (k === 0) b.put(-1, (g) => { const h = new THREE.Group(); face(h); h.position.set(0, 0.1, -0.7); h.rotation.y = Math.PI; g.add(h); }, { big: true });
    else b.put(1 + k * 2, (g) => { const h = new THREE.Group(); face(h); h.position.set(s * 0.75, 1.35, 0); h.rotation.set(0, s * 0.5, -s * 0.45); h.scale.setScalar(0.8); part(g, BOX, b.skin[1], s * 0.4, 0.75, 0, 0.5, 0.9, 0.5, 0, 0, -s * 0.5); g.add(h); });
  }) },
  // Dark slits behind the head.
  gills: { grow: (b) => b.put(1, (g) => { for (const s of [-1, 1]) for (let j = 0; j < 3; j++) part(g, BOX, lam(0x501828), s * 0.93, 0.15, -0.3 + j * 0.3, 0.1, 0.7, 0.08, 0, 0, s * 0.25); }) },
  // A snail's, on its back.
  shell: { grow: (b, n) => times(n, 3, (k) => b.put(4 + k * 2, (g) => { part(g, BALL, lam(0xa8743c), 0, 1.5, 0, 0.9, 1.25, 1.35); for (const s of [-1, 1]) part(g, BALL, lam(0x6a4420), s * 0.72, 1.5, 0, 0.3, 0.75, 0.8); })) },
  glow: { glow: (c) => c.setRGB(0, 0.5, 0.22) },
  // Purple arms that wave.
  tentacles: { grow: (b, n) => times(n, 3, (k) => b.put(3 + k * 2, (g) => { const flesh = lam(0x9a4ab0); return beat(pair(g, 0.8, 0.1, 0, (arm, s) => { part(arm, BOX, flesh, s * 0.7, 0, 0, 1.4, 0.26, 0.26); part(arm, BOX, flesh, s * 1.9, 0.2, 0, 1.2, 0.2, 0.2, 0, 0, s * 0.5); part(arm, BALL, flesh, s * 2.5, 0.5, 0, 0.2); }), k * 2); })) },
  // A scorpion's sting, curled up over the tail.
  stinger: { grow: (b) => b.put(-1, (g) => { const red = lam(0x7a1c14); part(g, BOX, red, 0, 0.9, -0.5, 0.5, 1.6, 0.5, 0.5); part(g, BOX, red, 0, 2, -0.3, 0.42, 1.3, 0.42, -0.7); part(g, CONE, lam(0x201010), 0, 2.4, 0.5, 0.3, 0.9, 0.3, 1.9); }, { big: true }) },
  // Coils round it.
  springy: { grow: (b) => b.every(1, (g) => { part(g, RING, lam(0xb8c0cc), 0, 0, 0, 1.12, 1.12, 1.12, 0, 0.25); }) },
  // Green slime dripping off it.
  sticky: { grow: (b) => b.every(1, (g, seg) => { for (let j = 0; j < 3; j++) { const a = seg * 1.7 + j * 2.1; part(g, BALL, lam(0x7ad020), Math.sin(a) * 0.8, -0.55 - 0.25 * (j % 2), Math.cos(a) * 0.5, 0.22, 0.34, 0.22); } }) },
  // All the way down.
  eyes: { grow: (b) => b.every(1, (g) => { for (const s of [-1, 1]) { part(g, BALL, WHITE, s * 0.62, 0.72, 0, 0.3); part(g, BALL, BLACK, s * 0.72, 0.88, 0.08, 0.14); } }) },
  antlers: { grow: (b) => b.put(0, (g) => { const horn = lam(0xa8804a); for (const s of [-1, 1]) { part(g, BOX, horn, s * 0.9, 1.3, -0.1, 0.2, 1.8, 0.2, 0, 0, s * -0.55); part(g, BOX, horn, s * 1.65, 1.8, -0.1, 0.16, 1, 0.16, 0, 0, s * -1.25); part(g, BOX, horn, s * 1.35, 2.45, -0.1, 0.16, 0.9, 0.16, 0, 0, s * 0.35); } }) },
  // A shine on every ball.
  rubber: { grow: (b) => b.every(1, (g) => { part(g, BALL, lit(0xffffff), 0.35, 0.82, 0.2, 0.26, 0.12, 0.2); }) },
  // The colour of the road.
  camo: { paint: (c, k) => c.lerp(new THREE.Color(k === 1 ? 0x56565c : 0x66666c), 0.85) },
  // Grey plates.
  thick: { grow: (b) => b.every(1, (g) => { part(g, BALL, lam(0x7a7a80), 0, 0.5, 0, 1, 0.72, 0.8); }) },
  // A horseshoe magnet on its head.
  magnetic: { grow: (b) => b.top(1.45, (g) => { const red = lam(0xd82020); part(g, BOX, red, 0, 0.18, -0.1, 1.4, 0.36, 0.36); for (const s of [-1, 1]) { part(g, BOX, red, s * 0.52, 0.65, -0.1, 0.36, 0.7, 0.36); part(g, BOX, lam(0xc8ccd4), s * 0.52, 1.15, -0.1, 0.36, 0.34, 0.36); } }) },
  // A megaphone for a mouth.
  loud: { grow: (b) => b.put(0, (g) => { part(g, CONE, lam(0xe8e8e8), 0, -0.05, 1.5, 0.75, 1.3, 0.75, -Math.PI / 2); part(g, CONE, lam(0xd82020), 0, -0.05, 1.95, 0.9, 0.3, 0.9, -Math.PI / 2); }) },
  arms: { grow: (b) => b.put(1, (g) => beat(pair(g, 0.85, 0.1, 0.3, (arm, s) => { part(arm, BOX, b.skin[1], s * 0.25, 0, 0.2, 0.5, 0.2, 0.2); part(arm, BOX, b.skin[1], s * 0.5, 0, 0.5, 0.2, 0.2, 0.5); }), 0)) },
  beak: { grow: (b) => b.put(0, (g) => { part(g, CONE, lam(0xf08020), 0, 0.05, 1.3, 0.42, 1, 0.3, Math.PI / 2); }) },
  // And no legs to go with them.
  hooves: { grow: (b, n) => times(n * 2, 4, (k) => b.put(k % 2 ? -3 - (k >> 1) : 2 + (k >> 1), (g) => { for (const s of [-1, 1]) part(g, BOX, lam(0x1c1410), s * 0.55, -0.85, 0, 0.42, 0.34, 0.5); })) },
  // Its colours won't settle.
  unstable: { glow: (c, t, w) => c.setHSL((t * 0.9 + w.idx * 0.13) % 1, 1, 0.22 + 0.1 * Math.sin(t * 23)) },
  regen: { glow: (c, t) => c.setRGB(0, 0.14 + 0.12 * Math.sin(t * 5), 0) },
  // Leaves down its back.
  photo: { grow: (b) => b.every(2, (g, seg) => { for (const s of [-1, 1]) part(g, BALL, lam(0x38b030), s * 0.5, 1.15, 0, 0.6, 0.08, 0.3, 0, 0.5 * s + seg, s * -0.6); }) },
};
