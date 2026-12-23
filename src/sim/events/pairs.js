// Random events: two worms and what's between them. (index.js says what each part of an entry is for.)
import { locate, pointAt } from '../track.js';
import { grounded, along, fly, cue, racing } from '../acts.js';

// The chain: how far apart it lets two worms get; how near they must be for the hand to chain them where they are
// (otherwise a hand each carries them to a spot between: grab for the hands to come down, carry for the whole trip);
// seconds from then until the chain goes on; and how fast a chain hauls in two worms that something has flung apart.
// (most: how many chains one worm can be on.)
export const CHAIN = { len: 3.2, near: 4.5, grab: 0.45, carry: 2, at: 1.5, haul: 20, most: 3 };

// Two worms are brought together and joined by a chain. (Either may be on other chains: that's how a chain gang grows.)
const joined = {
  needs: 2, picks: (race, w) => grounded(w) && w.chains.length < CHAIN.most, least: 2,
  begin(race, ev, { live, pick }) {
    const tr = race.track, able = live.filter((w) => this.picks(race, w)), a = able.length ? pick(able) : null;
    // One worm, and whoever's nearest it that it isn't chained to already.
    const others = a ? able.filter((o) => o !== a && !a.chains.includes(o.idx)) : [];
    if (!others.length) return false;
    const gap = (o) => (o.x - a.x) ** 2 + (o.z - a.z) ** 2, b = others.reduce((m, o) => (gap(o) < gap(m) ? o : m)), far = Math.sqrt(gap(b)) > CHAIN.near;
    ev.chain = { a: a.idx, b: b.idx, far, t0: far ? CHAIN.carry : 0, from: [[a.x, a.z], [b.x, b.z]], to: null };
    if (far) {
      // Too far apart: they're set down side by side at the point of the road half way between them.
      const s = a.s + along(tr, a.s, b.s) / 2, pa = pointAt(tr, s + 0.8, -0.9), pb = pointAt(tr, s - 0.8, 0.9);
      ev.chain.to = [[pa.x, pa.z], [pb.x, pb.z]];
    }
    ev.len = ev.chain.t0 + CHAIN.at + 1.3;
  },
  step(race, ev) {
    const c = ev.chain, pair = [race.worms[c.a], race.worms[c.b]];
    if (pair.some((w) => !w || w.out)) { ev.t = ev.len; return; } // (one of them has gone: never mind)
    if (ev.done) return;
    pair.forEach((w, k) => {
      w.hold = 0.2; w.spasm = null; w.queued = null; // they're kept still until the chain is on
      if (!c.far || ev.t >= c.t0) { if (c.far && w.lift > 0) { w.lift = 0; w.x = c.to[k][0]; w.z = c.to[k][1]; w.hint = locate(race.track, w.x, w.z, -1).i; } return; }
      // Carried: up, across and down again, in a hand.
      const u = Math.max(0, (ev.t - CHAIN.grab) / (c.t0 - CHAIN.grab)), e = u * u * (3 - 2 * u);
      w.x = c.from[k][0] + (c.to[k][0] - c.from[k][0]) * e; w.z = c.from[k][1] + (c.to[k][1] - c.from[k][1]) * e;
      w.lift = u > 0 ? 0.01 + 5 * Math.sin(Math.PI * u) : 0;
    });
    if (ev.t < c.t0 + CHAIN.at) return;
    ev.done = true;
    pair[0].chains.push(c.b); pair[1].chains.push(c.a);
    if (this.vows) { pair[0].wed = c.b; pair[1].wed = c.a; }
    race.events.push({ type: 'chained', idx: c.a, other: c.b });
  },
  chosen: (race, ev) => (ev.chain ? [ev.chain.a, ev.chain.b] : []),
  send: (ev) => [ev.chain.a, ev.chain.b, ev.chain.far ? 1 : 0], show(ev, [a, b, far]) { ev.chain = { a, b, far: !!far, t0: far ? CHAIN.carry : 0 }; },
};

export default [
  { key: 'chain', name: 'CHAIN', banner: 'CHAIN!', ...joined },
  // A marriage is a chain and a promise: from now on what either earns, they share.
  { key: 'marry', name: 'MARRIAGE', banner: 'MARRIAGE!', ...joined, vows: true },
  // The other thing. Off comes the chain, what they had between them is split, and a third of that's the lawyer's. (Two
  // that were only chained together get the same treatment: it's quicker than explaining.)
  { key: 'divorce', name: 'DIVORCE', banner: 'DIVORCE!', needs: 2, can: (race) => couples(race).length > 0,
    begin(race, ev) {
      const all = couples(race), wed = all.filter(([a, b]) => a.wed === b.idx);
      if (!all.length) return false;
      const [a, b] = race.rng.pick(wed.length ? wed : all);
      ev.chain = { a: a.idx, b: b.idx, far: false, t0: 0 }; ev.len = CHAIN.at + 1.7;
    },
    step(race, ev) {
      const pair = [race.worms[ev.chain.a], race.worms[ev.chain.b]], [a, b] = pair;
      if (ev.done) return;
      if (ev.t < CHAIN.at) { for (const w of pair) { w.hold = 0.2; w.spasm = null; } return; }
      ev.done = true;
      a.chains = a.chains.filter((i) => i !== b.idx); b.chains = b.chains.filter((i) => i !== a.idx);
      if (a.wed === b.idx) a.wed = b.wed = -1;
      a.money = b.money = (a.money + b.money) / 3;
      cue(race, 'snip', a);
      const front = a.prog >= b.prog ? a : b;
      for (const w of pair) if (!w.out && !w.finished && grounded(w)) fly(race, w, w === front ? 7 : -5, { secs: 0.8, high: 2.6, lat: 1.3, dazed: 0.3 });
    },
    chosen: joined.chosen, send: joined.send, show: joined.show },
];
// Every two worms with a chain between them, both still on the road.
function couples(race) {
  const live = racing(race).filter(grounded);
  return live.flatMap((a) => a.chains.filter((i) => i > a.idx).map((i) => [a, race.worms[i]])).filter(([, b]) => live.includes(b));
}
