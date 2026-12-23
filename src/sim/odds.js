// Choosing by weight, and how likely anything to do with the bird is.

// Picks from a list, each thing as likely as odds(thing) says beside the rest.
export function weighted(rng, list, odds) {
  let x = rng() * list.reduce((n, k) => n + odds(k), 0);
  for (const k of list) { x -= odds(k); if (x <= 0) return k; }
  return list[list.length - 1];
}

// The bird, and anything that brings it, gets rarer as the worms run out: as often as ever with eight or more left
// in the race, falling away smoothly to next to never with one. (Left: not eaten. A finished worm still counts.)
export function birdOdds(race) {
  const left = race.worms.filter((w) => !w.out).length, u = Math.max(0, Math.min(1, (left - 1) / 7));
  return Math.max(0.02, u * u * (3 - 2 * u));
}
