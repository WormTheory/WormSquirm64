// The look and sound of what's done to the road. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { pointAt } from '../../sim/track.js';
import { lam, lit, model, part, BOX, CONE } from '../build.js';

// A lawnmower: red, with a handle, and a blade going round underneath.
const makeMower = () => model((g) => {
  const dark = lam(0x30343c);
  part(g, BOX, lam(0xd82818), 0, 0.6, 0, 2.6, 0.7, 2.2); part(g, BOX, lam(0x2a2e38), 0, 1.1, 0.2, 1.2, 0.5, 1);
  part(g, BOX, dark, 0, 1.6, -1.6, 0.12, 2, 0.12, -0.7); part(g, BOX, dark, 0, 2.35, -2.25, 1.6, 0.12, 0.12);
  return { blade: part(g, BOX, lam(0xc8ccd4), 0, 0.18, 0.4, 3, 0.06, 0.3) };
});
const makeSprinkler = () => model((g) => {
  const jet = new THREE.Group();
  part(g, BOX, lam(0x6a7078), 0, 0.5, 0, 0.3, 1, 0.3);
  jet.position.y = 1; part(jet, BOX, lit(0x90d0ff, { transparent: true, opacity: 0.6 }), 0, 0.6, 4.5, 0.5, 0.25, 9, -0.12); g.add(jet);
  return { jet };
});
const makeCone = () => model((g) => { const orange = lam(0xf07010); part(g, CONE, orange, 0, 0.7, 0, 0.5, 1.4, 0.5); part(g, CONE, lam(0xf8f8f0), 0, 0.82, 0, 0.36, 0.5, 0.36); part(g, CONE, orange, 0, 1.12, 0, 0.24, 0.6, 0.24); part(g, BOX, orange, 0, 0.05, 0, 1, 0.1, 1); });

export default {
  // (The whole picture judders.)
  quake: { sting: [98, 92, 98, 87], camera(cam, v) { cam.position.x += 0.3 * Math.sin(v.time * 61); cam.position.y += 0.22 * Math.sin(v.time * 83); cam.position.z += 0.3 * Math.sin(v.time * 71); } },
  mower: { sting: [110, 117, 110, 117], draw(v, ev) { const m = v.get('mower', makeMower), [x, z, yaw] = ev.data; m.position.set(x, 0, z); m.rotation.y = yaw; m.userData.blade.rotation.y = v.time * 40; } },
  sprinkler: { tint: 0x7a8894, sting: [880, 784, 880, 784], draw(v, ev) { const m = v.get('sprinkler', makeSprinkler), [x, z, yaw] = ev.data; m.position.set(x, 0, z); m.userData.jet.rotation.y = yaw; } },
  roadworks: { sting: [175, 175, 175, 233], draw(v, ev, race) { for (let i = 0; i <= 10; i++) { const p = pointAt(race.track, ev.data[0] + i * 3, ev.data[1] * 0.4); v.get('cone', makeCone).position.set(p.x, 0, p.z); } } },
  sinkhole: { sting: [330, 262, 196, 131] }, // (the hole itself is one of the things on the road)
  reverse: { wash: 'rgba(220,40,40,.14)', sting: [784, 659, 523, 392] },
};
