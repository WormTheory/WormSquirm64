// Mutations that grow something: legs, wings, tails, hands. (index.js says what can go in an entry.)
import * as THREE from '../../../vendor/three.module.min.js';
import { lam, lit, part, rod, BALL, BOX, CONE, TUBE, DISC } from '../build.js';
import { makeParrot } from '../beasts.js';
import { sign } from '../vehicles.js';
import { joint, jointed, pair, stride, times, eye, glove } from './parts.js';

const SIDE = Math.PI / 2;
// The edge of a bat's wing, from the shoulder: the wrist, the tip, and back along the ends of the fingers. (Out to the side, and forward.)
const EDGE = [[0, 0.4], [2.2, 1.5], [6, 0.8], [4.7, -0.2], [4.6, -2], [3.2, -1.2], [2.6, -2.7], [1.4, -1.5], [0.2, -2]], WING = new THREE.ShapeGeometry(new THREE.Shape(EDGE.map(([x, y]) => new THREE.Vector2(x, y))));

export default {
  // Eight black legs with red knees, going nineteen to the dozen. (More of the mutation, two more pairs each, further back.)
  spider: { stand: 0.28, grow: (b, n) => times(2 + n * 2, 10, (k) => b.put(1 + k, (g) => { const black = lam(0x181418), red = lam(0xc02028), legs = pair(g, 0.5, 0.1, 0, (leg, s) => { part(leg, BOX, black, s * 0.95, 0.68, 0, 0.3, 2.4, 0.3, 0, 0, -s * 0.95); part(leg, BALL, red, s * 1.9, 1.35, 0, 0.27); part(leg, BOX, black, s * 2.32, -0.12, 0, 0.22, 3.1, 0.22, 0, 0, s * 0.28); }); return (t) => legs.forEach((leg, i) => { const a = t * 17 + k * 1.7 + i * Math.PI; leg.rotation.y = 0.4 * Math.sin(a); leg.rotation.z = (i ? 1 : -1) * 0.14 * Math.max(0, Math.cos(a)); }); }, { big: true })) },
  // Two people's legs, in jeans and running shoes, like the front and the back of a pantomime horse. (More: more people.)
  human: { stand: 0.75, grow: (b, n) => times(1 + n, 4, (k) => b.put([2, -4, 4, 6][k], (g) => {
    const jeans = lam(0x2c52b8), shoe = lam(0xd82020), white = lam(0xffffff), legs = pair(g, 0.5, -0.45, 0, (leg) => { part(leg, BOX, jeans, 0, -0.45, 0, 0.56, 1.05, 0.56); const shin = joint(leg, 0, -0.9, 0); part(shin, BOX, jeans, 0, -0.38, 0, 0.46, 0.95, 0.46); part(shin, BOX, white, 0, -0.88, 0, 0.42, 0.2, 0.42); part(shin, BOX, shoe, 0, -1.08, 0.3, 0.6, 0.32, 1.25); part(shin, BOX, white, 0, -1.24, 0.3, 0.64, 0.1, 1.3); leg.userData.shin = shin; });
    return (t) => legs.forEach((leg, i) => { const a = t * 11 + k * 2 + i * Math.PI; leg.rotation.x = 0.65 * Math.sin(a) - 0.15; leg.userData.shin.rotation.x = 0.55 + 0.5 * Math.cos(a); });
  }, { big: true })) },
  // A horse's: legs, a pair to the fore and a pair behind, a mane and a tail.
  horse: { stand: 0.75, grow: (b, n) => {
    const hide = lam(0x8a5228), dark = lam(0x2c1a10), sock = lam(0xf4ecd8);
    times(1 + n, 4, (k) => b.put([2, -3, 4, 6][k], (g) => stride(pair(g, 0.55, -0.35, 0, (leg) => { part(leg, BOX, hide, 0, -0.5, 0, 0.5, 1.15, 0.55); part(leg, BOX, hide, 0, -1.3, 0.05, 0.34, 0.75, 0.34); part(leg, BOX, sock, 0, -1.72, 0.05, 0.4, 0.42, 0.42); part(leg, BOX, dark, 0, -2.06, 0.1, 0.5, 0.3, 0.6); }), k * 1.6), { big: true }));
    for (const seg of [0, 1, 2]) b.put(seg, (g) => { for (const z of [-0.6, 0, 0.6]) part(g, CONE, dark, 0.1, 1.1, z - 0.15, 0.24, 1.05, 0.3, -0.75, 0, -0.35); });
    b.put(-1, (g) => { const list = jointed(joint(g, 0, 0.3, -0.4), 4, 0.8, (j, k) => { part(j, BOX, dark, 0, 0.4, 0, 0.5 + 0.1 * k, 0.95, 0.34 - k * 0.05); }); return (t) => list.forEach((j, k) => { j.rotation.x = k ? -0.38 : -0.75; j.rotation.z = 0.35 * Math.sin(t * 5 - k * 0.7); }); }, { big: true });
  } },
  // And no legs to go with them. Shod.
  hooves: { stand: 0.16, grow: (b, n) => times(2 + n * 2, 8, (k) => b.put(1 + k * 2, (g) => { const black = lam(0x241a14), steel = lam(0xc8ccd8); return stride(pair(g, 0.62, -0.35, 0, (hoof) => { part(hoof, new THREE.CylinderGeometry(0.42, 0.58, 0.72, 7), black, 0, -0.5, 0.05); part(hoof, TUBE, steel, 0, -0.88, 0.08, 0.6, 0.12, 0.62); part(hoof, TUBE, lam(0xe8dcc0), 0, -0.12, 0, 0.5, 0.2, 0.5); }), k * 1.4); }, { big: true })) },
  // A bat's, held up and beating: a sheet of skin, over an arm and three long fingers.
  wings: { grow: (b, n) => times(n, 3, (k) => b.put(2 + k * 2, (g) => {
    const skin = lam(0x9a50d0, { side: THREE.DoubleSide }), bone = lam(0x3a1a58), wings = pair(g, 0.45, 0.6, 0, (wing, s) => {
      const w = joint(wing), at = ([x, z]) => [s * x, 0, z]; w.rotation.x = -0.5; part(w, WING, skin, 0, 0, 0, s, 1, 1, SIDE);
      for (const [a, c, thick] of [[EDGE[0], EDGE[1], 0.34], [EDGE[1], EDGE[2], 0.26], [EDGE[1], EDGE[4], 0.2], [EDGE[1], EDGE[6], 0.2]]) rod(part(w, BOX, bone), ...at(a), ...at(c), thick);
    });
    return (t) => wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.4 + 0.65 * Math.sin(t * 12 + k)); });
  }, { big: true })) },
  // A shark's, and a tail to match.
  fin: { grow: (b, n) => { times(n, 4, (k) => b.put(3 + k * 2, (g) => { part(g, CONE, lam(0x5a6a7c), 0, 2.2, -0.4, 0.28, 3.2, 1.7, -0.42); }, { big: true })); b.put(-1, (g) => { const grey = lam(0x5a6a7c); for (const s of [-1, 1]) part(g, CONE, grey, 0, s * 0.9 + 0.2, -1.5, 0.16, 2, 0.8, s > 0 ? -0.75 : -Math.PI + 0.75); }, { big: true }); } },
  // Purple arms that wave, with suckers.
  tentacles: { grow: (b, n) => times(1 + n, 4, (k) => b.put(1 + k * 2, (g) => {
    const flesh = lam(0xa040b8), pale = lam(0xf0b0e0), arms = pair(g, 0.7, 0.2, 0, () => {}).map((arm, i) => { arm.rotation.z = i ? -1.1 : 1.1; return jointed(arm, 5, 1.05, (j, m) => { const r = 0.5 - m * 0.075; part(j, TUBE, flesh, 0, 0.55, 0, r, 1.2, r); for (const h of [0.25, 0.7]) part(j, BALL, pale, 0, h, r, r * 0.42, r * 0.42, 0.1); }); });
    return (t) => arms.forEach((list, i) => list.forEach((j, m) => { j.rotation.z = (i ? 1 : -1) * (m ? 0.34 * Math.sin(t * 4.5 - m * 0.9 + k * 1.7 + i) : 0.2 * Math.sin(t * 3 + k)); j.rotation.x = 0.3 * Math.sin(t * 3.3 - m * 0.7 + i * 2 + k); }));
  })) },
  // As small as a dinosaur's, and very pleased to be here.
  arms: { grow: (b, n) => times(n, 3, (k) => b.put(1 + k * 2, (g) => { const white = lam(0xffffff), arms = pair(g, 0.9, 0.35, 0.15, (arm, s) => { part(arm, BOX, b.skin[1], s * 0.35, 0.05, 0.1, 0.8, 0.3, 0.3, 0, 0, s * 0.3); const hand = joint(arm, s * 0.72, 0.22, 0.15); part(hand, BOX, b.skin[1], 0, 0.25, 0, 0.26, 0.6, 0.26); const at = joint(hand, 0, 0.5, 0); glove(at, white, 0.34); arm.userData.hand = hand; }); return (t) => arms.forEach((arm, i) => { arm.userData.hand.rotation.z = (i ? -1 : 1) * 0.55 * Math.sin(t * 9 + i * 0.6); arm.rotation.z = (i ? 1 : -1) * 0.12 * Math.sin(t * 9); }); }, { big: true })) },
  // A scorpion's, arched right over its back and looking for somebody.
  stinger: { grow: (b, n) => times(n, 3, (k) => b.put(-1 - k * 2, (g) => {
    const red = lam(0x9a2018), dark = lam(0x4a1010), root = joint(g, 0, 0.1, -0.3), list = jointed(root, 6, 0.88, (j, m) => { const r = 0.56 - m * 0.05; part(j, BALL, m % 2 ? dark : red, 0, 0.42, 0, r, 0.62, r); }), tip = joint(list[5], 0, 0.95, 0);
    part(tip, BALL, red, 0, 0.15, 0, 0.52, 0.6, 0.52); part(tip, CONE, lam(0xf8e060), 0, 0.85, 0.12, 0.2, 0.95, 0.2, 0.35);
    return (t) => { const jab = Math.max(0, Math.sin(t * 2.6 + k)) ** 14; list.forEach((j, m) => { j.rotation.x = (m ? 0.42 : -0.95) + 0.09 * Math.sin(t * 3 - m * 0.6) + (m > 2 ? 0.28 * jab : 0); j.rotation.z = 0.07 * Math.sin(t * 2.2 - m * 0.5); }); };
  }, { big: true })) },
  // Another head: the first on the tail, looking back the way it came; any more sprout along its back.
  head: { grow: (b, n) => times(n, 5, (k) => {
    const s = k % 2 ? 1 : -1, face = (g) => { part(g, BALL, b.skin[0], 0, 0, 0, 1.08); for (const e of [-1, 1]) eye(g, e * 0.41, 0.45, 0.76, 0.32); };
    if (k === 0) b.put(-1, (g) => { const h = new THREE.Group(); face(h); h.position.set(0, 0.1, -0.7); h.rotation.y = Math.PI; g.add(h); }, { big: true });
    else b.put(1 + k * 2, (g) => { const h = new THREE.Group(); face(h); h.position.set(s * 0.75, 1.35, 0); h.rotation.set(0, s * 0.5, -s * 0.45); h.scale.setScalar(0.8); part(g, BOX, b.skin[1], s * 0.4, 0.75, 0, 0.5, 0.9, 0.5, 0, 0, -s * 0.5); g.add(h); });
  }) },
  // A lizard's: blue and black, with a point on it. (It's got two balls at the end of it that come off with it, and grow back.)
  tail: {
    swell: (i, n, w) => (i < n - 4 || !(w.docked > 0) ? 1 : Math.max(0.02, 1 - w.docked / 14) ** 1.5),
    grow: (b) => {
      const blue = lam(0x1890ff, { emissive: 0x002850 }), black = lam(0x101018);
      for (const k of [1, 2, 3, 4]) b.put(-k, (g) => { part(g, BALL, k % 2 ? blue : black, 0, 0, 0, 1.08); part(g, TUBE, k % 2 ? black : blue, 0, 0, 0, 1.12, 0.3, 1.12, SIDE); });
      b.put(-1, (g) => { const tip = joint(g, 0, 0, -0.6); part(tip, CONE, blue, 0, 0, -1.7, 0.85, 3.4, 0.85, -SIDE); part(tip, CONE, black, 0, 0, -2.9, 0.3, 1.2, 0.3, -SIDE); return (t) => { tip.rotation.y = 0.55 * Math.sin(t * 6); }; });
      b.put(-5, (g) => { part(g, TUBE, lam(0xf8f4e8), 0, 0, -0.5, 0.95, 0.7, 0.95, SIDE); part(g, BALL, lam(0xd02020), 0, 0.1, -0.88, 0.35, 0.35, 0.1); }, { on: (w) => w.docked > 0 });
    },
  },
  // Red gloves on springs, one each side. (They both go out at once.)
  gloves: { grow: (b, n) => times(n, 2, (k) => b.put(1 + k * 3, (g) => {
    const red = lam(0xe01c1c), steel = lam(0xc0c8d0);
    let at = -9;
    const arms = pair(g, 0.8, 0.45, 0, (arm, s) => { arm.rotation.y = s * 0.75; const coil = joint(arm), fist = joint(arm); for (let i = 0; i < 7; i++) part(coil, BOX, steel, 0, i % 2 ? 0.14 : -0.14, (i + 0.5) / 7, 0.5, 0.12, 0.16, 0, 0, i % 2 ? 0.4 : -0.4); part(fist, BALL, red, 0, 0, 0.6, 0.85, 0.8, 0.95); part(fist, BALL, red, -s * 0.7, 0.15, 0.55, 0.3, 0.34, 0.5); part(fist, TUBE, lam(0xffffff), 0, 0, -0.2, 0.55, 0.35, 0.55, SIDE); arm.userData = { coil, fist }; });
    return (t, w) => { if (w.punch > 0) { if (t - at > 0.45) at = t; } const e = t - at, out = e < 0.12 ? e / 0.12 : Math.max(0, 1 - (e - 0.12) / 0.3); arms.forEach((arm, i) => { const { coil, fist } = arm.userData, z = 0.8 + 4 * out; fist.position.set(0, (1 - out) * 0.3 * Math.sin(t * 9 + i * Math.PI), z); coil.scale.z = z; }); };
  }, { big: true })) },
  // Striped jersey, eye mask, white gloves feeling about for something; and a bag for it.
  thief: { grow: (b) => {
    for (const k of [1, 2, 3]) b.put(k, (g) => { part(g, TUBE, lam(0x141418), 0, 0, 0.32, 1.02, 0.36, 1.02, SIDE); part(g, TUBE, lam(0xf4f4f4), 0, 0, -0.08, 1.07, 0.36, 1.07, SIDE); part(g, TUBE, lam(0x141418), 0, 0, -0.45, 1.01, 0.36, 1.01, SIDE); });
    b.put(0, (g) => { part(g, TUBE, lam(0x101014), 0, 0.42, 0, 0.99, 0.5, 0.99); for (const s of [-1, 1]) part(g, BOX, lam(0x101014), s * 0.35, 0.45, -1.25, 0.2, 0.2, 0.9, 0.3, s * 0.5); });
    b.put(1, (g) => { const white = lam(0xffffff), arms = pair(g, 0.9, 0.2, 0.2, (arm, s) => { arm.rotation.z = -s * 0.9; part(arm, BOX, lam(0x141418), 0, 0.7, 0, 0.3, 1.5, 0.3); const hand = joint(arm, 0, 1.4, 0); glove(hand, white, 0.44); arm.userData.hand = hand; }); return (t) => arms.forEach((arm, i) => { arm.rotation.x = 0.7 + 0.45 * Math.sin(t * 6 + i * 2.2); arm.userData.hand.rotation.z = 0.5 * Math.sin(t * 12 + i); }); }, { big: true });
    b.put(5, (g) => { const sack = joint(g, 0, 0.9, 0), tan = lam(0xc89c58); part(sack, BALL, tan, 0, 0.9, 0, 1.15, 1.05, 1.1); part(sack, CONE, tan, 0, 2.05, 0, 0.55, 0.8, 0.55, Math.PI); part(sack, TUBE, lam(0x5a3818), 0, 1.75, 0, 0.36, 0.18, 0.36); const s = sign('$', { w: 32, h: 32, size: 26, back: '#c89c58', ink: '#184018', edge: false }); s.position.set(0, 1, -1.12); s.rotation.y = Math.PI; sack.add(s); return (t) => { sack.rotation.z = 0.12 * Math.sin(t * 7); }; }, { big: true });
  } },
  // An elephant's, and its ears.
  trunk: { grow: (b, n) => b.put(0, (g) => {
    const grey = lam(0x98a4d0), pink = lam(0xf0a0b0), root = joint(g, 0, -0.05, 0.9), ears = pair(g, 0.75, 0.4, -0.15, (ear, s) => { part(ear, BALL, grey, s * 1.05, 0.1, 0, 1.15, 1.3, 0.16); part(ear, BALL, pink, s * 1.05, 0.05, 0.1, 0.8, 0.95, 0.12); });
    root.rotation.x = 1.25;
    const list = jointed(root, 6 + n, 0.55, (j, k) => { const r = 0.44 - k * 0.045; part(j, TUBE, grey, 0, 0.3, 0, r, 0.66, r); part(j, TUBE, lam(0x6c78a8), 0, 0.05, 0, r * 1.1, 0.08, r * 1.1); });
    return (t) => { list.forEach((j, k) => { j.rotation.x = -0.3 * (0.5 + 0.5 * Math.sin(t * 2.2)) + 0.22 * Math.sin(t * 4 - k * 0.8); j.rotation.z = 0.16 * Math.sin(t * 3 - k * 0.5); }); ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (0.35 + 0.35 * Math.sin(t * 5)); }); };
  }) },
  // Wheels, in pairs, that go round as far as it goes along.
  wheels: { stand: 0.32, grow: (b, n) => times(2 + n, 4, (k) => b.put([1, -3, 4, 6][k], (g) => {
    part(g, BOX, lam(0x707888), 0, -0.75, 0, 2.7, 0.2, 0.2);
    const list = pair(g, 1.35, -0.75, 0, (wheel, s) => { part(wheel, TUBE, lam(0x202024), 0, 0, 0, 0.95, 0.42, 0.95, 0, 0, SIDE); part(wheel, TUBE, lam(0xe02828), s * 0.05, 0, 0, 0.62, 0.42, 0.62, 0, 0, SIDE); for (let i = 0; i < 2; i++) part(wheel, BOX, lam(0xf8f0d0), s * 0.12, 0, 0, 0.42, 0.18, 1.15, (i * Math.PI) / 2); });
    return (t, w) => { for (const wheel of list) wheel.rotation.x = (w.prog || 0) / 0.42 + (w.finished ? t * 6 : 0); };
  }, { big: true })) },
  // On a mast, going round so fast there's hardly anything to see.
  prop: { grow: (b, n) => times(n, 3, (k) => b.put(2 + k * 3, (g) => {
    const top = joint(g, 0, 2.7, 0); part(g, TUBE, lam(0xd8d020), 0, 1.7, 0, 0.16, 1.9, 0.16); part(g, BOX, lam(0x3a3e48), 0, 0.95, 0, 0.9, 0.35, 0.9); part(top, BALL, lam(0xe02828), 0, 0.05, 0, 0.32);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; part(top, BOX, lam(i ? 0xf0f0f0 : 0xe02828), 1.75 * Math.sin(a), 0, 1.75 * Math.cos(a), 0.5, 0.09, 3.3, 0, a, 0.25); }
    part(top, DISC, lit(0xffffff, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, 3.4, 3.4, 1, -SIDE);
    return (t) => { top.rotation.y = t * 17 + k; };
  }, { big: true })) },
  // Folded, it trails behind; up, it's as wide as the road's inside lane. (And a crest, to go with it.)
  peacock: {
    paint: (c, k) => c.set(k === 1 ? 0x0c5a98 : 0x1478c8),
    grow: (b, n) => {
      b.put(0, (g) => { for (const s of [-1, 0, 1]) { part(g, BOX, lam(0x106090), s * 0.3, 1.45, -0.1, 0.08, 1, 0.08, 0, 0, -s * 0.35); part(g, BALL, lit(0x30e0c0), s * 0.5, 2, -0.1, 0.2); } });
      b.put(-1, (g) => {
        const fan = joint(g, 0, 0.2, -0.3), list = Array.from({ length: 11 }, (_, k) => { const f = joint(fan), off = Math.abs(k - 5), long = 4.6 + 0.35 * n - off * 0.08; part(f, BOX, lam(0x2a8a4a), 0, long / 2, 0, 0.12, long, 0.05); part(f, BALL, lam(0x28a858), 0, long, 0.02 * k, 0.72, 1, 0.07); part(f, BALL, lit(0xe8b020), 0, long + 0.1, 0.02 * k + 0.01, 0.5, 0.62, 0.1); part(f, BALL, lit(0x18c8d8), 0, long + 0.15, 0.02 * k + 0.02, 0.36, 0.44, 0.12); part(f, BALL, lit(0x181878), 0, long + 0.18, 0.02 * k + 0.03, 0.2, 0.26, 0.14); return f; });
        let u = 0, was = 0;
        return (t, w) => { const want = w.fanned > 0 || w.finished ? 1 : 0; u += (want - u) * Math.min(1, Math.max(0, t - was) * 9); was = t; fan.rotation.x = -(1.38 - 1.2 * u) + 0.03 * Math.sin(t * 23) * u; list.forEach((f, k) => { f.rotation.z = (k - 5) * (0.045 + 0.255 * u) + (1 - u) * 0.05 * Math.sin(t * 3 + k); }); };
      }, { big: true });
    },
    show: (v, w) => v.spray(w.x, 2.2, w.z, [0x18c8d8, 0xe8b020, 0x28a858], { n: 14, speed: 5, up: 4 }),
  },
  // On its shoulder, or about where a shoulder would be.
  parrot: { grow: (b, n) => times(n, 3, (k) => b.put(2 + k * 2, (g) => { const p = makeParrot(k); p.position.set(0, 0.85, 0); p.scale.setScalar(1.7); g.add(p); return (t) => { const { head, beak, wings } = p.userData, talk = Math.sin(t * 1.7 + k * 2) > 0.55; head.rotation.set(0.25 * Math.sin(t * 7), 0.7 * Math.sin(t * 1.1 + k), 0); beak.rotation.x = talk ? 0.5 * Math.abs(Math.sin(t * 16)) : 0; p.position.y = 0.85 + 0.1 * Math.abs(Math.sin(t * 7)); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (talk ? 0.7 + 0.5 * Math.sin(t * 22) : 0.08); }); }; }, { big: true })), show: (v, w) => v.spray(w.x, 1.8, w.z, [0x20b040, 0xe02828, 0x2060e0, 0xf8d020], { n: 12, speed: 3, up: 5 }) },
};
