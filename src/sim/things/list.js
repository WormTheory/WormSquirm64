// The sorts of thing that can be on the road, one entry each: what items, events and worms leave there. (Their
// numbers are their places in this list, and that's how they're sent, so new ones go on the end.)
//   step(race, t, dt, live)  what it does as time goes by; it returns true if that's the end of it. live: the worms out on the road
//   reach                    how near a worm must come to touch it, in metres
//   touch(race, t, w)        what happens to a worm that does; it returns true if that's the end of the thing
//   touches(t, w)            whether it's one of the worms it can touch at all (every worm, if this isn't given)
//   ghostly                  true if a starred worm goes through it untouched
//   thrown                   true if it was sent at someone, so a mirror sends it back
//   n(t)                     the one number a picture of it needs besides where it is (how wide it is, or whose)
// What each looks like is in looks/things.js.
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { stun, drop, near } from '../acts.js';

const trip = (secs) => (race, t, w) => { stun(race, w, secs); return true; };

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
  { key: 'peel', reach: 1.05, touch: trip(1.3) },
  { key: 'pebble', reach: 1.05, thrown: true, touch: trip(1.3), step(race, t, dt, live) {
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
  { key: 'homing', reach: 1.05, thrown: true, touch: trip(1.5), step: hunt(15, true) },
  { key: 'mole', reach: 1.05, thrown: true, touch: trip(2.2), touches: (t, w) => w.idx === t.target, step: hunt(20) },
  // A sticky puddle: it slows whoever wades through it, for as long as it lasts.
  { key: 'glue', reach: 1.6, ghostly: true, touch(race, t, w) {
    if (w.giant > 0) return;
    if (!(w.slow > 0)) race.events.push({ type: 'glued', idx: w.idx });
    w.slow = 2.5;
  } },
  // A heap: nobody gets through it, only round it.
  { key: 'compost', reach: 2.4, ghostly: true, touch(race, t, w) {
    const dx = w.x - t.x, dz = w.z - t.z, d = Math.hypot(dx, dz);
    if (w.giant > 0 || d < 1e-3) return;
    w.x = t.x + (dx / d) * 2.4; w.z = t.z + (dz / d) * 2.4;
  } },
  // Salt: whoever crosses it writhes on the spot (once every few seconds each, so it can be got off).
  { key: 'salt', reach: 2.1, ghostly: true, touch(race, t, w) {
    const hit = t.hit || (t.hit = {});
    if (race.clock < (hit[w.idx] || 0)) return;
    stun(race, w, 2); hit[w.idx] = race.clock + 5;
  } },
  { key: 'decoy' }, // (whatever's sent after the worm that left it goes for this)
  // A hole in the road. Down it goes; the hand puts it back just past the hole, and it isn't to fall straight back in.
  { key: 'hole', reach: 1.84, ghostly: true, n: (t) => t.r, step(race, t, dt) { if (t.r < t.to) t.r = Math.min(t.to, t.r + dt * 1.2); }, touch(race, t, w) {
    if (w.safe > 0 || !near(w, t.x, t.z, t.r * 0.8)) return;
    drop(race, w, 'fall'); w.pit = true; w.fall = 1.6; w.safe = 4;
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
];
