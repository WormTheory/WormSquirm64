// What the things on the road look like (sim/things has what they do). For each sort: make() builds one, facing +z and
// standing at the origin; draw(m, t, v, n), if there is one, is called for each of them, each time the picture's drawn, to
// turn it, bob it or whatever. t is the thing, n its one number, and v the RoadView (v.race, v.time).
import * as THREE from '../../vendor/three.module.min.js';
import { charOf } from '../characters.js';
import { lam, model, part, mark, BLACK, BALL, ROCK, TUBE } from './build.js';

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
};
