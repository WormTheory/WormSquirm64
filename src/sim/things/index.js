// Things on the road: what items, events and worms leave there, lying about, flying along or following someone.
// race.things holds them all (acts.js, leave, puts them there), and what each sort does is in list.js.
import LIST from './list.js';
import { GENE } from '../genes/index.js';
import { locate, pointAt } from '../track.js';
import { onRoad, did } from '../acts.js';

export const THINGS = LIST.map((d) => d.key);
export const THING = Object.fromEntries(LIST.map((d) => [d.key, d]));

// Puts something back inside the walls (a metre outside the road's edges, where the kerbs end) if it's gone over them, or through them.
function keepIn({ track }, t, wide = 0.6) {
  const lim = track.hw + 1 - wide, l = locate(track, t.x, t.z, -1);
  if (Math.abs(l.lat) > lim) { const p = pointAt(track, l.s, Math.sign(l.lat) * lim); t.x = p.x; t.z = p.z; }
}

export function stepThings(race, dt) {
  const list = race.things, live = race.worms.filter(onRoad);
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i], def = t && THING[t.type];
    if (!def) continue;
    t.life -= dt; t.grace -= dt;
    let gone = !!def.step && def.step(race, t, dt, live) === true;
    // (Anything can be dropped too near the edge, or past it; and what lies flat can be sent skidding there.)
    if (!t.kept || (def.low && (t.vx || t.vz))) { t.kept = true; keepIn(race, t, def.wide); }
    if (!gone && def.touch) for (const w of live) {
      // (Whoever left it there has a moment to get clear of it.)
      if ((w.idx === t.owner && t.grace > 0) || (def.touches && !def.touches(t, w)) || (def.ghostly && w.star > 0) || !onRoad(w)) continue;
      if ((w.x - t.x) ** 2 + (w.z - t.z) ** 2 >= def.reach ** 2) continue;
      if (def.low && w.mut[GENE.helium]) continue; // (floating over it)
      // (A third eye saw it coming: it goes by.)
      if (def.thrown && w.mut[GENE.third]) { if (t.missed !== w.idx) { t.missed = w.idx; did(race, w, 'third'); } continue; }
      // (A trunk catches it, and flings it on up the road.)
      if (def.light && w.mut[GENE.trunk]) { const l = locate(race.track, w.x, w.z, w.hint); Object.assign(t, { owner: w.idx, grace: 1.5, target: -1, vx: l.tx * 17, vz: l.tz * 17, x: w.x + l.tx, z: w.z + l.tz }); if (t.type === 'homing') t.type = 'pebble'; did(race, w, 'trunk'); break; }
      // (A mirror sends it back where it came from.)
      const from = race.worms[t.owner];
      if (w.mirror > 0 && def.thrown && from && !from.out) {
        w.mirror = 0;
        Object.assign(t, { target: t.owner, owner: w.idx, grace: 0.6, vx: -t.vx, vz: -t.vz, life: Math.max(t.life, 6) });
        if (t.type === 'pebble') t.type = 'homing';
        race.events.push({ type: 'pop', idx: w.idx });
        break;
      }
      if (def.touch(race, t, w) === true) { gone = true; break; }
    }
    if (gone || t.life <= 0) { const at = list.indexOf(t); if (at >= 0) list.splice(at, 1); }
  }
}
