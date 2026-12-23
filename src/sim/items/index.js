// Items. Rows of boxes sit across the road; a worm that touches one gets something, and since a worm
// can't be trusted to aim anything, it's used that instant. What you get leans on your place:
// the front of the pack gets things to leave behind, the back gets things that catch up. The items are in list.js.
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { birdOdds, weighted } from '../odds.js';
import { onRoad, did } from '../acts.js';
import { eventOn } from '../events/index.js';
import LIST from './list.js';

export const ITEMS = LIST.map((d) => d.key);
export const ITEM_NAMES = LIST.map((d) => d.name);
export const ITEM = Object.fromEntries(LIST.map((d, i) => [d.key, i])); // an item's number, by its key
const BOX_BACK = 4; // seconds before a taken box comes back

// Three rows of four boxes, spread round the lap.
export function makeBoxes(track) {
  const boxes = [];
  for (const f of [0.22, 0.52, 0.8]) for (const lat of [-4.5, -1.5, 1.5, 4.5]) {
    const p = pointAt(track, f * track.length, (lat * track.hw) / 7);
    boxes.push({ x: p.x, z: p.z, t: 0 });
  }
  return boxes;
}

// An item for a worm r of the way down the order (0: leading, 1: last).
function roll(race, r) {
  const few = birdOdds(race);
  return LIST.indexOf(weighted(race.rng, LIST, (d) => d.likely(r) * (d.birdy ? few : 1)));
}
// Any item at all, whatever the worm's place, but not one that would only fetch more.
export function anyItem(race) {
  let k;
  do k = Math.floor(race.rng() * LIST.length); while (LIST[k].inside === false);
  return k;
}

// Gives a worm an item, and it's used there and then. (forced: which it's to be, for the egg, the magnet and the tests.)
// If it has a parrot, that says it again a moment later. (said: this is the parrot.)
export function give(race, w, forced, said = false) {
  const n = race.worms.length;
  const only = ITEM[eventOn(race).rolls]; // (an event may have put the same thing in every box)
  let item = forced !== undefined ? forced : only !== undefined ? only : roll(race, n > 1 ? w.rank / (n - 1) : 0.5);
  const c = { here: locate(race.track, w.x, w.z, w.hint), leader: race.order.find((o) => !o.out && !o.finished), front: race.order[w.rank - 1] };
  if (LIST[item].can && !LIST[item].can(race, w, c)) item = 0;
  w.item = item; w.items++;
  race.events.push({ type: 'item', idx: w.idx, item });
  LIST[item].use(race, w, c);
  if (w.mut[GENE.parrot] && !said) w.echo = { item, t: 1.5, n: w.mut[GENE.parrot] };
}

export function stepItems(race, dt) {
  const live = race.worms.filter(onRoad);
  for (const b of race.boxes) {
    if (b.t > 0) { b.t -= dt; continue; }
    for (const w of live) if ((w.x - b.x) ** 2 + (w.z - b.z) ** 2 < (w.mut[GENE.tentacles] ? 6.8 : 1.7)) { b.t = BOX_BACK; give(race, w); break; } // (tentacles reach twice as far)
  }
  // What some items leave a worm doing.
  for (const w of race.worms) {
    if (w.out || w.finished) continue;
    // Reeled in on a hook.
    if (w.tow) { const t = w.tow, u = Math.min(1, (t.t += dt / 0.55)), e = u * u * (3 - 2 * u); w.x = t.x0 + (t.x1 - t.x0) * e; w.z = t.z0 + (t.z1 - t.z0) * e; w.spasm = null; if (u >= 1) w.tow = null; }
    // Sprayed sideways by a hose.
    if (w.hosed) { const l = locate(race.track, w.x, w.z, w.hint); w.x += l.tz * w.hosed.side * 4.5 * dt; w.z -= l.tx * w.hosed.side * 4.5 * dt; if ((w.hosed.t -= dt) <= 0) w.hosed = null; }
    // A magnet's boxes arriving; an egg hatching; a parrot having its say. They all wait for a worm that's off the road.
    const away = w.fall > 0 || w.lift > 0;
    if (w.magnet && !away && (w.magnet.t -= dt) <= 0) { give(race, w, anyItem(race)); w.magnet = --w.magnet.n > 0 ? { n: w.magnet.n, t: 0.7 } : null; }
    if (w.egg > 0 && !away && (w.egg -= dt) <= 0) { w.egg = 0; give(race, w, anyItem(race)); }
    if (w.echo && !away && (w.echo.t -= dt) <= 0) { const { item, n } = w.echo; w.echo = n > 1 ? { item, t: 0.8, n: n - 1 } : null; did(race, w, 'parrot'); give(race, w, item, true); }
    // Hiccups: a jolt every second or so.
    if (w.hic > 0) { const was = Math.floor(w.hic); w.hic -= dt; if (Math.floor(w.hic) !== was && !(w.stun > 0) && !(w.fall > 0)) { w.stun = 0.3; w.spasm = null; race.events.push({ type: 'hic', idx: w.idx }); } }
    // Hot sauce: it lunges whether it's told to or not. (The rest is in how a worm moves.)
    if (w.sauce > 0 && !w.spasm && !w.queued) w.queued = 'THRASH';
  }
}
