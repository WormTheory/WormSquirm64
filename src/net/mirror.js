// What a guest has in place of a race. It has the same shape as Race, so the rest of the game
// (models, HUD, sounds) can't tell the difference, but it decides nothing: it shows the host's
// messages (pack.js) a tenth of a second behind, sliding whatever moves between the two either side of that moment.
import { buildTrack } from '../sim/track.js';
import { lineUp } from '../sim/carry.js';
import { makeWorm, ACTIONS } from '../sim/worm.js';
import { TOLD } from '../sim/states.js';
import { noGenes, addGene } from '../sim/genes/index.js';
import { makeBoxes } from '../sim/items/index.js';
import { THINGS } from '../sim/things/index.js';
import { EVENT, EVENT_KINDS, clearEvent } from '../sim/events/index.js';
import { RACE_STATES, FIELDS, FLAGS, sound, sane } from './pack.js';

const DELAY = 0.1, PER = FIELDS.length; // seconds shown behind the host
const AT = Object.fromEntries(FIELDS.map((k, i) => [k, i]));
const PLAIN = ['prog', 'lap', 'rank', 'finishTime', 'hurts', 'items', 'item', 'money', 'cuts']; // (copied just as they are)
const threes = (l, fn) => { for (let i = 0; l && i + 2 < l.length; i += 3) fn(l[i], l[i + 1], l[i + 2]); };
const twos = (l, fn) => { for (let i = 0; l && i + 1 < l.length; i += 2) fn(l[i], l[i + 1]); };

export class MirrorRace {
  constructor({ trackDef, racers, chicks = 3 }) {
    this.track = buildTrack(trackDef);
    this.laps = trackDef.laps;
    this.clock = -5; this.state = 'countdown'; this.events = []; this.chicks = chicks;
    this.worms = lineUp(this.track, racers);
    this.order = [...this.worms];
    this.base = this.worms.length;
    this.boxes = makeBoxes(this.track); this.things = [];
    this.weather = clearEvent({ t: 0, title: null });
    this.buf = []; this.rc = null; this.taken = null; this.pend = {}; this.mine = new Set(); this.sentAt = 0;
  }

  get time() { return Math.max(0, this.clock); }

  // This browser's own players. Their presses are sent to the host; here they only make the worm shiver at once.
  setAim(i, yaw) { this.worms[i].look = yaw; this.mine.add(i); }
  press(i, action) {
    if (this.state === 'countdown') return;
    this.worms[i].taps++;
    (this.pend[i] || (this.pend[i] = [])).push(ACTIONS.indexOf(action));
  }
  // The controls message for the given worms, or null if there's nothing new and one went lately (30 a second at most).
  takeInputs(idxs, now) {
    const any = idxs.some((i) => this.pend[i] && this.pend[i].length);
    if (!any && now - this.sentAt < 33) return null;
    this.sentAt = now;
    const p = idxs.map((i) => [Math.round(this.worms[i].look * 1000) / 1000, this.pend[i] || []]);
    this.pend = {};
    return p;
  }

  onSnap(s) {
    if (!sound(s, this.base)) return;
    this.buf.push(s);
    if (this.buf.length > 30) this.take(this.buf.shift());
  }

  step(dt) {
    const buf = this.buf;
    if (!buf.length) return;
    // The moment being shown runs on its own clock, nudged towards a tenth of a second behind the newest message.
    const target = buf[buf.length - 1].c - DELAY;
    if (this.rc === null || Math.abs(target - this.rc) > 0.5) this.rc = target;
    else this.rc += dt + (target - this.rc) * 0.05;
    let at = 0;
    for (let i = 0; i < buf.length; i++) if (buf[i].c <= this.rc) at = i;
    for (let i = 0; i <= at; i++) this.take(buf[i]);
    const a = buf[at], b = buf[Math.min(at + 1, buf.length - 1)];
    this.clock = this.rc;
    this.slide(a, b, b.c > a.c ? Math.max(0, Math.min(1, (this.rc - a.c) / (b.c - a.c))) : 0);
    if (at > 0) buf.splice(0, at); // (done with those)
  }

  // Everything in a message that's one thing or another, once each, in order: nothing here slides.
  take(s) {
    if (this.taken !== null && s.c <= this.taken) return;
    this.taken = s.c;
    this.state = RACE_STATES[s.st] || 'racing';
    if (Number.isInteger(s.ck)) this.chicks = s.ck;
    const { worms } = this, W = s.w;
    // Worms that have joined the race: cut off another, or come from somewhere else.
    for (let i = worms.length; i < W.length / PER; i++) {
      const x = (s.x || [])[i - this.base] || [0, -1, '', i], w = makeWorm(i, x[0], false, W[i * PER], W[i * PER + 1]);
      Object.assign(w, { from: x[1], pid: x[2], evil: x[2][0] === 'e', root: worms[x[3]] ? x[3] : i, count: W[i * PER + AT.count] });
      worms.push(w);
    }
    for (const w of worms) { for (const k of TOLD) w[k] = 0; w.mut = noGenes(); w.chains = []; w.wed = -1; w.fusedTo = -1; }
    threes(s.on, (i, k, n) => { if (worms[i] && TOLD[k]) worms[i][TOLD[k]] = n; });
    threes(s.m, (i, g, n) => { if (worms[i] && worms[i].mut[g] === 0) addGene(worms[i].mut, g, n); });
    twos(s.ch, (i, j) => { if (worms[i] && worms[j]) { worms[i].chains.push(j); worms[j].chains.push(i); } });
    twos(s.we, (i, j) => { if (worms[i] && worms[j]) { worms[i].wed = j; worms[j].wed = i; } });
    twos(s.fu, (i, j) => { if (worms[i] && worms[j]) worms[i].fusedTo = j; });
    worms.forEach((w, i) => {
      const k = i * PER;
      if (W[k] === undefined) return;
      if (W[k + AT.count] > w.count) { w.count = W[k + AT.count]; w.action = ACTIONS[W[k + AT.action]]; this.events.push({ type: 'spasm', idx: i, action: w.action }); }
      if (!this.mine.has(i)) w.taps = W[k + AT.taps];
      for (const f of PLAIN) w[f] = W[k + AT[f]];
      FLAGS.forEach((f, bit) => { w[f] = !!(W[k + AT.flags] & (1 << bit)); });
    });
    this.order = [...worms].sort((p, q) => p.rank - q.rank);
    this.boxes.forEach((box, i) => { box.t = s.b && s.b[i] === '0' ? 1 : 0; });
    this.events.push(...(s.r || []).filter((e) => sane(e, worms.length)));
  }

  // Whatever moves: f of the way from message a to message b.
  slide(a, b, f) {
    const mid = (p, q) => p + (q - p) * f;
    this.worms.forEach((w, i) => {
      const A = a.w, B = b.w, k = i * PER;
      if (A[k] === undefined || B[k] === undefined) return;
      // (Something put down somewhere else altogether is there at once, not dragged across the map.)
      const jump = Math.hypot(B[k] - A[k], B[k + 1] - A[k + 1]) > 12;
      w.x = jump ? A[k] : mid(A[k], B[k]); w.z = jump ? A[k + 1] : mid(A[k + 1], B[k + 1]);
      const lift = A[k + AT.lift], fall = A[k + AT.fall];
      w.lift = lift > 0 && B[k + AT.lift] > 0 ? mid(lift, B[k + AT.lift]) : lift;
      w.fall = fall > 0 ? Math.max(0.01, fall - (this.rc - a.c)) : 0;
    });
    // Things on the road, each known by its number, so one that's moving can be followed from one message to the next.
    const later = {};
    for (let i = 0; b.e && i < b.e.length; i += 5) later[b.e[i]] = i;
    this.things = [];
    for (let i = 0; a.e && i < a.e.length; i += 5) {
      const j = later[a.e[i]], [id, sort, x, z, n] = a.e.slice(i, i + 5);
      if (THINGS[sort]) this.things.push({ id, type: THINGS[sort], x: j === undefined ? x : mid(x, b.e[j + 2]), z: j === undefined ? z : mid(z, b.e[j + 3]), n });
    }
    // The random event. (See events/index.js: an event's numbers slide if it says they do, an angle the short way round.)
    const E = a.ev, wx = clearEvent(this.weather), type = EVENT_KINDS[E[0]] || 'none', d = EVENT[type], next = b.ev[0] === E[0] && b.ev.length === E.length ? b.ev : null;
    wx.type = type; wx.t = E[1] + (this.rc - a.c); wx.len = E[2]; wx.title = E[3] > 0 ? EVENT_KINDS[E[3]] : null;
    if (!d) return;
    const list = E.slice(4);
    if (d.visit) wx.visit = this.worms[list[0]] ? list[0] : -1;
    const from = d.visit ? 1 : 0, now = list.slice(from).map((v, i) => {
      const how = next && (d.slides || '')[i], to = how ? next[4 + from + i] : v;
      return how === 'p' ? mid(v, to) : how === 'a' ? v + Math.atan2(Math.sin(to - v), Math.cos(to - v)) * f : v;
    });
    if (d.show) d.show(wx, now); else wx.data = now;
  }
}
