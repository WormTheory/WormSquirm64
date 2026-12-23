// What a worm's holding, wearing, riding or suffering because of an item (its own, or somebody else's), by the key of the
// state that goes with it. These are more of the entries that states.js has, made the same way: see there, and trimmings.js.
import * as THREE from '../../vendor/three.module.min.js';
import { charOf } from '../characters.js';
import { lam, lit, model, part, both, melt, rod, BLACK, BALL, BOX, CONE, ROCK, TUBE } from './build.js';
import { HOOP, joint, puffs } from './genes/parts.js';
import { makeHand } from './beasts.js';
import { makeItemBox } from './itembox.js';
import { canvasTex } from './scenery.js';
import { sign } from './vehicles.js';

const HALF = new THREE.TorusGeometry(1, 0.34, 6, 9, Math.PI), FUNNEL = new THREE.ConeGeometry(1, 1, 12, 1, true), BIG = { big: true };
// So many see-through balls, for steam, smoke or gas; and so many of anything else, one at a time.
const steam = (g, n, colour = 0xffffff) => Array.from({ length: n }, () => part(g, BALL, lit(colour, { transparent: true, opacity: 0.6, depthWrite: false })));
const each = (n, make) => Array.from({ length: n }, (_, k) => make(k));
// Something that turns at a speed that can change: returns a way to say how fast it's going now, and be told how far round it is.
const spinner = () => { let a = 0, was = null; return (t, speed) => { a += Math.min(0.1, was === null ? 0 : Math.max(0, t - was)) * speed; was = t; return a; }; };

// Something drawn on nothing, that always faces whoever's looking: words, or a crotchet or a pair of quavers.
const floating = (g, w, h, draw) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ alphaTest: 0.5, map: canvasTex(w, h, (c) => { c.clearRect(0, 0, w, h); draw(c); }) })); m.userData.wide = w / h; g.add(m); return m; };
const words = (g, text, ink) => floating(g, 32, 20, (c) => { c.font = '900 17px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#281008'; c.strokeText(text, 16, 11, 30); c.fillStyle = ink; c.fillText(text, 16, 11, 30); });
const note = (g, ink, two) => floating(g, 18, 18, (c) => { for (const [colour, fat] of [['#181020', 1.4], [ink, 0]]) { c.fillStyle = colour; for (const x of two ? [4.5, 12] : [7]) { c.beginPath(); c.ellipse(x, 13.5, 3 + fat, 2.4 + fat, -0.4, 0, 7); c.fill(); c.fillRect(x + 1.4 - fat, 3 - fat, 1.6 + 2 * fat, 10.5 + fat); } c.fillRect((two ? 5.9 : 8.4) - fat, 3 - fat, (two ? 9 : 5) + 2 * fat, 2.6 + 2 * fat); } });
const big = (m, k) => m.scale.set(k * m.userData.wide, k, 1);

export default {
  // A horseshoe one, held up in front of it, with whatever's coming on its way.
  magnet: (b) => b.put(0, (g) => {
    const h = joint(g, 0, 2.3, 0.7), red = lam(0xe81c30), tip = lam(0xe8ecf4); h.rotation.x = -0.35;
    part(h, HALF, red, 0, 0, 0, 1.15, 1.15, 1.3, -Math.PI / 2); for (const s of [-1, 1]) { part(h, BOX, red, s * 1.15, 0, 0.45, 0.78, 0.82, 0.95); part(h, BOX, tip, s * 1.15, 0, 1.2, 0.8, 0.84, 0.6); }
    const boxes = each(3, () => { const m = makeItemBox(); g.add(m); return m; }), pull = each(3, () => part(g, HOOP, lit(0xfff4a0, { transparent: true, opacity: 0.7 }), 0, 0, 0, 1));
    return (t, w) => {
      h.rotation.z = 0.12 * Math.sin(t * 31);
      boxes.forEach((m, k) => { const u = (t * 0.8 + k / 3) % 1; m.visible = k < w.magnet; m.position.set([-5, 5, 0][k] * (1 - u) ** 1.5, 2.6 + 2.6 * Math.sin(Math.PI * u), 2.6 + 15 * (1 - u) ** 1.4); m.scale.setScalar(2 - 0.9 * u); m.rotation.set(t * 5, t * 7 + k, 0); });
      pull.forEach((m, k) => { const u = 1 - ((t * 1.8 + k / 3) % 1); m.position.set(0, 2.9 + u * 1.2, 2 + u * 4); m.rotation.x = -0.3; m.scale.setScalar(0.8 + u * 1.6); m.material.opacity = 0.7 * (1 - u); });
    };
  }),
  // The nozzle, the coil of hose behind it, and a great deal of water.
  hosing: (b) => {
    b.put(1, (g) => { const green = lam(0x28a048), coil = new THREE.TorusGeometry(1, 0.15, 5, 12); for (let k = 0; k < 4; k++) part(g, coil, green, 0.06 * (k % 2), 1.05 + k * 0.3, -0.5, 1.45 - k * 0.06, 1.45 - k * 0.06, 1, Math.PI / 2, 0.06 * (k - 1.5)); for (let k = 0; k < 5; k++) part(g, BALL, green, 0.5 - k * 0.1, 1.9 - k * 0.3, 0.9 + k * 0.42, 0.2); }, BIG);
    b.put(0, (g) => {
      const brass = lam(0xf0b828), drops = each(36, (k) => part(g, BALL, lit([0x2f8cf0, 0x70c0ff, 0xe0f6ff][k % 3])));
      part(g, TUBE, brass, 0, -0.05, 1.5, 0.3, 1.1, 0.3, Math.PI / 2); part(g, new THREE.CylinderGeometry(0.5, 0.28, 0.5, 8), brass, 0, -0.05, 2.1, 1, 1, 1, Math.PI / 2);
      return (t) => drops.forEach((m, k) => { const u = (t * 1.5 + k / 36) % 1; m.position.set((0.2 + 2.2 * u) * Math.sin(t * 10 - u * 9) + 0.25 * Math.sin(k * 2.4), 5 * u - 6.4 * u * u + 0.2 * Math.cos(k * 1.9), 2.3 + 32 * u); m.scale.set(0.3 + 0.6 * u, 0.3 + 0.6 * u, 0.6 + 0.7 * u); });
    });
  },
  // Whoever it's pointed at: water off it in all directions.
  soaked: (b) => b.every(2, (g, seg) => { const list = each(4, (k) => part(g, BALL, lit(k % 2 ? 0x58b0ff : 0xe0f6ff))); return (t) => list.forEach((m, k) => { const u = (t * 2.3 + k / 4 + seg * 0.17) % 1, a = k * 1.6 + seg, r = 0.8 + 1.9 * u; m.position.set(r * Math.cos(a), 0.4 + 5.5 * u * (1 - u), r * Math.sin(a)); m.scale.setScalar(0.42 * (1 - u) + 0.06); }); }, BIG),
  // Two tanks, two noses, two flames, and no brakes.
  jet: (b) => b.put(1, (g) => {
    const steel = lam(0xc8d0dc), red = lam(0xe02828), dark = lam(0x30343c), body = joint(g);
    for (const s of [-1, 1]) { part(body, TUBE, steel, s * 0.82, 1.15, -0.5, 0.62, 2.7, 0.62, Math.PI / 2); part(body, CONE, red, s * 0.82, 1.15, 1.35, 0.62, 1.1, 0.62, Math.PI / 2); part(body, new THREE.CylinderGeometry(0.42, 0.66, 0.6, 8), dark, s * 0.82, 1.15, -2.1, 1, 1, 1, Math.PI / 2); part(body, BOX, red, s * 1.5, 1.15, -1.1, 0.9, 0.12, 1); }
    part(body, BOX, dark, 0, 1.1, -0.4, 1.2, 0.3, 1.6); part(body, HOOP, dark, 0, 0, 0.3, 1.12, 1.12, 3); melt(body);
    const fire = [0xff6a10, 0xffe060].map((c) => lit(c)), flames = both((s) => fire.map((mat, k) => part(g, CONE, mat, s * 0.82, 1.15, 0, 1, 1, 1, -Math.PI / 2))).flat(), smoke = steam(g, 8, 0xd8d8e0);
    const puff = puffs(smoke, 1.6, (k, u) => [(k % 2 ? 0.82 : -0.82) + 0.5 * Math.sin(k * 3), 1 - u * 2.4, -4.6 - u * 7], 1.3);
    return (t) => { flames.forEach((m, k) => { const inner = k % 2, l = (inner ? 1.7 : 3) * (0.8 + 0.35 * Math.sin(t * 47 + k * 2)); m.scale.set(inner ? 0.3 : 0.55, l, inner ? 0.3 : 0.55); m.position.z = -2.4 - l / 2; }); puff(t); };
  }, BIG),
  // The worm's wound round it, standing up (wormview.js): this is hung from its head, all the way down to the road.
  pogo: (b) => b.put(0, (g) => {
    const blue = lam(0x2068f0), steel = lam(0xd8dce8), red = lam(0xf02838);
    part(g, TUBE, blue, 0, -3.1, 0, 0.2, 5, 0.2); part(g, BOX, steel, 0, -0.75, 0.15, 3.4, 0.24, 0.24); for (const s of [-1, 1]) { part(g, TUBE, red, s * 1.75, -0.75, 0.15, 0.24, 0.9, 0.24, 0, 0, Math.PI / 2); part(g, BOX, red, s * 0.65, -5.1, 0, 0.9, 0.2, 0.5); }
    for (let k = 0; k < 4; k++) part(g, HOOP, steel, 0, -5.45 - k * 0.27, 0, 0.42, 0.42, 1.4, Math.PI / 2 + 0.2); part(g, BALL, BLACK, 0, -6.6, 0, 0.4, 0.3, 0.4);
  }, BIG),
  // A big brass key in its back, going round, slower and slower.
  wound: (b) => b.put(3, (g) => { const key = joint(g, 0, 0.9, 0), brass = lam(0xf0b828, { emissive: 0x302000 }), turn = spinner(); part(key, TUBE, brass, 0, 0.7, 0, 0.22, 1.7, 0.22); part(key, BOX, brass, 0, 1.6, 0, 1, 0.34, 0.34); for (const s of [-1, 1]) part(key, new THREE.TorusGeometry(0.62, 0.24, 5, 9), brass, s * 0.95, 2.1, 0); return (t, w) => { key.rotation.y = turn(t, 2.5 + 2.6 * w.wound); }; }, BIG),
  // Under it, from end to end.
  surf: (b) => b.put(4, (g) => { const m = new THREE.Group(), y = -1.15; part(m, BALL, lam(0xffd428), 0, y, 0.3, 1.75, 0.22, 7.2); part(m, BALL, lam(0xf04830), 0, y + 0.05, 0.3, 0.42, 0.24, 7.25); part(m, BALL, lam(0x20b8c8), 0, y + 0.03, 4.6, 1.2, 0.23, 1.9); part(m, CONE, lam(0x202838), 0, y - 0.6, -5.4, 0.16, 1.2, 0.9, Math.PI); g.add(m); return (t) => { m.rotation.z = 0.12 * Math.sin(t * 5); }; }, BIG),
  // A table for one, properly laid.
  tea: (b) => b.put(0, (g) => {
    const table = joint(g, 0, 0, 3.4), white = lam(0xfcfcfc), blue = lam(0x3868d0), pink = lam(0xf080a8), gold = lam(0xf0c040);
    part(table, new THREE.CylinderGeometry(1.7, 1.95, 1.15, 10), white, 0, -0.35, 0); part(table, TUBE, lam(0xf8d8e4), 0, 0.24, 0, 1.45, 0.05, 1.45);
    part(table, BALL, blue, -0.5, 0.85, 0.35, 0.72, 0.6, 0.72); part(table, CONE, blue, -1.25, 0.95, 0.35, 0.2, 0.8, 0.2, 0, 0, 0.9); part(table, HOOP, blue, 0.25, 0.9, 0.35, 0.36, 0.36, 1.4); part(table, TUBE, white, -0.5, 1.4, 0.35, 0.36, 0.1, 0.36); part(table, BALL, gold, -0.5, 1.55, 0.35, 0.13); part(table, BALL, white, -0.5, 0.85, 0.35, 0.735, 0.14, 0.735);
    for (let k = 0; k < 3; k++) part(table, BOX, [pink, lam(0xf8e060), lam(0x80d880)][k], 0.85 - k * 0.1, 0.36 + k * 0.2, 0.75, 0.5, 0.18, 0.4, 0, k);
    melt(table);
    const cup = joint(g); part(cup, new THREE.CylinderGeometry(0.46, 0.28, 0.55, 9), white, 0, 0, 0); part(cup, TUBE, blue, 0, 0.18, 0, 0.45, 0.1, 0.45); part(cup, HOOP, white, 0.5, 0, 0, 0.2, 0.2, 1.4); part(cup, TUBE, lam(0x9a5818), 0, 0.25, 0, 0.38, 0.06, 0.38); melt(cup);
    const hot = puffs(steam(g, 5), 0.8, (k, u) => [-0.9 + 0.3 * Math.sin(k * 2 + u * 6), 1.5 + u * 2.6, 3.6], 0.6);
    return (t) => { const up = 0.5 + 0.5 * Math.sin(t * 4.4); cup.position.set(0.75 * (1 - up), 0.55 - 0.5 * up, 2.7 - 1.05 * up); cup.rotation.x = -0.75 * up ** 3; hot(t); };
  }, { level: true }),
  // What was in the box?
  gasp: (b) => b.top(3.6, (g) => { const h = joint(g), red = lit(0xff1828), pale = lit(0xffffff); part(h, new THREE.CylinderGeometry(0.62, 0.3, 2.4, 7), red, 0, 2.6, 0); part(h, BALL, red, 0, 0.8, 0, 0.45); for (const s of [-1, 1]) part(h, new THREE.CylinderGeometry(0.12, 0.06, 2, 4), pale, 0.28 * s, 2.7, 0.52 * s); return (t) => { h.scale.setScalar(1 + 0.16 * Math.abs(Math.sin(t * 14))); }; }, { layer: 5 }),
  // It would like everyone to know.
  insured: (b) => b.put(-4, (g) => { let plate = null; const h = joint(g, 0, 1, 0); part(h, TUBE, lam(0xb0b4c0), 0, 0.6, 0, 0.1, 1.6, 0.1); return (t) => { if (!plate) { plate = sign('INSURED', { w: 64, h: 24, size: 14, back: '#f8fcff', ink: '#1048b0' }); plate.position.y = 2; plate.scale.setScalar(1.9); h.add(plate); } h.rotation.z = 0.07 * Math.sin(t * 5); }; }, BIG),
  // An aerial, and somebody on the other end of it.
  remote: (b) => b.top(2.8, (g) => { const h = joint(g), lamp = lit(0xff1020), wave = each(2, () => part(g, HOOP, lit(0xff6070, { transparent: true }), 0, 2.8, 0)); part(h, BOX, lam(0x505868), 0, 0.2, 0, 1.2, 0.45, 1.1); part(h, BALL, lit(0x40ff60), 0.3, 0.45, 0.35, 0.14); part(h, TUBE, lam(0xd0d4e0), 0, 1.5, 0, 0.08, 2.4, 0.08); part(h, BALL, lamp, 0, 2.8, 0, 0.36); return (t) => { lamp.color.setHex(Math.floor(t * 9) % 2 ? 0xff1020 : 0xffb0a0); h.rotation.z = 0.2 * Math.sin(t * 27); wave.forEach((m, k) => { const u = (t * 1.7 + k / 2) % 1; m.scale.setScalar(0.4 + 2.2 * u); m.material.opacity = 1 - u; m.rotation.y = t * 3; }); }; }, { layer: 5 }),
  // And this is them: two sticks, and an aerial as long as you like.
  zapper: (b) => b.put(0, (g) => {
    const h = joint(g, 0, -0.1, 2.1), sticks = both((s) => { const q = joint(h, s * 0.65, 0.3, -0.1); part(q, TUBE, lam(0xd0d4e0), 0, 0.35, 0, 0.09, 0.7, 0.09); part(q, BALL, lam(0xf02838), 0, 0.75, 0, 0.27); return q; });
    part(h, BOX, lam(0x303848), 0, 0, 0, 2.6, 0.6, 1.5); part(h, BOX, lam(0xf8c820), 0, 0.02, -0.76, 1.6, 0.2, 0.05); part(h, TUBE, lam(0xe0e4f0), 0, 1.1, 1.5, 0.07, 3, 0.07, 0.8); part(h, BALL, lam(0xf02838), 0, 2.15, 2.6, 0.18);
    const rings = each(4, () => part(h, HOOP, lit(0x50e0ff, { transparent: true })));
    return (t) => { sticks.forEach((q, k) => { q.rotation.set(0.7 * Math.sin(t * 9 + k * 2), 0, 0.7 * Math.cos(t * 7 + k)); }); rings.forEach((m, k) => { const u = (t * 1.3 + k / 4) % 1; m.position.set(0, 2.2 + u * 1.2, 2.8 + u * 9); m.scale.setScalar(0.5 + 2.6 * u); m.material.opacity = 1 - u; }); };
  }),
  // A rag doll. (It's the spitting image.)
  doll: (b) => b.put(0, (g) => {
    const q = joint(g, 0, 0.1, 1.05), cloth = lam(0xffffff), patch = lam(0xf0e0c0), sew = lam(0x382418); let of = -1;
    for (let k = 0; k < 5; k++) part(q, BALL, cloth, 0, -k * 0.1, 0.5 + k * 0.58, 0.62 - k * 0.06); part(q, BOX, patch, 0.2, 0.42, 1.7, 0.5, 0.3, 0.5);
    for (const s of [-1, 1]) for (const r of [-0.8, 0.8]) part(q, BOX, sew, s * 0.3, 0.5, 0.6, 0.09, 0.09, 0.44, 0, 0, 0).rotation.set(-0.7, r, 0); part(q, BOX, sew, 0, 0.62, 1.1, 0.08, 0.08, 1.4); for (let k = 0; k < 4; k++) part(q, BOX, sew, 0, 0.62 - k * 0.05, 0.6 + k * 0.4, 0.34, 0.07, 0.07);
    q.scale.setScalar(1.5);
    return (t, w, race) => { const o = race && race.worms[w.doll - 1]; if (o && of !== w.doll) { of = w.doll; cloth.color.setHex(charOf(o).color); } q.rotation.set(0.3 * Math.sin(t * 13), 1.15 * Math.sin(t * 15), 0.5 * Math.sin(t * 15)); };
  }),
  // Pins, in whoever it looks like.
  shaken: (b) => { for (const [seg, side, colour] of [[2, 0.6, 0xf02040], [4, -0.7, 0x2060f0], [6, 0.4, 0xf8d020]]) b.put(seg, (g) => { const q = joint(g); q.rotation.set(0.35, 0, -side); part(q, TUBE, lam(0xe0e4f0), 0, 1.9, 0, 0.09, 2.4, 0.09); part(q, BALL, lam(colour), 0, 3.15, 0, 0.5); }, BIG); },
  // Whether it likes it or not: a microphone, its mouth wide open, and the notes coming out of it.
  sing: (b) => b.put(0, (g) => {
    const steel = lam(0xc0c4d0), mouth = part(g, BALL, BLACK, 0, -0.32, 0.82, 0.45), notes = ['#ff4080', '#40a0ff', '#f8d020', '#50e060'].map((c, k) => note(g, c, k % 2));
    part(g, TUBE, steel, 0, -0.9, 2.1, 0.08, 1.4, 0.08); part(g, TUBE, steel, 0, -1.55, 2.1, 0.6, 0.12, 0.6); part(g, TUBE, lam(0x202028), 0, -0.1, 1.95, 0.16, 0.7, 0.16, 1); part(g, BALL, lam(0x585c68), 0, 0.12, 1.6, 0.34);
    return (t) => { mouth.scale.set(0.4, 0.22 + 0.34 * Math.abs(Math.sin(t * 6)), 0.4); notes.forEach((m, k) => { const u = (t * 0.7 + k / 4) % 1; m.position.set((k % 2 ? 1.1 : -1.1) * (0.4 + u) + 0.3 * Math.sin(t * 6 + k), 0.6 + 4 * u, 1.2 + u); big(m, 0.9 + 1.5 * u); m.material.rotation = 0.35 * Math.sin(t * 7 + k); }); };
  }, { level: true }),
  // The machine itself, on its back, and the words, for anybody who doesn't know them.
  karaoke: (b) => b.put(4, (g) => {
    const box = joint(g), black = lam(0x20222c), cones = [], lamps = each(6, (k) => lit([0xff3050, 0xffd020, 0x40e060][k % 3])); let lyrics = null;
    part(box, BOX, black, 0, 2.2, 0, 3.6, 2.5, 1.7); part(box, BOX, lam(0x8030c0), 0, 3.55, 0, 3.8, 0.25, 1.9); melt(box);
    for (const s of [-1, 1]) for (const z of [-0.88, 0.88]) { cones.push(part(g, new THREE.CylinderGeometry(0.7, 0.7, 0.1, 12), lam(0x787c90), s * 1, 1.75, z, 1, 1, 1, Math.PI / 2)); part(g, BALL, BLACK, s * 1, 1.75, z, 0.3, 0.3, 0.12); }
    lamps.forEach((mat, k) => part(g, BALL, mat, -1.5 + k * 0.6, 3.75, 0, 0.24));
    return (t) => {
      if (!lyrics) { lyrics = sign('LA LA LA', { w: 64, h: 16, size: 12, back: '#1028a0', ink: '#ffffff', edge: false }); lyrics.position.set(0, 2.95, -0.9); lyrics.scale.set(1.6, 1.4, 1); const far = lyrics.clone(); far.position.z = 0.9; g.add(lyrics, far); }
      const k = 1 + 0.2 * Math.abs(Math.sin(t * 13)); cones.forEach((m) => m.scale.set(k, 1, k)); lamps.forEach((mat, i) => mat.color.setHex((Math.floor(t * 8) + i) % 3 ? 0x504058 : [0xff3050, 0xffd020, 0x40e060][i % 3]));
    };
  }, BIG),
  // Held up between it and the sun by somebody who ought to know better.
  sunned: (b) => b.put(1, (g) => {
    const HIGH = 8.6, gold = lam(0xe8b030), glass = part(g, TUBE, lit(0xc8f0ff, { transparent: true, opacity: 0.4, depthWrite: false }), 0, HIGH, 0, 3.4, 0.15, 3.4), beam = part(g, FUNNEL, lit(0xfff040, { transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), 0, HIGH / 2 + 0.3, 0, 3.2, HIGH - 0.4, 3.2, Math.PI);
    part(g, HOOP, gold, 0, HIGH, 0, 3.55, 3.55, 5, Math.PI / 2); part(g, TUBE, lam(0x5a3018), 5.9, HIGH, 0, 0.36, 4.4, 0.36, 0, 0, Math.PI / 2);
    const hand = makeHand(); for (const k of ['jug', 'water', 'plaster']) hand.userData[k].visible = false; hand.scale.setScalar(1.7); hand.position.set(7, HIGH + 1, -0.6); g.add(hand);
    const spot = part(g, BALL, lit(0xffffff), 0, 0.9, 0, 0.8), smoke = puffs(steam(g, 6, 0x807878), 0.9, (k, u) => [0.7 * Math.sin(k * 2.3 + u * 4), 1 + u * 4.5, 0.6 * Math.cos(k * 3)], 1.1);
    return (t) => { spot.scale.setScalar(0.7 + 0.25 * Math.sin(t * 41)); spot.material.color.setHex(Math.floor(t * 20) % 2 ? 0xffffff : 0xffe020); beam.material.opacity = 0.32 + 0.08 * Math.sin(t * 13); glass.rotation.y = t; smoke(t); };
  }, { level: true, big: true }),
  // Steaming, on top of its head, and redder and redder.
  potato: (b) => b.top(2.1, (g) => {
    const q = joint(g, 0, 0.95, 0), skin = lam(0xb8803c, { emissive: 0x000000 }), hot = puffs(steam(g, 5), 1.1, (k, u) => [0.7 * Math.sin(k * 2.4 + u * 5), 1.7 + 2.6 * u, 0.5 * Math.cos(k * 1.9)], 0.75);
    part(q, ROCK, skin, 0, 0, 0, 1.55, 1, 1.15); part(q, BALL, skin, 0.35, 0.05, 0.1, 1.35, 0.95, 1.05); part(q, BALL, skin, -0.7, 0.1, 0, 0.95, 0.85, 0.9); for (const [x, y, z] of [[0.6, 0.55, 0.75], [-0.4, 0.75, 0.6], [1.2, 0.3, -0.6], [-1, 0.3, -0.75], [0.1, 0.8, -0.65], [-1.3, -0.2, 0.5]]) part(q, BALL, lam(0x6a4418), x, y, z, 0.13);
    return (t, w) => { const n = Math.max(0, w.potato), near = 1 - Math.min(1, n / 9), beat = Math.max(0, Math.sin(t * (6 + 26 * near * near))); skin.emissive.setRGB((0.15 + 0.85 * beat) * (0.25 + 0.75 * near), 0.12 * near * beat, 0); q.scale.setScalar(1 + 0.3 * near * beat); q.rotation.set(0.1 * Math.sin(t * 9), 0, 0.14 * Math.sin(t * 7)); hot(t); };
  }, { layer: 5 }),
  // Everybody heard that.
  blush: (b) => {
    b.put(0, (g) => { const pink = lit(0xff4070); for (const s of [-1, 1]) part(g, BALL, pink, s * 0.7, -0.02, 0.62, 0.36, 0.28, 0.3); const drops = each(3, () => part(g, BALL, lit(0x80d0ff))); return (t) => drops.forEach((m, k) => { const u = (t * 1.2 + k / 3) % 1, s = k % 2 ? 1 : -1; m.position.set(s * (0.9 + u * 1.3), 0.9 + 2.4 * u * (1 - u), 0.2); m.scale.set(0.16, 0.28, 0.16); }); });
    b.put(-2, (g) => puffs(steam(g, 7, 0x90b838), 0.9, (k, u) => [1.1 * Math.sin(k * 2.4) * (0.4 + u), 0.5 + 2.6 * u, -0.6 - 2.2 * u + 0.5 * Math.cos(k * 2)], 1.7), BIG);
  },
  laugh: (b) => b.put(0, (g) => { const list = ['#ffe030', '#ffffff', '#ffb020'].map((c) => words(g, 'HA', c)); return (t) => list.forEach((m, k) => { const u = (t * 1.3 + k / 3) % 1; m.position.set([-1.9, 1.9, 0][k] * (0.6 + 0.6 * u), 1.5 + 3.8 * u, 0.4); big(m, 1.1 + 1.6 * u); m.material.rotation = 0.3 * Math.sin(t * 20 + k); }); }, { level: true }),
  // Something for it, in paper and ribbon. It rattles.
  gift: (b) => b.top(2.2, (g) => { const q = joint(g, 0, 0.95, 0), red = lam(0xe82040), gold = lam(0xf8d030); part(q, BOX, red, 0, 0, 0, 1.8, 1.5, 1.8); part(q, BOX, gold, 0, 0, 0, 0.36, 1.54, 1.84); part(q, BOX, gold, 0, 0, 0, 1.84, 1.54, 0.36); for (const s of [-1, 1]) part(q, new THREE.TorusGeometry(0.42, 0.15, 4, 8), gold, s * 0.42, 1.05, 0, 1, 0.8, 1, 0, 0, s * 0.4); part(q, BALL, gold, 0, 0.85, 0, 0.2); melt(q); return (t, w) => { const k = 1 / (0.5 + w.gift); q.rotation.set(0.12 * k * Math.sin(t * 43), 0, 0.14 * k * Math.sin(t * 37)); q.scale.setScalar(1 + 0.12 * k * Math.abs(Math.sin(t * 11))); }; }, { layer: 5 }),
  // Seven o'clock.
  ringing: (b) => b.top(2.9, (g) => {
    const q = joint(g, 0, 1.45, 0), red = lam(0xe82838), brass = lam(0xf0c038), clock = joint(q);
    part(clock, new THREE.CylinderGeometry(1.25, 1.25, 0.9, 14), red, 0, 0, 0, 1, 1, 1, Math.PI / 2); for (const z of [-0.47, 0.47]) { part(clock, new THREE.CylinderGeometry(1, 1, 0.04, 14), lam(0xffffff), 0, 0, z, 1, 1, 1, Math.PI / 2); part(clock, BOX, BLACK, 0, 0.32, z * 1.1, 0.12, 0.75, 0.04); part(clock, BOX, BLACK, -0.2 * Math.sign(z), -0.26, z * 1.1, 0.14, 0.62, 0.04, 0, 0, -0.55 * Math.sign(z)); }
    for (const s of [-1, 1]) { part(clock, BALL, brass, s * 0.85, 1.25, 0, 0.52, 0.42, 0.52, 0, 0, -s * 0.6); part(clock, TUBE, brass, s * 0.8, -1.3, 0, 0.12, 0.5, 0.12, 0, 0, s * 0.5); } melt(clock);
    const hammer = joint(q, 0, 1.15, 0); part(hammer, TUBE, BLACK, 0, 0.3, 0, 0.07, 0.6, 0.07); part(hammer, BALL, BLACK, 0, 0.62, 0, 0.2);
    // (Short sharp lines all round it, one lot and then the other.)
    const noise = [0, 1].map((i) => { const m = joint(g, 0, 1.5, 0), ink = lit(i ? 0xffffff : 0xffe840); for (let k = 0; k < 7; k++) { const a = (k + i / 2) * 0.8976, r = 2.35 + 0.35 * i; for (const j of [0, 1]) part(m, BOX, ink, (r + j * 0.55) * Math.sin(a) + (j ? 0.14 : -0.14) * Math.cos(a), (r + j * 0.55) * Math.cos(a) - (j ? 0.14 : -0.14) * Math.sin(a), 0, 0.16, 0.62, 0.16, 0, 0, -a + (j ? 0.5 : -0.5)); } return melt(m); });
    return (t) => { q.rotation.set(0.1 * Math.sin(t * 71), 0, 0.16 * Math.sin(t * 63)); q.position.x = 0.12 * Math.sin(t * 57); hammer.rotation.z = 0.9 * Math.sin(t * 60); noise.forEach((m, k) => { m.visible = Math.floor(t * 14) % 2 === k; m.scale.setScalar(1 + 0.25 * ((t * 7) % 1)); }); };
  }, { layer: 5 }),
  // A round red one, with a face. (It's always smiling.) And its nozzle, and everything on its way in.
  vac: (b) => {
    b.put(3, (g) => {
      const q = joint(g), red = lam(0xe02030); part(q, new THREE.CylinderGeometry(1.3, 1.45, 1.7, 12), red, 0, 1.75, 0); part(q, BALL, BLACK, 0, 2.6, 0, 1.3, 0.7, 1.3); part(q, TUBE, BLACK, 0, 1, 0, 1.55, 0.22, 1.55);
      for (const z of [-1, 1]) { for (const s of [-1, 1]) { part(q, BALL, lam(0xffffff), s * 0.45, 2.1, z * 1.18, 0.32, 0.4, 0.2); part(q, BALL, BLACK, s * 0.42, 2.08, z * 1.34, 0.15, 0.2, 0.1); } part(q, BOX, BLACK, 0, 1.42, z * 1.4, 0.75, 0.12, 0.1); for (const s of [-1, 1]) part(q, BOX, BLACK, s * 0.45, 1.54, z * 1.36, 0.26, 0.12, 0.1, 0, 0, s * 0.8); } melt(q);
      return (t) => { q.scale.set(1 + 0.07 * Math.sin(t * 23), 1 + 0.07 * Math.cos(t * 29), 1 + 0.07 * Math.sin(t * 23)); };
    }, BIG);
    b.put(0, (g) => {
      const pipe = lam(0x383c48), steel = lam(0xd0d4e0), dust = each(16, (k) => part(g, BOX, lit([0xc0b8a8, 0xffffff, 0x90887c, 0xe0d8c8][k % 4])));
      for (let k = 0; k < 7; k++) { const u = k / 6; part(g, BALL, pipe, 0, 1 + 1.1 * Math.sin(Math.PI * u) - 0.4 * u, -1.6 + 2.9 * u, 0.3); } rod(part(g, BOX, steel), 0, 0.6, 1.3, 0, -0.55, 3, 0.36); part(g, BOX, lam(0x282c34), 0, -0.65, 3.2, 2.7, 0.4, 0.8);
      return (t) => dust.forEach((m, k) => { const u = (t * 1.9 + k / 16) % 1, far = (1 - u) ** 1.6, a = k * 2.4 + t * 7 * far; m.position.set(3.4 * far * Math.cos(a), -0.4 + 3 * far * (1 + 0.6 * Math.sin(a)), 3.5 + 13 * far); m.scale.setScalar(0.14 + 0.42 * far); m.rotation.set(t * 9, k, 0); });
    }, { level: true });
  },
};

// A box, the right way up and then some, with a pair of eyes in the slot at the front of it and a bit of tail out at the
// back: what there is to see of a worm that's under one.
export const carton = {
  make: (colour) => model((g) => {
    const q = joint(g), card = lam(0xc89858), dark = lam(0xa87838), tape = lam(0xe8d0a0), body = joint(q);
    part(body, BOX, card, 0, 1.15, 0, 2.3, 1.9, 3); part(body, BOX, tape, 0, 2.11, 0, 0.42, 0.04, 3.04); part(body, BOX, BLACK, 0, 1.25, 1.5, 1.5, 0.5, 0.04); for (const s of [-1, 1]) { part(body, BOX, dark, s * 1.35, 0.24, 0, 0.7, 0.06, 2.9, 0, 0, s * 0.35); for (const z of [-0.7, 0.3]) { part(body, BOX, dark, s * 1.16, 1.25, z, 0.03, 0.75, 0.14); part(body, CONE, dark, s * 1.16, 0.78, z, 0.02, 0.32, 0.26, Math.PI); } } melt(body);
    const eyes = both((s) => { const e = joint(q, s * 0.36, 1.27, 1.5); part(e, BALL, lit(0xffffff), 0, 0, 0, 0.22, 0.22, 0.1); part(e, BALL, BLACK, 0, 0, 0.08, 0.11, 0.11, 0.06); return e; }), tail = [0, 1, 2].map((k) => part(q, BALL, lam(colour), 0, 0.25, -1.65 - k * 0.32, 0.27 - k * 0.06));
    return { q, eyes, tail };
  }),
  pose(m, w, { time, facing, hop, small, flat }) {
    const { q, eyes, tail } = m.userData, up = Math.max(w.lift || 0, 0.5 * hop);
    m.position.set(w.x, up, w.z); m.rotation.y = facing + (w.stun > 0 ? time * 14 : 0); m.scale.set(small, small * (flat ? 0.3 : 1), small);
    q.rotation.set(-0.16 * hop, 0, 0.09 * hop * Math.sin(time * 23));
    // (It looks one way, and then the other. And blinks.)
    const look = 0.1 * Math.sign(Math.sin(time * 1.3)) * Math.min(1, Math.abs(Math.sin(time * 1.3)) * 4); eyes.forEach((e) => { e.children[1].position.x = look; e.scale.y = time % 2.7 < 0.12 ? 0.1 : 1; }); tail.forEach((b, k) => { b.position.x = 0.14 * (k + 1) * Math.sin(time * 8 - k); });
  },
};
