// Spectator mode. Somebody watching has a camera but no worm. They can pick a worm from the list (or step through with
// left and right), or leave AUTO VIEW on and have the game cut to whatever's worth seeing.
import { forwards, bodyOf } from '../sim/race.js';
import { locate } from '../sim/track.js';
import { chosen } from '../sim/events/index.js';
import * as sfx from '../sound/audio.js';
import { game } from './game.js';
import { canvas, inputs } from './screen.js';

let cut; // until: when something lesser may cut away; prio: how much what's being shown matters
export function resetDirector() { cut = { until: 0, prio: 0, lead: -1, history: [], tick: 0, nestAt: 0 }; }
resetDirector();

// Cuts an auto-viewing spectator to a worm: prio says how much it matters, hold how many seconds before something lesser can cut away.
// (eaten: this is a look in at the nest, at a worm the bird has had.)
function focus(idx, prio, hold, eaten) {
  const { race, players } = game.stage, p = players.find((q) => q.spectator && q.auto), w = race.worms[idx];
  if (!p || !w || (w.out && !eaten) || (game.clock < cut.until && prio < cut.prio)) return;
  p.me = idx; cut.until = game.clock + hold; cut.prio = prio;
}
// What's worth cutting to, of all that the race reports: how much each thing matters, and how long to stay for it.
const WORTH = {
  omen: [3, 6],                 // an event is about to pick on this worm: be there first
  howl: [3, 9],                 // the blood moon's choice
  grab: [3, 5], cut: [3, 5], paid: [3, 5], branded: [3, 5], chained: [3, 5], newcomer: [3, 5], mutation: [3, 5],
  nested: [3, 7], eaten: [3, 7], // (stay for the whole feeding at the nest)
  finish: [2, 3.5],
  cue: [1, 3], squash: [1, 3], twirl: [1, 3], hailhit: [1, 3], monkeygrab: [1, 3], tongue: [1, 3],
};
export function direct(e) {
  const { race, players } = game.stage;
  if (!players.some((p) => p.spectator)) return;
  if (e.type === 'event' && e.kind !== 'none') {
    // An event's just started: to whoever it's after, or, if it's got nobody in particular in mind, to whoever's in front.
    const who = chosen(race)[0], lead = race.order.find((w) => !w.out && !w.finished);
    if (who !== undefined) focus(who, 3, 6); else if (lead) focus(lead.idx, 1, 5);
  } else if (e.idx !== undefined && Object.hasOwn(WORTH, e.type)) focus(e.idx, ...WORTH[e.type], e.type === 'eaten');
}

// Once a second: a new leader is worth a look, and so is a worm that's made up three places in eight seconds.
function glanceRound(p, race, order, dt) {
  cut.tick -= dt;
  if (cut.tick > 0) return;
  cut.tick = 1;
  const lead = order.find((w) => !w.finished), then = cut.history.length >= 8 ? cut.history[0] : null;
  if (lead && lead.idx !== cut.lead) { if (cut.lead >= 0) focus(lead.idx, 1, 4); cut.lead = lead.idx; }
  if (then) for (const w of order) if (!w.finished && then[w.idx] !== undefined && then[w.idx] - w.rank >= 3) { focus(w.idx, 2, 5); break; }
  cut.history.push(Object.fromEntries(race.worms.map((w) => [w.idx, w.rank])));
  if (cut.history.length > 8) cut.history.shift();
  // With nothing going on, back to whoever's in front (and off anyone who's finished).
  if (game.clock > cut.until && lead && (race.worms[p.me].finished || race.worms[p.me].out || cut.prio > 0)) { p.me = lead.idx; cut.prio = 0; }
  // Now and then, in a quiet moment, a look in on a worm the bird took.
  const gone = race.worms.filter((w) => w.out && !(w.fusedTo >= 0));
  if (game.nest && gone.length && game.clock > cut.until && game.clock > cut.nestAt) { cut.nestAt = game.clock + 18 + Math.random() * 14; focus(gone[Math.floor(Math.random() * gone.length)].idx, 1, 4.5, true); }
}

// Auto view turns about its worm, but picks the side to stand on that gets the most other worms in the picture: it
// tries every direction and counts who'd be in front of the camera. Looking up the road wins a tie, and so does the
// angle it already has, so it doesn't dither.
const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function bestSide(p, race, w, fwd) {
  let best = -1, want = fwd;
  for (let i = 0; i < 24; i++) {
    const yaw = (i / 24) * Math.PI * 2, sx = Math.sin(yaw), sz = Math.cos(yaw), cx = w.x - sx * 10, cz = w.z - sz * 10;
    let score = 0.6 * Math.cos(yaw - fwd) + (p.frameOf === p.me && p.frameYaw !== undefined && turn(yaw, p.frameYaw) < 0.14 ? 0.7 : 0);
    for (const o of race.worms) {
      if (o === w || o.out) continue;
      const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz);
      if (d < 3 || d > 75 || (dx * sx + dz * sz) / d < 0.8) continue; // (within about 37 degrees of straight ahead)
      score += d < 35 ? 1.5 : 1;
    }
    if (score > best) { best = score; want = yaw; }
  }
  return want;
}

// A turn of the camera for player p. Returns true if they've asked to pause. live: their controls count.
export function spectate(p, dt, live) {
  const { race } = game.stage, order = race.order.filter((w) => !w.out);
  let pause = false;
  if (live) {
    const nav = inputs.nav();
    if (nav.ok) { p.auto = !p.auto; sfx.ui('select'); }
    if (nav.dx && order.length) { const at = order.findIndex((w) => w.idx === p.me); p.me = order[(at + Math.sign(nav.dx) + order.length) % order.length].idx; p.auto = false; sfx.ui('move'); }
    pause = !!nav.start;
  }
  p.me = bodyOf(race, p.me); // (a worm that's been fused into another is watched as that one)
  // (An eaten worm can be watched, at the nest. With no nest to show, as when it was eaten in an earlier race, on to someone else.)
  if (race.worms[p.me].out && !game.nest && order.length) p.me = order[0].idx;
  if (p.auto && race.state === 'racing') glanceRound(p, race, order, dt);
  const w = race.worms[p.me], fwd = forwards(race, locate(race.track, w.x, w.z, -1));
  // (Chosen again twice a second, and whenever it changes worm. With auto off, the camera swings round behind
  // whichever worm it's on, following the road.)
  p.frameT = (p.frameT || 0) - dt;
  if (p.auto && (p.frameT <= 0 || p.frameOf !== p.me)) { p.frameT = 0.5; p.frameYaw = bestSide(p, race, w, fwd); p.frameOf = p.me; }
  const want = p.auto ? p.frameYaw : fwd, off = Math.atan2(Math.sin(want - p.cam.yaw), Math.cos(want - p.cam.yaw));
  p.cam.yaw += off * Math.min(1, dt * (p.auto ? 2 : 3));
  p.hud.watching = { auto: p.auto };
  return pause;
}

// A click on the AUTO button, or on a worm in the list.
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  for (const p of game.stage ? game.stage.players : []) {
    const hit = p.spectator && game.phase === 'race' && p.hud.hit(e.clientX - r.left, e.clientY - r.top);
    if (!hit) continue;
    if (hit.auto) p.auto = !p.auto; else { p.me = hit.idx; p.auto = false; }
    sfx.ui('select');
  }
});
