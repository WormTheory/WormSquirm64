// Random events: somebody turns up. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { makeWorm } from '../worm.js';
import { makeAi } from '../ai.js';
import { MAX_WORMS, stun, popped, drop, racing, onRoad, near, leader, lapAt } from '../acts.js';

const FEET = { every: 0.75, reach: 5 }; // seconds between footfalls, and how near one must come down to flatten a worm
const MOON = { len: 17, pick: 2.6, rear: 1.7, back: 1.3, speed: 10.5 }; // seconds: the whole event, before a worm is chosen, rearing up, turning back; and how fast the wolf runs
// Worm X: the number its kind of worm has, and its entrance: run seconds to come from back behind the leader to ahead in front.
export const X_CHAR = 8, XIN = { run: 2.6, back: 24, ahead: 5, len: 3.4 };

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
          if (w.finished || !near(w, f.x, f.z, FEET.reach) || w.mut[GENE.shell] || popped(race, w)) continue; // (a shell takes the weight)
          w.flat = race.rng.range(5, 10); w.spasm = null; w.star = 0;
          race.events.push({ type: 'squash', idx: w.idx });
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
];
