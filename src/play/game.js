// What's going on: the one thing that everything in this folder shares.
import { Carry } from '../sim/carry.js';
import { disposeWorld } from '../looks/scenery.js';

export const game = {
  phase: 'menu',         // 'menu' (worms go round behind the menus), 'race', 'paused', 'after' (the results are up), 'ceremony', 'after-ceremony'
  clock: 0,              // seconds since the page was opened
  stage: null,           // the race in hand, with its scenery, its models and the people playing it here (stage.js)
  session: null,         // what's being played offline: { mode, cpu, spectate, humans: [{ devs, char }], track, cup, round, points } (session.js)
  net: null,             // or online: the room, and the message that started the race (session.js)
  carry: new Carry(),    // what's stuck to the worms so far, through a cup or an online room (sim/carry.js)
  nest: null,            // where the bird's taken any that have been eaten (looks/nest.js)
  ceremony: null,        // the medal ceremony at the end of a cup, while it's on
};

// Everything that's stuck to the worms comes off, and nobody's been eaten.
export function resetCarry() {
  game.carry = new Carry();
  if (game.nest) { disposeWorld(game.nest.scene); game.nest = null; }
}
export const race = () => game.stage.race;
// Whether a worm belongs to somebody playing on this screen.
export const mine = (idx) => game.stage.players.some((p) => !p.spectator && p.me === idx);
