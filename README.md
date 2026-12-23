# Worm Squirm 64

A kart racer without the karts. You are a worm. Every button does something; none of them does it well.

What's here so far: eight tracks in two cups (the Wormroom Cup and the Squirm Cup) and an Ultimate Grand Prix of all eight, eight worms, Grand Prix and
VS Race, computer worms filling the empty places, items, random events, music, split screen for up to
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
  `build.js` has the shapes and paint it's all made with; animals are in `beasts.js`, vehicles and signs in
  `vehicles.js`, hats in `hats.js`, and things laid along the road in `roadway.js`.
- `src/sound/` is the noises and the music, all made up as they're needed; there are no sound files. Noises that more
  than one thing uses are in `noises.js`.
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
| a mutation | `src/sim/genes/list.js`, and `deeds.js` beside it if it does something | `src/looks/genes/`, and any noise in `src/sound/genes.js` |
| something to leave on the road | `src/sim/things/list.js` | `src/looks/things/` |
| something that can be the matter with a worm | `src/sim/states.js` | `src/looks/states.js` |

The comment at the top of each table says what can go in an entry. `src/sim/acts.js` has the things that can be done to a
worm (stun it, throw it, cut it in two, swap it with another) for any of them to use. New entries go on the end of a list,
because it's their places in it that are sent online, and `PROTO` in `src/net/room.js` goes up by one when a list grows, so that two
versions of the game never play each other.

Two files never need each other, even by way of a third: which of them was ready first would come down to luck. Events, items
and things on the road use `acts.js`, and it knows nothing of them. Items know about events, and not the other way about (an
event that hands out an item leaves the worm a present, `w.gift`, which it unwraps a moment later).

`node tools/rulestest.mjs` checks all that, and that every entry has both its halves, and runs every one of them;
`node tools/deedstest.mjs` checks that each does what it's there to do; and `tools/gallery.cjs` photographs them all, to be
looked at.

## Items, events and mutations

There are 54 items, 84 random events and 66 mutations. Each is an entry in a table, with a line or two beside it saying what
it does (see "Adding to it" above). This is how they fit together, and what there is.

### Items

Three rows of boxes sit across each track. A worm that touches one gets an item and uses it that instant. Worms at the back
get the better ones, and one that would be no use just then doesn't come up.

| what it does | items |
| --- | --- |
| gets the worm along | Wormshroom, Spring, Shovel, Hot Sauce, Squirm Star, Jetpack, Pogo Stick, Wind-Up Key, Surfboard, Plunger, Dice, Cup of Tea, Portable Holes, Trampoline |
| is left behind for the rest | Squirmana Peel, Banana Bunch, Glue Pot, Compost Heap, Salt Shaker, Decoy Worm, Whoopee Cushion |
| goes after somebody | Pebble, Homing Pebble, Mole, Garden Hose, Worm Whistle, Boomerang, Bowling Ball |
| happens to whoever's just in front | Switcheroo, Fishing Hook, Garden Shears, Rag Doll, Anchor |
| happens to whoever's leading | Remote Control, Magnifying Glass |
| happens to everyone else, or everyone near | Lightning, Hiccups, Karaoke Machine, Firework, Alarm Clock, Vacuum Cleaner, Hot Potato, Presents |
| looks after the worm itself, or is a gamble | Bubble, Giant Grub, Leaf Umbrella, Mirror, Cardboard Box, Insurance, Mystery Pill, $1.50 |
| is good for more items | Magnet, Mystery Egg, Pinata |

### Random events

They can be switched off in the options, where a slider says how often they come. One is settled on a moment before it starts, along
with whoever it's coming for, so that anyone only watching can be looking at the right worm.

| file in `src/sim/events/` | events |
| --- | --- |
| `sky.js`: weather, and what comes down | Rain, Heatwave, Tornado, Frost, Hail, Fog, Night, Low Gravity, Wind, Thunderstorm, Meteor, Raining Hats, Balloons, Disco, Four Seasons |
| `hand.js`: the giant hand calls on one worm | Split, Check for $30.00, Scarlet Letter, Evil Clone, Gene Splice, Fisherman, Swap Meet, Makeover, Tax Audit, Knot, Adoption, Fused, Shell Game, Crossed Wires, Arrest, Claw Machine, Metamorphosis, Bath Time, Hat Trick |
| `pairs.js`: or on two | Chain, Marriage, Divorce |
| `beasts.js`: animals | Bird, Two Birds, Monkey Madness, Mole Uprising, Chicken, Ant Parade, Snail, Frog, Cat's Paw, Shark, Fetch, Bees |
| `road.js`: the road itself | Earthquake, Lawnmower, Sprinkler, Roadworks, Sinkhole, Reverse, Snowball, Red Light, Level Crossing, Conveyor Belts, Snakes and Ladders, Toll Booth, Plughole, Spilled Cash |
| `strangers.js`: people passing through | Feet, Blood Moon, Worm X, Pace Worm, Flying Saucer, Seance, Clown Car, Worm Bus, Coronation, On Strike |
| `picture.js`: the game itself | Mix-Up, Identity Crisis, One-Armed Bandit, Rubber Banding, Rewind, Fast Forward, Upside Down, Commercial Break, Budget Cuts, Cartridge Tilt, Helpful Tip |

All of them are equally likely but these: Gene Splice comes up about every other race, and the bird half as often as the rest
(two birds a quarter). The bird, and whatever else brings it, gets rarer as fewer worms are left.

Some of it lasts through a cup (`src/sim/carry.js`):

- A worm the **bird** takes is gone for good, and its player watches the nest from then on. (For the rest of an online room, too.)
- A worm that's **split** is two smaller worms: the front is still its player's, the back is the computer's. The points and money
  it had, and whatever it was wearing, are shared between them, and from then on each piece races and scores for itself. A half
  can be cut again into quarters, and those into eighths.
- Worms on a **chain** can't get further apart than it allows, and dance side by side at the end. A worm can be on several, so
  chain gangs form; a bird that takes one of them takes the lot. A **marriage** is a chain, and shares the points as well.
- An **evil clone** has the same mutations, the opposite colours and none of the accessories. **Worm X** turns up once in a cup, from
  behind the leader, and stays for the rest of it.
- **Mutations**, money, the scarlet letter and every plaster stay on.

A worm that falls off is lowered back onto the road by the hand, and one that bakes to death has a jug of water poured over it.
**Wormbow Road** has no walls: a worm that goes over the edge falls, and comes back in the middle of the road.

### Mutations

Gene Splice injects one worm and it mutates; which mutation is settled when the event is chosen, and the screen says so in green
terminal type ("> MUTATION DETECTED: LONG"). A mystery pill, a cocoon or a radioactive worm will do it as well. Mutations
(`src/sim/genes/`) all stack, are copied to an evil clone, and are kept by both pieces of a worm that's cut.

- **The shape of it:** Long, Short, Fat, Narrow (a quarter either way), Square, Giraffe, Back to Front, Extra Head, Fur, Eyes, Tiny Arms, Glow.
- **How it moves:** three sorts of Legs, Hooves, Wings, Fin, Gills, Springy, Sticky, Wheels, Accordion, Propeller, Helium, Lead, Gas, Sleepy, Photosynthesis, Candle, Lantern.
- **What it does to the others:** Tail Stinger, Antlers, Tentacles, Loud, Electric, Stink, Puffer, Vampire, Radioactive, Light Fingers, Boxing Gloves, Peacock, Frosty, Golden, Mushrooms, Moustache, Trunk.
- **What the others can't do to it:** Shell, Thick Skin, Rubber, Regeneration, Camouflage, Invisible, Third Eye, Mirror Scales, Detachable Tail, Jelly, Big Brain, and (as far as the bird's concerned) Poisonous, Spikes and Beak.
- **More trouble than they're worth:** Glass, Magnetic, Unstable. **And** a Parrot, who says every item again.

## Music

It's made up by the game from a seed and a style for each track (`src/sound/music.js`), so there are no sound files. A song has
an intro and then sections (A, A with more going on, B with new chords and a new tune, A again), played by a lead, a second
voice in harmony, a bass line, chord stabs, an arpeggio and a drum kit with fills. Each track has its own band and feel. The last
lap is faster and a semitone higher, and a player in the first three hears an extra layer. Music and sound each have a volume
slider in the options. `node tools/musiccheck.mjs` prints what each song contains (`node tools/musiccheck.mjs race0` draws
its tune too), since a test can't listen.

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

These run in Node, on the race alone, and take seconds:

```bash
node tools/rulestest.mjs       # every event, item and mutation has both its halves and runs, no two files need each other; and the rules that are easy to break
node tools/deedstest.mjs       # what each of the newer ones does (add events, items or genes for just those)
node tools/trackcheck.mjs      # each track's length and tightest bend; a bend tighter than the road is wide folds over itself
node tools/musiccheck.mjs      # every note of every song has a pitch, a length and a volume
node tools/chainstats.mjs      # how well chains hold over a dozen races
node tools/simstats.mjs 40 0 events  # 40 races per pressing style on the first track, with events; nothing should beat four presses a second, roughly forwards
```

`tools/bench.mjs` is what the first two set their races up with.

These play the game in a headless browser (they need Playwright), given its address and a folder for the screenshots they take:

| `tools/…` | what it goes through |
| --- | --- |
| `playtest.cjs` | the menus, a little play by keyboard and by touch, every track and every split-screen layout |
| `menutest.cjs` | the screens after a race, and what's left over from it: changing track, a controller unplugged mid-turn, the picture's memory; and who has random events |
| `eventtest.cjs` | every random event from start to finish, what each leaves behind, and the memory they use (`1/2` or `2/2` for half of them) |
| `itemtest.cjs`, `genetest.cjs` | every item and every mutation, and what each does to the picture |
| `carrytest.cjs`, `mutanttest.cjs` | what lasts through a cup: a worm cut in two, its money, its scarlet letter, its mutations, an evil clone |
| `chaintest.cjs`, `xtest.cjs` | worms chained together; Worm X, the monkey, and a bird that takes a chained pair |
| `spectest.cjs` | Spectator Mode: the list, the AUTO VIEW button and the cuts |
| `ceremonytest.cjs` | the medal ceremony, with worms eaten, cut up and married |
| `nettest.cjs` | a whole online race between two tabs, from opening a room to the host leaving (it needs only the folder, and loads the game file by file as the web site does) |
| `fxtest.cjs` | pictures of the second cup's tracks, the older events and the nest |
| `gallery.cjs` | pictures of any event, item, mutation or state by name, from the player's seat and from the roadside, on any course (`COURSE=7` before the command for the eighth) |

They all start with random events switched off (`noevents.cjs`), so the only ones they meet are the ones they set off.

The numbers that set how a worm moves are `TUNE` in `src/sim/worm.js`.
