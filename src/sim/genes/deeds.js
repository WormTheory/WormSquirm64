// What some mutations have a worm do, by the mutation's key. (list.js says what every one of them does. These are the
// ones that take some doing.) An entry can have:
//   often, deed(race, w, c)       done every so many seconds, at random between two numbers, while it's out on the road
//   touch(race, w, o, c), again   what happens to o when they run into each other; and it doesn't again for that many seconds
//   harm    true if a touch is something that a star, a bubble or a hat saves the other worm from
//   lunge(race, w, c)             done each time it lunges
//   step(race, w, dt, c)          done all the time
// c has: n, how many of the mutation it has; here, where it is on the road (acts.js, whereabouts); and round(r), everybody else
// who's out on the road within that many metres of it.
// A deed or a touch reports itself afterwards (unless it returns false), for the noise and the picture that go with it: see did
// in acts.js, which a lunge or a step has to call for itself.
import { locate } from '../track.js';
import { GENE, addGene, anyGene } from './index.js';
import { THING } from '../things/index.js';
import { stopped } from '../states.js';
import { stun, shove, struck, popped, wear, fly, leave, did, near, onRoad, onward, whereabouts } from '../acts.js';

// The way from one worm to another, one long.
const way = (w, o) => { const dx = o.x - w.x, dz = o.z - w.z, d = Math.hypot(dx, dz); return d > 1e-3 ? [dx / d, dz / d, d] : [1, 0, 0]; };
const push = (w, o, speed, rough) => { const [dx, dz] = way(w, o); return shove(o, dx, dz, speed, rough); };
// Leaves something on the road, that far behind it.
const behind = (race, w, c, type, back, more) => leave(race, type, w.x - c.here.tx * back, w.z - c.here.tz * back, { owner: w.idx, ...more });
// The good things a worm can have that light fingers can take.
const GOODS = ['star', 'giant', 'boost', 'shield', 'mirror', 'brolly'];
const REACH = 2.3; // how far a boxing glove does

export const DEEDS = {
  // A little of the glue comes off it, now and then.
  sticky: { lunge(race, w) { if (race.rng() < 0.3) leave(race, 'glue', w.x, w.z, { owner: w.idx, grace: 3, life: 3.5 }); } },
  electric: { often: [4, 8], deed(race, w, c) {
    for (const o of c.round(w.wet ? 7 : 3.2 + 0.6 * c.n)) { const hit = struck(race, o); if (hit) stun(race, hit, 0.9); }
    if (w.wet) stun(race, w, 0.9);
  } },
  stink: { step(race, w, dt, c) {
    for (const o of c.round(3.8)) {
      if (o.mut[GENE.stink] || o.mut[GENE.lead] || o.star > 0) continue;
      const [dx, dz, d] = way(w, o), v = 2.6 * (1 - d / 4.4) * dt;
      o.x += dx * v; o.z += dz * v;
    }
  } },
  sleepy: { often: [7, 12],
    deed(race, w) { w.asleep = 1.7; w.spasm = w.queued = null; w.napping = true; },
    step(race, w) { if (w.napping && !(w.asleep > 0)) { w.napping = false; w.boost = Math.max(w.boost, 2.5); } } },
  gold: { often: [4, 7], deed(race, w, c) { behind(race, w, c, 'cash', 2.4, { n: 0, grace: 3, life: 25 }); } },
  radio: { again: 5, harm: true, touch(race, w, o) {
    if (o.mut[GENE.radio]) return false;
    let gene;
    do gene = anyGene(race.rng); while (gene === GENE.radio);
    addGene(o.mut, gene); o.hurts++;
    race.events.push({ type: 'mutation', idx: o.idx, gene });
  } },
  vampire: { again: 4, harm: true, touch(race, w, o) { o.pale = 3; o.boost = 0; o.hurts++; w.boost = Math.max(w.boost, 1.8); } },
  shrooms: { often: [4, 8], deed(race, w, c) { behind(race, w, c, 'shroom', 2.4, { grace: 6, life: 30 }); } },
  puffer: { again: 4, touch(race, w) { w.puffed = 2.2; }, step(race, w, dt, c) { if (w.puffed > 0) for (const o of c.round(2.1)) if (!o.slide && stun(race, o, 0.35)) push(w, o, 8); } },
  gas: { often: [6, 10], deed(race, w, c) {
    behind(race, w, c, 'cloud', 1.5, { grace: 3, life: 3.5 });
    fly(race, w, (4 + c.n) * onward(race), { secs: 0.55, high: 1.1, lat: 1 });
  } },
  peacock: { often: [7, 11], deed(race, w, c) { w.fanned = 2.6; for (const o of c.round(10)) if (o.prog < w.prog && !(o.star > 0)) { o.awed = 1.4; o.spasm = null; } } },
  frosty: { often: [2.5, 4.5], again: 4, harm: true,
    deed(race, w, c) { behind(race, w, c, 'ice', 2.6, { grace: 99, life: 9 }); return false; }, // (not a sound)
    touch(race, w, o) { if (o.mut[GENE.frosty]) return false; o.frozen = 1.1; o.spasm = o.queued = null; } },
  // (Lit, unless it's got wet lately. An umbrella keeps it going.)
  candle: { step(race, w) {
    if ((w.wet && !(w.brolly > 0)) || w.suds > 0 || w.soaked > 0 || w.frozen > 0) { if (!(w.snuffed > 0)) did(race, w, 'candle'); w.snuffed = 4; }
    w.lit = !(w.snuffed > 0);
  } },
  gloves: { step(race, w, dt, c) {
    if ((w.due.gloves = (w.due.gloves || 0) - dt) > 0 || stopped(w)) return;
    const o = c.round(REACH).find((q) => !(q.star > 0) && !(q.giant > 0));
    if (!o) return;
    w.due.gloves = 2.6 / c.n; w.punch = 0.4; did(race, w, 'gloves');
    if (stun(race, o, 0.5)) push(w, o, 11, true);
  } },
  // Whatever's lying loose just in front of it goes off to whichever side it's nearer.
  tache: { step(race, w, dt, { here }) {
    const x = w.x + here.tx * 2, z = w.z + here.tz * 2;
    for (const t of race.things) {
      if (!THING[t.type] || !THING[t.type].loose || !near(t, x, z, 2.6)) continue;
      const l = locate(race.track, t.x, t.z, here.i), side = (t.x - w.x) * here.tz - (t.z - w.z) * here.tx >= 0 ? 1 : -1;
      if (Math.abs(l.lat) > race.track.hw - 0.4 && l.lat * side * onward(race) > 0) continue; // (as far as it'll go)
      t.x += here.tz * side * 9 * dt; t.z -= here.tx * side * 9 * dt;
      if (!t.swept) { t.swept = true; did(race, w, 'tache'); }
    }
  } },
  wheels: { step(race, w) { const sp = w.ended; if (sp && !w.mut[GENE.lead]) { const v = (sp.dist / sp.dur) * 0.2; w.slide = { x: sp.dx * v, z: sp.dz * v, fades: 1.1 }; } } },
  jelly: { again: 0.8,
    touch(race, w, o) { push(o, w, 4); return push(w, o, 7); },
    step(race, w) { if (w.sprung && !(w.flat > 0)) { w.sprung = false; fly(race, w, 6 * onward(race), { secs: 0.8, high: 3.6, lat: 0.7 }); did(race, w, 'jelly'); } } },
  // The best of whatever it's got: failing that its hat, and failing that up to a dollar.
  thief: { again: 1.5, touch(race, w, o) {
    const k = GOODS.find((g) => o[g] > 0);
    if (k) { w[k] = Math.max(w[k], o[k]); o[k] = 0; }
    else if (o.hats > 0 && wear(race, w, (o.hats % 10) - 1)) o.hats = Math.floor(o.hats / 10);
    else { const sum = Math.min(1, o.money); if (!sum) return false; o.money -= sum; w.money += sum; }
    o.hurts++;
  } },
};
const LIST = Object.entries(DEEDS).map(([key, d]) => ({ key, i: GENE[key], ...d })), TOUCHES = LIST.filter((d) => d.touch), LUNGES = LIST.filter((d) => d.lunge);
const about = (race, w, d) => ({ n: w.mut[d.i], here: whereabouts(race, w), round: (r) => race.worms.filter((o) => o !== w && onRoad(o) && near(o, w.x, w.z, r)) });

export function stepDeeds(race, dt) {
  for (const w of race.worms) for (const d of LIST) {
    if (!w.mut[d.i] || !onRoad(w)) continue;
    if (d.step) d.step(race, w, dt, about(race, w, d));
    if (!d.often || stopped(w) || !onRoad(w)) continue;
    // (More of a mutation doesn't do it more often, but each says for itself what more of it comes to.)
    if (w.due[d.key] === undefined) w.due[d.key] = race.rng.range(...d.often);
    if ((w.due[d.key] -= dt) > 0) continue;
    w.due[d.key] = race.rng.range(...d.often);
    if (d.deed(race, w, about(race, w, d)) !== false) did(race, w, d.key);
  }
}
// It's run into another worm, or been run into by one. (Called for as long as they're touching, for each of the two.)
export function touched(race, w, o) {
  for (const d of TOUCHES) {
    if (!w.mut[d.i] || race.clock < (w.due['touch ' + d.key] || -9)) continue;
    if (d.harm && (o.star > 0 || o.giant > 0 || popped(race, o))) continue;
    if (d.touch(race, w, o, about(race, w, d)) === false) continue;
    w.due['touch ' + d.key] = race.clock + d.again;
    did(race, w, d.key);
  }
}
export function lunged(race, w) { for (const d of LUNGES) if (w.mut[d.i]) d.lunge(race, w, about(race, w, d)); }
