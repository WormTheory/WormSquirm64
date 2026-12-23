// Random events: the weather, the light and the air. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { weighted } from '../odds.js';
import { HATS } from '../states.js';
import { stun, drop, fling, fly, flatten, blast, leave, chainGang, struck, did, cue, grounded, onRoad, near, leader } from '../acts.js';

const WEATHER_FOR = [9, 13]; // how long rain (which floods the road as it goes on) or a heatwave lasts
export const HAIL = { fall: 1.1, every: 0.22, reach: 1.8, high: 20 }; // seconds a stone takes to land, seconds between stones, how near it must land, how high it starts
const TWIST = { len: 12, speed: 9, reach: 3 };
export const BOLT = { warn: 0.65, reach: 2.4, show: 0.35 }; // a flicker on the road for this long, how near the bolt must come, and how long it hangs there
export const METEOR = { fall: 3.2, wide: 3.2, blast: 11 }; // seconds to fall; how near is under it, and how near is too near
export const HAT_FALL = 1.7; // seconds a hat takes to come down
export const BEAT = 0.5;     // seconds from one beat of the disco to the next

export default [
  // Washes every worm about in a direction of its own, sometimes clean off the road.
  { key: 'rain', name: 'RAIN', banner: 'RAIN AND FLOOD!', wet: true,
    begin(race, ev) { ev.len = race.rng.range(...WEATHER_FOR); for (const w of race.worms) w.wash = null; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      for (const w of live) if (!w.wash || (w.wash.t -= dt) <= 0) { const a = rng.range(0, Math.PI * 2), v = rng.range(1.5, 5); w.wash = { x: Math.cos(a) * v, z: Math.sin(a) * v, t: rng.range(0.8, 2) }; }
    },
    end(race) { for (const w of race.worms) w.wash = null; } },

  // Bakes the worms: each takes damage at its own random rate, slowing as it does, and some die and are brought round.
  { key: 'heat', name: 'HEATWAVE', banner: 'HEATWAVE!', hot: true,
    begin(race, ev) { ev.len = race.rng.range(...WEATHER_FOR); for (const w of race.worms) w.bake = race.rng.range(0.15, 1.1); }, // (bake: hurts a second, on average)
    step(race, ev, dt, live) {
      const rng = race.rng;
      for (const w of live) {
        if (w.bake === undefined) w.bake = rng.range(0.15, 1.1); // (one that's joined the race since)
        // (Photosynthesis likes the sun, and there's no baking ice. A vampire bakes three times as fast.)
        if (w.star > 0 || w.finished || w.mut[GENE.photo] || w.mut[GENE.frosty] || w.brolly > 0 || rng() >= w.bake * (w.mut[GENE.vampire] ? 3 : 1) * dt) continue;
        w.heat += rng.range(0.07, 0.2); w.hurts++;
        race.events.push({ type: 'hurt', idx: w.idx });
        if (w.heat >= 1) { w.heat = 0; drop(race, w, 'die'); }
      }
    } },

  // A tornado comes down the road the wrong way; a worm it catches is whirled up and put down somewhere else, further on or back.
  { key: 'twister', name: 'TORNADO', banner: 'TORNADO!', slides: 'pp',
    begin(race, ev, { live }) {
      // It starts a way ahead of the leader and comes back down the road to meet everyone.
      const s = (leader(live) || race.worms[0]).s + 30, p = pointAt(race.track, s, 0);
      ev.twister = { s, x: p.x, z: p.z, lat: 0 }; ev.len = TWIST.len;
    },
    step(race, ev, dt, live) {
      const tw = ev.twister, tr = race.track;
      tw.s -= TWIST.speed * dt;
      // It leans across the road towards whichever worm it's about to reach.
      let want = Math.sin(ev.t * 1.3) * tr.hw * 0.6, close = 16;
      for (const w of live) {
        let d = tw.s - w.s; d -= Math.round(d / tr.length) * tr.length;
        if (d > 0 && d < close && !(w.safe > 0)) { close = d; want = locate(tr, w.x, w.z, w.hint).lat; }
      }
      tw.lat += Math.max(-7 * dt, Math.min(7 * dt, want - tw.lat));
      const p = pointAt(tr, tw.s, tw.lat);
      tw.x = p.x; tw.z = p.z;
      for (const w of live) if (!w.finished && !(w.star > 0) && !(w.safe > 0) && near(w, tw.x, tw.z, TWIST.reach)) { fling(race, w, race.rng.range(-14, 22)); w.safe = 4; }
    },
    send: (ev) => [ev.twister.x, ev.twister.z], show(ev, [x, z]) { ev.twister = { x, z }; } },

  // The road ices up: every lunge keeps sliding afterwards.
  { key: 'frost', name: 'FROST', banner: 'FROST!',
    begin(race, ev) { ev.len = race.rng.range(9, 12); },
    step(race, ev, dt, live) {
      for (const w of live) {
        if (w.mut[GENE.sticky] || w.mut[GENE.frosty]) { w.slide = null; continue; } // (too sticky to slide, or used to it)
        const sp = w.ended;
        if (sp && !(w.stun > 0)) { const v = (sp.dist / sp.dur) * 0.5; w.slide = { x: sp.dx * v, z: sp.dz * v, fades: 1.7, rough: true }; }
      }
    },
    end(race) { for (const w of race.worms) w.slide = null; } },

  // Hailstones come down round the worms, each with a shadow to warn of it; one that lands on a worm stuns it.
  { key: 'hail', name: 'HAIL', banner: 'HAIL!',
    begin(race, ev) { ev.len = race.rng.range(8, 10); ev.hail = []; ev.nextStone = 0.4; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      ev.nextStone -= dt;
      if (ev.nextStone <= 0 && live.length && ev.t < ev.len - HAIL.fall) {
        ev.nextStone = HAIL.every;
        const w = rng.pick(live), a = rng.range(0, Math.PI * 2), d = rng.range(0, 4.5);
        ev.hail.push({ x: w.x + Math.cos(a) * d, z: w.z + Math.sin(a) * d, t: ev.t + HAIL.fall });
      }
      for (const h of ev.hail) {
        if (h.done || ev.t < h.t) continue;
        h.done = true;
        race.events.push({ type: 'hailhit', x: h.x, z: h.z });
        for (const w of live) if (!w.finished && !(w.brolly > 0) && near(w, h.x, h.z, HAIL.reach)) {
          if (w.mut[GENE.third]) { did(race, w, 'third'); continue; } // (it saw it coming)
          const o = struck(race, w);
          if (o) stun(race, o, 1.2);
        }
      }
      ev.hail = ev.hail.filter((h) => ev.t < h.t + 0.25);
    },
    send: (ev) => ev.hail.flatMap((h) => [h.x, h.z, h.t]), show(ev, n) { ev.hail = []; for (let i = 0; i + 2 < n.length; i += 3) ev.hail.push({ x: n[i], z: n[i + 1], t: n[i + 2] }); } },

  // Fog hides the road, the map and the names; night puts the lights out; and in low gravity whatever goes up takes its time.
  { key: 'fog', name: 'FOG', banner: 'FOG!', dark: true, begin(race, ev) { ev.len = race.rng.range(10, 13); } },
  { key: 'night', name: 'NIGHT', banner: 'NIGHT!', dark: true, begin(race, ev) { ev.len = race.rng.range(10, 13); } },
  { key: 'lowgrav', name: 'LOW GRAVITY', banner: 'LOW GRAVITY!', begin(race, ev) { ev.len = race.rng.range(10, 13); } },

  // A gale: everyone's blown the same way, and wings are a sail. (So is being full of helium. Lead stays put. data: which way.)
  { key: 'wind', name: 'WIND', banner: 'WIND!',
    begin(race, ev) { const a = race.rng.range(0, Math.PI * 2); ev.data = [Math.cos(a), Math.sin(a)]; ev.len = 10; },
    step(race, ev, dt, live) {
      for (const w of live) if (onRoad(w) && !(w.star > 0) && !w.mut[GENE.lead]) { const f = 3.2 * (1 + 0.6 * w.mut[GENE.wings]) * (w.mut[GENE.helium] ? 1.8 : 1); w.x += ev.data[0] * f * dt; w.z += ev.data[1] * f * dt; }
    } },

  // Every second or so a place on the road flickers, and then lightning hits it. It runs along chains, and an umbrella or
  // a magnet is the last thing to be out in it with. (bolts: x, z and when, for each.)
  { key: 'storm', name: 'THUNDERSTORM', banner: 'THUNDERSTORM!', wet: true,
    begin(race, ev) { ev.len = 11; ev.bolts = []; ev.nextBolt = 0.9; },
    step(race, ev, dt, live) {
      const rng = race.rng, up = live.filter((w) => !w.finished);
      ev.nextBolt -= dt;
      if (ev.nextBolt <= 0 && up.length && ev.t < ev.len - 1.2) {
        ev.nextBolt = rng.range(0.7, 1.3);
        // (It's meant for where the worm will be by then; but one with an umbrella up it can't miss.)
        const w = weighted(rng, up, (o) => 1 + (o.brolly > 0 ? 7 : 0) + (o.magnet > 0 || o.mut[GENE.magnetic] ? 4 : 0)), l = locate(race.track, w.x, w.z, w.hint), p = pointAt(race.track, l.s + rng.range(1, 5), l.lat + rng.range(-1.6, 1.6));
        ev.bolts.push({ x: p.x, z: p.z, t: ev.t + BOLT.warn, at: w.brolly > 0 ? w : null });
      }
      for (const b of ev.bolts) {
        if (b.done) continue;
        if (b.at) { b.x = b.at.x; b.z = b.at.z; }
        if (ev.t < b.t) continue;
        b.done = true;
        const hit = new Set(up.filter((w) => near(w, b.x, b.z, BOLT.reach)).map((w) => struck(race, w)).filter(Boolean).flatMap((w) => chainGang(race, w)));
        cue(race, 'bolt', [...hit][0]);
        for (const w of hit) { w.brolly = 0; stun(race, w, 1.7); }
      }
      ev.bolts = ev.bolts.filter((b) => ev.t < b.t + BOLT.show);
    },
    send: (ev) => ev.bolts.flatMap((b) => [b.x, b.z, b.t]), show(ev, n) { ev.bolts = []; for (let i = 0; i + 2 < n.length; i += 3) ev.bolts.push({ x: n[i], z: n[i + 1], t: n[i + 2] }); } },

  // A shadow grows on the road ahead, and grows, and then the rock that's casting it lands. Whoever's under it is flattened,
  // whoever's near it thrown, and it's there to be got round for the rest of the race. (data: x, z.)
  { key: 'meteor', name: 'METEOR', banner: 'METEOR!',
    begin(race, ev, { live }) { const p = pointAt(race.track, leader(live).s + race.rng.range(15, 21), race.rng.range(-0.4, 0.4) * race.track.hw); ev.data = [p.x, p.z]; ev.len = METEOR.fall + 2; },
    step(race, ev, dt, live) {
      if (ev.done || ev.t < METEOR.fall) return;
      const [x, z] = ev.data;
      ev.done = true;
      cue(race, 'crash');
      leave(race, 'rock', x, z);
      for (const w of live) if (!w.finished) { if (near(w, x, z, METEOR.wide)) flatten(race, w, 5, true); else if (near(w, x, z, METEOR.blast)) blast(race, w, x, z, 9); }
    } },

  // Hats of all sorts come down, and lie about till somebody gets under one. A hat takes the next knock for its worm, and
  // there's no rule against wearing several. (hats: x, z, when it lands, which sort.)
  { key: 'hats', name: 'RAINING HATS', banner: 'RAINING HATS!',
    begin(race, ev) { ev.len = 11; ev.hats = []; ev.nextHat = 0.2; },
    step(race, ev, dt, live) {
      const rng = race.rng, tr = race.track, up = live.filter((w) => !w.finished);
      ev.nextHat -= dt;
      if (ev.nextHat <= 0 && up.length && ev.t < ev.len - HAT_FALL - 0.2) {
        ev.nextHat = 0.24;
        const w = rng.pick(up), p = pointAt(tr, w.s + rng.range(1, 17), rng.range(-0.85, 0.85) * tr.hw);
        ev.hats.push({ x: p.x, z: p.z, t: ev.t + HAT_FALL, n: Math.floor(rng() * HATS.sorts) });
      }
      for (const h of ev.hats) if (ev.t >= h.t) leave(race, 'hat', h.x, h.z, { n: h.n, life: 16 });
      ev.hats = ev.hats.filter((h) => ev.t < h.t);
    },
    send: (ev) => ev.hats.flatMap((h) => [h.x, h.z, h.t, h.n]), show(ev, n) { ev.hats = []; for (let i = 0; i + 3 < n.length; i += 4) ev.hats.push({ x: n[i], z: n[i + 1], t: n[i + 2], n: n[i + 3] }); } },

  // Everyone's hung from a balloon, and drifts up the road at a pace of its own till, some time or other, the balloon pops.
  { key: 'balloons', name: 'BALLOONS', banner: 'UP, UP AND AWAY!',
    begin(race, ev, { live }) {
      ev.len = 8.5;
      for (const w of live) if (grounded(w)) { const secs = race.rng.range(3, 7.8); fly(race, w, secs * race.rng.range(1.5, 9.5), { secs, high: race.rng.range(3, 5.5), lat: 0.75, dazed: 0.4, float: true }); }
    } },

  // A mirror ball comes down, and the road lights up. Nobody can move but on the beat, and then everybody does, together;
  // and whoever the spotlight's on is a star. (data: who that is.)
  { key: 'disco', name: 'DISCO', banner: 'DISCO!', dark: true,
    begin(race, ev) { ev.len = 13; ev.data = [-1]; },
    step(race, ev, dt, live) {
      const up = live.filter((w) => !w.finished), at = ev.t % BEAT;
      if (up.length && Math.floor(ev.t / (BEAT * 4)) !== Math.floor((ev.t - dt) / (BEAT * 4))) {
        const others = up.filter((o) => o.idx !== ev.data[0]), w = race.rng.pick(others.length ? others : up);
        ev.data = [w.idx]; w.star = Math.max(w.star, BEAT * 4 - 0.1); cue(race, 'spot', w);
      }
      for (const w of up) { w.groove = 0.3; if (!w.spasm && at > 0.09) w.rest = Math.max(w.rest, BEAT - at); }
    },
    chosen: (race, ev) => (ev.data && ev.data[0] >= 0 ? ev.data : []) },

  // A whole year of weather, a few seconds of each.
  { key: 'seasons', name: 'FOUR SEASONS', banner: 'FOUR SEASONS!', parts: ['rain', 'heat', 'wind', 'frost'], each: 4.6 },
];

// What rain does to a worm this step: carries it along, and a worm held against the wall by the water
// is, every so often, washed clean over it. Returns whether that happened.
export function wash(race, w, dt) {
  if (!w.wash || w.finished || w.mut[GENE.gills] || w.mut[GENE.lead] || w.brolly > 0) return false; // (gills: it's at home in the wet)
  w.x += w.wash.x * dt; w.z += w.wash.z * dt;
  const loc = locate(race.track, w.x, w.z, w.hint), out = (w.wash.x * loc.tz - w.wash.z * loc.tx) * Math.sign(loc.lat);
  return Math.abs(loc.lat) > race.track.hw + 0.3 && out > 1 && race.rng() < 0.9 * dt;
}
