// Worms and each other: shoving, and pulling on chains.
import { GENE } from './genes/index.js';
import { stun, popped, onRoad } from './acts.js';
import { CHAIN } from './events/pairs.js';

const WIDE = 1.1; // how far apart two worms' heads are kept

// What happens to a, for running into b.
function bump(race, a, b) {
  // (One that runs into the back of a tail stinger is sorry.)
  if (b.mut[GENE.stinger] && a.prog < b.prog && !(a.stun > 0)) stun(race, a, 1.1);
  if (b.star > 0 && !(a.stun > 0)) stun(race, a, 1);
  // A giant flattens whatever it rolls into.
  if (b.giant > 0 && !(a.giant > 0) && !(a.star > 0) && !(a.flat > 0) && !a.mut[GENE.shell] && !popped(race, a)) {
    a.flat = 3; a.spasm = null;
    race.events.push({ type: 'squash', idx: a.idx });
  }
}

export function stepBumps(race) {
  const { worms } = race;
  for (let i = 0; i < worms.length; i++) for (let j = i + 1; j < worms.length; j++) {
    const a = worms[i], b = worms[j];
    if (!onRoad(a) || !onRoad(b)) continue; // (a finished worm dances where it stopped, in nobody's way)
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d >= WIDE || d < 1e-4) continue;
    // (A worm with antlers doesn't give way to one without.)
    const p = (WIDE - d) / d, ka = a.mut[GENE.antlers] && !b.mut[GENE.antlers] ? 0 : b.mut[GENE.antlers] && !a.mut[GENE.antlers] ? 1 : 0.5;
    a.x -= dx * p * ka; a.z -= dz * p * ka; b.x += dx * p * (1 - ka); b.z += dz * p * (1 - ka);
    bump(race, b, a); bump(race, a, b);
  }
}

// Chained worms can't get further apart than the chain is long: whichever pulls drags the other after it, half
// and half. (One that's lying hurt, or fallen, is dead weight: the other can't shift it. And while either is in
// the air there's no holding them; when it comes down the chain hauls them together again.)
export function stepChains(race, dt) {
  for (const a of race.worms) for (const bi of [...a.chains]) {
    const b = race.worms[bi];
    if (!b || b.idx < a.idx) continue;
    if (a.out || b.out) { a.chains = a.chains.filter((i) => i !== b.idx); b.chains = b.chains.filter((i) => i !== a.idx); continue; } // (one's gone: that chain's broken)
    if (a.finished || b.finished || a.lift > 0 || b.lift > 0 || (a.fall > 0 && b.fall > 0)) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), over = d - CHAIN.len * (a.mut[GENE.rubber] || b.mut[GENE.rubber] ? 2 : 1);
    if (over <= 0) continue;
    const pull = (over > 2 ? Math.min(over, CHAIN.haul * dt) : over) / d, ka = a.fall > 0 ? 0 : b.fall > 0 ? 1 : 0.5;
    a.x += dx * pull * ka; a.z += dz * pull * ka; b.x -= dx * pull * (1 - ka); b.z -= dz * pull * (1 - ka);
  }
}
