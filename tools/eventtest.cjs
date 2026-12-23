// Runs every random event there is from beginning to end in the real page, drawing it as it goes, for one player and then
// another; and checks that each begins, ends, breaks nothing and leaves nothing behind that it shouldn't.
// (What each event does is checked in deedstest.mjs, and gallery.cjs takes pictures of them.)
//   node tools/eventtest.cjs <url> <folder for screenshots> [1/2 for the first half of them, 2/2 for the rest]
const { chromium } = require('playwright');
const noEvents = require('./noevents.cjs');

(async () => {
  const [url, out, half] = process.argv.slice(2);
  const browser = await chromium.launch(), errs = [], fails = [];
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(e.message));
  const ws = (fn, arg) => page.evaluate(fn, arg);
  const check = (what, ok, more = '') => { console.log((ok ? 'ok    ' : 'FAIL  ') + what + (ok || !more ? '' : '  (' + more + ')')); if (!ok) fails.push(what); };
  await noEvents(page); await page.goto(url); await page.waitForTimeout(800);
  // (The game's own clock is stopped, and the race run on by hand, a bit for each picture.)
  await ws(() => {
    window.__ws.quick(2, 0); window.__ws.game.phase = 'paused';
    const { race: r, turn } = window.__ws; r.weather.on = false; r.weather.next = Infinity; r.laps = 99; turn(8); r.boxes.forEach((b) => { b.t = 1e9; });
    window.__frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  });
  const all = await ws(() => window.__ws.lists.events), [k, of] = half ? half.split('/').map(Number) : [1, 1];
  const KINDS = all.filter((_, i) => i % of === k - 1), bad = [];
  for (const kind of KINDS) {
    const got = await ws(async (kind) => {
      const { race: r, G, turn, event } = window.__ws, me = G.players[0].me, w = r.worms[me], frame = window.__frame;
      // A fair start: nobody eaten, everyone with some money, a couple to be parted, and somebody to come back from the dead.
      if (r.worms.length > 10) r.worms.length = 10;
      for (const o of r.worms) { o.out = false; o.fusedTo = -1; o.chains = o.chains.filter((i) => i < r.worms.length); if (o.wed >= r.worms.length) o.wed = -1; o.money = 30; o.wolf = 0; }
      if (kind === 'divorce') { const o = r.worms[(me + 3) % 8]; w.chains = [o.idx]; o.chains = [me]; w.wed = o.idx; o.wed = me; } else if (kind === 'marry' || kind === 'chain') for (const o of r.worms) { o.chains = []; o.wed = -1; }
      if (kind === 'seance') r.worms[(me + 2) % 8].out = r.worms[(me + 5) % 8].out = true;
      if (kind === 'shells') { [1, 2].forEach((i) => Object.assign(r.worms[(me + i) % 8], { x: w.x + i * 1.5, z: w.z, s: w.s, prog: w.prog, lap: w.lap, hint: w.hint, lift: 0, fall: 0, flight: null, tow: null })); Object.assign(w, { lift: 0, fall: 0, flight: null, tow: null }); } // (it takes three that are near each other)
      r.things = []; r.chicks = 3;
      const type = event(kind, me);
      if (type === 'none') return 'did not start';
      let n = 0;
      for (; n < 90 && (r.weather.type !== 'none' || r.weather.parts.length); n++) { turn(n < 8 ? 0.35 : 0.9); await frame(); }
      if (n >= 90) return 'did not end';
      turn(2.5); await frame(); turn(2.5); await frame();
      const left = Object.keys(G.fx.specials), up = r.worms.filter((o) => !o.out && o.lift > 0 && !o.flight).length;
      return left.length ? 'left behind: ' + left.join() : up ? up + ' left in the air' : r.worms.some((o) => !Number.isFinite(o.x + o.z + o.prog + o.money)) ? 'a worm is nowhere' : '';
    }, kind);
    if (got) bad.push(kind + ' ' + got);
  }
  check(`${KINDS.length} of the ${all.length} events begin, end and clear up after themselves`, bad.length === 0, bad.join('; '));
  // News of what an event did can come once it's over, or with another one on: a guest hears of it all at once.
  const late = await ws((kinds) => {
    const { react, lists, event, turn, G } = window.__ws, bad = [];
    for (const on of ['', 'slots']) {
      if (on) { event(on, 0); turn(1); }
      for (const kind of kinds) for (const what of lists.cues[kind]) try { react({ type: 'cue', kind, what, idx: G.players[0].me }); } catch (e) { bad.push(`${kind} ${what}: ${e.message}`); }
    }
    turn(12);
    return bad;
  }, KINDS);
  check('and late news of them does no harm', late.length === 0, late.join('; '));
  if (k === of) {
    // What the older ones are supposed to leave behind.
    const state = await ws(() => {
      const { race: r, G, turn, event } = window.__ws, me = G.players[0].me, w = r.worms[me];
      for (const o of r.worms) { o.out = false; o.fusedTo = -1; o.chains = []; o.wed = -1; o.lift = 0; o.fall = 0; o.flight = null; } r.things = []; w.glam = false;
      for (const kind of ['makeover', 'sinkhole', 'adoption', 'marry', 'fused']) { event(kind, me); for (let n = 0; n < 60 && r.weather.type !== 'none'; n++) turn(0.5); }
      return { glam: w.glam, holes: r.things.filter((t) => t.type === 'hole').length, babies: r.things.filter((t) => t.type === 'baby').length, wed: r.worms.filter((o) => o.wed >= 0).length, fused: r.worms.filter((o) => o.fusedTo >= 0).length };
    });
    check('a makeover, a hole, a baby, a married couple and a fused worm are still there afterwards', state.glam && state.holes === 1 && state.babies === 1 && state.wed === 2 && state.fused === 1, JSON.stringify(state));
    // Nothing piles up: the same event ten times over leaves the graphics card holding what it held after one.
    const held = await ws(async () => { const { G, turn, event, race: r } = window.__ws, me = G.players[0].me, list = []; for (const kind of ['toll', 'train', 'clowns', 'ufo']) for (let n = 0; n < 4; n++) { r.things = []; event(kind, me); turn(2); await window.__frame(); for (let i = 0; i < 40 && r.weather.type !== 'none'; i++) turn(0.5); r.things = []; for (const w of r.worms) w.mut.fill(0); await window.__frame(); await window.__frame(); if (n % 3 === 0) list.push([window.__ws.memory.geometries, window.__ws.memory.textures]); } return list; });
    const grew = held.filter((_, i) => i % 2).map(([g, t], i) => [g - held[i * 2][0], t - held[i * 2][1]]);
    check('and the same ones again and again do not use up more and more memory', grew.every(([g, t]) => g <= 12 && t <= 1), JSON.stringify(held));
    // The race can still be finished.
    const done = await ws(() => { const { race: r } = window.__ws; for (const o of r.worms) o.fusedTo = -1; r.laps = Math.max(...r.worms.map((w) => w.lap)); const A = ['SQUIRM', 'WIGGLE', 'FLOP']; for (let n = 0; r.state !== 'done' && n < 90000; n++) { if (n % 12 === 0) r.worms.forEach((w) => { if (w.human) r.press(w.idx, A[(n / 12) % 3]); }); r.step(1 / 60); } return r.state; });
    check('and the race still finishes', done === 'done', done);
    await ws(() => { window.__ws.game.phase = 'race'; }); await page.waitForTimeout(2400); await page.screenshot({ path: `${out}/ev-results.png` });
  }
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 5) : 'none');
  await browser.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
