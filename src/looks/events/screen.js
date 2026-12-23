// Things events put on the screen itself, over one player's part of the picture. pen is what the HUD draws with
// (ui/hud.js): the canvas c, that player's part of it (X, Y, W, H), m, the shorter of its sides, text(words, x, y,
// size, fill, align), which draws outlined words and returns how wide they were, width(words, size), and
// fade(y, size, a, b), a fill that goes from one colour to another down a line of text.
import { SLOTS, SYMBOLS, TIPS, ADVERTS } from '../../sim/events/picture.js';

const TERMINAL = '"Courier New",Courier,"Lucida Console",monospace';
const blob = (c, x, y, r, ry = r) => { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
const shape = (c, ...pts) => { c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.closePath(); c.fill(); };
const some = (n) => { const k = Math.sin(n * 127.1) * 43758.5453; return k - Math.floor(k); }; // (the same number for the same n, 0 to 1)

// A line typed out green, as on a computer terminal. since: the seconds it's been typing.
export function terminal({ c, X, Y, W, H, m }, line, since) {
  const size = Math.max(8, Math.min(m * 0.055, (W * 0.92) / (line.length * 0.62))), ty = Y + H * 0.56;
  c.font = `bold ${Math.round(size)}px ${TERMINAL}`; c.textAlign = 'left'; c.textBaseline = 'top';
  const full = c.measureText(line + '_').width, tx = Math.round(X + (W - full) / 2);
  c.fillStyle = 'rgba(0,14,4,.78)'; c.fillRect(tx - size * 0.6, ty - size * 0.45, full + size * 1.2, size * 1.9);
  c.strokeStyle = '#1c8a3a'; c.lineWidth = 1; c.strokeRect(tx - size * 0.6 + 0.5, ty - size * 0.45 + 0.5, full + size * 1.2 - 1, size * 1.9 - 1);
  c.fillStyle = '#3cff6c'; c.fillText(line.slice(0, Math.floor(since * 30)) + (Math.floor(since * 3) % 2 === 0 ? '_' : ''), tx, Math.round(ty));
}

// A traffic light, hung from the top of the picture. (data: 1 for red.)
export function trafficLight({ c, X, Y, W, m }, ev) {
  const r = Math.max(4, m * 0.036), x = X + W / 2, y = Y + m * 0.15, red = ev.data[0] > 0;
  c.fillStyle = '#10141c'; c.fillRect(x - r * 0.3, Y, r * 0.6, m * 0.12); c.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 5.5);
  c.lineWidth = 1; c.strokeStyle = '#f0d020'; c.strokeRect(x - r * 1.5 + 0.5, y - r * 1.5 + 0.5, r * 3 - 1, r * 5.5 - 1);
  [[red, '#ff2010', '#4a0c08'], [!red, '#20f050', '#083c14']].forEach(([on, lit, dull], k) => { c.fillStyle = on ? lit : dull; blob(c, x, y + k * r * 2.5, r); });
}

// ---- the one-armed bandit
// What's on its reels, by the symbols' keys: each drawn in a square that far from its middle (x, y) to its edge (s).
const PICTURES = {
  cherry(c, x, y, s) { c.strokeStyle = '#2a8a28'; c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(x - s * 0.4, y + s * 0.3); c.quadraticCurveTo(x - s * 0.2, y - s * 0.4, x + s * 0.3, y - s * 0.75); c.lineTo(x + s * 0.42, y + s * 0.35); c.stroke(); c.fillStyle = '#e01828'; blob(c, x - s * 0.4, y + s * 0.38, s * 0.38); blob(c, x + s * 0.42, y + s * 0.45, s * 0.36); c.fillStyle = '#ffc0c8'; blob(c, x - s * 0.52, y + s * 0.24, s * 0.1); },
  bolt(c, x, y, s) { c.fillStyle = '#f0b010'; shape(c, [x + s * 0.3, y - s * 0.85], [x - s * 0.55, y + s * 0.15], [x - s * 0.05, y + s * 0.15], [x - s * 0.3, y + s * 0.85], [x + s * 0.6, y - s * 0.2], [x + s * 0.1, y - s * 0.2]); },
  dollar(c, x, y, s) { c.fillStyle = '#1c8a3a'; blob(c, x, y, s * 0.78); c.fillStyle = '#e8ffe0'; c.font = `900 ${Math.round(s * 1.3)}px "Arial Black",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', x, y + s * 0.06); c.textBaseline = 'top'; },
  skull(c, x, y, s) { c.fillStyle = '#5a5e68'; blob(c, x, y - s * 0.15, s * 0.72, s * 0.62); c.fillRect(x - s * 0.36, y + s * 0.3, s * 0.72, s * 0.45); c.fillStyle = '#fff'; for (const k of [-1, 1]) blob(c, x + k * s * 0.28, y - s * 0.12, s * 0.2); for (const k of [-1, 0, 1]) c.fillRect(x + k * s * 0.22 - s * 0.03, y + s * 0.45, s * 0.07, s * 0.3); },
  gift(c, x, y, s) { c.fillStyle = '#8a38d0'; c.fillRect(x - s * 0.62, y - s * 0.25, s * 1.24, s * 0.95); c.fillStyle = '#f8d020'; c.fillRect(x - s * 0.13, y - s * 0.25, s * 0.26, s * 0.95); c.fillRect(x - s * 0.7, y - s * 0.4, s * 1.4, s * 0.24); for (const k of [-1, 1]) blob(c, x + k * s * 0.26, y - s * 0.56, s * 0.24, s * 0.15); },
  bird(c, x, y, s) { c.fillStyle = '#283a70'; blob(c, x - s * 0.1, y + s * 0.15, s * 0.62, s * 0.42); blob(c, x + s * 0.42, y - s * 0.3, s * 0.3); shape(c, [x - s * 0.6, y + s * 0.1], [x - s * 0.95, y - s * 0.35], [x - s * 0.3, y]); c.fillStyle = '#5a70b8'; shape(c, [x - s * 0.35, y + s * 0.05], [x - s * 0.15, y - s * 0.8], [x + s * 0.25, y + s * 0.1]); c.fillStyle = '#f0a020'; shape(c, [x + s * 0.66, y - s * 0.42], [x + s * 0.98, y - s * 0.26], [x + s * 0.66, y - s * 0.12]); c.fillStyle = '#fff'; blob(c, x + s * 0.48, y - s * 0.36, s * 0.09); },
};
export function reels({ c, X, Y, W, H, m }, ev) {
  const s = Math.min(m * 0.1, W * 0.1), gap = s * 2.3, y = Y + H * 0.36, won = ev.t > SLOTS.stops[2] && ev.data[0] === ev.data[1] && ev.data[1] === ev.data[2], w = gap * 3 + s * 0.4, x0 = X + W / 2 - w / 2, n = SYMBOLS.length;
  c.fillStyle = won && Math.floor(ev.t * 7) % 2 ? '#ffe24a' : '#b81828'; c.fillRect(x0, y - s * 1.45, w, s * 2.9); c.strokeStyle = '#000'; c.lineWidth = 1; c.strokeRect(x0 + 0.5, y - s * 1.45 + 0.5, w - 1, s * 2.9 - 1);
  ev.data.forEach((sym, k) => {
    const x = X + W / 2 + (k - 1) * gap, since = ev.t - SLOTS.stops[k];
    c.save(); c.beginPath(); c.rect(x - s, y - s * 1.15, s * 2, s * 2.3); c.clip();
    c.fillStyle = '#fbf6e4'; c.fillRect(x - s, y - s * 1.15, s * 2, s * 2.3);
    // (Going round, or stopped, with a bit of a bounce.)
    const at = since < 0 ? ev.t * 12 + k * 2 : 0, i = Math.floor(at), u = since < 0 ? at - i : 0.12 * Math.max(0, 1 - since * 5) * Math.sin(since * 40);
    for (const j of [-1, 0, 1]) { const which = since < 0 ? SYMBOLS[(((i - j + k * 3) % n) + n) % n] : j ? null : SYMBOLS[sym]; if (which) PICTURES[which.key](c, x, y + (j + u) * s * 2.2, s * 0.86); }
    c.restore(); c.strokeRect(x - s + 0.5, y - s * 1.15 + 0.5, s * 2 - 1, s * 2.3 - 1);
  });
}

// ---- a tip, typed out in a box. (data: which, and how much of it.)
export function tip({ c, X, Y, W, H, m, text }, ev) {
  const line = TIPS[ev.data[0]] || '', size = Math.max(8, Math.min(m * 0.05, W * 0.05)), wide = Math.min(W * 0.86, size * 24), x = X + (W - wide) / 2, words = line.split(' '), rows = [''];
  c.font = `bold ${Math.round(size)}px ${TERMINAL}`; c.textAlign = 'left'; c.textBaseline = 'top';
  for (const w of words) { const more = (rows[rows.length - 1] + ' ' + w).trim(); if (c.measureText(more).width > wide - size * 1.6) rows.push(w); else rows[rows.length - 1] = more; }
  const high = size * (Math.max(2, rows.length) * 1.3 + 1.3), y = Y + H * 0.62 - high / 2;
  c.fillStyle = 'rgba(16,28,96,.94)'; c.fillRect(x, y, wide, high); c.lineWidth = Math.max(1, Math.round(size * 0.16)); c.strokeStyle = '#f4f4ff'; c.strokeRect(x + 1.5, y + 1.5, wide - 3, high - 3);
  let left = Math.floor(ev.data[1]); c.fillStyle = '#fff';
  rows.forEach((r, k) => { c.fillText(r.slice(0, Math.max(0, left)), Math.round(x + size * 0.8), Math.round(y + size * (0.75 + k * 1.3))); left -= r.length + 1; });
  if (ev.data[1] > line.length && Math.floor(ev.t * 4) % 2) shape(c, [x + wide - size * 1.6, y + high - size * 0.9], [x + wide - size * 0.8, y + high - size * 0.9], [x + wide - size * 1.2, y + high - size * 0.4]);
  text('TIP', x + size * 0.5, y - size * 1.05, size * 1.15, '#ffe24a');
}

// ---- winding the tape: two arrows, and what an old video did to the picture. way: 1 forwards, -1 back.
export const winding = (way) => ({ c, X, Y, W, H, m }, ev) => {
  const s = m * 0.055, x = X + W / 2, y = Y + m * 0.2;
  c.fillStyle = 'rgba(255,255,255,.4)';
  for (let k = 0; k < 4; k++) { const u = (some(k + 3) + ev.t * way * -(0.3 + 0.5 * some(k))) % 1, at = Y + H * (u < 0 ? u + 1 : u); for (let i = 0; i < 9; i++) c.fillRect(X + W * some(i + k * 11 + Math.floor(ev.t * 15)), at + (i % 3), W * 0.09 * some(i * 3 + k), 1); }
  if (Math.floor(ev.t * 3) % 3 === 2) return;
  for (const k of [-1, 0]) for (const [grow, fill] of [[1.35, '#000'], [1, '#fff']]) { const mid = x + (k + 0.5) * s * 1.7; c.fillStyle = fill; shape(c, [mid - way * s * 0.75 * grow, y - s * grow], [mid - way * s * 0.75 * grow, y + s * grow], [mid + way * s * 0.8 * grow, y]); }
};

// ---- a cartridge that isn't quite in: rows of the wrong picture
export function garbage({ c, X, Y, W, H, m }, ev) {
  const s = Math.max(3, Math.round(m / 30)), now = Math.floor(ev.t * 7);
  for (let k = 0; k < 7; k++) {
    if (some(k + now * 3) < 0.45) continue;
    const y = Y + Math.floor((some(k * 5 + now) * H) / s) * s, x = X + Math.floor((some(k * 9 + now) * W * 0.8) / s) * s, n = 3 + Math.floor(some(k + now) * 14);
    for (let i = 0; i < n; i++) { c.fillStyle = ['#ff20c0', '#20ffe0', '#101010', '#f8f820', '#ffffff', '#3030ff'][Math.floor(some(i * 7 + k + now) * 6)]; const j = Math.floor(some(i + k * 3) * 3); c.fillRect(x + i * s, y, s, s); c.fillRect(x + i * s, y + s, j ? s : 0, Math.ceil(s / (j + 1))); }
  }
}

// ---- and now, a word from our sponsors. (The race goes on in one corner.)
export const WINDOW = [0.6, 0.56, 0.36, 0.38];
// Each: its two colours, what it's called, what it says for itself, and what it looks like (in a square, as above; t is the time).
const PRODUCTS = {
  cola: [['#e01828', '#ff9a18'], 'FIZZWORM COLA', 'NOW WITH BUBBLES', (c, x, y, s, t) => { c.fillStyle = '#5a0c10'; c.fillRect(x - s * 0.42, y - s * 0.75, s * 0.84, s * 1.6); c.fillStyle = '#c8ccd4'; c.fillRect(x - s * 0.36, y - s * 0.86, s * 0.72, s * 0.13); c.fillStyle = '#fff'; c.fillRect(x - s * 0.42, y - s * 0.25, s * 0.84, s * 0.5); c.fillStyle = '#e01828'; c.font = `900 ${Math.round(s * 0.3)}px "Arial Black",sans-serif`; c.textAlign = 'center'; c.fillText('FIZZ', x, y - s * 0.17); c.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 7; k++) { const u = (t * 0.7 + k / 7) % 1; blob(c, x + s * 0.7 * Math.sin(k * 2.3 + t), y - s * 0.9 - u * s * 0.9, s * 0.09 * (1.2 - u)); } }],
  soap: [['#58c8f0', '#e8fbff'], 'SCRUBBO', 'GETS WORMS CLEAN. ISH.', (c, x, y, s, t) => { c.fillStyle = '#f080b0'; blob(c, x, y + s * 0.2, s * 0.95, s * 0.55); c.fillStyle = '#f8b0d0'; blob(c, x, y + s * 0.1, s * 0.8, s * 0.4); c.fillStyle = '#d05888'; c.font = `900 ${Math.round(s * 0.36)}px "Arial Black",sans-serif`; c.textAlign = 'center'; c.fillText('SOAP', x, y - s * 0.12); c.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 9; k++) blob(c, x + s * 1.1 * Math.cos(k * 0.7 + t * 0.6), y + s * 0.75 * Math.sin(k * 0.7 + t * 0.6), s * (0.1 + 0.07 * some(k))); }],
  hats: [['#6828a8', '#f050a0'], 'HATS HATS HATS', 'WE HAVE HATS', (c, x, y, s, t) => { for (let k = 0; k < 5; k++) { const hy = y + s * 0.75 - k * s * 0.36, hx = x + s * 0.13 * Math.sin(t * 3 + k); c.fillStyle = ['#181820', '#c01828', '#2a6ad0', '#208a40', '#f0c020'][k]; blob(c, hx, hy, s * 0.72, s * 0.11); c.fillRect(hx - s * 0.4, hy - s * 0.36, s * 0.8, s * 0.36); } }],
  loans: [['#107838', '#b8f070'], 'WORMBANK', 'MONEY NOW. WORRY LATER.', (c, x, y, s, t) => { for (let k = 0; k < 4; k++) { const a = 0.25 * Math.sin(t * 2 + k); c.save(); c.translate(x + (k % 2 ? 0.25 : -0.25) * s, y + (k - 1.5) * s * 0.42); c.rotate(a); c.fillStyle = '#e0f4c8'; c.fillRect(-s * 0.7, -s * 0.28, s * 1.4, s * 0.56); c.strokeStyle = '#1c7a38'; c.lineWidth = 2; c.strokeRect(-s * 0.62, -s * 0.21, s * 1.24, s * 0.42); c.fillStyle = '#1c7a38'; c.font = `900 ${Math.round(s * 0.36)}px "Arial Black",sans-serif`; c.textAlign = 'center'; c.fillText('$', 0, -s * 0.24); c.restore(); } }],
  glue: [['#e8a010', '#fff080'], 'GRIPPO GLUE', 'STICKS TO EVERYTHING. SORRY.', (c, x, y, s) => { c.fillStyle = '#f4f4f0'; c.fillRect(x - s * 0.45, y - s * 0.3, s * 0.9, s * 1.15); c.fillStyle = '#e03828'; c.fillRect(x - s * 0.45, y + s * 0.05, s * 0.9, s * 0.45); shape(c, [x - s * 0.24, y - s * 0.3], [x + s * 0.24, y - s * 0.3], [x + s * 0.07, y - s * 0.9], [x - s * 0.07, y - s * 0.9]); c.fillStyle = '#d0e030'; blob(c, x + s * 0.12, y - s * 0.94, s * 0.17); blob(c, x + s * 0.75, y + s * 0.8, s * 0.42, s * 0.13); }],
  sauce: [['#781008', '#ff7818'], 'OLD REGRET', 'THE HOT SAUCE YOU TASTE TWICE', (c, x, y, s, t) => { c.fillStyle = '#d82010'; c.fillRect(x - s * 0.3, y - s * 0.25, s * 0.6, s * 1.1); c.fillRect(x - s * 0.12, y - s * 0.7, s * 0.24, s * 0.5); c.fillStyle = '#208030'; c.fillRect(x - s * 0.16, y - s * 0.9, s * 0.32, s * 0.24); c.fillStyle = '#fff0c0'; c.fillRect(x - s * 0.3, y + s * 0.05, s * 0.6, s * 0.45); PICTURES.skull(c, x, y + s * 0.26, s * 0.2); for (const k of [-1, 1]) { c.fillStyle = k * Math.sin(t * 20) > 0 ? '#ffc020' : '#ff7010'; shape(c, [x + k * s * 0.45, y + s * 0.85], [x + k * s * (0.75 + 0.1 * Math.sin(t * 17)), y - s * 0.3], [x + k * s * 1.05, y + s * 0.85]); } }],
};
export function advert({ c, X, Y, W, H, m, text, fade }, ev) {
  const [[a, b], name, line, draw] = PRODUCTS[(ADVERTS[ev.data[0]] || ADVERTS[0]).key], t = ev.t, [wx, wy, ww, wh] = WINDOW, win = [X + W * wx, Y + H * wy, W * ww, H * wh].map(Math.round), tall = H > W * 1.1;
  // Rays, going round behind it all; and the hole in them.
  c.save(); c.beginPath(); c.rect(X, Y, W, H); c.rect(win[0], win[1], win[2], win[3]); c.clip('evenodd');
  const cx = X + W * (tall ? 0.5 : 0.3), cy = Y + H * (tall ? 0.34 : 0.55), far = W + H;
  c.fillStyle = a; c.fillRect(X, Y, W, H); c.fillStyle = b;
  for (let k = 0; k < 10; k++) { const r = k * 0.628 + t * 0.35; shape(c, [cx, cy], [cx + Math.cos(r) * far, cy + Math.sin(r) * far], [cx + Math.cos(r + 0.314) * far, cy + Math.sin(r + 0.314) * far]); }
  c.restore();
  c.lineWidth = Math.max(2, m * 0.012); c.strokeStyle = '#000'; c.strokeRect(...win);
  c.textBaseline = 'top'; draw(c, cx, cy + m * 0.02 * Math.sin(t * 5), m * 0.2, t);
  const big = Math.min(m * 0.17, (W * 0.94) / (name.length * 0.74)) * (1 + 0.04 * Math.sin(t * 9)), top = Y + H * 0.05, small = Math.min(m * 0.066, (W * 0.94) / (line.length * 0.72));
  c.textBaseline = 'top'; text(name, X + W / 2, top, big, fade(top, big, '#ffffff', '#ffe24a'), 'center');
  if (t > 1.6) text(line, X + W / 2 + Math.max(0, 2 - t) * W * 2, top + big * 1.25, small, '#fff', 'center');
  if (t > 3.4 && Math.floor(t * 5) % 2) text('CALL NOW', cx, Y + H * (tall ? 0.5 : 0.84), m * 0.075, '#ffe24a', 'center');
}
