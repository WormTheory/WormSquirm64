// Mutations of what a worm's made of: its skin, its colour, its shape, and what comes off it. (index.js says what can go in an entry.)
import * as THREE from '../../../vendor/three.module.min.js';
import { lam, lit, part, rod, BALL, BLACK, BOX, CONE, RING, TUBE } from '../build.js';
import { sign } from '../vehicles.js';
import { WHITE, HOOP, GEM, joint, pair, times, puffs } from './parts.js';

const TRI = new THREE.CircleGeometry(1, 3, Math.PI / 2 - 0.52, 1.04);
const SIDE = Math.PI / 2, col = (hex) => new THREE.Color(hex);
// Paints the whole worm a colour: the head and most of it, every other ball, and the saddle.
const dye = (much, ...hexes) => (c, k) => c.lerp(col(hexes[k] === undefined ? hexes[0] : hexes[k]), much);
// The shine on something smooth: one patch, high up on one side.
const shine = (size = 1) => (g) => { part(g, BALL, lit(0xffffff), 0.38, 0.8, 0.22, 0.3 * size, 0.13 * size, 0.24 * size); };
const seen = (opacity, color = 0xffffff) => lit(color, { transparent: true, opacity, depthWrite: false });

export default {
  // The colours of things that shouldn't be eaten; and a skull, for anybody who can't take a hint.
  poison: { paint: dye(0.9, 0x7a28d0, 0x5a18a8, 0x9a48f0), grow: (b, n) => {
    const spot = lit(0xb0ff20), spots = (g, seg) => times(4 + n, 7, (j) => { const a = seg * 2.4 + j * 1.35, up = 0.25 + 0.7 * (((j * 5 + seg * 3) % 7) / 7), r = Math.sqrt(1 - up * up * 0.8); part(g, BALL, spot, Math.sin(a) * r * 0.86, up * 0.86, Math.cos(a) * r * 0.86, 0.17 + 0.13 * ((j + seg) % 3)); });
    b.every(1, spots);
    times(n, 3, (k) => b.put(3 + k * 2, (g) => { const bone = lam(0xfcfcf0), s = joint(g, 0, 1.75, 0); part(s, BALL, bone, 0, 0.1, 0, 0.72, 0.68, 0.68); part(s, BOX, bone, 0, -0.5, -0.14, 0.72, 0.5, 0.66); for (const e of [-1, 1]) { part(s, BALL, BLACK, e * 0.28, 0.05, -0.52, 0.2, 0.23, 0.2); part(s, BALL, BLACK, e * 0.28, 0.05, 0.52, 0.2, 0.23, 0.2); } for (const x of [-0.18, 0, 0.18]) part(s, BOX, BLACK, x, -0.6, -0.14, 0.05, 0.32, 0.7); return (t) => { s.position.y = 1.75 + 0.12 * Math.sin(t * 5 + k); s.rotation.y = 0.35 * Math.sin(t * 2.1 + k); }; }, { big: true }));
  } },
  // Long and sharp, all down its back.
  spikes: { grow: (b, n) => { const bone = lam(0xfcf4d8), tip = lam(0xd82828), row = (g) => { for (const a of n > 1 ? [-1.4, -0.7, 0, 0.7, 1.4] : [-0.9, 0, 0.9]) { part(g, CONE, bone, Math.sin(a) * 1.35, Math.cos(a) * 1.35, 0, 0.27, 1.15, 0.27, 0, 0, -a); part(g, CONE, tip, Math.sin(a) * 1.75, Math.cos(a) * 1.75, 0, 0.13, 0.5, 0.13, 0, 0, -a); } }; b.put(0, row); b.every(1, row); } },
  // Shaggy, in two shades of its own colour, and brushed back.
  fur: { grow: (b, n) => {
    const hair = [1.12, 0.62, 0.86].map((k) => lam(b.base.clone().multiplyScalar(k).getHex())), long = 0.75 + 0.15 * Math.min(n, 4);
    const shag = (g, seg) => { for (let r = 0; r < 3; r++) for (let j = 0; j < 7; j++) { const a = -2.1 + j * 0.7 + (r % 2) * 0.35; part(g, CONE, hair[(j + r + seg) % 3], Math.sin(a) * 1.05, Math.cos(a) * 1.05, (r - 1) * 0.52 - 0.15, 0.27, long, 0.27, -0.85 * Math.cos(a), 0.85 * Math.sin(a), -a); } };
    b.put(0, (g) => { shag(g, 0); for (const s of [-1, 1]) part(g, CONE, hair[1], s * 0.4, 0.82, 0.85, 0.16, 0.75, 0.2, 0.5, 0, s * 1.25); }); b.every(1, shag);
  } },
  // A pink frill each side of its head, that opens and shuts.
  gills: { grow: (b, n) => b.put(0, (g) => { const pink = lam(0xf06088), fringe = lam(0xffa0b8), sides = pair(g, 0.7, 0.25, -0.35, (f, s) => { for (let j = 0; j < 3; j++) { const st = joint(f); st.rotation.z = -s * (0.45 + j * 0.62); st.rotation.x = -0.35; part(st, BOX, pink, 0, 0.75 + 0.1 * n, 0, 0.22, 1.5 + 0.2 * n, 0.22); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) part(st, BOX, fringe, e * 0.24, 0.45 + i * 0.32, 0, 0.5, 0.11, 0.11, 0, 0, e * 0.6); } }); return (t) => sides.forEach((f, i) => { f.rotation.y = (i ? -1 : 1) * (0.25 + 0.3 * Math.sin(t * 4)); }); }) },
  // A snail's, and a big one. It's in there somewhere.
  shell: { grow: (b, n) => times(n, 3, (k) => b.put(4 + k * 3, (g) => {
    const tan = lam(0xc88a48), dark = lam(0x7a4a20), pale = lam(0xf0d8a0), s = joint(g, 0, 2.05, 0);
    part(s, BALL, tan, 0, 0, 0, 0.95, 1.6, 1.7); part(s, BALL, tan, 0, -0.85, 0.75, 0.9, 0.8, 1.2);
    for (const e of [-1, 1]) for (const [r, y, z, x] of [[1.12, 0.05, -0.1, 0.6], [0.72, 0.14, -0.18, 0.86], [0.34, 0.18, -0.22, 1.02]]) { part(s, TUBE, dark, e * x, y, z, r, 0.2, r, 0, 0, SIDE); part(s, TUBE, r < 0.4 ? pale : tan, e * (x + 0.06), y, z, r * 0.74, 0.22, r * 0.74, 0, 0, SIDE); }
    return (t) => { s.rotation.z = 0.05 * Math.sin(t * 6); };
  }, { big: true })) },
  // Bright enough to read by: its own colour, turned right up, and a haze of it all round.
  glow: { paint: (c) => c.offsetHSL(0, 0.3, 0.02), glow: (c, t, w, own) => c.copy(own).multiplyScalar(0.75 + 0.2 * Math.sin(t * 4)), grow: (b, n) => { const haze = lit(b.base.clone().offsetHSL(0, 0.4, 0.15).getHex(), { transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), halo = (g) => { part(g, BALL, haze, 0, 0, 0, 1.75 + 0.3 * n); }; b.put(0, halo); b.every(2, halo); } },
  // Coils round it.
  springy: { grow: (b) => b.every(1, (g) => { part(g, RING, lam(0xb8c0cc), 0, 0, 0, 1.12, 1.12, 1.12, 0, 0.25); }) },
  // Slime, poured all over it, and still running off.
  sticky: { paint: dye(0.3, 0x80d820), grow: (b, n) => {
    const slime = lam(0x92e81c, { emissive: 0x1c3000 }), thick = lam(0x6cc010), coat = (g, seg) => { part(g, BALL, slime, 0, 0.22, 0, 1.1, 0.95, 1.1); for (let j = 0; j < 7; j++) { const a = j * 0.9 + seg * 0.7, l = 0.35 + 0.32 * ((j * 3 + seg * 2) % 4) * (0.8 + 0.2 * n); part(g, BALL, j % 3 ? slime : thick, Math.sin(a) * 1.02, 0.05 - l * 0.55, Math.cos(a) * 1.0, 0.2, l, 0.2); } };
    b.every(1, coat);
    b.every(2, (g, seg) => { const drops = [0, 1].map(() => part(g, BALL, slime)); return (t) => drops.forEach((m, k) => { const u = (t * 0.8 + seg * 0.37 + k * 0.5) % 1; m.position.set((k ? 1 : -1) * 1.08, -0.3 - 0.75 * u * u, 0.4 * Math.sin(seg * 2 + k)); m.scale.set(0.15, 0.2 + 0.25 * (1 - u), 0.15); }); });
  } },
  // All the way down.
  eyes: { grow: (b) => b.every(1, (g) => { for (const s of [-1, 1]) { part(g, BALL, WHITE, s * 0.62, 0.72, 0, 0.3); part(g, BALL, BLACK, s * 0.72, 0.88, 0.08, 0.14); } }) },
  // Rubber bands, every colour there is, and it gives with every lunge.
  rubber: { stretch: (w, t, u) => 1 + 0.4 * Math.sin(Math.PI * u), grow: (b, n) => { const bands = [0xf02848, 0x20a8f0, 0xf8d020, 0x30c850, 0xf07820, 0xa040e0].map((c) => lam(c)); b.every(1, (g, seg) => { times(1 + n, 3, (j) => part(g, HOOP, bands[(seg * 2 + j) % 6], 0, 0, (j - 0.5) * 0.45, 1.04, 1.04, 2.2, 0.35 * Math.sin(seg * 2.7 + j * 2), 0.45 * Math.cos(seg * 1.9 + j))); shine()(g); }); b.put(0, shine(1.2)); } },
  // The colour of the road.
  camo: { paint: (c, k) => c.lerp(new THREE.Color(k === 1 ? 0x56565c : 0x66666c), 0.85) },
  // A rhinoceros's: slabs of hide, one over another, and what goes on the end of its nose.
  thick: { paint: dye(0.55, 0x8a8a98, 0x767684, 0x9c9caa), grow: (b, n) => {
    const hide = lam(0x8c8c9c), fold = lam(0x5c5c6c), horn = lam(0xf0e8d0);
    b.every(1, (g, seg) => { part(g, BALL, hide, 0, 0.18, 0.05, 1.22 + 0.05 * n, 1.12, 0.62); part(g, BALL, fold, 0, 0.12, -0.32, 1.12, 1.02, 0.5); for (const s of [-1, 1]) part(g, BALL, fold, s * 0.72, 0.75 - 0.2 * (seg % 2), 0.3, 0.12); });
    b.put(0, (g) => { part(g, BALL, hide, 0, 0.3, -0.3, 1.12, 1, 0.9); part(g, CONE, horn, 0, 0.35, 1.35, 0.3, 1.5 + 0.2 * n, 0.3, 0.75); part(g, CONE, horn, 0, 0.75, 0.85, 0.2, 0.7, 0.2, 0.45); for (const s of [-1, 1]) part(g, CONE, hide, s * 0.62, 1.2, -0.35, 0.26, 0.6, 0.16, 0, 0, -s * 0.4); });
  } },
  // Neither its colours nor its size will settle.
  unstable: { paint: dye(0.85, 0x202024), glow: (c, t, w) => c.setHSL((t * 0.9 + w.idx * 0.13) % 1, 1, 0.42 + 0.1 * Math.sin(t * 23)), swell: (i, n, w, t) => 1 + 0.42 * Math.max(0, Math.sin(t * 5.3 - i * 2.3)) ** 3 - 0.2 * Math.max(0, Math.sin(t * 4.1 + i * 1.7)) ** 3 },
  // Getting better all the time: it says so in little green crosses.
  regen: { paint: dye(0.3, 0x48e070), glow: (c, t) => c.setRGB(0, 0.16 + 0.12 * Math.sin(t * 5), 0.02), grow: (b, n) => b.every(3, (g, seg) => { const green = lit(0x40ff60), white = lit(0xffffff), list = [0, 1].map(() => { const c = joint(g); for (const [m, k, z] of [[white, 1.28, 0], [green, 1, 0.05]]) { part(c, BOX, m, 0, 0, 0, 0.3 * k + (k > 1 ? 0.06 : 0), 0.9 * k, 0.12 + z); part(c, BOX, m, 0, 0, 0, 0.9 * k, 0.3 * k + (k > 1 ? 0.06 : 0), 0.12 + z); } return c; }); return (t) => list.forEach((c, k) => { const u = (t * 0.55 + seg * 0.23 + k * 0.5) % 1; c.position.set(0.7 * Math.sin(seg * 2 + k * 3 + t), 1.1 + 2.4 * u, 0.3 * Math.cos(seg + k)); c.scale.setScalar((0.75 + 0.1 * n) * Math.sin(Math.PI * Math.min(1, u * 1.2)) + 0.001); c.rotation.y = 0.6 * Math.sin(t * 3 + seg); }); }) },
  // Leaves down its back, and a flower on its head that turns to follow the sun.
  photo: { paint: dye(0.25, 0x60c040), grow: (b, n) => {
    const leaf = lam(0x38b830), vein = lam(0x9ae060);
    b.every(1, (g, seg) => { for (const s of [-1, 1]) { const l = joint(g, s * 0.4, 0.8, 0); l.rotation.set(0.35 * Math.sin(seg * 2 + s), 0.5 * Math.cos(seg * 1.7 + s), s * -0.65); part(l, BALL, leaf, 0, 0.75, 0, 0.42, 0.95, 0.1); part(l, BOX, vein, 0, 0.7, 0, 0.09, 1.5, 0.24); } });
    b.top(2.6, (g) => { part(g, TUBE, leaf, 0, 0.6, 0, 0.13, 1.4, 0.13); const f = joint(g, 0, 1.75, 0), gold = lam(0xffd020), s = 1 + 0.12 * (n - 1); for (let k = 0; k < 10; k++) { const a = k * 0.628; part(f, BALL, gold, Math.sin(a) * 0.82 * s, Math.cos(a) * 0.82 * s, 0, 0.27 * s, 0.5 * s, 0.11, 0, 0, -a); } part(f, TUBE, lam(0x6a3c14), 0, 0, 0, 0.55 * s, 0.26, 0.55 * s, SIDE); return (t) => { f.rotation.set(-0.45 + 0.08 * Math.sin(t * 3), 0.5 * Math.sin(t * 0.9), 0.1 * Math.sin(t * 4)); }; });
  } },
  // It crackles: a spark that never stops climbing between two prongs on its head, and more running about its body.
  electric: {
    glow: (c, t) => { if (Math.sin(t * 31) * Math.sin(t * 7.3) > 0.45) c.setRGB(0.45, 0.45, 0.1); },
    grow: (b, n) => {
      const spark = lit(0xffff50), blue = lit(0x80e0ff);
      // (A crooked line from one place to another, in so many bits, never the same twice.)
      const bolt = (g, mat, bits, thick) => { const list = Array.from({ length: bits }, () => part(g, BOX, mat)); return (from, to, wild) => { let p = from; list.forEach((m, i) => { const u = (i + 1) / bits, q = i === bits - 1 ? to : from.map((v, k) => v + (to[k] - v) * u + (Math.random() - 0.5) * wild); rod(m, ...p, ...q, thick); p = q; }); }; };
      b.top(2.1, (g) => { const steel = lam(0xb0b8c8), arc = bolt(g, spark, 4, 0.2); for (const s of [-1, 1]) { part(g, BOX, steel, s * 0.62, 0.8, 0, 0.13, 1.7, 0.13, 0, 0, -s * 0.22); part(g, BALL, steel, s * 0.82, 1.7, 0, 0.24); } let was = -1; return (t) => { const k = Math.floor(t * 22); if (k === was) return; was = k; const u = (t * 1.3) % 1; arc([-0.45 - 0.35 * u, 0.2 + 1.5 * u, 0], [0.45 + 0.35 * u, 0.2 + 1.5 * u, 0], 0.6); }; });
      b.every(2, (g, seg) => { const list = Array.from({ length: Math.min(3, 1 + n) }, (_, i) => bolt(g, (i + seg) % 2 ? spark : blue, 4, 0.2)); let was = -1; return (t) => { const k = Math.floor(t * 14 + seg); if (k === was) return; was = k; for (const go of list) { const a = Math.random() * 3 - 2.2, e = a + 1.4 + Math.random(), z = Math.random() * 1.6 - 0.8; go([Math.sin(a) * 1.15, Math.cos(a) * 1.15, z], [Math.sin(e) * 1.5, Math.cos(e) * 1.5, -z], 1.1); } }; });
    },
    show: (v, w) => v.spray(w.x, 1, w.z, [0xffff70, 0xffffff, 0x90e8ff], { n: 34, speed: 9, up: 5, size: [0.1, 0.1, 0.5] }),
  },
  // The air wobbles over it, and there are flies.
  stink: { paint: dye(0.55, 0x74802c, 0x5c6824, 0x8c9838), grow: (b, n) => {
    b.every(2, (g, seg) => { const list = [0, 1].map((k) => { const l = joint(g), mat = seen(0.7, 0xc0f030); for (let i = 0; i < 5; i++) rod(part(l, BOX, mat), i % 2 ? 0.3 : -0.3, i * 0.42, 0, i % 2 ? -0.3 : 0.3, i * 0.42 + 0.42, 0, 0.2); l.userData.mat = mat; l.position.x = k ? 0.6 : -0.6; return l; }); return (t) => list.forEach((l, k) => { const u = (t * 0.55 + k / 2 + seg * 0.21) % 1; l.position.y = 1 + 1.9 * u; l.rotation.z = 0.2 * Math.sin(t * 5 + k + seg); l.userData.mat.opacity = 0.85 * Math.sin(Math.PI * u); }); });
    b.put(3, (g) => { const list = Array.from({ length: 4 + n }, () => { const f = joint(g); part(f, BALL, lit(0x181418), 0, 0, 0, 0.17, 0.15, 0.22); part(f, BALL, seen(0.7), 0, 0.17, -0.02, 0.36, 0.03, 0.16); return f; }); return (t) => list.forEach((f, k) => { const a = t * (3 + k * 0.4) + k * 1.7; f.position.set(2.1 * Math.sin(a), 1.8 + 0.9 * Math.sin(a * 1.7 + k), 2.6 * Math.cos(a * 0.8 + k)); f.rotation.y = a; }); });
  } },
  // See-through, and as shiny as a bottle.
  glass: { clear: 0.36, paint: dye(0.7, 0xa8f0ff), grow: (b) => { const at = (g) => { const w = lit(0xffffff); part(g, BALL, w, 0.45, 0.72, 0.3, 0.12, 0.42, 0.12, 0, 0, -0.7); part(g, BALL, w, -0.62, 0.42, -0.2, 0.07, 0.3, 0.07, 0, 0, 0.8); part(g, HOOP, seen(0.5, 0xd8ffff), 0, 0, 0, 0.98, 0.98, 0.98); }; b.put(0, at); b.every(1, at); }, show: (v, w) => v.spray(w.x, 0.8, w.z, [0xd8ffff, 0xa8e8ff, 0xffffff], { n: 40, speed: 7, up: 7, size: [0.3, 0.05, 0.3] }) },
  // Dull grey, riveted, and with a weight on its back in case there was any doubt.
  lead: { paint: dye(1, 0x646c7c, 0x505866, 0x7a8294), grow: (b, n) => {
    b.every(1, (g, seg) => { if (seg % 2) for (const a of [-1, -0.35, 0.35, 1]) part(g, BALL, lam(0x9098a8), Math.sin(a), Math.cos(a), 0, 0.13); });
    times(n, 3, (k) => b.put(4 + k * 2, (g) => { const iron = lam(0x22242a), body = part(g, new THREE.CylinderGeometry(0.85, 1.45, 1.7, 4), iron, 0, 1.65, 0); body.rotation.y = Math.PI / 4; part(g, HOOP, iron, 0, 2.8, 0, 0.42, 0.42, 0.9); for (const s of [-1, 1]) { const m = sign('1 TON', { w: 40, h: 16, size: 13, back: '#22242a', ink: '#f4f4f4', edge: false }); m.scale.setScalar(1.35); m.position.set(0, 1.6, s * 0.98); m.rotation.set(s * -0.24, s > 0 ? 0 : Math.PI, 0, 'YXZ'); g.add(m); } }, { big: true }));
  } },
  // Blown up, floating, and tied at the end with a bit of string.
  helium: { stand: 1, bob: 0.35, swell: (i, n) => 1 + 0.3 * Math.sin((Math.PI * (i + 0.7)) / n), grow: (b) => {
    b.put(0, shine(1.2)); b.every(1, shine(1.2));
    b.put(-1, (g) => { part(g, CONE, b.skin[1], 0, 0, -1.25, 0.5, 0.7, 0.5, SIDE); const line = joint(g, 0, 0, -1.5), white = lit(0xf4f4f4), list = []; for (let k = 0, at = line; k < 6; k++) { at = joint(at, 0, k ? -0.6 : 0, 0); part(at, BOX, white, 0, -0.3, 0, 0.09, 0.62, 0.09); list.push(at); } return (t) => list.forEach((j, k) => { j.rotation.x = 0.3 * Math.sin(t * 4 - k * 0.9); j.rotation.z = 0.25 * Math.sin(t * 3 - k); }); }, { big: true });
  } },
  // Solid gold, or near enough: it catches the light.
  gold: { paint: dye(0.92, 0xf8c020, 0xe09a08, 0xffe880), glow: (c, t) => c.setRGB(0.22 + 0.05 * Math.sin(t * 5), 0.13, 0), grow: (b, n) => {
    b.put(0, shine(1.3)); b.every(1, shine(1.3));
    b.every(2, (g, seg) => { const list = [0, 1].map(() => part(g, GEM, lit(0xfffff0))); return (t) => list.forEach((m, k) => { const u = (t * 1.1 + seg * 0.37 + k * 0.5) % 1, a = Math.floor(t * 1.1 + seg * 0.37 + k * 0.5) * 2.4 + seg + k, s = Math.sin(Math.PI * u); m.position.set(1.1 * Math.sin(a), 0.4 + 0.8 * Math.abs(Math.cos(a)), 0.7 * Math.cos(a * 1.7)); m.scale.set(0.14 * s, (0.42 + 0.06 * n) * s, 0.14 * s); m.rotation.z = u * 2; }); });
  } },
  // Yellow and black, with the sign on it, and a glow that comes and goes.
  radio: { paint: (c, k) => c.set(k === 1 ? 0x16181c : 0xf4dc18), glow: (c, t) => c.setRGB(0.02, 0.2 + 0.16 * Math.sin(t * 4), 0.02), grow: (b, n) => {
    times(n, 3, (k) => b.put(3 + k * 2, (g) => { const face = joint(g, 0, 1.9, -0.2), black = lit(0x101010); face.rotation.x = -0.5; part(face, TUBE, lit(0xffe820), 0, 0, 0, 1.35, 0.14, 1.35, SIDE); part(g, BOX, lam(0x40444c), 0, 0.95, 0, 0.2, 0.9, 0.2); for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) { const a = (j * Math.PI * 2) / 3, m = part(face, TRI, black, Math.sin(a) * 0.3, Math.cos(a) * 0.3, s * 0.09, 0.9, 0.9, 1); m.rotation.set(0, s > 0 ? 0 : Math.PI, s > 0 ? -a : a, 'YXZ'); } part(face, TUBE, black, 0, 0, s * 0.02, 0.22, 0.16, 0.22, SIDE); } }, { big: true }));
    b.put(-1, (g) => { const list = [0, 1, 2].map(() => part(g, BALL, seen(0.6, 0x60ff40))); return puffs(list, 0.8, (k, u) => [0.4 * Math.sin(k * 2.2 + u * 3), 0.6 + 2 * u, -0.8 - 0.8 * u], 0.5); }, { big: true });
  }, show: (v, w) => v.spray(w.x, 1, w.z, [0x60ff40, 0xf4dc18], { n: 18, speed: 5, up: 5 }) },
  // Toadstools, all down its back.
  shrooms: { grow: (b, n) => { const cap = lam(0xe02420), stalk = lam(0xf4ecd8), dot = lam(0xffffff), grow = (g, x, z, s, lean) => { const m = joint(g, x, 0.75, z); m.rotation.z = lean; part(m, TUBE, stalk, 0, 0.55 * s, 0, 0.24 * s, 1.1 * s, 0.24 * s); part(m, BALL, cap, 0, 1.15 * s, 0, 0.8 * s, 0.52 * s, 0.8 * s); part(m, BALL, stalk, 0, 1.02 * s, 0, 0.7 * s, 0.24 * s, 0.7 * s); for (const [a, h, r] of [[0, 0.98, 0], [0.4, 0.72, 0.55], [2.3, 0.72, 0.55], [4.2, 0.72, 0.55]]) part(m, BALL, dot, Math.sin(a) * r * s, (1.15 + 0.52 * h * 0.9) * s, Math.cos(a) * r * s, 0.17 * s, 0.1 * s, 0.17 * s); }; b.top(1.5, (g) => grow(g, 0, 0, 1.15, 0.1)); b.every(1, (g, seg) => { const s = [0.7, 1.15, 0.85, 1.3][seg % 4]; grow(g, seg % 2 ? 0.45 : -0.45, 0, s, seg % 2 ? -0.4 : 0.4); if (n > 1) grow(g, seg % 2 ? -0.6 : 0.6, 0.2, 0.55, seg % 2 ? 0.7 : -0.7); }); } },
  // Small and sour-looking, till it's touched.
  puffer: { paint: dye(0.6, 0xe8c878, 0xd0a850, 0xf8e8b8), swell: (i, n, w, t) => (w.puffed > 0 ? 1.8 + 0.05 * Math.sin(t * 34 + i) : 1), grow: (b, n) => {
    b.every(1, (g, seg) => { const spine = lam(0x8a6028); for (let j = 0; j < 9 + n * 2; j++) { const a = -2 + (4 * j) / (8 + n * 2), z = ((j * 5 + seg) % 3 - 1) * 0.45, r = Math.sqrt(1 - z * z * 0.8); part(g, CONE, spine, Math.sin(a) * 1.18 * r, Math.cos(a) * 1.18 * r, z, 0.09, 0.62, 0.09, z * 0.9, 0, -a); } });
    b.put(0, (g) => { part(g, HOOP, lam(0xf0a0a0), 0, -0.2, 0.98, 0.32, 0.26, 2); const fins = pair(g, 0.9, 0, -0.2, (f, s) => { part(f, CONE, lam(0xf0b040), s * 0.6, 0, 0, 0.14, 1.3, 0.75, 0, 0, s * SIDE); }); return (t) => fins.forEach((f, i) => { f.rotation.y = (i ? 1 : -1) * 0.6 * Math.sin(t * 15); }); });
  } },
  // Boxes. (It's as many of them long as it was of balls.)
  square: { boxy: true },
  // Its eyes, its shadow, and whatever it's wearing.
  unseen: { clear: 0.09 },
  // Little mirrors, all over it, that flash as they turn.
  scales: { paint: dye(1, 0x8090b0, 0x64749a, 0x9cacc8), glow: (c, t) => { const k = Math.max(0, Math.sin(t * 2.6)) ** 6 * 0.2; c.setRGB(k, k, k); }, grow: (b, n) => b.every(1, (g, seg) => {
    const list = Array.from({ length: 6 }, (_, j) => { const a = -1.5 + j * 0.6, m = part(g, GEM, lit(0xffffff), Math.sin(a), Math.cos(a), j % 2 ? 0.4 : -0.4, 0.3, 0.07, 0.36, 0, 0, -a); m.userData.own = [0xa8c0e0, 0x88a0d0, 0xc8d8f0][j % 3]; return m; });
    return (t) => list.forEach((m, j) => { const f = Math.max(0, Math.sin(t * 4 + j * 2.1 + seg * 1.3)) ** 8, s = 0.3 + (0.25 + 0.05 * n) * f; m.scale.set(s, 0.07 + 0.2 * f, s * 1.2); m.material.color.setHex(f > 0.35 ? 0xffffff : m.userData.own); });
  }), show: (v, w) => v.spray(w.x, 1.4, w.z, [0xffffff, 0xc8e8ff, 0xffffa0], { n: 20, speed: 9, up: 7, size: [0.08, 0.08, 0.6] }) },
  // Blue with cold: snow on top, icicles below.
  frosty: { paint: dye(0.78, 0xa0dcff, 0x78c0f0, 0xe0f4ff), grow: (b, n) => {
    const snow = lam(0xffffff), ice = lam(0xc8f0ff, { transparent: true, opacity: 0.85 }), at = (g, seg) => { part(g, BALL, snow, 0, 0.55, 0, 0.86, 0.56, 0.9); for (const [a, l] of [[-1.25, 0.8], [-1.75, 0.55], [1.25, 0.6], [1.75, 0.9]]) part(g, CONE, ice, Math.sin(a) * 0.98, Math.cos(a) * 0.9 - l * 0.4, ((seg * 7) % 5 - 2) * 0.15, 0.17, l, 0.17, Math.PI); };
    b.put(0, at); b.every(1, at); b.every(2, (g, seg) => { for (const s of [-1, 0, 1]) part(g, GEM, ice, s * 0.5, 1.25 + (s ? 0 : 0.35) + 0.08 * n, 0, 0.18, s ? 0.62 : 0.95, 0.18, 0, seg, -s * 0.5); });
  } },
  // Bellows from end to end, and the keys down both sides.
  accordion: { stretch: (w, t, u) => (w.count % 2 ? 1 + 0.95 * Math.sin(Math.PI * u) : 1 - 0.4 * Math.sin(Math.PI * u)), grow: (b) => {
    b.every(1, (g) => { const dark = lam(0x8a1420), cream = lam(0xf8ecc8); for (let k = -2; k <= 2; k++) part(g, TUBE, k % 2 ? cream : dark, 0, 0, k * 0.26, k % 2 ? 1.02 : 1.25, 0.15, k % 2 ? 1.02 : 1.25, SIDE); });
    for (const [seg, z] of [[1, 0.4], [-2, -0.3]]) b.put(seg, (g) => { part(g, BOX, lam(0x701018), 0, 0.15, z, 2.7, 2.5, 0.55); part(g, BOX, lam(0xe8b830), 0, 1.45, z, 2.8, 0.18, 0.65); for (const s of [-1, 1]) { part(g, BOX, lam(0xffffff), s * 1.45, 0.15, z, 0.3, 2.2, 1); for (let k = 0; k < 6; k++) part(g, BOX, lam(0x101014), s * 1.56, -0.75 + k * 0.36, z - 0.15, 0.2, 0.16, 0.6); } }, { big: true });
  } },
  // It never quite stops wobbling. There's fruit in it.
  jelly: { clear: 0.62, paint: (c) => c.offsetHSL(0, 0.25, 0.04), swell: (i, n, w, t) => 1 + 0.16 * Math.sin(t * 13 - i * 1.2) + (w.taps ? 0.03 * Math.sin(t * 29 + i) : 0), grow: (b) => { const fruit = [0xe01830, 0xf8a010, 0x68c020, 0xf8f0a0], at = (g, seg) => { for (let j = 0; j < 2; j++) { const a = seg * 2.1 + j * 2.7; part(g, BALL, lit(fruit[(seg + j) % 4]), 0.45 * Math.sin(a), 0.3 * Math.cos(a * 1.3), 0.35 * Math.cos(a), 0.3); } shine(1.35)(g); }; b.put(0, shine(1.35)); b.every(1, at); }, show: (v, w) => v.spray(w.x, 0.8, w.z, [0xf890b0, 0xffd0e0], { n: 14, speed: 4, up: 6 }) },
  // Fit to burst, and leaking.
  gas: { paint: dye(0.72, 0x98c040, 0x80a430, 0xb4d858), swell: (i, n, w, t) => (i > 1 && i < n - 2 ? 1 + (0.62 + 0.05 * Math.sin(t * 7 + i)) * Math.sin((Math.PI * (i - 1)) / (n - 3)) : 1), grow: (b, n) => b.put(-1, (g) => puffs(Array.from({ length: 3 + n }, () => part(g, BALL, seen(0.6, 0xb0f030))), 1.1, (k, u) => [0.6 * Math.sin(k * 2.6 + u * 4), 0.3 + 1.7 * u, -0.6 - 2.4 * u], 1), { big: true }), show: (v, w) => v.spray(w.x, 0.7, w.z, [0xa0d830, 0x78a820, 0xc8f060], { n: 26, speed: 6, up: 3 }) },
};
