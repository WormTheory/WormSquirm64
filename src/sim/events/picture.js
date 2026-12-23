// Random events: something goes wrong with the game, or with the players. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { birdOdds, weighted } from '../odds.js';
import { stun, wear, popped, swapPlaces, fly, leave, cue, racing, grounded, onRoad, leader, last } from '../acts.js';

// Rewind: how often everyone's whereabouts are taken down, for how many seconds back, and how long it takes to play them.
const TAPE = { every: 0.1, keep: 5.5, play: 2.6 };
export const SLOTS = { stops: [1.7, 2.5, 3.4], pays: 4 }; // when each reel stops, and when it pays out
const SNAP = 3.4; // seconds the rubber band stretches for
const TILT = { every: 0.4 };

// What the slot machine can come up with, how likely each is to be the one there are three of, and what happens to everybody if it is.
export const SYMBOLS = [
  { key: 'cherry', odds: 3, pay(race, w) { w.boost = 4; } },
  { key: 'bolt', odds: 2, pay(race, w) { if (!(w.giant > 0) && !popped(race, w)) w.shrunk = 5; }, all: (race) => race.events.push({ type: 'zap' }) },
  { key: 'dollar', odds: 3, pay(race, w) { w.money += 5; }, all: (race, up) => race.events.push({ type: 'paid', idx: up[0].idx }) },
  { key: 'skull', odds: 2, pay(race, w) { stun(race, w, 2); } },
  { key: 'gift', odds: 3, pay(race, w) { w.gift = race.rng.range(0.4, 1.4); } }, // (one each, wrapped: sim/items/list.js, PRESENTS)
  { key: 'bird', odds: 1.2, birdy: true, pay() {}, all: (race) => { race.summon = { kind: 'bird' }; } }, // (it's on its way)
];

// The things there might be an advert for, and what everybody finds themselves with afterwards.
export const ADVERTS = [
  { key: 'cola', after(race, w) { w.hic = 4.5; } },
  { key: 'soap', after(race, w) { w.suds = 6; } },
  { key: 'hats', after(race, w) { wear(race, w, Math.floor(race.rng() * 9)); } },
  { key: 'loans', after(race, w) { w.money += 3; } },
  { key: 'glue', after(race, w) { w.slow = Math.max(w.slow, 2.5); } },
  { key: 'sauce', after(race, w) { w.sauce = 3; } },
];

// Helpful tips. (None of them is any help, and that's a rule: nothing here may give away how anything works.)
export const TIPS = [
  'THE WORM IN FRONT IS AHEAD OF THE OTHER WORMS.',
  'WORMS HAVE NO ARMS. PLEASE DO NOT WAVE AT THEM.',
  'TO GO FURTHER, TRY BEING FURTHER ALONG.',
  'WINNING IS CONSIDERED BETTER THAN LOSING.',
  'THIS BOX IS A RECTANGLE.',
  'IF YOU ARE LOST, YOU ARE ON THE ROAD.',
  'EVERY RACE HAS A START. THIS ONE HAS HAD IT.',
  'IT IS NORMAL FOR A WORM TO LOOK LIKE THAT.',
  'DID YOU KNOW? YOU DO NOW.',
  'THERE IS NO TIP FOR THIS PART.',
  'PRESSING A BUTTON PRESSES THE BUTTON.',
  'REMEMBER TO BLINK.',
];
const TYPED = 17; // letters of it a second

export default [
  // Every worm goes the opposite way to where it's looking, until its owner catches on. (A computer worm works that out
  // after a few seconds, wise; a player has to turn the camera round. race.js does the rest.)
  { key: 'dizzy', name: 'MIX-UP', banner: 'MIX-UP! TURN ROUND!',
    begin(race, ev) { ev.len = race.rng.range(7, 9); for (const w of race.worms) w.wise = race.rng.range(1.2, 5); } },

  // Everybody looks like whoever was in front when it started, name and all. By the time it wears off, some of them have
  // come to believe it, and turn out to be somewhere else. (data: whom they all look like.)
  { key: 'identity', name: 'IDENTITY CRISIS', banner: 'IDENTITY CRISIS!', needs: 3,
    begin(race, ev, { live }) { ev.data = [leader(live).idx]; ev.len = 13; },
    end(race) {
      const who = racing(race).filter(onRoad).sort(() => race.rng() - 0.5);
      for (let k = 0; k + 1 < who.length && k < 4; k += 2) swapPlaces(race, who[k], who[k + 1]);
      cue(race, 'oh');
    } },

  // Three reels. If they match, it happens to everybody. (data: the three symbols they'll stop at.)
  { key: 'slots', name: 'ONE-ARMED BANDIT', banner: 'ONE-ARMED BANDIT!',
    begin(race, ev, { live }) {
      const rng = race.rng, any = () => Math.floor(rng() * SYMBOLS.length) % SYMBOLS.length;
      const win = SYMBOLS.indexOf(weighted(rng, SYMBOLS, (s) => (s.birdy ? (live.length > 1 ? s.odds * birdOdds(race) : 0) : s.odds)));
      ev.data = rng() < 0.75 ? [win, win, win] : [win, win, (win + 1 + Math.floor(rng() * (SYMBOLS.length - 1))) % SYMBOLS.length];
      if (rng() < 0.08) ev.data = [any(), any(), any()];
      ev.len = 6; ev.stopped = 0;
    },
    step(race, ev) {
      while (ev.stopped < 3 && ev.t >= SLOTS.stops[ev.stopped]) { ev.stopped++; cue(race, 'reel'); }
      if (ev.done || ev.t < SLOTS.pays) return;
      ev.done = true;
      const [a, b, c] = ev.data, up = racing(race);
      if (a !== b || b !== c || !up.length) { cue(race, 'lose'); return; }
      cue(race, 'win');
      for (const w of up) if (grounded(w) || SYMBOLS[a].key === 'dollar') SYMBOLS[a].pay(race, w);
      if (SYMBOLS[a].all) SYMBOLS[a].all(race, up);
    } },

  // A rubber band round the first worm and the last. It stretches, for as long as it can. (data: the two of them, and how
  // tight it's got, 0 to 1.)
  { key: 'elastic', name: 'RUBBER BANDING', banner: 'RUBBER BANDING!', needs: 2, slides: '..p',
    begin(race, ev, { live }) {
      const up = live.filter(onRoad), a = leader(up), b = last(up);
      if (!a || a === b || a.prog - b.prog < 5) return false;
      ev.data = [a.idx, b.idx, 0]; ev.len = SNAP + 2;
    },
    step(race, ev, dt) {
      const tr = race.track, d = ev.data, a = race.worms[d[0]], b = race.worms[d[1]];
      if (ev.done) return;
      if ([a, b].some((w) => w.out || w.finished)) { ev.t = ev.len; return; }
      d[2] = Math.min(1, ev.t / SNAP);
      // (It holds the one back and hurries the other up, more and more.)
      for (const [w, way] of [[a, -1], [b, 1]]) if (onRoad(w)) { const l = locate(tr, w.x, w.z, w.hint), v = way * 3 * d[2] * dt; w.x += l.tx * v; w.z += l.tz * v; }
      if (ev.t < SNAP) return;
      ev.done = true; d[2] = 0;
      cue(race, 'twang', b);
      const gap = Math.min(a.prog - b.prog, tr.length * 0.6);
      if (grounded(b)) fly(race, b, gap * 0.72, { secs: 1.3, high: 3.5, lat: 0.5, dazed: 0.3 });
      if (grounded(a)) fly(race, a, -gap * 0.5, { secs: 1.3, high: 3.5, lat: 0.5, dazed: 0.3 });
    },
    chosen: (race, ev) => (ev.data ? [ev.data[0], ev.data[1]] : []) },

  // The last few seconds, backwards. (Where everyone's been is taken down all the time, on race.tape, whatever's happening.)
  { key: 'rewind', name: 'REWIND', banner: 'REWIND!', can: (race) => race.firstFinish < 0 && !!race.tape && race.tape.length > 20,
    watch(race, dt) {
      if (race.weather.type === 'rewind') return;
      race.taped = (race.taped || 0) - dt;
      if (race.taped > 0) return;
      race.taped = TAPE.every;
      (race.tape || (race.tape = [])).push(race.worms.map((w) => [w.x, w.z, w.s, w.prog]));
      if (race.tape.length > TAPE.keep / TAPE.every) race.tape.shift();
    },
    begin(race, ev) {
      ev.tape = race.tape; race.tape = []; ev.len = TAPE.play + 0.1;
      ev.who = racing(race).filter((w) => ev.tape[0][w.idx]);
      // (Whatever's just happened to them hasn't happened yet.)
      for (const w of ev.who) Object.assign(w, { flight: null, tow: null, slide: null, soaked: 0, fall: 0, dead: false, bit: false, pit: false, nested: 0 });
    },
    step(race, ev) {
      const at = Math.max(0, 1 - ev.t / TAPE.play) * (ev.tape.length - 1), i = Math.floor(at), u = at - i, L = race.track.length;
      for (const w of ev.who) {
        const p = ev.tape[i][w.idx], q = (ev.tape[i + 1] || ev.tape[i])[w.idx] || p, far = Math.hypot(q[0] - p[0], q[1] - p[1]) > 6 ? 0 : u, ds = q[2] - p[2] - Math.round((q[2] - p[2]) / L) * L;
        Object.assign(w, { x: p[0] + (q[0] - p[0]) * far, z: p[1] + (q[1] - p[1]) * far, s: p[2] + ds * far, prog: p[3] + (q[3] - p[3]) * far, hint: -1, lift: 0.01, spasm: null, queued: null });
      }
    },
    end(race, ev) { for (const w of ev.who) { w.lift = 0; w.stun = Math.max(w.stun, 0.4); } } },

  // Everything goes three times as fast, and nobody's buttons need pressing more than once.
  { key: 'fastfwd', name: 'FAST FORWARD', banner: 'FAST FORWARD!', quick: 3,
    begin(race, ev) { ev.len = 5; },
    step(race, ev, dt, live) { for (const w of live) if (w.human && !w.queued) w.queued = w.action || 'SQUIRM'; } },

  // The world's turned upside down for a while, and everybody's change falls out of their pockets.
  { key: 'flip', name: 'UPSIDE DOWN', banner: 'UPSIDE DOWN!',
    begin(race, ev) { ev.len = 9; },
    step(race, ev, dt, live) {
      if (ev.done || ev.t < 0.9) return;
      ev.done = true;
      const rng = race.rng;
      for (const w of live) {
        if (w.finished || !(w.money >= 0.5)) continue;
        // (Half of it, in dollars as far as it'll go and quarters after that. Pennies are too small to find.)
        let half = Math.floor(w.money * 2) / 4;
        w.money -= half;
        for (let k = 0; k < 9 && half > 0; k++) { const bill = half >= 1, a = rng.range(0, Math.PI * 2), d = rng.range(2, 5); half -= bill ? 1 : 0.25; leave(race, 'cash', w.x + Math.cos(a) * d, w.z + Math.sin(a) * d, { n: bill ? 1 : 0, life: 20 }); }
        w.money += half; // (whatever's left over stays put)
        cue(race, 'spill', w);
      }
    } },

  // A word from the sponsors, with the race in a corner of the picture. Afterwards everyone's a satisfied customer. (data: which.)
  { key: 'advert', name: 'COMMERCIAL BREAK', banner: 'COMMERCIAL BREAK!',
    begin(race, ev) { ev.data = [Math.floor(race.rng() * ADVERTS.length) % ADVERTS.length]; ev.len = 7.5; },
    end(race, ev) { for (const w of racing(race)) if (grounded(w)) ADVERTS[ev.data[0]].after(race, w); cue(race, 'back'); } },

  // There's no money for a proper picture, or a band, or anything in the boxes but peel.
  { key: 'budget', name: 'BUDGET CUTS', banner: 'BUDGET CUTS!', rolls: 'PEEL', begin(race, ev) { ev.len = 13; } },

  // Somebody's knocked the cartridge. Worms come out in the wrong order, and keep turning up somewhere else.
  { key: 'tilt', name: 'CARTRIDGE TILT', banner: 'D0N\u2019T KN*CK TH# C&RTR!DG3',
    begin(race, ev) { ev.len = 8; ev.next_ = 0.8; },
    step(race, ev, dt, live) {
      const rng = race.rng, tr = race.track, up = live.filter(onRoad);
      if ((ev.next_ -= dt) > 0 || !up.length || ev.t > ev.len - 0.5) return;
      ev.next_ = TILT.every;
      const w = rng.pick(up), l = locate(tr, w.x, w.z, w.hint), p = pointAt(tr, l.s + rng.range(-6, 8), rng.range(-0.85, 0.85) * tr.hw);
      Object.assign(w, { x: p.x, z: p.z, hint: -1, spasm: null });
      cue(race, 'glitch', w);
    } },

  // A box with some advice in it. Nobody can go on till it's been read out, a letter at a time. (Pressing buttons at it
  // hurries it along.) (data: which it is, how many letters are up.)
  { key: 'tips', name: 'HELPFUL TIP', banner: 'HELPFUL TIP!',
    begin(race, ev, { live }) { ev.data = [Math.floor(race.rng() * TIPS.length) % TIPS.length, 0]; ev.len = 12; ev.taps = live.reduce((n, w) => n + (w.human ? w.taps : 0), 0); },
    step(race, ev, dt, live) {
      const d = ev.data, taps = race.worms.reduce((n, w) => n + (w.human ? w.taps : 0), 0), was = Math.floor(d[1]);
      d[1] += TYPED * dt * Math.min(1, ev.t / 0.6) + Math.min(3, Math.max(0, taps - ev.taps)) * 2;
      ev.taps = taps;
      if (was < TIPS[d[0]].length && Math.floor(d[1] / 2) !== Math.floor(was / 2)) cue(race, 'type');
      if (d[1] > TIPS[d[0]].length + TYPED * 1.1) { ev.t = ev.len; return; }
      for (const w of live) if (!w.finished) { w.hold = 0.1; w.spasm = null; w.queued = null; }
    },
    end(race) { cue(race, 'done'); } },
];
