// Checks that everything new does what it's there to do: node tools/deedstest.mjs [events, items or genes: all three, if it isn't said]
// (rulestest.mjs has the rules everything shares, and that nothing at all goes wrong with any of it.)
import { EVENTS } from '../src/sim/events/index.js';
import { SYMBOLS, TIPS } from '../src/sim/events/picture.js';
import { GENE, GENES, speedOf, neckOf, seesInDark } from '../src/sim/genes/index.js';
import { DEEDS } from '../src/sim/genes/deeds.js';
import { stun, shove, fling, blast, flatten, slipped, leave } from '../src/sim/acts.js';
import { ITEMS, give } from '../src/sim/items/index.js';
import { ACTIONS } from '../src/sim/worm.js';
import { locate } from '../src/sim/track.js';
import { EVENT_LOOKS } from '../src/looks/events/index.js';
import { DEED_SOUNDS } from '../src/sound/genes.js';
import { make, put, run, start, has, check, done, WORMBOW } from './bench.mjs';

const only = process.argv[2], part = (name, fn) => { if (!only || only === name) fn(); };
const outOf = (r, w) => Math.abs(locate(r.track, w.x, w.z, -1).lat);
const cues = (seen, what) => seen.filter((e) => e.type === 'cue' && e.what === what), sum = (list) => list.reduce((a, b) => a + b, 0), order = (r) => [...r.worms].filter((w) => !w.out).sort((a, b) => b.prog - a.prog);

part('events', () => {
  // A race that's been going a while, and then the event, till it's over. at: called each step, with the race and the time.
  const play = (key, seed, { track = 0, before, at, target, secs = 40 } = {}) => {
    const r = make(8, { ai: true, seed, track }); run(r, 9); r.things = []; r.boxes.forEach((b) => { b.t = 1e9; });
    if (before) before(r);
    r.events.length = 0; const got = start(r, key, target), first = r.events.splice(0), t0 = r.time;
    const seen = first.concat(run(r, 1 / 60, at && ((q) => at(q, 0)))); let t = 0;
    while (r.weather.type !== 'none' && t < secs) { seen.push(...run(r, 0.1, at && ((q) => at(q, q.time - t0)))); t += 0.1; }
    return { r, seen, got, secs: t };
  };
  // Every noise an event has gets made, and everything it says has happened has a noise.
  const SETUP = {
    divorce: (r) => { const [a, b] = r.worms; a.chains = [1]; b.chains = [0]; }, seance: (r) => { r.worms[5].out = r.worms[6].out = true; }, toll: (r) => r.worms.forEach((w, i) => { w.money = i % 2; if (i === 3) w.giant = 20; }),
    arrest: (r) => { order(r)[0].money = r.worms.length % 2 ? 0 : 20 * (r.rng() < 0.5); }, shark: (r) => { if (r.rng() < 0.5) order(r)[0].mut[GENE.poison] = 1; else order(r)[0].mut[GENE.shell] = 1; }, flip: (r) => r.worms.forEach((w) => { w.money = 3; }),
  };
  const never = [], silent = [];
  for (const { key } of EVENTS) {
    const want = new Set(Object.keys(EVENT_LOOKS[key].cues || {})), got = new Set();
    for (let seed = 1; seed <= 14 && (seed < 3 || [...want].some((k) => !got.has(k))); seed++) for (const e of play(key, seed, { before: SETUP[key], track: seed % 5 === 4 ? WORMBOW : 0 }).seen) if (e.type === 'cue') { got.add(e.what); if (e.kind !== key && key !== 'seasons') silent.push(`${key} says ${e.kind}`); }
    for (const k of want) if (!got.has(k)) never.push(key + ' ' + k);
    for (const k of got) if (!want.has(k)) silent.push(key + ' ' + k);
  }
  check('every noise an event has gets made', !never.length, never.join(', '));
  check('and everything an event says has happened makes one', !silent.length, silent.join(', '));

  // What each does. (A check that isn't true every time is made over a few races: some of them have to show it.)
  const some = (key, name, fn, opts = {}, n = 8) => { let ok = 0; for (let seed = 1; seed <= n; seed++) { const o = typeof opts === 'function' ? opts() : opts; if (fn({ ...play(key, seed, o), o })) ok++; } check(`${key}: ${name}`, ok > 0, `in none of ${n}`); return ok; };
  const each = (key, name, fn, opts = {}, n = 5) => { const bad = []; for (let seed = 1; seed <= n; seed++) { const o = typeof opts === 'function' ? opts() : opts, why = fn(play(key, seed, o), o); if (why !== true) bad.push(`race ${seed}: ${why}`); } check(`${key}: ${name}`, !bad.length, bad.join('; ')); };
  some('storm', 'a bolt knocks somebody silly', (p) => cues(p.seen, 'bolt').some((e) => e.idx >= 0) && has(p.seen, 'hit'));
  each('storm', 'an umbrella brings them down on its worm', (p) => !(p.r.worms[2].brolly > 0) || 'missed', { before: (r) => { r.worms[2].brolly = 60; } });
  each('meteor', 'leaves a rock in the road', (p) => p.r.things.filter((t) => t.type === 'rock').length === 1 || 'no rock');
  some('meteor', 'flattens whoever is under it', (p) => p.r.worms.some((w) => w.flat > 0) || has(p.seen, 'squash'), {}, 12);
  each('hats', 'puts hats on heads', (p) => p.r.worms.filter((w) => w.hats > 0).length >= 2 || p.r.worms.map((w) => w.hats).join());
  each('balloons', 'everybody goes up', (p, o) => o.most >= 6 || o.most, () => { const o = { most: 0, at: (r) => { o.most = Math.max(o.most, r.worms.filter((w) => w.lift > 2 && w.balloon > 0).length); } }; return o; });
  each('balloons', 'and everybody comes down', (p) => p.r.worms.every((w) => !(w.lift > 0) || w.flight) || 'left up there');
  each('disco', 'makes a star of one worm at a time', (p, o) => (o.most >= 1 && new Set(cues(p.seen, 'spot').map((e) => e.idx)).size >= 3) || o.most, () => { const o = { most: 0, at: (r) => { o.most = Math.max(o.most, r.worms.filter((w) => w.star > 0).length); } }; return o; });
  each('seasons', 'has rain, heat, wind and frost, in that order', (p, o) => o.list.join() === 'rain,heat,wind,frost' || o.list.join(), () => { const o = { list: [], at: (r) => { const k = r.weather.type; if (k !== 'none' && o.list[o.list.length - 1] !== k) o.list.push(k); } }; return o; });
  some('snowball', 'rolls worms up and lets them go', (p) => cues(p.seen, 'stick').length >= 2 && p.r.worms.every((w) => !(w.lift > 0) || w.flight));
  some('lights', 'catches somebody', (p) => cues(p.seen, 'caught').length > 0);
  some('train', 'hits somebody', (p) => has(p.seen, 'twirl'));
  { const r = make(2, { gap: 0 }), [a, b] = r.worms; put(r, a, 30, 4); put(r, b, 30, -4); start(r, 'conveyor'); const way = r.weather.data[0]; run(r, 3); check('conveyor: carries one side on and the other back', (a.prog - 30) * way > 10 && (b.prog - 30) * way < -10, `${(a.prog - 30).toFixed(1)}, ${(b.prog - 30).toFixed(1)}`); }
  { const r = make(1); start(r, 'snakes'); const d = r.weather.data, w = r.worms[0]; run(r, 0.5); put(r, w, d[1], d[2]); const a = run(r, 1.6), up = w.prog - d[1]; w.safe = 0; w.stun = 0; put(r, w, d[6], d[7]); const b = run(r, 1.6), down = w.prog - d[6]; check('snakes: up a ladder and down a snake', cues(a, 'climb').length === 1 && up > 12 && cues(b, 'slide').length === 1 && down < -10, `${up.toFixed(1)}, ${down.toFixed(1)}`); }
  each('toll', 'takes a dollar from everyone, for the clerk', (p) => { const m = p.r.worms.map((w) => w.money), total = sum(m); return (Math.abs(total - 24) < 0.01 && Math.max(...m) >= 5 && cues(p.seen, 'pay').length >= 2) || m.join(); }, { before: (r) => r.worms.forEach((w) => { w.money = 3; }) });
  each('plug', 'puts whoever goes down it further on', (p, o) => { const g = cues(p.seen, 'glug'); return (g.length > 0 && cues(p.seen, 'spit').length === g.length && p.r.worms.every((w) => !w.hid)) || `${g.length} down, ${cues(p.seen, 'spit').length} up`; });
  each('cash', 'gets picked up', (p) => sum(p.r.worms.map((w) => w.money)) > 1 || 'nobody had any');
  { let moved = 0; for (let seed = 1; seed <= 6; seed++) { let was = null, now = null; play('shells', seed, { at: (r) => { const c = r.weather.cups; if (!c) return; if (c.shut && !was) was = c.three.map((w) => w.idx).join(); now = c.three.map((w) => w.idx).join(); } }); if (was && was !== now) moved++; } check('shells: whoever was where is somebody else', moved >= 4, `${moved} of 6`); }
  { const r = make(3, { racers: [{ char: 0, human: true }, { char: 1, human: true }, { char: 2, human: false }] }); start(r, 'wires', 0); const [i, j] = r.weather.data; r.press(i, 'SQUIRM'); run(r, 0.05); check('wires: each worm does what the other is told', !!r.worms[j].spasm && !r.worms[i].spasm); }
  { for (const [money, secs, left] of [[20, 1.2, 10], [4, 5, 4]]) { const r = make(3), w = r.worms[0]; w.money = money; start(r, 'arrest'); run(r, 2.3); check(`arrest: with $${money} it's ${left < money ? 'bail' : 'jail'}`, w.money === left && w.caged > 0 && w.caged <= secs, `$${w.money}, ${w.caged}`); } }
  some('claw', 'carries somebody up the road', (p) => cues(p.seen, 'let').length > 0); some('claw', 'or drops them', (p) => cues(p.seen, 'slip').length > 0);
  each('cocoon', 'gives a worm wings', (p) => p.r.worms.some((w) => w.mut[GENE.wings] > 0) || 'no wings');
  { const r = make(2), w = r.worms[0]; Object.assign(w, { scarlet: true, patch: 3, glam: true, heat: 0.8 }); start(r, 'bath', 0); run(r, 3); check('bath: comes out clean, and soapy', !w.scarlet && !w.patch && !w.glam && w.heat < 0.1 && w.suds > 0); }
  { const r = make(2), w = r.worms[1]; start(r, 'rabbit', 1); run(r, 3); check('rabbit: makes a rabbit of a worm', w.bunny > 5); }
  { const r = make(3), [a, b] = r.worms; a.chains = [1]; b.chains = [0]; a.wed = 1; b.wed = 0; a.money = 9; b.money = 3; start(r, 'divorce'); run(r, 4); check('divorce: shares it out, with a third for the lawyers', !a.chains.length && !b.chains.length && a.wed < 0 && b.wed < 0 && a.money === 4 && b.money === 4, `$${a.money}, $${b.money}`); }
  each('cat', 'bats a worm about, and then away', (p) => (cues(p.seen, 'bat').length >= 3 && cues(p.seen, 'wallop').length === 1) || `${cues(p.seen, 'bat').length} bats, ${cues(p.seen, 'wallop').length} wallops`);
  some('shark', 'leaves worms shorter', (p) => sum(p.r.worms.map((w) => w.mut[GENE.short])) >= 2);
  some('fetch', 'brings the one in front back to the end', (p) => { const e = cues(p.seen, 'drop')[0]; return e && order(p.r).findIndex((w) => w.idx === e.idx) >= 6; });
  each('bees', 'are passed on, and sting somebody in the end', (p) => (cues(p.seen, 'pass').length > 0 && cues(p.seen, 'sting').length === 1) || `${cues(p.seen, 'pass').length} passes, ${cues(p.seen, 'sting').length} stings`);
  some('ufo', 'swaps two worms\u2019 mutations and adds one to each', (p) => { const n = p.r.worms.filter((w) => w.mut[GENE.fur] > 0).length, all = sum(p.r.worms.map((w) => sum(w.mut))); return cues(p.seen, 'beam').length === 2 && all === 4 + 2 && n === 1; }, { target: 2, before: (r) => { r.worms[2].mut[GENE.fur] = 4; } });
  each('seance', 'has the eaten sit on the living', (p, o) => o.most >= 1 || 'nobody', () => { const o = { most: 0, before: SETUP.seance, at: (r) => { o.most = Math.max(o.most, r.worms.filter((w) => w.haunt > 0).length); } }; return o; });
  some('clowns', 'put pies in faces', (p) => has(p.seen, 'honk')); each('clowns', 'there are a lot of them', (p) => cues(p.seen, 'honk').length >= 10 || cues(p.seen, 'honk').length);
  each('bus', 'takes the last three to the middle', (p, o) => { const n = cues(p.seen, 'ding').length, after = order(p.r).map((w) => w.idx), gain = sum(o.back.map((i) => 7 - after.indexOf(i))); return (n >= 2 && gain > 3) || `${n} aboard, up ${gain} places`; }, () => { const o = { back: [], before: (r) => { o.back = order(r).slice(-3).map((w) => w.idx); } }; return o; });
  each('crown', 'crowns whoever is last', (p, o) => o.who === o.last || `${o.who}, not ${o.last}`, () => { const o = { who: -1, at: (r) => { const w = r.worms.find((q) => q.crown > 0); if (!w && r.weather.visit >= 0) o.last = r.weather.visit; if (w) o.who = w.idx; } }; return o; });
  some('crown', 'and they bow', (p) => cues(p.seen, 'bow').length > 0, {}, 12);
  each('strike', 'they sit down, and get a dollar for it', (p, o) => { const paid = p.r.worms.filter((w) => w.money === 1).length; return (o.sat >= 4 && paid === o.sat) || `${o.sat} sat, ${paid} paid`; }, () => { const o = { sat: 0, before: (r) => r.worms.forEach((w) => { w.money = 0; }), at: (r) => { o.sat = Math.max(o.sat, r.worms.filter((w) => w.strike > 0).length); } }; return o; });
  each('identity', 'leaves some of them somewhere else', (p, o) => { const now = p.r.worms.map((w) => [w.x, w.z]), n = now.filter(([x, z], i) => Math.hypot(x - o.was[i][0], z - o.was[i][1]) > 1).length; return n >= 2 || n; }, () => { const o = { was: null, at: (r) => { if (r.weather.type === 'identity') o.was = r.worms.map((w) => [w.x, w.z]); } }; return o; });
  { const paid = {}; for (let seed = 1; seed <= 90; seed++) { const k = cues(play('slots', seed).seen, 'win').length ? 'win' : 'lose'; paid[k] = (paid[k] || 0) + 1; } check('slots: usually pays, and sometimes does not', paid.win > 45 && paid.lose > 5, JSON.stringify(paid)); }
  for (const [n, s] of SYMBOLS.entries()) { const r = make(4, { ai: true }); run(r, 9); r.worms.forEach((w) => { w.money = 2; }); const was = JSON.stringify(r.worms.map((w) => [w.boost, w.stun, w.money, w.mut, w.items, w.flat, w.shrunk, w.giant, w.star, w.out, w.slow])); start(r, 'slots'); r.weather.data = [n, n, n]; const seen = run(r, 5); check(`slots: three ${s.key}s do something`, JSON.stringify(r.worms.map((w) => [w.boost, w.stun, w.money, w.mut, w.items, w.flat, w.shrunk, w.giant, w.star, w.out, w.slow])) !== was || r.weather.type === 'bird' || r.weather.parts.length > 0 || has(seen, 'grab')); }
  some('elastic', 'sends the last one up the road, past the first', (p) => { const { o } = p, [a, b] = o.pair; return o.now[b] - o.was[b] > 5 && o.now[b] > o.now[a]; }, () => { const o = { at: (r, t) => { if (r.weather.data && r.weather.data.length === 3) o.pair = r.weather.data.slice(0, 2); if (t < 3.4) o.was = r.worms.map((w) => w.prog); if (t < 5) o.now = r.worms.map((w) => w.prog); } }; return o; });
  each('rewind', 'puts everyone back where they were', (p, o) => { const far = p.r.worms.map((w) => Math.abs(w.prog - o.then[w.idx])); return Math.max(...far) < 2.5 || far.map((f) => f.toFixed(1)).join(); }, () => { const o = { before(r) { o.then = r.tape[0].map((q) => q[3]); } }; return o; });
  { const go = (key) => { const r = make(8, { ai: true, seed: 4 }); run(r, 12); const a = sum(r.worms.map((w) => w.prog)); if (key) start(r, key); run(r, 5); return sum(r.worms.map((w) => w.prog)) - a; }, k = go('fastfwd') / go(''); check('fastfwd: everything goes three times as fast', k > 2.2 && k < 4, k.toFixed(2)); }
  each('flip', 'half of everybody\u2019s money ends up on the road', (p, o) => o.there >= 8 || o.there, () => { const o = { there: 0, before: (r) => r.worms.forEach((w) => { w.money = 8; }), at: (r, t) => { if (t > 0.9 && !o.there) o.there = sum(r.things.filter((q) => q.type === 'cash').map((q) => (q.n ? 1 : 0.25))); } }; return o; });
  { const kinds = new Set(); for (let seed = 1; seed <= 40; seed++) play('advert', seed, { at: (r) => { if (r.weather.data) kinds.add(r.weather.data[0]); } }); check('advert: every product gets advertised', kinds.size === 6, [...kinds].join()); }
  { const r = make(4), got = []; start(r, 'budget'); for (let k = 0; k < 12; k++) { give(r, r.worms[k % 4]); got.push(ITEMS[r.worms[k % 4].item]); run(r, 0.1); } check('budget: there is nothing in the boxes but peel', got.every((k) => k === 'PEEL'), got.join()); }
  each('tilt', 'worms turn up somewhere else', (p) => cues(p.seen, 'glitch').length >= 4 || cues(p.seen, 'glitch').length);
  { const time = (tap) => { const r = make(2, { racers: [{ char: 0, human: true }, { char: 1, human: false }] }), w = r.worms[0], at = [w.x, w.z]; start(r, 'tips'); r.weather.data[0] = 0; let t = 0, moved = 0; while (r.weather.type !== 'none' && t < 20) { if (tap && Math.round(t * 10) % 2 === 0) r.press(0, ACTIONS[Math.round(t * 5) % 4]); run(r, 0.1); t += 0.1; if (r.weather.type !== 'none') moved = Math.max(moved, Math.hypot(w.x - at[0], w.z - at[1])); } return [t, moved]; }, [slow, a] = time(false), [fast, b] = time(true); check('tips: nobody goes anywhere till it is read, and tapping hurries it', a < 0.5 && b < 0.5 && fast < slow - 0.8 && slow < 5, `${slow.toFixed(1)} and ${fast.toFixed(1)} s, ${a.toFixed(1)} and ${b.toFixed(1)} m`); }
  check('tips: none of them is any help', TIPS.length >= 10 && TIPS.every((t) => t === t.toUpperCase()));
});

part('genes', () => {
  // A worm with a mutation, and an ordinary one: gap metres further up the road, and side metres to the right of it.
  const two = (key, { gap = 0, side = 1.5, n = 1, seed = 7, track = 0, event } = {}) => { const r = make(2, { seed, track }), [w, o] = r.worms; r.boxes.forEach((b) => { b.t = 1e9; }); if (event) start(r, event); put(r, w, 40); put(r, o, 40 + gap, side); w.mut[GENE[key]] = n; return { r, w, o }; };
  const heard = new Set(), deeds = (seen, key, w) => { const n = seen.filter((e) => e.type === 'deed' && e.gene === GENE[key] && (!w || e.idx === w.idx)).length; if (n) heard.add(key); return n; };
  const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), touching = { side: 0.9 };
  // Has a worm go a while on its own, facing up the road and pressing all the time, and says how far it got. tell: called every step.
  const go = (r, w, secs, tell) => { const from = w.prog, A = ACTIONS; let k = 0; run(r, secs, () => { const l = locate(r.track, w.x, w.z, -1); r.setAim(w.idx, Math.atan2(l.tx, l.tz)); if (!w.queued) r.press(w.idx, A[k++ % 8]); if (tell) tell(); }); return w.prog - from; };
  // Whether something's ever so, while a race runs on.
  const ever = (r, secs, is) => { let so = false; const seen = run(r, secs, () => { so = so || !!is(); }); return { so, seen }; };

  { const { r, w, o } = two('electric', { side: 2.6 }), a = ever(r, 9, () => o.stun > 0); check('electric: shocks whoever is near it, and not itself', a.so && deeds(a.seen, 'electric', w) > 0 && !has(a.seen.filter((e) => e.idx === w.idx), 'hit'));
    const wet = two('electric', { side: 5.5, event: 'rain' }); wet.w.mut[GENE.gills] = 1; wet.o.mut[GENE.gills] = 1; const b = ever(wet.r, 9, () => wet.w.stun > 0 && wet.o.stun > 0); check('electric: in the wet it reaches further, and gets the worm as well', b.so); }
  { const { r, w, o } = two('stink'); run(r, 4); check('stink: nobody stays near it', apart(w, o) > 3, apart(w, o).toFixed(1)); }
  { const { r, w } = two('glass'); flatten(r, w, 3); check('glass: breaks in two when it would be flattened', r.worms.length === 3 && !(w.flat > 0) && deeds(r.events, 'glass', w) === 1); }
  { const { r, w, o } = two('lead'), at = [w.x, w.z]; shove(w, 1, 0, 12); fling(r, w, 20); blast(r, w, w.x + 1, w.z); const seen = run(r, 1.5); start(r, 'wind'); seen.push(...run(r, 6)); check('lead: nothing shifts it', Math.hypot(w.x - at[0], w.z - at[1]) < 0.6 && deeds(seen, 'lead', w) >= 1, Math.hypot(w.x - at[0], w.z - at[1]).toFixed(2)); put(r, o, w.s, 0.4); const was = [w.x, w.z]; run(r, 0.3); check('lead: and nobody', Math.hypot(w.x - was[0], w.z - was[1]) < 0.02); }
  { const { r, w, o } = two('helium', { gap: 12 }); for (const q of [w, o]) { leave(r, 'peel', q.x, q.z); leave(r, 'glue', q.x, q.z); } run(r, 0.2); check('helium: floats over what trips everyone else', !(w.stun > 0) && !(w.slow > 0) && o.stun > 0); }
  { const { r, w } = two('sleepy'); let slept = false, woke = false; run(r, 16, () => { slept = slept || w.asleep > 0; woke = woke || (slept && !(w.asleep > 0) && w.boost > 0); }); check('sleepy: nods off, and wakes up in a hurry', slept && woke); }
  { const { r, w } = two('gold', { side: 5 }), a = ever(r, 9, () => r.things.some((t) => t.type === 'cash')); check('gold: money falls off it', a.so && deeds(a.seen, 'gold', w) > 0); }
  { const { r, o } = two('radio', touching), a = ever(r, 1, () => sum(o.mut) > 0); check('radio: whoever touches it mutates', a.so && has(a.seen, 'mutation') && sum(o.mut) === 1 && !o.mut[GENE.radio]); }
  { const { r, w, o } = two('vampire', touching); run(r, 0.3); check('vampire: takes the speed out of whoever it touches', o.pale > 2 && w.boost > 1); const d = two('vampire', { event: 'night' }); run(d.r, 0.2); check('vampire: and is quicker in the dark', Math.abs(speedOf(d.w.mut, d.w) - 1.2) < 1e-9 && speedOf(w.mut, w) === 1); let hot = 0, usual = 0; for (let seed = 1; seed <= 60; seed++) { const h = two('vampire', { event: 'heat', side: 4, seed }); run(h.r, 1); hot += h.w.heat; usual += h.o.heat; } check('vampire: the sun has it three times as fast', hot > usual * 2 && usual > 0, (hot / usual).toFixed(1)); }
  { const { r, w, o } = two('shrooms', { side: 5 }), a = ever(r, 9, () => r.things.some((t) => t.type === 'shroom')), t = r.things.find((q) => q.type === 'shroom'); if (t) Object.assign(o, { x: t.x, z: t.z, hint: -1 }); const seen = run(r, 0.1); check('shrooms: they come up behind it, and do whoever eats one good', a.so && o.boost > 1 && has(seen, 'munch') && deeds(a.seen, 'shrooms', w) > 0); }
  { const { r, w, o } = two('puffer', touching); run(r, 0.1); const big = w.puffed > 0; run(r, 0.8); check('puffer: blows up, and whoever touched it bounces off', big && apart(w, o) > 2, apart(w, o).toFixed(1)); }
  { const { r, w } = two('tail', { side: 5 }), got = [slipped(r, w), r.things.filter((t) => t.type === 'tail').length, slipped(r, w)]; deeds(r.events, 'tail', w); run(r, 2); got.push(slipped(r, w)); run(r, 13); got.push(slipped(r, w)); check('tail: comes off in the hand of whatever has it, and takes a while to grow back', got.join() === 'true,1,true,false,true', got.join()); }
  { const { r, w, o } = two('third', { gap: 8, side: 0 }); leave(r, 'pebble', w.x, w.z, { owner: o.idx }); leave(r, 'homing', w.x, w.z, { owner: o.idx, target: w.idx }); const seen = run(r, 0.3); check('third: what is thrown at it misses', !(w.stun > 0) && deeds(seen, 'third', w) === 2, deeds(seen, 'third', w)); }
  { const { r, w } = two('square', { side: 5 }); let off = 0; go(r, w, 12, () => { const sp = w.spasm; if (sp && sp.t < 0.03) { const a = Math.atan2(sp.dx, sp.dz) - w.aim; off = Math.max(off, Math.abs(Math.sin(2 * a))); } }); check('square: only ever goes in quarter turns', off < 0.15, off.toFixed(2)); }
  { let n = 0; for (let seed = 1; seed <= 200; seed++) { const r = make(4, { seed }); r.worms[1].mut[GENE.unseen] = 1; start(r, 'letter' in EVENT_LOOKS ? 'letter' : 'cocoon'); const v = r.weather.visit >= 0 ? r.weather.visit : (r.weather.data || [])[0]; if (v === 1) n++; } check('unseen: seldom picked on', n < 24, `${n} times in 200, where 50 would be fair`); }
  { const { r, w, o } = two('giraffe', { side: 3 }); put(r, w, r.track.length * 3 - 1.4); put(r, o, r.track.length * 3 - 1.4, 3); for (const q of [w, o]) q.lap = 3; run(r, 0.1); check('giraffe: wins by a neck', w.finished && !o.finished && neckOf(w.mut) > 1.4); }
  { const { r, w } = two('turned', { event: 'dizzy' }), way = go(r, w, 3); check('turned: a mix-up makes no difference to it', way > 5, way.toFixed(1)); const b = two('turned', { event: 'reverse' }); run(b.r, 0.1); check('turned: and it goes well backwards', Math.abs(speedOf(b.w.mut, b.w) - 1.3) < 1e-9); }
  { const { r, w } = two('parrot', { n: 2 }); give(r, w, ITEMS.indexOf('PEEL')); const seen = run(r, 4); check('parrot: says it again, once for each parrot', w.items === 3 && deeds(seen, 'parrot', w) === 2 && r.things.filter((t) => t.type === 'peel').length === 3, w.items); }
  { const { r, w, o } = two('thief', touching); o.boost = 4; o.money = 3; run(r, 0.1); const took = [w.boost > 3, !(o.boost > 0), o.money]; run(r, 0.2); put(r, o, 60); run(r, 2); put(r, o, w.s, 0.9); run(r, 0.1); check('thief: has the best of what they have got, and then a dollar', took.join() === 'true,true,3' && Math.abs(w.money - 1) < 1e-9 && Math.abs(o.money - 2) < 1e-9, `${took.join()} ${w.money} ${o.money}`); }
  { const { r, w } = two('trunk', { side: 5 }), t = leave(r, 'peel', w.x, w.z), s0 = w.s, seen = run(r, 1.2); check('trunk: flings a peel on up the road', !(w.stun > 0) && r.things.includes(t) && Math.hypot(t.x - w.x, t.z - w.z) > 5 && deeds(seen, 'trunk', w) === 1, `${s0.toFixed(0)} ${Math.hypot(t.x - w.x, t.z - w.z).toFixed(1)}`); }
  { const { r, w } = two('prop', { track: WORMBOW, side: 5 }); put(r, w, 40, 11); const a = ever(r, 0.4, () => w.fall > 0); check('prop: goes off the edge, and straight up', !a.so && w.lift > 0 && deeds(a.seen, 'prop', w) === 1); run(r, 2); check('prop: and down on the road again', !(w.lift > 0) && !(w.fall > 0) && outOf(r, w) < 4, outOf(r, w)); }
  { const { r, w, o } = two('gas', { gap: -2, side: 0 }), at = w.prog; let up = false; const seen = run(r, 11, () => { up = up || w.lift > 0; }); check('gas: goes off like a rocket, and leaves a cloud for whoever is behind', up && w.prog > at + 4 && has(seen.filter((e) => e.idx === o.idx), 'hit') && deeds(seen, 'gas', w) > 0); }
  { const { r, w, o } = two('peacock', { gap: -5, side: 0 }), a = ever(r, 12, () => w.fanned > 0 && o.awed > 0); check('peacock: everyone behind stops to look', a.so && !(w.awed > 0) && deeds(a.seen, 'peacock', w) > 0); }
  { const { r, w, o } = two('brain', { side: 5 }); for (const q of [w, o]) { stun(r, q, 2); q.boost = 2; } run(r, 1.1); check('brain: over things in half the time, but not the good ones', !(w.stun > 0) && o.stun > 0.5 && Math.abs(w.boost - o.boost) < 1e-6); }
  { const { r, w, o } = two('scales', { side: 5 }); give(r, o, ITEMS.indexOf('ZAP')); check('scales: lightning finds whoever sent it', !(w.shrunk > 0) && o.shrunk > 0 && deeds(r.events, 'scales', w) === 1); }
  { const { r, w, o } = two('frosty', touching); run(r, 0.1); check('frosty: freezes whoever it touches', o.frozen > 0.8 && !(w.frozen > 0)); put(r, o, 80); run(r, 6); const t = r.things.find((q) => q.type === 'ice'); check('frosty: and leaves ice', !!t); if (t) { Object.assign(o, { x: t.x, z: t.z, hint: -1 }); const seen = run(r, 0.1); check('ice: whoever crosses it is off across it', !!o.slide && has(seen, 'skid')); } }
  { const { r, w } = two('candle', { side: 5 }); run(r, 0.1); const lit = speedOf(w.mut, w); start(r, 'rain'); const seen = run(r, 1); check('candle: quick while it is lit, and rain puts it out', Math.abs(lit - 1.12) < 1e-9 && speedOf(w.mut, w) === 1 && w.snuffed > 0 && deeds(seen, 'candle', w) === 1); }
  { const { r, w, o } = two('gloves'), a = ever(r, 0.6, () => o.stun > 0 && w.punch > 0); check('gloves: punches whoever comes alongside', a.so && apart(w, o) > 3 && deeds(a.seen, 'gloves', w) === 1, apart(w, o).toFixed(1)); }
  { const { r, w } = two('tache', { side: 6 }), p = (d, lat) => { const q = make(1), v = q.worms[0]; put(q, v, w.s + d, lat); return v; }, a = p(3, 0.2), t = leave(r, 'peel', a.x, a.z), seen = run(r, 1, () => { const f = p(0.05, 0); w.x = f.x; w.z = f.z; }); check('tache: sweeps aside what is lying in its way', r.things.includes(t) && !has(seen, 'hit') && Math.hypot(t.x - a.x, t.z - a.z) > 1.5 && deeds(seen, 'tache', w) === 1, Math.hypot(t.x - a.x, t.z - a.z).toFixed(1)); }
  { const far = (key) => sum([1, 2, 3, 4, 5, 6].map((seed) => { const { r, w } = two(key || 'fur', { seed, side: 6 }); return go(r, w, 10); })), k = far('wheels') / far(''); check('wheels: rolls on after every lunge', k > 1.1 && k < 1.35, k.toFixed(2)); const { r, w } = two('accordion', { side: 6 }), long = []; go(r, w, 12, () => { const sp = w.spasm; if (sp && sp.t < 0.03 && long[w.count] === undefined) long[w.count] = sp.dist; }); const mean = (odd) => { const l = long.filter((d, i) => d && i % 2 === odd); return sum(l) / l.length; }; check('accordion: a long one and a short one, in turn', Math.max(mean(0), mean(1)) > 2.5 * Math.min(mean(0), mean(1)), `${mean(0).toFixed(1)} ${mean(1).toFixed(1)}`); }
  { const { r, w } = two('jelly', { side: 5 }); flatten(r, w, 3); const flat = w.flat, a = ever(r, 1.5, () => w.lift > 2); check('jelly: springs straight back up when it is squashed', flat <= 0.4 && a.so && !(w.flat > 0) && deeds(a.seen, 'jelly', w) === 1); const b = two('jelly', touching); run(b.r, 0.8); check('jelly: and people bounce off it', apart(b.w, b.o) > 2, apart(b.w, b.o).toFixed(1)); }
  { const { r, w, o } = two('lantern', { event: 'night' }); run(r, 0.1); check('lantern: sees in the dark, and goes well in it', seesInDark(w) && !seesInDark(o) && Math.abs(speedOf(w.mut, w) - 1.25) < 1e-9); }
  // Every noise there is gets made, by something; and everything that says it's happened has one.
  { for (let seed = 1; seed <= 24; seed++) { const r = make(8, { ai: true, seed, events: true, track: seed % 2 ? 0 : WORMBOW }); r.worms.forEach((w, i) => { for (let k = 0; k < 6; k++) w.mut[(33 + (seed * 8 + i) * 6 + k) % GENES.length] = 1; }); r.weather.next = 3; for (const e of run(r, 50)) if (e.type === 'deed') heard.add(GENES[e.gene]); }
    const dumb = [...heard].filter((k) => !DEED_SOUNDS[k]), never = Object.keys(DEED_SOUNDS).filter((k) => !heard.has(k)); check('every mutation that does something is heard doing it', !dumb.length, dumb.join()); check('and every one of their noises is heard', !never.length, never.join()); }
  check('nothing is done by a mutation that is not there', Object.keys(DEEDS).every((k) => GENES.includes(k)));
});
done();
