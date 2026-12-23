// Random events: a giant hand comes down out of the sky and does something to one worm. (index.js says what each part
// of an entry is for. All of these are visits: the hand picks a worm that suits, keeps it still, and does its deed.)
import { locate, pointAt } from '../track.js';
import { GENES, GENE, addGene } from '../genes/index.js';
import { makeWorm } from '../worm.js';
import { makeAi } from '../ai.js';
import { MAX_WORMS, racing, onRoad, last, fling, swapPlaces, cutWorm, canCut, leave, lapAt, along } from '../acts.js';

// The evil clone's tank: when it's lowered, when its fluid drains, when the clone breaks out, and when it's all over.
export const CLONE = { down: [2, 3.2], drain: [3.2, 4.5], out: 4.6, len: 5.6 };
const hurt = (race, w, type) => { w.hurts++; race.events.push({ type, idx: w.idx }); };

export default [
  // A kitchen knife cuts the worm in two. From then on there are two smaller ones. (It'll cut a piece again, into
  // quarters and eighths, while there's room for more worms.)
  { key: 'split', name: 'SPLIT', banner: 'SPLIT!', visit: true, suits: canCut, deed(race, ev, w) { cutWorm(race, w); } },
  { key: 'check', name: 'CHECK FOR $30.00', banner: 'CHECK FOR $30.00!', visit: true, deed(race, ev, w) { w.money += 30; race.events.push({ type: 'paid', idx: w.idx }); } },
  { key: 'brand', name: 'SCARLET LETTER', banner: 'SCARLET LETTER!', visit: true, suits: (race, w) => !w.scarlet, deed(race, ev, w) { w.scarlet = true; hurt(race, w, 'branded'); } },

  // A syringe, and then a tank with a copy of the worm in it, which gets out. (A worm is cloned once, and its clone never.)
  { key: 'clone', name: 'EVIL CLONE', banner: 'EVIL CLONE!', visit: true,
    suits: (race, w) => !w.evil && race.worms.length < MAX_WORMS && !race.worms.some((o) => o.evil && o.char === w.char),
    begin(race, ev) {
      // The tank comes down on the road a little way ahead of the worm it's copying, nearer the middle.
      const tr = race.track, a = race.worms[ev.visit], l = locate(tr, a.x, a.z, a.hint), p = pointAt(tr, l.s + 3.5, l.lat > 0 ? l.lat - 2.6 : l.lat + 2.6);
      ev.clone = { x: p.x, z: p.z, made: false }; ev.len = CLONE.len;
    },
    deed(race, ev, w) { hurt(race, w, 'jab'); },
    missed(ev) { ev.clone = null; },
    step(race, ev) {
      const c = ev.clone, w = race.worms[ev.visit];
      if (!c || c.made || ev.t < CLONE.out) return;
      // The glass breaks and the evil clone is loose: the same worm, mutations and all, without the trimmings.
      c.made = true;
      if (!w || race.worms.length >= MAX_WORMS) return;
      const tr = race.track, e = makeWorm(race.worms.length, w.char, false, c.x, c.z), l = locate(tr, e.x, e.z, -1), prog = w.prog + along(tr, w.s, l.s);
      Object.assign(e, { ai: makeAi(race.rng), evil: true, pid: 'e', mut: w.mut.slice(), s: l.s, hint: l.i, prog, lap: lapAt(race, prog), look: Math.atan2(l.tx, l.tz), stun: 0.7, rank: race.worms.length });
      e.aim = e.look;
      race.worms.push(e);
      race.events.push({ type: 'newcomer', idx: e.idx });
    },
    send: (ev) => (ev.clone ? [ev.clone.x, ev.clone.z] : []), show(ev, [x, z]) { ev.clone = x === undefined ? null : { x, z }; } },

  // A syringe of something that gives the worm a mutation. (It runs on a while after the needle, for the screen to say which.)
  { key: 'gene', name: 'GENE SPLICE', banner: 'GENE SPLICE!', odds: 2, visit: true,
    begin(race, ev) { ev.gene = Math.floor(race.rng() * GENES.length) % GENES.length; ev.len = 5.8; },
    deed(race, ev, w) { addGene(w.mut, ev.gene); hurt(race, w, 'jab'); race.events.push({ type: 'mutation', idx: w.idx, gene: ev.gene }); },
    missed(ev) { ev.gene = -1; },
    send: (ev) => [ev.gene], show(ev, [g]) { ev.gene = g; } },

  // Hooked, and cast a long way up the road or down it.
  { key: 'fisher', name: 'FISHERMAN', banner: 'FISHERMAN!', visit: true, deed(race, ev, w) { fling(race, w, (race.rng() < 0.5 ? -1 : 1) * race.rng.range(25, 60)); } },
  // It and some other worm are put down in each other's places.
  { key: 'swapmeet', name: 'SWAP MEET', banner: 'SWAP MEET!', visit: true, needs: 2, deed(race, ev, w) {
    const o = race.worms.filter((q) => q !== w && onRoad(q)).sort(() => race.rng() - 0.5)[0];
    if (o) swapPlaces(race, w, o);
  } },
  { key: 'makeover', name: 'MAKEOVER', banner: 'MAKEOVER!', visit: true, suits: (race, w) => !w.glam, deed(race, ev, w) { w.glam = true; race.events.push({ type: 'branded', idx: w.idx, quiet: true }); } },
  // Half of what it has, to whoever's last.
  { key: 'tax', name: 'TAX AUDIT', banner: 'TAX AUDIT!', visit: true, needs: 2, suits: (race, w) => w.money > 0, deed(race, ev, w) {
    const poor = last(racing(race).filter((o) => o !== w)) || w, take = w.money / 2;
    w.money -= take; poor.money += take;
    race.events.push({ type: 'paid', idx: poor.idx });
  } },
  { key: 'knot', name: 'KNOT', banner: 'KNOT!', visit: true, deed(race, ev, w) { w.knot = 6; hurt(race, w, 'hit'); } },
  // A baby, to trail along behind it for the rest of the race.
  { key: 'adoption', name: 'ADOPTION', banner: 'ADOPTION!', visit: true, deed(race, ev, w) { leave(race, 'baby', w.x, w.z, { owner: w.idx }); race.events.push({ type: 'pop', idx: w.idx }); } },
  // Stuck end to end with the nearest worm: one long worm with a head at each end. The other worm is in it from now
  // on, goes where it goes and finishes where it finishes; whoever was driving either drives what's left.
  { key: 'fused', name: 'FUSED', banner: 'FUSED!', visit: true, needs: 2, deed(race, ev, w) {
    const far = (q) => (q.x - w.x) ** 2 + (q.z - w.z) ** 2, o = race.worms.filter((q) => q !== w && onRoad(q) && !(q.fusedTo >= 0)).sort((a, b) => far(a) - far(b))[0];
    if (!o) return;
    o.out = true; o.fusedTo = w.idx; w.human = w.human || o.human; if (w.human) w.ai = null; o.human = false;
    addGene(w.mut, GENE.long, 3); addGene(w.mut, GENE.head);
    for (const m of o.chains) { const q = race.worms[m]; if (q) q.chains = q.chains.filter((i) => i !== o.idx); }
    o.chains = [];
    race.events.push({ type: 'fusion', idx: w.idx, other: o.idx });
  } },
];
