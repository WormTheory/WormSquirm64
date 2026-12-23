// Random events: the road itself, and what's done to it. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { popped, slipped, cutWorm, canCut, fly, ride, blast, cue, onRoad, near, leader, last, racing, leave, along } from '../acts.js';

const SNOW = { speed: 12.5, from: 1.1, most: 3.4, roll: 9 }; // the snowball: how fast, how big across it starts and can get, how many seconds it rolls for
export const TRAIN = { wait: 3, speed: 24, from: 72, long: 40 };  // seconds till it reaches the road, how fast it goes, how far off it starts and how long it is
const BOARD = { pieces: 8, apart: 10 };   // snakes and ladders laid out, and metres of road between one's foot and the next's
export const PLUG = { reach: 6.6, down: 1.1, on: 27 }; // how far round it the water goes, the seconds a worm's in the pipe, and how far up the road it comes out
const TOLL = { price: 1, wait: 2.2, shift: 5.5 }; // what it costs, seconds looking for change, and how long the first one there has to work in the booth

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
  { key: 'sprinkler', name: 'SPRINKLER', banner: 'SPRINKLER!', wet: true, slides: '..a',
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
        if (!w.nested) { w.fall = 0; w.dead = w.bit = w.pit = false; fly(race, w, by - Math.round(by / L) * L, { secs: 1.6, high: 6.5, dazed: 0.5 }); w.flight.settled = true; race.events.push({ type: 'twirl', idx: w.idx }); }
        w.s = (((w.s + by) % L) + L) % L;
      }
    } },

  // It rolls up the road from behind, getting bigger, and everyone it goes over is part of it till it falls to bits,
  // some way further on. (data: x, z, which way it's going, how big, how far it's rolled.)
  { key: 'snowball', name: 'SNOWBALL', banner: 'SNOWBALL!', slides: 'ppapp',
    begin(race, ev, { live }) { ev.ball = { s: last(live).s - 14, lat: race.rng.range(-3, 3), r: SNOW.from, roll: 0, held: [], idle: 0 }; ev.len = SNOW.roll + 3; this.place(race, ev); },
    place(race, ev) { const b = ev.ball, p = pointAt(race.track, b.s, b.lat); ev.data = [p.x, p.z, Math.atan2(p.tx, p.tz), b.burst ? 0 : b.r, b.roll]; },
    step(race, ev, dt, live) {
      const b = ev.ball, tr = race.track;
      if (b.burst) return;
      const free = live.filter((w) => !w.finished && !b.held.includes(w)), next = free.map((w) => [along(tr, b.s, w.s), w]).filter(([d]) => d > -1 && d < 40).sort((x, y) => x[0] - y[0])[0];
      b.s += SNOW.speed * dt; b.roll += (SNOW.speed / b.r) * dt; b.r = Math.min(SNOW.most, b.r + 0.13 * dt);
      if (next) { const want = locate(tr, next[1].x, next[1].z, next[1].hint).lat; b.lat += Math.max(-4 * dt, Math.min(4 * dt, want - b.lat)); }
      this.place(race, ev);
      for (const w of free) if (near(w, ev.data[0], ev.data[1], b.r + 0.5) && !(w.star > 0) && !(w.giant > 0) && !popped(race, w) && !slipped(race, w)) { b.held.push(w); b.r = Math.min(SNOW.most, b.r + 0.22); cue(race, 'stick', w); }
      // Round and round they go.
      b.held.forEach((w, k) => { const a = b.roll + k * 2.4; ride(race, w, b.s + b.r * Math.sin(a), b.lat + (k % 3 - 1) * 0.5, b.r * (1 + Math.cos(a))); });
      b.idle = next ? 0 : b.idle + dt;
      if (ev.t < SNOW.roll && b.idle < 1.2) return;
      b.burst = true; ev.len = ev.t + 1.6; ev.data[3] = 0;
      cue(race, 'burst', b.held[0]);
      for (const w of b.held) fly(race, w, race.rng.range(-3, 11), { secs: 0.9, from: Math.min(3, w.lift), high: 2.5, lat: 1.6, dazed: 0.5 });
    } },

  // Lights along the road: go on green. Whoever's caught moving on red goes back a bit. (A computer worm usually sees them
  // change, and usually isn't always.) (data: 1 for red.)
  { key: 'lights', name: 'RED LIGHT', banner: 'RED LIGHT, GREEN LIGHT!',
    begin(race, ev) { ev.len = 14; ev.data = [0]; ev.turn = 2; ev.caught = []; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      ev.turn -= dt; ev.grace -= dt;
      if (ev.turn <= 0 && (ev.data[0] || ev.t < ev.len - 2)) {
        ev.data = [1 - ev.data[0]]; ev.turn = ev.data[0] ? rng.range(1.3, 1.9) : rng.range(1.3, 2.4);
        ev.caught = []; ev.grace = 0.45; ev.dozy = race.worms.filter(() => rng() < 0.3);
        cue(race, ev.data[0] ? 'red' : 'green');
      }
      if (!ev.data[0]) return;
      for (const w of live) {
        if (w.finished) continue;
        if (w.ai && !ev.dozy.includes(w)) w.rest = Math.max(w.rest, 0.1);
        if (ev.grace > 0 || !w.spasm || ev.caught.includes(w)) continue;
        ev.caught.push(w);
        fly(race, w, -8, { secs: 0.7, high: 2.4, lat: 1, dazed: 0.3 });
        w.hurts++; cue(race, 'caught', w);
      }
    } },

  // Rails across the road, bells, and then a train, which stops for nobody. (data: x, z, which way it's going.)
  { key: 'train', name: 'LEVEL CROSSING', banner: 'LEVEL CROSSING!',
    begin(race, ev, { live }) {
      const p = pointAt(race.track, leader(live).s + 14, 0), side = race.rng() < 0.5 ? -1 : 1;
      ev.data = [p.x, p.z, Math.atan2(p.tz * side, -p.tx * side)]; ev.hit = []; ev.len = TRAIN.wait + (TRAIN.long + TRAIN.from) / TRAIN.speed;
    },
    step(race, ev, dt, live) {
      const [x, z, yaw] = ev.data, front = (ev.t - TRAIN.wait) * TRAIN.speed, ax = Math.sin(yaw), az = Math.cos(yaw);
      if (!ev.blown && ev.t > TRAIN.wait - 1.1) { ev.blown = true; cue(race, 'whistle'); }
      const beat = ev.t < TRAIN.wait ? 0.42 : 0.24; // (the bells, and then the wheels)
      if (Math.floor(ev.t / beat) !== Math.floor((ev.t - dt) / beat)) cue(race, ev.t < TRAIN.wait ? 'bell' : 'chuff');
      for (const w of live) {
        const dx = w.x - x, dz = w.z - z, on = dx * ax + dz * az;
        if (w.finished || w.giant > 0 || Math.abs(dx * az - dz * ax) > 2.1 || on > front + 1 || on < front - TRAIN.long || ev.hit.includes(w)) continue;
        ev.hit.push(w);
        if (popped(race, w)) continue;
        w.hurts++; w.star = 0;
        fly(race, w, race.rng.range(-17, 12), { secs: 1.5, high: 7, lat: 0.8, dazed: 0.6 });
        race.events.push({ type: 'twirl', idx: w.idx });
      }
    } },

  // One side of the road runs forwards and the other back, and every so often they change their minds.
  // (data: which way the right-hand side's going, how far it's gone.)
  { key: 'conveyor', name: 'CONVEYOR BELTS', banner: 'CONVEYOR BELTS!', slides: '.p',
    begin(race, ev) { ev.data = [race.rng() < 0.5 ? -1 : 1, 0]; ev.len = 14; },
    step(race, ev, dt, live) {
      const tr = race.track, d = ev.data;
      if (Math.floor(ev.t / 4.7) !== Math.floor((ev.t - dt) / 4.7) && ev.t < ev.len - 1) { d[0] = -d[0]; cue(race, 'clunk'); }
      d[1] += d[0] * 5.5 * dt;
      for (const w of live) if (onRoad(w)) { const l = locate(tr, w.x, w.z, w.hint), v = Math.max(-1, Math.min(1, l.lat * 1.5)) * d[0] * 5.5 * dt; w.x += l.tx * v; w.z += l.tz * v; }
    } },

  // The road ahead is a board game. A worm that gets to the foot of a ladder goes up it; one that treads on a snake's head
  // goes back to the end of its tail. (data: for each, 1 for a ladder; where it starts and ends, along the road and across.)
  { key: 'snakes', name: 'SNAKES AND LADDERS', banner: 'SNAKES AND LADDERS!',
    begin(race, ev, { live }) {
      const rng = race.rng, hw = race.track.hw, from = leader(live).s + 5;
      ev.data = [];
      for (let k = 0; k < BOARD.pieces; k++) {
        const up = k % 2 === 0, s = from + k * BOARD.apart, a = rng.range(-0.62, 0.62) * hw, b = Math.max(-0.7 * hw, Math.min(0.7 * hw, a + rng.range(-3, 3)));
        ev.data.push(up ? 1 : 0, s, a, s + (up ? rng.range(13, 19) : -rng.range(11, 16)), b);
      }
      ev.len = 17;
    },
    step(race, ev, dt, live) {
      const tr = race.track, d = ev.data;
      for (let i = 0; i < d.length; i += 5) {
        const p = pointAt(tr, d[i + 1], d[i + 2]);
        for (const w of live) {
          if (!onRoad(w) || w.safe > 0 || !near(w, p.x, p.z, 1.7)) continue;
          w.safe = 2.2;
          if (!d[i] && slipped(race, w)) continue;
          fly(race, w, d[i + 3] - d[i + 1], { secs: 1.2, high: d[i] ? 1.6 : 0.3, side: d[i + 4], dazed: d[i] ? 0 : 0.5 });
          cue(race, d[i] ? 'climb' : 'slide', w);
        }
      }
    } },

  // A booth and a barrier. The first worm there has to work in it for a bit, and gets a dollar from everyone who can pay;
  // those who can't are kept waiting. (data: x, z, which way it faces, how far up the barrier is, who's in the booth.)
  { key: 'toll', name: 'TOLL BOOTH', banner: 'TOLL BOOTH!', slides: '..ap.',
    begin(race, ev, { live }) {
      const p = pointAt(race.track, leader(live).s + 10, 0);
      ev.toll = { s: locate(race.track, p.x, p.z, -1).s, through: [], waited: {}, until: 0 }; ev.data = [p.x, p.z, Math.atan2(p.tx, p.tz), 0, -1]; ev.len = 17;
    },
    step(race, ev, dt, live) {
      const tr = race.track, t = ev.toll, d = ev.data, clerk = race.worms[d[4]];
      d[3] = Math.max(0, d[3] - dt * 1.4);
      if (clerk) {
        ride(race, clerk, t.s, tr.hw - 1.2, 1.2);
        if (ev.t > t.until || clerk.out) { d[4] = -1; if (!clerk.out) fly(race, clerk, 4, { secs: 0.6, from: 1.2, high: 1, side: 0 }); clerk.boost = 2.5; }
      }
      for (const w of live) {
        if (w === clerk || !onRoad(w) || t.through.includes(w)) continue;
        const l = locate(tr, w.x, w.z, w.hint), to = along(tr, l.s, t.s);
        if (to > 1.4 || to < -3) continue;
        const pass = (what) => { t.through.push(w); d[3] = 1; cue(race, what, w); };
        if (!t.until) { t.through.push(w); t.until = ev.t + TOLL.shift; t.till = w; d[4] = w.idx; cue(race, 'clerk', w); return; }
        if (w.star > 0 || w.giant > 0) { pass('smash'); continue; }
        if (w.money >= TOLL.price) { w.money -= TOLL.price; t.till.money += TOLL.price; pass('pay'); continue; }
        // (It's turned out its pockets, not that it has any.)
        const p = pointAt(tr, t.s - 1.4, l.lat);
        w.x = p.x; w.z = p.z; w.hold = 0.1; w.spasm = null;
        t.waited[w.idx] = (t.waited[w.idx] || 0) + dt;
        if (t.waited[w.idx] > TOLL.wait) pass('sigh');
      }
    },
    end(race, ev) { const w = race.worms[ev.data[4]]; if (w) w.lift = 0; },
    chosen: (race, ev) => (ev.data && ev.data[4] >= 0 ? [ev.data[4]] : []) },

  // Somebody's pulled the plug out of the road. What goes down it comes out of a pipe, further on. (data: x and z of the
  // hole, x and z of the pipe, and which way that points.)
  { key: 'plug', name: 'PLUGHOLE', banner: 'PLUGHOLE!',
    begin(race, ev, { live }) {
      const tr = race.track, s = leader(live).s + 12, side = race.rng() < 0.5 ? -1 : 1, p = pointAt(tr, s, 0), q = pointAt(tr, s + PLUG.on, side * (tr.hw + 0.4));
      ev.data = [p.x, p.z, q.x, q.z, Math.atan2(-q.tz * side, q.tx * side)]; ev.plug = { down: [], side }; ev.len = 12;
    },
    step(race, ev, dt, live) {
      const [x, z] = ev.data, { down, side } = ev.plug;
      if (ev.t < 0.6) return; // (it's still opening)
      for (const w of live) {
        const dx = w.x - x, dz = w.z - z, r = Math.hypot(dx, dz) || 0.01;
        if (!onRoad(w) || r > PLUG.reach || w.giant > 0 || w.star > 0) continue;
        const round = 3 + 4 * (1 - r / PLUG.reach);
        w.x += ((dz / r) * round - (dx / r) * 3) * dt; w.z += ((-dx / r) * round - (dz / r) * 3) * dt;
        if (r > 1.1 || ev.t > ev.len - PLUG.down - 0.3) continue;
        fly(race, w, PLUG.on, { secs: PLUG.down, side: side * race.track.hw * 0.9 }); w.hid = PLUG.down;
        down.push(w); cue(race, 'glug', w);
      }
      this.spit(race, ev, (w) => !w.flight);
    },
    spit(race, ev, ready) {
      const { down, side } = ev.plug;
      for (const w of down.filter(ready)) { down.splice(down.indexOf(w), 1); if (w.out) continue; w.hid = 0; fly(race, w, race.rng.range(2, 9), { secs: 1, from: 1.5, high: 4, side: -side * race.rng.range(0, 3), dazed: 0.3 }); cue(race, 'spit', w); }
    },
    end(race, ev) { this.spit(race, ev, () => true); } },

  // A security van goes by with its back doors open. (data: x, z, which way it faces.)
  { key: 'cash', name: 'SPILLED CASH', banner: 'SPILLED CASH!', slides: 'ppa',
    begin(race, ev, { live }) { const lat = race.rng() < 0.5 ? -1 : 1; const b = last(live); ev.van = { s: b.s - 14, left: 69 + Math.min(60, leader(live).prog - b.prog), lat, next: 0 }; ev.len = 12; this.place(race, ev); },
    place(race, ev) { const v = ev.van, p = pointAt(race.track, v.s, v.lat * Math.sin(v.s * 0.09) * race.track.hw * 0.45); ev.data = [p.x, p.z, Math.atan2(p.tx, p.tz)]; },
    step(race, ev, dt, live) {
      const v = ev.van, rng = race.rng;
      v.s += 21 * dt; v.left -= 21 * dt;
      this.place(race, ev);
      const [x, z] = ev.data, gone = v.left < 0;
      v.next -= dt;
      if (v.next <= 0 && !gone) { v.next = 0.15; const a = rng.range(0, Math.PI * 2), d = rng.range(0.5, 4); leave(race, 'cash', x + Math.cos(a) * d, z + Math.sin(a) * d, { n: rng() < 0.3 ? 1 : 0, life: 20 }); }
      if (gone && ev.len - ev.t > 1.5) ev.len = ev.t + 1.5;
      for (const w of live) if (onRoad(w) && !(w.safe > 0) && near(w, x, z, 2)) { w.safe = 2; blast(race, w, x, z, 6); cue(race, 'honk', w); }
    } },
];
