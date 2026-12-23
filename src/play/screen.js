// The page: the canvas the 3D picture is drawn on, the small one laid over it that the HUD and the menus are painted
// on, the menus themselves, and the controls.
import * as THREE from '../../vendor/three.module.min.js';
import { TRACKS } from '../sim/track.js';
import { Inputs } from '../ui/input.js';
import { HudLayer, CSS as HUD_CSS } from '../ui/hud.js';
import { Menus, CSS as MENU_CSS } from '../ui/menus.js';
import { CSS as ONLINE_CSS } from '../ui/online.js';
import { DomPainter } from '../ui/dompaint.js';
import { makePortraits } from '../ui/portraits.js';
import { settings } from '../ui/settings.js';
import * as sfx from '../sound/audio.js';
import { lookOf } from '../looks/events/index.js';
import { game } from './game.js';

export const root = document.getElementById('ws');
const add = (tag, cls) => { const e = document.createElement(tag); e.className = cls; root.appendChild(e); return e; };
document.head.appendChild(document.createElement('style')).textContent = HUD_CSS + MENU_CSS + ONLINE_CSS;
export const canvas = add('canvas', 'game');
export const hudLayer = new HudLayer(root);
export const huds = add('div', ''), trackName = add('div', 'trackname'), panel = add('div', 'panel');
trackName.hidden = true;
export const painter = new DomPainter(root, hudLayer, () => [trackName, ...huds.querySelectorAll('.pads'), panel]);

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
renderer.setScissorTest(true);
export const inputs = new Inputs(canvas);
export const menus = new Menus(panel, inputs, TRACKS);

// The picture is drawn small (240 lines on its short side) and stretched, as the old machines did.
// (Left alone it's 240 lines on the short side and never more than 640 on the long one; the options can set the pixel size instead.)
let bufW = 2, bufH = 2, grain = 1, filter = '';
function resize() {
  const w = root.clientWidth || 640, h = root.clientHeight || 480;
  const k = (settings.renderPx ? 1 / settings.renderPx : Math.min(1, 240 / Math.min(w, h), 640 / Math.max(w, h))) / grain;
  bufW = Math.max(2, Math.round(w * k)); bufH = Math.max(2, Math.round(h * k));
  renderer.setSize(bufW, bufH, false);
}
const applySettings = () => { resize(); hudLayer.resize(); sfx.applyVolume(); };
addEventListener('resize', applySettings);
menus.onSettings = applySettings;
menus.sound = (kind) => sfx.ui(kind);
resize();
menus.portraits = makePortraits(renderer, bufW, bufH);
// Browsers allow no sound until the page has been clicked, tapped or typed at.
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => sfx.unlock(), { capture: true });

// An event may have the picture made another way (looks/events): coarser, or through a coloured filter.
export function develop(look, ev) {
  const g = look.grain || 1, f = (typeof look.filter === 'function' ? look.filter(ev, game.clock) : look.filter) || '';
  if (g !== grain) { grain = g; resize(); }
  if (f !== filter) canvas.style.filter = filter = f;
}

// How the screen is shared: [left, top, width, height] as fractions, one per player.
export const LAYOUTS = [
  [[0, 0, 1, 1]],
  [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]],
  [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5]],
  [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
];
export const FULL = LAYOUTS[0][0];

// Black everywhere, before the players' parts of the screen are drawn on it.
export function wipe() {
  renderer.setViewport(0, 0, bufW, bufH); renderer.setScissor(0, 0, bufW, bufH);
  renderer.setClearColor(0x000000); renderer.clear();
}
// Draws one part of the screen: the race, as a camera sees it, or some other scene. over: on top of what's there already.
// inset: only this much of it ([left, top, width, height] as fractions), the rest being left as it was.
export function view(rect, camera, { scene, over, fixed, inset } = {}) {
  if (inset) rect = [rect[0] + inset[0] * rect[2], rect[1] + inset[1] * rect[3], inset[2] * rect[2], inset[3] * rect[3]];
  const x = Math.round(rect[0] * bufW), w = Math.round(rect[2] * bufW), h = Math.round(rect[3] * bufH), y = bufH - Math.round(rect[1] * bufH) - h;
  renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
  const aspect = (rect[2] * (root.clientWidth || 4)) / (rect[3] * (root.clientHeight || 3));
  // (A tall narrow picture needs a wider angle, unless the camera's angle is fixed.)
  if (camera.aspect !== aspect) { camera.aspect = aspect; if (!fixed) camera.fov = aspect < 1 ? 80 : 62; camera.updateProjectionMatrix(); }
  if (!scene) game.stage.fx.around(camera, lookOf(game.stage.race));
  if (over) { renderer.autoClear = false; renderer.clearDepth(); }
  renderer.render(scene || game.stage.scene, camera);
  renderer.autoClear = true;
}
