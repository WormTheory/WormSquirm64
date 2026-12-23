// The sorts of thing that can be on the road, one entry each: what items, events and worms leave there. (Their
// numbers are their places in this list, and that's how they're sent, so new ones go on the end.)
//   step(race, t, dt, live)  what it does as time goes by; it returns true if that's the end of it. live: the worms out on the road
//   reach                    how near a worm must come to touch it, in metres
//   touch(race, t, w)        what happens to a worm that does; it returns true if that's the end of the thing
//   touches(t, w)            whether it's one of the worms it can touch at all (every worm, if this isn't given)
//   ghostly                  true if a starred worm goes through it untouched
//   thrown                   true if it was sent at someone, so a mirror sends it back
//   low                      true if it lies flat, so a worm that floats goes over it
//   loose                    true if it can be swept aside (and light: true if it can be picked up and thrown)
//   n(t)                     the one number a picture of it needs besides where it is (how wide it is, or whose)
// What each looks like is in looks/things.js.
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { stun, drop, near, wear, popped, shove } from '../acts.js';

const trip = (secs) => (race, t, w) => { stun(race, w, secs); return true; };
// Whether this thing can do its worst to this worm now. (Once it has, it can't again for so many seconds, so it can be got off.)
const again = (race, t, w, secs) => { const hit = t.hit || (t.hit = {}); if (race.clock < (hit[w.idx] || 0)) return false; hit[w.idx] = race.clock + secs; return true; };
// Something flung along the road: it skids to a stop.
const skid = (race, t, dt) => { if (!t.vx && !t.vz) return; const k = Math.exp(-1.6 * dt); t.x += t.vx * dt; t.z += t.vz * dt; t.vx *= k; t.vz *= k; };
// Something that can't be got through, only round. (Or by a giant: if it breaks, that's the end of it.)
const solid = (r, breaks) => (race, t, w) => {
  const dx = w.x - t.x, dz = w.z - t.z, d = Math.hypot(dx, dz);
  if (w.giant > 0) { if (breaks) race.events.push({ type: 'smash', idx: w.idx }); return breaks; }
  if (d < 1e-3) return false;
  w.x = t.x + (dx / d) * r; w.z = t.z + (dz / d) * r;
  return false;
};

// Runs up the middle of the road until its target is near, then goes straight at it.
const hunt = (speed, stays) => (race, t, dt) => {
  const tr = race.track, prey = race.worms[t.target], loc = locate(tr, t.x, t.z, t.hint);
  t.hint = loc.i;
  let to = null, done = false;
  // (If its target has left a decoy, it goes for that, and that's the end of both.)
  const lure = prey ? race.things.find((o) => o.type === 'decoy' && o.owner === prey.idx) : null;
  if (lure && near(lure, t.x, t.z, 12)) { to = lure; if (near(lure, t.x, t.z, 1.2)) { lure.life = 0; done = true; race.events.push({ type: 'pop', idx: prey.idx }); } }
  else if (prey && !prey.out && near(prey, t.x, t.z, 9)) to = prey;
  else to = pointAt(tr, loc.s + 5, 0);
  const d = Math.hypot(to.x - t.x, to.z - t.z) || 1;
  t.x += ((to.x - t.x) / d) * speed * dt; t.z += ((to.z - t.z) / d) * speed * dt;
  if (!prey || prey.out || prey.finished) { if (stays) t.target = -1; else return true; } // (nobody to go for now: it gives up, or just runs on up the road until its time is up)
  return done;
};

export default [
  { key: 'peel', reach: 1.05, low: true, loose: true, light: true, touch: trip(1.3), step: skid },
  { key: 'pebble', reach: 1.05, thrown: true, light: true, touch: trip(1.3), step(race, t, dt, live) {
    const tr = race.track;
    // (A magnetic worm pulls pebbles round towards it.)
    for (const w of live) if (w.mut[GENE.magnetic] && w.idx !== t.owner) {
      const dx = w.x - t.x, dz = w.z - t.z, d = Math.hypot(dx, dz);
      if (d > 9 || d < 0.3) continue;
      const sp = Math.hypot(t.vx, t.vz);
      t.vx += (dx / d) * 30 * dt; t.vz += (dz / d) * 30 * dt;
      const k = sp / (Math.hypot(t.vx, t.vz) || 1);
      t.vx *= k; t.vz *= k;
    }
    t.x += t.vx * dt; t.z += t.vz * dt;
    const loc = locate(tr, t.x, t.z, t.hint);
    t.hint = loc.i;
    if (Math.abs(loc.lat) <= tr.hw) return false;
    if (tr.def.open) return Math.abs(loc.lat) > tr.hw + 1; // no wall to bounce off: it sails away
    // Bounce: turn back the part of its speed that points at the wall.
    const rx = loc.tz, rz = -loc.tx, into = t.vx * rx + t.vz * rz;
    if (into * loc.lat > 0) { t.vx -= 2 * into * rx; t.vz -= 2 * into * rz; }
    return false;
  } },
  { key: 'homing', reach: 1.05, thrown: true, light: true, touch: trip(1.5), step: hunt(15, true) },
  { key: 'mole', reach: 1.05, thrown: true, touch: trip(2.2), touches: (t, w) => w.idx === t.target, step: hunt(20) },
  // A sticky puddle: it slows whoever wades through it, for as long as it lasts.
  { key: 'glue', reach: 1.6, ghostly: true, low: true, loose: true, touch(race, t, w) {
    if (w.giant > 0) return;
    if (!(w.slow > 0)) race.events.push({ type: 'glued', idx: w.idx });
    w.slow = 2.5;
  } },
  { key: 'compost', reach: 2.4, ghostly: true, touch: solid(2.4) }, // (a giant walks over it)
  // Salt: whoever crosses it writhes on the spot (once every few seconds each, so it can be got off).
  { key: 'salt', reach: 2.1, ghostly: true, low: true, loose: true, touch(race, t, w) { if (again(race, t, w, 5)) stun(race, w, 2); } },
  { key: 'decoy' }, // (whatever's sent after the worm that left it goes for this)
  // A hole in the road. Down it goes; the hand puts it back just past the hole, and it isn't to fall straight back in.
  { key: 'hole', reach: 1.84, ghostly: true, low: true, n: (t) => t.r, step(race, t, dt) { if (t.r < t.to) t.r = Math.min(t.to, t.r + dt * 1.2); }, touch(race, t, w) {
    if (w.safe > 0 || !near(w, t.x, t.z, t.r * 0.8) || !drop(race, w, 'fall')) return;
    w.pit = true; w.fall = 1.6; w.safe = 4;
    const L = race.track.length, on = locate(race.track, t.x, t.z, -1).s + t.r + 1.6 - w.s, ds = on - Math.round(on / L) * L;
    w.s += ds; if (race.weather.type === 'reverse') { w.prog -= ds; w.undone -= ds; } else w.prog += ds;
  } },
  // A baby: it trails along a little way behind its worm, and anyone else who runs into it is tripped.
  { key: 'baby', reach: 0.9, n: (t) => t.owner, touches: (t, w) => w.idx !== t.owner, step(race, t, dt) {
    const o = race.worms[t.owner];
    if (!o || o.out) return;
    const dx = o.x - t.x, dz = o.z - t.z, r = Math.hypot(dx, dz);
    if (r > 1.7) { const go = Math.min(r - 1.7, 14 * dt); t.x += (dx / r) * go; t.z += (dz / r) * go; }
  }, touch(race, t, w) {
    const o = race.worms[t.owner];
    if (o && !o.out && !(w.safe > 0) && stun(race, w, 0.6)) w.safe = 3;
  } },
  // What a meteor leaves, and it's there for good.
  { key: 'rock', reach: 2.6, ghostly: true, touch: solid(2.6, true) },
  // A hat, of one sort or another: whoever's under it is wearing it.
  { key: 'hat', reach: 1.35, n: (t) => t.n, touch: (race, t, w) => wear(race, w, t.n) },
  // Loose change (n 0) or a dollar bill (1). It has to be picked up, and that takes a moment.
  { key: 'cash', reach: 1.3, n: (t) => t.n, touch(race, t, w) { w.money += t.n ? 1 : 0.25; w.rest = Math.max(w.rest, 0.25); race.events.push({ type: 'cash', idx: w.idx }); return true; } },
  // A clown, wandering about, with a pie. (n: which it is.)
  { key: 'clown', reach: 1.2, n: (t) => t.n, step(race, t, dt) {
    const tr = race.track;
    t.x += Math.sin(t.a) * 3.4 * dt; t.z += Math.cos(t.a) * 3.4 * dt;
    const l = locate(tr, t.x, t.z, t.hint === undefined ? -1 : t.hint), edge = Math.abs(l.lat) - (tr.hw - 0.7);
    t.hint = l.i;
    if (edge > 0) { const p = pointAt(tr, l.s, Math.sign(l.lat) * (tr.hw - 0.8)); t.x = p.x; t.z = p.z; t.a = Math.atan2(-l.tz * Math.sign(l.lat), l.tx * Math.sign(l.lat)) + race.rng.range(-1, 1); }
  }, touch(race, t, w) {
    race.events.push({ type: 'honk', idx: w.idx });
    if (w.star > 0 || popped(race, w)) return true;
    w.splat = 4; w.spasm = null; w.stun = Math.max(w.stun, 0.4);
    return true;
  } },
  // A little mushroom that's come up behind a worm: good for a short boost.
  { key: 'shroom', reach: 1.15, low: true, loose: true, touch(race, t, w) { w.boost = Math.max(w.boost, 1.4); race.events.push({ type: 'munch', idx: w.idx }); return true; } },
  // A tail that's been left behind, still wriggling.
  { key: 'tail', reach: 1.1, low: true, loose: true, light: true, touch: trip(0.8), step: skid },
  // A cloud of something: whoever goes into it stops to cough.
  { key: 'cloud', reach: 1.9, ghostly: true, touch(race, t, w) { if (again(race, t, w, 3)) stun(race, w, 0.6); } },
  // A patch of ice. Whoever crosses it carries on across it, the way they were going, and there's nothing to be done about it.
  { key: 'ice', reach: 1.8, ghostly: true, low: true, loose: true, touch(race, t, w) {
    if (w.mut[GENE.frosty] || w.mut[GENE.sticky] || !again(race, t, w, 2.5)) return;
    const sp = w.spasm, a = Math.atan2(sp ? sp.dx : Math.sin(w.aim), sp ? sp.dz : Math.cos(w.aim)) + race.rng.range(-0.5, 0.5);
    if (shove(w, Math.sin(a), Math.cos(a), 11)) { w.spasm = null; w.stun = Math.max(w.stun, 0.5); race.events.push({ type: 'skid', idx: w.idx }); }
  } },
];
