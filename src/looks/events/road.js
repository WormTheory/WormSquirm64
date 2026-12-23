// The look and sound of what's done to the road. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { pointAt, locate } from '../../sim/track.js';
import { TRAIN, PLUG } from '../../sim/events/road.js';
import { lam, lit, model, part, melt, both, mark, rod, BLACK, BALL, BOX, CONE, TUBE } from '../build.js';
import { canvasTex } from '../scenery.js';
import { paint, strip } from '../roadway.js';
import { makeTrain, makeVan, sign } from '../vehicles.js';
import { trafficLight } from './screen.js';
import { dong, buzzer, ding, whistle, clunk, climb, slide, glug, spurt, honk, crunch, thud, coin, clang, sad, raspberry } from '../../sound/noises.js';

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

// The snowball: one metre in radius, with enough mud and twigs stuck in it that it can be seen to roll.
const makeSnowball = () => model((g) => {
  const ball = new THREE.Group();
  part(ball, new THREE.IcosahedronGeometry(1, 1), lam(0xf4f8ff));
  for (let k = 0; k < 11; k++) { const a = k * 2.4, y = 1 - (k + 0.5) * (2 / 11), r = Math.sqrt(1 - y * y); part(ball, k % 3 ? BALL : BOX, lam([0xb8c8dc, 0x8a6a48, 0xd0dcec][k % 3]), Math.cos(a) * r * 0.93, y * 0.93, Math.sin(a) * r * 0.93, k % 3 ? 0.24 : 0.1, k % 3 ? 0.24 : 0.1, k % 3 ? 0.24 : 0.6); }
  g.add(melt(ball));
  return { ball };
});
// Rails and sleepers, far enough each way to be out of sight, running along z.
const makeRails = () => melt(model((g) => { for (const s of [-1, 1]) part(g, BOX, lam(0xa8acb8), s * 0.95, 0.12, 0, 0.16, 0.14, 190); for (let k = -62; k <= 62; k++) part(g, BOX, lam(0x5a3a20), 0, 0.05, k * 1.5, 2.9, 0.08, 0.5); }));
// The crossing's lights, on a post with a cross on it.
const makeCrossing = () => model((g) => {
  part(g, TUBE, lam(0xe8e8e8), 0, 1.7, 0, 0.1, 3.4, 0.1); for (const s of [-1, 1]) { part(g, BOX, lam(0xf8f8f8), 0, 3.6, 0.05, 1.9, 0.3, 0.08, 0, 0, s * 0.7); part(g, BOX, lam(0xd02020), s * 0.75, 3.6 + 0.62, 0.06, 0.34, 0.3, 0.09, 0, 0, s * 0.7); }
  part(g, BOX, lam(0x20242c), 0, 2.4, 0, 1.5, 0.6, 0.2);
  return { lamps: both((s) => part(g, BALL, lit(0xff2010), s * 0.42, 2.4, 0.1, 0.24)) };
});
const PUFF = lit(0xe8e8ec, { transparent: true, opacity: 0.7 });
// A conveyor belt's rubber, with arrows on it.
const belt = (back, arrow) => paint({ map: canvasTex(32, 32, (c) => { c.fillStyle = back; c.fillRect(0, 0, 32, 32); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, 32, 2); c.fillRect(0, 16, 32, 1); c.strokeStyle = arrow; c.lineWidth = 4; c.beginPath(); c.moveTo(6, 22); c.lineTo(16, 10); c.lineTo(26, 22); c.stroke(); }) });
// A ladder lying along the road, round whatever bends there are; and a snake doing the same, its head at the start.
function makeLadder(tr, s0, a, s1, b) {
  const g = new THREE.Group(), wood = lam(0xd89038), len = s1 - s0, n = Math.round(len / 1.3), at = (u, side) => pointAt(tr, s0 + len * u, a + (b - a) * u + side * 0.95);
  for (let k = 0; k <= n; k++) {
    const p = at(k / n, -1), q = at(k / n, 1), y = 0.16;
    rod(part(g, BOX, lam(0xf0b860)), p.x, y, p.z, q.x, y, q.z, 0.2);
    if (k < n) for (const s of [-1, 1]) { const c = at(k / n, s), d = at((k + 1) / n, s); rod(part(g, BOX, wood), c.x, y, c.z, d.x, y, d.z, 0.26); }
  }
  return melt(g);
}
function makeSnake(tr, s0, a, s1, b, k) {
  const g = new THREE.Group(), [one, two] = [[0x38a030, 0xf0d830], [0xc83030, 0x202020], [0x3060d0, 0xf0f0f0], [0x9038a8, 0xf0a030]][k % 4].map((c) => lam(c)), len = s1 - s0, n = Math.round(Math.abs(len) / 0.55), at = (u) => pointAt(tr, s0 + len * u, a + (b - a) * u + 0.9 * Math.sin(u * n * 0.42) * Math.min(1, u * 6));
  for (let i = 0; i <= n; i++) { const p = at(i / n); part(g, BALL, i % 4 < 2 ? one : two, p.x, 0.32, p.z, 0.62 * (1 - 0.75 * (i / n) ** 2)); }
  // (Which way it's looking: back along itself, the way anything would be coming.)
  const p = at(0), q = at(1 / n), head = new THREE.Group(); head.position.set(p.x, 0.42, p.z); head.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
  part(head, BALL, one, 0, 0, 0.25, 0.85, 0.6, 1.1); for (const s of [-1, 1]) { part(head, BALL, lam(0xffffff), s * 0.42, 0.5, 0.45, 0.26); part(head, BALL, BLACK, s * 0.44, 0.56, 0.64, 0.13); part(head, BOX, lam(0xf02040), s * 0.12, -0.12, 1.95, 0.07, 0.05, 0.45, 0, s * 0.5); } part(head, BOX, lam(0xf02040), 0, -0.12, 1.45, 0.09, 0.05, 0.8);
  g.add(head);
  return melt(g);
}
// The toll booth, at one side of a road that wide each way from the middle, and its barrier.
const makeToll = (hw) => model((g) => {
  const x = hw - 1.2, wall = lam(0xe8dcc0), arm = new THREE.Group(), n = Math.round((hw * 2 - 2.8) / 1.2);
  part(g, BOX, wall, x, 0.6, 0, 2.5, 1.2, 2.4); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) part(g, BOX, wall, x + a * 1.15, 2.2, b * 1.1, 0.2, 2.2, 0.2); part(g, BOX, lam(0xc83028), x, 3.45, 0, 3.1, 0.35, 3);
  const words = sign('TOLL $1', { w: 80, h: 26, size: 18 }); words.position.set(x, 4.1, -0.1); words.scale.setScalar(1.15); g.add(words);
  part(g, BOX, lam(0x30343c), x - 1.75, 0.8, 0, 0.5, 1.6, 0.5);
  for (let k = 0; k < n; k++) part(arm, BOX, lam(k % 2 ? 0xf8f8f8 : 0xe02818), -0.6 - k * 1.2, 0, 0, 1.2, 0.24, 0.24);
  arm.position.set(x - 1.75, 1.5, 0); g.add(arm);
  return { arm };
});
// Water going down a hole, and the pipe it comes out of.
const makeWhirlpool = () => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), paint({ transparent: true, map: canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 3, 32, 32, 32); g.addColorStop(0, '#0c2c60'); g.addColorStop(0.35, '#1c5cb0'); g.addColorStop(0.8, '#4aa0e8'); g.addColorStop(1, 'rgba(120,200,250,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(235,250,255,.85)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i < 40; i++) { const a = k * 2.1 + i * 0.16, r = 29 - i * 0.62; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.stroke(); }
  }) }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05;
  return model((g) => { const hole = mark(0x040810); hole.position.y = 0.075; hole.scale.setScalar(0.17); g.add(m, hole); return { water: m }; });
};
const makePipe = () => melt(model((g) => { const clay = lam(0xb0582c), dark = lam(0x2a140c); part(g, new THREE.CylinderGeometry(1.35, 1.35, 5, 10), clay, 0, 1.6, -2.4, 1, 1, 1, Math.PI / 2); part(g, new THREE.CylinderGeometry(1.7, 1.7, 0.9, 10), clay, 0, 1.6, 0, 1, 1, 1, Math.PI / 2); part(g, new THREE.CylinderGeometry(1.2, 1.2, 0.1, 10), dark, 0, 1.6, 0.44, 1, 1, 1, Math.PI / 2); }));

export default {
  // (The whole picture judders.)
  quake: { sting: [98, 92, 98, 87], camera(cam, v) { cam.position.x += 0.3 * Math.sin(v.time * 61); cam.position.y += 0.22 * Math.sin(v.time * 83); cam.position.z += 0.3 * Math.sin(v.time * 71); } },
  mower: { sting: [110, 117, 110, 117], draw(v, ev) { const m = v.get('mower', makeMower), [x, z, yaw] = ev.data; m.position.set(x, 0, z); m.rotation.y = yaw; m.userData.blade.rotation.y = v.time * 40; } },
  sprinkler: { tint: 0x7a8894, sting: [880, 784, 880, 784], draw(v, ev) { const m = v.get('sprinkler', makeSprinkler), [x, z, yaw] = ev.data; m.position.set(x, 0, z); m.userData.jet.rotation.y = yaw; } },
  roadworks: { sting: [175, 175, 175, 233], draw(v, ev, race) { for (let i = 0; i <= 10; i++) { const p = pointAt(race.track, ev.data[0] + i * 3, ev.data[1] * 0.4); v.get('cone', makeCone).position.set(p.x, 0, p.z); } } },
  sinkhole: { sting: [330, 262, 196, 131] }, // (the hole itself is one of the things on the road)
  reverse: { wash: 'rgba(220,40,40,.14)', sting: [784, 659, 523, 392] },
  snowball: { tint: 0xd0e4f8, deep: 0.5, sting: [196, 208, 220, 233, 247, 262], cues: { stick: thud, burst: crunch }, draw(v, ev) {
    const [x, z, yaw, r, roll] = ev.data;
    if (r <= 0) { v.once('burst', () => v.spray(x, 2, z, [0xffffff, 0xd8e8f8, 0xb8ccdf], { n: 60, speed: 11, up: 9, size: [0.6, 0.5, 0.6], wide: 2, tall: 1.6 })); return; }
    const m = v.get('snowball', makeSnowball); m.position.set(x, r * 0.95, z); m.rotation.y = yaw; m.scale.setScalar(r); m.userData.ball.rotation.x = roll;
  }, camera(cam, v, ev) { if (ev.data[3] > 0) cam.position.y += 0.05 * ev.data[3] * Math.sin(v.time * 60); } },
  // (The kerbs light up the colour the light is.)
  lights: { wash: (ev) => (ev.data[0] ? 'rgba(230,0,0,.13)' : null), sting: [392, 392, 392, 784], cues: { red: buzzer, green: ding, caught: raspberry }, named: 0.34, overlay: trafficLight, draw(v, ev, race) {
    const tr = race.track, g = v.made('kerbs', 1, () => { const mat = paint({ color: 0xffffff }, 4), g = new THREE.Group(); for (const s of [-1, 1]) g.add(strip(tr, 0, tr.length, s * (tr.hw - 0.9), s * tr.hw, mat, { y: 0.06 })); return g; }), red = ev.data[0] > 0;
    g.children[0].material.color.setHex(red ? (Math.floor(v.time * 6) % 2 ? 0xff1808 : 0xc00800) : 0x20e040);
  } },
  train: { sting: [659, 523, 659, 523, 659, 523], cues: { bell: dong, whistle, chuff: (tone, burst, k) => { burst(950, 0.17, 0.4 * k, 'bandpass'); burst(260, 0.14, 0.3 * k); } }, draw(v, ev, race) {
    const [x, z, yaw] = ev.data, on = (ev.t - TRAIN.wait) * TRAIN.speed, ax = Math.sin(yaw), az = Math.cos(yaw), l = locate(race.track, x, z, -1), side = race.track.hw - 0.6;
    const rails = v.get('rails', makeRails), m = v.get('train', makeTrain); rails.position.set(x, 0, z); rails.rotation.y = yaw;
    m.position.set(x + ax * on, 0.1 + 0.05 * Math.abs(Math.sin(v.time * 26)), z + az * on); m.rotation.y = yaw;
    // (A post on each side of the road, facing whatever's coming up it.)
    for (const s of [-1, 1]) {
      const c = v.get('crossing', makeCrossing); c.position.set(x + l.tz * s * side - l.tx * 2.7, 0, z - l.tx * s * side - l.tz * 2.7); c.rotation.y = Math.atan2(-l.tx, -l.tz);
      c.userData.lamps.forEach((l, k) => l.material.color.setHex((Math.floor(v.time * 3.4) + k) % 2 ? 0xff2010 : 0x400804));
    }
    for (let k = 0; k < 6; k++) { const u = (v.time * 1.6 + k / 6) % 1, p = v.get('puff', () => new THREE.Mesh(BALL, PUFF)); p.position.set(x + ax * (on - 1 - u * 13), 4.9 + u * 4, z + az * (on - 1 - u * 13)); p.scale.setScalar(0.5 + u * 1.7); }
  }, camera(cam, v, ev) { const on = (ev.t - TRAIN.wait) * TRAIN.speed; if (on > -10 && on < TRAIN.long + 6) cam.position.y += 0.07 * Math.sin(v.time * 71); } },
  conveyor: { sting: [220, 262, 220, 262, 220, 330], cues: { clunk }, draw(v, ev, race) {
    const tr = race.track, [way, gone] = ev.data, tile = tr.length / Math.round(tr.length / 4);
    const g = v.made('belts', 1, () => { const g = new THREE.Group(); g.add(strip(tr, 0, tr.length, -tr.hw + 0.25, -0.12, belt('#2c3a30', '#f8d020'), { tile }), strip(tr, 0, tr.length, 0.12, tr.hw - 0.25, belt('#2c3a30', '#f8d020'), { tile })); return g; });
    // (The arrows point the way each belt's going, and go along with it.)
    g.children.forEach((m, k) => { const s = k ? 1 : -1, { map, color } = m.material, on = s * way > 0; map.repeat.y = on ? 1 : -1; map.offset.y = ((-s * gone) / tile) * (on ? 1 : -1); color.setHex(on ? 0xc0ffc0 : 0xffb0a0); });
  } },
  snakes: { sting: [392, 523, 659, 784, 659, 523, 392], cues: { climb, slide }, draw(v, ev, race) {
    for (let i = 0, d = ev.data; i + 4 < d.length; i += 5) {
      const [up, s0, a, s1, b] = d.slice(i, i + 5), key = [up, s0, a, s1, b].join();
      v.made('board ' + i, key, () => (up ? makeLadder : makeSnake)(race.track, s0, a, s1, b, i / 5 >> 1)).position.y = -0.7 * Math.max(0, 1 - ev.t / 0.5) - 0.9 * Math.max(0, 1 - (ev.len - ev.t) / 0.5);
    }
  } },
  toll: { sting: [523, 523, 392], cues: { clerk: ding, smash: (tone, burst, k) => { crunch(tone, burst, k); clang(tone, burst, k); }, pay: coin, sigh: sad }, draw(v, ev, race) {
    const [x, z, yaw, up] = ev.data, m = v.get('toll booth', () => makeToll(race.track.hw)), drop = Math.max(0, 1 - ev.t / 0.5) ** 2 + Math.max(0, 1 - (ev.len - ev.t) / 0.5) ** 2;
    m.position.set(x, 24 * drop, z); m.rotation.y = yaw; m.userData.arm.rotation.z = -1.35 * Math.min(1, up * 2.5);
  } },
  plug: { sting: [392, 330, 294, 247, 196], cues: { glug, spit: spurt }, draw(v, ev) {
    const [x, z, px, pz, yaw] = ev.data, size = Math.max(0.01, Math.min(1, ev.t / 0.6, (ev.len - ev.t) / 0.6)), w = v.get('whirlpool', makeWhirlpool), p = v.get('pipe', makePipe);
    w.position.set(x, 0, z); w.scale.set(PLUG.reach * size, 1, PLUG.reach * size); w.userData.water.rotation.z = -v.time * 3.2; p.position.set(px, 0, pz); p.rotation.y = yaw; p.scale.setScalar(size);
  } },
  cash: { sting: [784, 988, 1175, 988, 1319], cues: { honk }, draw(v, ev) {
    const [x, z, yaw] = ev.data, m = v.get('van', makeVan); m.position.set(x, 0.06 * Math.abs(Math.sin(v.time * 23)), z); m.rotation.set(0, yaw, 0.05 * Math.sin(v.time * 9));
    m.userData.doors.forEach((d, k) => { d.rotation.y = (k ? -1 : 1) * (1.7 + 0.4 * Math.sin(v.time * 14 + k)); });
    if (Math.floor(v.time * 9) !== Math.floor((v.time - v.dt) * 9)) v.spray(x - Math.sin(yaw) * 3, 1.8, z - Math.cos(yaw) * 3, [0x70c070, 0x58a858], { n: 3, speed: 4, up: 5, size: [0.6, 0.04, 0.3] });
  } },
};
