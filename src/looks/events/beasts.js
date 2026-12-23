// The look and sound of the animals. (index.js says what each part of an entry is for.)
import { MONKEY, SHARK } from '../../sim/events/beasts.js';
import { locate } from '../../sim/track.js';
import { lam, lit, model, part, melt, rod, ease, BALL, BOX, CONE, TUBE } from '../build.js';
import * as THREE from '../../../vendor/three.module.min.js';
import { makeBird, flap, makeMonkey, makeHen, makeSnail, makeFrog, makeCat, makePaw, makeShark, makeDog } from '../beasts.js';
import { meow, whoosh, thud, boing, chomp, clang, raspberry, woof, buzz, ow } from '../../sound/noises.js';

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
  // It's looking over the side of the road, with its eyes on the worm; and one arm, that reaches over it to either side.
  cat: { sting: meow, cues: { bat: whoosh, wallop: (tone, burst, k) => { thud(tone, burst, k); boing(tone, burst, k); } }, draw(v, ev, race) {
    const [x, z, side, since] = ev.data, { hw } = race.track, l = locate(race.track, x, z, -1), rx = l.tz, rz = -l.tx, up = ease(Math.min(ev.t / 0.9, (ev.len - ev.t) / 0.7)), at = (lat) => [x + rx * (lat - l.lat), z + rz * (lat - l.lat)];
    const head = v.get('cat', makeCat), paw = v.get('paw', makePaw), arm = [0, 1].map(() => v.get('cat arm', () => new THREE.Mesh(BOX, lam(0xe88a30)))), [cx, cz] = at(hw + 5.5);
    head.position.set(cx, -5 + 8 * up + 0.2 * Math.sin(v.time * 2), cz); head.rotation.y = Math.atan2(x - cx, z - cz);
    head.userData.pupils.forEach((p, k) => { p.scale.x = since < 0.7 ? 0.42 : 0.2; p.position.x = (k ? 1 : -1) * 1.18 + 0.12 * Math.sin(v.time * 3); });
    // (A swing takes the paw right across, to where it'll swing back from.)
    const u = ease(since / 0.2), [px, pz] = at(l.lat + side * 3.2 * (1 - 2 * u) + (since > 0.6 ? 0.3 * Math.sin(v.time * 11) : 0)), py = 14 * (1 - up) + 0.15 + (since > 0.6 ? 0.5 + 0.3 * Math.sin(v.time * 7) : 0);
    paw.position.set(px, py, pz); paw.rotation.y = Math.atan2(l.tx, l.tz) - side * (1 - 2 * u) * Math.PI / 2;
    const ex = (px + cx) / 2, ez = (pz + cz) / 2, ey = py + 5;
    rod(arm[0], px, py + 1.2, pz, ex, ey, ez, 1.35); rod(arm[1], ex, ey, ez, cx, head.position.y - 1.6, cz, 1.7);
  } },
  // Mostly a fin. (The road hides the rest of it, till it leaps.)
  shark: { sting: [82, 87, 82, 87, 82, 87, 82, 87], cues: { snap: chomp, clang, urgh: raspberry }, draw(v, ev) {
    const [x, z, yaw, since, under] = ev.data, m = v.get('shark', makeShark), u = Math.min(1, since / SHARK.leap), up = Math.sin(Math.PI * u);
    m.position.set(x, -1.05 - 1.4 * under + 3.6 * up, z); m.rotation.set(since < SHARK.leap ? -0.9 * Math.cos(Math.PI * u) : 0, yaw + 0.12 * Math.sin(v.time * 9), 0.05 * Math.sin(v.time * 6), 'YXZ');
    if (since < 0.1) v.once('splash ' + Math.floor(ev.t), () => v.spray(x, 0.3, z, [0x5a5a62, 0x8a8a92, 0xc01010], { n: 16, speed: 4, up: 6 }));
    // (And a wake.)
    if (up > 0.05 && since < SHARK.leap || under > 0.7) return;
    for (const s of [-1, 1]) { const back = (d) => [x - Math.sin(yaw) * d + Math.cos(yaw) * s * d * 0.32, 0.08, z - Math.cos(yaw) * d - Math.sin(yaw) * s * d * 0.32]; rod(v.get('wake', () => new THREE.Mesh(BOX, lit(0xffffff, { transparent: true, opacity: 0.55 }))), ...back(0.3), ...back(3.4 + 0.4 * Math.sin(v.time * 12)), 0.1); }
  } },
  fetch: { sting: [784, 988, 784, 988], cues: { woof, drop: thud }, draw(v, ev, race) {
    const [x, z, yaw, who, sx, sz] = ev.data, m = v.get('dog', makeDog), t = v.time * 17, stick = v.get('stick', () => melt(model((g) => { const wood = lam(0x8a5a2c); part(g, TUBE, wood, 0, 0, 0, 0.17, 2.6, 0.17, 0, 0, Math.PI / 2); part(g, TUBE, wood, 0.4, 0.25, 0, 0.1, 0.7, 0.1, 0, 0, -0.6); }))), u = Math.min(1, ev.t / 0.9);
    m.position.set(x, 0.35 * Math.abs(Math.sin(t / 2)), z); m.rotation.set(0.07 * Math.sin(t), yaw, 0); m.userData.legs.forEach((leg, k) => { leg.rotation.x = 0.9 * Math.sin(t + (k > 1 ? 2.2 : 0) + (k % 2) * 0.6); }); m.userData.tail.rotation.z = 0.7 * Math.sin(v.time * 22); m.userData.head.rotation.x = who >= 0 ? 0.25 : 0.1 * Math.sin(t);
    stick.position.set(x + (sx - x) * u, 0.2 + 9 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0), z + (sz - z) * u); stick.rotation.set(0, 0.6 + (u < 1 ? ev.t * 14 : 0), u < 1 ? ev.t * 9 : 0);
    if (u >= 1) { stick.position.x = sx; stick.position.z = sz; }
  } },
  bees: { sting: buzz, cues: { pass: buzz, sting: ow } }, // (the bees are on whoever has them: looks/states.js)
};
