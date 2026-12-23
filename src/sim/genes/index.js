// Mutations. A worm keeps a count for each (they all stack), and the counts are what's carried through a cup, copied to
// an evil clone, and kept by both pieces of a worm that's cut. The mutations themselves are in list.js.
import LIST from './list.js';

export const MUTATIONS = LIST;
export const GENES = LIST.map((g) => g.key);
export const GENE_NAMES = LIST.map((g) => g.name);
export const GENE = Object.fromEntries(GENES.map((g, i) => [g, i])); // a mutation's number, by its key: w.mut[GENE.wings]
export const MOST = 9; // the most of any one mutation a worm can have
export const noGenes = () => GENES.map(() => 0);
// Adds n of a mutation (or takes them away): never fewer than none, nor more than the most a worm can have.
export const addGene = (m, g, n = 1) => { m[g] = Math.max(0, Math.min(MOST, (m[g] || 0) + n)); };
// Any mutation at all.
export const anyGene = (rng) => Math.floor(rng() * GENES.length) % GENES.length;
// A worm's counts made up to length, whatever they were (a shorter list, or something sent by a stranger).
export const allGenes = (m) => GENES.map((_, i) => Math.max(0, Math.min(MOST, Math.floor(m && +m[i]) || 0)));

// What a worm's mutations come to for one of the numbers in the list: each one's figure, once for each it has.
const having = (what) => LIST.map((g, i) => [i, g[what], g.when]).filter((g) => g[1]);
const total = (list) => (m, w) => { let n = 1; for (const [i, v, when] of list) if (m[i] && (!when || (w && w[when]))) n *= v ** m[i]; return n; };
const lengthOf = total(having('length')), widthOf = total(having('girth')), quickOf = total(having('speed'));
// How many balls long the worm is, from ten.
export const segsOf = (m) => Math.max(6, Math.min(64, Math.round(10 * lengthOf(m))));
// How fat. (Length isn't changed by it.)
export const girthOf = (m) => Math.max(0.3, Math.min(4, widthOf(m)));
// How much further its lunges go. (w: the worm, for whether it's wet, hot and so on.)
export const speedOf = (m, w) => quickOf(m, w);
// How much faster it goes through the air (off a spring, in a tornado).
export const airOf = total(having('air'));
// How far its nose is in front of where it is: metres, for a photograph of the finish.
export const neckOf = (m) => 1.6 * m[GENE.giraffe];
// Whether neither dark nor fog makes any difference to what it can see.
export const seesInDark = (w) => w.mut[GENE.lantern] > 0;
// How hard it is to shift, beside an ordinary worm: only another that's as heavy moves it at all.
export const weightOf = (m) => (m[GENE.lead] ? 1e6 : m[GENE.antlers] ? 1e3 : m[GENE.helium] ? 1e-3 : 1);
