// How a worm looks: a chain of balls dragged behind the head, with a different wobble laid over it for each action.
// None of this affects where the worm goes. What's put on the body is in tables of its own: genes/ (mutations),
// states.js (what shows while something's the matter with it), trimmings.js (hats, plasters and the like).
import * as THREE from '../../vendor/three.module.min.js';
import { CHARS } from '../characters.js';
import { MUTATIONS, segsOf, girthOf, noGenes } from '../sim/genes/index.js';
import { centreNear } from '../sim/track.js';
import { FALL_TIME, DROP_PART, OUT_TIME, LIE_PART, BITE_TIME, BITE_LIE, PLASTER_PART, carried } from '../sim/acts.js';
import { SWALLOW } from '../sim/items/list.js';
import { lam, part, melt, BLACK, BALL } from './build.js';
import { marks, accessory, wolfKit } from './trimmings.js';
import GENE_LOOKS from './genes/index.js';
import { STATE_LOOKS, STAND_INS } from './states.js';
import { DANCES } from './dances.js';
import { lookOf } from './events/index.js';

const SEGS = 10, GAP = 0.5;
const ANIM = 0.65; // seconds one press's wobble lasts, however short the lunge under it
const CROWN = 0.85; // how far above the middle of the head a hat sits
const POGO = 3.4; // how far up its stick the head of a worm on one is
const CUBE = new THREE.BoxGeometry(1.7, 1.7, 1.7), DISC = new THREE.CircleGeometry(1, 8), SHADOW = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const BROWN = new THREE.Color(0x7a4a22), FUR = new THREE.Color(0x2e2420), WHITE = new THREE.Color(0xffffff);
const NO_GENES = noGenes(), NO_LOOK = {}, UP = new THREE.Vector3(), ADD = new THREE.Color();

// lat: side-to-side wave (size, speed). vert: up-and-down wave. hop: how high it leaves the ground.
// lag: how much later each ball hops than the one in front. jit: random shaking.
const STYLES = {
  SQUIRM:   { lat: 0.35, latF: 18, vert: 0,    vertF: 0,  hop: 0.25, lag: 0.02, jit: 0 },
  WIGGLE:   { lat: 0.5,  latF: 32, vert: 0,    vertF: 0,  hop: 0.08, lag: 0,    jit: 0 },
  UNDULATE: { lat: 0,    latF: 0,  vert: 0.7,  vertF: 14, hop: 0.1,  lag: 0,    jit: 0 },
  FLOP:     { lat: 0.1,  latF: 8,  vert: 0,    vertF: 0,  hop: 1.9,  lag: 0.03, jit: 0 },
  WRITHE:   { lat: 0.6,  latF: 9,  vert: 0.4,  vertF: 9,  hop: 0.2,  lag: 0.02, jit: 0 },
  THRASH:   { lat: 0.75, latF: 42, vert: 0.3,  vertF: 37, hop: 0.5,  lag: 0,    jit: 0.08 },
  LURCH:    { lat: 0.05, latF: 6,  vert: 0,    vertF: 0,  hop: 0.8,  lag: 0.07, jit: 0 },
  SPASM:    { lat: 0.2,  latF: 25, vert: 0.2,  vertF: 31, hop: 1.0,  lag: 0.01, jit: 0.25 },
};
const INSTEAD = Object.keys(STAND_INS), noise = (n) => { const k = Math.sin(n * 91.7) * 43758.5453; return k - Math.floor(k); };
// How big each cut leaves a worm.
const pieceSize = (w) => Math.max(0.2, 0.62 ** (w.cuts || 0));

export class WormView {
  constructor(char, scene) {
    this.kind = char.kind !== undefined ? char.kind : Math.max(0, CHARS.indexOf(char));
    const base = new THREE.Color(char.color);
    this.colours = [base, base.clone().multiplyScalar(0.82), base.clone().lerp(WHITE, 0.35)]; // the head's, every other ball's, and the saddle's
    this.base = this.colours.map((c) => c.clone()); this.burnt = 0;                           // (the same, with whatever a mutation's done to them)
    this.mats = this.colours.map((c) => { const m = lam(c); m.userData.live = true; return m; });
    // (body: the worm itself and all it wears. The other thing that can be in the group is whatever's standing in for it: states.js.)
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); scene.add(this.group); this.others = {};
    this.n = 0; this.balls = []; this.shades = [];              // every ball and shadow made so far
    this.px = new Float32Array(0); this.pz = new Float32Array(0); // where each ball has been dragged to
    this.sig = null; this.girth = 1; this.plasters = 0; this.wolf = false;
    this.plain();
    this.pieces = []; this.grown = []; this.worn = {};           // everything it's wearing; the mutations' share; and what's been made for each state
    this.makeHead();
    this.resize(SEGS);
    const b = this.builder(0); marks(b); wolfKit(b); accessory(this.builder(2), char);
  }

  makeHead() {
    const head = this.head = new THREE.Group();
    part(head, BALL, this.mats[0]);
    this.eyes = [-1, 1].map((s) => { const eye = part(head, BALL, new THREE.MeshLambertMaterial({ color: 0xffffff }), s * 0.38, 0.42, 0.7, 0.3); part(head, BALL, BLACK, s * 0.4, 0.46, 0.95, 0.15); return eye; });
  }

  // An ordinary body, with nothing that mutations do to one. (genes/index.js has what each of these is.)
  plain() { this.stand = 0; this.bob = 0; this.neck = 0; this.turned = false; this.boxy = false; this.clear = 1; this.squash = 1; this.glows = []; this.swells = []; this.stretches = []; }
  // How much bigger than usual one of its balls is. (A pill can be seen going down.)
  swell(i, w, time) { let k = w.pill > 0 ? 1 + 0.9 * Math.exp(-((i - (1 - w.pill / SWALLOW) * this.n) ** 2) / 1.3) : 1; for (const fn of this.swells) k *= fn(i, this.n, w, time); return k; }

  // How many balls long it is. The two small ones at the tail are always the same two: new ones go in ahead of them.
  resize(n) {
    if (n === this.n) return;
    const old = this.n, ox = this.px, oz = this.pz;
    while (this.balls.length < n) {
      const i = this.balls.length, m = i === 0 ? this.head : new THREE.Mesh(BALL, this.mats[i === 3 ? 2 : i % 2]), sh = new THREE.Mesh(DISC, SHADOW);
      sh.rotation.x = -Math.PI / 2;
      this.body.add(m, sh); this.balls.push(m); this.shades.push(sh);
    }
    this.balls.forEach((m, i) => { m.visible = i < n; this.shades[i].visible = i < n; });
    this.meshes = this.balls.slice(0, n); this.shadows = this.shades.slice(0, n);
    // Sizes: the body tapering over the first few balls and then holding, with the same two small ones last.
    this.rad = this.meshes.map((_, i) => { const b = i < n - 2 ? Math.min(i, 7) : i - (n - SEGS); return 0.46 * (b === 0 ? 1.08 : 1 - 0.03 * b) * (b >= SEGS - 2 ? 0.8 - 0.2 * (b - SEGS + 2) : 1); });
    // It keeps the shape it was lying in: a longer body carries straight on from where the old one ended.
    this.px = new Float32Array(n); this.pz = new Float32Array(n); this.n = n;
    for (let i = 0; i < n; i++) {
      if (i < old) { this.px[i] = ox[i]; this.pz[i] = oz[i]; continue; }
      let dx = i > 1 ? this.px[i - 1] - this.px[i - 2] : 0, dz = i > 1 ? this.pz[i - 1] - this.pz[i - 2] : -1;
      const l = Math.hypot(dx, dz) || 1;
      if (!dx && !dz) dz = -1;
      this.px[i] = i ? this.px[i - 1] + (dx / l) * GAP : 0; this.pz[i] = i ? this.pz[i - 1] + (dz / l) * GAP : 0;
    }
  }

  // The builder that everything it wears is put on with. (trimmings.js says what each part of it does.) layer: how far
  // up the stack on its head hats from this builder go.
  builder(layer, made = [], opts = {}) {
    const put = (seg, fill, o = {}) => {
      const obj = new THREE.Group(), move = fill(obj, seg);
      if (!move) melt(obj);
      const p = { seg, obj, move, layer, ...opts, ...o };
      this.body.add(obj); made.push(p); this.pieces.push(p); this.pieces.sort((x, y) => x.layer - y.layer);
    };
    return { base: this.base[0], dark: this.base[0].clone().multiplyScalar(0.55).getHex(), skin: this.mats, put, top: (high, fill, o) => put(0, fill, { ...o, high }), every: (step, fill, o) => { for (let seg = 1; seg < this.n; seg += step) put(seg, fill, { ...o, every: true }); } };
  }

  // Makes the model match the worm's mutations: as long and as fat as they've made it, its colours, and whatever they
  // put on the body, all of which is taken off and made again when they change.
  fit(w) {
    const mut = w.mut || NO_GENES, sig = mut.join();
    if (sig === this.sig) return;
    this.sig = sig;
    this.girth = girthOf(mut); this.resize(segsOf(mut));
    for (const p of this.grown) { this.body.remove(p.obj); p.obj.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) o.geometry.dispose(); }); }
    this.pieces = this.pieces.filter((p) => !this.grown.includes(p)); this.grown = []; this.plain();
    this.base = this.colours.map((c) => c.clone()); this.burnt = -1; // (so that it's painted again)
    const looks = MUTATIONS.map((g, i) => [GENE_LOOKS[g.key] || NO_LOOK, mut[i]]).filter(([, n]) => n > 0);
    for (const [look] of looks) if (look.paint) this.base.forEach(look.paint);
    const b = this.builder(1, this.grown);
    for (const [look, n] of looks) {
      if (look.grow) look.grow(b, n);
      if (look.glow) this.glows.push(look.glow);
      if (look.swell) this.swells.push(look.swell);
      if (look.stretch) this.stretches.push(look.stretch);
      if (look.stand) this.stand = Math.max(this.stand, look.stand * this.girth);
      if (look.bob) this.bob = look.bob;
      if (look.neck) this.neck = look.neck * n;
      if (look.clear) this.clear = Math.min(this.clear, look.clear);
      this.turned = this.turned || !!look.turned; this.boxy = this.boxy || !!look.boxy;
    }
    this.balls.forEach((m, i) => { const ball = i ? m : m.children[0]; ball.geometry = this.boxy ? CUBE : BALL; if (i) m.rotation.set(0, 0, 0); });
    for (const m of this.mats) if (m.opacity !== this.clear) { m.opacity = this.clear; m.transparent = this.clear < 1; m.depthWrite = this.clear > 0.5; m.needsUpdate = true; }
  }

  // Puts everything it's wearing where its ball of the body is this frame, turned to lie along the body (the balls
  // themselves don't turn). Things on the head turn with the head, and hats go one on top of another.
  dress(w, time) {
    for (const k in STATE_LOOKS) if (w[k] > 0 && !this.worn[k]) { this.worn[k] = true; STATE_LOOKS[k](this.builder(3, [], { on: (o) => o[k] > 0 && !o.finished })); }
    const n = this.n, head = this.meshes[0];
    let stack = CROWN;
    for (const p of this.pieces) {
      const { obj } = p, i = p.seg < 0 ? n + p.seg : p.seg;
      // (A worm too short for a piece just doesn't show it. Nothing but what's meant for them goes on the two small balls at the tail.)
      obj.visible = i >= 0 && i < n && (p.seg < 0 || p.every || i < Math.max(6, n - 2)) && (!p.on || !!p.on(w, this)) && (!p.when || !!p.when(w));
      if (!obj.visible) continue;
      const m = this.meshes[i], size = p.big ? head.scale.x : m.scale.x;
      obj.position.copy(m.position); obj.scale.set(size, size * this.squash, size); // (flattened, and so's everything it has on)
      if (i === 0 && !p.level) {
        obj.quaternion.copy(head.quaternion);
        if (p.high !== undefined) { obj.position.add(UP.set(0, stack * size * this.squash, 0).applyQuaternion(head.quaternion)); stack += p.high; }
      } else {
        const f = this.meshes[Math.max(0, i - 1)].position, r = this.meshes[Math.min(n - 1, i + 1)].position;
        obj.rotation.set(0, Math.atan2(f.x - r.x, f.z - r.z) + (p.turn || 0), 0);
      }
      if (p.move) p.move(time, w, this.race);
    }
  }

  // Takes over from another model of the same worm, lying just as it was. And takes itself away for good.
  follow(v, w) { this.reset(w); if (v.n === this.n) { this.px.set(v.px); this.pz.set(v.pz); } this.seen = v.seen; this.taps = v.taps; return this; }
  remove() { this.group.parent.remove(this.group); }

  // Lays the body out in a straight line behind the head.
  reset(w) {
    this.fit(w);
    this.at = ANIM; this.hopT = 0; this.seen = w.count; this.act = null; this.hopMul = 1; this.lastT = null;
    this.taps = w.taps; this.tw = 0; this.hurts = w.hurts || 0; this.flash = 0; this.winT = 0;
    for (let i = 0; i < this.n; i++) { this.px[i] = w.x - Math.sin(w.aim) * GAP * i; this.pz[i] = w.z - Math.cos(w.aim) * GAP * i; }
  }

  // A worm that has finished stops where it is and does its own victory dance until the race ends.
  celebrate(w, time) {
    const dt = this.lastT === null ? 0 : Math.min(0.1, Math.max(0, time - this.lastT));
    this.lastT = time; this.winT += dt; this.wolf = false; this.squash = 1; this.flash = 0; this.plasters = w.patch || 0;
    this.standIn(w, null);
    this.shine(w, time, false);
    // (tight: on the podium there's less room, and the dance is kept closer in. A piece of a worm dances the same dance at its own size.)
    const pose = DANCES[this.kind] || DANCES[0], small = pieceSize(w), tight = this.tight || 1, head = this.meshes[0];
    for (let i = 0; i < this.n; i++) {
      const [x0, y0, z0] = pose(i, this.winT, this.rad[i]), x = w.x + x0 * small * tight, y = y0 * small, z = w.z + z0 * small * tight, r = this.rad[i] * small;
      const m = this.meshes[i], fat = this.swell(i, w, time);
      m.position.set(x, y + (this.stand + (fat - 1) * this.rad[i]) * small + (i ? 0 : this.neck * r * this.girth), z); m.scale.setScalar(r * this.girth * fat);
      if (this.boxy && i) m.rotation.y = Math.atan2(this.px[i - 1] - x, this.pz[i - 1] - z);
      this.px[i] = x; this.pz[i] = z;
      this.shade(i, x, z, r * Math.max(0.35, 1 - (y - r) * 0.25), true);
    }
    // The head faces the way the body leads, or the camera's usual side when it's standing straight up.
    const hx = this.px[0] - this.px[1], hz = this.pz[0] - this.pz[1];
    head.rotation.set(0, (Math.hypot(hx, hz) > 0.05 ? Math.atan2(hx, hz) : 0) + (this.turned ? Math.PI : 0), 0);
    this.dress(w, time);
  }
  // Shows whatever stands in for the worm's own body while it's in the given state (or the body, if there's nothing or no state).
  standIn(w, as, ...how) {
    this.body.visible = !as;
    for (const k in this.others) this.others[k].visible = k === as;
    if (!as || !STAND_INS[as]) return;
    const m = this.others[as] || (this.others[as] = STAND_INS[as].make(this.base[0].getHex(), this.base[1].getHex()));
    if (!m.parent) this.group.add(m);
    STAND_INS[as].pose(m, w, ...how);
  }
  shade(i, x, z, size, on) { const sh = this.shadows[i]; sh.visible = on; sh.position.set(x, 0.04, z); sh.scale.setScalar(size); }

  // Colour. A star cycles through the rainbow, being hurt flashes red, and a baked worm stays reddened. Sun-baked worms
  // go browner the more baked they are, and browner still once it's killed them. (A wolf's coat is dark fur.)
  shine(w, time, wolf) {
    const c = this.mats[0].emissive;
    if (w.star > 0) c.setHSL((time * 2) % 1, 1, 0.45);
    else if (this.flash > 0 && Math.floor(this.flash * 20) % 2 === 0) c.setRGB(1, 0, 0);
    else if (w.shrunk > 0) c.setRGB(0.05, 0.12, 0.4); // (struck by lightning: small and a bit blue)
    else if (w.slow > 0) c.setRGB(0.25, 0.3, 0.02);    // (stuck in glue: a sickly yellow-green)
    else if (w.haunt > 0) c.setRGB(0.12, 0.16, 0.36);  // (a ghost on it: cold)
    else if (w.frozen > 0) c.setRGB(0.16, 0.34, 0.5);  // (frozen stiff)
    else if (w.pale > 0) c.setRGB(0.42, 0.42, 0.5);    // (as white as a sheet: something's been at it)
    else if (w.soaked > 0) c.setRGB(0.02, 0.16, 0.36); // (wet through)
    else if (w.blush > 0) c.setRGB(0.5, 0.04, 0.1);    // (mortified)
    else { c.setRGB(0.18 * Math.min(1, w.heat || 0), 0, 0); for (const glow of this.glows) { ADD.setRGB(0, 0, 0); glow(ADD, time, w, this.base[0]); c.add(ADD); } }
    this.mats[1].emissive.copy(c); this.mats[2].emissive.copy(c);
    const burnt = wolf ? 2 : w.fall > 0 && w.dead ? 0.75 : Math.round(0.5 * Math.min(1, w.heat || 0) * 20) / 20;
    if (burnt !== this.burnt) { this.burnt = burnt; this.mats.forEach((m, k) => m.color.copy(this.base[k]).lerp(burnt === 2 ? FUR : BROWN, burnt === 2 ? 0.82 : burnt)); }
    for (const e of this.eyes) e.material.color.setHex(wolf ? 0xff2020 : 0xffffff);
  }

  // race: the race it's in, for the track (to know where a fallen worm will be put back) and the event that's on.
  update(w, time, race) {
    this.race = race;
    // A worm the bird has taken isn't there any more. (Nor is one that's been taken to the nest and not eaten, until the
    // last moment, when it falls back out of the sky.)
    this.group.visible = !w.out && !(w.nested && w.fall > 0.7);
    if (!this.group.visible) return;
    this.fit(w);
    if (w.finished) return this.celebrate(w, time);
    const look = race ? lookOf(race) : NO_LOOK, bitten = w.fall > 0 && w.bit, px = this.px, pz = this.pz;
    // (A were-wolf-worm is bigger. While it's changing, to or from, it flickers between the two.)
    const wolf = this.wolf = w.wolf > 0 ? !(w.howl > 0) || Math.floor(time * 14) % 2 === 0 : w.howl > 0 && Math.floor(time * 14) % 2 === 0;
    const small = (w.shrunk > 0 ? 0.55 : 1) * (wolf ? 1.3 : 1) * (w.giant > 0 ? 1.9 : 1) * pieceSize(w), flat = w.flat > 0 || (w.fall > 0 && w.dead), still = w.frozen > 0;
    let gap = GAP * small * (w.knot > 0 ? 0.28 : 1); // (tied in a knot, it's all in a bunch)
    for (const fn of this.stretches) gap *= fn(w, time, this.at < ANIM ? this.at / ANIM : 1);
    this.squash = flat ? 0.3 : 1;
    this.plasters = (w.patch || 0) + (bitten && BITE_TIME - w.fall >= BITE_LIE + PLASTER_PART ? 1 : 0);
    // Each ball is dragged along behind the one in front. (In a rewind the whole worm slides back just as it lies.)
    if (look.stiff) for (let i = this.n - 1; i > 0; i--) { px[i] += w.x - px[0]; pz[i] += w.z - pz[0]; }
    px[0] = w.x; pz[0] = w.z;
    for (let i = 1; i < this.n; i++) {
      let dx = px[i] - px[i - 1], dz = pz[i] - pz[i - 1], l = Math.hypot(dx, dz);
      if (l < 1e-5) { dx = 0; dz = -1; l = 1; }
      px[i] = px[i - 1] + (dx / l) * gap; pz[i] = pz[i - 1] + (dz / l) * gap;
    }
    // The wobble runs on its own clock. A press starts it; pressing again while it's still going
    // changes its style and keeps it going (and bouncing) rather than starting it over.
    const dt = this.lastT === null ? 0 : Math.min(0.1, Math.max(0, time - this.lastT));
    this.lastT = time; this.at += dt; this.hopT += dt / ANIM;
    // Every press, counted or not, gives a small shiver that dies away in a fifth of a second.
    if (w.taps !== this.taps) { this.taps = w.taps; this.tw = 1; }
    this.tw = Math.max(0, this.tw - dt * 5);
    if ((w.hurts || 0) !== this.hurts) { this.hurts = w.hurts || 0; this.flash = 0.3; }
    this.flash = Math.max(0, this.flash - dt);
    this.shine(w, time, wolf);
    if (w.count !== this.seen) {
      this.seen = w.count; this.act = w.action;
      if (this.at < ANIM) this.at = Math.min(this.at, 0.35 * ANIM);
      else {
        this.at = 0; this.hopT = 0;
        const q = Math.sin(w.count * 12.9898 + w.idx * 78.233) * 43758.5453;
        this.hopMul = 0.6 + 0.8 * (q - Math.floor(q));
      }
    }
    const on = this.at < ANIM && this.act && !still, st = on ? STYLES[this.act] : null, u = on ? this.at / ANIM : 0, env = on ? Math.sin(Math.PI * u) : 0;
    const tw = still ? 0 : this.tw * this.tw, hop = this.hopMul * (look.hop || 1), rear = w.howl > 0;
    // (Under a cup, in a cocoon, or a rabbit: there's nothing of the worm itself to see.)
    const as = w.fall > 0 ? undefined : INSTEAD.find((k) => w[k] > 0);
    this.standIn(w, as, { time, facing: Math.atan2(px[0] - px[1], pz[0] - pz[1]), hop: on ? Math.sin(Math.PI * u) : 0, small, flat });
    if (as) return;
    // Fallen: where the hand has it. (Off an open road it drops away, then comes back down pinched in a hand, hanging by
    // its head over the middle of the road. Over a wall it lies on its back, squirming, until the hand carries it home.)
    const fell = w.fall > 0 && !w.dead && !w.bit, e = fell ? (w.pit ? FALL_TIME : OUT_TIME) - w.fall : 0, lying = bitten || (fell && !w.pit && e < LIE_PART);
    let hung = null; // [x, z, how high its head is]
    if (fell && race && !lying && !(w.pit && e < DROP_PART)) {
      const c = centreNear(race.track, w.x, w.z);
      hung = w.pit ? [c.x, c.z, 10 - 6.6 * ((e - DROP_PART) / (FALL_TIME - DROP_PART))] : carried(w, c, (e - LIE_PART) / (OUT_TIME - LIE_PART));
    }
    // (With the cartridge knocked, the balls of its body come out in the wrong order, and change their minds about it.)
    const stick = w.pogo > 0 && !flat && !fell && !bitten && !(w.stun > 0);
    const order = look.jumble ? this.meshes.map((_, i) => i).sort((a, b) => noise(a + Math.floor(time * 2.5) * 31 + w.idx) - noise(b + Math.floor(time * 2.5) * 31 + w.idx)) : null;
    for (let i = 0; i < this.n; i++) {
      const a = Math.max(i, 1), fat = this.swell(i, w, time), big = small * this.rad[i] * this.girth * fat, m = this.meshes[order ? order[i] : i];
      let dx = px[a - 1] - px[a], dz = pz[a - 1] - pz[a];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      let lat = (still ? 0 : 0.05 * Math.sin(time * 3 - i * 0.8 + w.idx)) + tw * 0.13 * Math.sin(time * 55 - i * 1.7) + (w.stun > 0 ? 0.4 * Math.sin(time * 26 - i * 1.4) : 0), y = this.rad[i] * fat + tw * 0.07 * (1 + Math.sin(time * 47 - i * 2.1));
      // (On the title screen it slithers, as a worm does: a wave running down it from head to tail.)
      if (w.demo) lat = 0.34 * Math.sin(time * 9 - i * 0.95 + w.idx) * Math.min(1, i / 2 + 0.3);
      if (st) {
        lat += env * st.lat * Math.sin(time * st.latF - i * 0.9);
        const ph = this.hopT - i * st.lag;
        if (ph > 0) y += st.hop * hop * Math.abs(Math.sin(Math.PI * ph)) * Math.min(1, env * 3);
        y += env * st.vert * (0.5 + 0.5 * Math.sin(time * st.vertF - i * 1.1));
        if (st.jit) { lat += env * st.jit * Math.sin(time * 91 + i * 7.3); y += env * st.jit * (0.5 + 0.5 * Math.sin(time * 77 + i * 5.1)); }
      }
      y = flat ? big * 0.2 : y * small;
      if (bitten) { y = big; lat = 0.04 * Math.sin(time * 30 + i); }                         // it lies there, quivering
      else if (lying) { y = big; lat = 0.3 * Math.sin(time * 16 - i * 1.1); }
      else if (wolf && !rear) y += 0.4 * Math.abs(Math.sin(time * 14 - i * 0.7));             // the wolf bounds along
      // Rearing up to change: the front of it stands straight up off the fifth ball, head thrown back, shaking.
      if (rear && i < 4) { y = big + (4 - i) * gap * 0.92; lat = 0.06 * Math.sin(time * 45 + i * 2); }
      if (w.bow > 0 && i < 6 && !flat) y = big + 0.9 * small * Math.sin((Math.PI * i) / 5.5);         // a bow: its nose on the ground and its neck in the air
      if (w.laugh > 0 && !flat) { y += 0.28 * small * Math.abs(Math.sin(time * 15 - i * 0.5)); lat = 0.22 * Math.sin(time * 31 - i); }                // helpless
      if (w.asleep > 0) { y = big * (1 + 0.12 * Math.sin(time * 2.4 - i * 0.5)); lat = 0.25 * Math.sin(i * 0.9); } // (breathing)
      if (hung) y = Math.max(big, hung[2] - i * 0.36 * small);
      else if (fell && w.pit) y -= e * e * 30;
      if (w.surf > 0) { y = w.lift + big; lat = 0.2 * Math.sin(time * 4 - i * 0.5); }          // (flat on the board)
      else if (w.lift > 0) y = Math.max(y, w.lift - i * (w.jet > 0 ? 0.14 : 0.45) * small * Math.min(1, w.lift / 3)); // dangling from whatever has it, or streaming out behind
      if (w.knot > 0) { lat += 0.4 * Math.sin(i * 2.4); y += big * 1.2 * (i % 3); }
      if (this.stand && !flat && !lying && !hung && !(w.dug > 0)) y += (this.stand + this.bob * Math.sin(time * 2.3 - i * 0.45)) * small; // on legs it stands clear of the ground (or it floats)
      if (this.neck && i === 0 && !flat && !lying && !hung && !rear && !(w.lift > 0) && !(w.dug > 0) && !(w.asleep > 0)) y += this.neck * big; // its head's up in the air
      if (w.nested && w.fall > 0) y += 60 * (w.fall / 0.7) ** 2;                              // back from the nest, down out of the sky
      if (w.dug > 0) y -= 1.1;                                                                // digging: only a ridge of it shows
      // (Wobbles are as big as the worm is: a small piece of one shakes a small way.)
      lat *= small;
      const up = rear && i < 4;
      let x = hung ? hung[0] + 0.1 * Math.sin(time * 9 + i) : up ? px[4] + lat : px[i] + dz * lat, z = hung ? hung[1] : up ? pz[4] : pz[i] - dx * lat;
      // On a pogo stick it's wound round the pole from top to bottom. (The spring gives, when it's down.)
      if (stick) { const k = 1 - i / (this.n - 1), turn = i ? i * 1.25 : 0, r = i ? 0.42 * small : 0; x = px[0] + r * Math.sin(turn); z = pz[0] + r * Math.cos(turn); y = (w.lift || 0) + small * (0.75 + (POGO - 0.75) * k) * (1 - 0.2 * Math.max(0, 1 - (w.lift || 0) / 0.6)); }
      m.position.set(x, y, z);
      m.scale.set(big * (flat ? 1.5 : 1), big * (flat ? 0.2 : 1), big * (flat ? 1.5 : 1));
      if (m === this.head) m.rotation.set(rear ? -1.1 : w.bow > 0 ? 0.7 : w.awed > 0 ? -0.55 : 0, Math.atan2(dx, dz) + (w.stun > 0 ? time * 18 : 0) + (this.turned ? Math.PI : 0), lying ? 2.5 : 0);
      else if (this.boxy) m.rotation.y = Math.atan2(dx, dz);
      this.shade(i, x, z, big * Math.max(0.4, 1 - (y - big) * 0.3), !(w.fall > 0) && !(w.lift > 0));
    }
    this.dress(w, time);
  }
}
