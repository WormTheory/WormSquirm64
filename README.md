# Worm Squirm 64

A kart racer without the karts. You are a worm. Every button does something; none of them does it well.

What's here so far: eight tracks in two cups (the Wormroom Cup and the Squirm Cup) and an Ultimate Grand Prix of all eight, eight worms, Grand Prix and
VS Race, computer worms filling the empty places, items, optional random events, music, split screen for up to
four, and online play with room codes and a list of open games.

It's published at https://wormtheory.github.io/WormSquirm64/ on every push.

## Playing

The game is plain files with no build step, but browsers only load its scripts from a web address,
so serve the folder and open it:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

- **Controller:** left stick turns the camera; the four face buttons and four shoulder buttons are the eight actions.
- **Keyboard and mouse:** A/D or the arrow keys turn the camera, or drag with the mouse;
  Q E R F Z X C V and J K L I U O N M are the actions.
- **Touch:** drag to turn the camera; tap the on-screen buttons.
- Escape or Start pauses.
- Options also has a DEBUG switch. With it on there's a switch for each random event, and AUTO MODE, which makes
  the players' own worms race by themselves (aiming along the road and pressing as fast as counts).
- Options (on the main menu and in the pause menu) has two sliders: the pixel size of the 3D picture, and of the
  HUD and menus. They're remembered in the browser.
- On the "Who's playing?" screen every input (the keyboard and mouse, each controller, the touch screen) has a row
  and moves itself into a player slot. A controller appears once one of its buttons has been pressed.

- **Spectator Mode** is a button on the same screen: eight computer worms race and you watch. Click a name in the
  list to follow that worm (or step through them with left and right). With AUTO VIEW on, the button over the list,
  the game cuts to whatever's worth seeing: a worm picked out by an event, a finish, a change of leader, a comeback.

## Layout

- `src/sim/` is the race itself as plain maths, with no three.js: the track, how a worm moves, the computer
  worms, laps and places. It uses its own seeded random numbers, so a race replays exactly from its seed.
- `src/looks/` is what everything looks like: the worm model, the scenery, and a look for each thing in `src/sim/`.
- `src/sound/` is the noises and the music, all made up as they're needed; there are no sound files.
- `src/ui/` is the HUD, the menus, the online screens and the controls.
- `src/net/` is playing online: how browsers reach each other, rooms, and the messages that show guests the race.
- `src/play/` is a game being played: setting up a race, cups, the cameras, the spectator's director, the score screen
  and the medal ceremony. `game.js` there holds what's going on just now; `src/main.js` is the loop that turns it all.
- `vendor/` holds three.js r160, so the game depends on no other site.

### Adding to it

Events, items, mutations, the things left lying on the road and the states a worm can be in are each a table with one
entry apiece, and everything else (the debug switches, the odds, what online players are sent, the tests) follows
from the tables. An entry has two halves with the same key: what it does and what it looks and sounds like.

| To add | what it does | what it looks and sounds like |
| --- | --- | --- |
| a random event | `src/sim/events/` (a file for each sort) | `src/looks/events/` |
| an item | `src/sim/items/list.js` | a noise in `src/sound/items.js` |
| a mutation | `src/sim/genes/list.js` | `src/looks/genes.js` |
| something to leave on the road | `src/sim/things/list.js` | `src/looks/things.js` |
| something that can be the matter with a worm | `src/sim/states.js` | `src/looks/states.js` |

The comment at the top of each table says what can go in an entry. `src/sim/acts.js` has the things that can be done to a
worm (stun it, throw it, cut it in two, swap it with another) for any of them to use. New entries go on the end of a list,
because it's their places in it that are sent online, and `PROTO` in `src/net/room.js` goes up by one when a list grows, so that two
versions of the game never play each other. `node tools/rulestest.mjs` checks that every entry has both its halves
and runs every one of them.

## Items, events and music

- **Items** (`src/sim/items/`). Three rows of boxes sit across each track. A worm that touches one gets an item
  and uses it that instant: a Wormshroom (faster for a few seconds), a Squirmana Peel (left behind), a Pebble
  (thrown ahead, bounces off walls), a Homing Pebble (goes for the worm in front), a Squirm Star (faster, can't be
  stopped, bowls others over), Lightning (shrinks and slows everyone else), a Mole (goes for the leader), a Glue Pot
  (a puddle that slows whoever wades through), a Switcheroo (changes places with the worm in front) or a Spring
  (one great bound up the road), a Bubble (spares it the next bad thing) or a Giant Grub (huge for a while, and it
  flattens whoever it touches).
  Worms at the back get the better ones.
- **Random events** (`src/sim/events/`), switched on in the options: rain washes worms about and sometimes off
  the road; a heatwave bakes them, slowing them and killing some; a bird takes one worm for good (for the rest of
  a cup, or of an online room), and that player watches the nest from then on; a pair of legs walks across and
  flattens whoever is underfoot for five to ten seconds. Under a blood moon one worm turns into a
  were-wolf-worm and hunts the rest, biting them, until the curse lifts; the hand sticks a plaster on each victim.
  A tornado comes down the road and whirls worms off to somewhere else; an earthquake tips them over; a frost
  makes every lunge slide on; hail comes down on them, with a shadow to warn of each stone; and in a mix-up every
  worm goes the opposite way to where it's looking.
  The hand also pays calls on single worms: it cuts one in two with a kitchen knife (from then on there are two
  smaller worms: the front is still its player's, the back is the computer's; the points and money it had are split
  between them, and from then on each piece races and scores for itself; a half can be cut again into
  quarters, and those into eighths), presents one with a check for
  $30.00 (shown on the score screen, and it adds up), or brands one with a scarlet letter A (shown by its name).
  It can chain two worms together, carrying them
  to the same spot first if they're far apart: they can't get further apart than the chain allows, and must dance
  side by side at the end. All of these last through a cup. A syringe can splice its genes (twice as likely as most events; the bird is half as likely and the two birds a quarter, and both, with the worm
  whistle, get rarer as fewer worms are left;
  see below), or take what's needed to grow an evil clone of it: a tank of green is lowered onto the road, drains,
  and out breaks 'Evil' whoever, in the opposite colours, with the same mutations and none of the accessories, to race
  for itself from then on. When a worm is cut in two, what it was wearing is shared between the pieces.
  And once in a cup a masked stranger, Worm X, joins the race from behind
  the leader, goes straight past, and stays for the rest of it. (A worm can be on several chains, so chain gangs form. A bird that takes a
  chained worm takes everyone chained to it, and they're fed to the chicks in one go, and every bite from the were-wolf-worm adds another plaster.) And a monkey gathers up every worm, leader first, then throws the lot in
  the air to land where they may.
- **The hand.** A worm that falls off is lowered back onto the road by a giant hand, and one that bakes to death
  has a jug of water poured over it. How often events come is a slider in the options.
- **Wormbow Road** has no walls: a worm that goes over the edge falls and comes back in the middle of the road.
- **Music** (`src/sound/music.js`) is made up by the game from a seed and a style for each track, so there are no sound files.
  A song has an intro and then sections (A, A with more going on, B with new chords and a new tune, A again), played
  by a lead, a second voice in harmony, a bass line, chord stabs, an arpeggio and a drum kit with fills. Each track has
  its own band and feel. The last lap is faster and a semitone higher, and a player in the first three hears an extra
  layer. Music and sound each have a volume slider in the options. `node tools/musiccheck.mjs` prints what each song
  contains (`node tools/musiccheck.mjs race0` draws its tune too), since a test can't listen.

## Gene Splice

The hand injects one worm and it mutates; which mutation is settled when the event is chosen, and the screen says so
in green terminal type ("> MUTATION DETECTED: LONG"). Mutations (`src/sim/genes/`) all stack, last through a cup,
are copied to an evil clone and are kept by both pieces of a worm that's cut.

- **Long / Short**: a quarter longer or shorter. **Fat / Narrow**: a quarter fatter or thinner, the same length.
- **Legs**, of three sorts (a spider's, a person's, a horse's): five per cent faster for each.
- **Wings**: half as fast again through the air (off a spring, in a tornado). **Fin**: a quarter faster in the rain.
- **Poisonous**: the chick that eats it dies. With all three chicks dead, the bird only drops a worm in the nest, and
  it jumps back onto the road.
- **Spikes**: a chick that eats it brings it straight back up, unharmed.
- **Fur** and **Extra Head** are for show.

`tools/genetest.cjs` checks the numbers and the nest, and takes a picture of every mutation.

## The newer events, items and mutations

- **Events** (`src/sim/events/`): fog, wind, night, low gravity, a lawnmower that
  splits what it runs over, a sprinkler, roadworks, a sinkhole that stays, and a spell of everyone going the other way
  round (when it ends, each is put down where its progress says it is); a mole uprising, a chicken, an ant parade for whoever's last, a snail trailing glue, a frog with a long
  tongue, two birds one after the other, and a pace worm nobody may pass; and more calls from the hand: a fisherman's
  cast, a swap meet, a makeover, a tax audit, a knot, an adoption (a baby that trips other worms), a marriage (a chain,
  and points shared), and two worms fused into one. `tools/eventtest.cjs` runs each of them.
- **Items** (`src/sim/items/`): a compost heap, a salt shaker, a fishing hook, a leaf umbrella, a decoy worm, a magnet,
  a garden hose, a worm whistle, a shovel, a banana bunch, hot sauce, a mirror, hiccups, $1.50 and a mystery egg.
  `tools/itemtest.cjs` uses every item.
- **Mutations** (`src/sim/genes/`): twenty more, from gills to photosynthesis; the list in that file says what each does.

## The medal ceremony

A Grand Prix ends on a podium past the finish line (`src/play/ceremony.js`). The top three dance on it and each says a
few words, bronze first, typed out on screen to noises in that worm's own voice. Every worm has one loud personality
(`src/personas.js`: humble, timid, pompous, bubbly, dim, brooding, cocky, bitter; Worm X is mysterious) and a voice to go
with it, the same every time. An evil clone is a villain with its original's voice an octave down. A worm nobody has
written for yet gets a plain voice and plain lines, so a new kind of worm needs only an entry in that list. A medallist the bird ate attends as a ghost. A button
hurries a speech along. `tools/ceremonytest.cjs` plays a cup through and watches it.

## Online play

There is no game server: GitHub Pages only serves files. Players' browsers talk to each other directly
(Trystero over WebRTC, finding each other through public Nostr relays), the same way Goblin Stompin' Gus does.

- **The host's browser runs the race** and is the only one that decides anything. Guests send their controls
  thirty times a second and show the host's snapshots (twenty a second) a tenth of a second behind
  (`src/net/pack.js` makes them, `src/net/mirror.js` shows them). The camera is each player's own, so turning never waits on the network.
- **Rooms** (`src/net/room.js`) have a four-letter code. A browser can bring up to four split-screen players,
  and a room holds eight racers; computer worms take the rest. A guest who leaves mid-race is taken over by
  the computer. If the host leaves, the room ends.
- **Open games** are listed without a server: every browser on the online screen, and every host whose room
  isn't private, joins one shared room where hosts advertise every three seconds.
- **No relay fallback.** Two players whose routers both refuse direct connections can't play together.
  `TURN` in `src/net/transport.js` is the hook for adding a relay.
- A host's tab in the background keeps the race going through a timer in a small worker.
- Add `?net=local` to the address to link tabs of one browser instead of going over the internet.

## Checking a change

```bash
node tools/simstats.mjs 200   # runs 200 races per pressing style; nothing should beat four presses a second, roughly forwards
node tools/simstats.mjs 100 7 events   # the same on track 7 (Wormbow Road) with random events on

node tools/rulestest.mjs       # rules that are easy to break: bubbles, birds, cuts, Reverse, what a guest's picture is told
node tools/trackcheck.mjs      # each track's length and tightest bend; a bend tighter than the road is wide folds over itself
```

`tools/fxtest.cjs` takes screenshots of the second cup's tracks, each random event and the nest.

`tools/carrytest.cjs` runs the first two races of a cup and checks that a split worm, its money and its scarlet
letter carry over.

`tools/spectest.cjs` starts a race in Spectator Mode and checks the list, the AUTO VIEW button and the cuts.

`tools/chaintest.cjs` chains two worms in a cup and checks they stay chained into the next race;
`node tools/chainstats.mjs` measures how well chains hold over a dozen races.

`tools/mutanttest.cjs` checks the evil clone, the Long mutation and the sharing-out of accessories.

`tools/xtest.cjs` checks Worm X, the monkey's entrance and a bird taking a chained pair.

`tools/menutest.cjs` goes round the screens after a race and checks what's left over from it: changing track, a
controller unplugged mid-turn, the picture's memory, who drives a fused worm.

`tools/nettest.cjs` plays a whole online race between two tabs of a headless browser (host, join from the
open games list, race, results, back to the lobby, host leaves) and says what passed.

`tools/playtest.cjs` opens the game in a headless browser (needs Playwright), walks the menus, plays a little by
keyboard and by touch, and saves screenshots of every screen, track and split-screen layout.
The numbers that set how a worm moves are `TUNE` in `src/sim/worm.js`.
