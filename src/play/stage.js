// Sets up a race: the race itself (or, for a guest online, the copy of the host's), its scenery and models, and a
// camera and a HUD for everybody playing on this screen.
import * as THREE from '../../vendor/three.module.min.js';
import { Race } from '../sim/race.js';
import { TRACKS } from '../sim/track.js';
import { MirrorRace } from '../net/mirror.js';
import { PICKABLE, charOf } from '../characters.js';
import { buildWorld } from '../looks/scenery.js';
import { scrap } from '../looks/build.js';
import { WormView } from '../looks/wormview.js';
import { RoadView } from '../looks/roadview.js';
import { lookOf } from '../looks/events/index.js';
import { PlayerHud } from '../ui/hud.js';
import { settings, allowedEvents } from '../ui/settings.js';
import { playSong, songSpeed, songShift, songLevel } from '../sound/music.js';
import { game, resetCarry } from './game.js';
import { menus, huds, hudLayer, inputs, trackName, LAYOUTS } from './screen.js';
import { resetDirector } from './director.js';

const wormView = (w, scene) => { const v = new WormView(charOf(w), scene); v.reset(w); return v; };

// A camera that takes in the whole track from above.
function aerial(tr) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < tr.N; i++) { x0 = Math.min(x0, tr.px[i]); x1 = Math.max(x1, tr.px[i]); z0 = Math.min(z0, tr.pz[i]); z1 = Math.max(z1, tr.pz[i]); }
  const cam = new THREE.PerspectiveCamera(50, 4 / 3, 0.5, 900);
  cam.position.set((x0 + x1) / 2, Math.max(x1 - x0, z1 - z0) * 1.05, (z0 + z1) / 2 + 30); cam.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
  return cam;
}

// racers: a record for each worm, in grid order (sim/carry.js). locals: this screen's players, [{ devs, me: their worm's
// number, spectator }]. mirror: true for a guest, whose race only shows what the host sends.
export function setupRace(trackIdx, racers, locals, mirror) {
  const old = game.stage, { chicks } = game.carry, trackDef = TRACKS[trackIdx];
  if (old) { scrap(old.scene); old.players.forEach((p) => p.hud.remove()); }
  const race = mirror ? new MirrorRace({ trackDef, racers, chicks })
    : new Race({ trackDef, seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0, racers, chicks, events: !!settings.events && locals.length > 0, eventFreq: settings.eventFreq || 5, eventKinds: allowedEvents() });
  const scene = buildWorld(race.track), views = race.worms.map((w) => wormView(w, scene)), fx = new RoadView(scene, race);
  const rects = LAYOUTS[Math.max(1, locals.length) - 1];
  // Dragging on the picture turns the camera of whoever has the touch screen, or else the mouse.
  let dragOwner = locals.findIndex((h) => h.devs.includes('touch'));
  if (dragOwner < 0) dragOwner = Math.max(0, locals.findIndex((h) => h.devs.includes('kbL')));
  const players = locals.map((h, i) => {
    const w = race.worms[h.me];
    return {
      devs: h.devs, me: h.me, rect: rects[i], drag: i === dragOwner, spectator: !!h.spectator, auto: true,
      cam: { yaw: w.aim, pitch: 0.4, fx: w.x, fz: w.z },
      camera: new THREE.PerspectiveCamera(62, 4 / 3, 0.5, 900),
      hud: new PlayerHud(hudLayer, huds, rects[i], { split: locals.length > 1, showOrder: locals.length <= 2, inputs: h.devs.includes('touch') ? inputs : null }),
    };
  });
  // (With three players the fourth corner shows the whole track.)
  game.stage = { race, scene, views, fx, players, overview: locals.length === 3 ? aerial(race.track) : null, guises: {}, trackIdx, acc: 0, beeped: 9, reports: [] };
  songSpeed(1); songShift(0); songLevel(0);
  resetDirector();
}

// Puts every model where the race says it is.
export function drawRace(dt) {
  const { race, scene, views, fx, players } = game.stage;
  // (A worm that's joined the race since it started needs a model.)
  while (views.length < race.worms.length) views.push(wormView(race.worms[views.length], scene));
  fx.begin(race, game.clock, dt, players.filter((p) => !race.worms[p.me].out).map((p) => p.me));
  race.worms.forEach((w, i) => views[i].update(w, game.clock, race));
  dressUp(game.stage);
  fx.update();
}
// An event may have worms look like some other worm: each is given a second model, which stands in for its own until it's over.
function dressUp({ race, scene, views, guises }) {
  const { guise } = lookOf(race);
  race.worms.forEach((w, i) => {
    const as = guise ? guise(race, w) : w;
    if (as === w || !as) { if (guises[i]) { guises[i].remove(); delete guises[i]; } return; }
    const g = guises[i] || (guises[i] = new WormView(charOf(as), scene).follow(views[i], w));
    g.update({ ...w, evil: as.evil, char: as.char }, game.clock, race);
    views[i].group.visible = false;
  });
}

// Nobody playing: eight worms going round the first track, behind the menus.
export function backdrop() {
  game.session = null; game.net = null; resetCarry();
  setupRace(0, PICKABLE.map((_, char) => ({ char, human: false })), [], false);
  // (Behind the title the worms race properly, the way worms in a racing game ought to. It's a lie.)
  game.stage.race.worms.forEach((w, i) => { w.demo = true; w.demoS = 14 - i * 2.4; w.demoLane = ((i % 4) - 1.5) * 0.42; });
  game.phase = 'menu';
  trackName.hidden = true;
  playSong('menu');
}
export function toTitle() { backdrop(); menus.title(); }
