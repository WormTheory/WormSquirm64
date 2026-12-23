// The mutations: what the Gene Splice event can do to a worm, one entry each. Their numbers are their places in this
// list, and that's how they're kept and sent, so new ones go on the end.
//   key, name   what it's called in the code, and what the screen calls it (three sorts of legs, and it only ever says LEGS)
//   length      how much longer it makes the worm, as a multiple; girth, the same for how fat it is
//   speed       how much further its lunges go; when: only while it's 'wet' (raining on it), 'hot' (there's a heatwave) or
//               'dark', or while everyone's going 'back' the way they came, or while it's 'lit' (its candle is)
//   air         how much sooner it's down when something throws it through the air
// What else it does is said beside it, and is done where the thing it changes is (or in deeds.js, if it's something the
// worm does). What it looks like is in looks/genes/, and what it sounds like in sound/genes.js.
export default [
  { key: 'long', name: 'LONG', length: 1.25 },
  { key: 'short', name: 'SHORT', length: 0.75 },
  { key: 'fat', name: 'FAT', girth: 1.25 },
  { key: 'narrow', name: 'NARROW', girth: 0.75 },
  { key: 'spider', name: 'LEGS', speed: 1.05 },
  { key: 'human', name: 'LEGS', speed: 1.05 },
  { key: 'horse', name: 'LEGS', speed: 1.05 },
  { key: 'wings', name: 'WINGS', air: 1.5 },               // (and a gale blows it further)
  { key: 'fin', name: 'FIN', speed: 1.25, when: 'wet' },
  { key: 'poison', name: 'POISONOUS' },                    // the chick that eats it dies
  { key: 'spikes', name: 'SPIKES' },                       // the chicks spit it back out
  { key: 'fur', name: 'FUR' },
  { key: 'head', name: 'EXTRA HEAD' },
  { key: 'gills', name: 'GILLS' },                         // rain doesn't wash it about
  { key: 'shell', name: 'SHELL', speed: 0.95 },            // it can't be flattened
  { key: 'glow', name: 'GLOW' },
  { key: 'tentacles', name: 'TENTACLES' },                 // it picks up item boxes from twice as far
  { key: 'stinger', name: 'TAIL STINGER' },                // a worm that runs into the back of it is stunned
  { key: 'springy', name: 'SPRINGY' },                     // it bounces off walls
  { key: 'sticky', name: 'STICKY' },                       // ice doesn't make it slide; it leaves a trail of glue
  { key: 'eyes', name: 'EYES' },
  { key: 'antlers', name: 'ANTLERS' },                     // it wins every shoving match
  { key: 'rubber', name: 'RUBBER' },                       // a chain on it stretches twice as far
  { key: 'camo', name: 'CAMOUFLAGE' },                     // things that home in on it lose it half the time
  { key: 'thick', name: 'THICK SKIN' },                    // a were-wolf-worm's bite only stuns it
  { key: 'magnetic', name: 'MAGNETIC' },                   // pebbles curve towards it
  { key: 'loud', name: 'LOUD' },                           // its noises are three times as loud
  { key: 'arms', name: 'TINY ARMS' },
  { key: 'beak', name: 'BEAK' },                           // the bird leaves it alone
  { key: 'hooves', name: 'HOOVES', speed: 1.05 },          // (and it clip-clops)
  { key: 'unstable', name: 'UNSTABLE' },                   // every race one of its other mutations turns into a different one (carry.js)
  { key: 'regen', name: 'REGENERATION' },                  // if it's cut in two, the piece cut off grows back to full size
  { key: 'photo', name: 'PHOTOSYNTHESIS', speed: 1.1, when: 'hot' }, // (and a heatwave doesn't bake it)
  { key: 'electric', name: 'ELECTRIC' },                   // it goes off now and then, and shocks whoever's near (further in the wet, but it gets it too)
  { key: 'stink', name: 'STINK' },                         // nobody can bear to be close to it (a bath gets rid of it)
  { key: 'glass', name: 'GLASS' },                         // what would flatten another worm breaks it in two
  { key: 'lead', name: 'LEAD', speed: 0.96 },              // nothing shifts it: not a shove, a gale, a flood, a hose, a twister or a blast
  { key: 'helium', name: 'HELIUM', girth: 1.15, air: 0.7 }, // it floats over anything lying in the road, and is shoved and blown about twice as far
  { key: 'sleepy', name: 'SLEEPY' },                       // it nods off now and then, and wakes up in a hurry
  { key: 'gold', name: 'GOLDEN' },                         // coins drop off it, for whoever's behind
  { key: 'radio', name: 'RADIOACTIVE' },                   // whoever touches it mutates
  { key: 'vampire', name: 'VAMPIRE', speed: 1.2, when: 'dark' }, // it takes the speed out of whoever it touches; the sun bakes it three times as fast
  { key: 'shrooms', name: 'MUSHROOMS' },                   // they come up in its wake, and each is good for a short boost
  { key: 'puffer', name: 'PUFFER' },                       // it blows up like a football when it's touched, and people bounce off
  { key: 'tail', name: 'DETACHABLE TAIL' },                // it gets away from whatever takes hold of it, but not its tail, which has to grow back
  { key: 'third', name: 'THIRD EYE' },                     // nothing thrown at it or falling on it finds it still there
  { key: 'square', name: 'SQUARE' },                       // it goes dead ahead, dead sideways or dead back, and no way in between
  { key: 'unseen', name: 'INVISIBLE' },                    // whatever picks on somebody seldom picks on it, and nothing homes in on it
  { key: 'giraffe', name: 'GIRAFFE' },                     // it wins by a neck
  { key: 'turned', name: 'BACK TO FRONT', speed: 1.3, when: 'back' }, // (and a mix-up makes no difference to it)
  { key: 'parrot', name: 'PARROT' },                       // it says every item again: the worm has it twice
  { key: 'thief', name: 'LIGHT FINGERS' },                 // whatever good thing somebody has when it touches them, it has it
  { key: 'trunk', name: 'TRUNK' },                         // it catches peels and pebbles and flings them on up the road
  { key: 'prop', name: 'PROPELLER' },                      // it can't fall off anything, or down anything
  { key: 'gas', name: 'GAS' },                             // it goes off like a rocket now and then, and leaves a cloud behind
  { key: 'peacock', name: 'PEACOCK' },                     // it puts its tail up now and then, and everyone behind stops to look
  { key: 'brain', name: 'BIG BRAIN' },                     // it gets over everything in half the time
  { key: 'scales', name: 'MIRROR SCALES' },                // lightning and hail bounce off it onto somebody else
  { key: 'frosty', name: 'FROSTY' },                       // it leaves ice behind it, and freezes whoever it touches; it doesn't bake, or slide
  { key: 'candle', name: 'CANDLE', speed: 1.12, when: 'lit' }, // rain puts it out for a while
  { key: 'gloves', name: 'BOXING GLOVES' },                // it punches whoever comes alongside
  { key: 'tache', name: 'MOUSTACHE' },                     // it sweeps aside whatever's lying in the road in front of it
  { key: 'wheels', name: 'WHEELS' },                       // it rolls on after every lunge, whichever way that was
  { key: 'accordion', name: 'ACCORDION' },                 // every other lunge is a long one, and the ones between are short
  { key: 'jelly', name: 'JELLY' },                         // it bounces off people, and if it's flattened it springs straight back up
  { key: 'lantern', name: 'LANTERN', speed: 1.25, when: 'dark' }, // it can see in the dark
];
