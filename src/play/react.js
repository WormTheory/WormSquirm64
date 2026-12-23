// What the race says happened, turned into noises, and into whatever else it sets off outside the race itself.
import { ITEMS } from '../sim/items/index.js';
import { GENE } from '../sim/genes/index.js';
import { keyOf } from '../sim/carry.js';
import { charOf } from '../characters.js';
import { NestView } from '../looks/nest.js';
import { EVENT_LOOKS } from '../looks/events/index.js';
import { ITEM_SOUNDS } from '../sound/items.js';
import { songSpeed, songShift } from '../sound/music.js';
import * as sfx from '../sound/audio.js';
import { game, mine } from './game.js';
import { direct } from './director.js';
import { lookUp } from './cameras.js';

// A worm's been taken to the nest: how it goes there is 'eat', 'spat' (it's covered in spikes) or 'visit' (there's no chick left alive).
function feed(w, how) {
  if (!game.nest) { game.nest = new NestView(); game.nest.onGulp = () => sfx.gulp(); }
  game.nest.feed({ color: charOf(w).color, mode: how, poison: w.mut[GENE.poison] > 0 }, game.clock);
}
const flash = () => { for (const p of game.stage.players) p.hud.flash = 0.3; }; // (lightning lights up every screen)

// One entry for each sort of report: e is the report itself, me whether it's about a worm being played on this screen
// (what happens to those is louder), and w the worm.
const REACTIONS = {
  // (A loud worm is three times as loud; one with hooves clip-clops.)
  spasm(e, me, w) { const vol = (me ? 0.2 : 0.04) * (w.mut[GENE.loud] ? 3 : 1); sfx.squelch(vol); if (w.mut[GENE.hooves]) sfx.clop(vol); },
  go() { sfx.beep(true); },
  // (The last lap goes faster, and a semitone up. A swap can put a worm back over the line: it's only congratulated once.)
  lap(e, me, w) { if (!me || e.lap <= (w.heard || 1)) return; w.heard = e.lap; sfx.lapJingle(); if (e.lap === game.stage.race.laps) { songSpeed(1.15); songShift(1); } },
  finish(e, me) { if (me) sfx.finishJingle(); },
  // Every item goes off with a sound of its own.
  item(e, me) { const it = ITEMS[e.item]; if (it && ITEM_SOUNDS[it.key]) ITEM_SOUNDS[it.key](sfx.tone, sfx.burst, me ? 1 : 0.3); if (me) sfx.itemJingle(); },
  event(e) { const look = EVENT_LOOKS[e.kind]; if (look) sfx.sting(look.sting); if (look && look.glance) lookUp(); },
  eaten(e, me, w) { feed(w, 'eat'); },
  nested(e, me, w) { feed(w, e.how); },
  cut(e, me, w) {
    sfx.chop();
    // (In a cup, the points the worm had are shared between the two pieces.)
    const { session } = game, b = game.stage.race.worms[e.twin];
    if (session && b) { const half = (session.points[keyOf(w)] || 0) / 2; session.points[keyOf(w)] = half; session.points[keyOf(b)] = half; }
  },
  newcomer(e, me, w) { if (w.evil) sfx.smash(); },
  hit(e, me) { sfx.hit(me ? 0.2 : 0.05); }, hurt(e, me) { sfx.hurt(me ? 0.12 : 0.025); }, hic(e, me) { sfx.hic(me ? 0.14 : 0.04); }, pop(e, me) { sfx.pop(me ? 0.16 : 0.05); },
  zap() { sfx.zap(); flash(); }, tremor() { sfx.rumble(); }, stomp() { sfx.stomp(); }, squash() { sfx.squash(); }, hailhit() { sfx.hailHit(); },
  fall(e, me) { sfx.fallWhistle(me ? 0.12 : 0.03); }, die(e, me) { sfx.sizzle(me ? 0.16 : 0.05); }, respawn(e, me) { if (e.revived) sfx.splash(me ? 0.2 : 0.06); },
  howl() { sfx.howl(); }, unwolf() { sfx.howl(true); }, bitten(e, me) { sfx.bite(me ? 0.3 : 0.17); },
  glued(e, me) { sfx.glued(me ? 0.14 : 0.04); }, twirl(e, me) { sfx.twirl(me ? 0.16 : 0.06); }, tongue(e, me) { sfx.slurp(me ? 0.16 : 0.07); },
  grab() { sfx.caw(); }, monkeygrab(e, me) { sfx.ook(me ? 0.16 : 0.08); }, monkeythrow() { sfx.twirl(0.16); },
  mutation() { sfx.mutate(); }, fusion() { sfx.squash(); sfx.mutate(); }, paid() { sfx.kaching(); }, chained() { sfx.clank(); }, jab() { sfx.jab(); }, branded() { sfx.sizzle(0.2); },
};
export function react(e) {
  const w = game.stage.race.worms[e.idx], fn = REACTIONS[e.type];
  direct(e);
  if (fn && (w || e.idx === undefined)) fn(e, e.idx !== undefined && mine(e.idx), w);
}
