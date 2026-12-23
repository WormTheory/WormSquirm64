// The look and sound of a visit from the hand: what it brings, held in its fingers, which end about 1 below the middle
// of the hand. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { CLONE } from '../../sim/events/hand.js';
import { VISIT } from '../../sim/events/index.js';
import { GENE_NAMES } from '../../sim/genes/index.js';
import { terminal } from './screen.js';
import { canvasTex } from '../scenery.js';
import { makeHand } from '../beasts.js';
import { lam, lit, model, part, melt, rod, BLACK, BALL, BOX, CONE, TUBE, RING } from '../build.js';
import { siren, clang, till, whoosh, clunk, fizz, tada, scrub, poof, sad, tune, thud } from '../../sound/noises.js';

const paper = (w, h, draw) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(w, h, draw) });
// A syringe: clear, with something of a given colour in it.
const syringe = (juice) => (g) => {
  part(g, TUBE, lit(juice), 0, -1.9, 0.35, 0.22, 1, 0.22); part(g, TUBE, lam(0xe8f4f8, { transparent: true, opacity: 0.55 }), 0, -1.6, 0.35, 0.3, 1.7, 0.3);
  part(g, TUBE, lam(0xc8ccd4), 0, -3, 0.35, 0.035, 1.2, 0.035); part(g, TUBE, lam(0x30343c), 0, -0.7, 0.35, 0.42, 0.12, 0.42);
};
// The evil clone's tank: a glass tube of glowing green on a dark base, a shape of a worm inside, and a hand to lower it.
const makeTank = () => model((g) => {
  const dark = lam(0x2a2e38), hand = makeHand();
  part(g, new THREE.CylinderGeometry(1.25, 1.4, 0.5, 10), dark, 0, 0.25, 0); part(g, new THREE.CylinderGeometry(1.25, 1.1, 0.4, 10), dark, 0, 4.1, 0);
  for (let i = 0; i < 6; i++) part(g, BALL, lit(0x0c3a18), 0.18 * Math.sin(i * 1.3), 3.3 - i * 0.48, 0.12 * Math.cos(i * 1.7), 0.34 - i * 0.025);
  const fluid = part(g, new THREE.CylinderGeometry(1.02, 1.02, 3.4, 12), lit(0x38ff58, { transparent: true, opacity: 0.6, depthWrite: false }));
  part(g, new THREE.CylinderGeometry(1.1, 1.1, 3.4, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xc8ffd8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), 0, 2.2, 0);
  hand.position.set(0, 6.1, -0.3); g.add(hand);
  return { fluid, hand };
});

// One of the shell game's cups, upside down, big enough for a worm to be under.
const makeCup = () => {
  const cup = melt(model((g) => { const red = lam(0xd82828); part(g, new THREE.CylinderGeometry(1.55, 2.35, 4.4, 12), red, 0, 2.2, 0); part(g, new THREE.CylinderGeometry(2.5, 2.5, 0.35, 12), lam(0xf4f0e8), 0, 0.2, 0); part(g, new THREE.CylinderGeometry(2.02, 2.16, 0.7, 12), lam(0xf8c820), 0, 2.1, 0); part(g, new THREE.CylinderGeometry(1.3, 1.3, 0.1, 12), lam(0xa01818), 0, 4.42, 0); }));
  const hand = makeHand(); hand.position.set(0, 5.4, -0.3); cup.add(hand); cup.userData.hand = hand;
  return cup;
};
// The claw: a motor on a cable, and three prongs that hang from it.
const makeClaw = () => model((g) => {
  const steel = lam(0xb8c0cc), dark = lam(0x30343c);
  part(g, BOX, dark, 0, 31, 0, 0.16, 60, 0.16); part(g, TUBE, lam(0xe8b818), 0, 1.7, 0, 0.75, 1, 0.75); part(g, TUBE, dark, 0, 1.1, 0, 0.9, 0.3, 0.9);
  return { prongs: [0, 1, 2].map((k) => { const arm = new THREE.Group(), turn = new THREE.Group(); turn.rotation.y = k * 2.094; turn.position.y = 1.1; arm.position.z = 0.6; part(arm, BOX, steel, 0, -0.75, 0.55, 0.26, 1.9, 0.26, -0.6); part(arm, BOX, steel, 0, -1.95, 0.75, 0.24, 1.3, 0.24, 0.55); turn.add(arm); g.add(turn); return arm; }) };
});
const CABLE = [lam(0xf0c818), lam(0x20242c)], SPARK = lit(0xfff8a0);

export default {
  split: { sting: [330, 330, 247], held: (g) => { part(g, BOX, lam(0xd8dce4), 0, -2.6, 0.35, 0.12, 3, 1.1); part(g, BOX, lam(0x3a2414), 0, -0.7, 0.35, 0.3, 1.1, 0.5); } },
  check: { sting: [784, 988, 1175, 1568], soft: true, held: (g) => { part(g, new THREE.PlaneGeometry(2.6, 1.2), paper(64, 30, (c) => {
    c.fillStyle = '#f0f4e0'; c.fillRect(0, 0, 64, 30); c.strokeStyle = '#2a7a3a'; c.lineWidth = 2; c.strokeRect(2, 2, 60, 26);
    c.fillStyle = '#1a5a2a'; c.font = '900 15px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$30.00', 32, 16);
  }), 0, -1.7, 0.4); } },
  // A branding iron, red hot.
  brand: { sting: [440, 415, 392, 370], held: (g) => { part(g, BOX, lam(0x30343c), 0, -2.1, 0.35, 0.18, 2.6, 0.18); part(g, BOX, lit(0xff5a1c), 0, -3.45, 0.35, 0.9, 0.2, 0.9); } },
  clone: { sting: [175, 185, 175, 131], held: syringe(0x40ff60), draw(v, ev) {
    const c = ev.clone, t = ev.t;
    if (!c || t < CLONE.down[0]) return;
    if (t >= CLONE.out) { v.once('tank', () => v.spray(c.x, 1.8, c.z, 0xc8ffe0, { n: 22, speed: 6, up: 5, size: [0.35, 0.09, 0.48], wide: 1.1, tall: 1.4 })); return; } // out it comes: glass everywhere
    const m = v.get('tank', makeTank), u = m.userData, down = Math.min(1, (t - CLONE.down[0]) / (CLONE.down[1] - CLONE.down[0])), drained = Math.max(0, Math.min(1, (t - CLONE.drain[0]) / (CLONE.drain[1] - CLONE.drain[0])));
    // (The hand lets go once it's down, and the fluid runs out of the bottom; near the end the tank shakes.)
    m.position.set(c.x + (t > CLONE.drain[1] - 0.5 ? 0.08 * Math.sin(v.time * 70) : 0), 34 * (1 - down) ** 2, c.z);
    u.hand.position.y = 6.1 + Math.max(0, t - CLONE.down[1]) * 26;
    u.fluid.scale.y = Math.max(0.02, 1 - drained); u.fluid.position.y = 0.5 + 1.7 * u.fluid.scale.y;
  } },
  // Once the needle's in, the screen says what it did.
  gene: { sting: [523, 622, 740, 880], held: syringe(0xb050f0), overlay(pen, ev) { if (ev.gene >= 0 && ev.t >= VISIT.at) terminal(pen, '> MUTATION DETECTED: ' + GENE_NAMES[ev.gene], ev.t - VISIT.at); } },
  // A fishing rod's hook, on its line.
  fisher: { sting: [587, 659, 587, 440], held: (g) => { part(g, BOX, lam(0xf4f0e0), 0, -1.9, 0.35, 0.05, 2.4, 0.05); part(g, new THREE.TorusGeometry(0.4, 0.09, 5, 9, Math.PI * 1.35), lam(0xb8bcc8), 0, -3.4, 0.35, 1, 1, 1, 0, 0, Math.PI * 0.95); part(g, CONE, lam(0xb8bcc8), -0.36, -3.2, 0.35, 0.14, 0.32, 0.14); part(g, BALL, lam(0xe03828), 0, -1.4, 0.35, 0.24); } },
  // Two fat arrows, one each way.
  swapmeet: { sting: [523, 659, 523, 659], held: (g) => { for (const s of [-1, 1]) { part(g, BOX, lam(s < 0 ? 0xf8d020 : 0x40a0f0), 0, -1.8 + s * 0.4, 0.35, 1.5, 0.3, 0.2); part(g, CONE, lam(s < 0 ? 0xf8d020 : 0x40a0f0), s * 1, -1.8 + s * 0.4, 0.35, 0.42, 0.7, 0.2, 0, 0, -s * Math.PI / 2); } } },
  // A lipstick, wound out.
  makeover: { sting: [784, 988, 784, 1175], held: (g) => { part(g, TUBE, lam(0xd8b040), 0, -1.3, 0.35, 0.36, 1.1, 0.36); part(g, TUBE, lam(0x202028), 0, -0.6, 0.35, 0.42, 0.7, 0.42); part(g, TUBE, lam(0xe01848), 0, -2.1, 0.35, 0.26, 0.7, 0.26); part(g, CONE, lam(0xe01848), 0, -2.6, 0.35, 0.26, 0.5, 0.26, Math.PI); } },
  // A form in triplicate, stamped.
  tax: { sting: [220, 220, 208, 196], soft: true, held: (g) => { for (let i = 0; i < 3; i++) part(g, new THREE.PlaneGeometry(1.7, 2.2), paper(34, 44, (c) => {
    c.fillStyle = ['#f4d0d0', '#f8f0b0', '#f8f8f0'][i]; c.fillRect(0, 0, 34, 44); c.fillStyle = '#404850'; for (let y = 8; y < 32; y += 4) c.fillRect(4, y, y % 8 ? 18 : 25, 1);
    c.save(); c.translate(17, 30); c.rotate(-0.35); c.strokeStyle = c.fillStyle = '#d01818'; c.lineWidth = 1.5; c.strokeRect(-13, -6, 26, 12); c.font = '900 9px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DUE', 0, 1); c.restore();
  }), (i - 1) * 0.16, -2 + (i - 1) * 0.1, 0.3 + i * 0.06, 1, 1, 1, 0, 0, (1 - i) * 0.08); } },
  // A loop of rope.
  knot: { sting: [392, 370, 349, 330], held: (g) => { const rope = lam(0xc8a060); part(g, BOX, rope, 0, -1.5, 0.35, 0.18, 1.4, 0.18); part(g, RING, rope, -0.25, -2.6, 0.35, 0.5); part(g, RING, rope, 0.3, -2.7, 0.35, 0.45, 0.45, 0.45, 0.5, 0.6); part(g, BOX, rope, 0.35, -3.4, 0.35, 0.16, 0.8, 0.16, 0, 0, 0.4); } },
  // A bundle, hung from a cloth, with a face in it.
  adoption: { sting: [659, 784, 880, 784], soft: true, held: (g) => { const cloth = lam(0x90d0ff); part(g, CONE, cloth, 0, -1.5, 0.35, 0.5, 1, 0.5); part(g, BALL, cloth, 0, -2.4, 0.35, 0.85, 0.7, 0.7); part(g, BALL, lam(0xf0b8c0), 0, -2.35, 0.85, 0.42); for (const s of [-1, 1]) part(g, BALL, BLACK, s * 0.16, -2.25, 1.24, 0.07); } },
  // A tube of glue.
  fused: { sting: [262, 311, 262, 233], held: (g) => { part(g, BOX, lam(0xf0f0f0), 0, -1.4, 0.35, 1, 1.5, 0.5); part(g, BOX, lam(0xe03828), 0, -1.4, 0.35, 1.02, 0.5, 0.52); part(g, CONE, lam(0xf0c030), 0, -2.6, 0.35, 0.3, 0.9, 0.3, Math.PI); } },
  shells: { sting: [330, 392, 330, 392, 494], cues: { cup: thud, slide: whoosh }, draw(v, ev) {
    for (let i = 0; i + 3 < ev.data.length; i += 4) {
      const m = v.get('cup', makeCup), [x, z, high] = ev.data.slice(i, i + 3), at = m.userData.at;
      // (A hand's on each of them while it's being moved.)
      if (at && v.dt > 0) m.userData.busy = Math.hypot(x - at[0], z - at[1]) > 0.02 ? 0.12 : Math.max(0, (m.userData.busy || 0) - v.dt);
      m.userData.at = [x, z]; m.position.set(x, high, z);
      const { hand } = m.userData, up = high > 0.05 || m.userData.busy > 0 ? 0 : 1;
      hand.position.y += (5.4 + up * 26 - hand.position.y) * Math.min(1, v.dt * (up ? 5 : 16));
    }
  } },
  // A cable from one worm's head to the other's, sagging, and sparking all along.
  wires: { sting: fizz, cues: { fizz }, draw(v, ev, race) {
    const [a, b] = ev.data.map((i) => race.worms[i]), N = 16;
    if (!a || !b || a.out || b.out) return;
    const far = Math.hypot(b.x - a.x, b.z - a.z), high = 1.2 + Math.min(6, far * 0.12), at = (u) => [a.x + (b.x - a.x) * u, 1 + (a.lift || 0) * (1 - u) + (b.lift || 0) * u + high * Math.sin(Math.PI * u), a.z + (b.z - a.z) * u];
    for (let i = 0; i < N; i++) rod(v.get('cable ' + (i % 2), () => new THREE.Mesh(BOX, CABLE[i % 2])), ...at(i / N), ...at((i + 1) / N), 0.2);
    for (let k = 0; k < 5; k++) { const m = v.get('spark', () => new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), SPARK)), [x, y, z] = at((v.time * (0.5 + k * 0.13) + k * 0.23) % 1); m.position.set(x, y, z); m.scale.setScalar(0.2 + 0.35 * Math.abs(Math.sin(v.time * 31 + k * 2))); m.rotation.set(v.time * 9, v.time * 7, 0); }
    for (const w of [a, b]) { const p = v.get('plug', () => melt(model((g) => { part(g, TUBE, lam(0xf0c818), 0, 0, 0, 0.4, 0.5, 0.4); for (const s of [-1, 1]) part(g, BOX, lam(0xb8c0cc), s * 0.18, -0.4, 0, 0.09, 0.4, 0.16); }))); p.position.set(w.x, 1.35 + (w.lift || 0), w.z); }
  } },
  // Handcuffs; and a blue light going round. (The bars are on the worm: looks/states.js.)
  arrest: { sting: siren, cues: { bail: till, slam: clang }, wash: (ev) => `rgba(20,60,255,${(0.07 + 0.07 * Math.sin(ev.t * 7)).toFixed(3)})`, held: (g) => { const steel = lam(0xc0c8d4); for (const s of [-1, 1]) part(g, RING, steel, s * 0.62, -2.3, 0.35, 0.5); part(g, BOX, steel, 0, -2.3, 0.35, 0.34, 0.12, 0.12); part(g, BOX, steel, 0, -1.4, 0.35, 0.1, 0.9, 0.1); part(g, BOX, lam(0x20409a), 0, 0.3, 0.75, 2.5, 0.9, 0.2); part(g, BALL, lit(0x40a0ff), 0, 2.9, 0.4, 0.5); } },
  claw: { sting: [523, 494, 466, 440, 415], cues: { grab: clunk, let: tune(659, 880), slip: sad }, draw(v, ev) {
    const m = v.get('claw', makeClaw), [x, z, high, shut] = ev.data, k = 1 - Math.exp(-14 * v.dt);
    m.position.set(x, high, z); m.rotation.y = v.time * 0.5; m.userData.shut = (m.userData.shut || 0) + (shut - (m.userData.shut || 0)) * k;
    for (const arm of m.userData.prongs) arm.rotation.x = -0.75 * (1 - m.userData.shut);
  } },
  cocoon: { sting: [262, 330, 392, 523, 659, 784], cues: { hatch: { noise: tada, show: (v, w) => v.spray(w.x, 1, w.z, [0xf4f0dc, 0xe0d8b8], { n: 34, speed: 7, up: 8, size: [0.5, 0.08, 0.4], wide: 0.8, tall: 1 }) } } }, // (the cocoon itself is on the worm)
  // A scrubbing brush.
  bath: { sting: [659, 784, 659, 784, 1047], cues: { scrub: { noise: scrub, show: (v, w) => v.spray(w.x, 0.8, w.z, [0xffffff, 0xd8f4ff], { n: 26, speed: 5, up: 7, size: [0.3, 0.3, 0.3], wide: 1.4 }) } }, held: (g) => { part(g, BOX, lam(0xc88848), 0, -1.6, 0.35, 2.6, 0.45, 0.95); for (let k = 0; k < 10; k++) part(g, BOX, lam(k % 2 ? 0xf8f8e8 : 0xe0e0c8), -1.1 + (k % 5) * 0.55, -2.15, 0.15 + (k > 4 ? 0.45 : 0), 0.4, 0.7, 0.36); for (const [x, y] of [[-1.2, -2.5], [0.1, -2.7], [1.1, -2.4]]) part(g, BALL, lam(0xffffff), x, y, 0.5, 0.35); } },
  // A top hat, open end down.
  rabbit: { sting: [392, 523, 659, 523, 784], cues: { poof: { noise: poof, show: (v, w) => v.spray(w.x, 1, w.z, [0xffffff, 0xe0c8ff, 0xf8e040], { n: 36, speed: 6, up: 6, size: [0.5, 0.5, 0.5], wide: 0.7, tall: 0.8 }) } }, held: (g) => { const felt = lam(0x181820); part(g, TUBE, felt, 0, -2.2, 0.35, 1.15, 1.9, 1.15); part(g, TUBE, felt, 0, -3.15, 0.35, 1.8, 0.16, 1.8); part(g, TUBE, lam(0xc01830), 0, -2.8, 0.35, 1.19, 0.4, 1.19); } },
};
