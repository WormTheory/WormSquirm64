// Random events: things that happen to a race, off and on, unless they're switched off in the options. This file settles
// which comes next and when, starts it, runs it and clears up after it. The events themselves are in the files beside
// this one, one entry each, and nothing else has to know about a new one but the pictures and sounds (looks/events).
//   key       what it's called in the code, in the settings and in messages
//   name      what its switch in the debug options says; banner: the words that come up across the picture
//   odds      how likely it is beside the others (1 if this isn't given)
//   birdy     true if it's to do with the bird: it gets rarer as the worms run out
//   needs     the fewest worms that must still be racing (1 if this isn't given); can(race): anything else that must be so
//   visit     true if it's the hand calling on one worm: it's picked, kept still, and at VISIT.at seconds deed(race, ev, w)
//             is done to it (or missed(ev) if it's not there to be had by then)
//   suits(race, w)  for a visit, which worms it can call on
//   picks(race, w)  for an event that isn't a visit but does single out a worm, which it can be (least: how many there must be)
//   begin(race, ev, { live, pick, want })  starts it: sets ev.len, the seconds it lasts, and puts on ev whatever it needs
//             to remember. It returns false if it can't happen just now, or 'later' to leave it a good while. live: the worms
//             still racing. pick(list): the worm it was foreseen it would single out, if that's in the list, or else any of them.
//             want: that worm's number (or -1)
//   step(race, ev, dt, live)  every sixtieth of a second. live: the worms that aren't in the air, fallen or out (finished ones too)
//   end(race, ev)             when it's over
//   chosen(race, ev)          the numbers of the worms it's singled out, for the red triangles and the watching camera
//   watch(race, dt)           every step of every race, whatever's on, for one that needs to know what's gone before
//   wet, hot, dark  true if worms get wet while it's on, if the sun's beating down on them, or if it's hard to see
//   quick     how many times over the race goes for each step of the clock while it's on
//   rolls     the one item that's in every box while it's on
//   parts     instead of all that, the events it's made of, one after another; each: seconds for each part, if not its own time
// How the other players in an online race are shown it (net/pack.js):
//   ev.data   a list of numbers, which is sent as it is. Or, to keep it some other way:
//   send(ev) returns such a list, and show(ev, numbers) turns it back into whatever the pictures use
//   slides    which of the numbers can be slid from one message to the next: p a place, a an angle, a dot neither
import { birdOdds, weighted } from '../odds.js';
import { GENE } from '../genes/index.js';
import { racing, grounded, stepFlights } from '../acts.js';
import sky from './sky.js';
import hand from './hand.js';
import pairs from './pairs.js';
import beasts from './beasts.js';
import road from './road.js';
import strangers from './strangers.js';
import picture from './picture.js';

export const EVENTS = [...sky, ...hand, ...pairs, ...beasts, ...road, ...strangers, ...picture];
export const EVENT = Object.fromEntries(EVENTS.map((d) => [d.key, d]));
export const eventOn = (race) => EVENT[race.weather.type] || NOTHING; // the entry for whatever's on
const NOTHING = {}, WATCHING = EVENTS.filter((d) => d.watch);
export const EVENT_KINDS = ['none', ...EVENTS.map((d) => d.key)]; // (their places in this list are how they're sent)

// A visit from the hand: seconds for the whole of it, and when in it the deed is done.
export const VISIT = { len: 4, at: 1.7 };
// An event is settled on a moment before it starts, along with the worm it's coming for, if it's that sort. Nothing
// shows yet; it's so that anyone just watching can be looking at the right worm when it happens.
export const OMEN = 1.4;
const GAP = [10, 20]; // quiet seconds between events

// race.weather. freq: how often, 1 (rarely) to 10 (one after another); 5 is a gap of ten to twenty seconds.
// kinds: which events may happen (all of them if not given).
export function makeEvents(race, on, freq = 5, kinds = null) {
  const wait = 5 / Math.max(1, Math.min(10, freq)), may = EVENTS.map((d) => d.key).filter((k) => !kinds || kinds.includes(k));
  return clearEvent({ on, wait, may, t: 0, omen: null, title: null, parts: [], next: on && may.length ? race.rng.range(8, 14) * wait : Infinity });
}
// No event: every trace of the last one gone.
const LASTING = ['on', 'wait', 'may', 't', 'next', 'omen', 'title', 'parts'];
export function clearEvent(ev) {
  for (const k of Object.keys(ev)) if (!LASTING.includes(k)) delete ev[k];
  return Object.assign(ev, { type: 'none', len: 0, visit: -1, gene: -1, done: false });
}

const possible = (race, k, live) => live.length >= (EVENT[k].needs || 1) && (!EVENT[k].can || EVENT[k].can(race));
function pickKind(race, kinds) {
  const few = birdOdds(race);
  return weighted(race.rng, kinds, (k) => (EVENT[k].odds || 1) * (EVENT[k].birdy ? few : 1));
}
// One of them, for something to happen to. (If there's anyone else, an invisible worm is mostly overlooked, and one under a box altogether.)
function choose(race, list) { const seen = list.filter((w) => !(w.boxed > 0) && (!w.mut[GENE.unseen] || race.rng() < 0.15)); return race.rng.pick(seen.length ? seen : list); }
// The worms an event could single out.
const suited = (race, d, live) => (d.visit ? live.filter((w) => grounded(w) && (!d.suits || d.suits(race, w))) : d.picks ? live.filter((w) => d.picks(race, w)) : []);

function foresee(race, ev) {
  const live = racing(race), kind = pickKind(race, ev.may), d = EVENT[kind], able = live.length >= (d.needs || 1) ? suited(race, d, live) : [];
  ev.omen = { kind, idx: able.length >= (d.least || 1) ? choose(race, able).idx : -1 };
  if (ev.omen.idx >= 0) race.events.push({ type: 'omen', idx: ev.omen.idx });
}

// The worms an event has singled out.
export function chosen(race) {
  const ev = race.weather, d = EVENT[ev.type];
  return ev.visit >= 0 ? [ev.visit] : (d && d.chosen && d.chosen(race, ev)) || [];
}

// Starts an event: the one that was foreseen, or force, if it's given. (target: the worm it's to single out.)
export function begin(race, ev, force, target) {
  const live = racing(race), omen = !force ? ev.omen : target !== undefined ? { kind: force, idx: target } : null;
  // (It can't happen after all. Something else is tried before long; something that was sent for just doesn't come.)
  const off = (lo = 2, hi = 5) => { clearEvent(ev); ev.title = null; ev.parts = []; if (!force) ev.next = race.rng.range(lo, hi); }, rest = () => off(GAP[0] * ev.wait, GAP[1] * ev.wait);
  ev.omen = null;
  let kind = force || (omen ? omen.kind : pickKind(race, ev.may));
  if (!possible(race, kind, live)) {
    const other = ev.may.filter((k) => possible(race, k, live));
    if (force || !other.length) return rest();
    kind = pickKind(race, other);
  }
  // (One made of others starts with the first of them, and goes by its own name throughout.)
  const whole = EVENT[kind];
  clearEvent(ev);
  ev.title = whole.parts ? kind : null; ev.parts = whole.parts ? whole.parts.slice(1) : [];
  ev.type = whole.parts ? whole.parts[0] : kind; ev.t = 0;
  const d = EVENT[ev.type], pick = (able) => (omen && able.find((w) => w.idx === omen.idx)) || choose(race, able);
  if (d.visit) {
    const able = suited(race, d, live);
    if (!able.length) return off();
    ev.visit = pick(able).idx; ev.len = VISIT.len;
  }
  const how = d.begin ? d.begin(race, ev, { live, pick, want: omen ? omen.idx : -1 }) : undefined;
  if (how === false) return off();
  if (how === 'later') return rest();
  if (whole.each) ev.len = whole.each;
  race.events.push({ type: 'event', kind: ev.type });
}

const settled = (race) => { const live = racing(race); return live.filter(grounded).length * 2 >= live.length; };
export function stepEvents(race, dt) {
  const ev = race.weather;
  stepFlights(race, dt); // (whatever threw them)
  for (const d of WATCHING) d.watch(race, dt);
  // Baked worms recover once the sun's off them.
  if (!eventOn(race).hot) for (const w of race.worms) if (w.heat > 0) w.heat = Math.max(0, w.heat - 0.12 * dt);
  if (ev.type === 'none') {
    // (Once nobody's left racing, nothing more happens: the score screen is left in peace.)
    if (!racing(race).length) { ev.omen = null; return; }
    // (Something whistled for: it comes now, whatever was due.)
    if (race.summon) { const s = race.summon; race.summon = null; ev.omen = null; begin(race, ev, s.kind, s.target); if (ev.type !== 'none') return; }
    ev.next -= dt;
    if (ev.next <= OMEN && !ev.omen && ev.on && ev.may.length) foresee(race, ev);
    // (It holds off for a moment if most of them are up in the air, for whatever reason: it'd go by without them.)
    if (ev.next <= 0 && (settled(race) || ev.next < -3)) begin(race, ev);
    return;
  }
  ev.t += dt;
  const d = EVENT[ev.type];
  if (d.step) d.step(race, ev, dt, race.worms.filter((w) => !w.out && grounded(w)));
  if (d.visit && !ev.done) visit(race, ev, d);
  if (ev.t >= ev.len) finish(race, ev, d);
}

// The hand and the worm it's called on: kept still until the deed is done.
function visit(race, ev, d) {
  const w = race.worms[ev.visit];
  if (!w || w.out) return;
  if (ev.t < VISIT.at) { w.hold = 0.2; w.spasm = null; return; }
  ev.done = true;
  // (Knocked off the road since it was picked, or home already: the hand has missed its chance.)
  if (w.finished || !grounded(w)) { ev.len = VISIT.len; if (d.missed) d.missed(ev); } else d.deed(race, ev, w);
}

function finish(race, ev, d) {
  const { title, parts } = ev;
  ev.next = ev.on ? race.rng.range(GAP[0], GAP[1]) * ev.wait : Infinity; // (an event started by hand with events off isn't followed by more)
  race.events.push({ type: 'event', kind: 'none' });
  if (d.end) d.end(race, ev);
  clearEvent(ev); ev.title = null; ev.parts = [];
  for (const w of race.worms) if (w.lift > 0 && !w.flight && !w.toss) w.lift = 0;
  // (On to the next part, if there is one.)
  if (parts.length) { begin(race, ev, parts[0]); if (ev.type !== 'none') { ev.title = title; ev.parts = parts.slice(1); if (EVENT[title].each) ev.len = EVENT[title].each; } }
}
