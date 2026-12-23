// Who each worm is, for when it gets to speak (play/ceremony.js): every worm has one loud, simple personality and a
// voice of its own, and they're the same every time.
import { CHARS } from './characters.js';

// Each worm's character, by its number: what sort it is, how it sounds (wave, pitch in Hz, how far the pitch
// wanders from letter to letter, how the pitch moves within a letter, letters a second), and what it says for
// gold, silver and bronze (it picks one of each pair).
const PERSONAS = [
  { // Worm: humble
    sort: 'humble', voice: { wave: 'triangle', pitch: 330, spread: 0.18, slide: 1, rate: 22 },
    says: [["Oh gosh. I really don't deserve this. Everyone else squirmed so much better than me.", "Me? First? No, no. Give it to one of the others. Any of the others. Please."],
      ["Second is plenty. Second is honestly more than I'm comfortable with.", "I just want to thank the road for being there. I did nothing. The road did everything."],
      ["Third! That's still a medal. I'd have been happy with a firm handshake.", "I'm sorry to take up room on the podium. I'll be quick. Thank you. Sorry."]] },
  { // Green Worm: timid
    sort: 'timid', voice: { wave: 'triangle', pitch: 430, spread: 0.3, slide: 1.12, rate: 26 },
    says: [["I w-won? Is that allowed? Is somebody going to be angry? I don't like it up here.", "F-first place. Oh no. Now they'll all be looking at me. Please stop looking at me."],
      ["S-second is good. Nobody chases second. Right? Nobody chases second?", "I kept my eyes shut the whole way. It was the only way I could do it."],
      ["Third. Low to the ground. Safe. Can I get down now? It's very high.", "I saw a bird. Did anyone else see the bird? I think it saw me too."]] },
  { // Wormst: pompous
    sort: 'pompous', voice: { wave: 'square', pitch: 150, spread: 0.1, slide: 0.94, rate: 15 },
    says: [["Naturally. One does not wear a hat like this and come second. You may applaud. Briefly.", "Victory, as foreseen. I shall have this medal melted down into a slightly larger hat."],
      ["Second? I shall be writing a very long letter to the committee. On thick paper.", "Silver. How provincial. I suppose it will do for the servants' quarters."],
      ["Bronze. Bronze! In my family we do not even have bronze doorknobs.", "Third. Clearly the course was laid out by someone with no breeding whatsoever."]] },
  { // Squirmt: bubbly
    sort: 'bubbly', voice: { wave: 'sine', pitch: 640, spread: 0.25, slide: 1.25, rate: 30 },
    says: [["OH MY GOSH! I won! I won I won I won! This is the best day since yesterday!", "Eeeee! It's so shiny! It matches my bow! Everything is amazing and so am I!"],
      ["Second! That's like first, but with a friend in front! Yay, friends!", "Silver is totally my colour! I mean, every colour is my colour, but still!"],
      ["Third! Three is my favourite number! After one and two! Yaaay!", "A medal! For me! I'm going to name it Sparkle and take it everywhere!"]] },
  { // Flopple: stupid
    sort: 'dim', voice: { wave: 'sawtooth', pitch: 105, spread: 0.35, slide: 0.8, rate: 11 },
    says: [["I win? ... What was I doing? ... Is this the bus stop?", "Uhhh. I pressed the button. Then there was a line. Now I'm tall."],
      ["Second. That's the one after... the other one. I like the shiny rock.", "I got lost. Then I got more lost. Then they gave me this. Is it food?"],
      ["Three. I can count to that. One... three. Yeah.", "Duhhh. I thought we were going the other way. Was there another way?"]] },
  { // Wyrm: brooding
    sort: 'brooding', voice: { wave: 'sawtooth', pitch: 190, spread: 0.12, slide: 0.7, rate: 13 },
    says: [["I won. And yet the void remains. A medal is only a small, cold moon.", "Victory. It tastes of ash. Everything tastes of ash. It may be the road."],
      ["Second. As it was written in the ancient soil. As it shall ever be.", "Silver. The colour of the rain that falls only on me."],
      ["Third. I have been deeper underground than this, and felt more.", "Bronze. Darkness would have suited me better. Do you have it in black?"]] },
  { // Morm: cocky
    sort: 'cocky', voice: { wave: 'square', pitch: 265, spread: 0.2, slide: 1.06, rate: 27 },
    says: [["Was there ever any doubt? Look at me. LOOK at me. That's what a winner looks like.", "Too easy. I wasn't even trying. I did the last lap asleep. Next!"],
      ["Second? I LET them win. It's called being generous. Look it up.", "Silver's only because I stopped to admire my moustache. Worth it."],
      ["Third, and I still looked the best doing it. Ask anyone. Ask me.", "Bronze? The other two cheated. I'm basically first. Write that down."]] },
  { // Green Morm: bitter
    sort: 'bitter', voice: { wave: 'square', pitch: 175, spread: 0.15, slide: 1.3, rate: 19 },
    says: [["First. FINALLY. Did you see that, Morm? DID YOU? Who's the green one now?", "I won. I'd like to thank nobody. Nobody helped. Nobody ever helps."],
      ["Second. Of course. Always second. Second moustache, second billing, second place.", "It was rigged. The road was rigged. The line was rigged. I've got a list."],
      ["Third. Great. Put it with all the other things I didn't want.", "Bronze. I'm not angry. This is just how my face goes. I'm FINE."]] },
  { // Worm X: mysterious
    sort: 'mysterious', voice: { wave: 'sine', pitch: 235, spread: 0.06, slide: 0.97, rate: 12 },
    says: [["... You wonder who I am. ... Keep wondering. ... The medal knows.", "I was never here. ... You saw nothing. ... I will take the gold with me."],
      ["Silver. ... It is enough. ... A worm I once knew would have been proud. ... I can say no more.", "... I did not come here to win. ... I came to watch over someone. ... Do not ask who."],
      ["Third. ... By choice. ... Everything I do is by choice. ... Farewell.", "... Behind this mask is another mask. ... Behind that, bronze."]] },
];
// A worm nobody's written for yet says something plain, in a plain voice.
const PLAIN = { sort: 'plain', voice: { wave: 'triangle', pitch: 280, spread: 0.2, slide: 1, rate: 20 },
  says: [["I won. That's nice.", "First place. Good."], ["Second. Not bad.", "Silver. Fine by me."], ["Third. I'll take it.", "Bronze. Lovely."]] };
// An evil clone is a villain whoever it was cloned from: its original's voice, an octave down and with an edge on it.
const EVIL = [["FOOLS! The original {name} was weak. I am {name} PERFECTED. Today the podium. Tomorrow, the whole garden!", "Mwa ha ha! Grown in a tank for this one moment! Kneel before Evil {name}!"],
  ["Second?! The tank must have been faulty. No matter. There will be more tanks. So many tanks.", "Silver... for now. Enjoy your gold while you can. I know where you sleep. It's in the dirt."],
  ["Third. A setback. Every great villain has a setback. It's in the third act that I get you.", "Bronze?! Curse you, {name}! Curse the both of us!"]];

export function personaOf(w) {
  const base = PERSONAS[w.char] || PLAIN;
  if (!w.evil) return base;
  return { sort: 'evil', voice: { ...base.voice, wave: 'sawtooth', pitch: base.voice.pitch * 0.5, slide: 0.85, rate: 17, growl: true }, says: EVIL };
}

// One more sentence, about the state the worm has ended the cup in. (The first that fits.)
function aside(w) {
  if (w.gone) return "I'm dead, by the way. A bird ate me. Boo.";
  if (w.cuts) return 'And I did it with ' + (w.cuts === 1 ? 'half' : 'a fraction of') + ' a body.';
  if (w.wed >= 0) return "And thank you to my spouse. We met during the race.";
  if (w.chained) return "And thank you to whoever's on the other end of this chain. I had no say in it.";
  if (w.money) return 'I also have $' + w.money.toFixed(2) + ', which is nice.';
  if (w.scarlet) return 'Please stop looking at the letter.';
  if (w.mut && w.mut.some((n) => n)) return "I'd also like to thank my new genes. All of them.";
  if (w.patch) return 'It only hurts when I squirm.';
  return '';
}
export function speechFor(w, place, pick = Math.random()) {
  const p = personaOf(w), pair = p.says[place] || p.says[2], line = pair[Math.floor(pick * pair.length) % pair.length].replace(/\{name\}/g, CHARS[w.char] ? CHARS[w.char].name : 'worm');
  const more = aside(w);
  return more ? line + ' ' + more : line;
}
