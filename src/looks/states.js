// What shows on a worm while something's the matter with it, by the state's key (sim/states.js has what each does).
// Each entry puts its pieces on with the WormView's builder b (see trimmings.js), the first time a worm's seen in that
// state, and they're there for as long as it lasts. (What changes the shape or the colour of the whole worm, like being
// flattened, or a were-wolf-worm, is in wormview.js.) The states that come of having an item are in gear.js. Below them are
// the states that put something else in the worm's place, and the ones that get in the way of its player's view.
import * as THREE from '../../vendor/three.module.min.js';
import { HATS } from '../sim/states.js';
import { lam, lit, part, melt, mark, BALL, BOX, CONE, TUBE } from './build.js';
import { makeRabbit } from './beasts.js';
import { HAT_HIGH, makeAnyHat, showHat } from './hats.js';
import { sign } from './vehicles.js';
import gear, { carton } from './gear.js';

const SPARK = new THREE.OctahedronGeometry(1, 0), loose = (w) => !(w.fall > 0) && !(w.lift > 0);
// What the strikers' placards say.
const DEMANDS = ['MORE\nMUD', 'ON\nSTRIKE', 'NO LEGS\nNO DEAL', 'UNFAIR', 'LONGER\nWORMS', 'WE ARE\nTIRED', 'WHAT IS\nA LAP', 'BOO'];
// The digit for the hat at a place in the pile (0 at the bottom), or 0 if there isn't one there. (sim/states.js, hats.)
const hatAt = (w, k) => { const s = String(w.hats || ''); return w.hats > 0 && k < s.length ? +s[k] : 0; };
const sparks = (g, colour) => { const mat = lit(colour); return [0, 1, 2, 3].map(() => part(g, SPARK, mat)); };

export const STATE_LOOKS = {
  ...gear,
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
  // A balloon, on a string, in the opposite colour to its worm.
  balloon: (b) => b.put(0, (g) => { const h = new THREE.Group(), skin = lam(new THREE.Color(b.base).offsetHSL(0.45, 0.2, 0).getHex()); part(h, BALL, skin, 0, 8, 0, 2.5, 3, 2.5); part(h, CONE, skin, 0, 4.9, 0, 0.5, 0.6, 0.5); part(h, BALL, lit(0xffffff), -0.9, 9.4, 1.5, 0.45, 0.6, 0.3); part(h, BOX, lit(0xf0f0f0), 0, 2.8, 0, 0.1, 4.2, 0.1); g.add(h); return (t) => { h.rotation.set(0.1 * Math.sin(t * 2.1), 0, 0.12 * Math.sin(t * 2.7)); }; }, { level: true }),
  // Bees, all round it.
  bees: (b) => b.put(2, (g) => { const yellow = lit(0xffd020), black = lit(0x201808), wing = lit(0xffffff, { transparent: true, opacity: 0.65 }), list = Array.from({ length: 16 }, () => { const m = new THREE.Group(); part(m, BALL, yellow, 0, 0, 0, 0.3, 0.3, 0.42); part(m, BALL, black, 0, 0, -0.02, 0.33, 0.33, 0.13); part(m, BALL, black, 0, 0, 0.36, 0.2); part(m, BALL, wing, 0, 0.36, 0, 0.55, 0.05, 0.2); g.add(m); return m; }); return (t) => list.forEach((m, k) => { m.position.set(3.4 * Math.sin(t * (5 + (k % 5)) + k * 2.1), 1 + 1.7 * Math.sin(t * (6 + (k % 4)) + k * 1.3), 3.8 * Math.cos(t * (4.4 + (k % 3)) + k * 1.7)); m.rotation.y = t * 7 + k; }); }, { level: true, when: loose }),
  // Lather, all the way down, and a few bubbles coming off the front.
  suds: (b) => { b.every(1, (g, seg) => { for (let j = 0; j < 4; j++) { const a = seg * 1.9 + j * 1.55; part(g, BALL, lam(j % 2 ? 0xffffff : 0xe4f6ff), Math.sin(a) * 0.72, 0.62 + 0.28 * Math.cos(j * 2 + seg), Math.cos(a) * 0.55, 0.36 + 0.1 * (j % 3)); } }); b.put(0, (g) => { const list = [0, 1, 2, 3].map(() => part(g, BALL, lam(0xd0f0ff, { transparent: true, opacity: 0.5 }))); return (t) => list.forEach((m, k) => { const u = (t * 0.6 + k / 4) % 1; m.position.set(1.4 * Math.sin(t * 2 + k * 1.7), 0.6 + u * 4, 1.2 * Math.cos(t * 1.6 + k * 2.3)); m.scale.setScalar(0.2 + 0.32 * u); }); }); },
  crown: (b) => b.top(1.25, (g) => { const gold = lam(0xf8c820, { emissive: 0x402800 }); part(g, TUBE, gold, 0, 0.28, 0, 0.92, 0.6, 0.92); for (let k = 0; k < 6; k++) { const a = k * 1.047; part(g, CONE, gold, 0.8 * Math.sin(a), 0.8, 0.8 * Math.cos(a), 0.26, 0.75, 0.26); part(g, BALL, lam([0xe02040, 0x2080f0, 0x20c060][k % 3]), 0.93 * Math.sin(a), 0.28, 0.93 * Math.cos(a), 0.15); } }),
  // Bars, all round it.
  caged: (b) => b.put(3, (g) => { const iron = lam(0x3a404c), X = 2.3, Z = 6.2, H = 4.4; for (const s of [-1, 1]) { for (let k = 0; k <= 6; k++) part(g, BOX, iron, s * X, H / 2 - 1, -Z + (k * Z) / 3, 0.22, H, 0.22); for (let k = 0; k <= 2; k++) part(g, BOX, iron, -X + k * X, H / 2 - 1, s * Z, 0.22, H, 0.22); part(g, BOX, iron, s * X, H - 1, 0, 0.36, 0.36, Z * 2); part(g, BOX, iron, 0, H - 1, s * Z, X * 2, 0.36, 0.36); } for (let k = 1; k < 6; k++) part(g, BOX, iron, 0, H - 1, -Z + (k * Z) / 3, X * 2, 0.2, 0.2); part(g, BOX, lam(0xf0c020), 0, 0.8, Z + 0.15, 0.7, 0.8, 0.3); }, { level: false }),
  // Down tools: a placard, held up beside it.
  strike: (b) => b.put(1, (g) => { const h = new THREE.Group(); let words = null; part(h, BOX, lam(0xb88848), 0, 1.6, 0, 0.18, 5.4, 0.18); h.position.set(1.7, -0.6, 0); g.add(h); return (t, w) => { if (!words) { words = sign(DEMANDS[w.idx % DEMANDS.length], { w: 64, h: 48, size: 17, back: '#fcfcf4', ink: '#181818' }); words.position.set(0, 5.6, 0); words.scale.setScalar(2.1); h.add(words); } h.position.y = -0.6 + 0.5 * Math.abs(Math.sin(t * 4 + w.idx)); h.rotation.z = 0.12 * Math.sin(t * 4 + w.idx); }; }, { level: true }),
  // A custard pie, the tin still on it.
  splat: (b) => b.put(0, (g) => { const cream = lam(0xfff8e4); part(g, BALL, cream, 0, 0.25, 0.72, 1.05, 0.95, 0.5); part(g, TUBE, lam(0xc8ccd4), 0, 0.35, 1.18, 0.72, 0.1, 0.72, Math.PI / 2); for (const [x, y, r] of [[-0.75, -0.4, 0.3], [0.6, -0.55, 0.36], [0.1, -0.75, 0.24], [0.85, 0.7, 0.28], [-0.8, 0.75, 0.3]]) part(g, BALL, cream, x, y, 0.72, r, r * 1.3, r); part(g, BALL, lam(0xe02038), 0.2, 0.55, 1.3, 0.2); }),
  // Zs.
  asleep: (b) => b.put(0, (g) => { const list = [0, 1, 2].map(() => { const z = new THREE.Group(), mat = lit(0xffffff); for (const s of [-1, 1]) part(z, BOX, mat, 0, s * 0.42, 0, 0.9, 0.2, 0.12); part(z, BOX, mat, 0, 0, 0, 1.1, 0.2, 0.12, 0, 0, 0.78); g.add(z); return z; }); return (t) => list.forEach((z, k) => { const u = (t * 0.45 + k / 3) % 1; z.position.set(0.8 + u * 1.6 + 0.2 * Math.sin(t * 3 + k), 1.4 + u * 3.2, 0); z.scale.setScalar(0.45 + u * 0.75); z.rotation.y = 0.5 * Math.sin(t * 1.5 + k); }); }, { level: true }),
  // Frozen: in a row of ice cubes, one for every two balls of it, with snow on top.
  frozen: (b) => b.every(2, (g, seg) => { const ice = lam(0xb8ecff, { transparent: true, opacity: 0.42, depthWrite: false }), edge = lit(0xf0fcff), snow = lam(0xffffff), c = new THREE.Group(); c.rotation.y = 0.12 * Math.sin(seg * 2.3); part(c, BOX, ice, 0, 0.45, 0.45, 3, 3, 2.35); for (const [x, y] of [[-1.5, -1.05], [1.5, -1.05], [-1.5, 1.95], [1.5, 1.95]]) part(c, BOX, edge, x, y, 0.45, 0.1, 0.1, 2.35); for (const z of [-0.72, 1.62]) { for (const x of [-1.5, 1.5]) part(c, BOX, edge, x, 0.45, z, 0.1, 3, 0.1); part(c, BOX, edge, 0, 1.95, z, 3, 0.1, 0.1); } for (const [x, z, r] of [[-0.7, 0.1, 0.85], [0.5, 0.8, 0.95], [0.9, -0.1, 0.6]]) part(c, BALL, snow, x, 1.95, z, r, 0.24, r * 0.9); g.add(c); }, { big: true }),
  // Drained: two small holes in its neck, and somewhat less inside it.
  pale: (b) => b.put(1, (g) => { const red = lit(0xd00818); for (const s of [-1, 1]) { part(g, BALL, red, s * 0.34, 0.95, 0.05, 0.17); part(g, BALL, red, s * 0.4, 0.72, 0.62, 0.09, 0.34, 0.09, 0.5); } }),
  // Dazzled: it's all hearts.
  awed: (b) => b.put(0, (g) => { const pink = lit(0xff4890), list = [0, 1, 2, 3].map(() => { const h = new THREE.Group(); for (const s of [-1, 1]) part(h, BALL, pink, s * 0.42, 0.3, 0, 0.56, 0.52, 0.3); part(h, CONE, pink, 0, -0.42, 0, 0.92, 1.15, 0.3, Math.PI); g.add(h); return h; }); return (t) => list.forEach((h, k) => { const u = (t * 0.9 + k / 4) % 1; h.position.set(1.2 * Math.sin(k * 2.4 + t * 2), 1.2 + u * 3.2, 0.4 * Math.cos(k * 2)); h.scale.setScalar(0.62 * Math.sin(Math.PI * Math.min(1, u * 1.15))); h.rotation.y = 0.5 * Math.sin(t * 5 + k); }); }, { level: true }),
  // Its hats, in a pile, above anything else it has up there. (They stay on when it's finished.)
  hats: (b) => { for (let k = 0; k < HATS.most; k++) b.top(HAT_HIGH, (g) => { const any = makeAnyHat(); g.add(any); return (t, w) => { showHat(any, hatAt(w, k) - 1); any.rotation.z = 0.05 * k * Math.sin(t * 5 - k * 0.6); }; }, { on: (w) => hatAt(w, k) > 0, layer: 4 }); },
};

// What's there in place of the worm while it's in a state: make(colour, dark) builds it, standing at the origin and facing
// +z, and pose(m, w, { time, facing, hop, small, flat }) puts it where the worm is. (hop: 0 to 1, how far into the air this
// lunge has it; small: how big the worm is, beside an ordinary one.) null: there's nothing to see at all.
const under = () => { const m = mark(0x000000, { transparent: true, opacity: 0.3, depthWrite: false }); m.position.y = 0.04; return m; };
export const STAND_INS = {
  hid: null,
  boxed: carton,
  bunny: {
    make: (colour, dark) => { const g = new THREE.Group(), r = makeRabbit(colour, dark), s = under(); s.scale.setScalar(0.75); r.scale.setScalar(1.25); g.add(r, s); g.userData = { r, s }; return g; },
    pose(m, w, { time, facing, hop, small, flat }) {
      const { r, s } = m.userData, up = Math.max(w.lift || 0, 1.3 * hop);
      m.position.set(w.x, 0, w.z); m.scale.setScalar(small); m.rotation.y = facing + (w.stun > 0 ? time * 14 : 0); r.position.y = up; r.rotation.x = -0.5 * hop; r.scale.y = 1.25 * (flat ? 0.2 : 1);
      r.userData.ears.rotation.x = -0.25 - 0.7 * hop + 0.06 * Math.sin(time * 5); s.visible = !(w.lift > 0);
    },
  },
  // Silk, wound round and round, that shakes more and more.
  cocoon: {
    make: () => { const g = new THREE.Group(), silk = new THREE.Group(); part(silk, BALL, lam(0xf0ecd4), 0, 1.7, 0, 1.15, 1.85, 1.15); for (let k = 0; k < 8; k++) { const y = 0.35 + k * 0.38, r = 1.2 * Math.sqrt(Math.max(0.05, 1 - ((y - 1.7) / 1.85) ** 2)); part(silk, new THREE.TorusGeometry(1, 0.1, 4, 10), lam(k % 2 ? 0xd8d0b0 : 0xfcf8e8), 0, y, 0, r, r, 1.2, Math.PI / 2 + 0.2 * Math.sin(k * 2), 0, 0); } g.add(melt(silk), under()); g.children[1].scale.setScalar(1.4); g.userData = { silk }; return g; },
    pose(m, w, { time, small }) { m.position.set(w.x, w.lift || 0, w.z); m.scale.setScalar(small); m.userData.silk.rotation.set(0.05 * Math.sin(time * 31), time * 0.4, 0.09 * Math.sin(time * 23) * Math.max(0, Math.sin(time * 2.2))); },
  },
};

// What's over the picture itself, for whoever's playing (or watching) a worm that's in a state: pen draws it (events/screen.js
// says what's in that), n is the state's number, and t the time.
export const STATE_SCREENS = {
  // A pie, sliding down and thinning as it goes.
  splat({ c, X, Y, W, H }, n) {
    const m = Math.max(W, H), gone = 1 - Math.min(1, n / 4);
    c.fillStyle = `rgba(255,248,228,${(0.96 * Math.min(1, n * 0.8)).toFixed(3)})`;
    for (const [x, y, r] of [[0.5, 0.42, 0.2], [0.33, 0.3, 0.14], [0.68, 0.33, 0.15], [0.4, 0.62, 0.14], [0.64, 0.6, 0.12], [0.2, 0.5, 0.08], [0.82, 0.52, 0.09], [0.52, 0.14, 0.08], [0.12, 0.2, 0.05], [0.9, 0.18, 0.05]]) {
      const k = r * m * (1 - 0.45 * gone), low = Y + H * y + gone * H * (0.25 + r); c.beginPath(); c.ellipse(X + W * x, low, k, k * (0.8 + gone * 0.5), 0, 0, 7); c.fill();
      c.fillRect(X + W * x - k * 0.22, low, k * 0.2, k * (0.9 + 2 * gone)); c.fillRect(X + W * x + k * 0.3, low, k * 0.13, k * (0.8 + 1.4 * gone));
    }
  },
  // Its eyelids.
  asleep({ c, X, Y, W, H }, n, t) { const shut = 0.36 + 0.07 * Math.sin(t * 2.4); c.fillStyle = 'rgba(6,4,16,.88)'; c.fillRect(X, Y, W, H * shut); c.fillRect(X, Y + H * (1 - shut), W, H * shut); },
  hid({ c, X, Y, W, H }) { c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(X, Y, W, H); },
  // Out through the slot in the front of the box.
  boxed({ c, X, Y, W, H }) {
    const x = W * 0.045, top = H * 0.1, low = H * 0.07; c.fillStyle = '#a87838';
    for (const r of [[X, Y, W, top], [X, Y + H - low, W, low], [X, Y, x, H], [X + W - x, Y, x, H]]) c.fillRect(...r);
    c.fillStyle = '#7c5424'; for (const r of [[X + x, Y + top, W - 2 * x, 3], [X + x, Y + H - low - 3, W - 2 * x, 3], [X + x, Y + top, 3, H - top - low], [X + W - x - 3, Y + top, 3, H - top - low]]) c.fillRect(...r);
  },
};
