// What the things on the road look like (sim/things has what they do). For each sort: make() builds one, facing +z and
// standing at the origin; draw(m, t, v, n), if there is one, is called for each of them, each time the picture's drawn, to
// turn it, bob it or whatever. t is the thing, n its one number, and v the RoadView (v.race, v.time).
import * as THREE from '../../vendor/three.module.min.js';
import { charOf } from '../characters.js';
import { lam, model, part, melt, mark, BLACK, BALL, BOX, ROCK, TUBE } from './build.js';
import { makeAnyHat, showHat } from './hats.js';
import { makeClown } from './beasts.js';

const tumble = (m, t, v) => m.children[0].rotation.set(v.time * 9, v.time * 7, 0);
const rolling = (geo, colour, r, y) => ({ make: () => model((g) => { part(g, geo, lam(colour), 0, y, 0, r); }), draw: tumble });

export default {
  peel: { make: () => model((g) => { part(g, new THREE.ConeGeometry(0.55, 0.3, 5), lam(0xf0d830), 0, 0.15, 0); }) },
  pebble: rolling(ROCK, 0x9a9aa4, 0.36, 0.4),
  homing: rolling(ROCK, 0xe03828, 0.4, 0.45),
  mole: { make: () => model((g) => { part(g, new THREE.ConeGeometry(0.75, 0.6, 6), lam(0x6a4424), 0, 0.3, 0); }), draw: tumble },
  glue: { make: () => model((g) => { part(g, new THREE.CylinderGeometry(1.6, 1.75, 0.12, 9), lam(0xc8d030, { transparent: true, opacity: 0.85 }), 0, 0.07, 0); }) },
  compost: { make: () => model((g) => { for (const [x, y, z, r] of [[0, 0.7, 0, 1.9], [1.1, 0.4, 0.5, 1.1], [-1, 0.45, -0.4, 1.2], [0.2, 1.5, 0.1, 0.9]]) part(g, ROCK, lam(0x5a3c1c), x, y, z, r, r * 0.75, r); }) },
  salt: { make: () => model((g) => { part(g, TUBE, lam(0xf8f8f4, { transparent: true, opacity: 0.9 }), 0, 0.06, 0, 2.1, 0.06, 2.1); }) },
  decoy: { make: () => model((g) => { for (let i = 0; i < 6; i++) part(g, ROCK, lam(i ? 0xe8a0b0 : 0xf0b0c0), 0, 0.42, -i * 0.5, 0.42 - i * 0.03); part(g, BALL, BLACK, 0.2, 0.62, 0.34, 0.09); }) },
  hole: { make: () => mark(0x08060a), draw(m, t, v, n) { m.scale.setScalar(n); } },
  // A baby worm, the colour of whoever's it is.
  baby: { make: () => model((g) => { for (const s of [-1, 1]) part(g, BALL, BLACK, s * 0.09, 0.32, 0.17, 0.045); return { balls: [0, 1, 2, 3].map((i) => part(g, BALL, lam(0xffffff), 0, 0.22, -i * 0.26, 0.22 - i * 0.03)) }; }), draw(m, t, v, n) {
    const o = v.race.worms[n];
    m.visible = !!o && !o.out;
    if (!m.visible) return;
    m.position.y = 0.05 * Math.abs(Math.sin(v.time * 14)); m.rotation.y = Math.atan2(o.x - t.x, o.z - t.z);
    const colour = charOf(o).color;
    if (m.userData.colour !== colour) { m.userData.colour = colour; for (const b of m.userData.balls) b.material.color.setHex(colour); }
  } },
  // The meteor, or most of it, sunk in the road and still smoking a bit.
  rock: { make: () => model((g) => {
    const m = new THREE.Group(); part(m, new THREE.IcosahedronGeometry(1, 1), lam(0x4a3a34), 0, 0.9, 0, 2.5, 2.1, 2.4); for (let k = 0; k < 6; k++) part(m, ROCK, lam(k % 2 ? 0x382c28 : 0x5c4a40), 2.3 * Math.cos(k * 1.05), 0.3, 2.3 * Math.sin(k * 1.05), 0.75, 0.55, 0.7); g.add(melt(m));
    return { smoke: [0, 1, 2].map(() => part(g, BALL, new THREE.MeshBasicMaterial({ color: 0x706a68, transparent: true, opacity: 0.5, depthWrite: false }))) };
  }), draw(m, t, v) { m.userData.smoke.forEach((s, k) => { const u = (v.time * 0.45 + k / 3) % 1; s.position.set(0.5 * Math.sin(k * 2 + u * 4), 2.7 + u * 3, 0.5 * Math.cos(k * 3)); s.scale.setScalar(0.35 + u * 0.8); s.material.opacity = 0.5 * (1 - u); }); } },
  hat: { make: makeAnyHat, draw(m, t, v, n) { showHat(m, n); m.position.y = 0.04; m.rotation.y = t.x + t.z; } },
  // Change, or a dollar.
  cash: { make: () => model((g) => { const coin = part(g, TUBE, lam(0xf8c830), 0, 0.62, 0, 0.42, 0.12, 0.42, Math.PI / 2), bill = new THREE.Group(); part(bill, BOX, lam(0x68b868), 0, 0, 0, 1.15, 0.05, 0.58); part(bill, BOX, lam(0xd0f0c0), 0, 0.01, 0, 0.34, 0.06, 0.34); bill.position.y = 0.4; g.add(bill); return { coin, bill }; }), draw(m, t, v, n) { const { coin, bill } = m.userData; coin.visible = !n; bill.visible = !!n; m.rotation.y = v.time * 3 + t.x; bill.rotation.x = 0.35 * Math.sin(v.time * 4 + t.z); } },
  clown: { make: () => { const g = model(() => {}); for (let k = 0; k < 4; k++) g.add(makeClown(k)); return g; }, draw(m, t, v, n) {
    m.children.forEach((c, k) => { c.visible = k === n % 4; });
    const { arm, feet } = m.children[n % 4].userData, b = v.time * 12 + n;
    v.face(m); m.position.y = 0.16 * Math.abs(Math.sin(b)); m.rotation.z = 0.12 * Math.sin(b); arm.rotation.x = -0.5 + 0.35 * Math.sin(b); feet.forEach((f, k) => { f.position.z = 0.22 + 0.25 * Math.sin(b + k * Math.PI); });
  } },
};
