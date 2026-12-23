// The state of a race as a message, twenty times a second from the host to everyone else in the room, and how each
// part of it is read back. Everything here goes by the tables that say what there is (sim/states.js, sim/events,
// sim/items, sim/things, sim/genes), so something new in one of those needs nothing done here, except that PROTO in
// room.js has to go up by one: a list that's longer in one browser than another would be read wrongly.
import { ACTIONS } from '../sim/worm.js';
import { STATES, TOLD } from '../sim/states.js';
import { EVENT, EVENT_KINDS } from '../sim/events/index.js';
import { THINGS, THING } from '../sim/things/index.js';
import { MAX_WORMS } from '../sim/acts.js';

export const RACE_STATES = ['countdown', 'racing', 'done'];
const r2 = (v) => Math.round(v * 100) / 100;

// w: for each worm, one after another, these numbers; the last of them is a bit each for the FLAGS.
export const FIELDS = ['x', 'z', 'count', 'action', 'taps', 'prog', 'lap', 'rank', 'finishTime', 'fall', 'lift', 'hurts', 'items', 'item', 'money', 'cuts', 'flags'];
export const FLAGS = ['human', 'finished', 'out', 'dead', 'pit', 'bit', 'scarlet', 'glam'];
const SENT = { action: (w) => Math.max(0, ACTIONS.indexOf(w.action)), prog: (w) => Math.round(w.prog * 10) / 10, flags: (w) => FLAGS.reduce((n, k, i) => n | (w[k] ? 1 << i : 0), 0) };

// reports: what's happened since the last message (race.events), for the guests' sounds and pictures.
export function snapshot(race, reports = []) {
  const { worms } = race, wx = race.weather, d = EVENT[wx.type];
  const pairs = (list) => (list.length ? list : undefined); // (anything there's none of is left out)
  return { t: 's', c: Math.round(race.clock * 1000) / 1000, st: RACE_STATES.indexOf(race.state), ck: race.chicks,
    w: worms.flatMap((w) => FIELDS.map((k) => (SENT[k] ? SENT[k](w) : r2(w[k])))),
    // on: what's the matter with them: which worm, which of the TOLD states, and how much of it.
    on: pairs(worms.flatMap((w) => TOLD.flatMap((k, i) => (w[k] > 0 ? [w.idx, i, STATES[k].tell === 'n' ? r2(w[k]) : 1] : [])))),
    // m: their mutations: which worm, which mutation, how many of it.
    m: pairs(worms.flatMap((w) => w.mut.flatMap((n, g) => (n ? [w.idx, g, n] : [])))),
    // ch, we, fu: who's chained to whom, who's married to whom, and who's part of whom, in pairs.
    ch: pairs(worms.flatMap((w) => w.chains.filter((o) => o > w.idx).flatMap((o) => [w.idx, o]))),
    we: pairs(worms.flatMap((w) => (w.wed > w.idx ? [w.idx, w.wed] : []))),
    fu: pairs(worms.flatMap((w) => (w.fusedTo >= 0 ? [w.idx, w.fusedTo] : []))),
    // x: worms made since the start: which worm each is, the piece it was cut off (-1: none, it's a newcomer), its own name as a piece, and the worm it all began with.
    x: pairs(worms.slice(race.base).map((w) => [w.char, w.from, w.pid, w.root])),
    // b: which item boxes are there, a 1 or a 0 each.   e: the things on the road: which it is, its number, what sort, x, z, and one number more if its sort needs one.
    b: race.boxes.map((b) => (b.t > 0 ? 0 : 1)).join(''),
    e: pairs(race.things.flatMap((t) => [t.id, THINGS.indexOf(t.type), r2(t.x), r2(t.z), THING[t.type].n ? r2(THING[t.type].n(t)) : 0])),
    // ev: the random event: which, seconds in, seconds in all, the name it goes by if it isn't its own, then whatever numbers it sends.
    ev: d ? [EVENT_KINDS.indexOf(wx.type), r2(wx.t), r2(wx.len), wx.title ? EVENT_KINDS.indexOf(wx.title) : -1, ...(d.visit ? [wx.visit] : []), ...(d.send ? d.send(wx) : wx.data || []).map(r2)] : [0, 0, 0, -1],
    // r: the reports (except each lunge, which a guest can tell from the counts).
    r: pairs(reports.filter((e) => e.type !== 'spasm')) };
}

// Whether a message is what it should be. (It's from somebody else's browser, so nothing in it is taken on trust.)
const numbers = (l, size = 1) => l === undefined || (Array.isArray(l) && l.length % size === 0 && l.length < 5000 && l.every(Number.isFinite));
export function sound(s, base) {
  return !!s && Number.isFinite(s.c) && numbers(s.w, FIELDS.length) && s.w.length >= base * FIELDS.length && s.w.length <= MAX_WORMS * FIELDS.length
    && numbers(s.on, 3) && numbers(s.m, 3) && numbers(s.ch, 2) && numbers(s.we, 2) && numbers(s.fu, 2) && numbers(s.e, 5) && numbers(s.ev) && s.ev.length >= 4
    && (s.x === undefined || (Array.isArray(s.x) && s.x.every((x) => Array.isArray(x) && Number.isInteger(x[0]) && typeof x[2] === 'string')))
    && (s.b === undefined || typeof s.b === 'string') && (s.r === undefined || (Array.isArray(s.r) && s.r.length < 500));
}
// Whether a report makes sense in a race with that many worms.
export const sane = (e, worms) => !!e && typeof e.type === 'string' && ['idx', 'other', 'twin'].every((k) => e[k] === undefined || (Number.isInteger(e[k]) && e[k] >= 0 && e[k] < worms))
  && ['x', 'z', 'lap', 'item', 'gene'].every((k) => e[k] === undefined || Number.isFinite(e[k])) && (e.what === undefined || typeof e.what === 'string') && (e.kind === undefined || EVENT_KINDS.includes(e.kind));
