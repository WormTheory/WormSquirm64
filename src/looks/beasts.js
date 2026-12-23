// Animals, and the giant hand.
import * as THREE from '../../vendor/three.module.min.js';
import { lam, lit, model, part, both, melt, BLACK, BALL, BOX, CONE, TUBE } from './build.js';

// A bird, built facing +z, with wings that can be flapped. size: about its length.
export function makeBird(size, body = 0x283a70, belly = 0xd8dce8) {
  const beak = new THREE.ConeGeometry(0.07, 0.26, 4), tail = new THREE.ConeGeometry(0.16, 0.5, 4), wing = new THREE.BoxGeometry(0.9, 0.04, 0.42);
  const g = model((g) => {
    part(g, BALL, lam(body), 0, 0, 0, 0.28, 0.24, 0.5);
    part(g, BALL, lam(belly), 0, -0.07, 0.05, 0.22, 0.18, 0.4);
    part(g, BALL, lam(body), 0, 0.2, 0.42, 0.18);
    part(g, beak, lam(0xf0a020), 0, 0.17, 0.66, 1, 1, 1, Math.PI / 2);
    for (const x of [-0.08, 0.08]) part(g, BALL, BLACK, x, 0.28, 0.54, 0.035);
    part(g, tail, lam(body), 0, 0.02, -0.6, 1, 1, 1, -Math.PI / 2);
    return { wings: both((side) => { const pivot = new THREE.Group(); pivot.position.set(side * 0.2, 0.1, 0); part(pivot, wing, lam(body), side * 0.45); g.add(pivot); return pivot; }) };
  });
  g.scale.setScalar(size);
  return g;
}
export function flap(bird, time, rate = 9) { bird.userData.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(time * rate) * 0.7; }); }

// A crudely made human hand, fingers down, on the end of an arm that reaches up out of sight.
// It can also be holding a jug, with water to pour from it, or a sticking plaster in its fingers.
export function makeHand() {
  const g = model((g) => {
    const skin = lam(0xe8b890), glass = lam(0xa8d8f0, { transparent: true, opacity: 0.75 });
    part(g, BOX, skin, 0, 302.4, 0, 1.7, 600, 1.4);                                        // arm (far taller than any camera can see the top of)
    part(g, BOX, skin, 0, 1.4, 0, 2.4, 2.2, 1.1);                                          // palm
    for (let i = 0; i < 4; i++) part(g, BOX, skin, -0.95 + i * 0.63, -0.3, 0.35, 0.5, 1.5, 0.5); // fingers
    part(g, BOX, skin, -1.5, 0.2, -0.3, 0.55, 1.3, 0.55, 0, 0, 0.5);                       // thumb
    const jug = new THREE.Group();
    part(jug, new THREE.CylinderGeometry(1.1, 0.9, 2.4, 7), glass, 0, -1.2, 0);
    part(jug, new THREE.TorusGeometry(0.7, 0.16, 4, 6), glass, -1.2, -1.1, 0);
    part(jug, BOX, glass, 1.2, -0.15, 0, 0.7, 0.3, 0.6);
    jug.position.set(1.4, 0.4, 0.4); g.add(jug);
    const water = part(g, BOX, lit(0x48a0f0, { transparent: true, opacity: 0.8 }), 0, 0, 0, 0.4, 1, 0.4), plaster = part(g, BOX, lam(0xe8c090), 0, -1.15, 0.35, 1.5, 0.12, 0.55);
    for (const m of [jug, water, plaster]) m.visible = false;
    return { jug, water, plaster };
  });
  g.scale.setScalar(0.8);
  return g;
}

// The monkey: round-headed and big-eared, arms up to carry its catch.
export const makeMonkey = () => model((g) => {
  const ball = new THREE.SphereGeometry(1, 8, 6), brown = lam(0x8a5a30), tan = lam(0xf0c898), at = (mat, ...a) => part(g, ball, mat, ...a);
  at(brown, 0, 1.25, 0, 0.55, 0.65, 0.5);                                      // body
  at(tan, 0, 1.2, 0.3, 0.36, 0.42, 0.3);                                       // tummy
  at(brown, 0, 2.2, 0, 0.55, 0.5, 0.5);                                        // head
  at(tan, 0, 2.12, 0.3, 0.4, 0.34, 0.3);                                       // face
  for (const s of [-1, 1]) { at(brown, s * 0.62, 2.3, 0, 0.26, 0.26, 0.12); at(tan, s * 0.62, 2.3, 0.06, 0.15, 0.15, 0.1); at(BLACK, s * 0.16, 2.24, 0.55, 0.06, 0.08, 0.05); } // ears and eyes
  return { arms: both((s) => at(brown, s * 0.65, 1.9, 0, 0.14, 0.5, 0.14)), legs: both((s) => at(brown, s * 0.25, 0.5, 0, 0.16, 0.45, 0.16)) };
});

// A hen: white, with a red comb and a yellow beak.
export const makeHen = () => model((g) => {
  const white = lam(0xf8f4ec), yellow = lam(0xf0b020), head = new THREE.Group();
  part(g, BALL, white, 0, 1.1, 0, 0.9, 0.85, 1.15);
  head.position.set(0, 1.9, 0.8); g.add(head);
  part(head, BALL, white, 0, 0, 0, 0.5); part(head, CONE, yellow, 0, -0.05, 0.6, 0.18, 0.5, 0.18, Math.PI / 2); part(head, BOX, lam(0xd82020), 0, 0.5, 0, 0.12, 0.35, 0.5);
  part(g, CONE, white, 0, 1.5, -1.1, 0.4, 0.9, 0.4, -0.9);
  for (const s of [-1, 1]) { part(head, BALL, BLACK, s * 0.3, 0.12, 0.35, 0.08); part(g, BOX, yellow, s * 0.3, 0.25, 0, 0.1, 0.5, 0.1); }
  return { head };
});
export const makeSnail = () => model((g) => {
  const skin = lam(0xc8c090);
  part(g, BALL, skin, 0, 0.3, 0.2, 0.45, 0.3, 1.2); part(g, BALL, lam(0xa8743c), 0, 0.95, -0.2, 0.3, 0.8, 0.85);
  for (const s of [-1, 1]) { part(g, BOX, skin, s * 0.2, 0.8, 1.15, 0.06, 0.6, 0.06); part(g, BALL, BLACK, s * 0.2, 1.12, 1.15, 0.09); }
});
export const makeFrog = () => model((g) => {
  const green = lam(0x40a838);
  part(g, BALL, green, 0, 0.6, 0, 1, 0.7, 1.1);
  for (const s of [-1, 1]) { part(g, BALL, green, s * 0.5, 1.2, 0.5, 0.32); part(g, BALL, BLACK, s * 0.5, 1.28, 0.75, 0.14); part(g, BALL, green, s * 0.95, 0.3, -0.3, 0.45, 0.3, 0.7); }
});

// A cat's head, very big, whose eyes can move; and one of its paws, on its own, with the pads underneath.
export const makeCat = () => model((g) => {
  const fur = lam(0xe88a30), stripe = lam(0xb05414), white = lam(0xfcf4e8), pink = lam(0xf090a0), slit = lit(0x101010);
  slit.userData.live = true; // (so that they're not melted into the rest)
  part(g, BALL, fur, 0, 0, 0, 3, 2.6, 2.4); part(g, BALL, pink, 0, -0.35, 2.75, 0.4, 0.28, 0.25);
  for (const s of [-1, 1]) {
    part(g, CONE, fur, s * 1.85, 2.5, 0, 1.05, 2.2, 0.75, 0, 0, -s * 0.25); part(g, CONE, pink, s * 1.8, 2.35, 0.4, 0.6, 1.5, 0.4, 0, 0, -s * 0.25);
    part(g, BALL, white, s * 0.62, -0.9, 2.05, 0.95, 0.75, 0.8); part(g, BALL, lit(0xc8e850), s * 1.18, 0.5, 1.85, 0.85, 0.8, 0.5);
    for (const j of [-1, 0, 1]) { part(g, BOX, white, s * 2.5, -0.85 + j * 0.3, 2.1, 2.6, 0.06, 0.06, 0, -s * 0.3, s * j * 0.14); part(g, BOX, stripe, s * 2.7, 0.4 + j * 0.6, 0.6, 0.5, 0.22, 1.2); }
  }
  for (const k of [-1, 0, 1]) part(g, BOX, stripe, k * 0.62, 2.1, 1.35, 0.26, 1, 0.3, -0.7, 0, -k * 0.2);
  const pupils = both((s) => part(g, BALL, slit, s * 1.18, 0.5, 2.26, 0.2, 0.62, 0.16));
  melt(g);
  return { pupils };
});
export const makePaw = () => melt(model((g) => { const fur = lam(0xe88a30), white = lam(0xfcf4e8), pink = lam(0xf090a0); part(g, BALL, fur, 0, 0.9, 0, 1.25, 1.05, 1.35); for (const k of [-1, 0, 1]) { part(g, BALL, white, k * 0.72, 0.5, 1, 0.5, 0.48, 0.6); part(g, BALL, pink, k * 0.72, 0.25, 1.35, 0.24, 0.2, 0.24); } part(g, BALL, pink, 0, 0.25, 0.5, 0.6, 0.25, 0.45); }));

// A shark, about six metres long. Its fin's top is 1.6 above its middle.
export const makeShark = () => melt(model((g) => {
  const grey = lam(0x5a6c80), pale = lam(0xe8eef4), white = lam(0xffffff);
  part(g, BALL, grey, 0, 0, 0, 1.05, 0.95, 3); part(g, BALL, pale, 0, -0.3, 0.2, 0.92, 0.78, 2.7); part(g, CONE, grey, 0, 0.05, 3, 0.75, 1.4, 0.6, Math.PI / 2);
  part(g, CONE, grey, 0, 1.25, -0.2, 0.18, 1.7, 0.95, -0.45); part(g, CONE, grey, 0, 0.75, -3.2, 0.14, 1.9, 0.7, -0.6); part(g, CONE, grey, 0, -0.4, -3.1, 0.12, 1.1, 0.5, -2.4);
  part(g, BALL, lam(0x801828), 0, -0.32, 2.35, 0.7, 0.34, 0.95); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42; part(g, CONE, white, Math.sin(a) * 0.68, -0.12, 2.3 + Math.cos(a) * 0.9, 0.12, 0.34, 0.12, Math.PI); part(g, CONE, white, Math.sin(a) * 0.62, -0.62, 2.25 + Math.cos(a) * 0.8, 0.11, 0.3, 0.11); }
  for (const s of [-1, 1]) { part(g, CONE, grey, s * 1.3, -0.25, 0.6, 0.6, 1.6, 0.14, 0, 0, s * -1.9); part(g, BALL, BLACK, s * 0.72, 0.35, 2, 0.15); for (let j = 0; j < 3; j++) part(g, BOX, lam(0x34424f), s * 1.02, 0, 1.15 - j * 0.24, 0.06, 0.6, 0.08); }
}));

// A dog, brown and white, that runs. It's about five metres from nose to tail.
export const makeDog = () => model((g) => {
  const brown = lam(0xa86a34), white = lam(0xf8f0e0), dark = lam(0x4a2c14), head = new THREE.Group(), tail = new THREE.Group();
  part(g, BALL, brown, 0, 2, -0.3, 0.95, 0.95, 1.8); part(g, BALL, white, 0, 1.7, 0.5, 0.82, 0.8, 1);
  head.position.set(0, 2.75, 1.7); g.add(head); part(head, BALL, brown, 0, 0, 0, 0.82, 0.76, 0.85); part(head, BALL, white, 0, -0.25, 0.75, 0.46, 0.38, 0.7); part(head, BALL, BLACK, 0, -0.08, 1.4, 0.2);
  part(head, BOX, lam(0xf06080), 0.12, -0.62, 1, 0.26, 0.5, 0.1); part(g, TUBE, lam(0xd82028), 0, 2.3, 1.2, 0.62, 0.22, 0.62, 0.7);
  for (const s of [-1, 1]) { part(head, BALL, dark, s * 0.8, -0.1, -0.05, 0.2, 0.68, 0.4, 0, 0, s * 0.2); part(head, BALL, white, s * 0.36, 0.28, 0.62, 0.2); part(head, BALL, BLACK, s * 0.36, 0.3, 0.76, 0.11); }
  tail.position.set(0, 2.5, -1.9); part(tail, CONE, brown, 0, 0.6, -0.2, 0.2, 1.5, 0.2, -0.3); g.add(tail);
  return { head, tail, legs: [[-0.55, 0.9], [0.55, 0.9], [-0.55, -1.3], [0.55, -1.3]].map(([x, z]) => { const leg = new THREE.Group(); leg.position.set(x, 1.6, z); part(leg, BOX, brown, 0, -0.75, 0, 0.36, 1.6, 0.36); part(leg, BALL, white, 0, -1.45, 0.12, 0.3, 0.2, 0.4); g.add(leg); return leg; }) };
});

// What's left of a worm that's been eaten: see-through, and a pale sort of the colour it was.
export const makeGhost = (colour) => model((g) => {
  const c = new THREE.Color(colour).lerp(new THREE.Color(0xe8f4ff), 0.55), pale = new THREE.MeshLambertMaterial({ color: c, emissive: c.clone().multiplyScalar(0.45), transparent: true, opacity: 0.58, depthWrite: false, flatShading: true }), hollow = lit(0x182038);
  for (const s of [-1, 1]) { part(g, BALL, hollow, s * 0.3, 0.12, 0.72, 0.17, 0.27, 0.1); part(g, BALL, pale, s * 0.95, -0.25, 0.35, 0.24, 0.24, 0.55); }
  part(g, BALL, hollow, 0, -0.35, 0.76, 0.15, 0.24, 0.1);
  return { body: [0, 1, 2, 3, 4, 5].map((i) => part(g, BALL, pale, 0, -i * 0.42, -i * 0.3, 0.82 - i * 0.12)) };
});

// A rabbit, in the colour of whoever it used to be, with a dark shade of it for the ears.
export const makeRabbit = (colour, dark) => model((g) => {
  const coat = lam(new THREE.Color(colour).lerp(new THREE.Color(0xffffff), 0.35).getHex()), white = lam(0xffffff), ears = new THREE.Group();
  part(g, BALL, coat, 0, 0.62, -0.25, 0.6, 0.6, 0.8); part(g, BALL, white, 0, 0.5, 0.18, 0.42, 0.42, 0.42); part(g, BALL, coat, 0, 1.22, 0.55, 0.45, 0.42, 0.45); part(g, BALL, white, 0, 0.75, -1.05, 0.28);
  part(g, BALL, lam(0xf07090), 0, 1.2, 1, 0.08); part(g, BOX, white, 0, 1, 0.94, 0.16, 0.18, 0.06);
  ears.position.set(0, 1.55, 0.45); g.add(ears); for (const s of [-1, 1]) { part(ears, BALL, coat, s * 0.2, 0.5, 0, 0.14, 0.62, 0.1, 0, 0, -s * 0.15); part(ears, BALL, lam(dark), s * 0.2, 0.5, 0.07, 0.08, 0.48, 0.06, 0, 0, -s * 0.15); part(g, BALL, BLACK, s * 0.26, 1.32, 0.88, 0.08); part(g, BALL, coat, s * 0.42, 0.18, 0.15, 0.2, 0.17, 0.5); }
  return { ears };
});

// A clown, with a pie. n: which of several it is.
export const makeClown = (n) => model((g) => {
  const [suit, spots, hair] = [[0xf8d028, 0xe02828, 0xf06018], [0x3088f0, 0xf8f8f8, 0x30c048], [0xf070b0, 0xf8f040, 0x3060f0], [0x38b858, 0xf8a020, 0xe02090]][n % 4].map((c) => lam(c)), white = lam(0xfcfcfc), red = lam(0xf02020), arm = new THREE.Group();
  part(g, BALL, suit, 0, 1, 0, 0.55, 0.62, 0.5); part(g, TUBE, white, 0, 1.52, 0, 0.5, 0.1, 0.5); part(g, BALL, white, 0, 1.92, 0, 0.42); part(g, BALL, red, 0, 1.9, 0.42, 0.14); part(g, BOX, red, 0, 1.68, 0.36, 0.34, 0.07, 0.08); part(g, CONE, suit, 0, 2.5, 0, 0.26, 0.6, 0.26); part(g, BALL, spots, 0, 2.82, 0, 0.11);
  for (const s of [-1, 1]) { part(g, BALL, hair, s * 0.44, 2.02, -0.05, 0.25); part(g, BALL, BLACK, s * 0.15, 2.04, 0.37, 0.06, 0.09, 0.05); part(g, BALL, spots, s * 0.22, 1.1 + s * 0.12, 0.42, 0.12); }
  part(arm, BOX, suit, 0, 0.1, 0.3, 0.2, 0.2, 0.7); part(arm, TUBE, lam(0xd8a850), 0, 0.28, 0.75, 0.32, 0.1, 0.32); part(arm, BALL, white, 0, 0.36, 0.75, 0.27, 0.16, 0.27); arm.position.set(0.5, 1.15, 0.1); g.add(arm); part(g, BOX, suit, -0.55, 1.05, 0.15, 0.2, 0.6, 0.2, -0.3);
  return { arm, feet: both((s) => { const f = part(g, BALL, red, s * 0.25, 0.14, 0.22, 0.2, 0.14, 0.46); part(g, BOX, suit, s * 0.22, 0.4, 0, 0.2, 0.5, 0.2); return f; }) };
});

// A parrot, on whatever it's standing on. (n: which of three sets of colours.)
export const makeParrot = (n = 0) => model((g) => {
  const [body, wing, chest] = [[0x18b040, 0x2060e8, 0xf8d020], [0xe02828, 0x2060e8, 0xf8d020], [0x2078e8, 0x18b040, 0xf8a020]][n % 3].map((c) => lam(c)), head = new THREE.Group(), beak = new THREE.Group();
  part(g, BALL, body, 0, 0.62, 0, 0.38, 0.55, 0.42, 0.25); part(g, BALL, chest, 0, 0.58, 0.18, 0.28, 0.42, 0.3, 0.25);
  for (const s of [-0.16, 0, 0.16]) part(g, BOX, s ? wing : body, s, 0.15, -0.62, 0.13, 0.08, 1.05, 0.55); // tail
  for (const s of [-1, 1]) part(g, BOX, lam(0x404040), s * 0.14, 0.05, 0.05, 0.1, 0.16, 0.24);
  head.position.set(0, 1.18, 0.12); g.add(head);
  part(head, BALL, body, 0, 0.12, 0, 0.36); part(head, CONE, chest, 0, 0.52, -0.08, 0.14, 0.42, 0.14, -0.4);
  for (const s of [-1, 1]) { part(head, BALL, lam(0xffffff), s * 0.24, 0.18, 0.16, 0.16); part(head, BALL, BLACK, s * 0.31, 0.2, 0.24, 0.07); }
  part(head, CONE, lam(0x282420), 0, 0.12, 0.42, 0.16, 0.42, 0.14, 2.1); beak.position.set(0, 0, 0.3); part(beak, CONE, lam(0x282420), 0, -0.02, 0.08, 0.12, 0.26, 0.11, 1.9); head.add(beak);
  return { head, beak, wings: both((s) => { const w = new THREE.Group(); w.position.set(s * 0.34, 0.85, 0); part(w, BALL, wing, s * 0.05, -0.28, -0.05, 0.12, 0.44, 0.34); g.add(w); return w; }) };
});
