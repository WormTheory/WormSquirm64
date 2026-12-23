// The medal ceremony at the end of a Grand Prix: a podium past the finish line, the top three dancing on it, and a
// few words from each, bronze first. What a worm says depends on who it is: every worm has one loud, simple
// personality and a voice of its own, and they're the same every time.
import * as THREE from '../../vendor/three.module.min.js';
import { pointAt } from '../sim/track.js';
import { noStates, KEPT } from '../sim/states.js';
import { clearEvent } from '../sim/events/index.js';
import { charOf, hex } from '../characters.js';
import { personaOf, speechFor } from '../personas.js';
import { FRACTION } from '../ui/hud.js';
import * as sfx from '../sound/audio.js';

const MEDALS = [['GOLD', 0xf0c020, 1.7], ['SILVER', 0xc8ccd4, 1.2], ['BRONZE', 0xc07838, 0.8]];
const FONT = '"Arial Black","Arial Bold",Impact,"Helvetica Neue",sans-serif';

// top: the first three of the final standings, best first: each { w (the worm in the race), view (its model), and
// what's become of it (gone, chained, money, scarlet) }. done is called when it's over.
export class Ceremony {
  constructor({ scene, race, views, top, layer, cup, done }) {
    this.layer = layer; this.done = done; this.cup = cup; this.t = 0; this.stage = -1; this.at = 0; this.shown = 0; this.over = false;
    this.camera = new THREE.PerspectiveCamera(48, 4 / 3, 0.5, 900);
    const tr = race.track, c = pointAt(tr, 9, 0);
    this.fx = c.tx; this.fz = c.tz; this.nx = c.tz; this.nz = -c.tx; this.cx = c.x; this.cz = c.z;
    // Everything else is cleared off: nobody else on the road, no weather, no chains.
    clearEvent(race.weather); race.weather.next = Infinity; race.weather.on = false;
    race.things = [];
    for (const w of race.worms) { w.out = true; w.chains = []; }
    // The podium: gold in the middle, silver to one side, bronze to the other, each its own height.
    this.spots = top.map((e, k) => {
      const [, colour, h] = MEDALS[k], side = [0, -1, 1][k] * 3.7, x = c.x + this.nx * side, z = c.z + this.nz * side;
      const block = new THREE.Mesh(new THREE.BoxGeometry(3.5, h, 3.5), new THREE.MeshLambertMaterial({ color: 0xf4f0e8 }));
      block.position.set(x, h / 2, z); block.rotation.y = Math.atan2(this.fx, this.fz);
      const band = new THREE.Mesh(new THREE.BoxGeometry(3.56, Math.min(0.5, h * 0.5), 3.56), new THREE.MeshLambertMaterial({ color: colour }));
      band.position.set(x, h - 0.32, z); band.rotation.y = block.rotation.y;
      scene.add(block, band);
      const w = e.w;
      Object.assign(w, noStates(), Object.fromEntries([...KEPT, 'heat'].map((k) => [k, w[k]])), { out: false, finished: true, x, z, lift: 0, fall: 0, spot: null });
      views[w.idx].group.position.y = h;
      views[w.idx].winT = 0; views[w.idx].tight = 0.5;
      // A worm that was eaten is there as a ghost: pale, see-through, and not quite touching the podium.
      if (e.gone) {
        const ghost = new THREE.MeshLambertMaterial({ color: 0xdcecff, emissive: 0x506078, transparent: true, opacity: 0.45, depthWrite: false });
        const dark = new THREE.MeshBasicMaterial({ color: 0x182030, transparent: true, opacity: 0.6 });
        views[w.idx].group.traverse((o) => {
          if (!o.isMesh) return;
          const m = o.material;
          if (m.transparent && m.color.getHex() === 0) { o.visible = false; o.userData.gone = true; return; } // (and it casts no shadow)
          o.material = m.isMeshBasicMaterial && m.color.getHex() === 0x101010 ? dark : ghost;
        });
      }
      return { x, z, h, e, view: views[w.idx], name: (e.gone ? 'Ghost of ' : '') + charOf(w).name + (w.cuts ? ' ' + FRACTION[w.cuts] : ''), colour: hex(charOf(w).color), voice: personaOf(w).voice, text: speechFor({ ...w, ...e }, k), medal: MEDALS[k][0], medalColour: hex(colour) };
    });
    // Bronze speaks first, gold last.
    this.order = this.spots.map((_, k) => k).reverse();
  }

  // ok: somebody pressed a button, to hurry it along.
  step(dt, ok) {
    this.t += dt; this.at += dt;
    if (this.over) return;
    const s = this.stage < 0 ? null : this.spots[this.order[this.stage]];
    if (!s) {
      // Before the speeches, a look at the whole podium.
      if (this.at > 2.6 || ok) this.next();
    } else {
      const before = Math.floor(this.shown);
      this.shown = Math.min(s.text.length, this.shown + s.voice.rate * dt);
      // A noise for every other letter as it appears, in that worm's voice.
      for (let i = before; i < Math.floor(this.shown); i++) if (i % 2 === 0 && /[a-z0-9]/i.test(s.text[i])) sfx.blip(s.voice, s.text.charCodeAt(i));
      const full = this.shown >= s.text.length;
      if (full && this.hold === undefined) this.hold = this.at;
      if (ok && !full) { this.shown = s.text.length; } else if ((full && this.at - this.hold > 2.6) || (ok && full)) this.next();
    }
    this.aim(dt);
    this.draw();
    this.haunt();
  }

  next() {
    this.stage++; this.at = 0; this.shown = 0; this.hold = undefined;
    if (this.stage >= this.order.length) { this.over = true; this.done(); }
  }

  // Ghosts hover, and stay shadowless whatever the dance does.
  haunt() {
    for (const s of this.spots) if (s.e.gone) { s.view.group.position.y = s.h + 0.55 + 0.22 * Math.sin(this.t * 2.2); for (const sh of s.view.shadows) sh.visible = false; }
  }

  // The camera: back from the podium to take it all in, or up close in front of whoever's speaking: near enough that they
  // fill the picture between the medal over them and the words under them, and no nearer, however high they rear up.
  aim(dt = 0.016) {
    const s = this.stage < 0 || this.over ? null : this.spots[this.order[this.stage]], sway = Math.sin(this.t * 0.5);
    if (s) {
      const top = Math.max(...s.view.meshes.map((m) => m.position.y + m.scale.y)) + 0.5;
      if (this.on !== s) { this.on = s; this.tall = top; }
      this.tall += (top - this.tall) * (1 - Math.exp(-(top > this.tall ? 7 : 0.5) * dt)); // (it's quick to back off, and slow to come in again)
    }
    const back = s ? Math.max(6.5, (this.tall + 0.3) / 0.46) : 0, eye = s ? s.h + this.tall / 2 - 0.05 * back : 0; // (at that distance the picture's 0.89 times as high as it is away, and about half of that is free)
    const want = s
      ? [s.x + this.fx * back + this.nx * sway * 1.2, eye + 1.7, s.z + this.fz * back + this.nz * sway * 1.2, s.x, eye, s.z]
      : [this.cx + this.fx * 15 + this.nx * sway * 3, 5.5, this.cz + this.fz * 15 + this.nz * sway * 3, this.cx, 1.6, this.cz];
    if (!this.cam) this.cam = want;
    const k = 1 - Math.exp(-4 * dt);
    this.cam = this.cam.map((v, i) => v + (want[i] - v) * k);
    this.camera.position.set(this.cam[0], this.cam[1], this.cam[2]);
    this.camera.lookAt(this.cam[3], this.cam[4], this.cam[5]);
  }

  // The words, on the HUD's own small canvas: a title to begin with, then a box with the medal, the name and the speech.
  draw() {
    const L = this.layer, c = L.ctx, W = L.W, H = L.H, m = Math.min(W, H);
    const font = (size) => { c.font = `italic 900 ${Math.round(size)}px ${FONT}`; };
    const text = (str, x, y, size, fill, align = 'left') => { font(size); c.textAlign = align; c.textBaseline = 'top'; c.lineJoin = 'round'; c.lineWidth = Math.max(2, size * 0.2); c.strokeStyle = '#000'; c.strokeText(str, Math.round(x), Math.round(y)); c.fillStyle = fill; c.fillText(str, Math.round(x), Math.round(y)); };
    c.save();
    const s = this.stage < 0 || this.over ? null : this.spots[this.order[this.stage]];
    if (!s) {
      const big = Math.max(14, m * 0.1);
      text('MEDAL CEREMONY', W / 2, H * 0.1, big, '#ffe24a', 'center');
      text(this.cup.toUpperCase(), W / 2, H * 0.1 + big * 1.15, big * 0.5, '#fff', 'center');
    } else {
      const size = Math.max(8, m * 0.042), pad = size * 0.8, bw = Math.min(W - 8, m * 1.5), bx = (W - bw) / 2;
      // Wrapped to the box.
      font(size);
      const lines = []; let line = '';
      for (const word of s.text.split(' ')) { const t = line ? line + ' ' + word : word; if (c.measureText(t).width > bw - pad * 2 && line) { lines.push(line); line = word; } else line = t; }
      lines.push(line);
      const bh = pad * 2 + size * 1.5 + lines.length * size * 1.25, by = H - bh - Math.max(4, m * 0.03) - L.inset.b;
      c.fillStyle = 'rgba(12,16,34,.82)'; c.fillRect(bx, by, bw, bh);
      c.lineWidth = 2; c.strokeStyle = s.medalColour; c.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      text(s.name.toUpperCase(), bx + pad, by + pad * 0.7, size * 1.1, s.colour);
      // Which medal, across the top of the screen, beside a medal: a ribbon and a disc, drawn none too carefully.
      const big = Math.max(14, m * 0.1), r = big * 0.52, label = s.medal, top = Math.max(4, m * 0.04) + L.inset.t;
      font(big);
      const tw = c.measureText(label).width, mx = Math.round((W - tw) / 2 - r * 1.5), my = Math.round(top + big * 0.72);
      c.lineWidth = 2; c.strokeStyle = '#000'; c.lineJoin = 'miter';
      for (const [side, colour] of [[-1, '#d82818'], [1, '#2860e8']]) {
        c.beginPath(); c.moveTo(mx + side * r * 0.15, my - r * 0.5); c.lineTo(mx + side * r * 0.95, my - r * 2); c.lineTo(mx + side * r * 0.35, my - r * 2.05); c.lineTo(mx - side * r * 0.25, my - r * 0.7); c.closePath();
        c.fillStyle = colour; c.fill(); c.stroke();
      }
      c.beginPath(); c.arc(mx + 1, my, r, 0, 7); c.fillStyle = s.medalColour; c.fill(); c.stroke();
      c.beginPath(); c.arc(mx + 1, my, r * 0.62, 0.3, 5.9); c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke();
      text(String(3 - this.stage > 0 ? ['1', '2', '3'][this.order[this.stage]] : ''), mx + 1, my - r * 0.62, r * 1.15, '#fff', 'center');
      text(label, mx + r * 1.5, top, big, s.medalColour);
      let left = Math.floor(this.shown);
      lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; if (part) text(part, bx + pad, by + pad + size * 1.5 + i * size * 1.25, size, '#fff'); });
    }
    c.restore();
  }
}
