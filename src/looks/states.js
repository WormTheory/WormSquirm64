// What shows on a worm while something's the matter with it, by the state's key (sim/states.js has what each does).
// Each entry puts its pieces on with the WormView's builder b (see trimmings.js), the first time a worm's seen in that
// state, and they're there for as long as it lasts. (What changes the shape or the colour of the whole worm, like being
// flattened, or a were-wolf-worm, is in wormview.js.)
import * as THREE from '../../vendor/three.module.min.js';
import { lam, lit, part, BALL, BOX, CONE, TUBE } from './build.js';

const SPARK = new THREE.OctahedronGeometry(1, 0), loose = (w) => !(w.fall > 0) && !(w.lift > 0);
const sparks = (g, colour) => { const mat = lit(colour); return [0, 1, 2, 3].map(() => part(g, SPARK, mat)); };

export const STATE_LOOKS = {
  // Stars circling a stunned head.
  stun: (b) => b.put(0, (g) => { const list = sparks(g, 0xffe24a); return (t) => list.forEach((m, k) => { const a = t * 7 + (k * Math.PI) / 2; m.position.set(Math.cos(a) * 1.5, 1.5, Math.sin(a) * 1.5); m.scale.setScalar(0.32); m.rotation.set(t * 6, t * 5, 0); }); }, { level: true, when: loose }),
  // Sparkles round a starred one.
  star: (b) => b.put(4, (g) => { const list = sparks(g, 0xffffff); return (t) => list.forEach((m, k) => { const a = t * 5 + (k * Math.PI) / 2; m.position.set(Math.cos(a) * 4.2, 1.2 + 1.2 * Math.sin(t * 9 + k), Math.sin(a) * 4.2); m.scale.setScalar(0.5); m.rotation.set(t * 6, t * 5, 0); }); }, { when: loose }),
  // Flames behind a boosted one.
  boost: (b) => b.put(-1, (g) => { const list = sparks(g, 0xff7a20), { material } = list[0]; return (t) => { material.color.setHex(Math.floor(t * 20) % 2 ? 0xff7a20 : 0xffd040); list.forEach((m, k) => { m.position.set(0, 0.2 * Math.sin(t * 33 + k), -(1 + k * 0.85 + 0.24 * Math.sin(t * 40 + k * 2))); m.scale.setScalar((0.68 - k * 0.12) * (0.8 + 0.3 * Math.sin(t * 50 + k))); m.rotation.set(t * 6, t * 5, 0); }); }; }, { big: true, when: loose }),
  // A see-through ball round the front of one that's protected.
  shield: (b) => b.put(2, (g) => { const m = part(g, BALL, lam(0xa8e0ff, { transparent: true, opacity: 0.32, depthWrite: false }), 0, 0.45, 0); return (t) => m.scale.setScalar(4 * (1 + 0.04 * Math.sin(t * 6))); }, { when: (w) => !(w.fall > 0) }),
  // A leaf, held up over it by the stalk.
  brolly: (b) => b.top(0, (g) => { const leaf = lam(0x48b838, { side: THREE.DoubleSide }), top = new THREE.Group(); part(g, TUBE, lam(0x3a7a28), 0, 0.9, 0, 0.09, 1.8, 0.09); part(top, new THREE.ConeGeometry(2.5, 0.9, 7, 1, true), leaf); for (let k = 0; k < 7; k++) { const a = ((k + 0.5) / 7) * Math.PI * 2; part(top, BOX, lam(0x2f8a28), Math.sin(a) * 1.15, 0.08, Math.cos(a) * 1.15, 0.08, 0.06, 2.3, 0.38, a); } top.position.y = 1.9; g.add(top); return (t) => { top.rotation.z = 0.07 * Math.sin(t * 5); }; }),
  // A looking glass, held out beside its head.
  mirror: (b) => b.put(0, (g) => { const h = new THREE.Group(); part(h, TUBE, lam(0xd8a840), 0, -1, 0, 0.13, 1.4, 0.13); part(h, new THREE.CylinderGeometry(0.95, 0.95, 0.14, 10), lam(0xd8a840), 0, 0.5, 0, 1, 1, 1, Math.PI / 2); const glass = part(h, new THREE.CylinderGeometry(0.78, 0.78, 0.18, 10), lit(0xd8f4ff), 0, 0.5, 0, 1, 1, 1, Math.PI / 2); h.position.set(1.75, 0.9, 0.2); g.add(h); return (t) => { h.rotation.y = 0.5 * Math.sin(t * 3); glass.material.color.setHex(Math.floor(t * 6) % 5 ? 0xb8e4f8 : 0xffffff); }; }),
  // An egg, balanced on its head.
  egg: (b) => b.top(1.3, (g) => { const e = new THREE.Group(); part(e, BALL, lam(0xf8f0dc), 0, 0.62, 0, 0.55, 0.72, 0.55); for (const [x, y, z] of [[0.35, 0.8, 0.3], [-0.42, 0.5, 0.2], [0.1, 0.4, 0.5], [-0.2, 1, -0.3], [0.4, 0.5, -0.3]]) part(e, BALL, lam(0x7a9ad8), x, y, z, 0.13); g.add(e); return (t) => { e.rotation.z = 0.16 * Math.sin(t * 7); e.rotation.x = 0.1 * Math.sin(t * 11); }; }),
  // Hot sauce: flames out of its mouth, and steam out of where its ears would be.
  sauce: (b) => b.put(0, (g) => { const fire = lit(0xff6a10), steam = lit(0xf4f4f4, { transparent: true, opacity: 0.7 }), flame = [0, 1, 2].map(() => part(g, CONE, fire, 0, -0.25, 1.3, 0.3, 0.8, 0.3, Math.PI / 2)), puff = [-1, 1].map((s) => part(g, BALL, steam, s * 1.3, 0.5, 0)); return (t) => { fire.color.setHex(Math.floor(t * 24) % 2 ? 0xff5a10 : 0xffc030); flame.forEach((m, k) => { m.position.z = 1.25 + k * 0.45 + 0.1 * Math.sin(t * 40 + k); m.scale.set(0.36 - k * 0.06, 0.9 + 0.3 * Math.sin(t * 37 + k * 2), 0.36 - k * 0.06); }); puff.forEach((m, k) => { const u = (t * 2.2 + k * 0.5) % 1; m.position.set((k ? 1 : -1) * (1.1 + u * 1.3), 0.5 + u * 0.9, 0); m.scale.setScalar(0.16 + u * 0.4); }); }; }),
  // Bubbles, one after another.
  hic: (b) => b.put(0, (g) => { const list = [0, 1, 2].map(() => part(g, BALL, lam(0xd0f0ff, { transparent: true, opacity: 0.55 }))); return (t) => list.forEach((m, k) => { const u = (t * 0.8 + k / 3) % 1; m.position.set(0.35 * Math.sin(t * 4 + k * 2), 0.2 + u * 2.6, 1.1 + u * 0.4); m.scale.setScalar(0.1 + 0.22 * u); }); }),
  // Digging: a ridge of earth thrown up along the top of it. (The worm itself is drawn that far down.)
  dug: (b) => b.every(1, (g, seg) => { part(g, CONE, lam(seg % 2 ? 0x6a4424 : 0x5a381c), 0, 1.9, 0, 1.15, 0.8, 1.15, 0, seg); }),
};
