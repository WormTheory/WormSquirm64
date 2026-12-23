// Random events: the weather, the light and the air. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { stun, drop, fling, onRoad, near, leader } from '../acts.js';

const WEATHER_FOR = [9, 13]; // how long rain (which floods the road as it goes on) or a heatwave lasts
export const HAIL = { fall: 1.1, every: 0.22, reach: 1.8, high: 20 }; // seconds a stone takes to land, seconds between stones, how near it must land, how high it starts
const TWIST = { len: 12, speed: 9, reach: 3 };

export default [
  // Washes every worm about in a direction of its own, sometimes clean off the road.
  { key: 'rain', name: 'RAIN', banner: 'RAIN AND FLOOD!',
    begin(race, ev) { ev.len = race.rng.range(...WEATHER_FOR); for (const w of race.worms) w.wash = null; },
    step(race, ev, dt, live) {
      const rng = race.rng;
      for (const w of live) if (!w.wash || (w.wash.t -= dt) <= 0) { const a = rng.range(0, Math.PI * 2), v = rng.range(1.5, 5); w.wash = { x: Math.cos(a) * v, z: Math.sin(a) * v, t: rng.range(0.8, 2) }; }
    },
    end(race) { for (const w of race.worms) w.wash = null; } },

  // Bakes the worms: each takes damage at its own random rate, slowing as it does, and some die and are brought round.
  { key: 'heat', name: 'HEATWAVE', banner: 'HEATWAVE!',
    begin(race, ev) { ev.len = race.rng.range(...WEATHER_FOR); for (const w of race.worms) w.bake = race.rng.range(0.15, 1.1); }, // (bake: hurts a second, on average)
    step(race, ev, dt, live) {
      const rng = race.rng;
      for (const w of live) {
        if (w.bake === undefined) w.bake = rng.range(0.15, 1.1); // (one that's joined the race since)
        if (w.star > 0 || w.finished || w.mut[GENE.photo] || w.brolly > 0 || rng() >= w.bake * dt) continue; // (photosynthesis: it likes the sun)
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
        if (w.mut[GENE.sticky]) { w.slide = null; continue; } // (too sticky to slide)
        if (w.wasSpasm && !w.spasm && !(w.stun > 0)) { const v = (w.wasSpasm.dist / w.wasSpasm.dur) * 0.5; w.slide = { x: w.wasSpasm.dx * v, z: w.wasSpasm.dz * v }; }
        w.wasSpasm = w.spasm;
        if (w.slide) { w.x += w.slide.x * dt; w.z += w.slide.z * dt; const k = Math.exp(-1.7 * dt); w.slide.x *= k; w.slide.z *= k; }
      }
    },
    end(race) { for (const w of race.worms) { w.slide = null; w.wasSpasm = null; } } },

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
        for (const w of live) if (!w.finished && !(w.brolly > 0) && near(w, h.x, h.z, HAIL.reach)) stun(race, w, 1.2);
      }
      ev.hail = ev.hail.filter((h) => ev.t < h.t + 0.25);
    },
    send: (ev) => ev.hail.flatMap((h) => [h.x, h.z, h.t]), show(ev, n) { ev.hail = []; for (let i = 0; i + 2 < n.length; i += 3) ev.hail.push({ x: n[i], z: n[i + 1], t: n[i + 2] }); } },

  // Fog hides the road, the map and the names; night puts the lights out; and in low gravity whatever goes up takes its time.
  { key: 'fog', name: 'FOG', banner: 'FOG!', begin(race, ev) { ev.len = race.rng.range(10, 13); } },
  { key: 'night', name: 'NIGHT', banner: 'NIGHT!', begin(race, ev) { ev.len = race.rng.range(10, 13); } },
  { key: 'lowgrav', name: 'LOW GRAVITY', banner: 'LOW GRAVITY!', begin(race, ev) { ev.len = race.rng.range(10, 13); } },

  // A gale: everyone's blown the same way, and wings are a sail. (data: which way.)
  { key: 'wind', name: 'WIND', banner: 'WIND!',
    begin(race, ev) { const a = race.rng.range(0, Math.PI * 2); ev.data = [Math.cos(a), Math.sin(a)]; ev.len = 10; },
    step(race, ev, dt, live) {
      for (const w of live) if (onRoad(w) && !(w.star > 0)) { const f = 3.2 * (1 + 0.6 * w.mut[GENE.wings]); w.x += ev.data[0] * f * dt; w.z += ev.data[1] * f * dt; }
    } },
];

// What rain does to a worm this step: carries it along, and a worm held against the wall by the water
// is, every so often, washed clean over it. Returns whether that happened.
export function wash(race, w, dt) {
  if (!w.wash || w.finished || w.mut[GENE.gills] || w.brolly > 0) return false; // (gills: it's at home in the wet)
  w.x += w.wash.x * dt; w.z += w.wash.z * dt;
  const loc = locate(race.track, w.x, w.z, w.hint), out = (w.wash.x * loc.tz - w.wash.z * loc.tx) * Math.sign(loc.lat);
  return Math.abs(loc.lat) > race.track.hw + 0.3 && out > 1 && race.rng() < 0.9 * dt;
}
