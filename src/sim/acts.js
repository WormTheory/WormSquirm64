// What can be done to a worm, whoever's doing it: an item, a random event, or another worm.
// Everything here says what happened in race.events, for the sounds, the pictures and the guests in an online race.
import { locate, pointAt } from './track.js';
import { makeWorm } from './worm.js';
import { makeAi } from './ai.js';
import { GENE, airOf } from './genes/index.js';
import { HATS } from './states.js';
import { THING } from './things/index.js';

export const MAX_WORMS = 16; // the most a race can grow to, with pieces, clones and strangers

// Still in the race; on the ground; and both, so out on the road where something can happen to it.
export const racing = (race) => race.worms.filter((w) => !w.out && !w.finished);
export const grounded = (w) => !(w.fall > 0) && !(w.lift > 0);
export const onRoad = (w) => !w.out && !w.finished && grounded(w);
// The one in front of a list of worms, and the one at the back.
export const leader = (live) => live.reduce((a, b) => (!a || b.prog > a.prog ? b : a), null);
export const last = (live) => live.reduce((a, b) => (!a || b.prog < a.prog ? b : a), null);
export const near = (w, x, z, r) => (w.x - x) ** 2 + (w.z - z) ** 2 < r * r;
// Which way is on: 1, up the road, or -1 while Reverse is on.
export const onward = (race) => (race.weather.type === 'reverse' ? -1 : 1);
// Where a worm is on the road (track.js, locate), but pointing whichever way is on.
export function whereabouts(race, w) { const l = locate(race.track, w.x, w.z, w.hint); return onward(race) < 0 ? { ...l, tx: -l.tx, tz: -l.tz } : l; }
// Whether nobody would know it was there.
export const hidden = (w) => w.boxed > 0 || w.mut[GENE.unseen] > 0;

// A worm in a bubble is spared the next bad thing, and the bubble bursts; so is one in a hat, and the hat's knocked off.
// Returns whether that happened. (It's spared for a moment after, too: whatever it was is usually still touching the worm.)
export function popped(race, w) {
  if (w.spared > 0) return true;
  if (!(w.shield > 0) && !(w.hats > 0)) return false;
  if (w.shield > 0) w.shield = 0; else w.hats = Math.floor(w.hats / 10); // (the top one)
  w.spared = 1.2;
  race.events.push({ type: 'pop', idx: w.idx });
  return true;
}
// Puts another hat on a worm, on top of any it has (states.js says how they're counted). Returns whether there was room.
export function wear(race, w, hat) {
  if (w.hats >= 10 ** (HATS.most - 1)) return false;
  w.hats = w.hats * 10 + 1 + (hat % HATS.sorts);
  race.events.push({ type: 'wear', idx: w.idx });
  return true;
}
// Whether something that's just taken hold of a worm finds it hasn't: it's too slippery, or all there is in its
// hand is a tail that's come off. (The worm's a moment clear of it before it can be got hold of again.)
export function slipped(race, w) {
  if (w.suds > 0) { race.events.push({ type: 'slip', idx: w.idx }); return true; }
  if (!w.mut[GENE.tail]) return false;
  if (w.docked > 0) return w.docked > DOCKED - 1.5;
  const l = locate(race.track, w.x, w.z, w.hint);
  w.docked = DOCKED;
  leave(race, 'tail', w.x - l.tx * 3.5, w.z - l.tz * 3.5, { owner: w.idx, grace: 2, life: 7 });
  did(race, w, 'tail');
  return true;
}
const DOCKED = 14; // seconds it takes a tail to grow back
// Says that one of a worm's mutations has just done what it does: the noise and the picture that go with it are in
// sound/genes.js and looks/genes/.
export function did(race, w, key) { race.events.push({ type: 'deed', idx: w.idx, gene: GENE[key] }); }
// Says that something an item has left going has just done something: the noise and the picture that go with it are in
// sound/items.js and looks/items.js, by the name of it. w: the worm it was done to, or by; at: where, if it wasn't to a worm.
export function gadget(race, what, w, at) { race.events.push({ type: 'gadget', what, ...(w ? { idx: w.idx } : {}), ...(at ? { x: Math.round(at.x * 100) / 100, z: Math.round(at.z * 100) / 100 } : {}) }); }
// Who lightning that's hit a worm really hits. (Or hail, or anything else that would bounce.) Mirror scales send it on
// to whoever's nearest; there may be nobody.
export function struck(race, w) {
  if (!w.mut[GENE.scales]) return w;
  did(race, w, 'scales');
  const far = (o) => (o.x - w.x) ** 2 + (o.z - w.z) ** 2;
  return race.worms.filter((o) => onRoad(o) && !o.mut[GENE.scales]).sort((a, b) => far(a) - far(b))[0] || null;
}
// Sends a worm skidding off that way (a direction, one long) at a speed. rough: hard enough to put it over the wall, if there's
// one in the way. (Nothing shifts a worm made of lead.)
export function shove(w, dx, dz, speed, rough = false) {
  if (w.mut[GENE.lead] || w.star > 0) return false;
  w.slide = { x: dx * speed, z: dz * speed, fades: 3, rough };
  return true;
}
// Says that something's happened that only the event that's on knows about: whatever noise that event has for it is made
// (looks/events, cues). w: the worm it happened to, if it was one worm.
export function cue(race, what, w) { race.events.push({ type: 'cue', kind: race.weather.type, what, ...(w ? { idx: w.idx } : {}) }); }
// Says a worm's been hurt, or had something done to it, and in what way: it flashes red.
export function hurt(race, w, type) { w.hurts++; race.events.push({ type, idx: w.idx }); }

// Knocks a worm silly for a while. A worm with a star shrugs it off. Returns whether it landed.
export function stun(race, w, secs) {
  if (w.star > 0 || w.giant > 0 || w.out || w.fall > 0) return false;
  if (popped(race, w)) return false;
  w.stun = Math.max(w.stun, secs); w.spasm = null; w.queued = null;
  race.events.push({ type: 'hit', idx: w.idx });
  return true;
}

// Flattens a worm for a while. A shell takes the weight, and a star or being a giant is enough to stop most things, but
// not something heavy. Returns whether it worked.
export function flatten(race, w, secs, heavy) {
  if (w.out || w.finished || w.fall > 0 || w.mut[GENE.shell] || (!heavy && (w.star > 0 || w.giant > 0)) || popped(race, w)) return false;
  // (Glass breaks. Jelly springs back, almost at once: genes/deeds.js.)
  if (w.mut[GENE.glass] && canCut(race, w)) { did(race, w, 'glass'); cutWorm(race, w); return true; }
  if (w.mut[GENE.jelly]) { secs = 0.4; w.sprung = true; }
  w.flat = Math.max(w.flat, secs); w.spasm = null; w.queued = null;
  if (heavy) w.star = 0;
  race.events.push({ type: 'squash', idx: w.idx });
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
//   lat    how far across the road it comes down, beside where it was (0: right in the middle); or side, just where across
//   from   how high it is to begin with, if it's being dropped
//   dazed  how long it's stunned for when it lands
//   light  true if low gravity takes it twice as far and three times as high
//   level  true if it goes straight up, along, and down all at once at the end
//   float  true if it does that hanging from a balloon, till the balloon pops
// (Wings make short work of being in the air, unless it's on a balloon.)
export function fly(race, w, by, { secs, high = 0, lat = 0, side, from = 0, dazed = 0, light = false, float = false, level = float }) {
  const here = locate(race.track, w.x, w.z, w.hint), low = light && race.weather.type === 'lowgrav';
  w.flight = { t: 0, secs: secs * (low ? 1.8 : 1), high: high * (low ? 3 : 1), by: by * (low ? 2 : 1), s: here.s, lat: here.lat, to: side === undefined ? here.lat * lat : side, from, dazed, float, level };
  Object.assign(w, { lift: 0.01 + from, spasm: null, queued: null, tow: null, soaked: 0, balloon: float ? 1 : 0 });
}
export function stepFlights(race, dt) {
  for (const w of race.worms) {
    const f = w.flight;
    if (!f) { w.balloon = 0; continue; }
    const was = f.t / f.secs;
    f.t += dt * (f.float ? 1 : airOf(w.mut));
    const u = Math.min(1, f.t / f.secs), L = race.track.length, s = (((f.s + f.by * u) % L) + L) % L, p = pointAt(race.track, s, f.lat + (f.to - f.lat) * u);
    if (!f.settled) { shifted(race, w, along(race.track, w.s, s)); w.s = s; } // (its place in the race keeps up with it)
    w.x = p.x; w.z = p.z; w.lift = u < 1 ? 0.01 + f.from * (1 - u * u) + f.high * (f.level ? Math.min(1, u * 5, (1 - u) * 14) : Math.sin(Math.PI * u)) : 0;
    if (f.float && u > 0.93 && was <= 0.93) { w.balloon = 0; race.events.push({ type: 'pop', idx: w.idx }); }
    if (f.dazed) w.stun = Math.max(w.stun, 0.3);
    if (u >= 1) { w.flight = null; if (f.dazed) w.stun = f.dazed; }
  }
}
// Throws a worm to another place along the road, head over heels.
export function fling(race, w, by) {
  if (w.mut[GENE.lead]) return did(race, w, 'lead');
  fly(race, w, by, { secs: 1.6, high: 6.5, dazed: 0.5 });
  race.events.push({ type: 'twirl', idx: w.idx });
}

// Keeps how far a worm's got right when it's been moved along the road other than by going there: ds metres further round the lap.
export function shifted(race, w, ds) { w.s += ds; if (onward(race) < 0) { w.prog -= ds; w.undone -= ds; } else w.prog += ds; }

// Has a worm taken along by something: it's at a place along the road (s, metres round the lap) and across it, that high,
// and its progress is kept right however far it goes. Whatever's taking it says where it is every step, and puts it down
// again by setting its lift to nothing.
export function ride(race, w, s, lat, high = 0.01) {
  const tr = race.track, p = pointAt(tr, s, lat), at = ((s % tr.length) + tr.length) % tr.length;
  shifted(race, w, along(tr, w.s, at));
  Object.assign(w, { x: p.x, z: p.z, s: at, hint: -1, lift: Math.max(0.01, high), hold: 0.1, spasm: null, queued: null, flight: null });
}

// Throws a worm clear of something that's gone off at a place.
export function blast(race, w, x, z, by = 7) {
  if (w.star > 0 || w.giant > 0 || popped(race, w)) return;
  if (w.mut[GENE.lead]) return did(race, w, 'lead');
  const from = locate(race.track, x, z, -1).s, on = along(race.track, from, locate(race.track, w.x, w.z, w.hint).s) >= 0;
  fly(race, w, on ? by : -by, { secs: 0.7, high: 2.6, lat: 1, dazed: 0.6 });
}

// Leaves something on the road (things/): what sort, where, and whatever else that sort needs. Returns it.
export function leave(race, type, x, z, more) {
  const t = { id: (race.left = (race.left || 0) + 1), type, x, z, vx: 0, vz: 0, owner: -1, grace: 0, life: Infinity, ...more };
  race.things.push(t); keepIn(race, t);
  return t;
}
// Puts something back inside the walls (a metre outside the road's edges, where the kerbs end) if it's gone over them, or through them.
export function keepIn(race, t) {
  const tr = race.track, lim = tr.hw + 1 - (THING[t.type].wide || 0.6), l = locate(tr, t.x, t.z, -1);
  if (Math.abs(l.lat) > lim) { const p = pointAt(tr, l.s, Math.sign(l.lat) * lim); t.x = p.x; t.z = p.z; }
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
// Sends a worm off the road, or kills it. Either way it's out of things for a moment, then back. Returns whether it went.
export function drop(race, w, why) {
  if (w.fall > 0 || w.out) return false;
  // (One with a propeller goes straight up again, on a bit, and down in the middle of the road.)
  if (why === 'fall' && w.mut[GENE.prop]) { did(race, w, 'prop'); w.slide = null; fly(race, w, 5 * onward(race), { secs: 1.2, high: 5 }); return false; }
  w.dead = why === 'die'; w.bit = why === 'bitten';
  w.pit = !w.dead && !w.bit && !!race.track.def.open; // (only a road with no walls has anything to fall into)
  w.fall = w.dead ? DEAD_TIME : w.bit ? BITE_TIME : w.pit ? FALL_TIME : OUT_TIME;
  Object.assign(w, { spasm: null, queued: null, stun: 0, tow: null, soaked: 0, slide: null }); // (whatever was moving it about lets go)
  race.events.push({ type: why, idx: w.idx });
  return true;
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
