// Random events: the road itself, and what's done to it. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { popped, cutWorm, canCut, fling, onRoad, near, leader, last, racing, leave } from '../acts.js';

export default [
  // The ground shakes in fits, and each fit tips some of the worms over.
  { key: 'quake', name: 'EARTHQUAKE', banner: 'EARTHQUAKE!',
    begin(race, ev) { ev.len = race.rng.range(6, 8); ev.shake = 0.6; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      ev.shake -= dt;
      if (ev.shake > 0) return;
      ev.shake = rng.range(0.9, 1.6);
      race.events.push({ type: 'tremor' });
      for (const w of live) if (!w.finished && !(w.star > 0) && rng() < 0.4) { w.stun = Math.max(w.stun, rng.range(0.8, 1.6)); w.spasm = null; race.events.push({ type: 'hit', idx: w.idx }); }
    } },

  // It starts behind the worm at the back and drives up the road, faster than anything can squirm, cutting in two
  // whatever it goes over (once each, and not if there's no room for more worms). (data: x, z, which way it faces.)
  { key: 'mower', name: 'LAWNMOWER', banner: 'LAWNMOWER!', slides: 'ppa',
    begin(race, ev, { live }) {
      const lat = race.rng.range(-0.6, 0.6) * race.track.hw;
      ev.mow = { s: last(live).s - 14, lat, cut: {} }; ev.len = 11;
      this.place(race, ev);
    },
    place(race, ev) { const p = pointAt(race.track, ev.mow.s, ev.mow.lat); ev.data = [p.x, p.z, Math.atan2(p.tx, p.tz)]; },
    step(race, ev, dt, live) {
      const mw = ev.mow;
      mw.s += 20 * dt;
      this.place(race, ev);
      for (const w of live) if (!mw.cut[w.idx] && onRoad(w) && !(w.star > 0) && near(w, ev.data[0], ev.data[1], 1.7) && canCut(race, w) && !popped(race, w)) { mw.cut[w.idx] = true; mw.cut[race.worms.length] = true; cutWorm(race, w); }
    } },

  // Round and round: whoever's in reach is pushed away from it. (data: x, z, how far round.)
  { key: 'sprinkler', name: 'SPRINKLER', banner: 'SPRINKLER!', slides: '..a',
    begin(race, ev, { live }) { const p = pointAt(race.track, leader(live).s + 12, 0); ev.data = [p.x, p.z, 0]; ev.len = 10; },
    step(race, ev, dt, live) {
      const d = ev.data;
      d[2] += 2.4 * dt;
      for (const w of live) { const dx = w.x - d[0], dz = w.z - d[1], r = Math.hypot(dx, dz); if (r < 9 && r > 0.2 && onRoad(w) && !(w.brolly > 0)) { w.x += (dx / r) * 3.2 * dt; w.z += (dz / r) * 3.2 * dt; } }
    } },

  // Half the road is shut for a stretch: anyone on the shut side there is moved over. (data: where it starts, which side.)
  { key: 'roadworks', name: 'ROADWORKS', banner: 'ROADWORKS!',
    begin(race, ev, { live }) { ev.data = [leader(live).s + 10, race.rng() < 0.5 ? -1 : 1]; ev.len = 20; },
    step(race, ev, dt, live) {
      const tr = race.track, [from, side] = ev.data;
      for (const w of live) {
        if (!onRoad(w)) continue;
        const l = locate(tr, w.x, w.z, w.hint), on = ((l.s - from) % tr.length + tr.length) % tr.length;
        if (on > 30 || l.lat * side < 0.4) continue;
        const over = l.lat - side * 0.4;
        w.x -= l.tz * over; w.z += l.tx * over;
      }
    } },

  // A hole, somewhere on the road ahead of the leader, that's there for the rest of the race.
  { key: 'sinkhole', name: 'SINKHOLE', banner: 'SINKHOLE!',
    begin(race, ev, { live }) {
      const rng = race.rng, p = pointAt(race.track, leader(live).s + rng.range(14, 30), rng.range(-0.5, 0.5) * race.track.hw);
      leave(race, 'hole', p.x, p.z, { r: 0.2, to: 2.3 }); ev.len = 3;
    } },

  // The road goes the other way: forwards is backwards, and it's how far back you've got that counts (race.js, forwards).
  { key: 'reverse', name: 'REVERSE', banner: 'REVERSE!', can: (race) => race.firstFinish < 0, // (once somebody's home there's no sense in it)
    begin(race, ev) { ev.len = 10; },
    // At the end the race and the road no longer agree: whoever did best is the furthest back. So they're all whirled up
    // and come down where the race says they are, each in the place it had. (The race gives up the average of what they've
    // gained, so it's as short a flight as can be.)
    end(race) {
      const tr = race.track, L = tr.length, all = racing(race);
      for (const w of all) if (w.lift > 0 || w.tow) {
        // (One that's in the air, or on a hook, is taken from where it's got to.)
        const s = locate(tr, w.x, w.z, -1).s, ds = s - w.s - Math.round((s - w.s) / L) * L;
        w.s = s; w.prog -= ds; w.undone -= ds; w.flight = w.tow = null;
      }
      const off = all.reduce((n, w) => n + 2 * w.undone, 0) / (all.length || 1);
      for (const w of all) {
        const by = 2 * w.undone - off;
        w.prog -= off; w.undone = 0;
        if (!w.nested) { w.fall = 0; w.dead = w.bit = w.pit = false; fling(race, w, by - Math.round(by / L) * L); }
        w.s = (((w.s + by) % L) + L) % L;
      }
    } },
];
