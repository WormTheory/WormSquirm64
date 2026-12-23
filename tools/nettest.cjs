// Plays an online race between two tabs of one headless browser (linked through ?net=local, so no
// internet is needed): one hosts, the other finds it in the open games list and joins, both race,
// and both come back to the lobby. The game's files are handed to the browser straight from this folder.
//   node tools/nettest.cjs <folder for screenshots>
const { chromium } = require('playwright');
const noEvents = require('./noevents.cjs');
const fs = require('fs');
const path = require('path');

(async () => {
  const out = process.argv[2], repo = path.join(__dirname, '..');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 });
  await noEvents(ctx);
  await ctx.route('http://ws.test/**', (route) => {
    const file = path.join(repo, new URL(route.request().url()).pathname);
    if (!file.startsWith(repo) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ body: fs.readFileSync(file), contentType: file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  });
  const errs = [], fails = [];
  const check = (what, ok) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) fails.push(what); };
  const open = async (name) => {
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); });
    page.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await page.goto('http://ws.test/index.html?net=local');
    await page.waitForTimeout(600);
    const key = async (k, wait = 150) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
    // Title -> ONLINE -> the keyboard takes player 1, confirms, START -> the host-or-join screen.
    await key('Enter'); await key('ArrowRight'); await key('ArrowRight'); await key('Enter'); await key('Enter'); await key('Enter'); await key('Enter', 400);
    return { page, key, shot: (n) => page.screenshot({ path: `${out}/net-${name}-${n}.png` }), ws: (fn, arg) => page.evaluate(fn, arg) };
  };

  const host = await open('host');
  await host.key('Enter', 800); // HOST A GAME
  await host.shot('select');
  await host.key('Enter', 400); // the host takes the first worm
  const code = await host.ws(() => window.__ws.online.room && window.__ws.online.room.code);
  check('host opens a room with a four-letter code', /^[A-Z]{4}$/.test(code || ''));

  const guest = await open('guest');
  // Somebody else's page answers a newcomer with a refusal, a room and an advert that have code in them.
  const crook = await ctx.newPage();
  await crook.goto('http://ws.test/index.html?net=local');
  await crook.evaluate((lobby) => {
    const nasty = '<img src=x onerror="window.broken=1">';
    for (const code of ['QQQQ', 'ZZZZ']) { const bc = new BroadcastChannel('ws64:' + code); bc.postMessage({ from: 'crook', hb: 1 }); bc.onmessage = (e) => { if (!e.data.d) { if (e.data.hb && !e.data.to) bc.postMessage({ from: 'crook', hb: 1 }); return; } bc.postMessage({ from: 'crook', to: e.data.from, d: code === 'QQQQ' ? { t: 'deny', why: nasty } : { t: 'room', room: { code: nasty, seats: [{ peer: nasty, local: 0, char: 0 }], track: 0, phase: 'lobby' } } }); }; }
    const ad = new BroadcastChannel('ws64:' + lobby); setInterval(() => ad.postMessage({ from: 'crook', d: { t: 'ad', code: nasty, n: 1, track: 0 } }), 200);
  }, await guest.ws(() => window.__ws.lobby));
  await guest.page.waitForTimeout(700);
  for (const code of ['QQQQ', 'ZZZZ']) { await guest.ws((c) => window.__ws.online.join(c), code); await guest.page.waitForTimeout(900); if (code === 'QQQQ') check('a refusal is shown as plain text', (await guest.page.locator('.panel').innerText()).includes('<img src=x')); }
  check("nothing another browser sends runs in a player's page", await guest.ws(() => window.broken === undefined && !document.querySelector('.panel img[src=x]')));
  check('and a room that makes no sense is ignored', await guest.ws(() => window.__ws.menus.screen) === 'online-wait');
  await crook.close();
  // Hosting, and thinking better of it before the room is open.
  await guest.ws(() => { const o = window.__ws.online; o.leave(); o.host(); o.leave(); }); await guest.page.waitForTimeout(400);
  check('a room that was cancelled while it was opening stays closed', await guest.ws(() => window.__ws.online.room === null && window.__ws.menus.screen === 'online'));
  await guest.page.waitForSelector(`#ws-games button:has-text("${code}")`, { timeout: 8000 }).catch(() => {});
  await guest.shot('browse');
  check('the room shows in the guest\'s open games list', await guest.page.locator(`#ws-games button:has-text("${code}")`).count() === 1);
  await guest.page.click(`#ws-games button:has-text("${code}")`);
  await guest.page.waitForTimeout(1500);
  const seats = () => Promise.all([host, guest].map((t) => t.ws(() => window.__ws.online.room && window.__ws.online.room.state && window.__ws.online.room.state.seats.map((s) => s.char))));
  await guest.key('Enter', 500); // reaches for the worm the host already has
  let [hs, gs] = await seats();
  check('the guest is refused the host\'s worm', !!hs && hs.length === 2 && hs[0] === 0 && hs[1] === -1 && await guest.ws(() => window.__ws.menus.screen) === 'room-select');
  await guest.shot('select');
  await guest.key('ArrowRight'); await guest.key('Enter', 500);
  [hs, gs] = await seats();
  check('the guest picks another, and both sides agree on who has what', hs[1] === 1 && JSON.stringify(hs) === JSON.stringify(gs));
  await host.shot('lobby'); await guest.shot('lobby');

  await host.key('Enter', 6200); // START, then wait out the countdown
  check('both are racing', await host.ws(() => window.__ws.phase) === 'race' && await guest.ws(() => window.__ws.phase) === 'race');
  // (The host takes down where everybody is as it goes, to compare with what the guest is shown, which is always a little behind.)
  await host.ws(() => { window.__trail = []; setInterval(() => { const r = window.__ws.race; if (r) window.__trail.push([r.clock, r.worms.map((w) => [w.x, w.z])]); }, 15); });
  const keys = ['KeyJ', 'KeyK', 'KeyL', 'KeyI'];
  for (let i = 0; i < 24; i++) { await host.page.keyboard.press(keys[i % 4]); await guest.page.keyboard.press(keys[(i + 1) % 4]); await host.page.waitForTimeout(240); }
  await host.shot('race'); await guest.shot('race');
  const shown = await guest.ws(() => { const r = window.__ws.race; return { clock: r.clock, at: r.worms.map((w) => [w.x, w.z]) }; });
  const far = await host.ws(({ clock, at }) => {
    const T = window.__trail, i = T.findIndex((e) => e[0] >= clock), [t0, a] = T[i - 1], [t1, b] = T[i], u = (clock - t0) / (t1 - t0 || 1);
    // (Not counting one that was in two places at about that moment, by way of a portable hole, say.)
    return Math.max(...at.map(([x, z], k) => (Math.hypot(b[k][0] - a[k][0], b[k][1] - a[k][1]) > 2.5 ? 0 : Math.hypot(a[k][0] + (b[k][0] - a[k][0]) * u - x, a[k][1] + (b[k][1] - a[k][1]) * u - z))));
  }, shown);
  const hp = await host.ws(() => window.__ws.race.worms.map((w) => [w.x, w.z, w.count]));
  check(`the guest shows the worms where the host had them (furthest apart: ${far.toFixed(2)})`, far < 1);
  const mine = await guest.ws(() => window.__ws.G.players[0].me);
  check(`the guest's presses move its worm on the host (${hp[mine][2]} spasms)`, hp[mine][2] > 10);

  // Finish the host's race at once; the guest should follow it to the results.
  await host.ws(() => { const r = window.__ws.race, A = ['SQUIRM', 'WIGGLE', 'FLOP']; for (let n = 0; r.state !== 'done' && n < 60000; n++) { if (n % 12 === 0) r.worms.forEach((w) => { if (w.human) r.press(w.idx, A[(n / 12) % 3]); }); r.step(1 / 60); } });
  await host.page.waitForTimeout(3200);
  await host.shot('results'); await guest.shot('results');
  check('both reach the results', await host.ws(() => window.__ws.phase) === 'after' && await guest.ws(() => window.__ws.phase) === 'after');
  const order = (t) => t.ws(() => window.__ws.race.order.map((w) => w.char).join());
  check('both show the same finishing order', await order(host) === await order(guest));
  await host.key('Enter', 800); // BACK TO LOBBY
  check('both are back in the lobby', await host.ws(() => window.__ws.menus.screen) === 'room' && await guest.ws(() => window.__ws.menus.screen) === 'room');

  // The next race starts with what the last one did: a chick gone, two worms married. And the guest's worm is fused into another.
  // (Said to the host's record of the last race, and then that race's score screen is gone through again. Anybody the
  // bird had in the first one is brought back, and there are no items, or somebody might whistle for it again.)
  await host.key('Enter', 700);
  await host.ws(() => { const r = window.__ws.race; while (r.clock < 1) r.step(1 / 60); r.weather.on = false; r.weather.next = Infinity; for (const w of r.worms) { w.out = false; w.fusedTo = -1; } for (const b of r.boxes) b.t = 1e9; r.chicks = 1; r.worms[2].wed = 3; r.worms[3].wed = 2; const A = ['SQUIRM', 'WIGGLE', 'FLOP']; for (let n = 0; r.state !== 'done' && n < 60000; n++) { if (n % 12 === 0) r.worms.forEach((w) => { if (w.human) r.press(w.idx, A[(n / 12) % 3]); }); r.step(1 / 60); } });
  await host.page.waitForTimeout(3200); await host.key('Enter', 800); await host.key('Enter', 6200);
  const kept = (t) => t.ws(() => { const r = window.__ws.race; return r.chicks === 1 && r.worms[2].wed >= 0 && r.worms[3].wed >= 0 && !(r.worms[1].wed >= 0); });
  check('dead chicks and marriages last from race to race, for both', await kept(host) && await kept(guest));
  await host.ws((g) => { const r = window.__ws.race, o = r.worms[2]; r.weather.on = false; r.weather.next = Infinity; for (const b of r.boxes) b.t = 999; for (const w of [o, r.worms[g]]) Object.assign(w, { lift: 0, fall: 0, flight: null, tow: null }); o.x = r.worms[g].x + 0.4; o.z = r.worms[g].z; for (const w of r.worms) if (w !== o && w.idx !== g) w.lift = 1; window.__ws.event('fused', 2); for (let n = 0; n < 120; n++) r.step(1 / 60); }, mine);
  // (It hears of it as soon as the two browsers get round to it, which can be a while on a busy computer.)
  const moved = await guest.page.waitForFunction(() => window.__ws.G.players[0].me === 2, null, { timeout: 8000 }).then(() => true, () => false);
  check('a guest whose worm is fused is moved to the worm it is in', moved && await host.ws((g) => window.__ws.race.worms[g].fusedTo, mine) === 2);
  const n0 = await host.ws(() => window.__ws.race.worms[2].count);
  for (let i = 0; i < 12; i++) { await guest.page.keyboard.press(keys[i % 4]); await guest.page.waitForTimeout(240); }
  check('and drives it', await host.ws(() => window.__ws.race.worms[2].count) - n0 > 5 && await host.ws(() => window.__ws.race.worms[2].ai === null));

  await host.page.close();
  await guest.page.waitForTimeout(7000);
  await guest.shot('hostleft');
  check('when the host goes, the guest is told and put back on the online screen', await guest.ws(() => window.__ws.menus.screen) === 'online');

  console.log('errors:', errs.length ? errs : 'none');
  await browser.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
