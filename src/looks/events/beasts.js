// The look and sound of the animals. (index.js says what each part of an entry is for.)
import { MONKEY } from '../../sim/events/beasts.js';
import { lam, lit, model, part, BALL, BOX, CONE } from '../build.js';
import * as THREE from '../../../vendor/three.module.min.js';
import { makeBird, flap, makeMonkey, makeHen, makeSnail, makeFrog } from '../beasts.js';

const bird = { sting: [880, 660, 880], draw(v, ev) {
  const m = v.get('bird', () => makeBird(9)), b = ev.bird;
  if (!b) { m.visible = false; return; }
  m.position.set(b.x, b.h + 2.2, b.z); v.face(m); flap(m, v.time);
} };

export default {
  bird, birds2: bird,
  monkey: { sting: [659, 784, 659, 784, 988], draw(v, ev) {
    const m = v.get('monkey', makeMonkey), t = v.time;
    // (It arrives by falling out of the sky.)
    m.position.set(ev.monkey.x, 0.2 + 0.12 * Math.abs(Math.sin(t * 14)) + 34 * (1 - Math.min(1, ev.t / MONKEY.drop)) ** 2, ev.monkey.z);
    v.face(m);
    m.userData.arms.forEach((a, k) => { a.rotation.z = (k ? -1 : 1) * (0.5 + 0.3 * Math.sin(t * 12)); a.position.y = 2.2; });
    m.userData.legs.forEach((l, k) => { l.rotation.x = Math.sin(t * 16 + k * Math.PI) * 0.8; });
  } },
  moles: { sting: [131, 147, 165, 196], draw(v, ev) {
    // A molehill swelling, and then the mole out of the top of it.
    const d = ev.data;
    for (let i = 0; i + 2 < d.length; i += 3) {
      const m = v.get('hill', () => model((g) => { part(g, CONE, lam(0x6a4424), 0, 0.3, 0, 1.3, 0.6, 1.3); const mole = part(g, BALL, lam(0x3a2a20), 0, 0.2, 0, 0.5, 0.6, 0.5); part(mole, BALL, lam(0xf0a0a0), 0, 0.5, 0.8, 0.25); return { mole }; })), left = d[i + 2];
      m.position.set(d[i], 0, d[i + 1]); m.scale.setScalar(left > 0 ? 1 - left * 0.6 : 1);
      m.userData.mole.position.y = left > 0 ? -0.6 : 0.9; m.userData.mole.visible = left <= 0;
    }
  } },
  chicken: { sting: [587, 587, 587, 784], draw(v, ev) {
    const m = v.get('hen', makeHen), [x, z, yaw] = ev.data;
    m.position.set(x, 0.05 * Math.abs(Math.sin(v.time * 12)), z); m.rotation.y = yaw; m.userData.head.rotation.x = 0.7 * Math.max(0, Math.sin(v.time * 9)); // (it bobs as it pecks)
  } },
  ants: { sting: [440, 440, 494, 523], draw(v, ev, race) {
    const w = race.worms[ev.data[0]];
    if (!w || w.out) return;
    const m = v.get('ants', () => model((g) => { for (let i = 0; i < 10; i++) part(g, BALL, lam(0x181014), ((i % 2) - 0.5) * 0.7, 0.12, 1 - i * 0.5, 0.14, 0.12, 0.2); }));
    m.position.set(w.x, 0, w.z); v.face(m);
    m.children.forEach((a, i) => { a.position.y = 0.12 + 0.05 * Math.abs(Math.sin(v.time * 20 + i)); });
  } },
  snail: { sting: [196, 208, 196], draw(v, ev) { const m = v.get('snail', makeSnail); m.position.set(ev.data[0], 0, ev.data[1]); v.face(m); } },
  frog: { sting: [165, 247, 165, 247], draw(v, ev, race) {
    const m = v.get('frog', makeFrog), [x, z, who] = ev.data, held = race.worms[who];
    m.position.set(x, 0, z);
    if (!held || held.out) return;
    const dx = held.x - x, dz = held.z - z, tongue = v.get('tongue', () => new THREE.Mesh(BOX, lit(0xf06088)));
    m.rotation.y = tongue.rotation.y = Math.atan2(dx, dz);
    tongue.position.set(x + dx / 2, 0.75, z + dz / 2); tongue.scale.set(0.16, 0.12, Math.max(0.1, Math.hypot(dx, dz)));
  } },
};
