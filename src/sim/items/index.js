// Items. Rows of boxes sit across the road; a worm that touches one gets something, and since a worm
// can't be trusted to aim anything, it's used that instant. What you get leans on your place:
// the front of the pack gets things to leave behind, the back gets things that catch up. The items are in list.js.
import { pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { birdOdds, weighted } from '../odds.js';
import { onRoad, grounded, whereabouts, did } from '../acts.js';
import { eventOn } from '../events/index.js';
import LIST from './list.js';

export const ITEMS = LIST.map((d) => d.key);
export const ITEM_NAMES = LIST.map((d) => d.name);
export const ITEM = Object.fromEntries(LIST.map((d, i) => [d.key, i])); // an item's number, by its key
const STEPS = LIST.filter((d) => d.step), TOUCHES = LIST.filter((d) => d.touch);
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

// An item for a worm, going by how far down the order it is, out of those that are any use to it just now. (c: see list.js.)
function roll(race, w, c) {
  const few = birdOdds(race), n = race.worms.length, r = n > 1 ? w.rank / (n - 1) : 0.5;
  return LIST.indexOf(weighted(race.rng, LIST.filter((d) => !d.can || d.can(race, w, c)), (d) => d.likely(r) * (d.birdy ? few : 1)));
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
  const only = ITEM[eventOn(race).rolls], told = forced !== undefined ? forced : only; // (an event may have put the same thing in every box)
  const c = { here: whereabouts(race, w), leader: race.order.find((o) => !o.out && !o.finished), front: race.order[w.rank - 1] };
  const item = told === undefined ? roll(race, w, c) : LIST[told].can && !LIST[told].can(race, w, c) ? 0 : told;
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
  // What some of them leave a worm doing.
  const another = (w) => give(race, w, anyItem(race));
  for (const w of race.worms) {
    for (const d of STEPS) if (!w.out && !w.finished) d.step(race, w, dt, another);
    // (A parrot has its say when the worm's back on the road.)
    if (w.echo && !w.out && !w.finished && grounded(w) && (w.echo.t -= dt) <= 0) { const { item, n } = w.echo; w.echo = n > 1 ? { item, t: 0.8, n: n - 1 } : null; did(race, w, 'parrot'); give(race, w, item, true); }
  }
}
// What an item one worm's had does to another that it's run into, or that's run into it. (For as long as they're touching.)
export function bumped(race, w, o) { for (const d of TOUCHES) d.touch(race, w, o); }
