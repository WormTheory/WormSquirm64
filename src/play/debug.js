// For the tests, and for poking at a race from the browser console: everything's on window.__ws.
import { speedOf } from '../sim/worm.js';
import { begin } from '../sim/events/index.js';
import { give, ITEM } from '../sim/items/index.js';
import { LOBBY } from '../net/room.js';
import { settings } from '../ui/settings.js';
import { game } from './game.js';
import { menus, inputs, renderer } from './screen.js';
import { startSession, online } from './session.js';

window.__ws = {
  game, menus, inputs, online, settings, speedOf, lobby: LOBBY,
  get race() { return game.stage.race; }, get G() { return game.stage; }, get phase() { return game.phase; }, get net() { return game.net; }, get nest() { return game.nest; },
  get ceremony() { return game.ceremony; }, get session() { return game.session; }, get memory() { return renderer.info.memory; },
  // give(worm, item) hands a worm an item, by its number or its key.
  give: (i, item) => give(game.stage.race, game.stage.race.worms[i], typeof item === 'string' ? ITEM[item] : item),
  // event(kind, worm) starts a random event now, and says which worm it's after. Returns the event that's on.
  event(kind, target) {
    const { race } = game.stage;
    if (!race.rng) return;
    race.things = race.things.filter((t) => t.type !== 'decoy'); // (or a bird sent for would only take that)
    begin(race, race.weather, kind, target);
    return race.weather.type;
  },
  // quick(n, track) starts a VS race at once with n players on made-up devices.
  quick(n = 1, track = 0, cpu = true) {
    const devs = ['kbR', 'kbL', 'pad0', 'pad1'];
    startSession({ mode: 'vs', cpu, track, players: Array.from({ length: n }, (_, i) => ({ devs: [devs[i]], char: i })) });
  },
};
