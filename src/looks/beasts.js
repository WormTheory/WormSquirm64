// Animals, and the giant hand.
import * as THREE from '../../vendor/three.module.min.js';
import { lam, lit, model, part, both, BLACK, BALL, BOX, CONE } from './build.js';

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
