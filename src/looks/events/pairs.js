// The look and sound of two worms being joined. (index.js says what each part of an entry is for.)
import { lam, part, BOX, RING, ROCK } from '../build.js';

const links = (g) => { for (let i = 0; i < 6; i++) part(g, BOX, lam(0x8a8e98), 0, -0.9 - i * 0.36, 0.35, i % 2 ? 0.12 : 0.34, 0.42, i % 2 ? 0.34 : 0.12); };

export default {
  chain: { sting: [294, 277, 294, 220], held: links },
  // (And a ring, with a stone in it.)
  marry: { sting: [523, 523, 523, 698], held: (g) => { links(g); part(g, RING, lam(0xf8c820), 0.75, -1.6, 0.45, 0.4); part(g, ROCK, lam(0xd8f4ff), 0.75, -1.1, 0.45, 0.24); } },
};
