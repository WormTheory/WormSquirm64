// What the things on the road look like, by the key each has in sim/things/list.js, which says what they do. For each sort:
// make() builds one, facing +z and standing at the origin; draw(m, t, v, n), if there is one, is called for each of them,
// each time the picture's drawn, to turn it, bob it or whatever. t is the thing (its x and z are where m's been put, and are
// all of it that the other players in an online race are told), n its one number, and v the RoadView (v.race, v.time).
//   litter.js   what's dropped, spilt and left lying about
//   gadgets.js  what the more elaborate items leave
import litter from './litter.js';
import gadgets from './gadgets.js';

export default { ...litter, ...gadgets };
