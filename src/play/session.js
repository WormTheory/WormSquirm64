// The run of races: Grand Prix and VS offline, and an online room; starting each race, pausing, and leaving.
import { bodyOf } from '../sim/race.js';
import { TRACKS, CUPS } from '../sim/track.js';
import { ACTIONS } from '../sim/worm.js';
import { Carry } from '../sim/carry.js';
import { PICKABLE } from '../characters.js';
import { Online } from '../ui/online.js';
import { playSong, raceSong } from '../sound/music.js';
import * as sfx from '../sound/audio.js';
import { game, resetCarry } from './game.js';
import { menus, inputs } from './screen.js';
import { setupRace, backdrop, toTitle } from './stage.js';

// ---- offline ----
export function startSession(s) {
  sfx.unlock();
  game.net = null;
  game.session = { mode: s.mode, cpu: s.cpu, spectate: !!s.spectate, humans: people(s), track: s.track, cup: CUPS[s.cup || 0], round: 0, points: {} };
  resetCarry();
  startRace(s.mode === 'gp' ? game.session.cup.tracks[0] : s.track);
}
const people = (s) => s.players.map((p) => ({ devs: [...p.devs], char: p.char }));

// Everything's been chosen in the menus. (A track chosen from a results screen goes on with the same session.)
menus.onRace = (s) => {
  const again = s.again && game.session && game.phase === 'after';
  s.again = false;
  if (!again) return startSession(s);
  game.session.humans = people(s);
  startRace(s.track);
};

export function startRace(trackIdx) {
  const { session } = game, { humans } = session, used = new Set(humans.map((h) => h.char));
  if (session.mode !== 'gp') resetCarry(); // (what happens to a worm only sticks through a cup)
  // Players start at the back, behind whichever worms the computer has.
  const ai = session.cpu ? PICKABLE.map((_, i) => i).filter((i) => !used.has(i)) : [], racer = (char, human) => ({ char, human });
  const racers = game.carry.dress([...ai.map((c) => racer(c, false)), ...humans.map((h) => racer(h.char, true))]);
  setupRace(trackIdx, racers, session.spectate ? [{ devs: [], me: 0, spectator: true }] : humans.map((h, i) => ({ devs: h.devs, me: ai.length + i })), false);
  underWay(trackIdx);
}
function underWay(trackIdx) { menus.hide(); game.phase = 'race'; playSong(raceSong(trackIdx), true); }

// ---- online ----
export const online = new Online(menus, inputs, TRACKS, {
  phase: () => game.phase,
  dress: (racers) => game.carry.dress(racers),
  starting: () => ({ chicks: game.carry.chicks }),
  // The host has started a race (on the host, this is its own start).
  start(room, msg) {
    sfx.unlock();
    game.net = { room, msg }; game.session = null;
    // (A guest learns what's stuck to whom from the host's list. The nest stays as it was.)
    game.carry = new Carry();
    game.carry.note({ worms: msg.racers, chicks: msg.chicks >= 0 && msg.chicks <= 3 ? msg.chicks : 3 });
    const locals = [];
    msg.seats.forEach((s, k) => { if (s.peer === room.self && online.humans[s.local]) locals.push({ devs: online.humans[s.local].devs, me: msg.seatIdx[k] }); });
    setupRace(msg.track, msg.racers, locals, !room.isHost);
    underWay(msg.track);
  },
  snap(msg) { const { race } = game.stage; if (game.net && race.onSnap) race.onSnap(msg); },
  // Host: a guest's controls, one entry per player they brought.
  input(peer, p) {
    const { net, stage: { race } } = game;
    if (!net || !net.room.isHost) return;
    net.msg.seats.forEach((s, k) => {
      // (Whatever worm theirs is part of by now.)
      const e = s.peer === peer && p[s.local], idx = bodyOf(race, net.msg.seatIdx[k]);
      if (!Array.isArray(e)) return;
      if (Number.isFinite(e[0])) race.setAim(idx, e[0]);
      if (Array.isArray(e[1])) for (const a of e[1].slice(0, 8)) if (ACTIONS[a]) race.press(idx, ACTIONS[a]);
    });
  },
  // Host: a guest went away. The computer takes over their worms.
  peerLeft(peer) {
    const { net, stage: { race } } = game;
    if (!net || !net.room.isHost || !race.toAi) return;
    // (Unless somebody still here is driving the same worm, two of them having been fused.)
    const { seats, seatIdx } = net.msg, body = (k) => bodyOf(race, seatIdx[k]);
    for (const s of seats) if (s.peer === peer) s.gone = true;
    seats.forEach((s, k) => { if (s.peer === peer && !seats.some((o, j) => !o.gone && body(j) === body(k))) race.toAi(body(k)); });
  },
  ended() { backdrop(); },
});
menus.onOnline = (s) => online.open(s.players.map((p) => ({ dev: p.dev, devs: [...p.devs] })));

// ---- pausing ----
export function pause(on) {
  if (!on) { if (game.phase === 'paused') game.phase = 'race'; return menus.hide(); }
  const resume = { label: 'RESUME', fn: () => pause(false) };
  // (An online race can't stop for one player: this only covers the screen.)
  if (game.net) return menus.dialog('<div class="head">STILL RACING</div>', [resume, { label: 'LEAVE GAME', fn: () => online.leave() }], resume.fn, true);
  game.phase = 'paused';
  menus.dialog('<div class="head">PAUSED</div>', [resume, { label: 'QUIT', fn: toTitle }], resume.fn, true);
}
