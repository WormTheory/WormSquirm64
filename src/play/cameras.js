// Each player's camera, which follows their worm, and the ones for when nobody's playing.
import * as THREE from '../../vendor/three.module.min.js';
import { centreNear, pointAt } from '../sim/track.js';
import { ease } from '../looks/build.js';
import { lookOf } from '../looks/events/index.js';
import { game } from './game.js';

const GLANCE = 3.2, BACK = 10; // seconds spent looking up at something new in the sky; how far behind its worm a camera is (unless it's been given a distance of its own, as the gallery does: tools/gallery.cjs)
const far = new THREE.Vector3();
const wide = new THREE.PerspectiveCamera(62, 4 / 3, 0.5, 900);

// Something has just appeared overhead: every player's camera tips up to it for a moment, then comes back down. Where it is,
// is up to the event that's on, or at says (x, y, z): that's only worth a glance, half way there, from anyone it's in front of.
export function lookUp(at = null) {
  for (const p of game.stage.players) {
    const me = game.stage.race.worms[p.me];
    if (at && (at.x - me.x) * Math.sin(p.cam.yaw) + (at.z - me.z) * Math.cos(p.cam.yaw) < 5) continue;
    p.glance = GLANCE; p.sight = at;
  }
}

export function follow(p, dt) {
  const { race, fx } = game.stage, me = race.worms[p.me], c = p.cam, k = 1 - Math.exp(-dt * 6), cp = Math.cos(c.pitch), look = lookOf(race), back = p.back || BACK;
  // It follows a smoothed point, so a flop doesn't shake the whole picture. (A worm that's fallen off is watched from
  // where the hand will put it back.)
  const at = me.fall > 0 && me.pit ? centreNear(race.track, me.x, me.z) : me;
  c.fx += (at.x - c.fx) * k; c.fz += (at.z - c.fz) * k;
  p.camera.up.set(0, 1, 0);
  p.camera.position.set(c.fx - Math.sin(c.yaw) * back * cp, 1.2 + back * Math.sin(c.pitch) + (me.lift || 0) * 0.5, c.fz - Math.cos(c.yaw) * back * cp);
  p.camera.lookAt(c.fx, 1.2 + (me.lift || 0), c.fz);
  if (p.glance > 0) {
    p.glance -= dt;
    if (p.sight || look.glance) {
      const u = 1 - p.glance / GLANCE, b = ease(u / 0.3) * ease((1 - u) / 0.3) * (p.sight ? 0.5 : 1);
      if (p.sight) far.set(p.sight.x, p.sight.y, p.sight.z); else look.glance(fx, p.camera, far, race.weather);
      p.camera.lookAt(c.fx + (far.x - c.fx) * b, 1.2 + (far.y - 1.2) * b, c.fz + (far.z - c.fz) * b);
    }
  }
  if (look.camera) look.camera(p.camera, fx, race.weather, race, p.me);
}

// Behind the score screen: circling the worms dancing past the finish line (or, if nobody's finished, the line itself).
export function circleDancers() {
  const { race } = game.stage, done = race.worms.filter((w) => w.finished && !w.out), mid = pointAt(race.track, 7, 0), a = game.clock * 0.35;
  const mean = (k) => (done.length ? done.reduce((n, w) => n + w[k], 0) / done.length : mid[k]), x = mean('x'), z = mean('z');
  const back = Math.max(11, ...done.map((w) => Math.hypot(w.x - x, w.z - z) + 8));
  wide.position.set(x + Math.sin(a) * back, 2.5 + back * 0.33, z + Math.cos(a) * back); wide.lookAt(x, 1, z);
  return wide;
}
// Behind the menus: a slow turn around the pack as it goes.
export function circlePack() {
  const { race } = game.stage, p = pointAt(race.track, race.worms.reduce((n, w) => n + (w.demoS || 0), 0) / race.worms.length, 0), a = game.clock * 0.15;
  wide.position.set(p.x + Math.sin(a) * 22, 9, p.z + Math.cos(a) * 22); wide.lookAt(p.x, 1, p.z);
  return wide;
}
