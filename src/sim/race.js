// One race: the worms, the countdown, laps, places and when it's over. Each sixtieth of a second goes, in this order:
// random events (events/), each worm's own move (worm.js) and whatever its mutations have it do (genes/deeds.js), worms and
// each other (bumps.js), worms and the road
// (ground.js), items (items/), things on the road (things/), and the order. Everything that happens is noted in
// race.events, for the sounds, the pictures and the guests in an online race; whoever's running the race empties it.
import { makeRng } from './rng.js';
import { GENE, neckOf } from './genes/index.js';
import { stepDeeds, lunged } from './genes/deeds.js';
import { buildTrack, locate } from './track.js';
import { pressAction, stepWorm, assistedAim } from './worm.js';
import { stepStates } from './states.js';
import { makeAi, stepAi } from './ai.js';
import { makeBoxes, stepItems } from './items/index.js';
import { stepThings } from './things/index.js';
import { makeEvents, stepEvents, eventOn } from './events/index.js';
import { onward } from './acts.js';
import { stepBumps, stepChains } from './bumps.js';
import { stepGround } from './ground.js';
import { lineUp } from './carry.js';

export const STEP = 1 / 60;
const COUNTDOWN = 5;       // seconds before GO (the track's name shows for the first of them)
const AFTER_WINNER = 30;   // the race is called this long after the first worm finishes
const DRAW_AFTER = 7.5;    // and this long after the bird has eaten the last player

// Which way is forwards at a place on the road, as an angle: up the road, or down it while Reverse is on.
export const forwards = (race, loc) => Math.atan2(loc.tx, loc.tz) + (onward(race) < 0 ? Math.PI : 0);

// The worm that number i's controls work: its own, unless they've been crossed with somebody else's.
const wired = (race, i) => { const pair = race.weather.wires; return !pair || !pair.includes(i) ? i : pair[pair[0] === i ? 1 : 0]; };

// The worm that number i is part of now: itself, unless it's been fused into another (which may be in a third by now).
export function bodyOf(race, i) {
  for (let k = 0; k < race.worms.length && race.worms[i] && race.worms[race.worms[i].fusedTo]; k++) i = race.worms[i].fusedTo;
  return i;
}

export class Race {
  // racers: a record for each worm, in grid order, first on pole (carry.js): [{ char, human, ... }].
  // events: whether random events happen, eventFreq how often (1 to 10), and eventKinds which ones (all if not given).
  // chicks: how many of the bird's three chicks are still alive (a poisonous worm does for the one that eats it).
  constructor({ trackDef, seed = 1, racers, events = false, eventFreq = 5, eventKinds = null, chicks = 3 }) {
    this.chicks = chicks;
    this.track = buildTrack(trackDef);
    this.laps = trackDef.laps;
    this.rng = makeRng(seed);
    this.clock = -COUNTDOWN;
    this.state = 'countdown';
    this.firstFinish = -1;
    this.events = [];
    this.worms = lineUp(this.track, racers);
    for (const w of this.worms) { const loc = locate(this.track, w.x, w.z, -1); w.hint = loc.i; w.s = loc.s; w.ai = w.human ? null : makeAi(this.rng); }
    this.order = [...this.worms];
    this.base = this.worms.length; // (how many started: a worm cut in two mid-race adds one)
    this.boxes = makeBoxes(this.track);
    this.things = [];
    this.weather = makeEvents(this, events, eventFreq, eventKinds);
  }

  get time() { return Math.max(0, this.clock); }

  // Hands a worm to the computer (its player went away).
  toAi(i) { const w = this.worms[i]; if (!w.ai) { w.human = false; w.ai = makeAi(this.rng); } }
  press(i, action) { if (this.state !== 'countdown') pressAction(this.worms[wired(this, i)], action); }
  // Where a player's camera is looking. The step turns this into where the worm aims.
  setAim(i, yaw) { this.worms[wired(this, i)].look = yaw; }

  step(dt = STEP) {
    this.clock += dt;
    if (this.state === 'countdown') {
      if (this.clock < 0) return;
      this.state = 'racing';
      this.events.push({ type: 'go' });
    }
    stepEvents(this, dt);
    // (Fast forward: everything but the clock and the event goes round several times over.)
    for (let k = eventOn(this).quick || 1; k > 0; k--) {
      this.stepWorms(dt);
      stepDeeds(this, dt);
      stepBumps(this);
      stepChains(this, dt);
      stepGround(this, dt);
      stepItems(this, dt);
      stepThings(this, dt);
    }
    this.sortOrder();
    if (this.state === 'racing' && this.isOver()) { this.state = 'done'; this.events.push({ type: 'done' }); }
  }

  // Each worm's own move, and the computer's worms making up their minds.
  stepWorms(dt) {
    const wx = this.weather, n = this.worms.length, { wet, hot, dark } = eventOn(this), back = onward(this) < 0;
    for (const w of this.worms) {
      w.wet = !!wet; w.hot = !!hot; w.dark = !!dark; w.back = back;
      stepStates(w, dt, w.mut[GENE.brain] ? 2 : 1); // (a big brain gets over things in half the time)
      if (w.out) continue;
      if (w.finished && w.spot) {
        // A finished worm slides over to its dancing spot.
        const dx = w.spot.x - w.x, dz = w.spot.z - w.z, d = Math.hypot(dx, dz), go = Math.min(d, 7 * dt);
        if (d > 1e-3) { w.x += (dx / d) * go; w.z += (dz / d) * go; }
      }
      let here = locate(this.track, w.x, w.z, w.hint);
      if (back) here = { ...here, tx: -here.tx, tz: -here.tz }; // (reverse: forwards is the other way)
      const o = this.worms[wired(this, w.idx)];
      if (w.ai) stepAi(w.ai, o, o === w ? here : locate(this.track, o.x, o.z, o.hint), dt, this.rng);
      // Looking generally the right way is as good as looking exactly the right way.
      // (In a mix-up everything's back to front: a worm goes the opposite way to where it looks. A computer worm
      // works that out after a few seconds; a player has to turn the camera round. One that's back to front already is used to it.)
      const mixed = wx.type === 'dizzy' && !w.mut[GENE.turned] && !(w.ai && wx.t >= (w.wise || 0));
      w.aim = assistedAim(w.look + (mixed ? Math.PI : 0), Math.atan2(here.tx, here.tz));
      // (Somebody else has the controls, and is holding one of them hard over: round and round it goes.)
      if (w.remote > 0) w.aim = w.kit.round = (w.kit.round || w.aim) + 5.5 * dt; else w.kit.round = 0;
      const action = stepWorm(w, dt, this.rng, n > 1 ? w.rank / (n - 1) : 0.5);
      if (!action) continue;
      lunged(this, w);
      this.events.push({ type: 'spasm', idx: w.idx, action });
    }
  }

  // The order: finishers by time, then the rest by how far they've got (to the tips of their noses), then any the bird took.
  sortOrder() {
    const cls = (w) => (w.finished ? 0 : w.out ? 2 : 1), nose = (w) => w.prog + neckOf(w.mut);
    this.order = [...this.worms].sort((a, b) => cls(a) - cls(b) || (a.finished ? a.finishTime - b.finishTime : nose(b) - nose(a)));
    this.order.forEach((w, r) => { w.rank = r; });
  }

  // Over when every player has finished (or been eaten) and somebody has won, when everyone not eaten has finished,
  // or half a minute after the winner. And if the bird has eaten every player, it's a draw: the race ends a few
  // seconds later (long enough to watch the last of them fed to the chicks), whatever the computer's worms are doing.
  isOver() {
    const humans = this.worms.filter((w) => w.human), settled = (w) => w.finished || w.out;
    const allEaten = humans.length > 0 && humans.every((w) => w.out);
    if (allEaten && this.eatenAt === undefined) this.eatenAt = this.clock;
    if (allEaten) return this.clock > this.eatenAt + DRAW_AFTER;
    const humansDone = humans.length > 0 && humans.every(settled) && (this.firstFinish >= 0 || humans.some((w) => w.finished));
    return humansDone || this.worms.every(settled) || (this.firstFinish >= 0 && this.clock > this.firstFinish + AFTER_WINNER);
  }
}
