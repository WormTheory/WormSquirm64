// Random events: a giant hand comes down out of the sky and does something to one worm. (index.js says what each part
// of an entry is for. All of these are visits: the hand picks a worm that suits, keeps it still, and does its deed.)
import { locate, pointAt } from '../track.js';
import { GENE, addGene, anyGene } from '../genes/index.js';
import { makeWorm } from '../worm.js';
import { makeAi } from '../ai.js';
import { hurt, stun, cue, slipped, popped, MAX_WORMS, racing, grounded, onRoad, leader, last, fly, ride, fling, swapPlaces, cutWorm, canCut, leave, lapAt, along } from '../acts.js';

// The evil clone's tank: when it's lowered, when its fluid drains, when the clone breaks out, and when it's all over.
export const CLONE = { down: [2, 3.2], drain: [3.2, 4.5], out: 4.6, len: 5.6 };
// The shell game: seconds for the cups to come down, till the first pair change places, and for each change; how many
// changes; and how far apart along the road the three worms can be.
const SHELL = { down: 0.8, first: 1.3, move: 0.55, moves: 6, up: 0.8, apart: 48 };
const CLAW = { down: 1.5, up: 0.8, along: 2.4, speed: 12, high: 6.5, goes: 2 }; // seconds to come down, to lift, and to carry; how fast; how high; and how many goes it has
const COCOON = 3.3; // seconds in it
const BAIL = 10, SENTENCE = 5; // dollars, or seconds

export default [
  // A kitchen knife cuts the worm in two. From then on there are two smaller ones. (It'll cut a piece again, into
  // quarters and eighths, while there's room for more worms.)
  { key: 'split', name: 'SPLIT', banner: 'SPLIT!', visit: true, suits: canCut, deed(race, ev, w) { cutWorm(race, w); } },
  { key: 'check', name: 'CHECK FOR $30.00', banner: 'CHECK FOR $30.00!', visit: true, deed(race, ev, w) { w.money += 30; race.events.push({ type: 'paid', idx: w.idx }); } },
  { key: 'brand', name: 'SCARLET LETTER', banner: 'SCARLET LETTER!', visit: true, suits: (race, w) => !w.scarlet, deed(race, ev, w) { w.scarlet = true; hurt(race, w, 'branded'); } },

  // A syringe, and then a tank with a copy of the worm in it, which gets out. (A worm is cloned once, and its clone never.)
  { key: 'clone', name: 'EVIL CLONE', banner: 'EVIL CLONE!', visit: true,
    suits: (race, w) => !w.evil && race.worms.length < MAX_WORMS && !race.worms.some((o) => o.evil && o.char === w.char),
    begin(race, ev) {
      // The tank comes down on the road a little way ahead of the worm it's copying, nearer the middle.
      const tr = race.track, a = race.worms[ev.visit], l = locate(tr, a.x, a.z, a.hint), p = pointAt(tr, l.s + 3.5, l.lat > 0 ? l.lat - 2.6 : l.lat + 2.6);
      ev.clone = { x: p.x, z: p.z, made: false }; ev.len = CLONE.len;
    },
    deed(race, ev, w) { hurt(race, w, 'jab'); },
    missed(ev) { ev.clone = null; },
    step(race, ev) {
      const c = ev.clone, w = race.worms[ev.visit];
      if (!c || c.made || ev.t < CLONE.out) return;
      // The glass breaks and the evil clone is loose: the same worm, mutations and all, without the trimmings.
      c.made = true;
      if (!w || race.worms.length >= MAX_WORMS) return;
      const tr = race.track, e = makeWorm(race.worms.length, w.char, false, c.x, c.z), l = locate(tr, e.x, e.z, -1), prog = w.prog + along(tr, w.s, l.s);
      Object.assign(e, { ai: makeAi(race.rng), evil: true, pid: 'e', mut: w.mut.slice(), s: l.s, hint: l.i, prog, lap: lapAt(race, prog), look: Math.atan2(l.tx, l.tz), stun: 0.7, rank: race.worms.length });
      e.aim = e.look;
      race.worms.push(e);
      race.events.push({ type: 'newcomer', idx: e.idx });
    },
    send: (ev) => (ev.clone ? [ev.clone.x, ev.clone.z] : []), show(ev, [x, z]) { ev.clone = x === undefined ? null : { x, z }; } },

  // A syringe of something that gives the worm a mutation. (It runs on a while after the needle, for the screen to say which.)
  { key: 'gene', name: 'GENE SPLICE', banner: 'GENE SPLICE!', odds: 9.5, visit: true,
    begin(race, ev) { ev.gene = anyGene(race.rng); ev.len = 5.8; },
    deed(race, ev, w) { addGene(w.mut, ev.gene); hurt(race, w, 'jab'); race.events.push({ type: 'mutation', idx: w.idx, gene: ev.gene }); },
    missed(ev) { ev.gene = -1; },
    send: (ev) => [ev.gene], show(ev, [g]) { ev.gene = g; } },

  // Hooked, and cast a long way up the road or down it.
  { key: 'fisher', name: 'FISHERMAN', banner: 'FISHERMAN!', visit: true, deed(race, ev, w) { fling(race, w, (race.rng() < 0.5 ? -1 : 1) * race.rng.range(25, 60)); } },
  // It and some other worm are put down in each other's places.
  { key: 'swapmeet', name: 'SWAP MEET', banner: 'SWAP MEET!', visit: true, needs: 2, deed(race, ev, w) {
    const o = race.worms.filter((q) => q !== w && onRoad(q)).sort(() => race.rng() - 0.5)[0];
    if (o) swapPlaces(race, w, o);
  } },
  { key: 'makeover', name: 'MAKEOVER', banner: 'MAKEOVER!', visit: true, suits: (race, w) => !w.glam, deed(race, ev, w) { w.glam = true; race.events.push({ type: 'branded', idx: w.idx, quiet: true }); } },
  // Half of what it has, to whoever's last.
  { key: 'tax', name: 'TAX AUDIT', banner: 'TAX AUDIT!', visit: true, needs: 2, suits: (race, w) => w.money > 0, deed(race, ev, w) {
    const poor = last(racing(race).filter((o) => o !== w)) || w, take = w.money / 2;
    w.money -= take; poor.money += take;
    race.events.push({ type: 'paid', idx: poor.idx });
  } },
  { key: 'knot', name: 'KNOT', banner: 'KNOT!', visit: true, deed(race, ev, w) { w.knot = 6; hurt(race, w, 'hit'); } },
  // A baby, to trail along behind it for the rest of the race.
  { key: 'adoption', name: 'ADOPTION', banner: 'ADOPTION!', visit: true, deed(race, ev, w) { leave(race, 'baby', w.x, w.z, { owner: w.idx }); race.events.push({ type: 'pop', idx: w.idx }); } },
  // Stuck end to end with the nearest worm: one long worm with a head at each end. The other worm is in it from now
  // on, goes where it goes and finishes where it finishes; whoever was driving either drives what's left.
  { key: 'fused', name: 'FUSED', banner: 'FUSED!', visit: true, needs: 2, deed(race, ev, w) {
    const far = (q) => (q.x - w.x) ** 2 + (q.z - w.z) ** 2, o = race.worms.filter((q) => q !== w && onRoad(q) && !(q.fusedTo >= 0)).sort((a, b) => far(a) - far(b))[0];
    if (!o) return;
    o.out = true; o.fusedTo = w.idx; w.human = w.human || o.human; if (w.human) w.ai = null; o.human = false;
    addGene(w.mut, GENE.long, 3); addGene(w.mut, GENE.head);
    for (const m of o.chains) { const q = race.worms[m]; if (q) q.chains = q.chains.filter((i) => i !== o.idx); }
    o.chains = [];
    race.events.push({ type: 'fusion', idx: w.idx, other: o.idx });
  } },

  // Three cups come down over three worms, and are shuffled. Where each worm was, one of the others is now, as like as not.
  // (data: for each cup, x, z, how high it is, and who's under it.)
  { key: 'shells', name: 'SHELL GAME', banner: 'SHELL GAME!', needs: 3, picks: (race, w) => grounded(w), least: 3, slides: 'ppp.ppp.ppp.',
    begin(race, ev, { live, pick }) {
      const able = live.filter(grounded), a = able.length > 2 ? pick(able) : null;
      if (!a) return false;
      const apart = (o) => Math.abs(along(race.track, a.s, o.s)), three = [a, ...able.filter((o) => o !== a).sort((x, y) => apart(x) - apart(y)).slice(0, 2)];
      if (three.some((o) => apart(o) > SHELL.apart)) return false;
      ev.cups = { three, spots: three.map((w) => [w.x, w.z]), pair: null, done: 0 }; ev.data = three.flatMap((w) => [w.x, w.z, 30, w.idx]);
      ev.len = SHELL.first + SHELL.move * SHELL.moves + SHELL.up + 0.6;
    },
    step(race, ev, dt) {
      const c = ev.cups, k = Math.floor((ev.t - SHELL.first) / SHELL.move), u = ((ev.t - SHELL.first) / SHELL.move) % 1, over = k >= SHELL.moves, shut = ev.t >= SHELL.down;
      if (ev.t < SHELL.down) for (const w of c.three) { w.hold = 0.1; w.spasm = null; }
      if (shut && !c.shut) { c.shut = true; cue(race, 'cup'); c.spots = c.three.map((w) => [w.x, w.z]); }
      // (One pair done: they really have changed places. On to the next.)
      if (c.pair && (over || k > c.done)) {
        const [i, j] = c.pair, [a, b] = [c.three[i], c.three[j]];
        [a.x, a.z] = c.spots[i]; [b.x, b.z] = c.spots[j];
        swapPlaces(race, a, b); c.three[i] = b; c.three[j] = a; c.pair = null; c.last = [i, j]; c.done = k;
      }
      if (shut && !over && k >= 0 && !c.pair) { let i; do i = Math.floor(race.rng() * 3); while (c.last && !c.last.includes(i)); const rest = [0, 1, 2].filter((n) => n !== i && !(c.last && c.last.includes(n))); c.pair = [i, race.rng.pick(rest)]; c.done = k; cue(race, 'slide'); }
      const high = !shut ? 26 * (1 - ev.t / SHELL.down) ** 2 : over ? 26 * Math.max(0, (ev.t - SHELL.first - SHELL.move * SHELL.moves) / SHELL.up) ** 2 : 0;
      c.three.forEach((w, n) => {
        let [x, z] = shut ? c.spots[n] : [w.x, w.z];
        if (c.pair && c.pair.includes(n)) {
          // (Round one another, not through.)
          const [tx, tz] = c.spots[c.pair[c.pair[0] === n ? 1 : 0]], e = u * u * (3 - 2 * u), dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1, out = 1.9 * Math.sin(Math.PI * e);
          x += dx * e + (dz / d) * out; z += dz * e - (dx / d) * out;
        }
        if (shut && !over) { Object.assign(w, { x, z, hid: 0.1, lift: 0.01, spasm: null, queued: null }); } else if (over && w.hid) { w.hid = 0; w.lift = 0; w.stun = 0.5; }
        ev.data.splice(n * 4, 4, x, z, high, w.idx);
      });
    },
    end(race, ev) { for (const w of ev.cups.three) w.hid = 0; },
    chosen: (race, ev) => (ev.data ? [ev.data[3], ev.data[7], ev.data[11]] : []) },

  // Two worms' controls are crossed: each does what the other's told. (race.js, wired.) When they come apart it stings.
  { key: 'wires', name: 'CROSSED WIRES', banner: 'CROSSED WIRES!', needs: 2, picks: (race, w) => w.human || !race.worms.some((o) => o.human && !o.out && !o.finished),
    begin(race, ev, { live, pick }) {
      const a = pick(live.filter((w) => this.picks(race, w))), far = (o) => (o.x - a.x) ** 2 + (o.z - a.z) ** 2, b = live.filter((o) => o !== a).reduce((m, o) => (far(o) < far(m) ? o : m));
      ev.wires = ev.data = [a.idx, b.idx]; ev.len = 11;
    },
    end(race, ev) { for (const i of ev.data) { const w = race.worms[i]; w.queued = null; stun(race, w, 0.8); } cue(race, 'fizz', race.worms[ev.data[0]]); },
    chosen: (race, ev) => ev.data || [] },

  // The leader's nicked, for being in front. Bail's $10; otherwise it does its time.
  { key: 'arrest', name: 'ARREST', banner: "YOU'RE UNDER ARREST!", visit: true, needs: 2, suits: (race, w) => w === leader(racing(race)),
    deed(race, ev, w) {
      const out = w.money >= BAIL;
      if (out) w.money -= BAIL;
      w.caged = out ? 1.2 : SENTENCE; w.spasm = null; ev.len = 2.2 + w.caged;
      cue(race, out ? 'bail' : 'slam', w);
    } },

  // A claw on a cable comes down, picks somebody up and carries them on up the road; or drops them, which is how these
  // machines make their money. It has two goes. (data: x, z, how high, whether it's shut.)
  { key: 'claw', name: 'CLAW MACHINE', banner: 'CLAW MACHINE!', picks: (race, w) => grounded(w), slides: 'ppp.',
    begin(race, ev, { live, pick }) {
      const able = live.filter(grounded);
      if (!able.length) return false;
      ev.claw = { w: null, go: 0 }; ev.data = [0, 0, 40, 0]; ev.len = 60;
      this.next(race, ev, pick(able));
    },
    next(race, ev, w) { ev.claw = { w, go: ev.claw.go + 1, t: 0, had: false, slips: race.rng() < 0.5 ? race.rng.range(0.4, 1.5) : Infinity, lat: 0 }; },
    step(race, ev, dt, live) {
      const c = ev.claw, { w } = c, d = ev.data, t = (c.t += dt), tr = race.track;
      if (!c.had && !c.let) {
        // Down onto its worm, wherever that squirms to.
        const u = Math.min(1, t / CLAW.down);
        d[0] = w.x; d[1] = w.z; d[2] = 0.9 + 32 * (1 - u) ** 2; d[3] = 0;
        if (u < 1) return;
        d[3] = 1; c.t = 0;
        if (!onRoad(w) || popped(race, w) || slipped(race, w)) c.let = true; else { c.had = true; c.s = locate(tr, w.x, w.z, w.hint); cue(race, 'grab', w); }
        return;
      }
      if (c.had) {
        // Up, and along.
        const going = Math.max(0, t - CLAW.up);
        d[2] = 0.9 + CLAW.high * Math.min(1, t / CLAW.up);
        ride(race, w, c.s.s + going * CLAW.speed, c.s.lat * (1 - Math.min(1, going)), d[2] - 0.6);
        d[0] = w.x; d[1] = w.z;
        if (going < CLAW.along && going < c.slips) return;
        c.had = false; c.let = true; c.t = 0; d[3] = 0;
        cue(race, going < c.slips ? 'let' : 'slip', w);
        fly(race, w, 0.8, { secs: 0.55, from: d[2] - 0.6, lat: 1, dazed: going < c.slips ? 0 : 0.9 });
        return;
      }
      d[2] += 34 * dt * Math.min(1, t);
      if (t < 1.1) return;
      const more = live.filter((o) => onRoad(o) && o !== w);
      if (c.go < CLAW.goes && more.length) this.next(race, ev, race.rng.pick(more)); else ev.t = ev.len;
    },
    chosen: (race, ev) => (ev.claw && ev.claw.w ? [ev.claw.w.idx] : []) },

  // It spins itself into a cocoon, and comes out with wings, and uses them.
  { key: 'cocoon', name: 'METAMORPHOSIS', banner: 'METAMORPHOSIS!', picks: (race, w) => grounded(w),
    begin(race, ev, { live, pick }) {
      const able = live.filter(grounded);
      if (!able.length) return false;
      ev.data = [pick(able).idx]; ev.len = COCOON + 2.6;
    },
    step(race, ev) {
      const w = race.worms[ev.data[0]];
      if (ev.done || !w || w.out || w.finished || !grounded(w)) return;
      if (ev.t < COCOON) { w.cocoon = 0.1; w.spasm = null; return; }
      ev.done = true; w.cocoon = 0;
      addGene(w.mut, GENE.wings);
      race.events.push({ type: 'mutation', idx: w.idx, gene: GENE.wings });
      cue(race, 'hatch', w);
      fly(race, w, 26, { secs: 3, high: 5, lat: 0.4 });
    },
    chosen: (race, ev) => ev.data || [] },

  // Scrubbed: everything that's stuck to it comes off, and it's left so soapy that nothing can hold it.
  { key: 'bath', name: 'BATH TIME', banner: 'BATH TIME!', visit: true,
    suits(race, w) { const dirty = (o) => o.scarlet || o.patch > 0 || o.glam || o.heat > 0.1 || o.splat > 0 || o.slow > 0 || o.mut[GENE.sticky] > 0 || o.mut[GENE.stink] > 0; return dirty(w) || !racing(race).some(dirty); },
    deed(race, ev, w) { Object.assign(w, { scarlet: false, patch: 0, glam: false, heat: 0, splat: 0, slow: 0, suds: 8 }); for (const g of [GENE.sticky, GENE.stink]) addGene(w.mut, g, -9); cue(race, 'scrub', w); } },

  // Into the hat goes a worm...
  { key: 'rabbit', name: 'HAT TRICK', banner: 'HAT TRICK!', visit: true, deed(race, ev, w) { w.bunny = 10; w.knot = 0; cue(race, 'poof', w); } },
];
