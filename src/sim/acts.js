// What can be done to a worm, whoever's doing it: an item, a random event, or another worm.
// Everything here says what happened in race.events, for the sounds, the pictures and the guests in an online race.
import { locate, pointAt } from './track.js';
import { makeWorm } from './worm.js';
import { makeAi } from './ai.js';
import { GENE, airOf } from './genes/index.js';

export const MAX_WORMS = 16; // the most a race can grow to, with pieces, clones and strangers

// Still in the race; on the ground; and both, so out on the road where something can happen to it.
export const racing = (race) => race.worms.filter((w) => !w.out && !w.finished);
export const grounded = (w) => !(w.fall > 0) && !(w.lift > 0);
export const onRoad = (w) => !w.out && !w.finished && grounded(w);
// The one in front of a list of worms, and the one at the back.
export const leader = (live) => live.reduce((a, b) => (!a || b.prog > a.prog ? b : a), null);
export const last = (live) => live.reduce((a, b) => (!a || b.prog < a.prog ? b : a), null);
export const near = (w, x, z, r) => (w.x - x) ** 2 + (w.z - z) ** 2 < r * r;

// A worm in a bubble is spared the next bad thing, and the bubble bursts. Returns whether that happened.
// (It's spared for a moment after, too: whatever burst it is usually still touching the worm.)
export function popped(race, w) {
  if (w.spared > 0) return true;
  if (!(w.shield > 0)) return false;
  w.shield = 0; w.spared = 1.2;
  race.events.push({ type: 'pop', idx: w.idx });
  return true;
}

// Knocks a worm silly for a while. A worm with a star shrugs it off. Returns whether it landed.
export function stun(race, w, secs) {
  if (w.star > 0 || w.giant > 0 || w.out || w.fall > 0) return false;
  if (popped(race, w)) return false;
  w.stun = Math.max(w.stun, secs); w.spasm = null; w.queued = null;
  race.events.push({ type: 'hit', idx: w.idx });
  return true;
}

// Two worms change places, lap and all. (Whatever was carrying either of them somewhere else lets go.)
export function swapPlaces(race, a, b) {
  for (const k of ['x', 'z', 's', 'hint', 'prog', 'lap', 'undone']) { const t = a[k]; a[k] = b[k]; b[k] = t; }
  for (const w of [a, b]) Object.assign(w, { spasm: null, queued: null, slide: null, tow: null, flight: null, lift: 0 });
  race.events.push({ type: 'swap', idx: a.idx, other: b.idx });
}

// Every worm joined to this one by chains, however many links away, itself included (and still in the race).
export function chainGang(race, w) {
  const seen = [w];
  for (let k = 0; k < seen.length; k++) for (const i of seen[k].chains) { const o = race.worms[i]; if (o && !o.out && !o.finished && !seen.includes(o)) seen.push(o); }
  return seen;
}

// ---- going somewhere through the air
// Takes a worm `by` metres on up the road (or back down it), through the air, to come down nearer the middle.
//   secs   how long it takes
//   high   how high it gets (0: it goes along the ground, or under it)
//   lat    how far across the road it comes down, beside where it was (0: right in the middle)
//   dazed  how long it's stunned for when it lands
//   light  true if low gravity takes it twice as far and three times as high
// (Wings make short work of being in the air.)
export function fly(race, w, by, { secs, high = 0, lat = 0, dazed = 0, light = false }) {
  const here = locate(race.track, w.x, w.z, w.hint), low = light && race.weather.type === 'lowgrav';
  w.flight = { t: 0, secs: secs * (low ? 1.8 : 1), high: high * (low ? 3 : 1), by: by * (low ? 2 : 1), s: here.s, lat: here.lat, to: lat, dazed };
  w.lift = 0.01; w.spasm = null; w.queued = null;
}
export function stepFlights(race, dt) {
  for (const w of race.worms) {
    const f = w.flight;
    if (!f) continue;
    f.t += dt * airOf(w.mut);
    const u = Math.min(1, f.t / f.secs), p = pointAt(race.track, f.s + f.by * u, f.lat * (1 - (1 - f.to) * u));
    w.x = p.x; w.z = p.z; w.lift = u < 1 ? 0.01 + f.high * Math.sin(Math.PI * u) : 0;
    if (f.dazed) w.stun = Math.max(w.stun, 0.3);
    if (u >= 1) { w.flight = null; if (f.dazed) w.stun = f.dazed; }
  }
}
// Throws a worm to another place along the road, head over heels.
export function fling(race, w, by) {
  fly(race, w, by, { secs: 1.6, high: 6.5, dazed: 0.5 });
  race.events.push({ type: 'twirl', idx: w.idx });
}

// Leaves something on the road (things/): what sort, where, and whatever else that sort needs. Returns it.
export function leave(race, type, x, z, more) {
  const t = { id: (race.left = (race.left || 0) + 1), type, x, z, vx: 0, vz: 0, owner: -1, grace: 0, life: Infinity, ...more };
  race.things.push(t);
  return t;
}

// ---- falling, dying and being bitten
// How long a worm is gone: one that fell drops out of sight (DROP_PART) and is then lowered back onto the road by a hand;
// one that baked lies where it died while a hand pours a jug of water over it.
export const FALL_TIME = 1.6, DEAD_TIME = 2.6, DROP_PART = 0.6;
// A worm that went over a wall hasn't fallen anywhere: it lies on its back on the far side (LIE_PART) until the hand
// picks it up and carries it back.
export const OUT_TIME = 2.4, LIE_PART = 0.9;
// A worm the wolf has bitten lies where it fell, in its own blood, for BITE_LIE seconds; then the hand comes, sticks a
// plaster on it (which takes PLASTER_PART) and pats it better. (The hand's times count from when it sets out.)
export const BITE_LIE = 2, BITE_TIME = 5, PLASTER_PART = 0.8, PAT_END = 2.4;
// Seconds a worm is away at the nest when it isn't eaten there.
export const NEST_TIME = 6.2;
// Where a worm being carried back is, u of the way through the carry (0 to 1): from where it lay to the middle of the road,
// lifted up and over. Returns [x, z, height of its head].
export function carried(from, to, u) {
  const k = u * u * (3 - 2 * u);
  return [from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, 0.5 + 2.9 * Math.min(1, u * 5) + 4.5 * Math.sin(Math.PI * u)];
}
// Sends a worm off the road, or kills it. Either way it's out of things for a moment, then back.
export function drop(race, w, why) {
  if (w.fall > 0 || w.out) return;
  w.dead = why === 'die'; w.bit = why === 'bitten';
  w.pit = !w.dead && !w.bit && !!race.track.def.open; // (only a road with no walls has anything to fall into)
  w.fall = w.dead ? DEAD_TIME : w.bit ? BITE_TIME : w.pit ? FALL_TIME : OUT_TIME;
  Object.assign(w, { spasm: null, queued: null, stun: 0, tow: null, hosed: null, slide: null }); // (whatever was moving it about lets go)
  race.events.push({ type: why, idx: w.idx });
}

// ---- more worms
// Which lap a worm that far along is on.
export const lapAt = (race, prog) => Math.max(1, Math.min(race.laps, Math.floor(prog / race.track.length) + 1));
// How far it is from one place on the lap to another, the short way round (so it can be behind: less than nothing).
export function along(track, from, to) {
  let ds = to - from;
  if (ds > track.length / 2) ds -= track.length; else if (ds < -track.length / 2) ds += track.length;
  return ds;
}

// Cuts a worm in two: it becomes the front half, and a new worm, a copy of it in every way that matters, the back.
// (The back is nobody's to drive, whoever had the worm: the computer takes it, and it races for itself.)
// (Half a worm cut again makes two quarters, and so on down.)
export const canCut = (race, w) => w.cuts < 7 && race.worms.length < MAX_WORMS;
export function cutWorm(race, w) {
  w.cuts++;
  // (What was happening to it, a bubble or a magnet or an egg, stays with the front.)
  const l = locate(race.track, w.x, w.z, w.hint), t = makeWorm(race.worms.length, w.char, false, w.x, w.z);
  for (const k of ['look', 'aim', 's', 'hint', 'prog', 'lap', 'rank', 'heat', 'hurts', 'cuts', 'evil', 'root', 'glam']) t[k] = w[k];
  Object.assign(t, { ai: makeAi(race.rng), pid: w.pid + String(w.cuts), from: w.idx, mut: w.mut.slice() });
  // What it was wearing is shared out: the chains, the letter and the plasters, in that order, the front
  // piece taking the first half of them and the back piece the rest. The money it has at that moment is split evenly.
  const things = [...w.chains.map((i) => 'chain' + i), ...(w.scarlet ? ['letter'] : []), ...Array(w.patch).fill('plaster')];
  const back = things.slice(Math.ceil(things.length / 2));
  t.scarlet = back.includes('letter'); t.patch = back.filter((k) => k === 'plaster').length;
  if (t.scarlet) w.scarlet = false;
  w.patch -= t.patch;
  for (const k of back) if (k.startsWith('chain')) { const mate = race.worms[+k.slice(5)]; t.chains.push(mate.idx); mate.chains = mate.chains.map((i) => (i === w.idx ? t.idx : i)); w.chains = w.chains.filter((i) => i !== mate.idx); }
  t.money = w.money / 2; w.money = t.money; // (down the middle, to the cent)
  // (Regeneration: the piece cut off grows straight back to a whole worm.)
  if (w.mut[GENE.regen]) t.cuts = 0;
  w.x += l.tx * 0.9; w.z += l.tz * 0.9; t.x -= l.tx * 1.1; t.z -= l.tz * 1.1;
  w.stun = t.stun = 0.9; w.hurts++; t.hurts++;
  race.worms.push(t);
  race.events.push({ type: 'cut', idx: w.idx, twin: t.idx });
}
