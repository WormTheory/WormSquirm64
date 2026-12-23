// Random events: animals, large and small. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE, addGene } from '../genes/index.js';
import { popped, slipped, flatten, stun, chainGang, fling, fly, drop, ride, cue, along, grounded, onRoad, near, leader, last, leave, NEST_TIME } from '../acts.js';

const BIRD = { in: 2.6, out: 3, high: 34 }; // seconds for the bird to come down, and to leave with its catch; how high it comes from
// (drop: seconds it takes to fall out of the sky at the start; flee: seconds it spends running off at the end.)
export const MONKEY = { speed: 17, reach: 1.6, cap: 24, toss: 1.4, scatter: 13, high: 8, drop: 0.9, flee: 2.2 };

export const SHARK = { speed: 8.6, bites: 3, leap: 0.9 }; // how fast it swims, how many bites it wants, and the seconds a leap takes
const DOG = { out: 25, back: 23, behind: 4 };             // how fast the dog goes each way, and how far behind the last worm it leaves its present

// The nearest of some worms to a place, and how far off it is.
const nearest = (list, x, z, within = Infinity) => {
  let best = within * within, prey = null;
  for (const w of list) { const d = (w.x - x) ** 2 + (w.z - z) ** 2; if (d < best) { best = d; prey = w; } }
  return [prey, Math.sqrt(best)];
};

export default [
  // Swoops down, takes one worm and flies off with it, to feed to its chicks. That worm is out for good.
  { key: 'bird', name: 'BIRD', banner: 'BIRD!', odds: 0.5, birdy: true, needs: 2, picks: () => true, slides: 'ppp.',
    begin(race, ev, { live, pick }) {
      const rng = race.rng;
      // (It won't touch anything with a beak: that's family.)
      const birdless = live.filter((w) => !w.mut[GENE.beak]);
      if (!birdless.length) return false;
      // (If some worm's left a decoy the bird takes that, and goes home pleased with itself.)
      const lure = race.things.find((t) => t.type === 'decoy');
      if (lure) { race.things.splice(race.things.indexOf(lure), 1); race.events.push({ type: 'pop', idx: lure.owner }); return 'later'; }
      // (It takes everyone chained to its prey too, so it leaves a chain gang alone if they're all there is.)
      const fair = birdless.filter((w) => chainGang(race, w).length < live.length), prey = pick(fair.length ? fair : birdless), a = rng.range(0, Math.PI * 2);
      ev.bird = { target: prey.idx, x: prey.x + Math.cos(a) * 40, z: prey.z + Math.sin(a) * 40, h: BIRD.high, got: false, ax: Math.cos(a), az: Math.sin(a) };
      ev.len = BIRD.in + BIRD.out;
    },
    step(race, ev, dt) {
      const b = ev.bird, prey = race.worms[b.target];
      if (!b.got) {
        // Down towards its prey, wherever the prey squirms to.
        const k = Math.min(1, ev.t / BIRD.in), left = Math.max(0.05, BIRD.in - ev.t);
        b.x += ((prey.x - b.x) / left) * dt; b.z += ((prey.z - b.z) / left) * dt;
        b.h = BIRD.high * (1 - k) ** 2 + 1.2;
        if (k < 1) return;
        b.got = true;
        // (Its prey has crossed the line, or gone some other way: it leaves with nothing.)
        if (prey.finished || prey.out || slipped(race, prey)) b.target = -1;
        else { prey.spasm = null; prey.queued = null; race.events.push({ type: 'grab', idx: prey.idx }); }
        return;
      }
      const u = (ev.t - BIRD.in) / BIRD.out;
      b.x += b.ax * 16 * dt * (0.3 + u); b.z += b.az * 16 * dt * (0.3 + u);
      b.h = 1.2 + BIRD.high * u * u;
      // Every worm chained to its prey goes too, the whole gang dangling one under another, and they're all fed to
      // the chicks together.
      const gang = prey ? chainGang(race, prey) : [];
      gang.forEach((m, k) => { m.x = b.x; m.z = b.z; m.lift = Math.max(0.01, b.h - 1 - 2.4 * k); m.spasm = null; m.queued = null; m.fall = 0; });
      if (u >= 1) for (const m of gang) feed(race, m);
    },
    chosen: (race, ev) => (ev.bird && ev.bird.target >= 0 ? [ev.bird.target] : []),
    send: (ev) => [ev.bird.x, ev.bird.z, ev.bird.h, ev.bird.target], show(ev, [x, z, h, target]) { ev.bird = { x, z, h, target }; } },
  // The early bird: one bird, and then, when it's gone, another.
  { key: 'birds2', name: 'TWO BIRDS', banner: 'EARLY BIRD SPECIAL!', odds: 0.25, birdy: true, needs: 2, picks: () => true, parts: ['bird', 'bird'] },

  // Grabs the leader, then every other worm one at a time, and once it has them all throws them in the air. They come
  // down scattered round it, some of them off the road.
  { key: 'monkey', name: 'MONKEY MADNESS', banner: 'MONKEY M-M-M-MADNESS!', needs: 2, slides: 'pp',
    begin(race, ev, { live }) {
      const p = pointAt(race.track, leader(live).s + 14, 0);
      ev.monkey = { x: p.x, z: p.z, held: [], thrown: -1 }; ev.len = MONKEY.drop + MONKEY.cap + MONKEY.toss + MONKEY.flee;
    },
    step(race, ev, dt, live) {
      const mk = ev.monkey, tr = race.track, rng = race.rng;
      if (ev.t < MONKEY.drop) return; // (still falling out of the sky)
      if (mk.thrown < 0) {
        if (!mk.landed) { mk.landed = true; race.events.push({ type: 'stomp', x: mk.x, z: mk.z }); }
        // Gathering. The leader first, then whoever's nearest, until there's nobody left on the road to take.
        const free = live.filter((w) => !w.finished && !mk.held.includes(w.idx)), prey = mk.held.length ? nearest(free, mk.x, mk.z)[0] : leader(free);
        const waiting = race.worms.some((w) => !w.out && !w.finished && w.fall > 0 && !mk.held.includes(w.idx));
        if (prey) {
          const d = Math.hypot(prey.x - mk.x, prey.z - mk.z) || 1, go = Math.min(d, MONKEY.speed * dt);
          mk.x += ((prey.x - mk.x) / d) * go; mk.z += ((prey.z - mk.z) / d) * go;
          if (d < MONKEY.reach) { mk.held.push(prey.idx); prey.spasm = null; prey.queued = null; prey.star = 0; race.events.push({ type: 'monkeygrab', idx: prey.idx }); }
        }
        if ((!prey && !waiting && mk.held.length) || ev.t > MONKEY.drop + MONKEY.cap) {
          // It has them all: up they go, each to come down somewhere round about.
          mk.thrown = ev.t; ev.len = ev.t + MONKEY.toss + MONKEY.flee;
          // (And which way it will run off afterwards: straight across the road and away over the fields.)
          const l = locate(tr, mk.x, mk.z, -1), side = l.lat < 0 ? -1 : 1;
          mk.fx = l.tz * side; mk.fz = -l.tx * side;
          for (const i of mk.held) { const a = rng.range(0, Math.PI * 2), r = MONKEY.scatter * Math.sqrt(rng()); race.worms[i].toss = { x0: mk.x, z0: mk.z, x1: mk.x + Math.cos(a) * r, z1: mk.z + Math.sin(a) * r }; }
          race.events.push({ type: 'monkeythrow' });
        }
        // Those it holds ride along in a heap over its head.
        mk.held.forEach((i, k) => { const w = race.worms[i]; w.x = mk.x; w.z = mk.z; w.lift = 2.6 + k * 0.5; });
        return;
      }
      const u = Math.min(1, (ev.t - mk.thrown) / MONKEY.toss);
      if (u >= 1) { mk.x += mk.fx * 30 * dt; mk.z += mk.fz * 30 * dt; } // its work done, it runs for it
      for (const i of mk.held) {
        const w = race.worms[i], ts = w.toss;
        if (!ts) continue;
        w.x = ts.x0 + (ts.x1 - ts.x0) * u; w.z = ts.z0 + (ts.z1 - ts.z0) * u; w.lift = u < 1 ? 0.01 + 2.6 * (1 - u) + MONKEY.high * Math.sin(Math.PI * u) : 0;
        if (u < 1) continue;
        // Down. On the road it's only dazed; off it, it has to be fetched back (or, with no walls, it's gone over the edge).
        w.toss = null;
        const l = locate(tr, w.x, w.z, -1);
        w.hint = l.i;
        if (Math.abs(l.lat) > tr.hw + 0.4) { w.s = l.s; drop(race, w, 'fall'); } else w.stun = 0.7;
      }
    },
    end(race, ev) { for (const i of ev.monkey.held) { const w = race.worms[i]; w.toss = null; if (!w.flight) w.lift = 0; } },
    send: (ev) => [ev.monkey.x, ev.monkey.z], show(ev, [x, z]) { ev.monkey = { x, z }; } },

  // Molehills come up under the road, each with a moment's warning; whoever's on one when the mole arrives is thrown.
  // (data: x, z and seconds to go, for each.)
  { key: 'moles', name: 'MOLE UPRISING', banner: 'MOLE UPRISING!',
    begin(race, ev) { ev.hills = []; ev.nextHill = 0.3; ev.data = []; ev.len = 9; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      ev.nextHill -= dt;
      if (ev.nextHill <= 0 && live.length && ev.t < ev.len - 1.2) { ev.nextHill = 0.3; const w = rng.pick(live), a = rng.range(0, Math.PI * 2), r = rng.range(0, 4); ev.hills.push({ x: w.x + Math.cos(a) * r, z: w.z + Math.sin(a) * r, t: ev.t + 1 }); }
      for (const h of ev.hills) {
        if (h.done || ev.t < h.t) continue;
        h.done = true;
        for (const w of live) if (onRoad(w) && !(w.star > 0) && near(w, h.x, h.z, 1.5) && !popped(race, w)) fling(race, w, rng.range(-5, 7));
      }
      ev.hills = ev.hills.filter((h) => ev.t < h.t + 0.6);
      ev.data = ev.hills.flatMap((h) => [h.x, h.z, h.t - ev.t]);
    } },

  // A hen: it goes for the nearest worm it hasn't just pecked, and pecks it flat. (data: x, z, which way it faces.)
  { key: 'chicken', name: 'CHICKEN', banner: 'CHICKEN!', slides: 'ppa',
    begin(race, ev, { live }) { const p = pointAt(race.track, leader(live).s + 10, 0); ev.data = [p.x, p.z, 0]; ev.len = 15; },
    step(race, ev, dt, live) {
      const d = ev.data, [prey, far] = nearest(live.filter((w) => onRoad(w) && !(w.safe > 0)), d[0], d[1]);
      if (!prey) return;
      const r = far || 1, go = Math.min(r, 7.5 * dt);
      d[2] = Math.atan2(prey.x - d[0], prey.z - d[1]);
      d[0] += ((prey.x - d[0]) / r) * go; d[1] += ((prey.z - d[1]) / r) * go;
      if (r >= 1.4) return;
      prey.safe = 4;
      flatten(race, prey, 4);
    } },

  // Ants carry the worm at the back up the road until it's with the leader (or they've had enough). (data: which worm.)
  { key: 'ants', name: 'ANT PARADE', banner: 'ANT PARADE!', needs: 2,
    begin(race, ev, { live }) {
      const b = last(live.filter(onRoad));
      if (!b || b === leader(live)) return false; // (there must be someone ahead of it to be carried up to)
      ev.data = [b.idx]; ev.len = 9;
    },
    step(race, ev, dt, live) {
      const tr = race.track, w = race.worms[ev.data[0]], L = leader(live);
      if (!w || w.out || w.finished || !L || w.prog >= L.prog - 1.5 || ev.t > ev.len - 0.4) { if (w) w.lift = 0; ev.t = Math.max(ev.t, ev.len); return; }
      const l = locate(tr, w.x, w.z, w.hint);
      ride(race, w, l.s + 15 * dt, l.lat * (1 - dt), 0); w.lift = 0; // (it's on the ground the whole way: only just)
    },
    chosen: (race, ev) => (ev.data && ev.data.length ? [ev.data[0]] : []) },

  // A snail crosses the road from one side to the other, and what it leaves behind it is glue. (data: x, z.)
  { key: 'snail', name: 'SNAIL', banner: 'SNAIL!', slides: 'pp',
    begin(race, ev, { live }) { const s = leader(live).s + 9, lat = -race.track.hw - 1, p = pointAt(race.track, s, lat); ev.snail = { s, lat, glue: 0 }; ev.data = [p.x, p.z]; ev.len = 9; },
    step(race, ev, dt) {
      const sn = ev.snail, tr = race.track;
      sn.lat += ((tr.hw * 2 + 2) / 8) * dt;
      const p = pointAt(tr, sn.s, sn.lat);
      ev.data = [p.x, p.z];
      if ((sn.glue -= dt) <= 0 && Math.abs(sn.lat) < tr.hw) { sn.glue = 0.45; leave(race, 'glue', p.x, p.z, { life: 14 }); }
    } },

  // A frog by the road: every so often its tongue has the nearest worm, holds it a moment, and lets it go.
  // (data: x, z, which worm it has if any, and for how long it's had it.)
  { key: 'frog', name: 'FROG', banner: 'FROG!',
    begin(race, ev, { live }) { const side = race.rng() < 0.5 ? -1 : 1, s = leader(live).s + 8, p = pointAt(race.track, s, side * (race.track.hw + 1.6)); ev.data = [p.x, p.z, -1, 0]; ev.frog = { wait: 1, s }; ev.len = 12; },
    step(race, ev, dt, live) {
      const d = ev.data, fr = ev.frog, tr = race.track, held = race.worms[d[2]];
      if (held && !held.out) {
        d[3] += dt;
        const u = Math.min(1, d[3] / 0.25);
        held.x += (d[0] - held.x) * u * 0.5; held.z += (d[1] - held.z) * u * 0.5; held.hold = 0.2; held.spasm = null;
        // (It's pulled to the edge of the road, not off it.)
        const l = locate(tr, held.x, held.z, held.hint), over = Math.abs(l.lat) - (tr.hw - 0.3);
        if (over > 0) { held.x -= l.tz * over * Math.sign(l.lat); held.z += l.tx * over * Math.sign(l.lat); }
        if (d[3] > 1) { const p = pointAt(tr, fr.s - 3, 0); Object.assign(held, { x: p.x, z: p.z, stun: 0.6, hint: -1 }); d[2] = -1; fr.wait = 1.6; }
      } else if ((fr.wait -= dt) <= 0) {
        const [prey] = nearest(live.filter((w) => onRoad(w) && !(w.star > 0) && !(w.giant > 0)), d[0], d[1], 8);
        if (prey && !popped(race, prey) && !slipped(race, prey)) { d[2] = prey.idx; d[3] = 0; race.events.push({ type: 'tongue', idx: prey.idx }); } else fr.wait = 0.4;
      }
    } },

  // A cat's found something to play with. It bats the same worm about, up the road and down it, till it loses interest,
  // with one last big one. (data: x, z, which side of the worm the paw's on, seconds since it last swung, the worm.)
  { key: 'cat', name: "CAT'S PAW", banner: "CAT'S PAW!", picks: (race, w) => grounded(w), slides: 'pp...',
    begin(race, ev, { live, pick }) {
      const able = live.filter(grounded);
      if (!able.length) return false;
      const w = pick(able);
      ev.cat = { wait: 1.7, left: 5 }; ev.data = [w.x, w.z, 1, 9, w.idx]; ev.len = 16;
    },
    step(race, ev, dt) {
      const c = ev.cat, d = ev.data, w = race.worms[d[4]], rng = race.rng;
      d[3] += dt;
      if (!w || w.out || w.finished) { ev.len = Math.min(ev.len, ev.t + 0.8); return; }
      const k = 1 - Math.exp(-9 * dt);
      d[0] += (w.x - d[0]) * k; d[1] += (w.z - d[1]) * k;
      if (!c.left || !grounded(w)) return;
      if ((c.wait -= dt) > 0) return;
      c.left--; c.wait = rng.range(1.2, 1.9); d[2] = -d[2]; d[3] = 0;
      if (!c.left) ev.len = ev.t + 1.9;
      if (popped(race, w)) return;
      const way = rng() < 0.55 ? 1 : -1;
      w.hurts++;
      fly(race, w, way * (c.left ? rng.range(2, 6) : 17), { secs: c.left ? 0.6 : 1.3, high: c.left ? 1.6 : 5, side: -d[2] * rng.range(1, race.track.hw - 1), dazed: 0.25 });
      cue(race, c.left ? 'bat' : 'wallop', w);
    },
    chosen: (race, ev) => (ev.data ? [ev.data[4]] : []) },

  // A fin in the road. It goes after whoever's nearest and takes a piece out of them, which makes them that bit shorter.
  // Three bites and it's had enough. (One bite of a poisonous worm and it's had too much.) (data: x, z, which way it's
  // going, seconds since it last leapt, how far under it is.)
  { key: 'shark', name: 'SHARK', banner: 'SHARK!', slides: 'ppa.p',
    begin(race, ev, { live }) { const p = pointAt(race.track, leader(live).s + 20, 0); ev.data = [p.x, p.z, Math.atan2(-p.tx, -p.tz), 9, 2]; ev.shark = { bites: 0, wait: 1.2 }; ev.len = 16; },
    step(race, ev, dt, live) {
      const d = ev.data, sh = ev.shark, gone = sh.bites >= SHARK.bites || ev.t > ev.len - 1.6;
      d[3] += dt; sh.wait -= dt;
      d[4] = Math.max(0, Math.min(2, d[4] + (gone && d[3] > SHARK.leap ? 1.4 : -1.4) * dt));
      if (gone) { if (d[4] >= 2) ev.t = ev.len; else ev.len = Math.max(ev.len, ev.t + 0.2); return; } // (it's over once it's right under)
      const [prey, far] = nearest(live.filter((w) => onRoad(w) && !(w.safe > 0)), d[0], d[1]);
      if (!prey || d[3] < SHARK.leap) return;
      // (It has to swim round to face things: it can't turn on the spot.)
      const want = Math.atan2(prey.x - d[0], prey.z - d[1]), off = Math.atan2(Math.sin(want - d[2]), Math.cos(want - d[2]));
      d[2] += Math.max(-4.5 * dt, Math.min(4.5 * dt, off));
      const go = Math.min(SHARK.speed * dt * (Math.abs(off) > 1.2 ? 0.5 : 1), far);
      d[0] += Math.sin(d[2]) * go; d[1] += Math.cos(d[2]) * go;
      if (far > 1.6 || sh.wait > 0) return;
      d[3] = 0; sh.wait = 1.5; prey.safe = 6;
      cue(race, 'snap', prey);
      if (prey.star > 0 || prey.giant > 0 || prey.mut[GENE.shell] || prey.mut[GENE.thick]) { cue(race, 'clang', prey); sh.wait = 3; return; } // (its poor teeth)
      if (popped(race, prey)) return;
      addGene(prey.mut, GENE.short); prey.hurts++;
      race.events.push({ type: 'mutation', idx: prey.idx, gene: GENE.short });
      stun(race, prey, 1);
      sh.bites++;
      if (prey.mut[GENE.poison]) { sh.bites = SHARK.bites; cue(race, 'urgh', prey); }
    } },

  // A stick's thrown, a long way up the road. The dog goes after it, and brings back the wrong thing: whoever's in front,
  // to be put down behind whoever's last. (data: x, z, which way it's facing, who it has, x and z of the stick.)
  { key: 'fetch', name: 'FETCH', banner: 'FETCH!', needs: 3, slides: 'ppa...',
    begin(race, ev, { live }) {
      const b = last(live), L = leader(live), q = pointAt(race.track, L.s + 13, 0);
      ev.dog = { s: b.s - 20, lat: 0, how: 'out' }; ev.data = [0, 0, 0, -1, q.x, q.z]; ev.len = 30;
      this.place(race, ev, 1);
    },
    place(race, ev, way) { const g = ev.dog, p = pointAt(race.track, g.s, g.lat); ev.data.splice(0, 3, p.x, p.z, Math.atan2(p.tx * way, p.tz * way)); },
    step(race, ev, dt, live) {
      const g = ev.dog, tr = race.track, d = ev.data, up = live.filter((w) => !w.finished), w = race.worms[d[3]];
      if (g.how === 'out') {
        const L = leader(up.filter(onRoad));
        g.s += DOG.out * dt;
        if (L) {
          const l = locate(tr, L.x, L.z, L.hint);
          g.lat += Math.max(-9 * dt, Math.min(9 * dt, l.lat - g.lat));
          if (Math.abs(along(tr, g.s + 2.6, l.s)) < 1.3 && !(L.star > 0) && !(L.giant > 0) && !popped(race, L) && !slipped(race, L)) { g.how = 'back'; d[3] = L.idx; cue(race, 'woof', L); }
        }
        if (g.how === 'out' && ev.t > 9) { g.how = 'off'; ev.len = ev.t + 1.5; }
        this.place(race, ev, 1);
        return;
      }
      if (g.how === 'back') {
        g.s -= DOG.back * dt; g.lat *= Math.exp(-dt);
        ride(race, w, g.s - 2.9, g.lat, 1.9);
        this.place(race, ev, -1);
        const b = last(up.filter((o) => o !== w));
        if (b && w.prog > b.prog - DOG.behind) return;
        w.lift = 0; w.stun = 0.8; d[3] = -1; g.how = 'off'; ev.len = ev.t + 2;
        cue(race, 'drop', w);
        return;
      }
      // (Off for another go, if there's anyone to throw it.)
      if (ev.len - ev.t < 1.2) { g.s -= 20 * dt; this.place(race, ev, -1); }
    },
    chosen: (race, ev) => (ev.data && ev.data[3] >= 0 ? [ev.data[3]] : []) },

  // A swarm that's taken against one worm: with it, a worm goes very fast in no particular direction. It's passed on by
  // touch, and whoever has it at the end is stung. (data: whose it is.)
  { key: 'bees', name: 'BEES', banner: 'BEES!', needs: 2, picks: (race, w) => grounded(w),
    begin(race, ev, { live, pick, want }) {
      const able = live.filter(grounded).sort((a, b) => a.prog - b.prog);
      if (!able.length) return false;
      // (One from the back half: it has others in front of it to run into.)
      ev.data = [pick(want >= 0 ? able : able.slice(0, Math.ceil(able.length / 2))).idx]; ev.since = 0; ev.len = 14;
    },
    step(race, ev, dt, live) {
      const w = race.worms[ev.data[0]];
      ev.since += dt;
      if (!w || w.out || w.finished) { const [o] = nearest(live.filter(onRoad), w ? w.x : 0, w ? w.z : 0); if (o) ev.data = [o.idx]; else ev.t = ev.len; return; }
      w.bees = 0.3;
      if (ev.since < 1 || !onRoad(w)) return;
      const [o, far] = nearest(live.filter((q) => q !== w && onRoad(q)), w.x, w.z);
      if (o && far < 2.4) { w.bees = 0; ev.data = [o.idx]; ev.since = 0; cue(race, 'pass', o); }
    },
    end(race, ev) { const w = race.worms[ev.data[0]]; if (w && !w.out && !w.finished) { w.bees = 0; w.hurts++; cue(race, 'sting', w); stun(race, w, 2); } },
    chosen: (race, ev) => ev.data || [] },
];

// At the nest. A chick eats it, unless it's covered in spikes (it comes straight back up, unharmed) or there are no
// chicks left (it's dropped in the nest and jumps out again). A poisonous worm does for the chick that ate it, spikes or no.
function feed(race, m) {
  const how = race.chicks <= 0 ? 'visit' : m.mut[GENE.spikes] > 0 ? 'spat' : 'eaten', poison = race.chicks > 0 && m.mut[GENE.poison] > 0;
  if (poison) race.chicks--;
  m.lift = 0;
  if (how === 'eaten') { m.out = true; race.events.push({ type: 'eaten', idx: m.idx, poison }); return; }
  // (It's away for as long as the nest takes, then it lands back on the road where the bird found it.)
  const p = pointAt(race.track, m.s, 0);
  Object.assign(m, { nested: how === 'spat' ? 1 : 2, fall: NEST_TIME, dead: false, bit: false, pit: false, spasm: null, queued: null, stun: 0, x: p.x, z: p.z });
  race.events.push({ type: 'nested', idx: m.idx, how, poison });
}
