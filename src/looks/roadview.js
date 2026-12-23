// Everything in a race that isn't the scenery or a worm: item boxes, the things on the road (things.js has what each
// looks like), the random event (events/), and what goes with worms rather than with any one of those: chains, blood,
// and the hands that fetch them back. It only shows what the race says is there.
import * as THREE from '../../vendor/three.module.min.js';
import { canvasTex } from './scenery.js';
import { centreNear } from '../sim/track.js';
import { FALL_TIME, DEAD_TIME, DROP_PART, OUT_TIME, LIE_PART, BITE_TIME, BITE_LIE, PLASTER_PART, PAT_END, carried } from '../sim/acts.js';
import { VISIT } from '../sim/events/index.js';
import { THING } from '../sim/things/index.js';
import { CHAIN } from '../sim/events/pairs.js';
import { seesInDark } from '../sim/genes/index.js';
import { lam, lit, BOX, DISC } from './build.js';
import { makeHand } from './beasts.js';
import THING_LOOKS from './things.js';
import { lookOf } from './events/index.js';

const SKY_BOX = 26; // how tall a box of rain or snow is
const towards = (now, want, step) => now + Math.sign(want - now) * Math.min(Math.abs(want - now), step);

// Two stacked boxes of streaks or flakes that fall through each other, kept round whichever camera is drawing.
function falling(scene, n, make) {
  const g = new THREE.Group();
  for (const y of [0, SKY_BOX]) { const m = make(Array.from({ length: n }, () => [(Math.random() - 0.5) * 44, Math.random() * SKY_BOX, (Math.random() - 0.5) * 44])); m.position.y = y; g.add(m); }
  g.visible = false; scene.add(g);
  return g;
}
const points = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));

export class RoadView {
  constructor(scene, race) {
    this.scene = scene; this.race = race; this.time = 0; this.dt = 0;
    this.pools = {}; this.used = {}; this.onces = new Set(); this.event = 'none'; this.eyes = []; this.specials = {};
    this.wasBit = []; this.bits = []; this.spills = []; // blood: whose bite has been seen, what's flying, and the pools on the road
    this.hands = []; // one hand for each worm, made the first time it's needed
    // Item boxes: a spinning cube with a question mark on it.
    const tex = canvasTex(16, 16, (c) => {
      const g = c.createLinearGradient(0, 0, 16, 16);
      ['#f03030', '#f8e030', '#40c840', '#30a0f0', '#b050e0'].forEach((col, i) => g.addColorStop(i / 4, col));
      c.fillStyle = g; c.fillRect(0, 0, 16, 16);
      c.fillStyle = '#fff'; c.font = '900 14px "Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 8, 9);
    });
    const boxMat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, opacity: 0.9 });
    this.boxes = race.boxes.map((b) => { const m = new THREE.Mesh(BOX, boxMat); m.scale.setScalar(1.2); m.position.set(b.x, 1, b.z); scene.add(m); return m; });
    this.sky = {
      rain: falling(scene, 420, (l) => new THREE.LineSegments(points(l.flatMap(([x, y, z]) => [[x, y, z], [x + 0.15, y - 1.3, z]])), new THREE.LineBasicMaterial({ color: 0xc8dcff, transparent: true, opacity: 0.6, fog: false }))),
      money: falling(scene, 90, (l) => new THREE.LineSegments(points(l.flatMap(([x, y, z], i) => [[x, y, z], [x + 0.55 * Math.cos(i), y + 0.12, z + 0.55 * Math.sin(i)]])), new THREE.LineBasicMaterial({ color: 0x70d070, fog: false }))),
      snow: falling(scene, 380, (l) => new THREE.Points(points(l), new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, fog: false }))),
    };
    // The blood moon: a big red disc with darker seas on it, hung in the same part of the sky for every camera.
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, alphaTest: 0.5, map: canvasTex(32, 32, (c) => {
      c.clearRect(0, 0, 32, 32);
      c.fillStyle = '#d81818'; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill();
      c.fillStyle = '#a00c10'; for (const [x, y, r] of [[11, 11, 4], [20, 9, 2.5], [21, 20, 5], [10, 21, 2.5], [15, 16, 1.5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    }) }));
    this.moon.scale.set(150, 150, 1); this.moon.visible = false; scene.add(this.moon);
    // How far the sky's been turned the event's colour, how thick the fog is and how low the lights are, 0 to 1.
    this.tint = 0; this.tintTo = new THREE.Color(); this.deep = 0.6; this.murk = 0; this.dark = 0; this.dir = new THREE.Vector3();
    this.fogWas = [scene.fog.near, scene.fog.far]; this.lights = scene.children.filter((o) => o.isLight).map((o) => [o, o.intensity]);
  }

  // The next free one of a sort of model, made if there isn't one. (All of them are put away again before the next picture.)
  get(name, make) {
    const pool = this.pools[name] || (this.pools[name] = []), n = this.used[name] || 0;
    if (!pool[n]) { pool[n] = make(); this.scene.add(pool[n]); }
    this.used[name] = n + 1; pool[n].visible = true;
    return pool[n];
  }
  // A model made specially, for as long as it's asked for every time the picture's drawn with the same key (a track-long
  // stripe, say, or a ladder that follows the bends). When it isn't, it's thrown away.
  made(name, key, make) {
    let m = this.specials[name];
    if (m && m.key !== key) { this.drop(name); m = null; }
    if (!m) { m = this.specials[name] = { key, obj: make() }; this.scene.add(m.obj); }
    m.used = true;
    return m.obj;
  }
  drop(name) {
    this.scene.remove(this.specials[name].obj);
    this.specials[name].obj.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.material && !o.material.userData.shared) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    delete this.specials[name];
  }
  // Turns a model to face the way it's moved since the last picture.
  face(m, turn = 0) {
    const { x, z } = m.position, at = m.userData.at;
    if (at && this.dt > 0) { const dx = x - at[0], dz = z - at[1], d = dx * dx + dz * dz; if (d > 1e-5 && d < 25) m.rotation.y = Math.atan2(dx, dz) + turn; }
    m.userData.at = [x, z];
  }
  // Does something once in the course of an event, the first time it's asked to.
  once(name, fn) { if (!this.onces.has(name)) { this.onces.add(name); fn(); } }
  // Bits flying out from a place: n of them, a colour (or a choice of colours), and how fast they go out and up.
  spray(x, y, z, colours, { n = 14, speed = 4, up = 5, size = [0.22, 0.22, 0.22], wide = 0, tall = 0 } = {}) {
    const list = [].concat(colours);
    for (let i = 0; i < n; i++) {
      const colour = list[i % list.length], mat = this.paints?.[colour] || ((this.paints || (this.paints = {}))[colour] = lit(colour)), m = new THREE.Mesh(BOX, mat);
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + 0.65 * Math.random()), k = 0.6 + Math.random() * 0.8;
      m.position.set(x + Math.cos(a) * wide, y + (Math.random() - 0.5) * 2 * tall, z + Math.sin(a) * wide); m.scale.set(size[0] * k, size[1] * k, size[2] * k); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      this.scene.add(m); this.bits.push({ m, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.5 + Math.random() * 0.8) });
    }
  }
  // Something spilt, that spreads where it lies and stays there for the rest of the race.
  // (Each a hair higher than the last, so two that overlap don't flicker.)
  spill(x, z, colour, r) {
    const m = new THREE.Mesh(DISC, lit(colour, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03 + this.spills.length * 0.002, z); m.scale.setScalar(0.01); m.userData.r = r;
    this.scene.add(m); this.spills.push(m);
  }

  // Call before anything's drawn, and then update once the worms are where they should be.
  // eyes: the numbers of the worms being watched on this screen.
  begin(race, time, dt, eyes = []) {
    this.race = race; this.time = time; this.dt = dt; this.used = {}; this.eyes = eyes;
    if (race.weather.type !== this.event) { this.event = race.weather.type; this.onces.clear(); }
  }
  update() {
    const { race, time, dt } = this, ev = race.weather, look = lookOf(race);
    this.drawBits(race, dt);
    this.boxes.forEach((m, i) => { m.visible = race.boxes[i].t <= 0; m.rotation.set(time * 1.3, time * 1.9 + i, 0); m.position.y = 1 + 0.15 * Math.sin(time * 3 + i); });
    for (const t of race.things) {
      const how = THING_LOOKS[t.type];
      if (!how) continue;
      const m = this.get('thing ' + t.type, how.make);
      m.position.x = t.x; m.position.z = t.z;
      if (how.draw) how.draw(m, t, this, THING[t.type].n && t.n === undefined ? THING[t.type].n(t) : t.n); // (its one number: a guest is told it, the host works it out)
    }
    this.drawChains(race); this.drawVisit(race, ev, look); this.drawHands(race, time, dt);
    if (look.draw) look.draw(this, ev, race);
    for (const name in this.pools) for (let i = this.used[name] || 0; i < this.pools[name].length; i++) { this.pools[name][i].visible = false; this.pools[name][i].userData.at = null; }
    for (const name in this.specials) if (this.specials[name].used) this.specials[name].used = false; else this.drop(name);
    this.drawSky(look, dt);
  }

  // The light and the air: each event's colour fades in and out, fog closes in, and night turns the lights down.
  drawSky(look, dt) {
    for (const k in this.sky) this.sky[k].visible = look.falls === k;
    this.moon.visible = !!look.moon;
    if (look.tint !== undefined) { this.tintTo.set(look.tint); this.deep = look.deep || 0.6; }
    this.tint = towards(this.tint, look.tint !== undefined ? 1 : 0, dt * 0.8);
    this.murk = towards(this.murk, look.murky ? 1 : 0, dt * 1.2); this.dark = towards(this.dark, look.dark ? 1 : 0, dt * 1.2);
    const { scene } = this, was = scene.userData, k = this.tint * this.deep;
    if (was.sky) { scene.background.copy(was.sky).lerp(this.tintTo, k); scene.fog.color.copy(was.fog).lerp(this.tintTo, k); }
  }

  // Blood, where the were-wolf-worm has been at somebody, a pool of it that stays for the rest of the race; and whatever
  // else is flying about.
  drawBits(race, dt) {
    race.worms.forEach((w, i) => {
      const bit = w.fall > 0 && !!w.bit;
      if (bit && !this.wasBit[i]) { this.spray(w.x, 0.6, w.z, 0xc01010, { speed: 6, up: 6 }); this.spill(w.x, w.z, 0x900808, 1.5 + Math.random() * 0.5); }
      this.wasBit[i] = bit;
    });
    this.bits = this.bits.filter((b) => {
      b.vy -= 22 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt;
      if (b.m.position.y > 0.05) return true;
      this.scene.remove(b.m); return false;
    });
    for (const p of this.spills) if (p.scale.x < p.userData.r) p.scale.setScalar(Math.min(p.userData.r, p.scale.x + dt * 1.3));
  }

  // Every chain: a sagging row of links from one worm's neck to the other's.
  drawChains(race) {
    for (const a of race.worms) for (const bi of a.chains) {
      const b = race.worms[bi], N = 9;
      if (!b || b.idx < a.idx || a.out || b.out) continue;
      const d = Math.hypot(b.x - a.x, b.z - a.z), sag = Math.max(0, 1 - d / CHAIN.len) * 0.35, ya = 0.5 + (a.lift || 0), yb = 0.5 + (b.lift || 0);
      for (let i = 0; i < N; i++) {
        const u = (i + 0.5) / N, m = this.get('link', () => { const l = new THREE.Mesh(BOX, lam(0x8a8e98)); l.scale.set(0.16, 0.16, 0.42); return l; });
        m.position.set(a.x + (b.x - a.x) * u, Math.max(0.1, ya + (yb - ya) * u - sag * Math.sin(Math.PI * u)), a.z + (b.z - a.z) * u);
        m.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), i % 2 ? Math.PI / 2 : 0);
      }
    }
  }

  // The hand's visit: down with what it's brought, the deed, and away again. (For a chain, it comes down between the two
  // worms once they're side by side.)
  drawVisit(race, ev, look) {
    if (!look.held) return;
    const c = ev.chain, a = c && race.worms[c.a], b = c && race.worms[c.b], w = race.worms[ev.visit], t = ev.t - (c ? c.t0 : 0);
    const at = a && b ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : w;
    if (!at || t < 0) return;
    const m = this.get('hand with ' + ev.type, () => { const h = makeHand(), g = new THREE.Group(); look.held(g); h.add(g); h.userData.held = g; return h; });
    const down = Math.min(1, t / (VISIT.at - 0.35)), strike = Math.max(0, 1 - Math.abs(t - VISIT.at) / 0.18);
    // (It comes down hard at the moment itself, unless it's only holding something out. Either way it leaves without what it gave.)
    m.userData.held.visible = !(look.soft && t > VISIT.at + 0.3) && !(c && t > CHAIN.at);
    m.position.set(at.x, 5.2 + 30 * (1 - down) ** 2 - (look.soft ? 1.2 * down : 1.7 * strike) + Math.max(0, t - VISIT.at - 0.7) ** 2 * 26, at.z - 0.3);
  }

  // The hands that fetch worms back: one lowers a fallen worm onto the road again, pours a jug of water over one that's
  // baked, or patches up one that's been bitten; then it goes back up where it came from. (And two worms to be chained
  // that are too far apart are each carried to the spot by one.)
  drawHands(race, time, dt) {
    const ev = race.weather, c = ev.chain;
    race.worms.forEach((w, i) => {
      let h = this.hands[i];
      const busy = w.fall > 0 && !w.out && !w.nested, toted = !!c && c.far && ev.t < c.t0 && (i === c.a || i === c.b);
      if (!busy && !toted && !(h && h.visible)) return;
      if (!h) { h = this.hands[i] = makeHand(); this.scene.add(h); }
      const { jug, water, plaster } = h.userData;
      jug.visible = busy ? !!w.dead : toted ? false : jug.visible; water.visible = false; plaster.visible = false;
      if (!busy && toted) { h.visible = true; h.position.set(w.x, 1.75 + (w.lift || 0) + 26 * (1 - Math.min(1, ev.t / CHAIN.grab)) ** 2, w.z - 0.3); return; }
      if (!busy) { h.position.y += dt * 26; if (h.position.y > 40) h.visible = false; return; } // job done: away
      h.visible = true;
      if (w.bit) {
        // Down with a plaster, stick it on, three gentle pats, and away.
        const e = BITE_TIME - BITE_LIE - w.fall, down = Math.min(1, e / PLASTER_PART);
        if (e < 0) { h.visible = false; return; } // (not yet: it lies in its blood a while first)
        const pat = e > PLASTER_PART && e < PAT_END ? Math.abs(Math.sin(((e - PLASTER_PART) / (PAT_END - PLASTER_PART)) * Math.PI * 3)) : 0;
        plaster.visible = e < PLASTER_PART;
        h.position.set(w.x, 1.75 + 26 * (1 - down) ** 2 + pat * 0.9 + Math.max(0, e - PAT_END) * 6, w.z - 0.3);
      } else if (w.dead) {
        // Down beside the worm, tip the jug, pour, and straighten up again.
        const e = DEAD_TIME - w.fall, down = Math.min(1, e / 0.7), tip = Math.max(0, Math.min(1, (e - 0.7) / 0.4)) - Math.max(0, Math.min(1, (e - 2.1) / 0.4));
        h.position.set(w.x - 2.2, 4.4 + 26 * (1 - down) ** 2, w.z);
        jug.rotation.z = -tip * 1.25; water.visible = tip > 0.9;
        water.scale.set(0.4, 5.2, 0.4); water.position.set(2.75, -2.6 + 0.15 * Math.sin(time * 40), 0.4);
      } else {
        const p = centreNear(race.track, w.x, w.z);
        if (w.pit) {
          const e = FALL_TIME - w.fall;
          h.visible = e >= DROP_PART;
          h.position.set(p.x, 10.6 - 6.6 * Math.max(0, (e - DROP_PART) / (FALL_TIME - DROP_PART)), p.z - 0.3);
        } else {
          // Down to where the worm lies, then up and over the wall with it.
          const e = OUT_TIME - w.fall;
          if (e < LIE_PART) h.position.set(w.x, 1.1 + 28 * (1 - e / LIE_PART) ** 2, w.z - 0.3);
          else { const at = carried(w, p, (e - LIE_PART) / (OUT_TIME - LIE_PART)); h.position.set(at[0], at[2] + 0.6, at[1] - 0.3); }
        }
      }
    });
  }

  // Where the moon is for a given camera: up and to the right of wherever it's looking (level), so nobody can miss it,
  // and far off beyond the hills, so they stand in front of it. It rises as the sky turns. The answer goes in `out`.
  moonAt(camera, out) {
    camera.getWorldDirection(this.dir); this.dir.y = 0; this.dir.normalize();
    return out.set(camera.position.x + this.dir.x * 380 - this.dir.z * 110, camera.position.y + 195 * Math.min(1, this.tint * 1.3) - 65, camera.position.z + this.dir.z * 380 + this.dir.x * 110);
  }

  // Call before drawing each player's view. How far it can be seen, and by how much light, is up to the worm it's the view
  // of (w, if it's anybody's): one that sees in the dark sees through fog too. Rain and snow go wherever the camera is.
  around(camera, w) {
    const { fog } = this.scene, [near, far] = this.fogWas, blind = w && seesInDark(w) ? 0 : 1, murk = this.murk * blind;
    fog.near = near + (1.5 - near) * murk; fog.far = far + (15 - far) * murk;
    for (const [l, full] of this.lights) l.intensity = full * (1 - 0.8 * this.dark * blind);
    if (this.moon.visible) this.moonAt(camera, this.moon.position);
    for (const [k, speed] of [['rain', 34], ['snow', 5], ['money', 7]]) if (this.sky[k].visible) this.sky[k].position.set(camera.position.x, camera.position.y - SKY_BOX / 2 - ((this.time * speed) % SKY_BOX), camera.position.z);
  }
}
