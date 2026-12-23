// What the more elaborate items leave on the road. (index.js says how each of these is made up, and sim/things/list.js what
// each of them does, and what its number is.)
import * as THREE from '../../../vendor/three.module.min.js';
import { charOf } from '../../characters.js';
import { locate } from '../../sim/track.js';
import { FUSE } from '../../sim/things/list.js';
import { lam, lit, model, part, both, melt, mark, rod, ease, BLACK, BALL, BOX, CONE, ROCK, RING, TUBE } from '../build.js';
import { canvasTex } from '../scenery.js';

// Which way the road goes where a thing is, for things that stand across it.
const across = (t, v) => { const l = locate(v.race.track, t.x, t.z, -1); return Math.atan2(l.tx, l.tz); };
const HOOP = new THREE.TorusGeometry(1, 0.09, 5, 18), BRIGHT = [0xff3048, 0xffd020, 0x30d060, 0x30a0ff, 0xc050f0, 0xff8020];
export const BURST = 8.6; // how high up a firework goes off

// A breaking wave, from the side, dragged out sideways: up its long back, over the lip, and down the hollow face of it.
function breaker() {
  const sh = new THREE.Shape([[-7.5, 0], [-5.4, 0.45], [-3.6, 1.15], [-2, 1.95], [-0.7, 2.45], [0.4, 2.55], [1.25, 2.2], [1.7, 1.6], [1.15, 1.85], [0.55, 1.7], [0.2, 1.2], [0.3, 0.6], [0.85, 0.18], [1.7, 0]].map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -0.5); g.rotateY(-Math.PI / 2);
  return g;
}
// The six sides of a die, as pictures. (Once it's stopped rolling, it's what it's stopped on whichever side it's looked at from.)
const PIPS = [[[8, 8]], [[4, 4], [12, 12]], [[4, 4], [8, 8], [12, 12]], [[4, 4], [12, 4], [4, 12], [12, 12]], [[4, 4], [12, 4], [8, 8], [4, 12], [12, 12]], [[4, 3.5], [12, 3.5], [4, 8], [12, 8], [4, 12.5], [12, 12.5]]];
const face = (n) => new THREE.MeshLambertMaterial({ map: canvasTex(16, 16, (c) => { c.fillStyle = '#fcfcf8'; c.fillRect(0, 0, 16, 16); c.strokeStyle = '#c8c8d4'; c.strokeRect(0.5, 0.5, 15, 15); c.fillStyle = n ? '#181820' : '#d81020'; for (const [x, y] of PIPS[n]) { c.beginPath(); c.arc(x, y, n ? 1.7 : 3, 0, 7); c.fill(); } }) });
let sides = null; // (every die there is uses the same six)
const six = () => { if (!sides) { sides = PIPS.map((_, n) => face(n)); for (const m of sides) m.userData.shared = true; } return sides; };

export default {
  // The line, tight, and the hook and float half way along it.
  line: { make: () => model((g) => { const line = part(g, BOX, lit(0xf8f8ff)), float = new THREE.Group(); part(float, BALL, lam(0xe82030), 0, 0.14, 0, 0.3); part(float, BALL, lam(0xffffff), 0, -0.08, 0, 0.29); part(float, new THREE.TorusGeometry(0.34, 0.07, 4, 8, 4.2), lam(0xb8bcc8), 0, -0.75, 0); g.add(float); return { line, float }; }), draw(m, t, v, n) {
    const a = v.race.worms[n % 100], b = v.race.worms[Math.floor(n / 100)], { line, float } = m.userData;
    m.visible = !!a && !!b;
    if (!m.visible) return;
    m.position.set(0, 0, 0); rod(line, a.x, 0.8, a.z, b.x, 0.8, b.z, 0.1); float.position.set((a.x + b.x) / 2, 0.85, (a.z + b.z) / 2); float.rotation.y = v.time * 12;
  } },
  // It gets up out of nothing, foaming along the top, and goes back to it.
  wave: { make: () => model((g) => {
    const w = breaker(), water = part(g, w, lam(0x2078d8)), foam = Array.from({ length: 26 }, (_, k) => part(g, BALL, lam(k % 3 ? 0xffffff : 0xd0ecff)));
    // (Ripples up the back of it.)
    for (const [z, y, tilt, colour] of [[-6, 0.33, -0.22, 0x4c9cf0], [-4.6, 0.8, -0.38, 0x2f88e4], [-3.3, 1.42, -0.46, 0x6cb4f8], [-2.2, 1.96, -0.44, 0x3c94ec]]) for (let k = 0; k < 7; k++) part(g, BOX, lit(k % 2 ? colour : 0xa8d8ff), (k - 3) * 0.14 + 0.03 * Math.sin(k * 5 + z), y, z + 0.3 * Math.sin(k * 3 + z), 0.085, 0.06, k % 2 ? 0.42 : 0.2, tilt);
    return { water, foam };
  }), draw(m, t, v, n) {
    const wide = v.race.track.hw * 2 + 0.6;
    m.rotation.y = across(t, v) + (v.race.weather.type === 'reverse' ? Math.PI : 0); m.scale.set(wide, Math.max(0.02, n), 1);
    m.userData.foam.forEach((b, k) => { const low = k > 17, u = low ? (k - 17.5) / 8 : (k + 0.5) / 18, bob = Math.sin(v.time * 9 + k * 1.7), r = (low ? 0.62 : 0.5) + 0.14 * bob; b.position.set(u - 0.5, low ? 0.2 : 2.35 + 0.16 * bob, low ? 1.7 + 0.35 * Math.sin(v.time * 6 + k * 2.3) : 0.9 + 0.3 * Math.sin(v.time * 5 + k)); b.scale.set(r / wide, r * 0.8, r); });
  } },
  // Stuck fast, with a rope from the end of the handle to whoever's on the other end.
  plunger: { make: () => model((g) => { const red = lam(0xd82028); const h = model((q) => { part(q, new THREE.CylinderGeometry(0.4, 0.78, 0.55, 9), red, 0, 0.7, 0.28, 1, 1, 1, Math.PI / 2); part(q, BALL, red, 0, 0.7, 0.55, 0.42); part(q, TUBE, lam(0xe0b070), 0, 0.7, 1.3, 0.12, 1.6, 0.12, Math.PI / 2); part(q, BALL, lam(0xe0b070), 0, 0.7, 2.1, 0.17); }); g.add(melt(h)); return { rope: part(g, BOX, lam(0xf0e0b0)) }; }), draw(m, t, v, n) {
    const o = v.race.worms[n];
    if (!o) return;
    const dx = o.x - t.x, dz = o.z - t.z;
    m.rotation.y = Math.atan2(dx, dz); m.position.y = 0.05 * Math.sin(v.time * 40); rod(m.userData.rope, 0, 0.7, 2.1, 0, 0.75, Math.max(2.2, Math.hypot(dx, dz) + 0.3), 0.11);
  } },
  die: { make: () => { const faces = six(), g = model(() => {}), cube = new THREE.Mesh(BOX, [2, 3, 0, 5, 1, 4].map((k) => faces[k])); cube.scale.setScalar(1.7); g.add(cube); g.userData = { cube, faces, mixed: cube.material }; return g; }, draw(m, t, v, n) {
    const { cube, faces, mixed } = m.userData;
    if (n) { cube.material = faces[n - 1]; cube.rotation.set(0, across(t, v) + 0.35, 0); cube.position.y = 0.85; return; }
    cube.material = mixed; cube.rotation.set(v.time * 11, v.time * 5, v.time * 8); cube.position.y = 1.2 + 1.5 * Math.abs(Math.sin(v.time * 8));
  } },
  // Down they come, open. Shut they go, and up again.
  shears: { make: () => model((g) => {
    const steel = lam(0xd0d8e4), edge = lit(0xffffff), red = lam(0xe02828);
    const blades = both((s) => { const b = new THREE.Group(); part(b, BOX, steel, s * 0.2, -1.9, 0, 0.55, 3.8, 0.22); part(b, BOX, edge, -s * 0.06, -1.9, 0, 0.07, 3.6, 0.24); part(b, CONE, steel, s * 0.2, -4.1, 0, 0.32, 0.7, 0.14, Math.PI); part(b, BOX, red, -s * 0.35, 1.1, 0, 0.4, 2.2, 0.4, 0, 0, s * 0.25); part(b, HOOP, red, -s * 0.85, 2.7, 0, 0.75, 0.95, 2.4); melt(b); g.add(b); return b; });
    part(g, TUBE, lam(0xf8c820), 0, 0, 0, 0.3, 0.6, 0.3, Math.PI / 2);
    return { blades };
  }), draw(m, t, v, n) {
    const down = ease(n / 0.35) - ease((n - 0.7) / 0.3), open = 1 - ease((n - 0.42) / 0.12);
    m.rotation.y = across(t, v); m.position.y = 14 - 9.9 * down; m.userData.blades.forEach((b, k) => { b.rotation.z = (k ? 1 : -1) * 0.6 * open; });
  } },
  // Out of the sky, and into the road, point first; and the chain from it to whoever it was meant for.
  anchor: { make: () => melt(model((g) => { const iron = lam(0x30343c), rust = lam(0x8a4a28), q = new THREE.Group(); part(q, BOX, iron, 0, 1.6, 0, 0.42, 3.2, 0.42); part(q, HOOP, iron, 0, 3.5, 0, 0.46, 0.46, 2); part(q, BOX, rust, 0, 2.6, 0, 2.2, 0.34, 0.34); for (const s of [-1, 1]) { part(q, BOX, iron, s * 0.62, 0.22, 0, 1.4, 0.44, 0.44, 0, 0, s * 0.5); part(q, CONE, iron, s * 1.42, 0.95, 0, 0.42, 1, 0.3, 0, 0, -s * 0.35); } q.rotation.set(0.35, 0.5, 0.3); q.position.y = -0.25; g.add(q); })), draw(m, t, v, n) {
    const w = v.race.worms[Math.floor(n)], u = Math.min(1, (n % 1) / 0.3), y = 16 * (1 - u * u);
    m.position.y = y; m.rotation.y = across(t, v);
    if (w) v.chain(t.x + 0.4, 3 + y, t.z - 0.3, w.x, 0.6 + (w.lift || 0), w.z, 0.7, 11);
  } },
  boomerang: { make: () => melt(model((g) => { const wood = lam(0xf09030, { emissive: 0x402000 }), paint = lam(0xfff4c8), red = lam(0xf02818); for (const s of [-1, 1]) { const a = new THREE.Group(); a.rotation.y = s * 0.95; part(a, BOX, wood, 0, 0, 0.95, 0.52, 0.16, 1.9); part(a, BOX, red, 0, 0, 1.35, 0.54, 0.18, 0.22); part(a, BOX, paint, 0, 0, 1, 0.54, 0.18, 0.16); part(a, TUBE, wood, 0, 0, 1.9, 0.26, 0.16, 0.26); g.add(a); } })), draw(m, t, v) { m.position.y = 1.15 + 0.2 * Math.sin(v.time * 5); m.rotation.set(0.35, v.time * 21, 0.2); m.scale.set(1.45, 2, 1.45); } },
  // Shiny, and going at some speed.
  ball: { make: () => model((g) => { const q = new THREE.Group(); part(q, new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: 0x5020a0, emissive: 0x100430 }), 0, 0, 0, 1.35); for (const s of [-1, 1]) for (const [x, y, z] of [[-0.36, 0.34, 1.05], [0.36, 0.34, 1.05], [0, -0.3, 1.1]]) part(q, BALL, BLACK, x, y, s * z, 0.25); for (let k = 0; k < 9; k++) part(q, BALL, lit(k % 2 ? 0xb060ff : 0x40c8ff), 1.29 * Math.sin(k * 2.4) * Math.cos(k), 1.29 * Math.sin(k * 1.1), 1.29 * Math.cos(k * 2.4) * Math.cos(k), 0.1); q.position.y = 1.35; g.add(q); part(g, BALL, lit(0xffffff), -0.5, 2.25, 0.5, 0.2, 0.14, 0.2); return { q }; }), draw(m, t, v) { v.face(m); m.userData.q.rotation.x = v.time * 10.5; } },
  // A hole, and everything going round it and down it.
  portal: { make: () => model((g) => { const hole = mark(0x050308); hole.scale.setScalar(1.75); g.add(hole); part(g, RING, lit(0x9040ff), 0, 0.1, 0, 1.75, 1.75, 0.5, Math.PI / 2); return { bits: Array.from({ length: 14 }, (_, k) => part(g, BOX, lit(k % 2 ? 0xd8a0ff : 0x50e0ff))) }; }), draw(m, t, v) { m.userData.bits.forEach((b, k) => { const u = (v.time * 0.9 + k / 14) % 1, a = v.time * 3 + k * 2.4 + u * 4, r = 2.3 * (1 - u); b.position.set(r * Math.cos(a), 0.12 + 0.9 * (1 - u) * u, r * Math.sin(a)); b.rotation.y = -a; b.scale.set(0.3 * (1.1 - u), 0.08, 0.12); }); } },
  // Round, blue and bouncy. (n: how much it's still shaking.)
  tramp: { make: () => model((g) => { const f = new THREE.Group(), blue = lam(0x2060e0), steel = lam(0xc0c8d4); part(f, new THREE.TorusGeometry(1, 0.13, 5, 16), blue, 0, 0.75, 0, 2.15, 2.15, 2, Math.PI / 2); for (let k = 0; k < 6; k++) { const a = k * 1.047; part(f, TUBE, steel, 2.05 * Math.sin(a), 0.36, 2.05 * Math.cos(a), 0.1, 0.72, 0.1); } for (let k = 0; k < 14; k++) { const a = k * 0.449; part(f, BOX, steel, 1.82 * Math.sin(a), 0.77, 1.82 * Math.cos(a), 0.08, 0.08, 0.4, 0, a); } g.add(melt(f)); const mat = new THREE.Group(); part(mat, new THREE.ConeGeometry(1, 1, 14, 1, true), lam(0x20222c, { side: THREE.DoubleSide }), 0, -0.5, 0, 1.68, 1, 1.68, Math.PI); part(mat, HOOP, lit(0xf8e040), 0, -0.45, 0, 0.92, 0.92, 0.7, Math.PI / 2); mat.position.y = 0.8; g.add(mat); return { mat }; }), draw(m, t, v, n) { m.userData.mat.scale.y = 0.12 + n * 0.9 * Math.sin(v.time * 34); } },
  whoopee: { make: () => model((g) => { const pink = lam(0xf05890), dark = lam(0xb83060), q = new THREE.Group(); part(q, BALL, pink, 0, 0.36, 0, 1.15, 0.42, 1.1); part(q, new THREE.TorusGeometry(1, 0.08, 4, 12), dark, 0, 0.34, 0, 1.16, 1.11, 1, Math.PI / 2); part(q, BOX, dark, 0, 0.32, -1.35, 0.42, 0.14, 0.7); part(q, BOX, dark, 0, 0.32, -1.75, 0.66, 0.18, 0.24); g.add(melt(q)); return { q }; }), draw(m, t, v) { const k = 0.1 * Math.sin(v.time * 4 + t.x); m.userData.q.scale.set(1 - k * 0.4, 1 + k * 2, 1 - k * 0.4); m.rotation.y = t.x * 3 + t.z; } },
  // A donkey, in paper frills, on the end of a rope from nowhere in particular. (n: how many times it's been hit.)
  pinata: { make: () => model((g) => {
    const d = new THREE.Group(), frill = BRIGHT.map((c) => lam(c)), black = BLACK;
    for (let k = 0; k < 6; k++) part(d, BOX, frill[k], 0, 0, -1.15 + k * 0.46, 1.15 + 0.12 * (k % 2), 1.1 + 0.12 * (k % 2), 0.44);
    for (const s of [-1, 1]) for (const z of [-0.9, 0.95]) for (let k = 0; k < 3; k++) part(d, BOX, frill[(k * 2 + (z > 0 ? 1 : 0)) % 6], s * 0.4, -0.75 - k * 0.32, z, 0.38 + 0.08 * (k % 2), 0.31, 0.4 + 0.08 * (k % 2));
    for (let k = 0; k < 3; k++) part(d, BOX, frill[(k + 2) % 6], 0, 0.55 + k * 0.32, 1.3 + k * 0.2, 0.62, 0.36, 0.62);
    part(d, BOX, frill[1], 0, 1.35, 2, 0.66, 0.6, 0.8); part(d, BOX, frill[0], 0, 1.25, 2.55, 0.56, 0.44, 0.4); for (const s of [-1, 1]) { part(d, BOX, frill[3], s * 0.24, 1.95, 1.7, 0.16, 0.7, 0.24, -0.2, 0, -s * 0.2); part(d, BALL, lam(0xffffff), s * 0.34, 1.45, 2.1, 0.17); part(d, BALL, black, s * 0.44, 1.45, 2.16, 0.09); }
    part(d, BOX, frill[4], 0, 0.2, -1.6, 0.16, 0.9, 0.2, 0.5); melt(d); d.position.y = -14; g.add(d); part(g, BOX, lam(0xe8d8a8), 0, -6.7, 0, 0.09, 13.4, 0.09); g.position.y = 0;
    const swing = new THREE.Group(); while (g.children.length) swing.add(g.children[0]); swing.position.y = 16.1; g.add(swing);
    return { swing, d };
  }), draw(m, t, v, n) {
    const { swing, d } = m.userData, big = 0.05 + 0.05 * n;
    m.rotation.y = across(t, v) + Math.PI / 2; swing.rotation.set(big * Math.sin(v.time * (2 + n * 2.5)), 0, big * 0.7 * Math.cos(v.time * (2 + n * 2.5))); d.rotation.y = 0.35 * n * Math.sin(v.time * 5); d.scale.set(1 + 0.04 * n * Math.sin(v.time * 19), 1, 1);
  } },
  // A rocket, up on its own sparks. Then a ball of stars, and when that's faded, a worm. (n: seconds since it was lit.)
  firework: { make: () => model((g) => {
    const rocket = model((r) => { part(r, TUBE, lam(0xe02030), 0, 0, 0, 0.32, 1.5, 0.32); part(r, TUBE, lam(0xf8d020), 0, 0.2, 0, 0.34, 0.3, 0.34); part(r, CONE, lam(0x2050e0), 0, 1.05, 0, 0.45, 0.7, 0.45); part(r, BOX, lam(0xd0a868), 0.3, -1.2, 0, 0.08, 2.8, 0.08); }); g.add(melt(rocket));
    const stars = Array.from({ length: 54 }, (_, k) => { const y = 1 - (2 * (k + 0.5)) / 54, r = Math.sqrt(1 - y * y), a = k * 2.4; return { m: part(g, ROCK, lit(BRIGHT[k % 6])), d: [r * Math.cos(a), y, r * Math.sin(a)] }; });
    const worm = Array.from({ length: 11 }, (_, k) => part(g, BALL, lit(k % 2 ? 0xffb0c8 : 0xff5890))), eyes = both((s) => { const e = part(g, BALL, lit(0xffffff)); part(e, BALL, BLACK, s * 0.1, 0.1, -0.75, 0.55); return e; });
    return { rocket, stars, worm, eyes, flame: [0, 1, 2, 3].map((k) => part(g, ROCK, lit(k % 2 ? 0xffe060 : 0xff8020))) };
  }), draw(m, t, v, n) {
    const { rocket, stars, worm, eyes, flame } = m.userData, up = Math.min(1, n / FUSE), y = 1.6 + (BURST - 1.6) * up * up, u = (n - FUSE) / 1.5, on = u > 0 && u < 1;
    m.rotation.y = across(t, v); rocket.visible = u <= 0; rocket.position.set(0.12 * Math.sin(n * 30), y, 0);
    flame.forEach((f, k) => { f.visible = u <= 0; f.position.set(0.25 * Math.sin(v.time * 40 + k * 2), y - 1 - k * 0.5, 0.25 * Math.cos(v.time * 37 + k)); f.scale.setScalar(0.34 - k * 0.05); });
    stars.forEach(({ m: s, d }, k) => { const r = 6 * (1 - (1 - Math.min(1, Math.max(0, u))) ** 3); s.visible = on; s.position.set(d[0] * r, BURST + d[1] * r - 2.4 * u * u, d[2] * r); s.scale.setScalar((0.5 - 0.42 * u) * (Math.floor(v.time * 18 + k) % 3 ? 1 : 0.4)); });
    const w = Math.max(0, Math.min(1, u * 3 - 0.2, (2 - u) * 3)), at = (k) => [(k - 5) * 1.05, BURST + 1.15 * Math.sin(k * 0.95 + v.time * 5)];
    worm.forEach((b, k) => { b.visible = w > 0; b.position.set(...at(k), 0); b.scale.setScalar(Math.max(0.01, (k ? 0.68 : 0.95) * w)); });
    eyes.forEach((e, k) => { e.visible = w > 0; const [x, h] = at(0); e.position.set(x + (k ? 0.4 : -0.4), h + 0.42, -0.72); e.scale.setScalar(Math.max(0.01, 0.34 * w)); });
  } },
  // All that's left of the outside of somebody, eyes and all.
  skin: { make: () => model((g) => { const mats = [0, 1].map(() => lam(0xffffff)); for (let k = 0; k < 8; k++) part(g, BALL, mats[k % 2], 0.22 * Math.sin(k * 1.7), 0.12 + 0.05 * (k % 3), -k * 0.46, 0.5 - (k > 5 ? 0.12 : 0), 0.16, 0.4); for (const s of [-1, 1]) part(g, BALL, BLACK, s * 0.2, 0.24, 0.12, 0.13, 0.05, 0.16); part(g, BOX, BLACK, 0, 0.2, -1.8, 0.07, 0.12, 2.4); return { mats }; }), draw(m, t, v, n) {
    const o = v.race.worms[n], { mats } = m.userData;
    m.rotation.y = t.x * 2 + t.z; m.position.y = 0.03 * Math.sin(v.time * 6);
    if (o && mats.of !== n) { mats.of = n; mats.forEach((q, k) => q.color.setHex(charOf(o).color).lerp(new THREE.Color(0xffffff), 0.45 + 0.2 * k)); }
  } },
};
