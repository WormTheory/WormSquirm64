// Photographs everything there is, so that somebody can look at it: every random event as a player sees it, and from the side
// of the road (each twice, at different moments), every state a worm can be in, everything that can be left on the
// road, every mutation (from the side, and as its player sees it while it's doing whatever it does) and every item (as its
// player sees it, and a little later from beside the road).
//   node tools/gallery.cjs <url> <folder> [what: events, states, things, genes, items (all of them)] [names, or 1/3 for the first of three shares]
const { chromium } = require('playwright');
const noEvents = require('./noevents.cjs');

// When to take an event's pictures, in seconds from its start, if not at the usual times; and anything to be done first.
const AT = { storm: [1.3, 4.2], meteor: [2.4, 3.35], hats: [3, 8], balloons: [1.5, 3.5], disco: [1.2, 5.3], snowball: [2, 6], lights: [1, 3.6], train: [2.5, 3.6], conveyor: [1, 3], snakes: [1, 4], toll: [2, 5], plug: [1.5, 4], cash: [1.5, 3.4], shells: [0.6, 2.3], wires: [1, 4], claw: [1.3, 3], cocoon: [2, 4.3], divorce: [1.5, 2.2], cat: [1.5, 2.1], shark: [2, 3.6], fetch: [0.8, 3], bees: [1, 5], ufo: [1.8, 5], seance: [2.5, 6], clowns: [2, 4.5], bus: [1.5, 4], crown: [1.5, 4.5], strike: [1, 3], identity: [1, 4], slots: [1.2, 4.3], elastic: [1.5, 3.2], rewind: [0.8, 1.8], fastfwd: [1, 3], flip: [0.5, 3], advert: [1, 4], budget: [1, 4], tilt: [1, 3], tips: [1, 2.6], birds2: [1, 2], arrest: [1.5, 3], marry: [1.5, 4], chain: [1.5, 4] };
const FIRST = {
  divorce: (r, me) => { const o = r.worms[(me + 3) % 8]; r.worms[me].chains = [o.idx]; o.chains = [me]; r.worms[me].wed = o.idx; o.wed = me; },
  seance: (r, me) => { for (const i of [0, 1, 2]) if (i !== me) r.worms[i].out = true; },
  arrest: (r, me) => { r.worms[me].money = 0; }, elastic: () => {},
};
const DOING = { puffer: { puffed: 2 }, peacock: { fanned: 2.4 }, gloves: { punch: 0.4 }, tail: { docked: 13 }, candle: { snuffed: 3 }, sleepy: { asleep: 1.5 }, vampire: { boost: 1 } }; // (a mutation at work)
// What else goes with a state; the numbers that two of some sorts of thing have (a: another worm); and when an item's worth looking at.
const IN = { hats: { hats: 41253 }, heat: { heat: 0.9 }, patch: { patch: 4 }, balloon: { lift: 2 }, magnet: { magnet: 3 }, jet: { lift: 2.6 }, pogo: { lift: 1.2 }, surf: { lift: 1.6 }, shaken: { lift: 1.6 }, pill: { pill: 0.7 }, gift: { gift: 0.5 }, docked: { docked: 13 } };
const NUMBERS = { line: ['ab', 'ab'], wave: [1, 1], plunger: ['a', 'a'], die: [4, 0], shears: [0.3, 0.6], anchor: ['a+', 'a+'], pinata: [0, 2], tramp: [0, 0.8], firework: [0.7, 1.9], skin: ['a', 'a'] };
const WHEN = { HOOK: [0.2, 0.4], JETPACK: [1, 1.7], POGO: [1, 1.9], KEY: [0.6, 2.4], SURF: [0.7, 1.8], PLUNGER: [0.4, 1.4], TEA: [0.8, 1.2], BOX: [0.8, 1.6], PILL: [0.5, 0.8], DICE: [0.5, 1.4], SHEARS: [0.45, 0.62], DOLL: [0.4, 1.1], ANCHOR: [0.2, 1.2], KARAOKE: [0.6, 1.4], MAGNIFIER: [0.8, 1.8], BOOMERANG: [0.4, 1.2], BOWLING: [0.35, 0.7], HOLES: [0.1, 0.9], TRAMPOLINE: [0.45, 1.1], WHOOPEE: [1.7, 2.1], PINATA: [0.4, 1.4], FIREWORK: [1.6, 2.4], PRESENTS: [0.6, 0.85], ALARM: [0.35, 0.6], VACUUM: [0.9, 2.2], SHOVEL: [0.4, 0.7] };
const LAST = ['crown', 'bus']; // (events that come for whoever's at the back)

(async () => {
  const [url, out, what, ...names] = process.argv.slice(2); // (COURSE=7, say, before the command, for another course than the first)
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 640, height: 400 } }), errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(e.message));
  const ws = (fn, arg) => page.evaluate(fn, arg), drawn = () => ws(() => new Promise((ok) => { let n = 4; const f = () => (n-- ? requestAnimationFrame(f) : ok()); f(); }));
  await noEvents(page); await page.goto(url); await page.waitForTimeout(700);
  // (A race of eight that's been going a while, stopped, with the player in front, or at the back.)
  const race = async (secs, back) => {
    await ws((course) => { window.__ws.quick(1, course); window.__ws.game.phase = 'paused'; }, Number(process.env.COURSE) || 0);
    return ws(([secs, back]) => {
      const { race: r, G, turn } = window.__ws, me = G.players[0].me; r.weather.on = false; r.weather.next = Infinity;
      for (const w of r.worms) if (w.idx !== me) w.lazy = 1;
      const A = ['SQUIRM', 'WIGGLE', 'UNDULATE', 'FLOP'], fwd = () => { const w = r.worms[me], t = r.track; let b = 0, d = 1e9; for (let i = 0; i < t.N; i++) { const e = (t.px[i] - w.x) ** 2 + (t.pz[i] - w.z) ** 2; if (e < d) { d = e; b = i; } } return Math.atan2(t.tx[b], t.tz[b]); };
      window.__fwd = fwd; window.__go = (s) => { for (let k = 0; k < s * 10; k++) { r.setAim(me, fwd()); r.press(me, A[k % 4]); turn(0.1); } };
      window.__go(secs); r.boxes.forEach((b) => { b.t = 1e9; }); r.things = [];
      const o = back ? r.order.filter((w) => !w.out).pop() : r.order[0], w = r.worms[me];
      if (o !== w) for (const k of ['x', 'z', 's', 'hint', 'prog', 'lap']) { const t = o[k]; o[k] = w[k]; w[k] = t; }
      const p = G.players[0]; p.cam.yaw = fwd(); p.cam.fx = w.x; p.cam.fz = w.z; p.cam.pitch = 0.4;
      return { me, events: Object.keys(window.__events || {}) };
    }, [secs, back]);
  };
  const shoot = async (name) => { await ws(() => { const p = window.__ws.G.players[0], w = window.__ws.race.worms[p.me]; p.cam.fx = w.x; p.cam.fz = w.z; if (!p.side) p.cam.yaw = window.__fwd(); }); await drawn(); await page.screenshot({ path: `${out}/${name}.png` }); };
  // From beside the road: at whatever the event has put there, if it has, or else at the player's worm.
  const aside = (on) => ws((on) => {
    const { G, race: r } = window.__ws, p = G.players[0], cam = p.camera, up = Object.getPrototypeOf(Object.getPrototypeOf(cam)).updateMatrixWorld;
    if (!on) { delete cam.updateMatrixWorld; p.hud.update = p.wasHud || p.hud.update; return; }
    const d = r.weather.data || [], me = r.worms[p.me], there = d.length >= 2 && !Number.isInteger(d[0]) && Math.hypot(d[0] - me.x, d[1] - me.z) < 90, [x, z] = there ? d : [me.x, me.z], a = window.__fwd() + 2.1;
    p.wasHud = p.hud.update; p.hud.update = () => {};
    cam.updateMatrixWorld = function (f) { this.up.set(0, 1, 0); this.position.set(x + Math.sin(a) * 12, 5.5, z + Math.cos(a) * 12); this.lookAt(x, 1.6, z); return up.call(this, f); };
  }, on);
  const lists = await ws(() => window.__ws.lists), share = names[0] && /^\d+\/\d+$/.test(names[0]) ? names[0].split('/').map(Number) : null;
  const wanted = (list) => (share ? list.filter((_, i) => i % share[1] === share[0] - 1) : names.length ? list.filter((k) => names.includes(k)) : list);
  if (!what || what === 'events') for (const kind of wanted(lists.events)) {
    const { me } = await race(9, LAST.includes(kind)), times = AT[kind] || [1.5, 3.2];
    if (FIRST[kind]) await page.evaluate(`(${FIRST[kind]})(window.__ws.race, ${me})`);
    const got = await ws(([kind, me]) => window.__ws.event(kind, me), [kind, me]);
    if (got === 'none') { console.log(kind, 'did not start'); continue; }
    let t = 0;
    for (const [k, at] of times.entries()) { await ws(([s, k]) => { window.__go(s); if (k) window.__ws.G.players[0].hud.bannerT = 0; }, [at - t, k]); t = at; await shoot(`ev-${kind}-${k + 1}`); await aside(true); await drawn(); await page.screenshot({ path: `${out}/ev-${kind}-${k + 1}w.png` }); await aside(false); }
  }
  // Close to, from the side: a worm in each state, with each mutation, and just after using each item.
  // (Without the words round the edge, unless there's something on the picture itself to see.)
  const close = (k, words) => ws(([back, words]) => { const { G } = window.__ws, p = G.players[0]; p.side = true; p.back = back; p.cam.yaw = window.__fwd() + 2.3; p.cam.pitch = 0.3; if (!words) p.hud.update = () => {}; }, [k, words]);
  if (!what || what === 'states') for (const key of wanted(lists.states)) { const { me } = await race(5.5); await close(5.2, ['asleep', 'splat', 'hid', 'boxed'].includes(key)); await ws(([key, me, more]) => { Object.assign(window.__ws.race.worms[me], { [key]: 5 }, more); }, [key, me, IN[key] || {}]); await shoot('st-' + key); }
  if (!what || what === 'things') for (const key of wanted(lists.things)) {
    const { me } = await race(5.5);
    await ws(([key, me, num]) => {
      const { race: r, G } = window.__ws, w = r.worms[me], a = window.__fwd(), [side, two] = [(me + 1) % 8, (me + 2) % 8];
      r.worms.forEach((o) => { if (o !== w) { o.x += Math.sin(a) * 30; o.z += Math.cos(a) * 30; } });
      const at = (d, l) => ({ x: w.x + Math.sin(a) * d + Math.cos(a) * l, z: w.z + Math.cos(a) * d - Math.sin(a) * l }); Object.assign(r.worms[side], at(9, 2.4)); Object.assign(r.worms[two], at(9, -2.4));
      for (const [i, d, l] of [[0, 4, -1.6], [1, 6, 1.6]]) r.things.push({ type: key, ...at(d, l), life: 99, grace: 0, owner: me, target: -1, n: num ? num.map((n) => (n === 'a' ? side : n === 'ab' ? side + 100 * two : n === 'a+' ? side + 0.9 : n))[i] : i, r: 1.6, to: 1.6, vx: 0, vz: 0, a: 0 });
      G.players[0].back = 5.5; G.players[0].hud.update = () => {};
    }, [key, me, NUMBERS[key]]);
    await shoot('th-' + key);
  }
  if (!what || what === 'genes') for (const key of wanted(lists.genes)) { const { me } = await race(5.5); await close(5.2); await ws(([i, me]) => { window.__ws.race.worms[me].mut[i] = 1; }, [lists.genes.indexOf(key), me]); await shoot('ge-' + key);
    await ws(([me, more]) => { const { race: r, G } = window.__ws, w = r.worms[me], p = G.players[0]; window.__go(0.3); Object.assign(w, more); p.side = false; delete p.back; p.cam.pitch = 0.4; }, [me, DOING[key] || {}]); if (DOING[key]) await page.waitForTimeout(400); await shoot('ge-' + key + '-2'); }
  // (Each item twice: as its player sees it, with two others not far ahead, and a little later from beside the road.)
  if (!what || what === 'items') for (const key of wanted(lists.items)) {
    const { me } = await race(9), [first, second] = WHEN[key] || [0.7, 1.3];
    await ws(([key, me, first]) => {
      const { race: r, G, give } = window.__ws, w = r.worms[me], a = window.__fwd();
      r.worms.forEach((o, i) => { if (o === w) return; const k = (i - me + 8) % 8, d = k < 3 ? 1 + k * 6 : -4 - k * 4, l = [0, -2, 2.2, 3, -3, 1, -1, 2][k]; Object.assign(o, { x: w.x + Math.sin(a) * d + Math.cos(a) * l, z: w.z + Math.cos(a) * d - Math.sin(a) * l, s: w.s + d, prog: w.prog + d, hint: -1, lazy: k < 3 ? 0.5 : 1 }); });
      w.money = 3; window.__go(0.1); give(me, key); G.players[0].back = 9; window.__go(first);
    }, [key, me, first]);
    await shoot(`it-${key}-1`); await ws((s) => window.__go(s), second - first); await aside(true); await drawn(); await page.screenshot({ path: `${out}/it-${key}-2.png` }); await aside(false);
  }
  console.log('errors:', errs.length ? [...new Set(errs)].slice(0, 6) : 'none');
  await browser.close();
  process.exit(errs.length ? 1 : 0);
})();
