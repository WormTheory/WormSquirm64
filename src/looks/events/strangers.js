// The look and sound of whoever turns up. (index.js says what each part of an entry is for.)
import { charOf } from '../../characters.js';
import { lam, lit, model, part, BLACK, BALL, BOX, CONE, TUBE } from '../build.js';
import { makeGhost } from '../beasts.js';
import { makeBus, makeClownCar, makeSaucer } from '../vehicles.js';
import { beam, spook, parp, brakes, honk, ding, hiss, tada } from '../../sound/noises.js';

// A trouser leg and a shoe, tall enough that the top is out of sight.
const makeLeg = () => {
  const g = model((g) => {
    part(g, BOX, lam(0x3050a0), 0, 301.7, 0, 2.6, 600, 2.6); part(g, BOX, lam(0x5a3418), 0, 1.06, 1.2, 3.2, 1.4, 6);
    // (The sole sits just clear of the road, and the shoe just clear of the sole: faces lying in the same plane flicker.)
    part(g, BOX, lam(0x201810), 0, 0.2, 1.2, 3.4, 0.3, 6.2);
  });
  g.scale.setScalar(1.5); // (big enough that the shoe covers what it flattens)
  return g;
};
// The pace worm: white, slow, with a light on its head that it's very proud of.
const makePacer = () => model((g) => {
  for (let i = 0; i < 7; i++) part(g, BALL, lam(i % 2 ? 0xe8e8e8 : 0xf8f8f8), 0, 0.46, -i * 0.5, 0.46 - i * 0.02);
  for (const s of [-1, 1]) { part(g, BALL, lam(0xffffff), s * 0.18, 0.66, 0.34, 0.14); part(g, BALL, BLACK, s * 0.19, 0.69, 0.45, 0.07); }
  part(g, BOX, lam(0x2a2e38), 0, 0.5, -1, 0.95, 0.12, 0.5);
  return { lamp: part(g, BOX, lit(0xff9010), 0, 1.05, 0, 0.36, 0.26, 0.36) };
});

export default {
  stomp: { sting: [196, 147, 98], draw(v, ev) {
    const { steps } = ev.stomp, t = ev.t, first = steps[0], end = steps[steps.length - 1];
    if (steps.length < 2) return;
    const dx = end.x - first.x, dz = end.z - first.z, dl = Math.hypot(dx, dz) || 1;
    for (const k of [0, 1]) {
      // Each foot stands where it last came down, and swings to its next place while the other is planted.
      const g = v.get('leg', makeLeg), mine = steps.filter((_, i) => i % 2 === k);
      let from = { x: mine[0].x - (dx / dl) * 6, z: mine[0].z - (dz / dl) * 6, t: mine[0].t - 0.75 }, to = mine[0];
      for (let i = 0; i < mine.length; i++) if (t >= mine[i].t) { from = mine[i]; to = mine[i + 1] || mine[i]; }
      const start = Math.max(from.t, to.t - 0.75), f = to === from ? 1 : Math.max(0, Math.min(1, (t - start) / Math.max(0.01, to.t - start)));
      g.position.set(from.x + (to.x - from.x) * f, Math.sin(Math.PI * f) * 7 * (to === from ? 0 : 1), from.z + (to.z - from.z) * f);
      // They arrive by dropping out of the sky onto their first footfalls, and leave by jumping back up into it.
      const up = end.t + 0.45;
      if (t < mine[0].t) g.position.set(mine[0].x, 80 * (1 - t / mine[0].t) ** 2, mine[0].z); else if (t > up) g.position.y += 110 * (t - up) ** 2;
      g.rotation.y = Math.atan2(dx, dz);
    }
  } },
  moon: { tint: 0x6a0810, deep: 0.9, wash: 'rgba(170,0,10,.3)', moon: true, glance: (v, cam, out) => v.moonAt(cam, out), sting: [220, 208, 147, 139] }, // (it turns the sky nearly all the way red)
  wormx: { sting: [196, 233, 196, 294] },
  pace: { sting: [523, 523, 392], draw(v, ev) { const m = v.get('pacer', makePacer), [x, z, yaw] = ev.data; m.position.set(x, 0, z); m.rotation.y = yaw; m.userData.lamp.visible = Math.floor(v.time * 5) % 2 === 0; } },
  ufo: { tint: 0x103828, deep: 0.7, sting: beam, cues: { beam }, draw(v, ev) {
    const [x, z, high, on] = ev.data, m = v.get('saucer', makeSaucer), { top, lamps, beam: ray } = m.userData, sway = 0.25 * Math.sin(v.time * 2.3);
    m.position.set(x, high + sway, z); top.rotation.set(0.07 * Math.sin(v.time * 1.7), v.time * 1.8, 0.07 * Math.cos(v.time * 1.9)); lamps.forEach((l, k) => { l.material.color.setHex([0xff4040, 0xffe040, 0x40ff60, 0x40a0ff][(k + Math.floor(v.time * 8)) % 4]); });
    ray.visible = on > 0; ray.scale.set(1, high + sway, 1); ray.position.y = -(high + sway) / 2; ray.material.opacity = 0.32 + 0.14 * Math.sin(v.time * 26);
  } },
  seance: { tint: 0x141028, deep: 0.9, dark: true, wash: 'rgba(40,20,90,.22)', sting: spook, cues: { boo: spook }, draw(v, ev, race) {
    for (const g of ev.ghosts || []) {
      const w = race.worms[g.idx];
      if (!w) continue;
      const m = v.get('ghost ' + g.idx, () => makeGhost(charOf(w).color)), in_ = Math.min(1, ev.t / 1.2, Math.max(0, (ev.len - ev.t) / 0.8));
      m.position.set(g.x, 1.9 + 0.35 * Math.sin(v.time * 2.6 + g.idx) - 4 * (1 - in_), g.z); v.face(m);
      m.userData.body.forEach((b, i) => { b.position.x = 0.13 * i * Math.sin(v.time * 5 - i * 0.8); });
    }
  } },
  clowns: { sting: [392, 494, 587, 494, 392, 494, 587, 494], cues: { parp: { noise: parp, show: (v, w) => v.spray(w.x, 1, w.z, [0xf03828, 0xf8d828, 0x3070e8, 0x40c850], { n: 18, speed: 5, up: 7 }) }, brakes, honk }, draw(v, ev) {
    const [x, z, yaw] = ev.data, m = v.get('clown car', makeClownCar); m.position.set(x, 0.1 * Math.abs(Math.sin(v.time * 15)), z); m.rotation.set(0, yaw, 0.08 * Math.sin(v.time * 15)); m.scale.setScalar(1.15);
  } },
  bus: { sting: [294, 370, 440, 370, 294], cues: { ding, hiss }, draw(v, ev, race) {
    const [x, z, yaw, ...who] = ev.data, m = v.get('bus', makeBus); m.position.set(x, 0.07 * Math.abs(Math.sin(v.time * 11)), z); m.rotation.y = yaw;
    m.userData.heads.forEach((pair, k) => { const w = race.worms[who[k]]; for (const h of pair) { h.visible = !!w; if (w) { h.userData.skin.color.setHex(charOf(w).color); h.position.y = 2 + 0.1 * Math.sin(v.time * 9 + k * 2); } } });
  } },
  // A crown, on a cushion. (And one on whoever got it: looks/states.js.)
  crown: { sting: [523, 523, 659, 784, 659, 784, 1047], cues: { fanfare: tada, bow: (tone, burst, k) => tone('triangle', 196, 98, 0.35, 0.14 * k) }, soft: true, held: (g) => { const gold = lam(0xf8c820); part(g, BOX, lam(0xa01840), 0, -2.6, 0.35, 2.3, 0.55, 1.8); for (const s of [-1, 1]) for (const t of [-1, 1]) part(g, BALL, gold, s * 1.15, -2.6, 0.35 + t * 0.9, 0.17); part(g, TUBE, gold, 0, -2.05, 0.35, 0.72, 0.5, 0.72); for (let k = 0; k < 6; k++) part(g, CONE, gold, 0.6 * Math.cos(k * 1.047), -1.6, 0.35 + 0.6 * Math.sin(k * 1.047), 0.2, 0.6, 0.2); } },
  strike: { sting: [262, 262, 311, 262, 349, 311], cues: { chant: (tone, burst, k) => [220, 220, 262, 220].forEach((f, i) => { for (const d of [1, 1.26, 1.5]) tone('sawtooth', f * d, f * d * 0.96, 0.17, 0.075 * k, i * 0.2); }) } }, // (the placards are on the strikers)
};
