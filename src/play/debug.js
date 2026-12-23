// For the tests, and for poking at a race from the browser console: everything's on window.__ws.
import { STEP } from '../sim/race.js';
import { speedOf } from '../sim/worm.js';
import { begin, EVENTS } from '../sim/events/index.js';
import { GENES } from '../sim/genes/index.js';
import { give, ITEM, ITEMS } from '../sim/items/index.js';
import { TOLD } from '../sim/states.js';
import { THINGS } from '../sim/things/index.js';
import { EVENT_LOOKS } from '../looks/events/index.js';
import { LOBBY } from '../net/room.js';
import { settings } from '../ui/settings.js';
import { game } from './game.js';
import { menus, inputs, renderer } from './screen.js';
import { startSession, online } from './session.js';
import { react } from './react.js';

window.__ws = {
  game, menus, inputs, online, settings, speedOf, react, lobby: LOBBY,
  get race() { return game.stage.race; }, get G() { return game.stage; }, get phase() { return game.phase; }, get net() { return game.net; }, get nest() { return game.nest; },
  get ceremony() { return game.ceremony; }, get session() { return game.session; }, get memory() { return renderer.info.memory; },
  // The keys of everything there is, in the order the code has them.
  lists: { events: EVENTS.map((e) => e.key), items: ITEMS, genes: GENES, states: TOLD, things: THINGS, cues: Object.fromEntries(Object.entries(EVENT_LOOKS).map(([k, look]) => [k, Object.keys(look.cues || {})])) },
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
  // turn(secs) runs the race on by that much at once, noises and all. (Best with the game's own clock stopped: game.phase = 'paused'.)
  turn(secs) { const { race } = game.stage; for (let n = Math.round(secs / STEP); n > 0; n--) { race.step(STEP); for (const e of race.events) if (e.type !== 'done') react(e); race.events.length = 0; } },
  // quick(n, track) starts a VS race at once with n players on made-up devices.
  quick(n = 1, track = 0, cpu = true) {
    const devs = ['kbR', 'kbL', 'pad0', 'pad1'];
    startSession({ mode: 'vs', cpu, track, players: Array.from({ length: n }, (_, i) => ({ devs: [devs[i]], char: i })) });
  },
};
