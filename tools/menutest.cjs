// Checks the way round the screens after a race, and what's left over from it: CHANGE TRACK and backing out of it, a
// controller unplugged with its stick held over, races piling things up on the graphics card, hail at the medal ceremony,
// and who drives a fused worm in the next race. And who has random events: everybody who hasn't switched them off.
//   node tools/menutest.cjs <url> <folder for screenshots>
const { chromium } = require('playwright');
const noEvents = require('./noevents.cjs');

(async () => {
  const [url, out] = process.argv.slice(2);
  const browser = await chromium.launch(), errs = [], fails = [];
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(e.message));
  const ws = (fn, arg) => page.evaluate(fn, arg);
  const key = async (k, wait = 160) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
  const check = (what, ok) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) fails.push(what); };
  const screen = () => ws(() => window.__ws.menus.screen);
  // Runs whatever race is on to its end, all at once, and waits for the score screen. (With no items: a bird somebody whistled for could eat the player, and that ends a cup early.)
  const finish = async () => {
    await page.waitForFunction(() => window.__ws.phase === 'race', null, { timeout: 10000 });
    await ws(() => { const r = window.__ws.race, A = ['SQUIRM', 'WIGGLE', 'FLOP']; r.weather.on = false; r.weather.next = Infinity; r.boxes.forEach((b) => { b.t = 1e9; }); for (let n = 0; r.state !== 'done' && n < 90000; n++) { if (n % 12 === 0) r.worms.forEach((w) => { if (w.human) r.press(w.idx, A[(n / 12) % 3]); }); r.step(1 / 60); } });
    await page.waitForSelector('.panel table', { timeout: 10000 }); await page.waitForTimeout(300);
  };
  await noEvents(page); await page.goto(url); await page.waitForTimeout(800);

  // A VS race, through the menus: title, VS, player one, worm, track.
  await key('Enter'); await key('ArrowRight'); for (let i = 0; i < 6; i++) await key('Enter');
  check('a VS race starts from the menus', await ws(() => window.__ws.phase === 'race' && window.__ws.session.mode === 'vs'));
  await finish();
  await key('ArrowRight'); await key('Enter'); check('CHANGE TRACK leads to the tracks', await screen() === 'tracks');
  await key('ArrowRight'); await key('Enter', 400);
  check('and carries on the same game there', await ws(() => window.__ws.phase === 'race' && window.__ws.session.mode === 'vs' && window.__ws.G.trackIdx === 1 && window.__ws.G.players.length === 1));
  await finish();
  await key('ArrowRight'); await key('Enter'); for (let i = 0; i < 6 && await screen() !== 'mode'; i++) await key(await screen() === 'players' ? 'Escape' : 'Backspace');
  check('backing out of it gets to SELECT GAME', await screen() === 'mode');
  await ws(() => { const m = window.__ws.menus; m.setFocus(0); }); await key('Enter');
  for (let i = 0; i < 8 && await ws(() => window.__ws.phase) !== 'race'; i++) await key('Enter');
  check('and a Grand Prix picked there is a Grand Prix', await ws(() => window.__ws.phase === 'race' && window.__ws.session.mode === 'gp' && window.__ws.G.trackIdx === 0));

  // Fused in one race of a cup: in the next, the player drives the worm theirs is part of, and no computer does.
  await ws(() => { const r = window.__ws.race, me = window.__ws.G.players[0].me; r.weather.on = false; r.weather.next = Infinity; while (r.clock < 1) r.step(1 / 60); const o = r.worms.find((w) => !w.human); o.x = r.worms[me].x + 0.5; o.z = r.worms[me].z; for (const w of r.worms) if (w.idx !== me && w !== o) w.lift = 1; window.__ws.event('fused', o.idx); for (let n = 0; n < 180; n++) r.step(1 / 60); });
  await page.waitForTimeout(200);
  const body = await ws(() => { const w = window.__ws.race.worms[window.__ws.G.players[0].me]; return { char: w.char, human: w.human, ai: !!w.ai }; });
  check('a fused player drives the worm they are part of', body.human && !body.ai);
  await finish(); await key('Enter', 700);
  const next = await ws(() => { const w = window.__ws.race.worms[window.__ws.G.players[0].me]; return { char: w.char, human: w.human, ai: !!w.ai, out: w.out, humans: window.__ws.race.worms.filter((o) => o.human).length }; });
  check('and still does in the next race, by themselves', next.char === body.char && next.human && !next.ai && !next.out && next.humans === 1);

  // Hail, and the last race of the cup over: none of it hangs about at the ceremony.
  await finish(); await key('Enter', 600); await finish(); await key('Enter', 600);
  await page.waitForFunction(() => window.__ws.phase === 'race'); await ws(() => { const r = window.__ws.race; while (r.clock < 2) r.step(1 / 60); });
  await finish(); await ws(() => { window.__ws.event('hail'); }); await page.waitForTimeout(1500);
  const falling = await ws(() => (window.__ws.race.weather.hail || []).length);
  await key('Enter', 900);
  check('hail that was falling is gone from the medal ceremony', falling > 0 && await ws(() => window.__ws.phase === 'ceremony' && !window.__ws.race.weather.hail && window.__ws.race.weather.type === 'none'));
  await page.screenshot({ path: `${out}/menu-ceremony.png` });

  // A controller that goes away while its stick is held.
  await ws(() => { window.pad = { index: 0, connected: true, axes: [1, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.pad]; window.__ws.quick(4, 0); });
  await page.waitForTimeout(5600);
  const yaw = () => ws(() => window.__ws.G.players[2].cam.yaw);
  const a = await yaw(); await page.waitForTimeout(300); const b = await yaw();
  await ws(() => { window.pad = null; }); await page.waitForTimeout(150); const c = await yaw(); await page.waitForTimeout(400); const d = await yaw();
  check('a held stick turns the camera, and an unplugged one stops', Math.abs(b - a) > 0.1 && Math.abs(d - c) < 1e-6);

  // Race after race with the bird in it: what's on the graphics card doesn't mount up.
  const bird = async () => { await ws(() => { window.__ws.quick(1, 0); const r = window.__ws.race; while (r.clock < 1) r.step(1 / 60); window.__ws.event('bird', window.__ws.G.players[0].me); for (let n = 0; n < 340; n++) r.step(1 / 60); }); await page.waitForTimeout(700); return ws(() => window.__ws.memory.geometries); };
  await bird(); const first = await bird(); await bird(); await bird(); const later = await bird();
  check(`five races with a bird leave nothing behind on the graphics card (${first} shapes, then ${later})`, first > 5 && later <= first + 5);

  // Random events, in a browser that's never been here, and in one that has: kept is what it has in store.
  const visit = async (kept) => {
    const p = await browser.newPage(); p.on('pageerror', (e) => errs.push(e.message)); // (a page of its own has a store of its own)
    if (kept) await p.addInitScript((k) => { try { if (!localStorage.getItem('ws64-settings')) localStorage.setItem('ws64-settings', k); } catch (e) { /* (an empty page) */ } }, kept);
    await p.goto(url); await p.waitForTimeout(600); return p;
  };
  const inRace = (p) => p.evaluate(() => { window.__ws.quick(1, 0); return window.__ws.race.weather.on; });
  const newcomer = await visit();
  check('nothing happens to the worms behind the title', await newcomer.evaluate(() => window.__ws.phase === 'menu' && !window.__ws.race.weather.on));
  check('a newcomer has random events', await inRace(newcomer));
  const back = await visit('{"music":3,"events":false}');
  check('so does somebody with an "off" from before they came switched on, who keeps the rest', await inRace(back) && await back.evaluate(() => window.__ws.settings.music) === 3);
  await newcomer.reload(); await newcomer.waitForTimeout(600);
  await newcomer.click('text=OPTIONS'); await newcomer.click('text=RANDOM EVENTS: ON'); await newcomer.reload(); await newcomer.waitForTimeout(600);
  await newcomer.click('text=OPTIONS'); const off = await newcomer.locator('text=RANDOM EVENTS: OFF').count();
  check('and whoever switches them off has none, the next time as well', off === 1 && !await inRace(newcomer));

  console.log('errors:', errs.length ? errs : 'none');
  await browser.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
