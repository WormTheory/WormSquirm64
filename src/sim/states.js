// Everything that can be the matter with a worm (or in its favour), one entry each. A worm has a number for each of
// these, 0 when there's nothing to it. To give worms a new state, add a line here; the rest follows from it:
//   timer  it's seconds left, which run down by themselves
//   speed  how far its lunges go while it lasts, as a multiple of normal (or a function of the number)
//   stops  it can't do anything for itself while it lasts
//   bad    it's something to be got over, so a worm with a big brain is over it in half the time
//   keep   it's kept from one race to the next through a cup (carry.js); most: the most it can be
//   tell   how the other players in an online race hear of it (net/pack.js): 'on', only whether it has it,
//          or 'n', the number itself. Without this they don't: nothing they're shown depends on it.
export const STATES = {
  knot: { timer: true, bad: true, speed: 0.35, tell: 'on' },    // tied in a knot
  sauce: { timer: true, speed: 1.6, tell: 'on' },               // on hot sauce: fast, wild, and it can't stop
  boost: { timer: true, speed: 1.8, tell: 'on' },
  star: { timer: true, speed: 1.5, tell: 'on' },                // starred: nothing hurts it, and it bowls the others over
  shrunk: { timer: true, bad: true, speed: 0.6, tell: 'on' },   // struck by lightning
  heat: { speed: (n) => 1 - 0.55 * Math.min(1, n), tell: 'n' }, // how baked it is, 0 to 1
  flat: { timer: true, bad: true, speed: 0.12, tell: 'on' },    // flattened
  slow: { timer: true, bad: true, speed: 0.4, tell: 'on' },     // stuck in glue
  giant: { timer: true, speed: 1.3, tell: 'on' },
  stun: { timer: true, bad: true, stops: true, tell: 'on' },    // knocked silly
  howl: { timer: true, stops: true, tell: 'on' },               // rearing up to turn into a were-wolf-worm, or back
  wolf: { stops: true, tell: 'on' },                            // it's a were-wolf-worm, and goes where the curse takes it
  hold: { timer: true, stops: true },                           // being kept still while something's done to it
  safe: { timer: true },                                        // a moment's peace from whatever has just had it
  shield: { timer: true, tell: 'on' },                          // in a bubble: spared the next bad thing
  spared: { timer: true },                                      // and for a moment after the bubble's burst
  brolly: { timer: true, tell: 'on' },                          // under a leaf umbrella
  mirror: { timer: true, tell: 'on' },                          // holding up a mirror
  dug: { timer: true, tell: 'on' },                             // underground, with a shovel
  egg: { tell: 'on' },                                          // carrying a mystery egg (seconds till it hatches)
  hic: { tell: 'on' },                                          // hiccups (seconds left)
  balloon: { tell: 'on' },                                      // hanging from a balloon (it's there for as long as the flight is: acts.js)
  groove: { timer: true, speed: 2.1 },                          // on the beat: half as many lunges, twice the size
  bees: { timer: true, speed: 1.7, tell: 'on' },                // covered in bees: fast, and twice as wild
  bunny: { timer: true, speed: 1.5, tell: 'on' },               // turned into a rabbit
  caged: { timer: true, stops: true, tell: 'on' },              // under arrest
  cocoon: { timer: true, stops: true, tell: 'on' },             // turning into something
  hid: { timer: true, stops: true, tell: 'on' },                // out of sight: under a cup, in a bus, down a drain
  suds: { timer: true, speed: 1.3, tell: 'on' },                // covered in suds: nothing can get hold of it
  sing: { timer: true, stops: true, tell: 'on' },               // made to stop and sing
  crown: { timer: true, speed: 1.25, tell: 'on' },              // it's the monarch, for now
  bow: { timer: true, stops: true, tell: 'on' },                // bowing to one
  haunt: { timer: true, bad: true, speed: 0.4, tell: 'on' },    // a ghost has hold of it
  strike: { timer: true, stops: true, tell: 'on' },             // sat down with a placard
  splat: { timer: true, bad: true, tell: 'n' },                 // a face full of something: it can't see where it's going
  asleep: { timer: true, bad: true, stops: true, tell: 'on' },
  frozen: { timer: true, bad: true, stops: true, tell: 'on' },  // stiff, in a block of ice
  pale: { timer: true, bad: true, speed: 0.55, tell: 'on' },    // a vampire's been at it
  awed: { timer: true, bad: true, stops: true, tell: 'on' },    // stopped to admire something
  puffed: { timer: true, tell: 'on' },                          // blown up like a football, with its spines out
  docked: { timer: true, tell: 'n' },                           // it's left its tail behind, and the new one hasn't grown yet
  snuffed: { timer: true, tell: 'on' },                         // its candle's gone out
  fanned: { timer: true, tell: 'on' },                          // showing off its tail
  punch: { timer: true, tell: 'on' },                           // in the middle of throwing one
  // What items leave a worm with (items/list.js).
  magnet: { tell: 'n' },                                        // holding a magnet: how many boxes' worth are still to come to it
  hosing: { timer: true, tell: 'on' },                          // hosing down whoever's in front
  soaked: { timer: true, tell: 'on' },                          // being hosed down
  jet: { timer: true, tell: 'on' },                             // a jetpack on its back, going
  pogo: { timer: true, tell: 'on' },                            // on a pogo stick
  wound: { timer: true, speed: (n) => 0.5 + 0.65 * Math.min(1, n / 5), tell: 'n' }, // wound up with a key: it goes by itself, dead straight, slower and slower
  surf: { timer: true, tell: 'on' },                            // riding a wave
  tugged: { timer: true, bad: true, speed: 0.8 },               // it has somebody in tow
  tea: { stops: true, tell: 'on' },                             // having a nice cup of tea (seconds left)
  boxed: { timer: true, speed: 0.95, tell: 'on' },              // under a cardboard box: nobody knows it's there
  gasp: { timer: true, bad: true, stops: true, tell: 'on' },    // it's just found out what was in the box
  insured: { timer: true, tell: 'on' },                         // paid a dollar for whatever goes wrong
  pill: { tell: 'n' },                                          // a pill, on its way down (seconds left)
  remote: { timer: true, bad: true, tell: 'on' },               // somebody else has the controls (race.js)
  zapper: { timer: true, tell: 'on' },                          // and it's this one
  doll: { tell: 'n' },                                          // shaking a rag doll of another worm (that worm's number, and one)
  shaken: { timer: true, bad: true, stops: true, tell: 'on' },  // and that's the other worm
  karaoke: { timer: true, tell: 'on' },                         // it brought the machine
  sunned: { timer: true, bad: true, tell: 'on' },               // the sun's on it, through a magnifying glass
  potato: { speed: 1.2, tell: 'n' },                            // it's got a hot potato (seconds till it goes off)
  blush: { timer: true, bad: true, stops: true, tell: 'on' },   // it's sat on a whoopee cushion
  laugh: { timer: true, bad: true, stops: true, tell: 'on' },   // somebody else has
  gift: { tell: 'n' },                                          // a present, about to be opened (seconds left)
  ringing: { timer: true, tell: 'on' },                         // its alarm clock's going off
  vac: { timer: true, tell: 'on' },                             // busy with a vacuum cleaner
  nested: { tell: 'n' },                                        // taken to the nest and coming back: 1 spat out by a chick, 2 dropped in with no chicks left to eat it
  patch: { keep: true, most: 99, tell: 'n' },                   // how many plasters it's wearing
  hats: { keep: true, most: 99999, tell: 'n' },                 // its hats, a digit for each, 1 to HATS.sorts, the top one last (each takes a knock for it)
};
export const HATS = { sorts: 6, most: 5 }; // (how many sorts of hat there are, and how many a worm can wear at once)
export const STATE_KEYS = Object.keys(STATES);
const TIMERS = STATE_KEYS.filter((k) => STATES[k].timer);
export const TOLD = STATE_KEYS.filter((k) => STATES[k].tell);
const FAST = STATE_KEYS.filter((k) => STATES[k].speed), STOPS = STATE_KEYS.filter((k) => STATES[k].stops), BAD = STATE_KEYS.filter((k) => STATES[k].bad);

export const KEPT = STATE_KEYS.filter((k) => STATES[k].keep);
export const noStates = () => Object.fromEntries(STATE_KEYS.map((k) => [k, 0]));
// Runs every timer down. heal: how many times quicker than usual it gets over things.
export function stepStates(w, dt, heal = 1) { for (const k of TIMERS) if (w[k] > 0) w[k] = Math.max(0, w[k] - dt * (STATES[k].bad ? heal : 1)); }
// Whether there's anything the matter with it that it has to get over; and getting over all of it at once.
export const unwell = (w) => BAD.some((k) => w[k] > 0);
export function cure(w) { for (const k of BAD) w[k] = 0; w.heat = w.hic = w.patch = 0; }
// Whether something has stopped it doing anything for itself.
export const stopped = (w) => STOPS.some((k) => w[k] > 0);
// How far its lunges go just now for what's the matter with it, as a multiple of normal.
export function paceOf(w) {
  let n = 1;
  for (const k of FAST) if (w[k] > 0) { const v = STATES[k].speed; n *= typeof v === 'number' ? v : v(w[k]); }
  return n;
}
