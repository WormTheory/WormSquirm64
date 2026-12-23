// Random events: something goes wrong with the game, or with the players. (index.js says what each part of an entry is for.)

export default [
  // Every worm goes the opposite way to where it's looking, until its owner catches on. (A computer worm works that out
  // after a few seconds, wise; a player has to turn the camera round. race.js does the rest.)
  { key: 'dizzy', name: 'MIX-UP', banner: 'MIX-UP! TURN ROUND!',
    begin(race, ev) { ev.len = race.rng.range(7, 9); for (const w of race.worms) w.wise = race.rng.range(1.2, 5); } },
];
