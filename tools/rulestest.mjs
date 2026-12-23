// Checks the race's own rules, one at a time and with nothing to draw: node tools/rulestest.mjs
// Each check sets up a small race, puts something in it, runs it on for a while and looks at what happened.
import { Race, STEP, bodyOf } from '../src/sim/race.js';
import { TRACKS, locate, pointAt } from '../src/sim/track.js';
import { begin, fling, cutWorm, clearEvent, drop } from '../src/sim/events.js';
import { give, swapPlaces, ITEMS } from '../src/sim/items.js';
import { GENE, GENES, addGene } from '../src/sim/genes.js';
import { MirrorRace, snapshot } from '../src/net/mirror.js';

let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok || more === '' ? '' : '  (' + more + ')')); };
const WORMBOW = TRACKS.findIndex((t) => t.open);
// A race under way, with worms that stay where they're put (or, with ai, that race). gap: how far apart they are along the road.
function make(n, { track = 0, seed = 7, ai = false, gap = 6, racers, events = false } = {}) {
  const r = new Race({ trackDef: TRACKS[track], seed, racers: racers || Array.from({ length: n }, (_, char) => ({ char, human: false })), events });
  r.clock = 0; r.state = 'racing'; r.weather.next = Infinity;
  if (!ai) r.worms.forEach((w, i) => { w.ai = null; put(r, w, 20 + (n - i) * gap); });
  r.step(STEP);
  return r;
}
function put(r, w, s, lat = 0) { const p = pointAt(r.track, s, lat); Object.assign(w, { x: p.x, z: p.z, s: locate(r.track, p.x, p.z, -1).s, prog: s, hint: -1 }); w.look = Math.atan2(p.tx, p.tz); }
function run(r, secs, each) { const seen = []; for (let i = 0; i < Math.round(secs / STEP); i++) { r.step(STEP); seen.push(...r.events); r.events.length = 0; if (each) each(r); } return seen; }
const start = (r, kind, target) => { begin(r, r.weather, kind, target); return r.weather.type; };
const item = (r, w, name) => give(r, w, ITEMS.indexOf(name));
// How far a worm's progress is from agreeing with where it is on the road.
const outBy = (r, w) => { const L = r.track.length, d = w.prog - locate(r.track, w.x, w.z, -1).s; return Math.abs(d - Math.round(d / L) * L); };
const has = (list, type) => list.some((e) => e.type === type);

// ---- being sent somewhere else
for (const track of [0, WORMBOW]) {
  const r = make(2, { track }), w = r.worms[0], s = w.s, prog = w.prog, name = TRACKS[track].name;
  fling(r, w, 55); const seen = run(r, 3), p = pointAt(r.track, s + 55, 0);
  check(`${name}: a worm flung 55 along the road lands there`, Math.hypot(w.x - p.x, w.z - p.z) < 1.5 && !has(seen, 'fall'), `${Math.hypot(w.x - p.x, w.z - p.z).toFixed(1)} away`);
  check(`${name}: and it's 55 further on in the race`, Math.abs(w.prog - prog - 55) < 1.5, (w.prog - prog).toFixed(1));
}
{
  const r = make(2, { gap: 60 }), [a, b] = r.worms;
  item(r, b, 'HOOK'); run(r, 1.5);
  check('a fishing hook brings two worms together, however far apart', Math.hypot(a.x - b.x, a.z - b.z) < 2.5 && outBy(r, a) < 0.5 && outBy(r, b) < 0.5, Math.hypot(a.x - b.x, a.z - b.z).toFixed(1));
}
{
  const r = make(2, { gap: 40 }), [a, b] = r.worms;
  b.spring = { t: 0, s0: b.s, lat: 0 }; b.lift = 0.01;
  const at = [a.x, a.z]; swapPlaces(r, a, b); run(r, 1.5);
  check('a worm changing places in mid-spring stays where it is put', Math.hypot(b.x - at[0], b.z - at[1]) < 1.5);
}
{
  const r = make(1), w = r.worms[0];
  r.holes = [{ x: w.x, z: w.z, r: 2, to: 2.3 }]; run(r, 3);
  check('a worm put back past a sinkhole is where its progress says', !(w.fall > 0) && outBy(r, w) < 0.5, outBy(r, w).toFixed(1));
}

// ---- bubbles
for (const [what, go] of [['a giant', (r, a, b) => { b.giant = 5; }], ['a star', (r, a, b) => { b.star = 5; }], ['a tail stinger', (r, a, b) => { b.mut[GENE.stinger] = 1; b.prog = a.prog + 0.5; }]]) {
  const r = make(2), [a, b] = r.worms;
  put(r, b, a.prog + 0.6); a.shield = 10; go(r, a, b);
  const seen = run(r, 0.8, () => { b.x = a.x + 0.5; b.z = a.z; });
  check(`a bubble saves its worm from ${what} that keeps touching it`, has(seen, 'pop') && !(a.flat > 0) && !(a.stun > 0));
}

// ---- events that can't happen
{
  const r = make(4), ev = r.weather;
  item(r, r.worms[2], 'DECOY'); start(r, 'birds2');
  check('an early bird that takes a decoy instead leaves nothing behind', ev.type === 'none' && !ev.again && !ev.title);
  start(r, 'rain'); check("and the rain after it isn't called an early bird", ev.type === 'rain' && !ev.title && !ev.again);
}
{
  const r = make(4), ev = r.weather;
  start(r, 'birds2'); check('an early bird has its name and another bird to come', ev.type === 'bird' && ev.title === 'birds2' && ev.again);
  const seen = run(r, 13); check('and it takes two worms', seen.filter((e) => e.type === 'eaten').length === 2, seen.filter((e) => e.type === 'eaten').length);
  check('and then its name is gone', ev.type === 'none' && !ev.title && !ev.again);
}
{
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) { const r = make(3, { seed }); r.worms[0].finished = r.worms[1].finished = true; item(r, r.worms[2], 'WHISTLE'); run(r, 1); if (r.weather.type !== 'none' || r.weather.next < 1e9) n++; }
  check('with events off, a whistle with nobody to come for starts nothing', n === 0, n + ' of 60');
}
{
  const r = make(1), ev = r.weather;
  start(r, 'ants'); check("an ant parade with nobody to carry leaves nothing behind", ev.type === 'none' && ev.data === null);
  clearEvent(ev); start(r, 'hail'); run(r, 1); check('and the hail after it is sent to guests', snapshot(r).ev.length > 2);
}

// ---- the bird
{
  const r = make(4), w = r.worms[1];
  start(r, 'bird', 1); run(r, 1); w.finished = true; w.finishTime = r.clock;
  const seen = run(r, 6);
  check('the bird leaves a worm that finished before it came', !w.out && !has(seen, 'eaten') && !has(seen, 'grab') && r.weather.type === 'none');
}
{
  const r = make(4), [a, b] = r.worms;
  a.chains = [1]; b.chains = [0]; b.finished = true; b.finishTime = 1;
  start(r, 'bird', 0); run(r, 6.5);
  check('and leaves a finished worm chained to its prey', a.out && !b.out);
}

// ---- the hand
{
  const r = make(3), w = r.worms[1], s = w.s;
  start(r, 'fisher', 1); run(r, 1); drop(r, w, 'fall'); run(r, 1.2);
  check('the hand leaves a worm that fell off before it got there', !w.spin && w.lift === 0 && Math.abs(w.s - s) < 1);
}
{
  const r = make(3), w = r.worms[1];
  start(r, 'clone', 1); run(r, 1); drop(r, w, 'fall'); run(r, 6);
  check('and makes no clone of it', r.worms.length === 3 && r.weather.type === 'none');
}
{
  const r = make(2), w = r.worms[0];
  Object.assign(w, { magnet: { n: 3, t: 0.7 }, egg: 4, shield: 9, wed: 1, money: 30, hosed: { side: 1, t: 2 }, scarlet: true, patch: 3 });
  cutWorm(r, w); const t = r.worms[2];
  check("a cut-off piece doesn't share what was happening to its worm", !t.magnet && !t.egg && !t.shield && !t.hosed && t.wed < 0);
  check('but does share its money and what it wore', t.money === 15 && w.money === 15 && t.patch + w.patch === 3 && t.half && t.cuts === 1 && !!t.ai);
}
{
  const r = make(2), w = r.worms[0];
  w.mut[GENE.regen] = 1; cutWorm(r, w);
  check('a piece that grows back is a whole worm', r.worms[2].cuts === 0 && r.worms[2].half === false && r.worms[0].half === true);
}

// ---- mutations
{
  const r = make(3), w = r.worms[0];
  w.mut[GENE.head] = 9; w.mut[GENE.long] = 8;
  start(r, 'fused', 0); run(r, 3);
  check('no worm has more than nine of anything', w.mut[GENE.head] === 9 && w.mut[GENE.long] === 9);
  addGene(w.mut, GENE.fur, -2); check('nor fewer than none', w.mut[GENE.fur] === 0);
  check('and its mutations are sent as one digit each', snapshot(r).m[0].length === GENES.length);
}
{
  const r = make(4), ev = r.weather;
  start(r, 'fused', 1); run(r, 6); const first = r.worms.findIndex((w) => w.fusedTo === 1);
  clearEvent(ev); start(r, 'fused', [0, 2, 3].find((i) => i !== first)); run(r, 0.1);
  r.worms[1].fusedTo = -1;
  r.worms[first].fusedTo = 1; r.worms[1].fusedTo = 3; r.worms[3].fusedTo = -1;
  check('a worm fused twice over is part of the last one', bodyOf(r, first) === 3 && bodyOf(r, 3) === 3);
}

// ---- items
{
  const r = make(2), w = r.worms[1];
  w.egg = 0.3; w.magnet = { n: 3, t: 0.2 }; drop(r, w, 'fall'); const n = w.items; run(r, 1.5);
  check("an egg and a magnet wait for a worm that's off the road", w.items === n && w.egg > 0 && w.magnet.n === 3);
  run(r, 4); check('and go off once it is back', w.items > n && !(w.egg > 0));
}
{
  const r = make(2), w = r.worms[0];
  item(r, w, 'HOMING'); run(r, 5);
  check("the leader's homing pebble runs on up the road", r.items.ents.some((e) => e.type === 'homing'));
  run(r, 5); check('until its time is up', !r.items.ents.some((e) => e.type === 'homing'));
}

// ---- weather
{
  const r = make(3), w = r.worms[0];
  w.prog = r.laps * r.track.length - 0.5; put(r, w, w.prog); run(r, 0.1); w.prog += 1; run(r, 3);
  const at = [w.x, w.z], was = r.worms.map((o) => [o.x, o.z]); start(r, 'rain'); run(r, 8);
  check('rain leaves a finished worm to its dancing', w.finished && !(w.fall > 0) && Math.hypot(w.x - at[0], w.z - at[1]) < 0.5, `finished ${w.finished}, moved ${Math.hypot(w.x - at[0], w.z - at[1]).toFixed(1)}`);
  check('and washes the rest about', r.worms.slice(1).every((o, i) => Math.hypot(o.x - was[i + 1][0], o.z - was[i + 1][1]) > 0.5));
}
{
  let fell = 0, seen = [];
  for (let seed = 1; seed <= 8; seed++) { const r = make(3, { track: WORMBOW, seed }); start(r, 'frog'); const got = run(r, 12.5, () => { for (const w of r.worms) if (!r.weather.frog || r.weather.data[2] < 0) put(r, w, 0.0001 + (r.weather.frog ? r.weather.frog.s : w.s), 7.5); }); fell += got.filter((e) => e.type === 'fall').length; seen = seen.concat(got); }
  check('the frog drags nobody off Wormbow Road', fell === 0 && has(seen, 'tongue'), fell + ' fell');
  check("and doesn't sound like the bird", !has(seen, 'grab'));
}
for (const track of [0, WORMBOW]) {
  const r = make(8, { track, ai: true, seed: 11 });
  run(r, 25); start(r, 'reverse'); run(r, 9.9);
  const before = r.worms.filter((w) => !w.out).sort((a, b) => b.prog - a.prog).map((w) => w.idx).join(), back = Math.max(...r.worms.map((w) => w.undone));
  let after = ''; run(r, 0.2, () => { if (r.weather.type === 'none' && !after) after = [...r.worms].sort((a, b) => b.prog - a.prog).map((w) => w.idx).join(); });
  run(r, 3);
  check(`${TRACKS[track].name}: Reverse ends with everyone in the place they had`, back > 10 && before === after, `${before} then ${after}`);
  check(`${TRACKS[track].name}: and where their progress says they are`, r.worms.every((w) => w.lift > 0 || w.fall > 0 || outBy(r, w) < 1), r.worms.map((w) => outBy(r, w).toFixed(1)).join(' '));
  const home = r.worms.map(() => null), L = r.track.length;
  run(r, 150, () => r.worms.forEach((w, i) => { if (w.finished && !home[i]) { const s = locate(r.track, w.x, w.z, -1).s; home[i] = Math.min(s, L - s); } }));
  check(`${TRACKS[track].name}: and they finish at the line`, home.some((h) => h !== null) && home.every((h) => h === null || h < 4), home.map((h) => (h === null ? '-' : h.toFixed(1))).join(' '));
}

// ---- what guests are told
const guest = (r, racers) => { const g = new MirrorRace({ trackDef: r.track.def, racers: racers || r.worms.map((w) => ({ char: w.char, human: w.human })) }); return g; };
const follow = (r, g, secs, each) => { const seen = []; for (let i = 0; i < Math.round(secs / STEP); i++) { r.step(STEP); r.events.length = 0; if (i % 3 === 0) g.onSnap(JSON.parse(JSON.stringify(snapshot(r)))); g.step(STEP); seen.push(...g.events); g.events.length = 0; if (each) each(g); } return seen; };
{
  const r = make(8), g = guest(r);
  start(r, 'fused', 3); follow(r, g, 3); const i = r.worms.findIndex((w) => w.fusedTo === 3);
  check('a guest knows which worm a fused one is in', i >= 0 && bodyOf(g, i) === 3, `${i}: ${bodyOf(g, i)}`);
}
{
  const r = make(4), g = guest(r); let title = '', len = 0;
  start(r, 'birds2'); follow(r, g, 2, () => { title = g.weather.title; });
  check("a guest is told the early bird's name", title === 'birds2');
  const q = make(4), h = guest(q); start(q, 'rain'); follow(q, h, 2, () => { len = h.weather.len; });
  check('and how long the rain will last', Math.abs(len - q.weather.len) < 0.02);
}
{
  const r = make(4), g = guest(r), steps = []; let last = null;
  start(r, 'mower'); follow(r, g, 3, () => { const d = g.weather.data; if (d && d.length) { if (last) steps.push(Math.hypot(d[0] - last[0], d[1] - last[1])); last = [d[0], d[1]]; } });
  const moving = steps.slice(30); check('a guest sees the lawnmower move smoothly', moving.length > 60 && Math.min(...moving) > 0.1 && Math.max(...moving) < 0.8, `${Math.min(...moving).toFixed(2)} to ${Math.max(...moving).toFixed(2)} a step`);
}
{
  const r = make(3), g = guest(r); start(r, 'frog'); r.weather.frog.wait = 0.2;
  { const d = r.weather.data, l = locate(r.track, d[0], d[1], -1); put(r, r.worms[1], l.s, Math.sign(l.lat) * 4); }
  const seen = follow(r, g, 3); check("a guest hears the frog's tongue", has(seen, 'tongue'));
}
console.log(failed ? `${failed} failed` : 'all good');
process.exit(failed ? 1 : 0);
