// The items, one entry each. (Their numbers are their places in this list, and that's how they're sent, so new ones
// go on the end.)
//   key, name   what it's called in the code, and on the screen
//   likely(r)   how likely it is beside the others, for a worm r of the way down the order (0: leading, 1: last)
//   use(race, w, c)  what it does, the moment it's had. c has:
//                 here    where the worm is on the road, pointing the way that's on (acts.js, whereabouts)
//                 leader  whoever's in front of everyone, and front, whoever's just in front of this one
//   can(race, w, c)  whether it's any use just now
//   step(race, w, dt, another)  whatever it goes on doing after that. (It's called all the time for every worm that's racing, so
//               it begins by seeing whether this is one that's had it.) another(w) hands a worm something else out of the boxes
//   touch(race, w, o)  what it does to o when the two of them run into each other (called for every worm that runs into another)
//   birdy       true if it's to do with the bird: it gets rarer as the worms run out
//   inside      false if it can't come out of a mystery egg, or be fetched by a magnet, or wrapped up as a present
// What an item leaves on the road is in things/, and what one leaves a worm with is in states.js. If it does anything
// later that wants a noise or a picture, it says so with gadget (acts.js).
import { locate, pointAt } from '../track.js';
import { GENE, addGene, anyGene } from '../genes/index.js';
import { cure, stopped, unwell } from '../states.js';
import { eventOn } from '../events/index.js';
import { THING } from '../things/index.js';
import { grounded, onRoad, onward, whereabouts, near, hidden, popped, struck, swapPlaces, flatten, cutWorm, canCut, drop, leave, keepIn, fly, ride, along, did, gadget } from '../acts.js';

// Leaves something behind the worm, or sends it on ahead; and the place that's so far on up the road from it, and so far across.
const behind = (race, w, c, type, back, more) => leave(race, type, w.x - c.here.tx * back, w.z - c.here.tz * back, { owner: w.idx, ...more });
const ahead = (race, w, c, type, speed, more) => leave(race, type, w.x + c.here.tx, w.z + c.here.tz, { vx: c.here.tx * speed, vz: c.here.tz * speed, owner: w.idx, grace: 0.6, hint: w.hint, ...more });
const upRoad = (race, c, by, lat = c.here.lat) => pointAt(race.track, c.here.s + by * onward(race), lat);
// (A camouflaged worm is lost sight of half the time, and one that's invisible or under a box was never seen in the first place.)
const unseen = (race, o) => hidden(o) || (!!o.mut[GENE.camo] && race.rng() < 0.5);
// Whether a worm can be got at just now; and whoever's just in front, if it can (or for something it has to be seen for, if it is).
const open = (o) => onRoad(o) && !(o.wolf > 0) && !(o.boxed > 0);
const reachable = (race, w, c) => !!c.front && open(c.front);
const inSight = (race, w, c) => reachable(race, w, c) && !unseen(race, c.front);
const leading = (race, w, c) => !!c.leader && c.leader !== w && open(c.leader) && !unseen(race, c.leader);
// Everyone else who can be got at, wherever they are; and whoever of them is out on the road within that many metres.
const others = (race, w) => race.worms.filter((o) => o !== w && !o.out && !o.finished && !(o.star > 0));
const round = (race, w, r) => others(race, w).filter((o) => onRoad(o) && near(o, w.x, w.z, r));
// The furthest worm up the road that it can get at, within that many metres.
const furthest = (race, w, r) => others(race, w).filter((o) => open(o) && o.prog > w.prog && o.prog - w.prog < r).sort((a, b) => b.prog - a.prog)[0];
// Stops a worm in the middle of whatever it was doing, for a while: it's in one state or another. (Unless it's spared.)
const halt = (race, o, state, secs) => { if (popped(race, o)) return false; o[state] = Math.max(o[state], secs); o.spasm = o.queued = null; return true; };

const ROLLS = 1; // seconds a die does
const throwDie = (race, w) => {
  const l = locate(race.track, w.x, w.z, w.hint), p = pointAt(race.track, l.s + 5.5 * onward(race), l.lat * 0.6), face = 1 + Math.floor(race.rng() * 6);
  leave(race, 'die', p.x, p.z, { face, rolling: ROLLS, life: ROLLS + 2.6 }); w.kit.die = { t: ROLLS, face };
};
export const REEL = 0.55, SWALLOW = 1.2; // seconds a hook takes to reel in, and a pill to go down

export default [
  { key: 'BOOST', name: 'WORMSHROOM', likely: (r) => 1 + 2 * r, use(race, w) { w.boost = 3; } },
  { key: 'PEEL', name: 'SQUIRMANA PEEL', likely: (r) => 0.5 + 3 * (1 - r), use(race, w, c) { behind(race, w, c, 'peel', 1.6, { grace: 1.2, life: 25 }); } },
  { key: 'PEBBLE', name: 'PEBBLE', likely: (r) => 0.5 + 2.5 * (1 - r), use(race, w, c) { ahead(race, w, c, 'pebble', 14, { life: 7 }); } },
  { key: 'HOMING', name: 'HOMING PEBBLE', likely: (r) => 0.6 + 1.5 * r, use(race, w, c) {
    const o = c.front;
    ahead(race, w, c, 'homing', 15, { life: 9, target: o && !o.out && !o.finished && !unseen(race, o) ? o.idx : -1 });
  } },
  { key: 'STAR', name: 'SQUIRM STAR', likely: (r) => 2.2 * r * r, use(race, w) { w.star = 6; } },
  { key: 'ZAP', name: 'LIGHTNING', likely: (r) => 1.3 * r * r, use(race, w) {
    // (It comes back off mirror scales, to whoever sent it.)
    for (const o of others(race, w)) if (!(o.giant > 0) && !popped(race, o)) (o.mut[GENE.scales] ? (struck(race, o), w) : o).shrunk = 5;
    race.events.push({ type: 'zap' });
  } },
  // (There must be somebody ahead to send it after, that it can see.)
  { key: 'MOLE', name: 'MOLE', likely: (r) => (r > 0.3 ? 1.4 * r : 0), can: (race, w, c) => c.leader && c.leader !== w && !unseen(race, c.leader),
    use(race, w, c) { leave(race, 'mole', w.x, w.z, { owner: w.idx, grace: 0.5, life: 14, hint: w.hint, target: c.leader.idx }); } },
  { key: 'GLUE', name: 'GLUE POT', likely: (r) => 0.4 + 2 * (1 - r), use(race, w, c) { behind(race, w, c, 'glue', 2.4, { grace: 1.5, life: 18 }); } },
  // It and the worm in front change places, lap and all (with a moment's sparkle on both).
  { key: 'SWAP', name: 'SWITCHEROO', likely: (r) => (r > 0.15 ? 1.3 * r : 0), can: reachable, use(race, w, c) {
    swapPlaces(race, w, c.front);
    w.star = Math.max(w.star, 0.4); c.front.star = Math.max(c.front.star, 0.4);
  } },
  // One great bound up the road.
  { key: 'SPRING', name: 'SPRING', likely: (r) => 0.7 + 1.1 * r, use(race, w) { fly(race, w, 13 * onward(race), { secs: 0.9, high: 4.6, lat: 0.4, light: true }); } },
  { key: 'BUBBLE', name: 'BUBBLE', likely: () => 0.9, use(race, w) { w.shield = 12; } },
  { key: 'GIANT', name: 'GIANT GRUB', likely: (r) => 1.7 * r * r, use(race, w) { w.giant = 5; } }, // (it flattens whoever it touches: bumps.js)
  { key: 'COMPOST', name: 'COMPOST HEAP', likely: (r) => 0.3 + 1.5 * (1 - r), use(race, w, c) { behind(race, w, c, 'compost', 2.6, { grace: 1.5, life: 15 }); } },
  // Thrown on ahead of it.
  { key: 'SALT', name: 'SALT SHAKER', likely: (r) => 0.3 + 1.5 * (1 - r), use(race, w, c) { const p = upRoad(race, c, 8, c.here.lat * 0.5); leave(race, 'salt', p.x, p.z, { owner: w.idx, grace: 2, life: 12 }); } },
  // It and the worm in front are reeled together, to meet half way.
  { key: 'HOOK', name: 'FISHING HOOK', likely: (r) => (r > 0.1 ? 1.2 * r : 0), can: reachable, use(race, w, c) {
    // (Or all the way to whichever of them's too heavy to shift.)
    const o = c.front, tr = race.track, u = w.mut[GENE.lead] ? 0 : o.mut[GENE.lead] ? 1 : 0.5, p = pointAt(tr, w.s + along(tr, w.s, o.s) * u, c.here.lat + (locate(tr, o.x, o.z, o.hint).lat - c.here.lat) * u);
    for (const [q, side] of [[w, -0.6], [o, 0.6]]) { q.tow = { x0: q.x, z0: q.z, x1: p.x + c.here.tz * side, z1: p.z - c.here.tx * side, t: 0 }; q.spasm = null; }
    leave(race, 'line', w.x, w.z, { from: w.idx, to: o.idx, life: REEL });
  }, step(race, w, dt) {
    const t = w.tow;
    if (!t) return;
    const u = Math.min(1, (t.t += dt / REEL)), e = u * u * (3 - 2 * u);
    w.x = t.x0 + (t.x1 - t.x0) * e; w.z = t.z0 + (t.z1 - t.z0) * e; w.spasm = null;
    if (u >= 1) w.tow = null;
  } },
  { key: 'BROLLY', name: 'LEAF UMBRELLA', likely: () => 0.6, use(race, w) { w.brolly = 10; } }, // rain, hail and sun don't touch it
  { key: 'DECOY', name: 'DECOY WORM', likely: (r) => 0.3 + 1.4 * (1 - r), use(race, w, c) { behind(race, w, c, 'decoy', 2, { grace: 99, life: 20 }); } },
  // Three boxes' worth come to it, one after another. (They wait, if it's off the road.)
  { key: 'MAGNET', name: 'MAGNET', inside: false, likely: (r) => 1.1 * r, use(race, w) { w.magnet = 3; w.kit.pull = 0.9; }, step(race, w, dt, another) {
    if (w.magnet > 0 && grounded(w) && (w.kit.pull -= dt) <= 0) { w.magnet--; w.kit.pull = 0.8; another(w); }
  } },
  // Everyone a little way up the road is sprayed off to one side.
  { key: 'HOSE', name: 'GARDEN HOSE', likely: (r) => (r > 0.2 ? 1.2 * r : 0), use(race, w) {
    for (const o of others(race, w)) if (o.prog > w.prog && o.prog - w.prog < 28 && !o.mut[GENE.lead]) { o.kit.hosed = race.rng() < 0.5 ? -1 : 1; o.soaked = 3; }
    w.hosing = 3;
  }, step(race, w, dt) {
    if (!(w.soaked > 0) || !w.kit.hosed) return;
    const l = locate(race.track, w.x, w.z, w.hint); w.x += l.tz * w.kit.hosed * 4.5 * dt; w.z -= l.tx * w.kit.hosed * 4.5 * dt;
  } },
  // The bird, for whoever's in front.
  { key: 'WHISTLE', name: 'WORM WHISTLE', birdy: true, likely: (r) => 1.2 * r * r, use(race, w, c) { race.summon = { kind: 'bird', target: c.leader && c.leader !== w ? c.leader.idx : undefined }; } },
  // Under the road and up again further on.
  { key: 'SHOVEL', name: 'SHOVEL', likely: (r) => 0.5 + 0.8 * r, use(race, w) { fly(race, w, 8 * onward(race), { secs: 0.9, lat: 0.4 }); w.dug = 0.9; } },
  { key: 'BUNCH', name: 'BANANA BUNCH', likely: (r) => 0.3 + 1.2 * (1 - r), use(race, w, c) {
    for (let k = 0; k < 3; k++) { const a = race.rng.range(0, Math.PI * 2), d = race.rng.range(1.5, 3.5); leave(race, 'peel', w.x - c.here.tx * 2 + Math.cos(a) * d, w.z - c.here.tz * 2 + Math.sin(a) * d, { owner: w.idx, grace: 1.5, life: 25 }); }
  } },
  { key: 'SAUCE', name: 'HOT SAUCE', likely: (r) => 0.3 + 1.2 * r, use(race, w) { w.sauce = 4; }, step(race, w) { if (w.sauce > 0 && !w.spasm && !w.queued) w.queued = 'THRASH'; } }, // (it lunges whether it's told to or not; worm.js has the rest)
  { key: 'MIRROR', name: 'MIRROR', likely: () => 0.6, use(race, w) { w.mirror = 15; } },  // the next thing thrown at it goes back
  // For everyone else: a jolt every second or so.
  { key: 'HICCUPS', name: 'HICCUPS', likely: (r) => 1.3 * r * r, use(race, w) { for (const o of others(race, w)) o.hic = 6; }, step(race, w, dt) {
    if (!(w.hic > 0)) return;
    const was = Math.floor(w.hic); w.hic -= dt;
    if (Math.floor(w.hic) !== was && !(w.stun > 0) && !(w.fall > 0)) { w.stun = 0.3; w.spasm = null; race.events.push({ type: 'hic', idx: w.idx }); }
  } },
  { key: 'COUPON', name: '$1.50', likely: () => 0.5, use(race, w) { w.money += 1.5; } },
  // It hatches into something else in a while. (When it's on the road.)
  { key: 'EGG', name: 'MYSTERY EGG', inside: false, likely: () => 0.7, use(race, w) { w.egg = 5; }, step(race, w, dt, another) { if (w.egg > 0 && grounded(w) && (w.egg -= dt) <= 0) { w.egg = 0; another(w); } } },

  // Off up the road at rooftop height, over everyone's heads, till the fuel runs out.
  { key: 'JETPACK', name: 'JETPACK', likely: (r) => 1.3 * r * r, use(race, w) { w.jet = 2.4; fly(race, w, 26 * onward(race), { secs: 2.4, high: 3.6, lat: 0.3, dazed: 0.3, level: true }); } },
  // Boing, boing, boing. Whoever it comes down on is flattened.
  { key: 'POGO', name: 'POGO STICK', likely: (r) => 0.3 + 0.8 * r, use(race, w) { w.pogo = 4.5; w.kit.landed = false; }, step(race, w) {
    if (!(w.pogo > 0) || !grounded(w) || stopped(w)) return;
    if (w.kit.landed) for (const o of round(race, w, 1.7)) flatten(race, o, 1.6);
    w.kit.landed = true;
    fly(race, w, 4.5 * onward(race), { secs: 0.55, high: 2.4, lat: 0.9 }); gadget(race, 'boing', w);
  } },
  // It goes like clockwork: all by itself, dead straight (worm.js), and slower and slower.
  { key: 'KEY', name: 'WIND-UP KEY', likely: (r) => 0.4 + 0.9 * r, use(race, w) { w.wound = 5; }, step(race, w) { if (w.wound > 0 && !w.spasm && !w.queued) w.queued = 'LURCH'; } },
  // A wave gets up behind it, and carries it along on top. It carries everyone else off to one side.
  { key: 'SURF', name: 'SURFBOARD', likely: (r) => 1.4 * r * r, use(race, w, c) { leave(race, 'wave', w.x, w.z, { owner: w.idx, s: c.here.s - 2 * onward(race), age: 0, life: 2.8, riders: [[w.idx, c.here.lat]] }); } },
  // Stuck to the back of the furthest worm it'll reach, on the end of a rope: it's towed, past whoever's in between.
  { key: 'PLUNGER', name: 'PLUNGER', likely: (r) => (r > 0.1 ? 1.1 * r : 0), can: (race, w) => !!furthest(race, w, 32), use(race, w) { const o = furthest(race, w, 32); leave(race, 'plunger', o.x, o.z, { owner: w.idx, target: o.idx, life: 5.5 }); } },
  // It stops for one, and nobody would dream of interrupting. When it's done there's nothing the matter with it at all.
  { key: 'TEA', name: 'CUP OF TEA', likely: (r) => 0.4 + 0.4 * r, use(race, w) { w.tea = 1.6; w.spared = 2; w.spasm = w.queued = null; }, step(race, w, dt) {
    if (w.tea > 0 && (w.tea -= dt) <= 0) { w.tea = 0; cure(w); w.boost = Math.max(w.boost, 4); gadget(race, 'refreshed', w); }
  } },
  // Under a box, it's just a box. Nobody goes after a box. (If anybody runs into it, the game's up.)
  { key: 'BOX', name: 'CARDBOARD BOX', likely: (r) => 0.3 + 1.1 * (1 - r), use(race, w) { w.boxed = 10; }, touch(race, w, o) {
    if (!(w.boxed > 0)) return;
    w.boxed = 0; gadget(race, 'unbox', w);
    if (!(o.star > 0)) halt(race, o, 'gasp', 1);
  } },
  // A dollar, each time something happens to it.
  { key: 'INSURANCE', name: 'INSURANCE', likely: (r) => 0.4 + 0.6 * (1 - r), use(race, w) { w.insured = 25; }, step(race, w) {
    const ill = w.fall > 0 || unwell(w);
    if (ill && !w.kit.ill && w.insured > 0) { w.money += 1; gadget(race, 'claim', w); }
    w.kit.ill = ill;
  } },
  // Down in one. It takes a moment to work.
  { key: 'PILL', name: 'MYSTERY PILL', likely: () => 0.9, use(race, w) { w.pill = SWALLOW; }, step(race, w, dt) {
    if (!(w.pill > 0) || (w.pill -= dt) > 0) return;
    w.pill = 0;
    const gene = anyGene(race.rng); addGene(w.mut, gene); race.events.push({ type: 'mutation', idx: w.idx, gene });
  } },
  // It goes forward as many hops as it's thrown. On a six it goes again. On a one it goes to jail.
  { key: 'DICE', name: 'DICE', likely: () => 0.8, use(race, w) { throwDie(race, w); }, step(race, w, dt) {
    if (w.kit.die && (w.kit.die.t -= dt) <= 0) {
      const n = w.kit.die.face; w.kit.die = null;
      if (n === 1) { w.kit.hops = 0; w.caged = Math.max(w.caged, 2.4); w.spasm = null; gadget(race, 'jail', w); } else { w.kit.hops = n; w.kit.rolls = n === 6; }
    }
    if (!(w.kit.hops > 0) || !grounded(w) || stopped(w)) return;
    fly(race, w, 4.2 * onward(race), { secs: 0.38, high: 1.2, lat: 0.9 }); gadget(race, 'hop', w);
    if (--w.kit.hops <= 0 && w.kit.rolls) { w.kit.rolls = false; throwDie(race, w); }
  } },
  // Whoever's leading goes wherever it's sent: round and round in circles (race.js).
  { key: 'REMOTE', name: 'REMOTE CONTROL', likely: (r) => 1.2 * r, can: leading, use(race, w, c) { if (!popped(race, c.leader)) c.leader.remote = 3.2; w.zapper = 3.2; }, step(race, w) { if (w.remote > 0 && !w.spasm && !w.queued) w.queued = 'THRASH'; } },
  // They're for whatever's holding it back, if it's on a chain. If it isn't, they're for whoever's in front. (things/, shears.)
  { key: 'SHEARS', name: 'GARDEN SHEARS', likely: (r) => 0.15 + 0.45 * r, can: (race, w, c) => w.chains.length > 0 || (inSight(race, w, c) && canCut(race, c.front)), use(race, w, c) {
    const o = w.chains.length ? w : c.front; leave(race, 'shears', o.x, o.z, { owner: w.idx, target: o.idx, life: 1 });
  } },
  // A doll, with a familiar face. It's given a good shake, and so is whoever's in front.
  { key: 'DOLL', name: 'RAG DOLL', likely: (r) => (r > 0.1 ? 1.1 * r : 0), can: inSight, use(race, w, c) {
    const o = c.front;
    if (halt(race, o, 'shaken', 2.4)) { w.doll = o.idx + 1; o.kit.shakes = { lat: locate(race.track, o.x, o.z, o.hint).lat, t: 0 }; }
  }, step(race, w, dt) {
    if (w.doll > 0 && !(race.worms[w.doll - 1].shaken > 0)) w.doll = 0;
    const q = w.kit.shakes, lim = race.track.hw - 1;
    if (!q) return;
    if (!(w.shaken > 0) || w.fall > 0 || w.flight) { w.kit.shakes = null; w.shaken = 0; if (!w.flight) { w.lift = 0; w.stun = Math.max(w.stun, 0.4); } return; }
    q.t += dt;
    ride(race, w, w.s, Math.max(-lim, Math.min(lim, q.lat + 3 * Math.sin(q.t * 7.5))), 0.4 + 2.2 * Math.abs(Math.sin(q.t * 6)));
  } },
  // Dropped on whoever's in front, who's on the other end of the chain. It can be dragged, just about.
  { key: 'ANCHOR', name: 'ANCHOR', likely: (r) => (r > 0.1 ? 1.1 * r : 0), can: inSight, use(race, w, c) { if (popped(race, c.front)) return; const l = locate(race.track, c.front.x, c.front.z, c.front.hint), p = pointAt(race.track, l.s, l.lat + (l.lat > 0 ? -1.6 : 1.6)); leave(race, 'anchor', p.x, p.z, { owner: w.idx, target: c.front.idx, life: 4.6, age: 0 }); } },
  // Everyone near enough to hear it has to stop and join in. (Glass can't take the high notes.)
  { key: 'KARAOKE', name: 'KARAOKE MACHINE', likely: (r) => 0.3 + 0.7 * r, can: (race, w) => round(race, w, 20).length > 0, use(race, w) {
    w.karaoke = 2.2;
    for (const o of round(race, w, 20)) { if (!halt(race, o, 'sing', 2)) continue; if (o.mut[GENE.glass] && canCut(race, o)) { did(race, o, 'glass'); cutWorm(race, o); } }
  } },
  // The sun, through a giant magnifying glass, on whoever's leading. (There has to be some sun.)
  { key: 'MAGNIFIER', name: 'MAGNIFYING GLASS', likely: (r) => 1.1 * r, can: (race, w, c) => leading(race, w, c) && !eventOn(race).wet && !eventOn(race).dark, use(race, w, c) { c.leader.sunned = 3.4; }, step(race, w, dt) {
    if (!(w.sunned > 0) || w.brolly > 0 || w.star > 0 || w.boxed > 0 || w.mut[GENE.frosty]) return;
    if (w.mut[GENE.photo]) { w.boost = Math.max(w.boost, 0.3); return; } // (it couldn't be happier)
    w.heat += 0.36 * (w.mut[GENE.vampire] ? 3 : 1) * dt;
    if (Math.floor(w.sunned * 2.5) !== Math.floor((w.sunned + dt) * 2.5)) { w.hurts++; gadget(race, 'singe', w); }
    if (w.heat >= 1) { w.heat = 0; w.sunned = 0; drop(race, w, 'die'); }
  } },
  // Out, and back, and whoever's in the way gets it twice. It's caught and thrown again, if it's caught. (things/)
  { key: 'BOOMERANG', name: 'BOOMERANG', likely: () => 0.9, use(race, w, c) { leave(race, 'boomerang', w.x, w.z, { owner: w.idx, grace: 0.7, life: 12, hint: w.hint, lat: c.here.lat, s: c.here.s, side: race.rng() < 0.5 ? -1 : 1, goes: 3, age: 0 }); } },
  // Right down the middle.
  { key: 'BOWLING', name: 'BOWLING BALL', likely: (r) => 0.2 + r, use(race, w, c) { leave(race, 'ball', w.x, w.z, { owner: w.idx, grace: 9, life: 5.5, s: c.here.s + 1.5 * onward(race), lat: c.here.lat * 0.7, pins: 0 }); } },
  // It goes off in a while, in the hands of whoever's got it: and it's passed on by touching.
  { key: 'POTATO', name: 'HOT POTATO', likely: (r) => 0.6 + 0.2 * r, use(race, w) { w.potato = 9; w.kit.passed = race.clock + 0.5; }, touch(race, w, o) {
    if (!(w.potato > 0) || o.potato > 0 || race.clock < (w.kit.passed || 0)) return;
    o.potato = w.potato; o.kit.passed = race.clock + 0.9; w.potato = 0; gadget(race, 'pass', o);
  }, step(race, w, dt) {
    if (!(w.potato > 0) || (w.potato -= dt) > 0) return;
    w.potato = 0; gadget(race, 'mash', w);
    // (Mash, everywhere.)
    for (const o of [w, ...round(race, w, 4)]) if (o === w || !popped(race, o)) o.splat = Math.max(o.splat, o === w ? 3 : 2);
    if (!(w.star > 0) && !popped(race, w)) { w.heat = Math.min(0.9, w.heat + 0.35); fly(race, w, -3 * onward(race), { secs: 0.8, high: 3, lat: 1, dazed: 0.8 }); }
  } },
  // Two holes, and whatever goes down one comes up the other, whichever way that is. (It goes first.)
  { key: 'HOLES', name: 'PORTABLE HOLES', likely: (r) => 0.25 + 0.9 * r, use(race, w, c) {
    const far = upRoad(race, c, 22, race.rng.range(-0.5, 0.5) * race.track.hw), a = leave(race, 'portal', w.x, w.z, { life: 14 }), b = leave(race, 'portal', far.x, far.z, { life: 14 });
    a.mate = b.id; b.mate = a.id;
  } },
  // Left where it is. It's on it first, and so it's first off it.
  { key: 'TRAMPOLINE', name: 'TRAMPOLINE', likely: (r) => 0.6 + 0.4 * r, use(race, w) { leave(race, 'tramp', w.x, w.z, { life: 22, wob: 0 }); } },
  { key: 'WHOOPEE', name: 'WHOOPEE CUSHION', likely: (r) => 0.3 + 1.6 * (1 - r), use(race, w, c) { behind(race, w, c, 'whoopee', 2, { grace: 1.5, life: 25 }); } },
  // Hung up a little way ahead: three good whacks and it's raining sweets and money.
  { key: 'PINATA', name: 'PINATA', likely: () => 0.8, use(race, w, c) { const p = upRoad(race, c, 13, race.rng.range(-0.4, 0.4) * race.track.hw); leave(race, 'pinata', p.x, p.z, { owner: w.idx, life: 40, hits: 0 }); } },
  // Up it goes, and everyone else stops to watch.
  { key: 'FIREWORK', name: 'FIREWORK', likely: (r) => 1.2 * r * r, use(race, w, c) { const p = upRoad(race, c, 18, 0); leave(race, 'firework', p.x, p.z, { owner: w.idx, life: 4, age: 0 }); } },
  // One each, for everyone else. It's better to give than to receive.
  { key: 'PRESENTS', name: 'PRESENTS', inside: false, likely: () => 0.6, can: (race, w) => others(race, w).length > 0, use(race, w) { for (const o of others(race, w)) o.gift = race.rng.range(0.9, 2); w.boost = Math.max(w.boost, 1.5); },
    step(race, w, dt, another) { if (w.gift > 0 && grounded(w) && (w.gift -= dt) <= 0) { w.gift = 0; gadget(race, 'unwrap', w); another(w); } } },
  // Everyone near enough jumps out of their skin. (Unless they were asleep: it only wakes them up.)
  { key: 'ALARM', name: 'ALARM CLOCK', likely: () => 0.8, can: (race, w) => round(race, w, 18).length > 0, use(race, w) {
    w.ringing = 1.3; w.asleep = 0;
    for (const o of round(race, w, 18)) {
      if (o.asleep > 0) { o.asleep = 0; continue; }
      if (popped(race, o)) continue;
      leave(race, 'skin', o.x, o.z, { owner: o.idx, grace: 2, life: 14 }); o.hurts++;
      fly(race, o, -1.5 * onward(race), { secs: 0.8, high: 3.6, lat: 1, dazed: 0.5 });
    }
  } },
  // Everything lying about up the road goes up the pipe, and whoever's in front is dragged back towards it. Then the bag bursts.
  { key: 'VACUUM', name: 'VACUUM CLEANER', likely: (r) => 0.3 + 0.7 * r, use(race, w) { w.vac = 2.6; w.kit.bag = []; }, step(race, w, dt) {
    if (!w.kit.bag) return;
    // (How far off something is, if it's in front of the nozzle; and moving it that much nearer.)
    const { tx, tz, s } = whereabouts(race, w), off = (q, far) => { const on = along(race.track, s, locate(race.track, q.x, q.z, -1).s) * onward(race); return on > -1.5 && on < far ? Math.max(0.01, Math.hypot(q.x - w.x, q.z - w.z)) : 0; };
    const pull = (q, d, by) => { const k = Math.min(1, by / d); q.x += (w.x - q.x) * k; q.z += (w.z - q.z) * k; };
    if (w.vac > 0) {
      for (const t of [...race.things]) {
        const { bag, prize } = THING[t.type], d = bag || prize ? off(t, 26) : 0;
        if (!d) continue;
        pull(t, d, 20 * dt);
        if (prize) continue; // (that's as good as picked up)
        t.owner = w.idx; t.grace = 0.5;
        if (d < 1.3) { race.things.splice(race.things.indexOf(t), 1); w.kit.bag.push(t); }
      }
      for (const o of round(race, w, 12)) { const d = o.mut[GENE.lead] ? 0 : off(o, 12); if (d > 1.4) pull(o, d, 3.4 * (1 - d / 14) * dt); }
      return;
    }
    const out = [...w.kit.bag, leave(race, 'cloud', 0, 0, { n: 1, life: 4 })];
    for (const t of out) { const a = race.rng.range(-2.6, 2.6), b = race.rng.range(2.5, 6); Object.assign(t, { x: w.x - tx * b + tz * a, z: w.z - tz * b - tx * a, vx: 0, vz: 0, owner: w.idx, grace: 2, life: Math.max(4, Math.min(20, t.life)) }); keepIn(race, t); }
    race.things.push(...w.kit.bag); w.kit.bag = null; gadget(race, 'bag', w);
  } },
];
