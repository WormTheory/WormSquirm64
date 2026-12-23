// Who's on the grid, and what they've brought with them. Each race is given a record for every worm in it, in grid
// order: which worm it is, whether it's a player's, and whatever has stuck to it so far (see below). lineUp puts worms
// on the grid with all that on them. Through a cup, or in an online room, a Carry takes it all down again when a race
// is over and makes the records for the next.
import { pointAt } from './track.js';
import { makeWorm } from './worm.js';
import { STATES, STATE_KEYS } from './states.js';
import { allGenes, addGene, GENE } from './genes/index.js';
import { X_CHAR } from './events/strangers.js';
import { MAX_WORMS } from './acts.js';

// Where the worm in grid place i starts.
export const gridSlot = (track, i) => pointAt(track, -3 - 2.2 * i, i % 2 ? -3 : 3);
// What a worm is known by from race to race: its number, with a 'b' and the piece's own name on the end for a piece
// that a cut made ('be' for an evil clone).
export const keyOf = (w) => w.char + (w.pid ? 'b' + w.pid : '');

// What a record has besides char, human and pid. Plain numbers and yes-or-noes:
const NUMBERS = { cuts: 7, money: 1e6, ...Object.fromEntries(STATE_KEYS.filter((k) => STATES[k].keep).map((k) => [k, STATES[k].most])) }, FLAGS = ['out', 'scarlet', 'glam'];
// ...its mutations, mut, and the other worms it's tied to, by their places in the list: chains (any number of them),
// wed and fusedTo (-1 for nobody).

// (A record may have come from somebody else's browser, so nothing in it is taken on trust.)
const number = (v, most) => (Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : 0);
function wear(w, r, all) {
  const place = (i) => (Number.isInteger(i) && i >= 0 && i < all ? i : -1);
  w.pid = typeof r.pid === 'string' ? r.pid.slice(0, 12) : ''; w.evil = w.pid[0] === 'e';
  for (const k in NUMBERS) w[k] = number(r[k], NUMBERS[k]);
  for (const k of FLAGS) w[k] = !!r[k];
  w.mut = allGenes(r.mut);
  w.wed = place(r.wed); w.fusedTo = place(r.fusedTo); w.chains = (Array.isArray(r.chains) ? r.chains : []).map(place).filter((i) => i >= 0);
}
// The pieces of a worm that's been cut up know which worm they came from. (An evil clone, 'e', is a worm of its own.)
export function family(worms) {
  for (const w of worms) if (w.pid && w.pid !== 'e') { const o = worms.find((x) => x.char === w.char && x.pid === (w.evil ? 'e' : '')); if (o) w.root = w.from = o.idx; }
}
export function lineUp(track, racers) {
  const worms = racers.map((r, i) => {
    const p = gridSlot(track, i), w = makeWorm(i, r.char, !!r.human, p.x, p.z);
    w.aim = w.look = Math.atan2(p.tx, p.tz); w.prog = -3 - 2.2 * i;
    wear(w, r, racers.length);
    return w;
  });
  family(worms);
  return worms;
}

export class Carry {
  constructor() { this.worms = {}; this.chicks = 3; } // (worms: a record for each worm there's been, by its key, with keys in place of places)
  has(w, what) { const r = this.worms[typeof w === 'object' ? keyOf(w) : w]; return !!(r && r[what]); }

  // Brings back everybody who's been eaten.
  revive() { for (const r of Object.values(this.worms)) if (r.eaten) r.out = r.eaten = false; }

  // Takes down what a race has done to its worms (or what the host of a room says it has: anything with worms and chicks).
  note({ worms, chicks }) {
    if (Number.isInteger(chicks)) this.chicks = chicks;
    const key = (i) => (worms[i] ? keyOf(worms[i]) : null);
    for (const w of worms) {
      const r = { char: w.char, pid: w.pid || '', mut: allGenes(w.mut), chains: (w.chains || []).map(key).filter(Boolean), wed: key(w.wed), into: key(w.fusedTo) };
      for (const k in NUMBERS) r[k] = number(w[k], NUMBERS[k]);
      for (const k of FLAGS) r[k] = !!w[k];
      r.eaten = r.out && !r.into; // (one that's been fused into another is gone, but not eaten)
      this.worms[keyOf(w)] = r;
    }
  }

  // Makes the records for a race from a plain list of who's in it, [{ char, human }] in grid order: everything that's
  // stuck to them is put on, and the pieces cut off worms, the clones and any stranger who's turned up join on the end.
  // (A piece or a clone is nobody's to drive.)
  dress(base, random = Math.random) {
    const known = Object.values(this.worms), all = base.map((r) => ({ char: r.char, human: r.human, pid: '' }));
    if (known.some((r) => r.char === X_CHAR) && !all.some((r) => r.char === X_CHAR)) all.push({ char: X_CHAR, human: false, pid: '' });
    for (const o of [...all]) for (const r of known) if (r.char === o.char && r.pid && all.length < MAX_WORMS) all.push({ char: r.char, human: false, pid: r.pid });
    const at = (key) => (key ? all.findIndex((r) => keyOf(r) === key) : -1);
    for (const r of all) {
      const was = this.worms[keyOf(r)] || {}, into = at(was.into);
      for (const k in NUMBERS) if (was[k]) r[k] = was[k];
      for (const k of FLAGS) if (was[k]) r[k] = true;
      r.mut = allGenes(was.mut); r.chains = (was.chains || []).map(at).filter((i) => i >= 0);
      if (at(was.wed) >= 0) r.wed = at(was.wed);
      if (into >= 0) { r.fusedTo = into; r.out = true; }
    }
    // (Nobody's chained to a worm that's gone.)
    for (const r of all) r.chains = r.out ? [] : r.chains.filter((i) => !all[i].out);
    // (Whoever was driving a worm that's been fused into another drives the one it's in, and that may itself be in a third.)
    for (const r of all) if (r.fusedTo >= 0 && r.human) { let q = r; for (let k = 0; k < all.length && q.fusedTo >= 0; k++) q = all[q.fusedTo]; r.human = false; q.human = true; }
    // (An unstable worm: each race one of its other mutations turns into a different one.)
    for (const r of all) {
      const has = r.mut[GENE.unstable] ? r.mut.map((n, g) => (n && g !== GENE.unstable ? g : -1)).filter((g) => g >= 0) : [];
      if (has.length) {
        const from = has[Math.floor(random() * has.length)];
        let to;
        do to = Math.floor(random() * r.mut.length); while (to === from || to === GENE.unstable);
        addGene(r.mut, from, -1); addGene(r.mut, to);
        this.worms[keyOf(r)].mut = r.mut.slice();
      }
      if (!r.mut.some((n) => n)) delete r.mut;
    }
    return all;
  }
}
