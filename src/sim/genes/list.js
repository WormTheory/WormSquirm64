// The mutations: what the Gene Splice event can do to a worm, one entry each. Their numbers are their places in this
// list, and that's how they're kept and sent, so new ones go on the end.
//   key, name   what it's called in the code, and what the screen calls it (three sorts of legs, and it only ever says LEGS)
//   length      how much longer it makes the worm, as a multiple; girth, the same for how fat it is
//   speed       how much further its lunges go; when: only while it's 'wet' (raining on it) or 'hot' (there's a heatwave)
//   air         how much sooner it's down when something throws it through the air
// What else it does is said beside it, and is done where the thing it changes is (or in deeds.js, if it's
// something the worm does). What it looks like is in looks/genes.js.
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
  { key: 'sticky', name: 'STICKY' },                       // frost doesn't make it slide; it leaves a trail of glue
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
];
