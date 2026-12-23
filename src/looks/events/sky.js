// The look and sound of the weather, the light and the air. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { HAIL } from '../../sim/events/sky.js';
import { lam, model, part, mark, BOX, ROCK } from '../build.js';

const makeSea = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshLambertMaterial({ color: 0x3078d8, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; };
// A stack of rings, each turning and swaying a little out of step with the one below.
const makeTwister = () => model((g) => { for (let i = 0; i < 7; i++) part(g, new THREE.CylinderGeometry(0.7 + i * 0.36, 0.4 + i * 0.34, 1.45, 7, 1, true), lam(i % 2 ? 0x8a8e98 : 0xa8acb4, { side: THREE.DoubleSide, transparent: true, opacity: 0.72 }), 0, 0.7 + i * 1.4, 0); });

export default {
  rain: { tint: 0x4a5868, wash: 'rgba(20,40,90,.16)', falls: 'rain', sting: [392, 330, 262], draw(v, ev) {
    // Rain that goes on floods the road: the water comes up after a few seconds, and goes down as the rain stops.
    if (ev.t > 2.5) v.get('sea', makeSea).position.y = -0.3 + 0.62 * Math.min(1, (ev.t - 2.5) / 3, Math.max(0, (ev.len || 99) - ev.t));
  } },
  heat: { tint: 0xf8a040, wash: 'rgba(255,110,0,.22)', sting: [523, 554, 587] },
  frost: { tint: 0xd8ecff, wash: 'rgba(190,225,255,.22)', falls: 'snow', sting: [1047, 988, 880, 784] },
  hail: { tint: 0x5a6878, wash: 'rgba(70,90,120,.16)', sting: [784, 784, 659, 784], draw(v, ev) {
    // Each stone drops onto its mark, where a shadow has been growing to warn of it.
    for (const h of ev.hail || []) {
      const left = Math.max(0, h.t - ev.t), u = 1 - Math.min(1, left / HAIL.fall), shadow = v.get('shadow', () => mark(0x000000, { transparent: true, opacity: 0.35, depthWrite: false }));
      shadow.position.x = h.x; shadow.position.z = h.z; shadow.scale.setScalar(0.3 + 1.3 * u);
      if (!left) continue;
      const m = v.get('hailstone', () => new THREE.Mesh(ROCK, lam(0xe8f4ff)));
      m.scale.setScalar(0.65); m.position.set(h.x, 0.6 + HAIL.high * (1 - u) ** 1.5, h.z); m.rotation.set(v.time * 5, v.time * 4, 0);
    }
  } },
  twister: { tint: 0x70747c, wash: 'rgba(60,60,70,.14)', sting: [330, 392, 330, 392], draw(v, ev) {
    const m = v.get('twister', makeTwister), t = v.time;
    m.position.set(ev.twister.x, 0, ev.twister.z);
    m.children.forEach((ring, i) => { ring.rotation.y = t * (9 - i * 0.5); ring.position.x = Math.sin(t * 5 + i * 0.7) * 0.12 * i; ring.position.z = Math.cos(t * 4 + i * 0.9) * 0.12 * i; });
  } },
  fog: { tint: 0xc4c8cc, deep: 0.9, wash: 'rgba(200,205,210,.3)', murky: true, sting: [196, 185, 175] },
  night: { tint: 0x04040c, deep: 0.9, wash: 'rgba(0,0,20,.45)', dark: true, sting: [330, 262, 220, 165] },
  lowgrav: { wash: 'rgba(120,60,200,.12)', hop: 5, sting: [262, 392, 523, 784] },
  wind: { tint: 0x8a9098, sting: [440, 494, 440, 392], draw(v, ev, race) {
    // Leaves, going past on it, round wherever the leader is.
    const [dx, dz] = ev.data, at = race.order.find((w) => !w.out) || race.worms[0];
    for (let i = 0; i < 26; i++) {
      const m = v.get('leaf', () => new THREE.Mesh(BOX, lam(0x78b030))), u = ((v.time * 0.9 + i * 0.37) % 1) - 0.5, side = ((i * 7) % 13) - 6;
      m.position.set(at.x + dx * u * 40 - dz * side * 2.2, 0.6 + ((i * 5) % 7) * 0.5, at.z + dz * u * 40 + dx * side * 2.2);
      m.scale.set(0.34, 0.05, 0.22); m.rotation.set(v.time * 7 + i, v.time * 5, i);
    }
  } },
};
