// The look and sound of two worms being joined. (index.js says what each part of an entry is for.)
import { lam, part, BOX, CONE, RING, ROCK } from '../build.js';
import { snip } from '../../sound/noises.js';

const links = (g) => { for (let i = 0; i < 6; i++) part(g, BOX, lam(0x8a8e98), 0, -0.9 - i * 0.36, 0.35, i % 2 ? 0.12 : 0.34, 0.42, i % 2 ? 0.34 : 0.12); };

export default {
  chain: { sting: [294, 277, 294, 220], held: links },
  // (And a ring, with a stone in it.)
  marry: { sting: [523, 523, 523, 698], held: (g) => { links(g); part(g, RING, lam(0xf8c820), 0.75, -1.6, 0.45, 0.4); part(g, ROCK, lam(0xd8f4ff), 0.75, -1.1, 0.45, 0.24); } },
  // A very large pair of shears.
  divorce: { sting: [523, 466, 392, 349, 262], cues: { snip: { noise: snip, show(v, w) { const c = v.race.weather.chain, o = c && v.race.worms[c.b]; if (o) v.spray((w.x + o.x) / 2, 0.8, (w.z + o.z) / 2, [0x8a8e98, 0xc8ccd4], { n: 20, speed: 5, up: 7, size: [0.16, 0.16, 0.4] }); } } }, held: (g) => { const steel = lam(0xd0d8e4), red = lam(0xc02030); for (const s of [-1, 1]) { part(g, BOX, steel, s * 0.42, -3, 0.35 + s * 0.05, 0.36, 3, 0.1, 0, 0, s * -0.3); part(g, CONE, steel, s * 0.92, -4.6, 0.35 + s * 0.05, 0.26, 0.7, 0.08, Math.PI, 0, s * 0.3); part(g, RING, red, s * 0.6, -0.9, 0.35, 0.62, 0.75, 0.6); } } },
};
