// The look and sound of the game going wrong. (index.js says what each part of an entry is for.)
import * as THREE from '../../../vendor/three.module.min.js';
import { pointAt } from '../../sim/track.js';
import { lam, rod, ease, BOX } from '../build.js';
import { reels, tip, winding, garbage, advert, WINDOW } from './screen.js';
import { clunk, sad, twang, coin, glitch, tick, ding, boing, tune } from '../../sound/noises.js';

const BAND = [lam(0xd86048), lam(0xb84838)];

export default {
  dizzy: { tint: 0x9040c0, wash: 'rgba(150,40,200,.2)', sting: [523, 370, 523, 370] },
  identity: { wash: 'rgba(255,200,80,.1)', sting: [440, 466, 440, 415, 440], guise: (race) => race.worms[race.weather.data && race.weather.data[0]], cues: { oh: boing } },
  slots: { sting: [523, 659, 523, 659, 523, 659], overlay: reels, named: 0.53, cues: { reel: clunk, lose: sad, win: { noise: (tone) => { for (let i = 0; i < 10; i++) tone('square', i % 2 ? 1319 : 1047, i % 2 ? 1319 : 1047, 0.07, 0.09, i * 0.07); }, flash: true } } },
  // The band goes round the pair of them, by way of the road, and hums as it tightens.
  elastic: { sting: [262, 277, 294, 311, 330, 349], cues: { twang }, draw(v, ev, race) {
    const [i, j, tight] = ev.data, a = race.worms[i], b = race.worms[j], tr = race.track, N = 34;
    if (!a || !b || a.out || b.out || tight <= 0) return;
    const gap = Math.max(0, a.prog - b.prog), at = (u, side) => {
      const s = b.s + gap * u, p = pointAt(tr, s, side * (0.55 + 0.5 * (1 - tight)) + 0.14 * tight * Math.sin(v.time * 70 + u * 40)), k = Math.max(0, 1 - 9 * Math.min(u, 1 - u)), e = u < 0.5 ? b : a;
      return [p.x + (e.x - p.x) * k, 0.55 + (e.lift || 0) * k + 0.1 * tight * Math.sin(v.time * 90 + u * 60), p.z + (e.z - p.z) * k]; // (each end's round a worm, wherever across the road that is)
    };
    for (const side of [-1, 1]) for (let k = 0; k < N; k++) rod(v.get('band ' + (k % 2), () => new THREE.Mesh(BOX, BAND[k % 2])), ...at(k / N, side), ...at((k + 1) / N, side), 0.3 - 0.16 * tight);
  } },
  rewind: { sting: (tone) => { for (let i = 0; i < 9; i++) tone('sawtooth', 1200 - i * 60, 500 - i * 20, 0.07, 0.07, i * 0.06); }, stiff: true, filter: 'saturate(.55) contrast(1.15) brightness(1.1)', song: { back: true, tempo: 2 }, overlay: winding(-1), named: 0.29 },
  fastfwd: { sting: (tone) => { for (let i = 0; i < 9; i++) tone('sawtooth', 500 + i * 60, 1100 + i * 80, 0.07, 0.07, i * 0.06); }, filter: 'saturate(1.35) contrast(1.05)', song: { tempo: 2, up: 7 }, overlay: winding(1), named: 0.29 },
  // The camera rolls right over, and back at the end.
  flip: { sting: [784, 740, 698, 659, 622, 587, 554], cues: { spill: coin }, camera(cam, v, ev) { cam.rotateZ(Math.PI * ease(Math.min(ev.t / 0.9, (ev.len - ev.t) / 0.9))); } },
  advert: { sting: tune(659, 784, 988, 784, 1319), cues: { back: ding }, song: { tune: 'results', tempo: 1.15 }, window: WINDOW, bare: true, overlay: advert, named: 0.27 },
  budget: { sting: (tone) => tone('square', 440, 440, 0.5, 0.1), grain: 3.2, filter: 'grayscale(.75) contrast(1.35)', song: { only: ['lead', 'second'], voice: 'square', tempo: 0.9 } },
  tilt: { sting: glitch, cues: { glitch }, jumble: true, song: { wrong: 4 }, overlay: garbage, filter: (ev) => (Math.floor(ev.t * 5) % 3 ? `hue-rotate(${(Math.floor(ev.t * 5) * 97) % 360}deg) saturate(1.6)` : 'invert(.12)') },
  tips: { sting: [784, 1047], cues: { type: tick, done: ding }, overlay: tip },
};
