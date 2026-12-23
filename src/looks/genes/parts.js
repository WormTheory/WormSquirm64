// What the looks of the mutations are made with: joints, ways for limbs to move, and a few shapes.
import * as THREE from '../../../vendor/three.module.min.js';
import { part, both, BLACK, BALL } from '../build.js';

export const HOOP = new THREE.TorusGeometry(1, 0.09, 4, 9), GEM = new THREE.OctahedronGeometry(1, 0);
export const WHITE = new THREE.MeshLambertMaterial({ color: 0xffffff });
for (const o of [HOOP, GEM, WHITE]) o.userData.shared = true;

// A joint: an empty group at a place, for things to hang from and be swung by.
export const joint = (g, x = 0, y = 0, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); g.add(j); return j; };
// A limb on each side of a ball, hinged at (x, y, z). fill(limb, side) puts the shapes in.
export const pair = (g, x, y, z, fill) => both((s) => { const limb = joint(g, s * x, y, z); fill(limb, s); return limb; });
// A way for a pair to move: swinging back and forth in turn.
export const stride = (legs, phase) => (t) => legs.forEach((leg, k) => { leg.rotation.x = 0.6 * Math.sin(t * 11 + phase + k * Math.PI); });
// Does something for each of n, but not more than so many times.
export const times = (n, most, fn) => { for (let k = 0; k < Math.min(n, most); k++) fn(k); };
export const eye = (g, x, y, z, r) => { part(g, BALL, WHITE, x, y, z, r); part(g, BALL, BLACK, x + Math.sign(x) * r * 0.06, y + r * 0.15, z + r * 0.85, r * 0.5); };
// Puffs of something that swell, rise and are gone, one after another: list is the shapes, at(k, u) says where each is, u of the way through.
export const puffs = (list, rate, at, size = 1) => (t) => list.forEach((m, k) => { const u = (t * rate + k / list.length) % 1; m.position.set(...at(k, u)); m.scale.setScalar(size * (0.3 + 0.9 * u)); m.material.opacity = 0.65 * (1 - u); });
// A limb in several parts, each hinged on the end of the one before, going up from where it starts: n of them, each so long.
// fill(part, k) puts the shapes in. Returns the joints, for bending.
export function jointed(g, n, long, fill) { const list = []; for (let k = 0, at = g; k < n; k++) { at = joint(at, 0, k ? long : 0, 0); fill(at, k); list.push(at); } return list; }
// A cartoon glove: a ball, three fingers and a thumb. (Pointing up.)
export function glove(g, mat, r = 0.4) { part(g, BALL, mat, 0, r * 0.7, 0, r); for (let k = -1; k <= 1; k++) part(g, BALL, mat, k * r * 0.62, r * 1.65, 0, r * 0.32, r * 0.62, r * 0.36, 0, 0, -k * 0.25); part(g, BALL, mat, r * 1.05, r * 0.8, 0, r * 0.5, r * 0.3, r * 0.32, 0, 0, 0.5); }
