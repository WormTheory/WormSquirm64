// What the tests of the rules are made with: a small race, ways to put things in it and run it on, and somewhere to say
// how it went. (rulestest.mjs, deedstest.mjs)
import { Race, STEP } from '../src/sim/race.js';
import { TRACKS, locate, pointAt } from '../src/sim/track.js';
import { begin } from '../src/sim/events/index.js';
import { give, ITEMS } from '../src/sim/items/index.js';

let failed = 0;
export const check = (name, ok, more = '') => { if (!ok) failed++; console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok || more === '' ? '' : '  (' + more + ')')); };
export function done() { console.log(failed ? `${failed} failed` : 'all good'); process.exit(failed ? 1 : 0); }
export const WORMBOW = TRACKS.findIndex((t) => t.open);
// A race under way, with worms that stay where they're put (or, with ai, that race). gap: how far apart they are along the road.
export function make(n, { track = 0, seed = 7, ai = false, gap = 6, racers, events = false } = {}) {
  const r = new Race({ trackDef: TRACKS[track], seed, racers: racers || Array.from({ length: n }, (_, char) => ({ char, human: false })), events });
  r.clock = 0; r.state = 'racing'; r.weather.next = Infinity;
  if (!ai) r.worms.forEach((w, i) => { w.ai = null; put(r, w, 20 + (n - i) * gap); });
  r.step(STEP);
  return r;
}
export function put(r, w, s, lat = 0) { const p = pointAt(r.track, s, lat); Object.assign(w, { x: p.x, z: p.z, s: locate(r.track, p.x, p.z, -1).s, prog: s, hint: -1 }); w.look = Math.atan2(p.tx, p.tz); }
export function run(r, secs, each) { const seen = []; for (let i = 0; i < Math.round(secs / STEP); i++) { r.step(STEP); seen.push(...r.events); r.events.length = 0; if (each) each(r); } return seen; }
export const start = (r, kind, target) => { begin(r, r.weather, kind, target); return r.weather.type; };
export const item = (r, w, key) => give(r, w, ITEMS.indexOf(key));
// How far a worm's progress is from agreeing with where it is on the road.
export const outBy = (r, w) => { const L = r.track.length, d = w.prog - locate(r.track, w.x, w.z, -1).s; return Math.abs(d - Math.round(d / L) * L); };
export const has = (list, type) => list.some((e) => e.type === type);
