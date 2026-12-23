// Each worm's own way of celebrating once it's finished, by its number. Given a ball's number (0 is the head), the
// seconds since it finished and the ball's size, each says where that ball goes, measured from where the worm stopped.
const GAP = 0.5; // how far apart the balls of a body are

export const DANCES = [
  // Worm: chases its own tail round and round.
  (i, t, r) => { const a = t * 4 - i * 0.628; return [0.8 * Math.cos(a), r, 0.8 * Math.sin(a)]; },
  // Green Worm: stands on its tail and sways.
  (i, t, r) => [0.5 * Math.sin(t * 5 + i * 0.4) * (1 - i / 9), r + (9 - i) * 0.4, 0],
  // Wormst: rears up and takes bow after bow.
  (i, t, r) => {
    if (i >= 5) return [0, r, -(i - 5) * GAP];
    const bend = (0.5 - 0.5 * Math.cos(t * 3)) * 1.7;
    let y = r, z = 0;
    for (let j = 4; j >= i; j--) { const a = (bend * (5 - j)) / 5; y += Math.cos(a) * GAP; z += Math.sin(a) * GAP; }
    return [0, y, z];
  },
  // Squirmt: bounces on the spot like a spring, stiff as a board.
  (i, t, r) => [(i - 4.5) * GAP, r + Math.abs(Math.sin(t * 6 - i * 0.08)) * 2.2, 0],
  // Flopple: flops over one way, then the other.
  (i, t, r) => { const u = (t * 1.5) % 1, side = Math.floor(t * 1.5) % 2 ? 1 : -1; return [(i - 4.5) * GAP, r + Math.sin(Math.PI * u) * 1.6 * Math.sin((Math.PI * i) / 9), side * (0.9 - 1.8 * u) * Math.sin((Math.PI * i) / 9)]; },
  // Wyrm: takes off and circles overhead like the dragon it thinks it is.
  (i, t, r) => { const a = t * 3 - i * 0.45, up = Math.min(1, t / 1.5); return [1.3 * Math.cos(a), r + up * (2.4 + 0.7 * Math.sin(t * 2)) - i * 0.1 * up, 1.3 * Math.sin(a)]; },
  // Morm: does the worm. Obviously.
  (i, t, r) => [(i - 4.5) * GAP, r + 0.9 * (1 + Math.sin(t * 7 - i * 0.9)), 0],
  // Green Morm: spins flat like a helicopter blade, hopping.
  (i, t, r) => { const a = t * 7, d = (i - 4.5) * GAP; return [d * Math.cos(a), r + 0.3 + 0.7 * Math.abs(Math.sin(t * 3.5)), d * Math.sin(a)]; },
  // Worm X: signs its name. It slithers an X on the ground over and over, one stroke, then round the end and back
  // along the other, its body crossing itself in the middle, and lifts its head at the end of each stroke.
  (i, t, r) => {
    const A = 1.1, D = 2 * Math.SQRT2 * A, E = 2 * A, LOOP = 2 * D + 2 * E;
    const d = (((t * 3.2 - i * GAP) % LOOP) + LOOP) % LOOP; // how far round the loop this ball has got
    let x, z, end = 0;
    if (d < D) { const u = d / D; x = -A + 2 * A * u; z = -A + 2 * A * u; end = u; }                 // the first stroke
    else if (d < D + E) { const u = (d - D) / E; x = A; z = A - 2 * A * u; }                           // round the end
    else if (d < 2 * D + E) { const u = (d - D - E) / D; x = A - 2 * A * u; z = -A + 2 * A * u; end = u; } // the second stroke
    else { const u = (d - 2 * D - E) / E; x = -A; z = A - 2 * A * u; }                                 // and back to the start
    return [x, r + (i < 3 ? (3 - i) * 0.3 * Math.max(0, end * 4 - 3) : 0), z];
  },
];
