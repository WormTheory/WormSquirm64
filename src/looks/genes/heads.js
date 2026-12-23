// Mutations of the head, and what a worm has on it. (index.js says what can go in an entry.)
import * as THREE from '../../../vendor/three.module.min.js';
import { lam, lit, part, mark, BALL, BLACK, BOX, CONE, RING, TUBE } from '../build.js';
import { WHITE, joint, jointed, pair, times, puffs } from './parts.js';

const SIDE = Math.PI / 2, col = (hex) => new THREE.Color(hex);
const CURL = new THREE.TorusGeometry(1, 0.42, 5, 10, 4.4);
// A round pool of light: bright in the middle, and nothing at the edge.
const POOL = new THREE.CircleGeometry(1, 20); POOL.setAttribute('color', new THREE.BufferAttribute(new Float32Array(POOL.attributes.position.count * 3).fill(1, 0, 3), 3));

export default {
  // A stag's, and a stag to be proud of.
  antlers: { grow: (b, n) => b.put(0, (g) => { const horn = lam(0xb88848), pale = lam(0xf0dcb0), k = 1 + 0.12 * (n - 1); for (const s of [-1, 1]) { const a = joint(g, s * 0.45, 0.75, -0.15); a.scale.setScalar(k); a.rotation.z = s * -0.55; part(a, BOX, horn, 0, 0.9, 0, 0.32, 2, 0.32); for (const [y, l, turn, z] of [[0.7, 1, -1, 0.1], [1.4, 1.1, 0.75, -0.1], [1.7, 1, -0.7, 0]]) { const t = joint(a, 0, y, z); t.rotation.z = s * turn; part(t, BOX, horn, 0, l / 2, 0, 0.24, l, 0.24); part(t, CONE, pale, 0, l + 0.12, 0, 0.17, 0.4, 0.17); } part(a, CONE, pale, 0, 2.05, 0, 0.22, 0.5, 0.22); } }) },
  // A horseshoe magnet on its head, and everything out of the kitchen drawer stuck to the rest of it.
  magnetic: { grow: (b, n) => {
    b.top(2, (g) => { const red = lam(0xe02020), steel = lam(0xe0e4ec), m = joint(g, 0, 0, -0.1); m.scale.setScalar(1.35 + 0.15 * (n - 1)); part(m, BOX, red, 0, 0.2, 0, 1.5, 0.42, 0.44); for (const s of [-1, 1]) { part(m, BOX, red, s * 0.54, 0.7, 0, 0.42, 0.75, 0.44); part(m, BOX, steel, s * 0.54, 1.25, 0, 0.42, 0.38, 0.44); } return (t) => { m.rotation.z = 0.06 * Math.sin(t * 21); }; });
    const steel = lam(0xc4ccd8), brass = lam(0xe0b040), dark = lam(0x788090), BITS = [
      (j) => { part(j, BOX, steel, 0, 0.55, 0, 0.13, 1.1, 0.13); part(j, TUBE, steel, 0, 1.1, 0, 0.26, 0.1, 0.26); },                                                // a nail
      (j) => { part(j, BOX, steel, 0, 0.5, 0, 0.15, 1, 0.08); part(j, BALL, steel, 0, 1.2, 0, 0.28, 0.42, 0.09); },                                                 // a spoon
      (j) => { part(j, RING, brass, 0, 0.75, 0, 0.26); part(j, BOX, brass, 0, 0.22, 0, 0.13, 0.75, 0.1); part(j, BOX, brass, 0.16, 0.02, 0, 0.26, 0.13, 0.1); },      // a key
      (j) => { part(j, new THREE.CylinderGeometry(0.38, 0.38, 0.24, 6), dark, 0, 0.12, 0); part(j, TUBE, BLACK, 0, 0.13, 0, 0.18, 0.26, 0.18); },                       // a nut
      (j) => { part(j, BOX, steel, 0, 0.45, 0, 0.13, 0.9, 0.08); for (const x of [-0.16, 0, 0.16]) part(j, BOX, steel, x, 1.12, 0, 0.07, 0.5, 0.08); part(j, BOX, steel, 0, 0.88, 0, 0.42, 0.12, 0.08); }, // a fork
    ];
    b.every(1, (g, seg) => times(1 + n, 3, (k) => { const a = seg * 2.2 + k * 2.6, j = joint(g, Math.sin(a) * 0.85, 0.35 + 0.5 * Math.abs(Math.cos(a)), 0.35 * Math.cos(seg + k)); j.rotation.set(0.7 * Math.cos(seg * 3 + k), seg, -Math.sin(a) * 1.1); BITS[(seg + k * 2) % 5](j); }));
  } },
  // A megaphone for a mouth, and a loudspeaker on each side.
  loud: { grow: (b, n) => {
    b.put(0, (g) => { const horn = joint(g, 0, -0.1, 0.9), white = lam(0xf0f0f0); part(horn, CONE, white, 0, 0, 0.75, 1.05, 1.7, 1.05, -SIDE); part(horn, TUBE, lam(0xe02020), 0, 0, 1.62, 1.12, 0.22, 1.12, SIDE); part(horn, BALL, BLACK, 0, 0, 1.6, 0.85, 0.85, 0.2); return (t) => { horn.scale.setScalar(1 + 0.07 * Math.sin(t * 27)); }; });
    times(n, 3, (k) => b.put(2 + k * 2, (g) => { const box = lam(0x24262c), rim = lam(0x8a909c), cone = lam(0xf0b020), list = pair(g, 1.45, 0.75, 0, (sp, s) => { sp.rotation.y = s * 2.35; part(sp, BOX, box, 0, 0, 0, 1.3, 2, 1); const face = joint(sp, 0, 0, 0.52); for (const [y, r] of [[-0.35, 0.52], [0.6, 0.28]]) { part(face, TUBE, rim, 0, y, 0, r, 0.1, r, SIDE); part(face, TUBE, cone, 0, y, 0.05, r * 0.72, 0.12, r * 0.72, SIDE); part(face, BALL, BLACK, 0, y, 0.12, r * 0.3); } sp.userData.face = face; }); return (t) => list.forEach((sp, i) => { const p = Math.abs(Math.sin(t * 11 + k)) ** 3; sp.scale.setScalar(1 + 0.12 * p); sp.userData.face.scale.setScalar(1 + 0.14 * p); sp.rotation.z = 0.05 * Math.sin(t * 40 + i); }); }, { big: true }));
  } },
  // A toucan's. It's never quite shut.
  beak: { grow: (b, n) => b.put(0, (g) => {
    const orange = lam(0xff9410), red = lam(0xe03018), black = lam(0x181418), long = 1 + 0.15 * (n - 1), top = joint(g, 0, 0.05, 0.75), low = joint(g, 0, -0.12, 0.75);
    top.scale.setScalar(long); low.scale.setScalar(long);
    part(top, BALL, orange, 0, 0.12, 0.75, 0.5, 0.55, 1.2); part(top, BALL, red, 0, 0.42, 0.75, 0.24, 0.32, 1.1); part(top, CONE, black, 0, -0.12, 2.05, 0.34, 0.85, 0.4, 2.1); part(low, BALL, orange, 0, -0.1, 0.65, 0.38, 0.24, 1.05); part(low, BALL, red, 0, 0.04, 0.6, 0.22, 0.12, 0.8);
    for (const s of [-1, 1]) part(g, BALL, lam(0xf8f060), s * 0.62, 0.1, 0.45, 0.42, 0.5, 0.45);
    return (t) => { const open = Math.max(0, Math.sin(t * 6)) * Math.max(0, Math.sin(t * 1.3)); low.rotation.x = 0.12 + 0.55 * open; top.rotation.x = -0.22 * open; };
  }) },
  // A nightcap, and eyelids that won't stay up.
  sleepy: { grow: (b) => {
    b.top(0.95, (g) => { const blue = lam(0x3858c0), white = lam(0xf8f8ff); part(g, TUBE, white, 0, 0.1, 0, 0.92, 0.36, 0.92); const root = joint(g, 0, 0.2, 0), list = jointed(root, 4, 0.62, (j, k) => { const r = 0.8 - k * 0.19; part(j, TUBE, k % 2 ? lam(0x88a0f0) : blue, 0, 0.32, 0, r, 0.7, r); }), bob = part(list[3], BALL, white, 0, 0.95, 0, 0.42); bob.name = 'bob'; return (t) => list.forEach((j, k) => { j.rotation.x = -(0.32 + 0.2 * k) + 0.09 * Math.sin(t * 5 - k); j.rotation.z = 0.12 * Math.sin(t * 3.4 - k * 0.8); }); });
    b.put(0, (g) => { const lids = [-1, 1].map((s) => part(g, BALL, b.skin[1], s * 0.38, 0.56, 0.72, 0.345, 0.3, 0.33)); return (t, w) => { const shut = w.asleep > 0 ? 1 : 0.5 + 0.35 * Math.sin(t * 1.7); for (const m of lids) { m.position.y = 0.72 - 0.26 * shut; m.scale.y = 0.16 + 0.22 * shut; } }; });
  } },
  // A cape with a collar, a widow's peak, and fangs.
  vampire: { paint: (c) => c.lerp(col(0xc4c4d8), 0.55), grow: (b, n) => {
    const black = lam(0x141018, { side: THREE.DoubleSide }), red = lam(0xc01020, { side: THREE.DoubleSide }), fang = lam(0xffffff);
    b.put(0, (g) => { part(g, BALL, lam(0x141018), 0, 0.28, -0.22, 1.05, 0.98, 1.02); part(g, CONE, lam(0x141018), 0, 0.88, 0.62, 0.3, 0.55, 0.16, 2.5); for (const s of [-1, 1]) part(g, CONE, fang, s * 0.26, -0.42, 0.95, 0.12, 0.42 + 0.12 * n, 0.12, Math.PI); });
    b.put(1, (g) => { for (const s of [-1, 1]) { part(g, CONE, black, s * 0.95, 0.95, 0.15, 0.85, 1.9, 0.12, -0.25, s * 0.5, -s * 0.3); part(g, CONE, red, s * 0.9, 0.9, 0.3, 0.62, 1.5, 0.1, -0.25, s * 0.5, -s * 0.3); } part(g, BALL, lit(0xf8d030), 0, -0.5, 0.95, 0.2); }, { big: true });
    b.put(1, (g) => { const list = []; for (let k = 0, at = joint(g, 0, 1.05, -0.1); k < 5; k++) { at = joint(at, 0, k ? 0.95 : 0, 0); const wide = 2.5 + k * 0.3; part(at, BOX, black, 0, 0.5, 0.05, wide, 1.02, 0.08); part(at, BOX, red, 0, 0.5, -0.05, wide + 0.12, 1, 0.08); list.push(at); } return (t) => list.forEach((j, k) => { j.rotation.x = (k ? 0 : -SIDE + 0.12) + 0.13 * Math.sin(t * 6 - k * 1.1); }); }, { big: true });
  } },
  // One more, on a stalk, that looks where the others can't.
  third: { grow: (b, n) => times(n, 3, (k) => b.top(1.9, (g) => { part(g, TUBE, b.skin[1], 0, 0.35, 0, 0.2, 0.9, 0.2); const ball = joint(g, 0, 1.15, 0); part(ball, BALL, WHITE, 0, 0, 0, 0.72); part(ball, BALL, lit(0x9030e0), 0, 0.05, 0.42, 0.42, 0.42, 0.36); part(ball, BALL, lit(0x080408), 0, 0.05, 0.62, 0.22, 0.26, 0.2); for (const a of [-0.7, -0.25, 0.25, 0.7]) part(ball, BOX, lam(0x201018), Math.sin(a) * 0.72, 0.72, 0.4, 0.07, 0.42, 0.07, 0.6, 0, -a); return (t) => { const h = t * 0.9 + k * 2; ball.rotation.y = (Math.floor(h) + Math.min(1, (h % 1) * 5)) * 2.4; ball.rotation.x = 0.15 * Math.sin(t * 2); }; })), show: (v, w) => v.spray(w.x, 2.4, w.z, [0xc070ff, 0xffffff], { n: 10, speed: 3, up: 3 }) },
  // Neck, patches and all.
  giraffe: { neck: 4.2, paint: (c, k) => c.lerp(col(k === 1 ? 0xd89838 : 0xf0c058), 0.85), grow: (b, n) => {
    const brown = lam(0x8a4a18), hide = lam(0xf0c058), tall = 4.2 * n, spots = (g, seg, y = 0) => { for (let j = 0; j < 4; j++) { const a = seg * 1.3 + j * 1.57; part(g, BALL, brown, Math.sin(a) * 0.8, y + 0.35 * Math.cos(a * 2.3 + seg) + 0.3, Math.cos(a) * 0.8, 0.36, 0.42, 0.36); } };
    b.every(1, (g, seg) => spots(g, seg));
    b.put(0, (g) => { const neck = joint(g); part(neck, TUBE, hide, 0, -tall / 2, 0, 0.62, tall, 0.62); part(neck, BALL, hide, 0, -tall, 0, 1.02); for (let k = 0; k < 5 * n; k++) for (const s of [0, 1]) { const a = k * 1.9 + s * Math.PI; part(neck, BALL, brown, Math.sin(a) * 0.5, -0.9 - k * 0.72 - s * 0.3, Math.cos(a) * 0.5, 0.26, 0.32, 0.26); } }, { level: true, when: (w) => !(w.flat > 0) && !(w.fall > 0) && !(w.lift > 0) && !(w.dug > 0) && !(w.howl > 0) && !(w.asleep > 0) });
    b.put(0, (g) => { for (const s of [-1, 1]) { part(g, BOX, hide, s * 0.4, 1.35, -0.2, 0.16, 0.9, 0.16); part(g, BALL, brown, s * 0.4, 1.85, -0.2, 0.24); part(g, CONE, hide, s * 1.15, 0.7, -0.25, 0.28, 0.9, 0.2, 0, 0, -s * 1.2); } });
  } },
  // Its head faces the way it's come from. What's going first is a tail.
  turned: { turned: true, grow: (b) => b.put(0, (g) => { part(g, CONE, b.skin[1], 0, -0.1, -1.35, 0.62, 1.3, 0.62, -SIDE); part(g, BALL, b.skin[0], 0, -0.1, -1.9, 0.24); }) },
  // Big, pink, and thinking.
  brain: { grow: (b, n) => b.top(1.7 + 0.4 * n, (g) => {
    const pale = lam(0xffb8c4), pink = lam(0xe87898), stem = lam(0xc05878), lobes = joint(g, 0, 0.55, -0.05), s = 1.15 + 0.25 * n;
    part(lobes, BALL, stem, 0, 0.15, 0, 0.6 * s, 0.6 * s, 0.95 * s); part(lobes, BALL, stem, 0, -0.1, -0.85 * s, 0.4 * s);
    for (const e of [-1, 1]) for (let k = 0; k < 9; k++) { const up = (k % 3) * 0.62, z = (Math.floor(k / 3) - 1) * 0.62 + (k % 3 === 1 ? 0.2 : 0); part(lobes, BALL, (k + (e > 0)) % 2 ? pale : pink, e * (0.24 + 0.4 * Math.cos(up)) * s, (0.02 + 0.68 * Math.sin(up)) * s, z * s * 0.95, 0.35 * s, 0.33 * s, 0.4 * s); }
    return (t) => { const k = Math.max(0, Math.sin(t * 5)); lobes.scale.set(1 + 0.08 * k, 1 + 0.05 * k, 1 + 0.08 * k); };
  }) },
  // Wax, with a wick in it. It burns down as the race goes on, and all the faster in a hurry.
  candle: { paint: (c, k) => c.lerp(col(k === 1 ? 0xe8dcb0 : 0xf8f0d0), 0.85), grow: (b, n) => {
    const wax = lam(0xf8f0d0), drip = (g, seg) => { for (let j = 0; j < 4; j++) { const a = seg * 2.3 + j * 1.55, l = 0.3 + 0.35 * ((j * 3 + seg) % 3); part(g, BALL, wax, Math.sin(a) * 0.95, -0.1 - l * 0.4, Math.cos(a) * 0.75, 0.2, l, 0.2); } };
    b.every(1, drip);
    b.top(1.6, (g) => {
      const stick = part(g, TUBE, wax, 0, 0.7, 0, 0.55, 1.4, 0.55), top = joint(g), flame = joint(top, 0, 0.3, 0), smoke = joint(top, 0, 0.3, 0), wisps = [0, 1, 2].map(() => part(smoke, BALL, lit(0xb0b0b0, { transparent: true, opacity: 0.6, depthWrite: false })));
      part(top, BOX, lam(0x181410), 0, 0.12, 0, 0.09, 0.42, 0.09); part(flame, CONE, lit(0xff8010), 0, 0.42, 0, 0.36, 1.15, 0.36); part(flame, BALL, lit(0xff8010), 0, 0, 0, 0.36); part(flame, CONE, lit(0xfff080), 0, 0.3, 0, 0.2, 0.75, 0.2); part(flame, BALL, lit(0xfff0a0, { transparent: true, opacity: 0.25, depthWrite: false }), 0, 0.3, 0, 1.25);
      const rise = puffs(wisps, 0.7, (k, u) => [0.25 * Math.sin(u * 7 + k), 2.2 * u, 0], 0.4);
      return (t, w) => { const h = Math.max(0.5, 1.7 + 0.3 * n - 0.45 * ((w.lap || 1) - 1)), out = w.snuffed > 0; stick.scale.y = h; stick.position.y = h / 2; top.position.y = h; flame.visible = !out; smoke.visible = out; if (out) rise(t); else { flame.scale.set(1 + 0.1 * Math.sin(t * 31), 1 + 0.22 * Math.sin(t * 19) + 0.12 * Math.sin(t * 43), 1); flame.rotation.x = -0.25 + 0.12 * Math.sin(t * 13); } };
    });
  } },
  // A whole broom of one, curled at the ends, sweeping from side to side.
  tache: { grow: (b, n) => b.put(0, (g) => { const hair = lam(0x3a1c08), wide = 1 + 0.25 * (n - 1), m = joint(g, 0, -0.3, 1.02), halves = pair(m, 0.1, 0, 0, (h, s) => { part(h, BALL, hair, s * 0.75, 0, 0, 0.95, 0.42, 0.34, 0, 0, -s * 0.12); part(h, BALL, hair, s * 1.75 * wide, -0.02, -0.02, 0.85, 0.3, 0.27, 0, 0, s * 0.22); part(h, CURL, hair, s * 2.75 * wide, 0.42, -0.02, 0.42 * s, 0.42, 0.42, 0, 0, s * -1.1); }); return (t) => { m.rotation.y = 0.14 * Math.sin(t * 9); halves.forEach((h, i) => { h.rotation.z = (i ? 1 : -1) * 0.12 * Math.sin(t * 7); }); }; }) },
  // Out in front on a rod, over a pool of its own light. Below it, a lot of teeth.
  lantern: { grow: (b, n) => {
    b.put(0, (g) => { const bone = lam(0xf8f4d8); for (let k = -3; k <= 3; k++) part(g, CONE, bone, k * 0.22, -0.42 + 0.03 * Math.abs(k), 1.02 - 0.05 * k * k, 0.09, k % 2 ? 0.72 : 0.5, 0.09); });
    b.put(0, (g) => {
      const rod = joint(g, 0, 0.8, 0.3), list = jointed(rod, 5, 0.75, (j) => { part(j, TUBE, b.skin[1], 0, 0.38, 0, 0.11, 0.84, 0.11); }), bulb = joint(list[4], 0, 0.95, 0), glow = lit(0xfff8a0);
      part(bulb, BALL, glow, 0, 0, 0, 0.46 + 0.08 * n); part(bulb, BALL, lit(0xfff080, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 0, 0, 1.05); part(bulb, BALL, lit(0xffe860, { transparent: true, opacity: 0.16, depthWrite: false }), 0, 0, 0, 1.8);
      list.forEach((j, k) => { j.rotation.x = k ? 0.42 : 0.1; });
      return (t) => { rod.rotation.x = 0.1 * Math.sin(t * 5); rod.rotation.z = 0.12 * Math.sin(t * 3.7); const f = 1 + 0.08 * Math.sin(t * 8); bulb.scale.setScalar(f); };
    });
    b.put(0, (g) => { const pool = mark(0xffe890, { transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true }); pool.geometry = POOL; g.add(pool); return (t, w) => { pool.position.y = -g.position.y / g.scale.y + 0.14; pool.scale.setScalar(11 + 0.4 * Math.sin(t * 8)); pool.visible = !(w.lift > 0); }; }, { level: true });
  } },
};
