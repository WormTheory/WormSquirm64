// The nest. A worm the bird has taken is brought here and fed to a chick, and the player whose worm it was
// watches that in place of the race, and then goes on watching the nest. Every feeding plays for everyone watching.
import * as THREE from '../../vendor/three.module.min.js';
import { lam } from './build.js';
import { makeBird, flap } from './beasts.js';

export class NestView {
  constructor() {
    const scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88c8f0);
    scene.add(new THREE.AmbientLight(0xffffff, 2.2));
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.6); sun.position.set(3, 8, 5); scene.add(sun);
    this.camera = new THREE.PerspectiveCamera(46, 4 / 3, 0.2, 200);
    this.camera.position.set(0, 4.2, 9.5); this.camera.lookAt(0, 1.6, 0);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
    this.backdrop = [];
    // The nest hangs in the sky from a balloon on either side, which is why it can look down on the race.
    for (const [side, colour] of [[-1, 0xe03838], [1, 0x3878e8]]) {
      const balloon = add(new THREE.SphereGeometry(1.25, 8, 6), lam(colour), side * 3.5, 4.5, 0); balloon.scale.y = 1.2;
      add(new THREE.ConeGeometry(0.22, 0.3, 5), lam(colour), side * 3.5, 2.9, 0);                          // its knot
      const string = add(new THREE.CylinderGeometry(0.035, 0.035, 2.7, 4), lam(0xf4f0e0), side * 2.85, 1.8, 0); // down to the rim of the nest
      string.rotation.z = -side * 0.5; // (leaning out, from the rim up to the balloon's knot)
    }
    this.sky = scene.background;
    add(new THREE.TorusGeometry(2.1, 0.6, 5, 9), lam(0x8a6a3a), 0, 0.5, 0).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(2.1, 1.6, 0.5, 9), lam(0x6a4e28), 0, 0.2, 0);
    // Three chicks, all mouth.
    const ball = new THREE.SphereGeometry(1, 7, 5);
    this.chicks = [-1.1, 0, 1.1].map((x, i) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(ball, lam(0xf0d048)); body.scale.set(0.62, 0.7, 0.62);
      g.userData.body = body;
      // The beak: two halves on the front of the face, under the eyes, pointing at whoever's looking.
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.46, 4), lam(0xf08020)), bottom = top.clone();
      top.position.set(0, 0.14, 0.72); bottom.position.set(0, 0.06, 0.72);
      for (const ex of [-0.22, 0.22]) { const e = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: 0x101010 })); e.scale.setScalar(0.07); e.position.set(ex, 0.3, 0.52); g.add(e); }
      g.add(body, top, bottom);
      g.position.set(x, 1.1, i === 1 ? 0.5 : 0);
      g.userData = { top, bottom, body, dead: false };
      scene.add(g);
      return g;
    });
    this.parent = makeBird(5.5);
    this.parent.visible = false;
    scene.add(this.parent);
    // The worms in the parent's beak: a short string of blobs for each, coloured for whoever it was.
    this.strands = []; this.strandGeo = ball;
    this.queue = []; this.now = null; this.fed = 0; this.onGulp = null;
    // Once the first worm has been fed, the view turns to look down on the race from the nest: the race is drawn first,
    // and the nest, its branch and the chicks are drawn over it, in the way. watching says that's so.
    this.watching = false;
    this.raceCam = new THREE.PerspectiveCamera(52, 4 / 3, 0.5, 900);
    this.eye = new THREE.Vector3();
  }

  // Another worm for the chicks.
  // (stamp: when it was taken. Worms taken at the same moment, a chain gang, come in one beakful: one feeding.)
  // item: { color, mode, poison }. mode 'eat': a chick swallows it. 'spat': a chick swallows it and it comes straight
  // back up (it's covered in spikes). 'visit': there's no chick left alive, so it's dropped in the nest and jumps out.
  // A poisonous worm kills the chick that takes it.
  feed(item, stamp) {
    const last = this.queue[this.queue.length - 1];
    if (last && stamp !== undefined && last.stamp === stamp) last.items.push(item); else this.queue.push({ stamp, items: [item] });
  }

  // Makes the number of chicks alive agree with the race's count, once nothing's being fed (two poisonous worms
  // in one beakful do for two chicks, and only one of them was seen to eat).
  settle(alive) {
    if (this.now || this.queue.length) return;
    while (this.chicks.filter((c) => !c.userData.dead).length > Math.max(0, alive)) this.kill(this.chicks.find((c) => !c.userData.dead));
  }

  // A chick that ate something poisonous: it goes green and falls over, and that's that.
  kill(c) { c.userData.dead = true; c.userData.body.material = lam(0x7a9a58); }

  // From now on: no sky behind the nest (the race is there instead), and the camera sits behind the chicks
  // looking out over their heads, so they fill the bottom of the picture.
  setWatching() {
    this.watching = true;
    this.scene.background = null;
    for (const m of this.backdrop) m.visible = false;
    this.camera.position.set(0.4, 2.6, 5.6); this.camera.lookAt(0, 2.9, 0); this.camera.updateProjectionMatrix();
  }

  // Points the camera that looks down on the race: from high up to one side, at the middle of the worms still racing.
  watch(race, dt) {
    let x = 0, z = 0, n = 0;
    for (const w of race.worms) if (!w.out) { x += w.x; z += w.z; n++; }
    if (!n) return;
    const k = 1 - Math.exp(-dt * 1.5);
    this.eye.x += (x / n - this.eye.x) * k; this.eye.z += (z / n - this.eye.z) * k;
    this.raceCam.position.set(this.eye.x + 16, 30, this.eye.z + 34);
    this.raceCam.lookAt(this.eye.x, 0, this.eye.z);
  }

  update(time, dt) {
    if (!this.now && this.queue.length) {
      const meal = this.queue.shift().items.slice(0, 8);
      // (The next chick along that's still alive gets it; with none alive, it's dropped in the middle of the nest.)
      let chick = -1;
      for (let k = 0; k < 3 && chick < 0; k++) { const i = (this.fed + k) % 3; if (!this.chicks[i].userData.dead) chick = i; }
      this.fed++;
      this.now = { t: 0, chick: chick < 0 ? 1 : chick, eater: chick >= 0, n: meal.length, items: meal };
      // A string of blobs for each worm in the beak, made as they're first needed.
      while (this.strands.length < meal.length) { const mat = lam(0xe88aa0); this.strands.push({ mat, balls: Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(this.strandGeo, mat); m.scale.setScalar(0.2 - i * 0.012); m.visible = false; this.scene.add(m); return m; }) }); }
      meal.forEach((it, k) => this.strands[k].mat.color.setHex(it.color));
    }
    const f = this.now;
    this.chicks.forEach((c, i) => {
      // They cheep (beaks opening and shutting) all the time, and gape wide when food's coming.
      if (c.userData.dead) {
        // (On its side in the nest, beak shut.)
        c.userData.top.rotation.x = c.userData.bottom.rotation.x = Math.PI / 2;
        c.rotation.z += (1.45 - c.rotation.z) * Math.min(1, dt * 6); c.position.y += (0.85 - c.position.y) * Math.min(1, dt * 6);
        return;
      }
      const eating = f && f.eater && f.chick === i, open = eating && f.t < 3.4 ? 0.9 : 0.25 + 0.25 * Math.sin(time * 7 + i * 2);
      c.userData.top.rotation.x = Math.PI / 2 - open; c.userData.bottom.rotation.x = Math.PI / 2 + open; // (a cone points up: a quarter turn lays it forwards)
      c.position.y = 1.1 + 0.08 * Math.sin(time * 9 + i * 1.7) + (eating && f.t > 3.4 && f.t < 3.9 ? 0.25 * Math.sin((f.t - 3.4) * Math.PI * 2) : 0);
    });
    this.parent.visible = !!f;
    // (A worm that's swallowed is gone at the gulp. One that's spat out is gone for a moment and then back; one that's only visiting never goes.)
    this.strands.forEach((s, k) => s.balls.forEach((m) => { const mode = f && k < f.n ? (f.eater ? f.items[k].mode : 'visit') : ''; m.visible = !!mode && (f.t < 3.4 || mode === 'visit' || (mode === 'spat' && f.t > 3.75)); }));
    if (!f) return;
    f.t += dt;
    // The parent flies in, hovers over a chick, drops the worm in, and leaves.
    const c = this.chicks[f.chick].position, inK = Math.min(1, f.t / 2), outK = Math.max(0, (f.t - 4) / 2), e = 1 - (1 - inK) ** 2;
    const px = c.x - 9 * (1 - e) + 10 * outK * outK, py = 3.6 + 5 * (1 - e) + 5 * outK * outK;
    this.parent.position.set(px, py + 0.15 * Math.sin(time * 12), c.z - 0.2);
    this.parent.rotation.y = Math.PI / 2 - 0.5;
    flap(this.parent, time, 14);
    const drop = Math.max(0, Math.min(1, (f.t - 2.6) / 0.8));
    // (Several at once hang side by side, fanned out a little.)
    for (let k = 0; k < f.n; k++) this.strands[k].balls.forEach((m, i) => {
      const hang = 0.26 * i, fan = (k - (f.n - 1) / 2) * 0.34;
      m.position.set(px + 1.6 + fan * (0.4 + i * 0.12) + 0.12 * Math.sin(time * 11 + i + k), py + 0.4 - hang - drop * (py - c.y - 0.2 - hang * 0.5), c.z + 0.1 + fan * 0.6);
    });
    // After the drop: a spat-out worm shoots back up out of the chick and away; a visitor lies in the nest a moment and
    // then jumps out over the side.
    for (let k = 0; k < f.n; k++) {
      const mode = f.eater ? f.items[k].mode : 'visit', after = f.t - 3.4;
      if (mode === 'eat' || after <= 0) continue;
      this.strands[k].balls.forEach((m, i) => {
        const fan = (k - (f.n - 1) / 2) * 0.5;
        if (mode === 'spat') { const u = Math.max(0, after - 0.35); m.position.set(c.x + fan + 0.9 * u * u, c.y + 0.5 + 7 * u - 2 * u * u - i * 0.2 * Math.min(1, u * 3), c.z + 0.4 + 1.5 * u); }
        else if (after < 1.1) m.position.set(c.x + fan + (i - 3) * 0.2, 0.95 + 0.06 * Math.sin(time * 20 + i), c.z + 0.5);
        else { const u = after - 1.1; m.position.set(c.x + fan + (i - 3) * 0.2 * Math.max(0, 1 - u * 2), 0.95 + 6 * u - 7 * u * u - i * 0.18 * Math.min(1, u * 3), c.z + 0.5 + 5 * u); }
      });
    }
    if (f.t > 3.4 && !f.gulped) { f.gulped = true; if (this.onGulp && f.eater) this.onGulp(); }
    // (Poison takes a moment to work.)
    if (f.t > 4.3 && f.eater && !f.poisoned && f.items.some((it) => it.poison)) { f.poisoned = true; this.kill(this.chicks[f.chick]); }
    if (f.t > 6.2) { this.now = null; this.setWatching(); }
  }
}
