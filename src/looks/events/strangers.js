// The look and sound of whoever turns up. (index.js says what each part of an entry is for.)
import { lam, lit, model, part, BLACK, BALL, BOX } from '../build.js';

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
};
