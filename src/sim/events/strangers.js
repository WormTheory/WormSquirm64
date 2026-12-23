// Random events: somebody turns up. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE, GENES, addGene } from '../genes/index.js';
import { makeWorm } from '../worm.js';
import { makeAi } from '../ai.js';
import { MAX_WORMS, stun, popped, slipped, flatten, drop, fly, ride, blast, leave, cue, racing, grounded, onRoad, near, leader, last, lapAt } from '../acts.js';

const FEET = { every: 0.75, reach: 5 }; // seconds between footfalls, and how near one must come down to flatten a worm
const MOON = { len: 17, pick: 2.6, rear: 1.7, back: 1.3, speed: 10.5 }; // seconds: the whole event, before a worm is chosen, rearing up, turning back; and how fast the wolf runs
// Worm X: the number its kind of worm has, and its entrance: run seconds to come from back behind the leader to ahead in front.
export const X_CHAR = 8, XIN = { run: 2.6, back: 24, ahead: 5, len: 3.4 };
// The saucer: how high it hovers, and when it's over its first worm, has it, is over the second, has that, has finished whatever it does to them, and has gone.
const UFO = { high: 9, over: 1.2, first: 2.2, across: 3.3, second: 4.3, done: 6, gone: 7.6 };
const GHOSTS = { most: 5, speed: 10, ride: 2.6 }; // how many come back, how fast they drift, and how long one sits on a worm
const CLOWNS = 11;
const BUS = { speed: 15, fare: 3 };               // (fare: how many it picks up)

export default [
  // A pair of giant legs crosses the road just ahead of one of the worms, one footfall after another from one side to
  // the other; a worm under a foot is flattened for five to ten seconds.
  { key: 'stomp', name: 'FEET', banner: 'LOOK OUT!',
    begin(race, ev, { live }) {
      const rng = race.rng, tr = race.track, by = live.length ? rng.pick(live) : race.worms[0], s0 = by.s + rng.range(0, 5), side = rng() < 0.5 ? -1 : 1, steps = [], reach = tr.hw + 7;
      for (let lat = -reach, i = 0; lat <= reach; lat += 3.6, i++) {
        const p = pointAt(tr, s0 + rng.range(-2.5, 2.5) + (i % 2 ? 1.2 : -1.2), lat * side);
        steps.push({ x: p.x, z: p.z, t: 0.8 + i * FEET.every });
      }
      ev.stomp = { steps, done: 0 };
      ev.len = steps[steps.length - 1].t + 1.5;
    },
    step(race, ev, dt, live) {
      const st = ev.stomp;
      while (st.done < st.steps.length && ev.t >= st.steps[st.done].t) {
        const f = st.steps[st.done++];
        race.events.push({ type: 'stomp', x: f.x, z: f.z });
        for (const w of live) {
          if (near(w, f.x, f.z, FEET.reach)) flatten(race, w, race.rng.range(5, 10), true);
        }
      }
    },
    send: (ev) => ev.stomp.steps.flatMap((f) => [f.x, f.z, f.t]), show(ev, n) { ev.stomp = { steps: [] }; for (let i = 0; i + 2 < n.length; i += 3) ev.stomp.steps.push({ x: n[i], z: n[i + 1], t: n[i + 2] }); } },

  // A blood moon rises. One worm rears up, turns into a were-wolf-worm and hunts the others, biting them, until the
  // curse lifts and it goes back to racing. The hand patches up its victims.
  { key: 'moon', name: 'BLOOD MOON', banner: 'BLOOD MOON!', needs: 2, picks: () => true,
    begin(race, ev, { want }) { ev.len = MOON.len; ev.wolf = -1; ev.want = want; },
    step(race, ev, dt, live) {
      const wolf = race.worms[ev.wolf], tr = race.track;
      if (!wolf) {
        // A moment for the moon to rise, and then it picks its worm.
        const able = live.filter((w) => !w.finished && !(w.flat > 0));
        if (ev.t >= MOON.pick && able.length) { const w = able.find((o) => o.idx === ev.want) || race.rng.pick(able); ev.wolf = w.idx; w.howl = MOON.rear; w.spasm = null; w.queued = null; race.events.push({ type: 'howl', idx: w.idx }); }
        return;
      }
      if (ev.t >= ev.len - MOON.back) {
        // The curse lifts: it rears up once more and is itself again.
        if (wolf.wolf) { wolf.wolf = 0; wolf.howl = MOON.back; race.events.push({ type: 'unwolf', idx: wolf.idx }); }
        return;
      }
      if (wolf.howl > 0 || wolf.out || wolf.finished) return;
      wolf.wolf = 1;
      // It runs down the nearest worm it hasn't just bitten.
      let prey = null, best = Infinity;
      for (const o of live) {
        if (o === wolf || o.finished || o.safe > 0) continue;
        const d = (o.x - wolf.x) ** 2 + (o.z - wolf.z) ** 2;
        if (d < best) { best = d; prey = o; }
      }
      if (!prey || wolf.stun > 0 || wolf.fall > 0) return;
      const d = Math.sqrt(best) || 1, go = Math.min(d, MOON.speed * dt);
      wolf.x += ((prey.x - wolf.x) / d) * go; wolf.z += ((prey.z - wolf.z) / d) * go;
      if (tr.def.open) {
        // (On a road with no walls it keeps itself on the road.)
        const l = locate(tr, wolf.x, wolf.z, wolf.hint), over = Math.abs(l.lat) - (tr.hw - 0.6);
        if (over > 0) { wolf.x -= l.tz * over * Math.sign(l.lat); wolf.z += l.tx * over * Math.sign(l.lat); }
      }
      if (d >= 1.5) return;
      prey.safe = 7;
      if (prey.star > 0 || prey.giant > 0) { wolf.stun = 1; race.events.push({ type: 'hit', idx: wolf.idx }); } // a starred worm is too much for it
      else if (prey.mut[GENE.thick]) stun(race, prey, 1.5); // (thick skin: its teeth don't go in)
      else if (!popped(race, prey)) drop(race, prey, 'bitten');
    },
    end(race, ev) { if (race.worms[ev.wolf]) race.worms[ev.wolf].wolf = 0; },
    chosen(race) { const w = race.worms.find((o) => o.wolf > 0 || o.howl > 0); return w ? [w.idx] : []; } },

  // A stranger joins the race, once: he comes up from behind the leader and goes straight past.
  { key: 'wormx', name: 'WORM X', banner: 'WORM X!',
    begin(race, ev, { live }) {
      if (!live.length || race.worms.length >= MAX_WORMS || race.worms.some((w) => w.char === X_CHAR)) return false;
      const lead = leader(live), w = makeWorm(race.worms.length, X_CHAR, false, lead.x, lead.z);
      w.ai = makeAi(race.rng); w.lap = lead.lap; w.rank = race.worms.length;
      race.worms.push(w);
      ev.xin = { idx: w.idx, lead: lead.idx, side: race.rng() < 0.5 ? -1 : 1 }; ev.len = XIN.len;
      this.step(race, ev);
      race.events.push({ type: 'newcomer', idx: w.idx });
    },
    // His entrance: he's run up the road past the leader, from well behind to just ahead, whatever the leader does.
    step(race, ev) {
      if (ev.t >= XIN.run) return;
      // (Whoever is leading at each moment, should the lead change hands while he's on his way.)
      const x = ev.xin, w = race.worms[x.idx], tr = race.track, lead = leader(racing(race).filter((o) => o !== w)) || race.worms[x.lead];
      const u = Math.min(1, ev.t / XIN.run), e = u * u * (3 - 2 * u), off = -XIN.back + (XIN.back + XIN.ahead) * e;
      const p = pointAt(tr, lead.s + off, x.side * tr.hw * 0.5), l = locate(tr, p.x, p.z, -1), prog = lead.prog + off;
      Object.assign(w, { x: p.x, z: p.z, s: l.s, hint: l.i, prog, lap: lapAt(race, prog), look: Math.atan2(l.tx, l.tz), hold: 0.2, spasm: null, queued: null, boost: 0.3 });
      w.aim = w.look;
    },
    chosen: (race, ev) => (ev.xin ? [ev.xin.idx] : []),
    send: (ev) => [ev.xin.idx], show(ev, [idx]) { ev.xin = { idx }; } },

  // The pace worm sets off from just ahead of the leader, and nobody passes it: anyone who gets up to it is put back
  // behind. (data: x, z, which way it faces.)
  { key: 'pace', name: 'PACE WORM', banner: 'PACE WORM!', slides: 'ppa',
    begin(race, ev, { live }) { const L = leader(live); ev.pace = { prog: L.prog + 5, s: L.s + 5 }; ev.len = 8; this.step(race, ev, 0, []); },
    step(race, ev, dt, live) {
      const pc = ev.pace, tr = race.track;
      pc.prog += 5 * dt; pc.s += 5 * dt;
      const p = pointAt(tr, pc.s, 0);
      ev.data = [p.x, p.z, Math.atan2(p.tx, p.tz)];
      for (const w of live) {
        if (!onRoad(w) || w.prog < pc.prog - 1.3) continue;
        const l = locate(tr, w.x, w.z, w.hint), q = pointAt(tr, l.s - (w.prog - (pc.prog - 1.3)), l.lat);
        w.x = q.x; w.z = q.z; w.spasm = null;
      }
    } },

  // A saucer beams up one worm, then another, does something to them, and puts them back, more or less: each has the other's
  // mutations, and one new one that nobody asked for. (data: x, z, how high it is, whether the beam's on.)
  { key: 'ufo', name: 'FLYING SAUCER', banner: 'CLOSE ENCOUNTER!', needs: 2, picks: (race, w) => grounded(w), least: 2, slides: 'ppp.',
    begin(race, ev, { live, pick }) {
      const able = live.filter(grounded), a = able.length > 1 ? pick(able) : null;
      if (!a) return false;
      const far = (o) => (o.x - a.x) ** 2 + (o.z - a.z) ** 2, b = able.filter((o) => o !== a).reduce((m, o) => (far(o) < far(m) ? o : m));
      ev.ufo = { a, b, aboard: [] }; ev.data = [a.x, a.z, 60, 0]; ev.len = UFO.gone;
    },
    step(race, ev, dt) {
      const { ufo, data: d, t } = ev, { a, b, aboard } = ufo, over = t < UFO.first ? a : b, rng = race.rng;
      // Down over the one, along to the other, and away.
      const k = 1 - Math.exp(-(t < UFO.over || (t > UFO.first && t < UFO.across) ? 7 : 14) * dt);
      if (t < UFO.done) { d[0] += (over.x - d[0]) * k; d[1] += (over.z - d[1]) * k; d[2] = UFO.high + 50 * Math.max(0, 1 - t / UFO.over) ** 2; } else d[2] += 60 * (t - UFO.done) * dt;
      const lifting = (t >= UFO.over && t < UFO.first && a) || (t >= UFO.across && t < UFO.second && b) || null;
      if (lifting && !aboard.includes(lifting)) {
        if (onRoad(lifting) && !popped(race, lifting) && !slipped(race, lifting)) { aboard.push(lifting); cue(race, 'beam', lifting); lifting.up = locate(race.track, lifting.x, lifting.z, lifting.hint); }
      }
      d[3] = lifting && aboard.includes(lifting) ? 1 : 0;
      if (t >= UFO.done && !ev.done) {
        // Whatever it was, it's over: down they come.
        ev.done = true; d[3] = 1;
        const [p, q] = aboard;
        if (p && q) { const m = p.mut; p.mut = q.mut; q.mut = m; }
        aboard.forEach((w, n) => {
          const gene = Math.floor(rng() * GENES.length) % GENES.length;
          addGene(w.mut, gene);
          w.hid = 0; fly(race, w, 0.5 + n * 2, { secs: 0.7, from: UFO.high - 2, side: n ? 1.6 : -1.6, dazed: 0.7 });
          race.events.push({ type: 'mutation', idx: w.idx, gene });
        });
        return;
      }
      if (ev.done) { d[3] = t < UFO.done + 0.5 ? 1 : 0; return; }
      const l = locate(race.track, d[0], d[1], -1);
      aboard.forEach((w, n) => {
        const u = Math.min(1, (t - (w === a ? UFO.over : UFO.across)) / (UFO.first - UFO.over));
        if (u < 1) ride(race, w, w.up.s, w.up.lat, 0.3 + (UFO.high - 1) * u * u); else { ride(race, w, l.s, l.lat, UFO.high - 1); w.hid = 0.1; }
      });
    },
    end(race, ev) { for (const w of ev.ufo.aboard) w.hid = 0; },
    chosen: (race, ev) => (ev.ufo ? [ev.ufo.a.idx, ev.ufo.b.idx] : []) },

  // The lights go down, and everyone who's been eaten comes back for a bit, to sit on the living. (ghosts: whose it is, x, z.)
  { key: 'seance', name: 'SEANCE', banner: 'IS ANYBODY THERE?', can: (race) => gone(race).length > 0, slides: '.pp.pp.pp.pp.pp',
    begin(race, ev) {
      const at = leader(racing(race));
      ev.ghosts = gone(race).slice(0, GHOSTS.most).map((w, k) => { const p = pointAt(race.track, at.s + 6 + k * 3, (k % 3 - 1) * 5); return { idx: w.idx, x: p.x, z: p.z, on: null, t: k * 0.6 }; });
      ev.len = 14;
    },
    step(race, ev, dt, live) {
      for (const g of ev.ghosts) {
        const taken = ev.ghosts.map((o) => o.on);
        if (!g.on || g.on.out || g.on.finished) { g.on = race.rng.pick(live.filter((w) => !w.finished && !taken.includes(w) && w !== g.was).concat(null)) || null; g.t = 0; g.has = false; }
        const w = g.on;
        if (!w) continue;
        const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz) || 1, go = g.has ? d : Math.min(d, GHOSTS.speed * dt);
        g.x += (dx / d) * go; g.z += (dz / d) * go;
        if (!g.has) { if (d > 0.8 || w.star > 0) continue; g.has = true; g.t = 0; cue(race, 'boo', w); }
        w.haunt = 0.2;
        if ((g.t += dt) > GHOSTS.ride) { g.was = w; g.on = null; }
      }
    },
    send: (ev) => ev.ghosts.flatMap((g) => [g.idx, g.x, g.z]), show(ev, n) { ev.ghosts = []; for (let i = 0; i + 2 < n.length; i += 3) ev.ghosts.push({ idx: n[i], x: n[i + 1], z: n[i + 2] }); } },

  // A very small car pulls up on the road ahead, and a very great many clowns get out of it. Whoever runs into one gets a
  // pie in the face. (data: x, z, which way it faces, how many are out.)
  { key: 'clowns', name: 'CLOWN CAR', banner: 'CLOWN CAR!', slides: 'ppa.',
    begin(race, ev, { live }) { const b = last(live), L = leader(live); ev.car = { s: b.s - 14, left: 14 + 13 + Math.min(70, L.prog - b.prog), next: 0.4, off: 0 }; ev.len = 60; ev.data = [0, 0, 0, 0]; this.place(race, ev); },
    place(race, ev) { const p = pointAt(race.track, ev.car.s, 2.2); ev.data.splice(0, 3, p.x, p.z, Math.atan2(p.tx, p.tz)); },
    step(race, ev, dt, live) {
      const c = ev.car, d = ev.data, rng = race.rng, v = c.off ? 16 : Math.min(24, 3 + c.left * 2.2);
      if (c.left > 0.3 || c.off) { c.s += v * dt; c.left -= v * dt; this.place(race, ev); for (const w of live) if (onRoad(w) && !(w.safe > 0) && near(w, d[0], d[1], 1.7)) { w.safe = 2; blast(race, w, d[0], d[1], 5); cue(race, 'parp', w); } }
      if (c.off) return;
      if (c.left > 0.3) return;
      if (!c.stopped) { c.stopped = true; cue(race, 'brakes'); }
      if ((c.next -= dt) > 0) return;
      if (d[3] >= CLOWNS) { c.off = 1; ev.len = ev.t + 2.2; return; }
      d[3]++; c.next = 0.2;
      const side = d[3] % 2 ? 1 : -1, a = d[2] + side * Math.PI / 2 + rng.range(-1, 1);
      leave(race, 'clown', d[0] + Math.sin(a) * 1.3, d[1] + Math.cos(a) * 1.3, { a, n: d[3], life: rng.range(9, 13), bob: 0 });
      cue(race, 'honk');
    } },

  // The last bus: it stops for the three at the back, and drops them in the middle of everybody else. (data: x, z, which
  // way it faces, and who's aboard.)
  { key: 'bus', name: 'WORM BUS', banner: 'THE LAST BUS!', needs: 5, slides: 'ppa...',
    begin(race, ev, { live }) {
      const order = live.filter(grounded).sort((x, y) => x.prog - y.prog);
      if (order.length < 5) return false;
      const riders = order.slice(0, BUS.fare), b = order[0];
      ev.bus = { s: b.s - 16, prog: b.prog - 16, riders, aboard: [], how: 'on' }; ev.data = [0, 0, 0, -1, -1, -1]; ev.len = 40;
      this.place(race, ev);
    },
    place(race, ev) { const p = pointAt(race.track, ev.bus.s, 0); ev.data.splice(0, 3, p.x, p.z, Math.atan2(p.tx, p.tz)); },
    step(race, ev, dt, live) {
      const b = ev.bus, tr = race.track, v = b.wait > 0 ? 0 : b.how === 'off' ? 19 : BUS.speed;
      b.wait = (b.wait || 0) - dt; b.s += v * dt; b.prog += v * dt;
      this.place(race, ev);
      if (b.how === 'off') return;
      const waiting = b.riders.filter((w) => !b.aboard.includes(w) && !w.out && !w.finished && w.prog > b.prog - 6);
      for (const w of waiting) if (onRoad(w) && w.prog < b.prog + 1.5) { b.aboard.push(w); b.wait = 0.45; cue(race, 'ding', w); }
      for (const w of b.aboard) { ride(race, w, b.s, 0, 1.2); w.hid = 0.1; }
      for (let k = 0; k < BUS.fare; k++) ev.data[3 + k] = b.aboard[k] ? b.aboard[k].idx : -1;
      // (Everybody off when it's up with the middle one of the rest.)
      const rest = live.filter((w) => !w.finished && !b.riders.includes(w)).sort((x, y) => x.prog - y.prog), mid = rest[Math.floor(rest.length / 2)];
      if (mid && b.prog < mid.prog + 1 && ev.t < 14) return;
      b.how = 'off'; b.wait = 0.8; ev.len = ev.t + 3;
      cue(race, 'hiss');
      b.aboard.forEach((w, k) => { w.hid = 0; fly(race, w, k * 1.2 - 1, { secs: 0.5, high: 1, side: [-3.2, 3.2, -4.6][k] }); });
      ev.data.splice(3, 3, -1, -1, -1);
    },
    end(race, ev) { for (const w of ev.bus.aboard) if (ev.bus.how !== 'off') { w.hid = 0; w.lift = 0; } },
    chosen: (race, ev) => (ev.data ? ev.data.slice(3).filter((i) => i >= 0) : []) },

  // Whoever's last is crowned, and everybody has to bow when royalty goes by.
  { key: 'crown', name: 'CORONATION', banner: 'CORONATION!', visit: true, needs: 3, suits: (race, w) => w === last(racing(race)),
    deed(race, ev, w) { w.crown = 13; ev.len = 15; ev.bowed = {}; cue(race, 'fanfare', w); },
    step(race, ev, dt, live) {
      const m = race.worms[ev.visit];
      if (!ev.done || !m || !(m.crown > 0) || !onRoad(m)) return;
      for (const w of live) if (w !== m && onRoad(w) && !(ev.bowed[w.idx] > ev.t) && near(w, m.x, m.z, 6.5)) { ev.bowed[w.idx] = ev.t + 4.5; w.bow = 1.7; w.spasm = null; w.queued = null; cue(race, 'bow', w); }
    },
    end(race, ev) { const m = race.worms[ev.visit]; if (m) m.crown = 0; } },

  // The computer's worms down tools, and sit in the road with placards till they get what they're after, which is a dollar.
  { key: 'strike', name: 'ON STRIKE', banner: 'ON STRIKE!', can: (race) => racing(race).filter((w) => w.ai && grounded(w)).length > 1,
    begin(race, ev, { live }) {
      const all = live.filter((w) => w.ai && grounded(w)), out = all.filter(() => race.rng() < 0.85), who = out.length > 1 ? out : all;
      ev.out = who; ev.len = race.rng.range(5.5, 7);
      for (const w of who) { w.strike = ev.len; w.spasm = null; w.queued = null; }
    },
    step(race, ev, dt) { ev.shout = (ev.shout || 0) - dt; if (ev.shout <= 0) { ev.shout = 1.4; cue(race, 'chant'); } },
    end(race, ev) { for (const w of ev.out) if (!w.out) { w.strike = 0; w.money += 1; w.boost = Math.max(w.boost, 1.5); } race.events.push({ type: 'paid', idx: ev.out[0].idx }); } },
];
// Everyone who's been eaten (which isn't the same as being fused into somebody else).
function gone(race) { return race.worms.filter((w) => w.out && !(w.fusedTo >= 0)); }
