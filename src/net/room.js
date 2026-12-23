// A room: one host and the browsers that have joined it. The host's browser runs the race and is
// the only one that decides anything; everyone else sends their controls and shows what comes back.
// A browser can bring several players (its split screen), and a room holds eight racers at most.
// Nothing here touches the page, so the same code would run in Node. Every message is a plain
// object with a type `t`:
//   guest -> host   hello {v, n: how many players it brings}
//                   pick {l: which of its players, c: worm number, or -1 to put it back}
//                   in {p: [[look, [action numbers]], ...]}        (controls, one entry per player it brought)
//   host -> guests  room {room}                                    (the whole lobby state, whenever it changes)
//                   deny {why}
//                   start {track, racers: [{char, human, ...}] (sim/carry.js), seats, seatIdx: [worm number for each seat], chicks}
//                   s {c, st, w, ...}                              (the state of the race; see pack.js)
import { TRACKS } from '../sim/track.js';

export const PROTO = 19, MAX_RACERS = 8;
export const LOBBY = 'open-games-v' + PROTO; // (a new protocol gets its own list, so nobody's shown a game they can't join)

// A room code: four letters, no look-alikes.
export function roomCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = '';
  try { for (const v of crypto.getRandomValues(new Uint8Array(4))) s += A[v % A.length]; } catch (e) { for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; }
  return s;
}

// What other browsers say can't be taken on trust: a room, or the start of a race, is only believed if it's the right
// shape, and only the parts of it that are looked for are kept. Returns null for one that makes no sense.
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const seatOk = (s) => s && typeof s.peer === 'string' && whole(s.local, 0, 3);
function cleanRoom(r) {
  if (!r || typeof r.code !== 'string' || !/^[A-Z]{4}$/.test(r.code) || !whole(r.track, 0, TRACKS.length - 1) || !Array.isArray(r.seats) || r.seats.length > MAX_RACERS) return null;
  if (!r.seats.every((s) => seatOk(s) && whole(s.char, -1, 7))) return null;
  return { code: r.code, priv: !!r.priv, track: r.track, cpu: !!r.cpu, phase: r.phase === 'race' ? 'race' : 'lobby', seats: r.seats.map((s) => ({ peer: s.peer, local: s.local, char: s.char })) };
}
const startOk = (m) => whole(m.track, 0, TRACKS.length - 1) && Array.isArray(m.racers) && m.racers.length > 0 && m.racers.length <= 16 && m.racers.every((r) => r && whole(r.char, 0, 8))
  && Array.isArray(m.seats) && m.seats.every(seatOk) && Array.isArray(m.seatIdx) && m.seatIdx.length === m.seats.length && m.seatIdx.every((i) => whole(i, 0, m.racers.length - 1));

export class Room {
  // n: how many players this browser brings. Everyone starts with no worm (char -1) and picks one. cb: { onRoom(), onStart(msg), onSnap(msg), onInput(peer, p), onPeerLeft(peer), onEnd(why) }
  constructor(tr, role, code, n, cb) {
    this.tr = tr; this.role = role; this.cb = cb; this.self = tr.self; this.code = code;
    this.hostPeer = role === 'host' ? tr.self : null;
    this.state = null;
    if (role === 'host') {
      this.state = { code, priv: false, track: 0, cpu: true, phase: 'lobby', seats: [] };
      for (let i = 0; i < n; i++) this.state.seats.push({ peer: this.self, local: i, char: -1 });
    } else {
      this.waiting = setTimeout(() => { if (!this.state) this.end("Couldn't find that game."); }, 25000);
    }
    tr.on.msg = (p, m) => this.msg(p, m);
    tr.on.join = (p) => { if (role === 'guest' && !this.state) tr.send({ t: 'hello', v: PROTO, n }, p); };
    tr.on.leave = (p) => this.left(p);
  }

  get isHost() { return this.role === 'host'; }
  mine() { return this.state ? this.state.seats.filter((s) => s.peer === this.self) : []; }

  // The nearest worm to `want` that nobody has, looking in direction dir.
  free(want, dir) {
    const used = new Set(this.state.seats.map((s) => s.char));
    let c = ((want % 8) + 8) % 8;
    for (let k = 0; k < 8; k++, c = (c + dir + 8) % 8) if (!used.has(c)) return c;
    return 0;
  }

  sync() { this.tr.send({ t: 'room', room: this.state }); this.cb.onRoom(); }

  msg(p, m) {
    if (!m || typeof m.t !== 'string') return;
    if (this.isHost) {
      const st = this.state;
      if (m.t === 'hello') {
        if (st.seats.some((s) => s.peer === p)) return;
        const n = Math.max(0, Math.min(4, m.n | 0));
        if (m.v !== PROTO) return this.tr.send({ t: 'deny', why: 'That game is on a different version. Reload the page and try again.' }, p);
        if (!n || st.seats.length + n > MAX_RACERS) return this.tr.send({ t: 'deny', why: 'That game is full.' }, p);
        for (let i = 0; i < n; i++) st.seats.push({ peer: p, local: i, char: -1 });
        this.sync();
      } else if (m.t === 'pick') this.applyPick(p, m.l | 0, m.c | 0);
      else if (m.t === 'in' && Array.isArray(m.p)) this.cb.onInput(p, m.p);
    } else if (m.t === 'room' && (!this.hostPeer || p === this.hostPeer)) {
      const room = cleanRoom(m.room);
      if (!room || room.code !== this.code) return;
      clearTimeout(this.waiting);
      this.hostPeer = p; this.state = room;
      this.cb.onRoom();
    } else if (m.t === 'deny' && !this.state) this.end(typeof m.why === 'string' ? m.why.slice(0, 120) : "Couldn't join.");
    else if (p !== this.hostPeer) return;
    else if (m.t === 'start') { if (startOk(m)) this.cb.onStart(m); }
    else if (m.t === 's') this.cb.onSnap(m);
  }

  left(p) {
    if (this.isHost) {
      if (!this.state.seats.some((s) => s.peer === p)) return;
      this.cb.onPeerLeft(p);
      this.state.seats = this.state.seats.filter((s) => s.peer !== p);
      this.sync();
    } else if (p === this.hostPeer) this.end('The host left.');
  }

  // One of this browser's players takes a worm (or, with -1, puts theirs back). The host says no to one that's taken.
  pick(local, c) { if (this.isHost) this.applyPick(this.self, local, c); else this.tr.send({ t: 'pick', l: local, c }, this.hostPeer); }
  applyPick(peer, local, c) {
    const st = this.state, seat = st.seats.find((s) => s.peer === peer && s.local === local);
    if (!seat || st.phase !== 'lobby' || c < -1 || c > 7 || (c >= 0 && st.seats.some((s) => s.char === c))) return;
    seat.char = c;
    this.sync();
  }

  // Host only: change a lobby setting, start the race, come back to the lobby.
  set(key, value) { this.state[key] = value; this.sync(); }
  // dress: adds to the list of racers whatever has stuck to them in this room's earlier races (eaten by the bird,
  // cut in two, and so on). A worm's other half goes on the end of the list, so the seats' worm numbers hold.
  // more: anything else the race starts with (how many of the bird's chicks are left).
  start(dress = (r) => r, more = {}) {
    const st = this.state;
    if (st.seats.length < 2) st.cpu = true; // a race needs someone to race
    for (const s of st.seats) if (s.char < 0) s.char = this.free(0, 1); // anyone still choosing gets what's left
    const used = new Set(st.seats.map((s) => s.char));
    const ai = st.cpu ? [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !used.has(c)) : [];
    const msg = {
      ...more, t: 'start', track: st.track,
      racers: dress(ai.map((char) => ({ char, human: false })).concat(st.seats.map((s) => ({ char: s.char, human: true })))),
      seats: st.seats.map((s) => ({ peer: s.peer, local: s.local })), seatIdx: st.seats.map((_, k) => ai.length + k),
    };
    st.phase = 'race';
    this.tr.send(msg);
    this.sync();
    this.cb.onStart(msg);
  }
  toLobby() { this.state.phase = 'lobby'; this.sync(); }

  sendSnap(s) { this.tr.send(s); }
  sendInput(p) { this.tr.send({ t: 'in', p }, this.hostPeer); }

  end(why) { this.close(); this.cb.onEnd(why); }
  close() { clearTimeout(this.waiting); this.tr.on = {}; this.tr.close(); }
}

// The list of open games. There's no server to keep one, so everyone looking at the list, and every
// host whose game isn't private, joins one more room. A host sends an advert to each browser that
// arrives, whenever it changes, and every three seconds; a browser lists the adverts heard in the last ten.
export class OpenGames {
  constructor(open) {
    this.games = new Map(); this.ad = null; this.tr = null; this.failed = null;
    open(LOBBY).then((tr) => {
      if (this.closed) return tr.close();
      this.tr = tr;
      tr.on.join = (p) => tr.send(this.ad ? { t: 'ad', ...this.ad } : { t: 'ask' }, p);
      tr.on.leave = (p) => this.games.delete(p);
      tr.on.msg = (p, m) => {
        if (!m) return;
        if (m.t === 'ad' && typeof m.code === 'string' && /^[A-Z]{4}$/.test(m.code)) this.games.set(p, { code: m.code, n: m.n | 0, track: m.track | 0, racing: !!m.racing, at: Date.now() });
        else if (m.t === 'gone') this.games.delete(p);
        else if (m.t === 'ask' && this.ad) tr.send({ t: 'ad', ...this.ad }, p);
      };
      if (this.ad) tr.send({ t: 'ad', ...this.ad });
      this.timer = setInterval(() => { if (this.ad) tr.send({ t: 'ad', ...this.ad }); }, 3000);
    }).catch((e) => { this.failed = e; });
  }
  list() {
    for (const [p, g] of this.games) if (Date.now() - g.at > 10000) this.games.delete(p);
    return [...this.games.values()].sort((a, b) => a.code.localeCompare(b.code));
  }
  // Host: what to tell browsers about this game, or null to stop.
  advertise(ad) {
    if (!ad && this.ad && this.tr) this.tr.send({ t: 'gone' });
    this.ad = ad;
    if (ad && this.tr) this.tr.send({ t: 'ad', ...ad });
  }
  close() { this.closed = true; clearInterval(this.timer); if (this.tr) { if (this.ad) this.tr.send({ t: 'gone' }); this.tr.close(); } }
}
