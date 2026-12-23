// Things on the road: what items, events and worms leave there, lying about, flying along or following someone.
// race.things holds them all (acts.js, leave, puts them there), and what each sort does is in list.js.
import LIST from './list.js';
import { onRoad } from '../acts.js';

export const THINGS = LIST.map((d) => d.key);
export const THING = Object.fromEntries(LIST.map((d) => [d.key, d]));

export function stepThings(race, dt) {
  const list = race.things, live = race.worms.filter(onRoad);
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i], def = t && THING[t.type];
    if (!def) continue;
    t.life -= dt; t.grace -= dt;
    let gone = !!def.step && def.step(race, t, dt, live) === true;
    if (!gone && def.touch) for (const w of live) {
      // (Whoever left it there has a moment to get clear of it.)
      if ((w.idx === t.owner && t.grace > 0) || (def.touches && !def.touches(t, w)) || (def.ghostly && w.star > 0) || !onRoad(w)) continue;
      if ((w.x - t.x) ** 2 + (w.z - t.z) ** 2 >= def.reach ** 2) continue;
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
