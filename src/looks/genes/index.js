// What each mutation looks like, by its key (sim/genes has what each does). They're in three files: limbs.js, for whatever
// grows out of a worm, skin.js, for what it's made of, and heads.js. Every part of an entry can be left out:
//   grow(b, n)   puts its pieces on the body: n is how many of the mutation the worm has, and b the WormView's builder
//                (see trimmings.js), with b.base, the worm's own colour, b.dark, a dark shade of it, and b.skin, what
//                its balls are painted with
//   paint(c, k)  changes the colours the worm's painted in: c is one of the three (k: which: 0 its head and half of it, 1 every other ball, 2 its saddle)
//   glow(c, t, w, own) makes it shine when there's nothing more urgent for its glow to show: sets c, at time t (own: its colour)
//   show(v, w)   what's seen when it's just done what it does (sim/genes/deeds.js): v is the RoadView, for its spray
// and, for what it does to the body itself:
//   stand, bob   how far it holds the worm off the ground, and how far up and down it goes there
//   clear        how much of the worm can be seen: 1 is all of it, 0 none
//   boxy         true if it's made of boxes instead of balls
//   neck         how far its head's held up above the rest of it, in balls
//   turned       true if its head's on back to front
//   swell(i, n, w, t)  how much bigger each ball is, i of n
//   stretch(w, t, u)   how much further apart they are, u of the way through a lunge (0 to 1)
// What it sounds like is in sound/genes.js.
import limbs from './limbs.js';
import skin from './skin.js';
import heads from './heads.js';

export default { ...limbs, ...skin, ...heads };
