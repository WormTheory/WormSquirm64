// An item box: a cube in every colour, with a question mark on each side. (It's see-through, a bit.)
import * as THREE from '../../vendor/three.module.min.js';
import { BOX } from './build.js';
import { canvasTex } from './scenery.js';

let paint = null; // (made the first time there's one to draw)
export function makeItemBox() {
  if (!paint) {
    paint = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.9, map: canvasTex(16, 16, (c) => {
      const g = c.createLinearGradient(0, 0, 16, 16);
      ['#f03030', '#f8e030', '#40c840', '#30a0f0', '#b050e0'].forEach((col, i) => g.addColorStop(i / 4, col));
      c.fillStyle = g; c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#fff'; c.font = '900 14px "Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 8, 9);
    }) });
    paint.userData.shared = true;
  }
  return new THREE.Mesh(BOX, paint);
}
