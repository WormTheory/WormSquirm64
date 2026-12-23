// Checks that everything new does what it's there to do: node tools/deedstest.mjs [events, items or genes: all three, if it isn't said]
// (rulestest.mjs has the rules everything shares, and that nothing at all goes wrong with any of it.)
import { EVENTS } from '../src/sim/events/index.js';
import { SYMBOLS, TIPS } from '../src/sim/events/picture.js';
import { GENE } from '../src/sim/genes/index.js';
import { ITEMS, give } from '../src/sim/items/index.js';
import { ACTIONS } from '../src/sim/worm.js';
import { EVENT_LOOKS } from '../src/looks/events/index.js';
import { make, put, run, start, has, check, done, WORMBOW } from './bench.mjs';

const only = process.argv[2], part = (name, fn) => { if (!only || only === name) fn(); };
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
  { const r = make(1); start(r, 'snakes'); const d = r.weather.data, w = r.worms[0], tr = r.track; run(r, 0.5); put(r, w, d[1], d[2]); const a = run(r, 1.6), up = w.prog - d[1]; w.safe = 0; w.stun = 0; put(r, w, d[6], d[7]); const b = run(r, 1.6), down = w.prog - d[6]; check('snakes: up a ladder and down a snake', cues(a, 'climb').length === 1 && up > 12 && cues(b, 'slide').length === 1 && down < -10, `${up.toFixed(1)}, ${down.toFixed(1)}`); }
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
done();
