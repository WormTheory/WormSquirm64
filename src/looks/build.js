// For putting models together: a few plain shapes, two sorts of paint, and a way to add one to a group.
import * as THREE from '../../vendor/three.module.min.js';

export const lam = (color, o) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }); // lit, with flat faces
export const lit = (color, o) => new THREE.MeshBasicMaterial({ color, ...o });                      // the same colour whatever the light
export const BLACK = lit(0x101010);
// (All about one across, or one in radius for the round ones, to be stretched to size.)
export const BALL = new THREE.SphereGeometry(1, 7, 5), ROCK = new THREE.IcosahedronGeometry(1, 0), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 6),
  TUBE = new THREE.CylinderGeometry(1, 1, 1, 8), DISC = new THREE.CircleGeometry(1, 14), RING = new THREE.TorusGeometry(1, 0.22, 5, 10), SHEET = new THREE.PlaneGeometry(1, 1);
for (const o of [BLACK, BALL, ROCK, BOX, CONE, TUBE, DISC, RING, SHEET]) o.userData.shared = true; // (so that nobody throws them away when they've finished with a model)
// Adds a shape to a group: where it goes, how big it is, and how it's turned (it's stretched first and then turned).
export function part(g, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  g.add(m);
  return m;
}
// A new group, handed to a function to be filled. (Whatever that returns is kept as its userData, for whoever moves it.)
export function model(fill) { const g = new THREE.Group(), u = fill(g); if (u) g.userData = u; return g; }
// A pair of the same thing, one on each side.
export const both = (fn) => [-1, 1].map(fn);
// Stretches a BOX from one place to another, that thick: a cable, a pole, a rope.
export function rod(m, ax, ay, az, bx, by, bz, thick = 0.1) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, flat = Math.hypot(dx, dz);
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.rotation.set(-Math.atan2(dy, flat), Math.atan2(dx, dz), 0, 'YXZ'); m.scale.set(thick, thick, Math.max(0.01, Math.hypot(flat, dy)));
  return m;
}
// A flat mark on the road, a hair above it so that it doesn't flicker.
export const mark = (color, o) => { const m = new THREE.Mesh(DISC, lit(color, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; return m; };
export const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

// Frees what a model (or a whole scene) holds on the graphics card, once it's been taken away for good. Shapes and paints that
// others are using too stay: the ones marked shared, and any in keep.
export function scrap(g, keep = []) {
  g.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) if (!m.userData.shared && !keep.includes(m)) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

// Melts a model that never moves within itself down to a single shape (or two, if some of it's lit and some isn't), so
// that it costs next to nothing to draw however many bits it's made of. Anything see-through, with a picture on it, or
// painted in something that changes (its material's userData.live) is left as it was.
const MELTED = [new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), new THREE.MeshBasicMaterial({ vertexColors: true })];
for (const m of MELTED) m.userData.shared = true;
export function melt(g) {
  const bits = [[], []], v = new THREE.Vector3(), list = [];
  g.updateMatrixWorld(true);
  const back = g.matrixWorld.clone().invert();
  g.traverse((o) => { if (o.isMesh && !o.material.userData.live && !o.material.transparent && !o.material.map && o.material.side === THREE.FrontSide && !(o.material.emissive && o.material.emissive.getHex())) list.push(o); });
  if (list.length < 2) return g;
  for (const o of list) {
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = geo.attributes.position, m = back.clone().multiply(o.matrixWorld), flip = m.determinant() < 0, c = o.material.color;
    // (Something turned inside out by being squashed the wrong way has its corners taken in the other order.)
    for (let i = 0; i < p.count; i++) { const j = flip && i % 3 ? i - (i % 3) + (3 - (i % 3)) : i; v.fromBufferAttribute(p, j).applyMatrix4(m); bits[o.material.isMeshBasicMaterial ? 1 : 0].push(v.x, v.y, v.z, c.r, c.g, c.b); }
    if (geo !== o.geometry) geo.dispose();
    o.parent.remove(o);
  }
  bits.forEach((list, k) => {
    if (!list.length) return;
    const buf = new THREE.InterleavedBuffer(new Float32Array(list), 6), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)); geo.setAttribute('color', new THREE.InterleavedBufferAttribute(buf, 3, 3));
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, MELTED[k]));
  });
  return g;
}
