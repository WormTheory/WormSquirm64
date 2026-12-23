// The items, one entry each. (Their numbers are their places in this list, and that's how they're sent, so new ones
// go on the end.)
//   key, name   what it's called in the code, and on the screen
//   likely(r)   how likely it is beside the others, for a worm r of the way down the order (0: leading, 1: last)
//   use(race, w, c)  what it does, the moment it's had. c has:
//                 here    where the worm is on the road (track.js, locate)
//                 leader  whoever's in front of everyone, and front, whoever's just in front of this one
//   can(race, w, c)  whether it's any use just now (it's a wormshroom instead if not)
//   birdy       true if it's to do with the bird: it gets rarer as the worms run out
//   inside      false if it can't come out of a mystery egg, or be fetched by a magnet
// What an item leaves on the road is in things/, and what one leaves a worm with is in states.js.
import { locate, pointAt } from '../track.js';
import { GENE } from '../genes/index.js';
import { grounded, popped, struck, swapPlaces, leave, fly, along } from '../acts.js';

// Leaves something behind the worm, or sends it on ahead.
const behind = (race, w, c, type, back, more) => leave(race, type, w.x - c.here.tx * back, w.z - c.here.tz * back, { owner: w.idx, ...more });
const ahead = (race, w, c, type, speed, more) => leave(race, type, w.x + c.here.tx, w.z + c.here.tz, { vx: c.here.tx * speed, vz: c.here.tz * speed, owner: w.idx, grace: 0.6, hint: w.hint, ...more });
// Whoever's just in front, if it can be got at.
const reachable = (race, w, c) => !!c.front && !c.front.out && !c.front.finished && grounded(c.front) && !(c.front.wolf > 0);
// (A camouflaged worm is lost sight of half the time, and an invisible one was never seen in the first place.)
const unseen = (race, o) => !!o.mut[GENE.unseen] || (!!o.mut[GENE.camo] && race.rng() < 0.5);
// Everyone else who can be got at.
const others = (race, w) => race.worms.filter((o) => o !== w && !o.out && !o.finished && !(o.star > 0));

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
  { key: 'SPRING', name: 'SPRING', likely: (r) => 0.7 + 1.1 * r, use(race, w) { fly(race, w, 13, { secs: 0.9, high: 4.6, lat: 0.4, light: true }); } },
  { key: 'BUBBLE', name: 'BUBBLE', likely: () => 0.9, use(race, w) { w.shield = 12; } },
  { key: 'GIANT', name: 'GIANT GRUB', likely: (r) => 1.7 * r * r, use(race, w) { w.giant = 5; } }, // (it flattens whoever it touches: bumps.js)
  { key: 'COMPOST', name: 'COMPOST HEAP', likely: (r) => 0.3 + 1.5 * (1 - r), use(race, w, c) { behind(race, w, c, 'compost', 2.6, { grace: 1.5, life: 15 }); } },
  // Thrown on ahead of it.
  { key: 'SALT', name: 'SALT SHAKER', likely: (r) => 0.3 + 1.5 * (1 - r), use(race, w, c) { const p = pointAt(race.track, c.here.s + 8, c.here.lat * 0.5); leave(race, 'salt', p.x, p.z, { owner: w.idx, grace: 2, life: 12 }); } },
  // It and the worm in front are reeled together, to meet half way.
  { key: 'HOOK', name: 'FISHING HOOK', likely: (r) => (r > 0.1 ? 1.2 * r : 0), can: reachable, use(race, w, c) {
    // (Or all the way to whichever of them's too heavy to shift.)
    const o = c.front, tr = race.track, u = w.mut[GENE.lead] ? 0 : o.mut[GENE.lead] ? 1 : 0.5, p = pointAt(tr, w.s + along(tr, w.s, o.s) * u, c.here.lat + (locate(tr, o.x, o.z, o.hint).lat - c.here.lat) * u);
    for (const [q, side] of [[w, -0.6], [o, 0.6]]) { q.tow = { x0: q.x, z0: q.z, x1: p.x + c.here.tz * side, z1: p.z - c.here.tx * side, t: 0 }; q.spasm = null; }
  } },
  { key: 'BROLLY', name: 'LEAF UMBRELLA', likely: () => 0.6, use(race, w) { w.brolly = 10; } }, // rain, hail and sun don't touch it
  { key: 'DECOY', name: 'DECOY WORM', likely: (r) => 0.3 + 1.4 * (1 - r), use(race, w, c) { behind(race, w, c, 'decoy', 2, { grace: 99, life: 20 }); } },
  { key: 'MAGNET', name: 'MAGNET', inside: false, likely: (r) => 1.1 * r, use(race, w) { w.magnet = { n: 3, t: 0.7 }; } }, // three boxes' worth come to it, one after another
  // Everyone a little way up the road is sprayed off to one side.
  { key: 'HOSE', name: 'GARDEN HOSE', likely: (r) => (r > 0.2 ? 1.2 * r : 0), use(race, w) {
    for (const o of others(race, w)) if (o.prog > w.prog && o.prog - w.prog < 28 && !o.mut[GENE.lead]) o.hosed = { side: race.rng() < 0.5 ? -1 : 1, t: 3 };
  } },
  // The bird, for whoever's in front.
  { key: 'WHISTLE', name: 'WORM WHISTLE', birdy: true, likely: (r) => 1.2 * r * r, use(race, w, c) { race.summon = { kind: 'bird', target: c.leader && c.leader !== w ? c.leader.idx : undefined }; } },
  // Under the road and up again further on.
  { key: 'SHOVEL', name: 'SHOVEL', likely: (r) => 0.5 + 0.8 * r, use(race, w) { fly(race, w, 8, { secs: 0.9, lat: 0.4 }); w.dug = 0.9; } },
  { key: 'BUNCH', name: 'BANANA BUNCH', likely: (r) => 0.3 + 1.2 * (1 - r), use(race, w, c) {
    for (let k = 0; k < 3; k++) { const a = race.rng.range(0, Math.PI * 2), d = race.rng.range(1.5, 3.5); leave(race, 'peel', w.x - c.here.tx * 2 + Math.cos(a) * d, w.z - c.here.tz * 2 + Math.sin(a) * d, { owner: w.idx, grace: 1.5, life: 25 }); }
  } },
  { key: 'SAUCE', name: 'HOT SAUCE', likely: (r) => 0.3 + 1.2 * r, use(race, w) { w.sauce = 4; } },
  { key: 'MIRROR', name: 'MIRROR', likely: () => 0.6, use(race, w) { w.mirror = 15; } },  // the next thing thrown at it goes back
  { key: 'HICCUPS', name: 'HICCUPS', likely: (r) => 1.3 * r * r, use(race, w) { for (const o of others(race, w)) o.hic = 6; } }, // for everyone else
  { key: 'COUPON', name: '$1.50', likely: () => 0.5, use(race, w) { w.money += 1.5; } },
  { key: 'EGG', name: 'MYSTERY EGG', inside: false, likely: () => 0.7, use(race, w) { w.egg = 5; } }, // it hatches into something else in a while
];
