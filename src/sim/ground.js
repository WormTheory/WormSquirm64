// A worm and the road: falling off it and coming back, the walls, how far round it's got, the laps and the line.
import { locate, pointAt } from './track.js';
import { GENE, neckOf } from './genes/index.js';
import { drop, onRoad, lapAt, along } from './acts.js';
import { wash } from './events/sky.js';

const OVER = 2.8; // how far beyond a wall a worm that goes over it ends up

// Over the wall: it's on the ground just beyond it (or, with no wall, it's gone off the edge).
function over(race, w, loc) {
  if (!race.track.def.open) { const p = pointAt(race.track, loc.s, Math.sign(loc.lat) * (race.track.hw + OVER)); w.x = p.x; w.z = p.z; w.s = loc.s; }
  drop(race, w, 'fall');
}

// Fallen off (or dead): gone for a moment, then back in the middle of the road where it left.
function comeBack(race, w, dt) {
  w.fall -= dt;
  if (w.fall > 0) return;
  if (!w.dead && !w.bit) { const p = pointAt(race.track, w.s, 0); w.x = p.x; w.z = p.z; } // (a baked or bitten worm is revived where it lies)
  race.events.push({ type: 'respawn', idx: w.idx, revived: w.dead });
  if (w.bit) w.patch = Math.min(7, w.patch + 1); // (one more plaster, worn from now on through the rest of a cup)
  Object.assign(w, { bit: false, nested: 0, fall: 0, dead: false, stun: 0.4, heat: 0 });
}

// A finisher gets a spot of its own to dance on, spread in rows across the road just past the line: three across, the
// winner in the middle at the front.
function spotFor(race, w) {
  const k = race.worms.filter((o) => o.finished).length - 1, row = Math.floor(k / 3), at = [4.5 + row * 5.2, [0, -1, 1][k % 3] * 4.7 * (race.track.hw / 7)];
  // (A worm chained to one that's already dancing has to dance right beside it: the nearest place that nobody else has.)
  const mate = w.chains.map((i) => race.worms[i]).find((o) => o && o.finished && o.spotAt);
  if (!mate) return at;
  const toward = mate.spotAt[1] > 0 ? -1 : 1, taken = (lat) => race.worms.some((o) => o !== w && o.spotAt && o.spotAt[0] === mate.spotAt[0] && Math.abs(o.spotAt[1] - lat) < 1);
  const off = [1, -1, 2, -2, 3, -3, 4, -4].map((n) => n * 1.9 * toward).find((d) => !taken(mate.spotAt[1] + d)) || 1.9 * toward;
  return [mate.spotAt[0], mate.spotAt[1] + off];
}

function finish(race, w) {
  w.finished = true; w.finishTime = race.clock;
  w.spotAt = spotFor(race, w); w.spot = pointAt(race.track, w.spotAt[0], w.spotAt[1]);
  if (race.firstFinish < 0) race.firstFinish = race.clock;
  race.events.push({ type: 'finish', idx: w.idx });
}

// Whatever's skidding keeps going, slower and slower (fades: how quickly).
function skid(race, dt) {
  for (const w of race.worms) {
    const s = w.slide;
    if (!s || !onRoad(w)) continue;
    w.x += s.x * dt; w.z += s.z * dt;
    const k = Math.exp(-s.fades * dt); s.x *= k; s.z *= k;
    if (Math.hypot(s.x, s.z) < 0.15) w.slide = null;
  }
}

export function stepGround(race, dt) {
  skid(race, dt);
  const tr = race.track, L = tr.length, open = !!tr.def.open, back = race.weather.type === 'reverse';
  for (const w of race.worms) {
    // (A worm in the air or on a hook comes down somewhere else: where it was on the road is no guide to where it'll be.)
    if (w.out || w.lift > 0 || w.tow) { w.hint = -1; continue; }
    if (w.fall > 0) { comeBack(race, w, dt); continue; }
    if (wash(race, w, dt)) { over(race, w, locate(tr, w.x, w.z, w.hint)); continue; }
    let loc = locate(tr, w.x, w.z, w.hint);
    const lim = tr.hw + 0.4, side = Math.sign(loc.lat);
    if (Math.abs(loc.lat) > lim) {
      // A road with no walls can be fallen off. Otherwise the walls hold.
      if (open) { if (Math.abs(loc.lat) > lim + 0.5) { over(race, w, loc); continue; } } else {
        // A worm that slides into the wall at any speed either goes over it (about two times in five) or is stopped by it.
        if (w.slide && w.slide.rough && (w.slide.x * loc.tz - w.slide.z * loc.tx) * side > 3) {
          w.slide = null;
          if (race.rng() < 0.4) { over(race, w, loc); continue; }
        }
        // (A springy worm comes back off the wall further than it went in.)
        const back_ = loc.lat - side * (lim - (w.mut[GENE.springy] ? 2.2 : 0));
        w.x -= loc.tz * back_; w.z += loc.tx * back_;
        loc = locate(tr, w.x, w.z, loc.i);
      }
    }
    const ds = along(tr, w.s, loc.s);
    w.s = loc.s; w.hint = loc.i;
    if (w.finished) continue;
    // (In reverse it's going the other way that counts. And nobody starts a lap or finishes going that way: that
    // event's end, in events/road.js, says where they've got to.)
    w.prog += back ? -ds : ds;
    if (back) { w.undone -= ds; continue; }
    const lap = lapAt(race, w.prog);
    if (lap > w.lap) { w.lap = lap; race.events.push({ type: 'lap', idx: w.idx, lap }); }
    if (w.prog + neckOf(w.mut) >= race.laps * L) finish(race, w); // (by a neck, if it has one)
  }
}
