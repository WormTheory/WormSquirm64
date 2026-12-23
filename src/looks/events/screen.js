// Things events put on the screen itself, over one player's part of the picture. pen is what the HUD draws with
// (ui/hud.js): the canvas c, that player's part of it (X, Y, W, H), m, the shorter of its sides, and text(words, x, y,
// size, fill, align), which draws outlined words and returns how wide they were.

// A line typed out green, as on a computer terminal. since: the seconds it's been typing.
export function terminal({ c, X, Y, W, H, m }, line, since) {
  const size = Math.max(8, Math.min(m * 0.055, (W * 0.92) / (line.length * 0.62))), ty = Y + H * 0.56;
  c.font = `bold ${Math.round(size)}px "Courier New",Courier,"Lucida Console",monospace`; c.textAlign = 'left'; c.textBaseline = 'top';
  const full = c.measureText(line + '_').width, tx = Math.round(X + (W - full) / 2);
  c.fillStyle = 'rgba(0,14,4,.78)'; c.fillRect(tx - size * 0.6, ty - size * 0.45, full + size * 1.2, size * 1.9);
  c.strokeStyle = '#1c8a3a'; c.lineWidth = 1; c.strokeRect(tx - size * 0.6 + 0.5, ty - size * 0.45 + 0.5, full + size * 1.2 - 1, size * 1.9 - 1);
  c.fillStyle = '#3cff6c'; c.fillText(line.slice(0, Math.floor(since * 30)) + (Math.floor(since * 3) % 2 === 0 ? '_' : ''), tx, Math.round(ty));
}
