// What's been dropped, spilt, thrown, or left lying about on the road. (index.js says how each of these is made up.)
import * as THREE from '../../../vendor/three.module.min.js';
import { charOf } from '../../characters.js';
import { lam, lit, model, part, melt, mark, BLACK, BALL, BOX, CONE, DISC, ROCK, TUBE } from '../build.js';
import { makeAnyHat, showHat } from '../hats.js';
import { makeClown } from '../beasts.js';

// A patch with a ragged edge, lying on the road: r is how far across it is, and rough how ragged.
const patch = (r, rough, n = 14) => { const sh = new THREE.Shape(); for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, d = r * (1 - rough * (0.5 + 0.5 * Math.sin((k % n) * 2.7))); sh[k ? 'lineTo' : 'moveTo'](d * Math.cos(a), d * Math.sin(a)); } return new THREE.ShapeGeometry(sh); };
// Several flat shapes laid one on another, each a hair above the last, so that they don't flicker: [shape, colour, x, z, turn, how wide, how long].
const layers = (list) => { const g = new THREE.Group(); list.forEach(([geo, colour, x = 0, z = 0, turn = 0, w = 1, l = 1], k) => { const m = new THREE.Mesh(geo, lit(colour, { polygonOffset: true, polygonOffsetFactor: -2 - k, polygonOffsetUnits: -2 - k * 2 })); m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, 0.045 + k * 0.003, z); m.scale.set(w, l, 1); g.add(m); }); return g; };
const tumble = (m, t, v) => m.children[0].rotation.set(v.time * 9, v.time * 7, 0);
const rolling = (geo, colour, r, y) => ({ make: () => model((g) => { part(g, geo, lam(colour), 0, y, 0, r); }), draw: tumble });

export default {
  // A banana's, with everything but the banana.
  peel: { make: () => melt(model((g) => { const out = lam(0xf8d820), inside = lam(0xfff4b0), tip = lam(0x6a4818); for (let k = 0; k < 4; k++) { const f = new THREE.Group(); f.rotation.y = k * 1.571 + 0.4; part(f, BOX, out, 0, 0.34, 0.3, 0.36, 0.1, 0.62, 0.72); part(f, BOX, out, 0, 0.1, 0.78, 0.3, 0.1, 0.56, 0.12); part(f, BOX, inside, 0, 0.3, 0.38, 0.24, 0.06, 0.6, 0.72); part(f, BOX, inside, 0, 0.17, 0.78, 0.2, 0.04, 0.5, 0.12); part(f, BOX, tip, 0, 0.08, 1.06, 0.14, 0.1, 0.12); g.add(f); } part(g, BOX, out, 0, 0.6, 0, 0.26, 0.36, 0.26, 0, 0.4); part(g, BOX, tip, 0, 0.84, 0, 0.15, 0.2, 0.15, 0, 0.4); })), draw(m, t) { m.rotation.y = t.x * 3 + t.z; } },
  pebble: rolling(ROCK, 0x9a9aa4, 0.36, 0.4),
  homing: rolling(ROCK, 0xe03828, 0.4, 0.45),
  // It goes along just under the road, pushing it up as it goes, with its head out to see where it's going.
  mole: { make: () => model((g) => {
    const h = new THREE.Group(), fur = lam(0x4a3a40), pink = lam(0xf098a8), hat = lam(0xf8c820), earth = [lam(0x6a4424), lam(0x5a381c), lam(0x7c522c)];
    part(h, BALL, fur, 0, 0.55, 0, 0.62, 0.72, 0.62); part(h, CONE, fur, 0, 0.55, 0.62, 0.34, 0.7, 0.3, Math.PI / 2); part(h, BALL, pink, 0, 0.55, 1.02, 0.17);
    for (const s of [-1, 1]) { part(h, BALL, BLACK, s * 0.27, 0.86, 0.5, 0.09); part(h, BOX, lam(0xffffff), s * 0.09, 0.3, 0.72, 0.14, 0.22, 0.06); }
    part(h, BALL, hat, 0, 1, -0.06, 0.6, 0.42, 0.6); part(h, TUBE, hat, 0, 0.98, 0, 0.72, 0.08, 0.72); part(h, TUBE, lit(0xfffff0), 0, 1.2, 0.5, 0.18, 0.2, 0.18, Math.PI / 2); melt(h); g.add(h);
    const paws = [-1, 1].map((s) => { const q = new THREE.Group(); q.position.set(s * 0.72, 0.3, 0.35); part(q, BALL, pink, 0, 0, 0.12, 0.3, 0.12, 0.34); for (const k of [-1, 0, 1]) part(q, CONE, lam(0xfcf4e0), k * 0.16, 0, 0.5, 0.06, 0.26, 0.06, Math.PI / 2); g.add(q); return q; });
    return { h, paws, clods: Array.from({ length: 11 }, (_, k) => part(g, ROCK, earth[k % 3], 0, 0, 0, 0.36 + 0.14 * (k % 3))) };
  }), draw(m, t, v) {
    const { h, paws, clods } = m.userData, T = v.time;
    v.face(m); h.position.y = 0.12 * Math.sin(T * 13); h.rotation.z = 0.16 * Math.sin(T * 9); paws.forEach((q, k) => { q.rotation.x = 0.9 * Math.sin(T * 17 + k * Math.PI); });
    // (The earth it's turned over: a ring of it round about, and a tail of it behind.)
    clods.forEach((c, k) => { const a = k * 0.9, back = k > 6 ? 1.1 + (k - 7) * 0.62 : 0; c.position.set(back ? 0.3 * Math.sin(k * 2.3) : 0.95 * Math.sin(a), 0.08 + 0.12 * Math.abs(Math.sin(T * 11 + k)), back ? -back : 0.8 * Math.cos(a)); c.rotation.set(T * 3 + k, k, 0); });
  } },
  // Glue: a yellow puddle, shiny, with bubbles in it that never quite burst.
  glue: { make: () => { const g = layers([[patch(1.75, 0.3), 0x98a010], [patch(1.6, 0.3), 0xd0dc30], [DISC, 0xf4fcb0, -0.55, -0.45, 0.7, 0.5, 0.11], [DISC, 0xf4fcb0, 0.5, 0.5, 0.7, 0.34, 0.09]]); g.userData.bubbles = [0, 1, 2].map((k) => part(g, BALL, lam(0xe4ec60), 0.8 * Math.sin(k * 2.2), 0.05, 0.75 * Math.cos(k * 2.2))); return g; }, draw(m, t, v) { m.rotation.y = t.x + t.z; m.userData.bubbles.forEach((b, k) => { const u = (v.time * 0.6 + k / 3 + t.x) % 1; b.scale.set(0.3 * u, 0.24 * u, 0.3 * u); }); } },
  compost: { make: () => model((g) => { for (const [x, y, z, r] of [[0, 0.7, 0, 1.9], [1.1, 0.4, 0.5, 1.1], [-1, 0.45, -0.4, 1.2], [0.2, 1.5, 0.1, 0.9]]) part(g, ROCK, lam(0x5a3c1c), x, y, z, r, r * 0.75, r); }) },
  // Salt: a drift of it, and the grains (they're big worms' grains) that have rolled about.
  salt: { make: () => { const g = layers([[patch(2.15, 0.22, 18), 0xd8dce4], [patch(1.95, 0.24, 18), 0xffffff]]), white = lam(0xffffff); const heap = model((h) => { part(h, BALL, white, 0.1, 0.02, 0, 1.15, 0.34, 1); part(h, BALL, white, -0.5, 0.02, 0.4, 0.75, 0.22, 0.7); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.5 + (k % 5) * 0.34; part(h, BOX, white, r * Math.sin(a), 0.1, r * Math.cos(a), 0.15, 0.15, 0.15, k, k * 2); } }); g.add(melt(heap)); return g; }, draw(m, t) { m.rotation.y = t.x + t.z; } },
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
  // A toadstool, breathing.
  shroom: { make: () => melt(model((g) => { const cap = lam(0xe02420), pale = lam(0xf4ecd8), dot = lam(0xffffff); part(g, TUBE, pale, 0, 0.35, 0, 0.24, 0.7, 0.24); part(g, BALL, pale, 0, 0.7, 0, 0.62, 0.2, 0.62); part(g, BALL, cap, 0, 0.78, 0, 0.72, 0.46, 0.72); part(g, BALL, dot, 0, 1.2, 0, 0.18, 0.08, 0.18); for (let k = 0; k < 5; k++) part(g, BALL, dot, 0.5 * Math.sin(k * 1.257), 1, 0.5 * Math.cos(k * 1.257), 0.15, 0.11, 0.15); })),
    draw(m, t, v) { const k = 0.08 * Math.sin(v.time * 7 + t.x); m.scale.set(1 - k, 1 + k, 1 - k); m.rotation.y = t.x * 3; } },
  // Somebody's tail, blue and black, thrashing about without them.
  tail: { make: () => model((g) => { const blue = lam(0x1890ff, { emissive: 0x002850 }), black = lam(0x101018), list = []; for (let k = 0, at = g; k < 5; k++) { const j = new THREE.Group(); j.position.z = k ? -0.44 : 0.8; at.add(j); at = j; if (k < 4) part(j, BALL, k % 2 ? black : blue, 0, 0.36, 0, 0.42 - k * 0.055); else part(j, CONE, blue, 0, 0.36, -0.2, 0.2, 0.9, 0.2, -Math.PI / 2); list.push(j); } return { list }; }),
    draw(m, t, v) { m.rotation.y = t.x + t.z; m.position.y = 0.1 * Math.abs(Math.sin(v.time * 17)); m.userData.list.forEach((j, k) => { j.rotation.y = 0.6 * Math.sin(v.time * 19 - k * 1.3); }); } },
  // Gas, or dust, rolling over and over itself.
  cloud: { make: () => model((g) => ({ list: Array.from({ length: 7 }, () => part(g, BALL, lit(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false }))) })),
    draw(m, t, v, n) { m.userData.list.forEach((b, k) => { const a = v.time * (0.7 + (k % 3) * 0.3) + k * 0.9, r = k ? 1.05 : 0; b.material.color.setHex((n > 0 ? [0xb0a898, 0x8c8478, 0xcac2b4] : [0x98c830, 0x78a820, 0xc0e058])[k % 3]); b.position.set(r * Math.sin(a), 0.75 + 0.45 * Math.sin(a * 1.7 + k), r * Math.cos(a)); b.scale.setScalar(0.85 + 0.2 * Math.sin(v.time * 3 + k * 2)); }); } },
  // Ice: a pale patch with a shine on it.
  ice: { make: () => layers([[patch(1.95, 0.24), 0xf4fcff], [patch(1.72, 0.24), 0x9cdcf8], ...[[-0.5, -0.3, 1.3], [-0.15, 0.1, 1.7], [0.75, 0.35, 0.8]].map(([x, z, l]) => [DISC, 0xffffff, x, z, 0.8, l / 2, 0.08])]), draw(m, t) { m.rotation.y = t.x * 2 + t.z; } },
};
