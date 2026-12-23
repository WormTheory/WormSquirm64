// What's seen when an item that's been left to get on with it does something (sim/acts.js, gadget), by the name of
// it: show(v, x, z, y) for each, v being the RoadView, for its spray, and x, z where it was and y how high. What it
// leaves on the road, or on a worm, is in things/ and gear.js, and what it sounds like in sound/items.js.
//   up   how high up it is, if it's something overhead that everyone's camera should tip up to see
import { BURST } from './things/gadgets.js';

const PARTY = [0xff3048, 0xffd020, 0x30d060, 0x30a0ff, 0xc050f0, 0xff8020];

export const ITEM_SHOWS = {
  unstuck: { show: (v, x, z, y) => v.spray(x, y + 0.7, z, [0xd82028, 0xf0e0b0], { n: 8, speed: 3 }) },
  refreshed: { show: (v, x, z, y) => v.spray(x, y + 1, z, [0xffffff, 0x80f0ff, 0xfff080], { n: 26, speed: 4, up: 8, size: [0.2, 0.2, 0.2], wide: 0.8 }) },
  unbox: { show: (v, x, z, y) => v.spray(x, y + 1.2, z, [0xc89858, 0xa87838, 0xe8d0a0], { n: 20, speed: 6, up: 8, size: [0.75, 0.08, 0.6] }) },
  claim: { show: (v, x, z, y) => v.spray(x, y + 1.4, z, [0x58b058, 0x90d890], { n: 14, speed: 3, up: 7, size: [0.55, 0.06, 0.3] }) },
  snip: { show: (v, x, z, y) => v.spray(x, y + 0.5, z, [0x8a8e98, 0xd0d4dc], { n: 18, speed: 5, up: 6, size: [0.16, 0.16, 0.4] }) },
  clang: { show: (v, x, z) => v.spray(x, 0.2, z, [0x5a5048, 0x8a8078, 0xffe080], { n: 26, speed: 6, up: 8, size: [0.3, 0.24, 0.3], wide: 0.6 }) },
  singe: { show: (v, x, z, y) => v.spray(x, y + 0.7, z, [0xff7010, 0xffd020], { n: 7, speed: 2.5, up: 5, size: [0.16, 0.16, 0.16] }) },
  pins: { show: (v, x, z) => v.spray(x, 0.8, z, [0xffffff, 0xffffff, 0xe82030], { n: 12, speed: 7, up: 9, size: [0.3, 0.95, 0.3], wide: 0.7 }) },
  strike: { show: (v, x, z) => { v.spray(x, 0.8, z, [0xffffff, 0xffffff, 0xe82030], { n: 16, speed: 9, up: 11, size: [0.3, 0.95, 0.3], wide: 0.9 }); v.spray(x, 2, z, PARTY, { n: 44, speed: 8, up: 13, size: [0.3, 0.05, 0.3] }); } },
  pass: { show: (v, x, z, y) => v.spray(x, y + 1.4, z, [0xffffff, 0xf0d8a0], { n: 6, speed: 2, up: 4, size: [0.16, 0.16, 0.16] }) },
  mash: { show: (v, x, z, y) => { v.spray(x, y + 1.2, z, [0xf8e8a0, 0xfff4c8, 0xe8d080, 0xb8803c], { n: 60, speed: 9, up: 10, size: [0.42, 0.32, 0.42] }); v.spill(x, z, 0xf8ecb0, 2.4); } },
  pipe: { show: (v, x, z) => v.spray(x, 0.3, z, [0x9040ff, 0x50e0ff, 0xd8a0ff], { n: 20, speed: 3, up: 9, wide: 1.1, size: [0.2, 0.2, 0.2] }) },
  rip: { show: (v, x, z) => v.spray(x, 0.8, z, [0x20222c, 0x2060e0, 0xc0c8d4], { n: 26, speed: 6, up: 7, size: [0.6, 0.06, 0.4], wide: 1.2 }) },
  whoopee: { show: (v, x, z) => v.spray(x, 0.4, z, [0xa8c040, 0xc8d868, 0xf05890], { n: 14, speed: 4, up: 3, size: [0.3, 0.3, 0.3] }) },
  whack: { show: (v, x, z) => v.spray(x, 1.8, z, PARTY, { n: 14, speed: 5, up: 5, size: [0.32, 0.06, 0.22] }) },
  burst: { show: (v, x, z) => v.spray(x, 1.9, z, PARTY, { n: 70, speed: 8, up: 10, size: [0.34, 0.12, 0.26], tall: 0.5 }) },
  bag: { show: (v, x, z) => v.spray(x, 1.2, z, [0xb0a898, 0x8c8478, 0xe02030], { n: 34, speed: 6, up: 7, size: [0.36, 0.3, 0.36] }) },
  unwrap: { show: (v, x, z, y) => v.spray(x, y + 1.8, z, [0xe82040, 0xf8d030], { n: 22, speed: 4, up: 7, size: [0.36, 0.05, 0.36] }) },
  bang: { up: BURST },
};
