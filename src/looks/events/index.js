// What each random event looks and sounds like, by its key. (sim/events has what it does.) The files here go with the
// ones there. Every part of an entry can be left out:
//   sting    the notes it starts with, or a function (tone, burst) that makes some other noise (sound/audio.js, noises.js)
//   cues     what goes with each thing the event says has happened (cue, in sim/acts.js), by the name it gives it: a noise, as
//            for sting, or { noise, show(v, w), flash }: show puts something in the picture (w is the worm it happened to),
//            and flash lights up every screen
//   tint     the colour it turns the sky and the distance, and deep, how far (0.6 of the way if this isn't given)
//   wash     a colour laid thinly over the whole picture, or a function (ev) that returns one
//   falls    'rain', 'snow' or 'money': what comes down out of the sky all round every camera
//   murky    true if fog closes in (it hides the map and the names, too); dark: true if the lights go down
//   moon     true if the blood moon's up
//   hop      how many times higher worms bounce
//   stiff    true if worms slide about just as they lie, instead of dragging their tails after them
//   jumble   true if their bodies come out in the wrong order
//   guise(race, w)  which worm this one looks like, and is called, while it's on
//   filter   what the whole 3D picture's seen through (a CSS filter, or a function (ev, time) that returns one)
//   grain    how many times coarser it is; window: the part of each player's share of the screen that the race is seen in
//   bare     true if the lap, the map and the rest of what's round the edge of the picture are left out
//   song     what it does to the music (sound/music.js, songBend)
//   held(g)  for a visit from the hand: puts what it brings into its fingers; soft: true if it's held out, not struck with
//   overlay(pen, ev, race, me)  draws over each player's part of the picture (see screen.js); me is the number of their worm
//   named    how far down the picture its name comes up (0 to 1), if there's something in the way at the usual place, 0.2
//   camera(cam, v, ev, race, me)  shakes, tilts or moves each player's camera once it's been aimed
//   glance(v, cam, out)  something every player's camera looks up at for a moment as the event starts: puts where it is in out
//   draw(v, ev, race)  puts its models where they go, each time the picture's drawn. v is the RoadView (../roadview.js):
//            v.get(name, make) is the next free one of a sort of model, v.time the time in seconds
import sky from './sky.js';
import hand from './hand.js';
import pairs from './pairs.js';
import beasts from './beasts.js';
import road from './road.js';
import strangers from './strangers.js';
import picture from './picture.js';

export const EVENT_LOOKS = { ...sky, ...hand, ...pairs, ...beasts, ...road, ...strangers, ...picture };
// The look of the event that's on (or an empty one).
const NONE = {};
export const lookOf = (race) => EVENT_LOOKS[race.weather.type] || NONE;
