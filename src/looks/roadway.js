// Things laid along the road, that bend where it does.
import * as THREE from '../../vendor/three.module.min.js';
import { pointAt } from '../sim/track.js';

// Paint for them: seen from both sides, and drawn a hair in front of the road so that it doesn't flicker through.
export const paint = (o, over = 3) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -over, polygonOffsetUnits: -over * 2, ...o });

// A strip of the road, from one place along it for len metres, between two places across it. Its picture, if it has one,
// goes once across, and repeats every `tile` metres along.
export function strip(tr, from, len, lat0, lat1, mat, { y = 0.045, tile = 4 } = {}) {
  const n = Math.max(2, Math.ceil(len / 1.2)), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const d = (len * i) / n;
    [lat0, lat1].forEach((lat, k) => { const p = pointAt(tr, from + d, lat); pos.push(p.x, y, p.z); uv.push(k, d / tile); });
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return new THREE.Mesh(g, mat);
}

// The whole road in square tiles, each a colour of its own: userData.colour(fn) paints them, fn(row, column) being a THREE.Color.
export function tiles(tr, size, mat = paint({ vertexColors: true })) {
  const rows = Math.round(tr.length / size), cols = Math.round((tr.hw * 2) / size), step = tr.length / rows, wide = (tr.hw * 2) / cols, pos = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const at = (a, b) => { const p = pointAt(tr, (r + a) * step + (a ? -0.09 : 0.09), -tr.hw + (c + b) * wide + (b ? -0.09 : 0.09)); return [p.x, 0.05, p.z]; }, q = [at(0, 0), at(0, 1), at(1, 0), at(1, 1)];
    for (const k of [0, 1, 2, 1, 3, 2]) pos.push(...q[k]);
  }
  const g = new THREE.BufferGeometry(), col = new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', col);
  const m = new THREE.Mesh(g, mat);
  m.userData.colour = (fn) => { for (let i = 0, r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = fn(r, c); for (let v = 0; v < 6; v++) col.setXYZ(i++, k.r, k.g, k.b); } col.needsUpdate = true; };
  return m;
}
