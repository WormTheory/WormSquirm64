// Things with wheels, and one without. All of them face +z and stand on the ground at the origin.
import * as THREE from '../../vendor/three.module.min.js';
import { lam, lit, model, part, melt, both, BLACK, BALL, BOX, CONE, TUBE } from './build.js';
import { canvasTex } from './scenery.js';

// Wheels, in pairs: at each z, one each side, of a given size.
const wheels = (g, x, r, zs, mat = BLACK) => { for (const z of zs) for (const s of [-1, 1]) { part(g, TUBE, mat, s * x, r, z, r, 0.3, r, 0, 0, Math.PI / 2); part(g, TUBE, lam(0x9a9ea8), s * (x + 0.1), r, z, r * 0.45, 0.2, r * 0.45, 0, 0, Math.PI / 2); } };
// A sign: a sheet with words on it, the same on the back.
export function sign(words, { back = '#f8f4e0', ink = '#c01818', w = 64, h = 32, size = 20, edge = true } = {}) {
  const sheet = new THREE.PlaneGeometry(w / 32, h / 32), paint = new THREE.MeshBasicMaterial({ map: canvasTex(w, h, (c) => {
    c.fillStyle = back; c.fillRect(0, 0, w, h);
    if (edge) { c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4); }
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    const lines = words.split('\n'); lines.forEach((l, i) => { c.font = `900 ${size}px "Arial Black", sans-serif`; c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + 1, w - 8); });
  }) }), m = new THREE.Mesh(sheet, paint), rear = new THREE.Mesh(sheet, paint);
  rear.rotation.y = Math.PI; m.add(rear);
  return m;
}
const board = (g, words, x, y, z, k, ry, o) => { const m = sign(words, o); m.position.set(x, y, z); m.scale.setScalar(k); m.rotation.y = ry; g.add(m); return m; };

// ---- the train: an engine, and four sorts of wagon behind it, 8 metres apart
const engine = () => melt(model((g) => {
  const green = lam(0x186838), dark = lam(0x20242c), brass = lam(0xe0b030), red = lam(0xc82818);
  part(g, BOX, dark, 0, 0.95, 0, 2.6, 0.5, 7.2); part(g, TUBE, green, 0, 2.3, 1, 1.15, 5, 1.15, Math.PI / 2); part(g, TUBE, dark, 0, 2.3, 3.55, 1.2, 0.3, 1.2, Math.PI / 2);
  part(g, BOX, green, 0, 2.7, -2.4, 2.7, 3, 2.2); part(g, BOX, dark, 0, 4.35, -2.4, 3.1, 0.25, 2.8); for (const s of [-1, 1]) part(g, BOX, lit(0xf8e8a0), s * 1.36, 3.2, -2.4, 0.06, 1, 1.1);
  part(g, TUBE, dark, 0, 3.9, 2.7, 0.35, 1.2, 0.35); part(g, CONE, dark, 0, 4.6, 2.7, 0.65, 0.7, 0.65, Math.PI); part(g, BALL, brass, 0, 3.55, 0.9, 0.5); part(g, TUBE, brass, 0, 2.3, 2.2, 1.2, 0.14, 1.2, Math.PI / 2); part(g, TUBE, brass, 0, 2.3, 0, 1.2, 0.14, 1.2, Math.PI / 2);
  part(g, TUBE, lit(0xffffc0), 0, 2.5, 3.75, 0.4, 0.2, 0.4, Math.PI / 2); part(g, CONE, red, 0, 0.75, 3.9, 1.5, 1.3, 1, 0.9);
  wheels(g, 1.3, 0.7, [-2.6, -0.9, 0.8, 2.5], red);
}));
const wagon = (n) => melt(model((g) => {
  const body = lam([0x8a3820, 0xc89028, 0x384a90, 0x6a2a6a][n % 4]), dark = lam(0x20242c);
  part(g, BOX, dark, 0, 0.95, 0, 2.5, 0.4, 7.4); part(g, BOX, dark, 0, 0.95, 4, 0.4, 0.3, 1.2);
  if (n % 4 === 1) { part(g, BOX, body, 0, 1.8, 0, 2.7, 1.4, 7); for (let k = 0; k < 7; k++) part(g, BALL, lam(k % 2 ? 0x2a2420 : 0x3a322c), (k % 2 - 0.5) * 0.9, 2.6, -2.8 + k * 0.93, 0.85, 0.6, 0.85); }
  else if (n % 4 === 2) { part(g, TUBE, body, 0, 2.2, 0, 1.3, 7, 1.3, Math.PI / 2); part(g, TUBE, dark, 0, 3.6, 0, 0.4, 0.5, 0.4); }
  else { part(g, BOX, body, 0, 2.5, 0, 2.7, 2.7, 7); part(g, BOX, dark, 0, 3.95, 0, 2.9, 0.2, 7.3); for (const s of [-1, 1]) part(g, BOX, lam(0xd8c8a0), s * 1.37, 2.4, 0, 0.08, 2, 1.8); }
  wheels(g, 1.25, 0.6, [-2.4, 2.4]);
}));
export const makeTrain = () => model((g) => { for (let k = 0; k < 5; k++) { const w = k ? wagon(k - 1) : engine(); w.position.z = -3.6 - k * 8; g.add(w); } });

// ---- on the road
export const makeVan = () => model((g) => {
  const grey = lam(0x48586c), dark = lam(0x20242c), doors = both((s) => { const d = new THREE.Group(); d.position.set(s * 1.3, 1.75, -2.6); part(d, BOX, grey, -s * 0.62, 0, 0, 1.24, 2.1, 0.12); g.add(d); return d; });
  part(g, BOX, grey, 0, 1.75, -0.3, 2.7, 2.2, 4.6); part(g, BOX, grey, 0, 1.3, 2.7, 2.6, 1.3, 1.6); part(g, BOX, lam(0xa8d8f0), 0, 2.2, 2.3, 2.3, 0.75, 0.7, -0.5); part(g, BOX, dark, 0, 1.7, -2.58, 2.4, 2, 0.1); part(g, BOX, lam(0xe0b030), 0, 1.1, 0, 2.74, 0.24, 4.7);
  for (const s of [-1, 1]) { board(g, '$', s * 1.38, 2.1, -0.4, 1.1, Math.PI / 2, { w: 32, h: 32, size: 28, back: '#e0b030', ink: '#203018' }); part(g, BOX, lit(0xffffc0), s * 0.9, 1.3, 3.52, 0.4, 0.3, 0.06); }
  wheels(g, 1.25, 0.6, [-1.6, 2.4]);
  return { doors };
});
export const makeBus = () => model((g) => {
  const red = lam(0xd82818), glass = lam(0x90c8e8), cream = lam(0xf4ecd0), heads = [];
  part(g, BOX, red, 0, 1.6, 0, 3, 2.2, 8.6); part(g, BOX, cream, 0, 2.85, 0, 3.02, 0.3, 8.62); part(g, BOX, red, 0, 3.9, -0.2, 3, 1.9, 8.2); part(g, BOX, cream, 0, 4.9, -0.2, 2.8, 0.2, 7.9);
  for (const y of [2.05, 4]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) part(g, BOX, glass, s * 1.51, y, -3 + k * 1.95, 0.05, 1, 1.5);
  part(g, BOX, glass, 0, 2.2, 4.31, 2.5, 1.1, 0.06); part(g, BOX, glass, 0, 4, 3.91, 2.5, 0.9, 0.06); for (const s of [-1, 1]) part(g, BOX, lit(0xffffc0), s * 1.1, 1, 4.33, 0.45, 0.35, 0.06);
  board(g, 'NOT IN SERVICE', 0, 3.2, 4.34, 1.15, 0, { w: 80, h: 16, size: 9, back: '#101010', ink: '#f8d030', edge: false });
  for (const s of [-1, 1]) board(g, 'WORMS ON BOARD', s * 1.54, 3.02, 0, 1.5, Math.PI / 2, { w: 128, h: 14, size: 11, back: '#f4ecd0', ink: '#c01818', edge: false });
  // (The back of it is what most people see of a bus.)
  part(g, BOX, glass, 0, 4, -4.31, 2.4, 0.9, 0.06); part(g, BOX, lam(0x30343c), -1.15, 1.75, -4.32, 0.6, 2, 0.06); part(g, BOX, lam(0x101010), 0, 0.75, -4.34, 3.02, 0.3, 0.1);
  for (const s of [-1, 1]) { part(g, BOX, lit(0xff3020), s * 1.25, 1.05, -4.35, 0.32, 0.3, 0.06); part(g, BOX, lit(0xffa020), s * 1.25, 3.2, -4.35, 0.26, 0.2, 0.06); }
  board(g, '64', 1.02, 3.2, -4.34, 0.8, Math.PI, { w: 26, h: 18, size: 15, back: '#101010', ink: '#f8d030', edge: false }); board(g, 'YOU ARE\nBEHIND', 0.4, 1.95, -4.35, 1.15, Math.PI, { w: 58, h: 38, size: 14, back: '#f8d830', ink: '#181818' });
  wheels(g, 1.4, 0.7, [-2.9, 2.9]);
  // Whoever's aboard looks out of the windows, both sides.
  for (let k = 0; k < 3; k++) heads.push(both((s) => { const h = new THREE.Group(), skin = lam(0xffffff); part(h, BALL, skin, 0, 0, 0, 0.42); part(h, BALL, lam(0xffffff), s * 0.32, 0.14, 0.16, 0.14); part(h, BALL, BLACK, s * 0.42, 0.14, 0.18, 0.07); h.userData.skin = skin; h.position.set(s * 1.4, 2, -1 + k * 1.95); g.add(h); return h; }));
  return { heads };
});
// A very small car, with a horn.
export const makeClownCar = () => melt(model((g) => {
  const red = lam(0xf03828), yellow = lam(0xf8d828), blue = lam(0x3070e8);
  part(g, BOX, red, 0, 0.75, 0, 1.7, 0.7, 2.6); part(g, BALL, yellow, 0, 1.1, -0.2, 0.85, 0.85, 1); part(g, BOX, lam(0xb8e8f8), 0, 1.45, 0.35, 1.2, 0.5, 0.5, -0.4);
  for (const [x, y, z] of [[-0.86, 0.8, 0.7], [0.86, 0.8, -0.6], [-0.86, 0.7, -0.7], [0.86, 0.85, 0.6]]) part(g, BALL, blue, x, y, z, 0.05, 0.24, 0.24);
  part(g, BALL, lam(0xf8f0d0), 0, 0.85, 1.35, 0.3); part(g, BALL, lit(0xf82020), 0, 0.9, 1.65, 0.2); for (const s of [-1, 1]) part(g, BALL, lit(0xffffc0), s * 0.6, 0.85, 1.35, 0.2);
  part(g, CONE, yellow, 1.05, 1.2, 0.3, 0.24, 0.6, 0.24, -Math.PI / 2); part(g, TUBE, lam(0x30343c), 0, 2, -0.6, 0.03, 0.9, 0.03); part(g, CONE, lam(0x50d050), 0.2, 2.35, -0.6, 0.2, 0.5, 0.06, 0, 0, -Math.PI / 2);
  wheels(g, 0.85, 0.42, [-0.9, 0.9]);
}));

// ---- and in the air: a saucer, with lights round the rim and a beam that comes out underneath
export const makeSaucer = () => model((g) => {
  const steel = lam(0xa8b0bc), top = new THREE.Group();
  part(top, TUBE, steel, 0, 0, 0, 3.6, 0.35, 3.6); part(top, CONE, steel, 0, 0.6, 0, 3.2, 1, 3.2); part(top, CONE, lam(0x788090), 0, -0.45, 0, 2.8, 0.7, 2.8, Math.PI);
  part(top, BALL, lam(0x90f0c0, { transparent: true, opacity: 0.6 }), 0, 0.95, 0, 1.35, 1.2, 1.35); part(top, BALL, lam(0x60c848), 0, 1.05, 0, 0.55, 0.7, 0.5); for (const s of [-1, 1]) part(top, BALL, BLACK, s * 0.24, 1.25, 0.42, 0.16, 0.22, 0.1);
  const lamps = Array.from({ length: 10 }, (_, k) => part(top, BALL, lit(0xffffff), 3.5 * Math.cos(k * 0.628), 0, 3.5 * Math.sin(k * 0.628), 0.26));
  const beam = part(g, new THREE.CylinderGeometry(1.1, 2.6, 1, 12, 1, true), lit(0xa0ffb0, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  g.add(top);
  return { top, lamps, beam };
});
