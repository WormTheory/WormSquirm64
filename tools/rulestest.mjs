// Checks the race's own rules, one at a time and with nothing to draw: node tools/rulestest.mjs
// Each check sets up a small race, puts something in it, runs it on for a while and looks at what happened.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEP, bodyOf } from '../src/sim/race.js';
import { TRACKS, locate, pointAt } from '../src/sim/track.js';
import { clearEvent, EVENTS } from '../src/sim/events/index.js';
import { fling, fly, cutWorm, drop, swapPlaces, leave } from '../src/sim/acts.js';
import { give, ITEMS, ITEM_NAMES } from '../src/sim/items/index.js';
import { MUTATIONS, GENE, GENES, GENE_NAMES, addGene } from '../src/sim/genes/index.js';
import { STATES } from '../src/sim/states.js';
import { THING, THINGS } from '../src/sim/things/index.js';
import { Carry, keyOf } from '../src/sim/carry.js';
import { EVENT_LOOKS } from '../src/looks/events/index.js';
import GENE_LOOKS from '../src/looks/genes/index.js';
import THING_LOOKS from '../src/looks/things/index.js';
import { STATE_LOOKS } from '../src/looks/states.js';
import { ITEM_SOUNDS } from '../src/sound/items.js';
import { DEED_SOUNDS, LUNGE_SOUNDS } from '../src/sound/genes.js';
import { MirrorRace } from '../src/net/mirror.js';
import { snapshot } from '../src/net/pack.js';
import { make, put, run, start, item, outBy, has, check, done, WORMBOW } from './bench.mjs';

// ---- the files: none of them imports itself, however far round. (Two that need each other to be ready first can stop the whole
// game from starting, and whether they do depends on which happens to be asked for first.)
{
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../src'), files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => resolve(root, f)), circles = [], been = {};
  const needs = (f) => [...readFileSync(f, 'utf8').matchAll(/^(?:import|export)\b[^'"`;]*?'(\.[^']+)'/gm)].map((m) => resolve(dirname(f), m[1])).filter((g) => files.includes(g));
  const visit = (f, way) => { if (been[f] === 'done') return; if (been[f]) { circles.push([...way.slice(way.indexOf(f)), f].map((g) => relative(root, g)).join(' > ')); return; } been[f] = 'on the way'; for (const g of needs(f)) visit(g, [...way, f]); been[f] = 'done'; };
  files.forEach((f) => visit(f, []));
  check('no file imports itself, however far round', files.length > 50 && circles.length === 0, circles.join('; '));
}

// ---- the tables: every entry has a name, a look and a sound, and no look is left without an entry
{
  const none = (list) => list.length === 0, twice = (l) => l.filter((k, i) => l.indexOf(k) !== i), keys = EVENTS.map((d) => d.key), all = (what, list) => check(what, none(list), list.join(', '));
  all('no two entries of a table share a key', [keys, ITEMS, GENES, THINGS].flatMap(twice));
  all('every event has a name for its switch and words for the banner', EVENTS.filter((d) => !d.name || !d.banner).map((d) => d.key));
  all('no two events have the same name', twice(EVENTS.map((d) => d.name)));
  all('every event has a look, and notes to start with', keys.filter((k) => !EVENT_LOOKS[k] || !EVENT_LOOKS[k].sting));
  all('every visit from the hand has something for it to hold', EVENTS.filter((d) => d.visit && !(EVENT_LOOKS[d.key] || {}).held).map((d) => d.key));
  all('every item has a name, and a noise of its own', ITEMS.filter((k, i) => !ITEM_NAMES[i] || (k !== 'ZAP' && !ITEM_SOUNDS[k]))); // (lightning's noise comes from the lightning)
  all('every mutation has a name, and shows on the worm', MUTATIONS.filter((g) => !g.name || !(GENE_LOOKS[g.key] || g.length || g.girth)).map((g) => g.key));
  all('everything that can be left on the road can be seen', THINGS.filter((k) => !THING_LOOKS[k]));
  all('no look, or noise, is for something that isn\'t there', [[EVENT_LOOKS, keys], [GENE_LOOKS, GENES], [THING_LOOKS, THINGS], [STATE_LOOKS, Object.keys(STATES)], [ITEM_SOUNDS, ITEMS], [DEED_SOUNDS, GENES], [LUNGE_SOUNDS, GENES]].flatMap(([looks, l]) => Object.keys(looks).filter((k) => !l.includes(k))));
  all('whatever shows on a worm is told to guests', Object.keys(STATE_LOOKS).filter((k) => !STATES[k].tell));
}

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
  fly(r, b, 13, { secs: 0.9, high: 4.6 });
  const at = [a.x, a.z]; swapPlaces(r, a, b); run(r, 1.5);
  check('a worm changing places in mid-spring stays where it is put', Math.hypot(b.x - at[0], b.z - at[1]) < 1.5);
}
{
  const r = make(1), w = r.worms[0];
  leave(r, 'hole', w.x, w.z, { r: 2, to: 2.3 }); run(r, 3);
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
  check('an early bird that takes a decoy instead leaves nothing behind', ev.type === 'none' && !ev.parts.length && !ev.title);
  start(r, 'rain'); check("and the rain after it isn't called an early bird", ev.type === 'rain' && !ev.title && !ev.parts.length);
}
{
  const r = make(4), ev = r.weather;
  start(r, 'birds2'); check('an early bird has its name and another bird to come', ev.type === 'bird' && ev.title === 'birds2' && ev.parts.length === 1);
  const seen = run(r, 13); check('and it takes two worms', seen.filter((e) => e.type === 'eaten').length === 2, seen.filter((e) => e.type === 'eaten').length);
  check('and then its name is gone', ev.type === 'none' && !ev.title && !ev.parts.length);
}
{
  let n = 0;
  for (let seed = 1; seed <= 60; seed++) { const r = make(3, { seed }); r.worms[0].finished = r.worms[1].finished = true; item(r, r.worms[2], 'WHISTLE'); run(r, 1); if (r.weather.type !== 'none' || r.weather.next < 1e9) n++; }
  check('with events off, a whistle with nobody to come for starts nothing', n === 0, n + ' of 60');
}
{
  const r = make(1), ev = r.weather;
  start(r, 'ants'); check("an ant parade with nobody to carry leaves nothing behind", ev.type === 'none' && !ev.data);
  clearEvent(ev); start(r, 'hail'); run(r, 1); check('and the hail after it is sent to guests', snapshot(r).ev.length > 4);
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
  check('the hand leaves a worm that fell off before it got there', !w.flight && w.lift === 0 && Math.abs(w.s - s) < 1);
}
{
  const r = make(3), w = r.worms[1];
  start(r, 'clone', 1); run(r, 1); drop(r, w, 'fall'); run(r, 6);
  check('and makes no clone of it', r.worms.length === 3 && r.weather.type === 'none');
}
{
  const r = make(2), w = r.worms[0];
  Object.assign(w, { magnet: 3, egg: 4, shield: 9, wed: 1, money: 30, soaked: 2, scarlet: true, patch: 3 });
  cutWorm(r, w); const t = r.worms[2];
  check("a cut-off piece doesn't share what was happening to its worm", !t.magnet && !t.egg && !t.shield && !t.soaked && t.wed < 0);
  check('but does share its money and what it wore', t.money === 15 && w.money === 15 && t.patch + w.patch === 3 && t.cuts === 1 && !!t.ai);
}
{
  const r = make(2), w = r.worms[0];
  w.mut[GENE.regen] = 1; cutWorm(r, w);
  check('a piece that grows back is a whole worm', r.worms[2].cuts === 0 && r.worms[0].cuts === 1);
}

// ---- mutations
{
  const r = make(3), w = r.worms[0];
  w.mut[GENE.head] = 9; w.mut[GENE.long] = 8;
  start(r, 'fused', 0); run(r, 3);
  check('no worm has more than nine of anything', w.mut[GENE.head] === 9 && w.mut[GENE.long] === 9);
  addGene(w.mut, GENE.fur, -2); check('nor fewer than none', w.mut[GENE.fur] === 0);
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
  w.egg = 0.3; w.magnet = 3; w.kit.pull = 0.2; drop(r, w, 'fall'); const n = w.items; run(r, 1.5);
  check("an egg and a magnet wait for a worm that's off the road", w.items === n && w.egg > 0 && w.magnet === 3);
  run(r, 4); check('and go off once it is back', w.items > n && !(w.egg > 0));
}
{
  const r = make(2), w = r.worms[0];
  item(r, w, 'HOMING'); run(r, 5);
  check("the leader's homing pebble runs on up the road", r.things.some((e) => e.type === 'homing'));
  run(r, 5); check('until its time is up', !r.things.some((e) => e.type === 'homing'));
}

// ---- what's left on the road, dropped well past the edge of it and still going
for (const track of [0, WORMBOW]) {
  const r = make(1, { track }), tr = r.track, flat = THINGS.filter((k) => THING[k].wide), past = [];
  for (const type of flat) for (const side of [-1, 1]) { const p = pointAt(tr, 80, side * (tr.hw + 3)); leave(r, type, p.x, p.z, { r: 2, to: 2.3, vx: p.tz * side * 6, vz: -p.tx * side * 6 }); }
  run(r, 1);
  for (const t of r.things) { const over = Math.abs(locate(tr, t.x, t.z, -1).lat) + THING[t.type].wide - tr.hw - 1; if (over > 0.05) past.push(`${t.type} by ${over.toFixed(1)} m`); }
  check(`${TRACKS[track].name}: whatever lies on the road stays inside the walls, or on it if there aren't any`, r.things.length === flat.length * 2 && past.length === 0, past.join(', ') || `${r.things.length} of ${flat.length * 2} left`);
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
  run(r, 25); start(r, 'reverse');
  const places = () => [...r.worms].sort((a, b) => b.prog - a.prog).map((w) => w.idx).join();
  let before = '', after = '', back = 0; run(r, 10.1, () => { if (r.weather.type === 'reverse') { before = places(); back = Math.max(...r.worms.map((w) => w.undone)); } else if (!after) after = places(); });
  run(r, 3);
  check(`${TRACKS[track].name}: Reverse ends with everyone in the place they had`, back > 10 && before === after, `${before} then ${after}`);
  check(`${TRACKS[track].name}: and where their progress says they are`, r.worms.every((w) => w.lift > 0 || w.fall > 0 || outBy(r, w) < 1), r.worms.map((w) => outBy(r, w).toFixed(1)).join(' '));
  const home = r.worms.map(() => null), L = r.track.length;
  run(r, 150, () => r.worms.forEach((w, i) => { if (w.finished && !home[i]) { const s = locate(r.track, w.x, w.z, -1).s; home[i] = Math.min(s, L - s); } }));
  check(`${TRACKS[track].name}: and they finish at the line`, home.some((h) => h !== null) && home.every((h) => h === null || h < 4), home.map((h) => (h === null ? '-' : h.toFixed(1))).join(' '));
}

// ---- what guests are told
const guest = (r, racers) => { const g = new MirrorRace({ trackDef: r.track.def, racers: racers || r.worms.map((w) => ({ char: w.char, human: w.human })) }); return g; };
const follow = (r, g, secs, each) => { const seen = []; let said = []; for (let i = 0; i < Math.round(secs / STEP); i++) { r.step(STEP); said.push(...r.events); r.events.length = 0; if (i % 3 === 0) { g.onSnap(JSON.parse(JSON.stringify(snapshot(r, said)))); said = []; } g.step(STEP); seen.push(...g.events); g.events.length = 0; if (each) each(g); } return seen; };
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
{
  // Whatever's true of a worm is true of it on a guest's screen, for everything that's told.
  const r = make(4), g = guest(r), w = r.worms[2], told = Object.keys(STATES).filter((k) => STATES[k].tell);
  for (const k of told) w[k] = k === 'heat' ? 0.5 : 3;
  Object.assign(w, { money: 31.5, scarlet: true, glam: true, wed: 0, chains: [0] }); Object.assign(r.worms[0], { wed: 2, chains: [2] }); addGene(w.mut, GENE.wings, 2); addGene(w.mut, GENES.length - 1);
  r.weather.type = 'heat'; r.weather.len = 9; const s = snapshot(r); clearEvent(r.weather); // (heat, or it would cool)
  g.onSnap(JSON.parse(JSON.stringify(s))); g.onSnap(JSON.parse(JSON.stringify({ ...s, c: s.c + 0.05 }))); g.step(STEP);
  const v = g.worms[2], wrong = told.filter((k) => (STATES[k].tell === 'n' ? v[k] !== w[k] : !(v[k] > 0)));
  check('a guest knows everything that can be the matter with a worm', !wrong.length, wrong.join(' '));
  check('and its money, its letter, its makeover, its mutations and its ties', v.money === 31.5 && v.scarlet && v.glam && v.wed === 0 && g.worms[0].wed === 2 && v.chains.join() === '0' && v.mut.join() === w.mut.join());
}
{
  // Nonsense from somebody else's browser is dropped, not drawn.
  const r = make(3), g = guest(r), ok = JSON.parse(JSON.stringify(snapshot(r)));
  let threw = '';
  for (const bad of [null, {}, { ...ok, w: 'x' }, { ...ok, w: ok.w.map((n, i) => (i === 14 ? '30' : n)) }, { ...ok, w: ok.w.slice(1) }, { ...ok, e: [1, 2] }, { ...ok, ev: [99, 0, 0, 99] }, { ...ok, x: [[1]] }, { ...ok, r: [null, { type: 'hit', idx: 99 }, { type: 3 }, { type: 'event', kind: '__proto__' }] }, { ...ok, on: [9, 9, 9] }, { ...ok, m: [0, 999, 1] }]) {
    try { g.onSnap(bad); g.step(STEP); } catch (e) { threw = e.message; }
  }
  check('nonsense in a message does a guest no harm', !threw && g.events.every((e) => e.type !== 'hit' && e.kind !== '__proto__') && g.worms.every((w) => typeof w.money === 'number'), threw);
}

// ---- from race to race
{
  const r = make(4), [a, b, c, d] = r.worms, carry = new Carry();
  Object.assign(a, { money: 12.5, scarlet: true, patch: 2, chains: [1] }); b.chains = [0]; addGene(a.mut, GENE.fur, 3); c.out = true;
  cutWorm(r, d); Object.assign(d, { wed: 0 }); a.wed = 3; r.chicks = 2; carry.note(r);
  const next = make(0, { racers: carry.dress([{ char: 3, human: false }, { char: 0, human: true }, { char: 1, human: false }, { char: 2, human: false }]) }), by = (k) => next.worms.find((w) => keyOf(w) === k), A = by('0'), D = by('3');
  check('everything a worm has goes with it to the next race', A.money === 12.5 && A.scarlet && A.patch === 2 && A.mut[GENE.fur] === 3 && A.human && carry.chicks === 2);
  check('and so do the worms it was tied to, wherever they are on the grid', A.chains.join() === String(by('1').idx) && A.wed === D.idx && D.wed === A.idx);
  check('one that was cut is still in two, and one that was eaten is still gone', D.cuts === 1 && next.worms.length === 5 && by('3b1').cuts === 1 && !by('3b1').human && by('2').out && carry.has(by('2'), 'eaten'));
}

// ---- every event, item, mutation and thing there is, on a road with walls and one without
const twice = (list) => list.filter((k, i) => list.indexOf(k) !== i);
check('no two events, items, mutations or things have the same name in the code', !twice(EVENTS.map((e) => e.key)).length && !twice(ITEMS).length && !twice(GENES).length && !twice(THINGS).length);
check('every event has a switch and a banner', EVENTS.every((e) => e.name && e.banner && e.banner === e.banner.toUpperCase()) && !twice(EVENTS.map((e) => e.name)).length, EVENTS.filter((e) => !e.banner).map((e) => e.key).join());
const fine = (r) => r.worms.every((w) => ['x', 'z', 's', 'prog', 'lift', 'fall', 'money'].every((k) => Number.isFinite(w[k]))) && r.things.every((t) => Number.isFinite(t.x) && Number.isFinite(t.z));
{
  const wrong = [], idle = [];
  for (const { key } of EVENTS) for (const track of [0, WORMBOW]) {
    try {
      const r = make(8, { track, ai: true, seed: 5 }), g = guest(r);
      run(r, 9); r.things = []; r.worms[2].money = 20; let secs = 0, seen = false;
      if (key === 'divorce') { r.worms[0].chains = [1]; r.worms[1].chains = [0]; r.worms[0].wed = 1; r.worms[1].wed = 0; }
      if (key === 'seance') r.worms[5].out = r.worms[6].out = true;
      if (start(r, key) === 'none') { idle.push(key); continue; }
      while (r.weather.type !== 'none' && secs < 60) { follow(r, g, 0.5, () => { seen = seen || g.weather.type !== 'none'; }); secs += 0.5; if (!fine(r) || !fine(g)) throw new Error('a worm is nowhere'); }
      if (secs >= 60) throw new Error('never ends');
      if (!seen) throw new Error('guests are not told');
      run(r, 6); const lost = r.weather.type !== 'none' ? [] : r.worms.filter((w) => !w.out && (w.lift > 0 && !w.flight && !(w.surf > 0) && !(w.shaken > 0) || (!(w.fall > 0) && !w.finished && Math.abs(locate(r.track, w.x, w.z, -1).lat) > r.track.hw + 3)));
      if (lost.length) throw new Error('left ' + lost.map((w) => w.idx).join() + ' off the road');
      if (!fine(r)) throw new Error('a worm is nowhere');
    } catch (e) { wrong.push(`${key} on ${TRACKS[track].name}: ${e.message}`); }
  }
  check(`all ${EVENTS.length} events run to the end and leave everyone on the road`, !wrong.length, wrong.join('; '));
  check('and all of them can happen', !idle.length, idle.join());
}
{
  const wrong = [];
  for (const [i, key] of ITEMS.entries()) for (const track of [0, WORMBOW]) {
    try {
      const r = make(8, { track, ai: true, seed: 9 }), g = guest(r);
      run(r, 12); for (const w of r.worms) if (w.rank % 3 === 1) give(r, w, i);
      follow(r, g, 12, () => { if (!fine(r) || !fine(g)) throw new Error('a worm is nowhere'); });
    } catch (e) { wrong.push(`${key}: ${e.message}`); }
  }
  check(`all ${ITEMS.length} items can be used`, !wrong.length, wrong.join('; '));
}
{
  const wrong = [];
  for (const [i, key] of GENES.entries()) {
    try { const r = make(8, { ai: true, seed: 3, events: true }); r.weather.next = 8; for (const w of r.worms) if (w.idx % 2) addGene(w.mut, i, 2); run(r, 40, () => { if (!fine(r)) throw new Error('a worm is nowhere'); }); } catch (e) { wrong.push(`${key}: ${e.message}`); }
  }
  check(`all ${GENES.length} mutations can be raced with`, !wrong.length && GENE_NAMES.every((n) => n && n === n.toUpperCase()), wrong.join('; '));
}
done();
