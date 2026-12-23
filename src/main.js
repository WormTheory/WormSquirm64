// The game's one loop: everybody's controls, the race at a fixed sixty steps a second, and the picture. The rest of what
// happens around a race is in play/, and what's what is in the README.
import { STEP, forwards, bodyOf } from './sim/race.js';
import { TRACKS, pointAt, locate } from './sim/track.js';
import { ACTIONS } from './sim/worm.js';
import { snapshot } from './net/pack.js';
import { autoMode } from './ui/settings.js';
import { songLevel, songBend } from './sound/music.js';
import * as sfx from './sound/audio.js';
import { game } from './play/game.js';
import { lookOf } from './looks/events/index.js';
import { menus, inputs, hudLayer, painter, trackName, view, wipe, develop, FULL } from './play/screen.js';
import { drawRace, toTitle } from './play/stage.js';
import { follow, circleDancers, circlePack } from './play/cameras.js';
import { spectate } from './play/director.js';
import { react } from './play/react.js';
import { pause } from './play/session.js';
import { showResults } from './play/results.js';
import './play/debug.js';

// One player's controls for this turn. Returns true if they've asked to pause.
function control(p, dt) {
  const { race } = game.stage;
  // (A player whose worm has been fused into another drives that one now, with whoever else does.)
  p.me = bodyOf(race, p.me);
  const inp = inputs.play(p.devs, dt, p.drag), w = race.worms[p.me], can = race.state !== 'countdown' && !w.out;
  if (menus.active) return false;
  p.cam.yaw += inp.yaw;
  p.cam.pitch = Math.max(0.08, Math.min(1.1, p.cam.pitch + inp.pitch));
  if (autoMode()) {
    // Auto mode (a debug switch): the worm plays as well as it can by itself. It looks dead along the road and
    // presses a different button every frame, which is faster than counts and never tires a button out.
    const fwd = forwards(race, locate(race.track, w.x, w.z, -1)), off = Math.atan2(Math.sin(fwd - p.cam.yaw), Math.cos(fwd - p.cam.yaw));
    p.cam.yaw += off * Math.min(1, dt * 5);
    race.setAim(p.me, fwd + (race.weather.type === 'dizzy' ? Math.PI : 0)); // (in a mix-up, looking backwards is right)
    if (can) race.press(p.me, ACTIONS[(p.autoN = (p.autoN || 0) + 1) % ACTIONS.length]);
    return inp.start;
  }
  race.setAim(p.me, p.cam.yaw);
  // Every press makes a small noise (and the worm shiver), whether or not it ends up moving the worm.
  if (can) for (const a of inp.presses) { race.press(p.me, a); sfx.squelch(0.05); }
  return inp.start;
}

let lastSnap = 0;
function stepRace(dt, now) {
  const { stage, net } = game, { race, players } = stage, live = !menus.active && game.phase === 'race';
  let stop = live && inputs.esc;
  for (const p of players) if (p.spectator ? spectate(p, dt, live) : control(p, dt)) stop = true;
  if (stop && live) pause(true);
  if (game.phase === 'paused') return;
  // A guest sends its controls to the host instead of acting on them.
  if (net && !net.room.isHost) { const out = race.takeInputs(players.map((p) => p.me), now); if (out) net.room.sendInput(out); }
  stage.acc += dt;
  while (stage.acc >= STEP) { race.step(STEP); stage.acc -= STEP; }
  // The host sends everyone the state of the race, twenty times a second, with whatever's happened since the last time.
  if (net && net.room.isHost) {
    stage.reports.push(...race.events);
    if (now - lastSnap >= 50) { lastSnap = now; net.room.sendSnap(snapshot(race, stage.reports)); stage.reports = []; }
  }
  // (Each is off the list before anything's made of it: if that ever goes wrong, the race goes on without it, and doesn't
  // stick at it for good.)
  while (race.events.length) { const e = race.events.shift(); if (e.type === 'done') over(stage); else react(e); }
  if (race.state === 'countdown') {
    const n = Math.ceil(-race.clock);
    if (n <= 3 && n < stage.beeped) { stage.beeped = n; sfx.beep(false); }
  }
  // The music gains a layer while any of this screen's players is in the first three.
  songLevel(race.state === 'racing' && players.some((p) => { const w = race.worms[p.me]; return !w.out && w.rank < 3; }) ? 1 : 0);
  trackName.hidden = !(race.state === 'countdown' && race.clock < -3.2);
  if (!trackName.hidden) trackName.textContent = TRACKS[stage.trackIdx].name.toUpperCase();
}
// The race is over: the score screen comes up shortly (unless the host has already gone back to the lobby).
function over(stage) {
  if (game.phase !== 'race') return;
  game.phase = 'after';
  setTimeout(() => { if (game.phase === 'after' && game.stage === stage && !(game.net && game.net.room.state.phase === 'lobby')) showResults(); }, 1800);
}

// The race behind the title screen. Nothing here is the real game: each worm slides along its own line at a steady
// lick, easing past the others now and then, and slithers as it goes (the model does that for a worm marked demo).
function demoRace(dt) {
  const { race } = game.stage, tr = race.track;
  for (const w of race.worms) {
    if (!w.demo) continue;
    w.demoS += (8.5 + 1.3 * Math.sin(game.clock * 0.23 + w.idx * 1.9)) * dt;
    const p = pointAt(tr, w.demoS, (w.demoLane + 0.12 * Math.sin(game.clock * 0.31 + w.idx * 2.3)) * tr.hw);
    w.x = p.x; w.z = p.z; w.s = w.demoS;
  }
}

const PLAIN = {};
let bent = PLAIN; // the look of the event that's got hold of the music
function draw(dt, now) {
  const { stage, nest, ceremony, phase } = game, { race, players } = stage, playing = phase === 'race' || phase === 'paused' || (phase === 'menu' && players.length > 0);
  hudLayer.clear();
  if (playing) for (const p of players) { p.hud.update(race, p.me, dt); follow(p, dt); }
  drawRace(dt);
  const look = playing ? lookOf(race) : PLAIN;
  develop(look, race.weather);
  if (look !== bent) { if (look.song || bent.song) songBend(look.song); bent = look; }
  if (nest) { nest.update(game.clock, dt); if (nest.watching) nest.watch(race, dt); nest.settle(race.chicks); }
  if (phase === 'ceremony' || phase === 'after-ceremony') {
    // The medal ceremony runs itself: its own camera, and its words on the HUD. (It stays on behind the final table.)
    if (phase === 'ceremony') { const nav = inputs.nav(); ceremony.step(dt, nav.ok || nav.start); } else { ceremony.aim(dt); ceremony.haunt(); }
    view(FULL, ceremony.camera);
  } else if (!playing) view(FULL, phase === 'after' ? circleDancers() : circlePack());
  else {
    wipe();
    for (const p of players) {
      const w = race.worms[p.me];
      // A player whose worm the bird took watches the nest instead. After the feeding the nest looks down on the race:
      // the race first, then the nest and the chicks over it, in the way.
      if (!((w.out || w.nested) && nest)) { view(p.rect, p.camera, { inset: look.window, by: w }); continue; }
      if (nest.watching) view(p.rect, nest.raceCam, { fixed: true });
      view(p.rect, nest.camera, { scene: nest.scene, over: nest.watching, fixed: true });
    }
    if (stage.overview) view([0.5, 0.5, 0.5, 0.5], stage.overview, { fixed: true });
  }
  painter.draw(now);
}

// One turn of the game. hidden: the tab is in the background, so run the race but draw nothing.
let last = performance.now();
function frame(now, hidden) {
  if (!hidden) requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now; game.clock += dt;
  try {
    inputs.frame();
    if (menus.active) menus.tick();
    if (game.phase === 'menu') demoRace(dt);
    if (game.phase === 'race' || game.phase === 'after') stepRace(dt, now); // (the race carries on behind the results)
    if (!hidden) draw(dt, now);
  } finally { inputs.endFrame(); } // (whatever happened, a press is only ever acted on once)
}

// Browsers give a hidden tab no animation frames and slow its timers, which would freeze a host's
// race for everyone. While hosting and hidden, a timer in a small worker keeps the game turning.
let bg = null;
document.addEventListener('visibilitychange', () => {
  if (bg) { if (bg.terminate) bg.terminate(); else clearInterval(bg); bg = null; }
  if (!document.hidden || !(game.net && game.net.room.isHost)) return;
  try {
    bg = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' })));
    bg.onmessage = () => { if (document.hidden) frame(performance.now(), true); };
  } catch (e) { bg = setInterval(() => { if (document.hidden) frame(performance.now(), true); }, 16); }
});

toTitle();
requestAnimationFrame(frame);
