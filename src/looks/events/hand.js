// The look and sound of a visit from the hand: what it brings, held in its fingers, which end about 1 below the middle
// of the hand. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { CLONE } from '../../sim/events/hand.js';
import { VISIT } from '../../sim/events/index.js';
import { GENE_NAMES } from '../../sim/genes/index.js';
import { terminal } from './screen.js';
import { canvasTex } from '../scenery.js';
import { makeHand } from '../beasts.js';
import { lam, lit, model, part, BLACK, BALL, BOX, CONE, TUBE, RING } from '../build.js';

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
};
