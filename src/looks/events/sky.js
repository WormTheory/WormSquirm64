// The look and sound of the weather, the light and the air. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { HAIL, BOLT, METEOR, HAT_FALL, BEAT } from '../../sim/events/sky.js';
import { pointAt } from '../../sim/track.js';
import { lam, lit, model, part, melt, mark, rod, BALL, BOX, CONE, ROCK } from '../build.js';
import { makeHat } from '../hats.js';
import { tiles } from '../roadway.js';
import { thunder, boom, ding } from '../../sound/noises.js';

const makeSea = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshLambertMaterial({ color: 0x3078d8, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; };
// A stack of rings, each turning and swaying a little out of step with the one below.
const makeTwister = () => model((g) => { for (let i = 0; i < 7; i++) part(g, new THREE.CylinderGeometry(0.7 + i * 0.36, 0.4 + i * 0.34, 1.45, 7, 1, true), lam(i % 2 ? 0x8a8e98 : 0xa8acb4, { side: THREE.DoubleSide, transparent: true, opacity: 0.72 }), 0, 0.7 + i * 1.4, 0); });

const shadow = () => mark(0x000000, { transparent: true, opacity: 0.35, depthWrite: false });
// Lightning: a crooked white-hot line up into the sky, forked, in a yellow one that's fatter.
const makeBolt = () => model((g) => {
  for (const [mat, fat, off] of [[lit(0xfff8b0, { transparent: true, opacity: 0.45 }), 0.95, 0], [lit(0xffffff), 0.36, 0.02]]) {
    let x = 0, y = off, z = 0;
    for (let i = 0; i < 9; i++) {
      const nx = (i % 2 ? -1 : 1) * (0.5 + (i * 7 % 5) * 0.28), nz = ((i * 3) % 4 - 1.5) * 0.4, ny = y + 3.4;
      rod(part(g, BOX, mat), x, y, z, nx, ny, nz, fat);
      if (i === 2 || i === 4) rod(part(g, BOX, mat), nx, ny, nz, nx + (i === 2 ? 3.4 : -3.8), ny - 2.6, nz + 0.6, fat * 0.6);
      [x, y, z] = [nx, ny, nz];
    }
  }
});
// The rock that's on its way, with fire streaming off the back of it (which is up, +y).
const makeMeteor = () => model((g) => {
  const rock = part(g, new THREE.IcosahedronGeometry(1, 1), lam(0x4a3a34, { emissive: 0x501400 }), 0, 0, 0, 2.7);
  return { rock, fire: [0, 1, 2, 3, 4].map((k) => part(g, CONE, lit([0xffe060, 0xffb030, 0xff7a18, 0xe04010, 0x802010][k], { transparent: true, opacity: 0.8 }), 0, 2.2 + k * 1.9, 0, 2.5 - k * 0.42, 5, 2.5 - k * 0.42)) };
});
// A mirror ball, on its string, with a flash or two coming off it.
const makeMirrorBall = () => model((g) => {
  const ball = new THREE.Group(), n = 9;
  part(ball, BALL, lam(0x606878), 0, 0, 0, 1.02);
  for (let r = 1; r < n; r++) { const a = (r / n) * Math.PI, around = Math.max(3, Math.round(Math.sin(a) * 14)); for (let k = 0; k < around; k++) { const b = (k / around) * Math.PI * 2 + r, d = part(ball, BOX, lit([0xffffff, 0xb8c8e0, 0x8898c0, 0xe8f0ff][(k * 3 + r) % 4]), Math.sin(a) * Math.cos(b) * 1.08, Math.cos(a) * 1.08, Math.sin(a) * Math.sin(b) * 1.08, 0.3, 0.3, 0.08); d.rotation.set(0, Math.PI / 2 - b, 0); } }
  ball.scale.setScalar(1.25); g.add(melt(ball)); part(g, BOX, lam(0x20242c), 0, 16, 0, 0.08, 30, 0.08);
  return { ball, glints: [0, 1, 2].map((k) => part(g, new THREE.OctahedronGeometry(1, 0), lit(0xffffff), 0, 0, 0, 0.2)) };
});
const makeSpotlight = () => model((g) => {
  part(g, new THREE.CylinderGeometry(0.5, 2.7, 13, 14, 1, true), lit(0xfff8c0, { transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, 6.5, 0);
  const pool = mark(0xffffe0, { transparent: true, opacity: 0.6, depthWrite: false }); pool.scale.setScalar(2.7); pool.position.y = 0.07; g.add(pool);
});
const FLOOR = [0xff2888, 0xffd820, 0x28d8ff, 0x8840ff, 0x30f070, 0xff7818].map((c) => new THREE.Color(c)), UNLIT = new THREE.Color(0x181028);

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
      const left = Math.max(0, h.t - ev.t), u = 1 - Math.min(1, left / HAIL.fall), under = v.get('shadow', shadow);
      under.position.x = h.x; under.position.z = h.z; under.scale.setScalar(0.3 + 1.3 * u);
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
  storm: { tint: 0x222838, deep: 0.88, wash: 'rgba(8,16,50,.26)', falls: 'rain', sting: thunder, cues: { bolt: { noise: thunder, flash: true } }, draw(v, ev) {
    for (const b of ev.bolts || []) {
      const left = b.t - ev.t;
      if (left > 0) {
        // (The road flickers where it's going to be.)
        const m = v.get('struck', () => mark(0xf8f8a0, { transparent: true, opacity: 0.55, depthWrite: false }));
        m.position.x = b.x; m.position.z = b.z; m.scale.setScalar(0.4 + (BOLT.reach - 0.4) * Math.min(1, 1.3 - left / BOLT.warn)); m.visible = Math.floor(v.time * 24) % 3 > 0;
      } else { const m = v.get('bolt', makeBolt); m.position.set(b.x, 0, b.z); m.rotation.y = Math.floor(v.time * 18) * 2.2; m.visible = -left < 0.12 || Math.floor(v.time * 30) % 2 === 0; }
    }
  } },
  meteor: { tint: 0xc05028, deep: 0.4, sting: [165, 156, 147, 139, 131], cues: { crash: { noise: boom, show(v) {
    if (v.race.weather.type !== 'meteor') return; // (news of it can come late, once it's over)
    const [x, z] = v.race.weather.data;
    v.spray(x, 0.5, z, [0x4a3a34, 0x6a5040, 0xff8020, 0x302420], { n: 46, speed: 13, up: 12, size: [0.55, 0.45, 0.5], wide: 1.5 }); v.spill(x, z, 0x1c1614, 4.4);
  } } }, draw(v, ev) {
    const [x, z] = ev.data, left = METEOR.fall - ev.t, u = Math.max(0, left / METEOR.fall);
    if (left <= 0) return;
    const under = v.get('shadow', shadow), m = v.get('meteor', makeMeteor);
    under.position.x = x; under.position.z = z; under.scale.setScalar(METEOR.wide * (1 - 0.8 * u));
    m.position.set(x + 34 * u, 2 + 85 * u ** 1.3, z + 20 * u); m.rotation.set(0.28, 0, -0.42); m.userData.rock.rotation.set(v.time * 4, v.time * 3, 0);
    m.userData.fire.forEach((f, k) => { f.scale.y = 5 + 1.2 * Math.sin(v.time * 37 + k * 2); f.position.x = 0.25 * Math.sin(v.time * 29 + k); });
  }, camera(cam, v, ev) {
    const since = ev.t - METEOR.fall, k = since > 0 ? 0.9 * Math.max(0, 1 - since / 1.1) ** 2 : 0.05 * Math.max(0, 1 + since / 1.5);
    cam.position.x += k * Math.sin(v.time * 67); cam.position.y += k * Math.abs(Math.sin(v.time * 81)); cam.position.z += k * Math.sin(v.time * 73);
  } },
  hats: { sting: [523, 659, 587, 740, 659, 831], draw(v, ev) {
    for (const h of ev.hats || []) {
      const left = Math.max(0, h.t - ev.t) / HAT_FALL, under = v.get('shadow', shadow), m = v.get('hat ' + h.n, () => makeHat(h.n));
      under.position.x = h.x; under.position.z = h.z; under.scale.setScalar(0.9 - 0.6 * left);
      // (They come down the way hats do, swinging from side to side.)
      m.position.set(h.x + 1.1 * left * Math.sin(ev.t * 5 + h.x), 0.1 + 15 * left, h.z); m.rotation.set(0, v.time * 2 + h.z, 0.5 * Math.min(1, left * 3) * Math.cos(ev.t * 5 + h.x));
    }
  } },
  balloons: { tint: 0x90d8ff, deep: 0.5, sting: [392, 494, 587, 784, 988] }, // (each balloon's on its worm: looks/states.js)
  // The road's a dance floor, in squares that change colour on the beat; mirror balls hang over it, and the spotlight's on somebody.
  disco: { tint: 0x180830, deep: 0.92, dark: true, sting: [440, 440, 523, 440, 659], song: { tune: 'disco' }, cues: { spot: ding }, draw(v, ev, race) {
    const beat = Math.floor(ev.t / BEAT), at = (ev.t % BEAT) / BEAT, floor = v.made('dance floor', 1, () => tiles(race.track, 3.5)), w = race.worms[ev.data[0]];
    if (floor.userData.beat !== beat) { floor.userData.beat = beat; floor.userData.colour((r, c) => ((r + c + beat) % 2 ? FLOOR[(r * 5 + c * 3 + beat * 7) % FLOOR.length] : UNLIT)); }
    const balls = Math.round(race.track.length / 24);
    for (let k = 0; k < balls; k++) {
      const m = v.get('mirror ball', makeMirrorBall), p = pointAt(race.track, (k / balls) * race.track.length, 0), drop = Math.max(0, 1 - ev.t / 0.8) ** 2 + Math.max(0, ev.t - ev.len + 0.7) ** 2;
      m.position.set(p.x, 7.2 + 26 * drop, p.z); m.userData.ball.rotation.y = v.time * 1.4 + k;
      m.userData.glints.forEach((s, i) => { const a = v.time * 1.4 + i * 2.1 + k; s.position.set(Math.cos(a) * 1.5, 0.8 * Math.sin(i * 2 + k), Math.sin(a) * 1.5); s.scale.setScalar(0.42 * Math.max(0, Math.sin(v.time * 6 + i * 2.1))); });
    }
    if (!w || w.out) return;
    const s = v.get('spotlight', makeSpotlight); s.position.set(w.x, 0, w.z); s.scale.setScalar(1 + 0.12 * (1 - at));
  } },
  seasons: { sting: [523, 659, 784, 659] }, // (each of them looks like itself)
};
