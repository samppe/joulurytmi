// 5x7-pikselifontti. Jokainen merkki on seitsemän riviä, rivi on 5-bittinen luku.
const G = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E',
  E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111',
  I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F',
  M: '111B1515111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010',
  Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111',
  Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808',
  8: '0E11110E11110E', 9: '0E11110F01020C',
  '!': '04040404040004', '?': '0E110102040004', '.': '00000000000C0C', ',': '000000000C0408',
  ':': '000C0C000C0C00', '-': '0000001F000000', '/': '00010204081000', '+': '0004041F040400',
};
const rows = {};
for (const k in G) rows[k] = G[k].match(/../g).map((h) => parseInt(h, 16));

const cache = new Map();
export const textWidth = (s, scale = 1) => (s.length * 6 - 1) * scale;

/** Piirtää tekstin mustalla reunalla. align: 0 = vasen, .5 = keskitetty, 1 = oikea. */
export function text(g, s, x, y, { scale = 1, color = '#fff', align = 0 } = {}) {
  s = String(s).toUpperCase();
  const key = `${s}|${scale}|${color}`;
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 400) cache.clear();
    c = document.createElement('canvas');
    c.width = textWidth(s, scale) + scale * 2;
    c.height = 12 * scale;
    const q = c.getContext('2d');
    const plot = (dx, dy) => {
      [...s].forEach((ch, i) => {
        const base = ch === 'Ä' || ch === 'Å' ? 'A' : ch === 'Ö' ? 'O' : ch;
        const r = rows[base];
        if (!r) return;
        const px = (cx, cy) => q.fillRect((i * 6 + cx + 1 + dx) * scale, (cy + 3 + dy) * scale, scale, scale);
        r.forEach((bits, cy) => { for (let b = 0; b < 5; b++) if (bits & (16 >> b)) px(b, cy); });
        if (base !== ch) { px(1, -2); px(3, -2); }
      });
    };
    q.fillStyle = '#140c24';
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) plot(dx, dy);
    q.fillStyle = color;
    plot(0, 0);
    cache.set(key, c);
  }
  g.drawImage(c, Math.round(x - textWidth(s, scale) * align) - scale, Math.round(y) - 3 * scale);
}
