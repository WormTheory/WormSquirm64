// The end of a race: places, points and money on the score screen, and after a cup the medals.
import { bodyOf } from '../sim/race.js';
import { TRACKS, POINTS } from '../sim/track.js';
import { isPiece, isSpare } from '../sim/worm.js';
import { keyOf } from '../sim/carry.js';
import { charOf, hex } from '../characters.js';
import { ORD, fmtTime, FRACTION } from '../ui/hud.js';
import { playSong } from '../sound/music.js';
import { game, mine } from './game.js';
import { menus, hudLayer } from './screen.js';
import { toTitle } from './stage.js';
import { startRace, online } from './session.js';
import { Ceremony } from './ceremony.js';

// Points are kept for each worm on its own, and a piece cut off a worm is a worm on its own: when the knife falls the
// points so far are split down the middle, as the money is, and from then on each piece earns for itself.
const score = (w) => +(game.session.points[keyOf(w)] || 0).toFixed(2);

// What each worm earns from a race, by its number. (draw: the bird ate everybody who was playing, so nobody earns anything.)
function earnings(race, draw) {
  const got = {};
  race.order.forEach((w, i) => { got[w.idx] = w.out || draw ? 0 : POINTS[i] || 0; });
  // (A worm that's part of another gets what that one gets; a married couple put theirs together and halve it.)
  for (const w of race.worms) if (w.fusedTo >= 0) got[w.idx] = got[bodyOf(race, w.idx)] || 0;
  for (const w of race.worms) if (w.wed > w.idx && race.worms[w.wed]) got[w.idx] = got[w.wed] = (got[w.idx] + got[w.wed]) / 2;
  return got;
}

// A worm on the score screen: its colour, a scarlet letter if it wears one, which piece it is if it's been cut, and its money.
function label(w) {
  const part = w.cuts > 1 ? FRACTION[w.cuts] + ' of ' : isPiece(w) ? (isSpare(w) ? 'Back of ' : 'Front of ') : '';
  return `<i class="dot" style="background:${hex(charOf(w).color)}"></i> ${w.scarlet ? '<b class="scarlet">A</b> ' : ''}${part}${charOf(w).name}${w.money ? ` <b class="money">&#36;${w.money.toFixed(2)}</b>` : ''}`;
}
const table = (rows) => `<table class="t">${rows.map(([w, ...cells]) => `<tr class="${mine(w.idx) ? 'me' : ''}">${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

export function showResults() {
  const { stage: { race, trackIdx }, session, net, carry } = game, gp = session && session.mode === 'gp';
  const humans = race.worms.filter((w) => w.human), draw = humans.length > 0 && humans.every((w) => w.out), earned = earnings(race, draw);
  carry.note(race);
  if (gp) for (const w of race.worms) session.points[keyOf(w)] = (session.points[keyOf(w)] || 0) + earned[w.idx];
  const fate = (w) => (w.fusedTo >= 0 ? 'part of ' + charOf(race.worms[bodyOf(race, w.idx)]).name : w.out ? 'eaten by a bird' : w.finished ? fmtTime(w.finishTime) : 'still squirming');
  const html = `<div class="head">${draw ? 'DRAW' : TRACKS[trackIdx].name.toUpperCase()}</div>${draw ? '<div class="help">Everybody playing was eaten.</div>' : ''}`
    + table(race.order.map((w, i) => [w, w.out || draw ? '' : i + 1 + ORD[i], label(w), fate(w), ...(gp ? ['+' + +earned[w.idx].toFixed(2), score(w)] : [])]));
  playSong('results');
  const quit = { label: 'QUIT', fn: toTitle }, leave = { label: 'LEAVE GAME', fn: () => online.leave() };
  if (net) {
    if (draw) carry.revive(); // (or the room's next race would start with nobody in it)
    if (net.room.isHost) menus.dialog(html, [{ label: 'BACK TO LOBBY', fn: () => net.room.toLobby() }, leave]);
    else menus.dialog(html + '<div class="help">Waiting for the host.</div>', [leave]);
  } else if (!gp) {
    menus.dialog(html, [{ label: 'RACE AGAIN', fn: () => startRace(trackIdx) }, { label: 'CHANGE TRACK', fn: () => { menus.session.track = trackIdx; menus.session.again = true; menus.trackSel(); } }, quit]);
  } else if (session.round < session.cup.tracks.length - 1 && !draw) { // (a draw ends the cup: there's nobody left to race the rest)
    menus.dialog(html, [{ label: 'NEXT RACE', fn: () => { session.round++; startRace(session.cup.tracks[session.round]); } }, quit]);
  } else menus.dialog(html, [{ label: 'MEDAL CEREMONY', fn: medals }]);
}

// First the top three get their medals and say their piece; then the final table. (One line for each worm, and each piece
// of a cut worm is a worm.)
function medals() {
  const { stage: { race, scene, views }, session } = game;
  const final = race.worms.map((w) => ({ ...w, gone: w.out && !(w.fusedTo >= 0) })).sort((a, b) => score(b) - score(a)); // (gone: eaten. One that's part of another isn't.)
  const done = () => {
    game.phase = 'after-ceremony';
    menus.dialog(`<div class="head">${session.cup.name.toUpperCase()}</div>${table(final.map((w, i) => [w, i + 1 + ORD[i], label(w), `${score(w)} pts${w.gone ? ' (eaten)' : ''}`]))}`, [{ label: 'MAIN MENU', fn: toTitle }]);
  };
  menus.hide();
  game.phase = 'ceremony';
  game.ceremony = new Ceremony({ scene, race, views, layer: hudLayer, cup: session.cup.name, done, top: final.slice(0, 3).map((f) => ({ w: race.worms[f.idx], gone: f.gone, chained: f.chains.length > 0, money: f.money, scarlet: f.scarlet })) });
}
