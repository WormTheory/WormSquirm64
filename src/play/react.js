// What the race says happened, turned into noises, and into whatever else it sets off outside the race itself.
import { ITEMS } from '../sim/items/index.js';
import { GENE, GENES } from '../sim/genes/index.js';
import { keyOf } from '../sim/carry.js';
import { charOf } from '../characters.js';
import { NestView } from '../looks/nest.js';
import { EVENT_LOOKS } from '../looks/events/index.js';
import GENE_LOOKS from '../looks/genes/index.js';
import { ITEM_SHOWS } from '../looks/items.js';
import { ITEM_CUES, ITEM_SOUNDS } from '../sound/items.js';
import { DEED_SOUNDS, LUNGE_SOUNDS } from '../sound/genes.js';
import { songSpeed, songShift } from '../sound/music.js';
import * as sfx from '../sound/audio.js';
import { boing, brakes, chomp, coin, crunch, honk, splat } from '../sound/noises.js';
import { game, mine } from './game.js';
import { direct } from './director.js';
import { lookUp } from './cameras.js';

// A worm's been taken to the nest: how it goes there is 'eat', 'spat' (it's covered in spikes) or 'visit' (there's no chick left alive).
function feed(w, how) {
  if (!game.nest) { game.nest = new NestView(); game.nest.onGulp = () => sfx.gulp(); }
  game.nest.feed({ color: charOf(w).color, mode: how, poison: w.mut[GENE.poison] > 0 }, game.clock);
}
// A noise, of the sort that's handed what noises are made of, as loud as it should be.
const make = (noise, k = 1, w) => { if (noise) noise(sfx.tone, sfx.burst, k, w); };
const LUNGES = Object.entries(LUNGE_SOUNDS).map(([key, noise]) => [GENE[key], noise]);
const flash = () => { for (const p of game.stage.players) p.hud.flash = 0.3; }; // (lightning lights up every screen)

// One entry for each sort of report: e is the report itself, me whether it's about a worm being played on this screen
// (what happens to those is louder), and w the worm.
const REACTIONS = {
  // (A loud worm is three times as loud, and some mutations have a noise of their own to add.)
  spasm(e, me, w) { const k = (me ? 1 : 0.2) * (w.mut[GENE.loud] ? 3 : 1); sfx.squelch(0.2 * k); for (const [i, noise] of LUNGES) if (w.mut[i]) make(noise, k, w); },
  // One of its mutations has just done what it does: heard, and perhaps seen.
  deed(e, me, w) { const key = GENES[e.gene], look = GENE_LOOKS[key]; make(DEED_SOUNDS[key], me ? 1 : 0.35); if (look && look.show) look.show(game.stage.fx, w); },
  go() { sfx.beep(true); },
  // (The last lap goes faster, and a semitone up. A swap can put a worm back over the line: it's only congratulated once.)
  lap(e, me, w) { if (!me || e.lap <= (w.heard || 1)) return; w.heard = e.lap; sfx.lapJingle(); if (e.lap === game.stage.race.laps) { songSpeed(1.15); songShift(1); } },
  finish(e, me) { if (me) sfx.finishJingle(); },
  // Every item goes off with a sound of its own.
  item(e, me) { const it = ITEMS[e.item]; if (it && ITEM_SOUNDS[it.key]) ITEM_SOUNDS[it.key](sfx.tone, sfx.burst, me ? 1 : 0.3); if (me) sfx.itemJingle(); },
  // Something an item left going has just done something: to the worm, or by it, or somewhere on the road.
  gadget(e, me, w) {
    const { x, z } = e.x === undefined ? w || {} : e, look = Object.hasOwn(ITEM_SHOWS, e.what) ? ITEM_SHOWS[e.what] : {};
    if (Object.hasOwn(ITEM_CUES, e.what)) make(ITEM_CUES[e.what], me || !w ? 1 : 0.35);
    if (look.show && x !== undefined) look.show(game.stage.fx, x, z, w ? w.lift || 0 : 0);
    if (look.up && x !== undefined) lookUp({ x, y: look.up, z });
  },
  event(e) { const look = EVENT_LOOKS[e.kind]; if (look) sfx.sting(look.sting); if (look && look.glance) lookUp(); },
  // Something that only the event itself knows about: its look says what goes with it (looks/events).
  cue(e, me, w) {
    const { cues } = EVENT_LOOKS[e.kind] || {}, how = cues && Object.hasOwn(cues, e.what) ? cues[e.what] : null;
    if (!how) return;
    make(how.noise || (typeof how === 'function' ? how : null), !w || me ? 1 : 0.4);
    if (how.show && (w || e.idx === undefined)) how.show(game.stage.fx, w);
    if (how.flash) flash();
  },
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
  wear(e, me) { make(boing, me ? 0.7 : 0.25); }, slip(e, me) { make(splat, me ? 0.6 : 0.25); }, skid(e, me) { make(brakes, me ? 1 : 0.35); }, munch(e, me) { make(chomp, me ? 0.7 : 0.2); }, cash(e, me) { if (me) make(coin); }, honk(e, me) { make(honk, me ? 1 : 0.3); make(splat, me ? 1 : 0.2); }, smash() { make(crunch); },
  // (Whoever's worm it is gets told what it's got, unless the event's telling everybody.)
  mutation(e, me) { sfx.mutate(); if (me && game.stage.race.weather.type !== 'gene') for (const p of game.stage.players) if (p.me === e.idx) p.hud.mutated(e.gene); }, fusion() { sfx.squash(); sfx.mutate(); }, paid() { sfx.kaching(); }, chained() { sfx.clank(); }, jab() { sfx.jab(); }, branded() { sfx.sizzle(0.2); },
};
export function react(e) {
  const w = game.stage.race.worms[e.idx], fn = Object.hasOwn(REACTIONS, e.type) ? REACTIONS[e.type] : null; // (its name may have come from somebody else's browser)
  direct(e);
  if (fn && (w || e.idx === undefined)) fn(e, e.idx !== undefined && mine(e.idx), w);
}
