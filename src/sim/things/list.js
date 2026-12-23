// The sorts of thing that can be on the road, one entry each: what items, events and worms leave there. (Their
// numbers are their places in this list, and that's how they're sent, so new ones go on the end.)
//   step(race, t, dt, live)  what it does as time goes by; it returns true if that's the end of it. live: the worms out on the road
//   reach                    how near a worm must come to touch it, in metres
//   touch(race, t, w)        what happens to a worm that does; it returns true if that's the end of the thing
//   touches(t, w)            whether it's one of the worms it can touch at all (every worm, if this isn't given)
//   ghostly                  true if a starred worm goes through it untouched
//   thrown                   true if it was sent at someone, so a mirror sends it back
//   low                      true if it lies flat, so a worm that floats goes over it
//   wide                     how far it goes from its middle, if that's more than 0.6 m: it's kept that far inside the walls (index.js)
//   loose                    true if it can be swept aside (and light: true if it can be picked up and thrown)
//   bag                      true if it goes up a vacuum cleaner and into the bag (and prize: true if it's something a worm would rather keep)
//   n(t)                     the one number a picture of it needs besides where it is (how wide it is, or whose)
// What each looks like is in looks/things/.
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { stun, drop, near, wear, popped, shove, shifted, along, ride, fly, leave, onRoad, onward, whereabouts, cutWorm, canCut, did, gadget } from '../acts.js';

const trip = (secs) => (race, t, w) => { stun(race, w, secs); return true; };
// Whether this thing can do its worst to this worm now. (Once it has, it can't again for so many seconds, so it can be got off.)
const again = (race, t, w, secs) => { const hit = t.hit || (t.hit = {}); if (race.clock < (hit[w.idx] || 0)) return false; hit[w.idx] = race.clock + secs; return true; };
// Something flung along the road: it skids to a stop.
const skid = (race, t, dt) => { if (Math.hypot(t.vx, t.vz) < 0.1) { t.vx = t.vz = 0; return; } const k = Math.exp(-1.6 * dt); t.x += t.vx * dt; t.z += t.vz * dt; t.vx *= k; t.vz *= k; };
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
  else to = pointAt(tr, loc.s + 5 * onward(race), 0);
  const d = Math.hypot(to.x - t.x, to.z - t.z) || 1;
  t.x += ((to.x - t.x) / d) * speed * dt; t.z += ((to.z - t.z) / d) * speed * dt;
  if (!prey || prey.out || prey.finished) { if (stays) t.target = -1; else return true; } // (nobody to go for now: it gives up, or just runs on up the road until its time is up)
  return done;
};

export const OUT = 1.1, FUSE = 1.1; // seconds a boomerang goes out for, and a firework goes up for

export default [
  { key: 'peel', reach: 1.05, wide: 1, low: true, loose: true, light: true, bag: true, touch: trip(1.3), step: skid },
  { key: 'pebble', reach: 1.05, thrown: true, light: true, bag: true, touch: trip(1.3), step(race, t, dt, live) {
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
  { key: 'homing', reach: 1.05, thrown: true, light: true, bag: true, touch: trip(1.5), step: hunt(15, true) },
  { key: 'mole', reach: 1.05, thrown: true, touch: trip(2.2), touches: (t, w) => w.idx === t.target, step: hunt(20) },
  // A sticky puddle: it slows whoever wades through it, for as long as it lasts.
  { key: 'glue', reach: 1.6, wide: 1.7, ghostly: true, low: true, loose: true, bag: true, touch(race, t, w) {
    if (w.giant > 0) return;
    if (!(w.slow > 0)) race.events.push({ type: 'glued', idx: w.idx });
    w.slow = 2.5;
  } },
  { key: 'compost', reach: 2.4, wide: 2, ghostly: true, touch: solid(2.4) }, // (a giant walks over it)
  // Salt: whoever crosses it writhes on the spot (once every few seconds each, so it can be got off).
  { key: 'salt', reach: 2.1, wide: 2.1, ghostly: true, low: true, loose: true, bag: true, touch(race, t, w) { if (again(race, t, w, 5)) stun(race, w, 2); } },
  { key: 'decoy', bag: true }, // (whatever's sent after the worm that left it goes for this)
  // A hole in the road. Down it goes; the hand puts it back just past the hole, and it isn't to fall straight back in.
  { key: 'hole', reach: 1.84, wide: 2.3, ghostly: true, low: true, n: (t) => t.r, step(race, t, dt) { if (t.r < t.to) t.r = Math.min(t.to, t.r + dt * 1.2); }, touch(race, t, w) {
    if (w.safe > 0 || !near(w, t.x, t.z, t.r * 0.8) || !drop(race, w, 'fall')) return;
    w.pit = true; w.fall = 1.6; w.safe = 4;
    shifted(race, w, along(race.track, w.s, locate(race.track, t.x, t.z, -1).s + (t.r + 1.6) * onward(race)));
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
  { key: 'hat', reach: 1.35, prize: true, n: (t) => t.n, touch: (race, t, w) => wear(race, w, t.n) },
  // Loose change (n 0) or a dollar bill (1). It has to be picked up, and that takes a moment.
  { key: 'cash', reach: 1.3, prize: true, n: (t) => t.n, touch(race, t, w) { w.money += t.n ? 1 : 0.25; w.rest = Math.max(w.rest, 0.25); race.events.push({ type: 'cash', idx: w.idx }); return true; } },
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
  { key: 'shroom', reach: 1.15, low: true, loose: true, prize: true, touch(race, t, w) { w.boost = Math.max(w.boost, 1.4); race.events.push({ type: 'munch', idx: w.idx }); return true; } },
  // A tail that's been left behind, still wriggling.
  { key: 'tail', reach: 1.1, low: true, loose: true, light: true, bag: true, touch: trip(0.8), step: skid },
  // A cloud of something (n: 0 gas, 1 dust): whoever goes into it stops to cough.
  { key: 'cloud', reach: 1.9, ghostly: true, bag: true, n: (t) => t.n || 0, touch(race, t, w) { if (again(race, t, w, 3)) stun(race, w, 0.6); } },
  // A patch of ice. Whoever crosses it carries on across it, the way they were going, and there's nothing to be done about it.
  { key: 'ice', reach: 1.8, wide: 1.9, ghostly: true, low: true, loose: true, touch(race, t, w) {
    if (w.mut[GENE.frosty] || w.mut[GENE.sticky] || !again(race, t, w, 2.5)) return;
    const sp = w.spasm, a = Math.atan2(sp ? sp.dx : Math.sin(w.aim), sp ? sp.dz : Math.cos(w.aim)) + race.rng.range(-0.5, 0.5);
    if (shove(w, Math.sin(a), Math.cos(a), 11)) { w.spasm = null; w.stun = Math.max(w.stun, 0.5); race.events.push({ type: 'skid', idx: w.idx }); }
  } },

  // ---- What the newer items leave. (items/list.js says what each is for.)
  // A fishing line, with a worm on each end of it. (n: which two.)
  { key: 'line', n: (t) => t.from + 100 * t.to },
  // A wave, right across the road, running along it, that washes everyone off to one side. (riders: who's on top, and how far across.
  // Anything that's part fish is glad of the lift.)
  // (n: how much of it there is: it gets up quickly, and goes down quicker.)
  { key: 'wave', n: (t) => Math.max(0, Math.min(1, t.age * 4, t.life * 4)), step(race, t, dt, live) {
    const tr = race.track, way = onward(race), p = pointAt(tr, t.s += 12.5 * way * dt, 0), over = t.life <= 0;
    t.x = p.x; t.z = p.z; t.age += dt;
    for (const w of live) {
      const l = locate(tr, w.x, w.z, w.hint), by = along(tr, t.s, l.s) * way, side = l.lat > 0 ? 1 : -1;
      if (over || by < -1.5 || by > 2) continue;
      w.soaked = Math.max(w.soaked, 0.6); w.kit.hosed = 0;
      if (w.mut[GENE.fin] || w.mut[GENE.gills]) t.riders.push([w.idx, l.lat]);
      else if (!(w.giant > 0) && again(race, t, w, 3) && stun(race, w, 0.7)) shove(w, l.tz * side, -l.tx * side, 13, true);
    }
    t.riders = t.riders.filter(([i, lat]) => {
      const w = race.worms[i];
      if (!w || w.out || w.finished || w.fall > 0 || w.flight) return false;
      if (over) { w.lift = w.surf = 0; return false; }
      ride(race, w, t.s + 0.8 * way, lat, 2.75 + 0.25 * Math.sin(t.life * 8)); w.surf = 0.2;
      return true;
    });
  } },
  // A plunger, stuck to the back of one worm, with another on the end of the rope. (n: that one.)
  { key: 'plunger', n: (t) => t.owner, step(race, t, dt) {
    const a = race.worms[t.owner], b = race.worms[t.target];
    if (!a || !b || !onRoad(a) || !onRoad(b) || t.life <= 0) { if (a) gadget(race, 'unstuck', a); return true; }
    const l = whereabouts(race, b);
    t.x = b.x - l.tx * 2.8; t.z = b.z - l.tz * 2.8; b.tugged = 0.2;
    const dx = t.x - a.x, dz = t.z - a.z, d = Math.hypot(dx, dz), go = Math.min(d - 1.6, 14 * dt);
    if (go > 0) { a.x += (dx / d) * go; a.z += (dz / d) * go; }
    return false;
  } },
  // A die. (n: what's been thrown, or 0 while it's still rolling.)
  { key: 'die', n: (t) => (t.rolling > 0 ? 0 : t.face), step(race, t, dt) { t.rolling -= dt; } },
  // The shears, over whatever they're for. (n: how far through it all they are, 0 to 1.)
  { key: 'shears', n: (t) => 1 - Math.max(0, t.life), step(race, t) {
    const o = race.worms[t.target];
    if (!o || o.out || o.finished) return true;
    t.x = o.x; t.z = o.z;
    if (t.done || t.life > 0.45) return false;
    t.done = true;
    if (t.owner === t.target) { for (const i of o.chains) race.worms[i].chains = race.worms[i].chains.filter((k) => k !== o.idx); o.chains = []; gadget(race, 'snip', o); }
    else if (onRoad(o) && canCut(race, o) && !popped(race, o)) cutWorm(race, o);
    return false;
  } },
  // An anchor, and whoever's on the chain. (n: which worm, and how long it's been there, as a fraction. It takes a moment to come down.)
  { key: 'anchor', n: (t) => t.target + Math.min(0.99, t.age), step(race, t, dt) {
    const w = race.worms[t.target];
    t.age += dt;
    if (!w || !onRoad(w)) return true;
    if (t.age < 0.3) return false;
    if (!t.down) { t.down = true; gadget(race, 'clang', w); }
    const dx = w.x - t.x, dz = w.z - t.z, d = Math.hypot(dx, dz), over = d - 2.6, give = w.giant > 0 ? 1 : 0.2;
    if (over > 0) { t.x += (dx / d) * over * give; t.z += (dz / d) * over * give; w.x -= (dx / d) * over * (1 - give); w.z -= (dz / d) * over * (1 - give); }
    return false;
  } },
  // Out along the road, wide to one side, and back to whoever threw it, who throws it again. (One time in six they aren't looking.)
  { key: 'boomerang', reach: 1.25, thrown: true, step(race, t, dt) {
    const o = race.worms[t.owner], u = (t.age += dt) / OUT, lim = race.track.hw - 0.3;
    if (!o || o.out || o.finished) return true;
    if (u < 1) { const p = pointAt(race.track, t.s += 30 * (1 - u) * onward(race) * dt, Math.max(-lim, Math.min(lim, t.lat + 5 * t.side * Math.sin(Math.PI * u)))); t.x = p.x; t.z = p.z; return false; }
    const dx = o.x - t.x, dz = o.z - t.z, d = Math.hypot(dx, dz) || 1, go = Math.min(d, (8 + 20 * Math.min(1, u - 1)) * dt);
    t.x += (dx / d) * go; t.z += (dz / d) * go;
    return false;
  }, touch(race, t, w) {
    if (w.idx !== t.owner) { if (again(race, t, w, 1.3)) stun(race, w, 1); return false; }
    if (t.age < OUT) return false;
    if (race.rng() < 1 / 6) { stun(race, w, 0.9); return true; }
    gadget(race, 'catch', w);
    if (--t.goes <= 0) return true;
    const l = locate(race.track, w.x, w.z, w.hint);
    Object.assign(t, { age: 0, s: l.s, lat: l.lat, side: -t.side, grace: 0.5 });
    return false;
  } },
  // A bowling ball, going straight up the road, and through whoever's on it. (Not through lead.)
  { key: 'ball', reach: 2, step(race, t, dt) { const p = pointAt(race.track, t.s += 14 * onward(race) * dt, t.lat); t.x = p.x; t.z = p.z; }, touch(race, t, w) {
    if (w.star > 0 || w.giant > 0 || !again(race, t, w, 2) || popped(race, w)) return false;
    if (w.mut[GENE.lead]) { did(race, w, 'lead'); return true; }
    const side = locate(race.track, w.x, w.z, w.hint).lat > t.lat ? 1 : -1;
    fly(race, w, 3 * onward(race), { secs: 0.9, high: 2.8, side: side * race.rng.range(2, race.track.hw - 1), dazed: 0.6 }); w.hurts++;
    gadget(race, ++t.pins === 3 ? 'strike' : 'pins', w);
    return false;
  } },
  // Half of a pair of holes: down this one, and up out of the other.
  { key: 'portal', reach: 1.5, wide: 2.1, low: true, touch(race, t, w) {
    const to = race.things.find((q) => q.id === t.mate);
    if (!to || w.safe > 0) return;
    const { s } = locate(race.track, to.x, to.z, -1);
    shifted(race, w, along(race.track, w.s, s));
    Object.assign(w, { x: to.x, z: to.z, s, hint: -1, safe: 2.5 });
    fly(race, w, 2 * onward(race), { secs: 0.6, high: 2.4, lat: 1 }); gadget(race, 'pipe', w);
  } },
  // A trampoline. Whichever way it sends them, it sends them high. (A giant goes straight through it. n: how much it's still shaking.)
  { key: 'tramp', reach: 1.9, wide: 2.4, n: (t) => Math.max(0, t.wob), step(race, t, dt) { t.wob -= dt; }, touch(race, t, w) {
    if (w.giant > 0) { gadget(race, 'rip', w); return true; }
    if (w.safe > 0) return false;
    const { rng, track } = race, lim = track.hw - 1, lat = locate(track, w.x, w.z, w.hint).lat + rng.range(-3.5, 3.5);
    t.wob = 1; w.safe = 1.8;
    fly(race, w, (rng() < 0.8 ? rng.range(7, 11) : -rng.range(4, 7)) * onward(race), { secs: 1, high: 5, side: Math.max(-lim, Math.min(lim, lat)), light: true }); gadget(race, 'boing', w);
    return false;
  } },
  // Whoever sits on it wishes they hadn't, and whoever's near enough to have heard has to stop and laugh.
  { key: 'whoopee', reach: 1.2, wide: 1.9, ghostly: true, low: true, loose: true, bag: true, touch(race, t, w) {
    gadget(race, 'whoopee', w);
    if (popped(race, w)) return true;
    w.blush = 1.6; w.spasm = w.queued = null;
    for (const o of race.worms) if (o !== w && o.idx !== t.owner && onRoad(o) && !(o.star > 0) && near(o, w.x, w.z, 11)) { o.laugh = 1.2; o.spasm = o.queued = null; }
    return true;
  } },
  // It's bounced off, and the third time that's the end of it, and there's money and mushrooms everywhere. (n: how many times so far.)
  { key: 'pinata', reach: 1.9, n: (t) => t.hits, touch(race, t, w) {
    if (!again(race, t, w, 0.7)) return false;
    const { rng } = race, d = Math.hypot(w.x - t.x, w.z - t.z) || 1;
    if (++t.hits < 3) { gadget(race, 'whack', w); shove(w, (w.x - t.x) / d, (w.z - t.z) / d, 7); return false; }
    for (let k = 0; k < 11; k++) { const a = rng.range(0, 6.28), r = rng.range(0.8, 4.2); leave(race, k < 8 ? 'cash' : 'shroom', t.x + Math.cos(a) * r, t.z + Math.sin(a) * r, { n: k < 2 ? 1 : 0, grace: 0, life: 25 }); }
    gadget(race, 'burst', w);
    return true;
  } },
  // Up it goes, and when it goes off everyone but whoever lit it stops to look. (n: seconds since it was lit.)
  { key: 'firework', n: (t) => t.age, step(race, t, dt) {
    const was = t.age;
    t.age += dt;
    if (was >= FUSE || t.age < FUSE) return;
    gadget(race, 'bang', null, t);
    for (const o of race.worms) if (o.idx !== t.owner && onRoad(o) && !(o.star > 0) && !(o.boxed > 0)) { o.awed = Math.max(o.awed, 1.7); o.spasm = o.queued = null; }
  } },
  // What somebody's jumped out of. (n: who.)
  { key: 'skin', reach: 1, low: true, loose: true, light: true, bag: true, n: (t) => t.owner, touch: trip(0.6), step: skid },
];
