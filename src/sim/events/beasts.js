// Random events: animals, large and small. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { popped, chainGang, fling, drop, onRoad, near, leader, last, leave, lapAt, NEST_TIME } from '../acts.js';

const BIRD = { in: 2.6, out: 3, high: 34 }; // seconds for the bird to come down, and to leave with its catch; how high it comes from
// (drop: seconds it takes to fall out of the sky at the start; flee: seconds it spends running off at the end.)
export const MONKEY = { speed: 17, reach: 1.6, cap: 24, toss: 1.4, scatter: 13, high: 8, drop: 0.9, flee: 2.2 };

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
        if (prey.finished || prey.out) b.target = -1;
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
      if (!prey.mut[GENE.shell] && !(prey.star > 0) && !popped(race, prey)) { prey.flat = 4; prey.spasm = null; race.events.push({ type: 'squash', idx: prey.idx }); }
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
      const l = locate(tr, w.x, w.z, w.hint), p = pointAt(tr, l.s + 15 * dt, l.lat * (1 - dt));
      w.x = p.x; w.z = p.z; w.hold = 0.2; w.spasm = null; w.prog += 15 * dt; w.s = locate(tr, p.x, p.z, l.i).s; w.hint = l.i;
      w.lap = lapAt(race, w.prog);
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
        if (prey && !popped(race, prey)) { d[2] = prey.idx; d[3] = 0; race.events.push({ type: 'tongue', idx: prey.idx }); } else fr.wait = 0.4;
      }
    } },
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
