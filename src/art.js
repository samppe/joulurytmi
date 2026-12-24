// Kaikki grafiikka piirretään koodilla pieniin canvaksiin: paperinukkeja, ei kuvatiedostoja.
export const INK = '#1b1028';
const RED = '#e02838', SKIN = '#ffc898', WHITE = '#fffaf0';

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.lineJoin = g.lineCap = 'round';
  draw(g);
  return c;
}

/** Kova alfareuna + valkoinen "saksilla leikattu" paperireunus. */
function sticker(w, h, draw, border = 2) {
  const c = canvas(w, h, draw), g = c.getContext('2d');
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) { d[i * 4 + 3] = 255; continue; }
    let near = false;
    for (let dy = -border; dy <= border && !near; dy++) for (let dx = -border; dx <= border; dx++) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h && solid[Y * w + X] && dx * dx + dy * dy <= border * border + 1) { near = true; break; }
    }
    d[i * 4] = 255; d[i * 4 + 1] = 250; d[i * 4 + 2] = 236; d[i * 4 + 3] = near ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function shape(g, fill, path, lw = 3) {
  g.beginPath(); path(g);
  g.fillStyle = fill; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}
const oval = (g, fill, x, y, rx, ry, lw = 3) => shape(g, fill, (p) => p.ellipse(x, y, rx, ry, 0, 0, 7), lw);
const box = (g, fill, x, y, w, h, r = 4, lw = 3) => shape(g, fill, (p) => p.roundRect(x, y, w, h, r), lw);
const poly = (g, fill, pts, lw = 3) => shape(g, fill, (p) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }, lw);

function eyes(g, x, y, gap, blink) {
  for (const s of [-1, 1]) {
    if (blink) { g.beginPath(); g.moveTo(x + s * gap - 4, y); g.lineTo(x + s * gap + 4, y); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    else { oval(g, INK, x + s * gap, y, 3.5, 5.5, 0); g.fillStyle = '#fff'; g.fillRect(x + s * gap - 1, y - 4, 2, 3); }
  }
}

function mic(g, x, y) {
  box(g, '#3a3550', x - 3, y, 6, 14, 2);
  oval(g, '#c8c8d8', x, y + 17, 7, 7);
}

function arm(sleeve, cuff, mitten, withMic) {
  return sticker(36, 74, (g) => {
    if (withMic) mic(g, 18, 46);
    box(g, sleeve, 10, 5, 16, 34, 8);
    box(g, cuff, 8, 32, 20, 9, 4);
    oval(g, mitten, 18, 46, 8, 8);
  });
}

function leg(pants, boot, stripes) {
  return sticker(38, 44, (g) => {
    box(g, pants, 10, 4, 14, 26, 4);
    if (stripes) { g.fillStyle = stripes; for (let y = 8; y < 26; y += 8) g.fillRect(12, y, 10, 4); }
    shape(g, boot, (p) => { p.roundRect(8, 26, 25, 14, [3, 9, 3, 3]); });
  });
}

export const santa = {
  leg: leg('#b81c30', '#2c2438'),
  arm: arm(RED, WHITE, '#2c9c5c', false),
  micArm: arm(RED, WHITE, '#2c9c5c', true),
  body: sticker(104, 92, (g) => {
    shape(g, RED, (p) => { p.moveTo(30, 8); p.quadraticCurveTo(52, 2, 74, 8); p.quadraticCurveTo(104, 48, 92, 78); p.lineTo(12, 78); p.quadraticCurveTo(0, 48, 30, 8); });
    box(g, WHITE, 45, 8, 14, 70, 3, 2);
    g.fillStyle = INK; g.fillRect(6, 48, 92, 11);
    box(g, '#ffd23c', 43, 45, 18, 17, 2); g.fillStyle = INK; g.fillRect(48, 50, 8, 7);
    box(g, WHITE, 8, 74, 88, 13, 6);
  }),
  head: [0, 1].map((open) => sticker(104, 116, (g) => {
    // parta, naama, hattu
    shape(g, WHITE, (p) => { p.moveTo(18, 56); p.quadraticCurveTo(8, 84, 26, 96); p.quadraticCurveTo(38, 112, 52, 111); p.quadraticCurveTo(66, 112, 78, 96); p.quadraticCurveTo(96, 84, 86, 56); p.closePath(); });
    oval(g, SKIN, 52, 57, 26, 18, 0);
    oval(g, '#ff9c84', 33, 64, 5, 4, 0); oval(g, '#ff9c84', 71, 64, 5, 4, 0);
    eyes(g, 52, 57, 10);
    if (open) { oval(g, '#7c1428', 52, 86, 10, 11); oval(g, '#ff6878', 52, 92, 6, 4, 0); }
    else { g.beginPath(); g.moveTo(44, 83); g.quadraticCurveTo(52, 89, 60, 83); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    oval(g, WHITE, 40, 73, 13, 6, 2); oval(g, WHITE, 64, 73, 13, 6, 2);
    oval(g, '#ff7868', 52, 67, 6, 5, 2);
    shape(g, RED, (p) => { p.moveTo(22, 44); p.quadraticCurveTo(26, 8, 58, 7); p.quadraticCurveTo(86, 10, 92, 34); p.quadraticCurveTo(80, 26, 74, 28); p.lineTo(82, 44); p.closePath(); });
    oval(g, WHITE, 91, 38, 8, 8);
    box(g, WHITE, 16, 37, 72, 13, 6);
  })),
};

export const elf = {
  leg: leg('#fffaf0', '#8c4c24', '#e02838'),
  arm: arm('#3878d8', '#ffd23c', '#e02838', false),
  micArm: arm('#3878d8', '#ffd23c', '#e02838', true),
  body: sticker(76, 68, (g) => {
    poly(g, '#3878d8', [[24, 5], [52, 5], [68, 58], [54, 52], [46, 62], [38, 53], [30, 62], [22, 52], [8, 58]]);
    g.fillStyle = INK; g.fillRect(16, 36, 44, 7);
    box(g, '#ffd23c', 32, 33, 12, 13, 2, 2);
    oval(g, '#ffd23c', 38, 14, 3, 3, 2); oval(g, '#ffd23c', 38, 25, 3, 3, 2);
  }),
  head: [0, 1].map((open) => sticker(100, 124, (g) => {
    poly(g, SKIN, [[26, 74], [4, 62], [22, 94]]); poly(g, SKIN, [[74, 74], [96, 62], [78, 94]]);
    oval(g, '#f0a030', 50, 78, 33, 28);
    oval(g, SKIN, 50, 90, 28, 25);
    oval(g, '#ff9c84', 31, 97, 5, 4, 0); oval(g, '#ff9c84', 69, 97, 5, 4, 0);
    eyes(g, 50, 85, 11);
    oval(g, '#ff9878', 50, 92, 4, 4, 2);
    if (open) { oval(g, '#7c1428', 50, 104, 9, 8); oval(g, '#ff6878', 50, 108, 5, 3, 0); }
    else { g.beginPath(); g.moveTo(41, 101); g.quadraticCurveTo(50, 109, 59, 101); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    shape(g, RED, (p) => { p.moveTo(16, 74); p.quadraticCurveTo(24, 28, 62, 6); p.quadraticCurveTo(66, 40, 84, 74); p.quadraticCurveTo(50, 62, 16, 74); });
    oval(g, '#ffd23c', 62, 10, 7, 7);
    g.fillStyle = '#fffaf0'; for (const [x, y] of [[44, 38], [38, 54], [58, 50], [55, 28]]) g.fillRect(x, y, 5, 5);
  })),
};

export const tree = [0, 1, 2].map((face) => sticker(176, 244, (g) => {
  box(g, '#8c4c24', 74, 204, 28, 34, 2);
  poly(g, '#1c9450', [[88, 8], [170, 210], [6, 210]], 4);
  // varjopuoli ja lumihuiput
  g.save(); g.beginPath(); g.moveTo(88, 12); g.lineTo(167, 208); g.lineTo(9, 208); g.closePath(); g.clip();
  g.fillStyle = '#147844'; g.beginPath(); g.moveTo(88, 8); g.quadraticCurveTo(112, 130, 104, 212); g.lineTo(176, 212); g.fill();
  g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(60, 0); g.lineTo(116, 0); g.lineTo(104, 40); g.lineTo(96, 33); g.lineTo(88, 43); g.lineTo(80, 34); g.lineTo(70, 42); g.fill();
  g.strokeStyle = '#ffd23c'; g.lineWidth = 3;
  for (const [y, w] of [[66, 28], [118, 50], [178, 76]]) { g.beginPath(); g.moveTo(88 - w, y); g.quadraticCurveTo(88, y + 24, 88 + w, y - 6); g.stroke(); }
  g.restore();
  eyes(g, 88, 146, 13, face === 2);
  if (face === 1) oval(g, '#7c1428', 88, 164, 8, 9);
  else { g.beginPath(); g.moveTo(78, 160); g.quadraticCurveTo(88, 170, 98, 160); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
}));

// Koristeiden paikat kuusen tekstuurissa, täyttyvät alhaalta ylös. Reunat jäävät hahmojen taakse, joten niitä vältetään.
export const SLOTS = [[67, 190], [109, 190], [81, 193], [95, 193], [58, 147], [118, 147], [62, 124], [114, 124],
  [79, 122], [97, 122], [70, 100], [106, 100], [88, 98], [78, 78], [98, 78], [88, 57]];

export const ball = sticker(22, 24, (g) => {
  box(g, '#ffe070', 8, 3, 6, 5, 1, 2); oval(g, '#ffffff', 11, 13, 7, 7);
});
export const star = sticker(52, 52, (g) => {
  poly(g, '#ffffff', Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 9 : 21;
    return [26 + Math.cos(a) * r, 27 + Math.sin(a) * r];
  }));
});
export const smallTree = sticker(80, 112, (g) => {
  box(g, '#6c3c28', 34, 92, 12, 15, 1);
  poly(g, '#20708c', [[40, 6], [74, 94], [6, 94]]);
  poly(g, '#fffaf0', [[40, 6], [52, 38], [44, 32], [38, 40], [32, 33], [27, 39]], 0);
});
export const snowman = [0, 1].map((open) => sticker(84, 128, (g) => {
  g.strokeStyle = '#6c3c28'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(22, 70); g.lineTo(5, 50); g.moveTo(62, 70); g.lineTo(79, 50); g.stroke();
  oval(g, WHITE, 42, 98, 28, 25); oval(g, WHITE, 42, 48, 20, 20);
  box(g, '#e02838', 24, 63, 36, 9, 4); box(g, '#e02838', 48, 66, 9, 22, 3);
  eyes(g, 42, 44, 8); poly(g, '#ff8c28', [[42, 49], [62, 54], [42, 56]], 2);
  if (open) oval(g, INK, 40, 60, 4, 3, 0);
  oval(g, INK, 42, 90, 3, 3, 0); oval(g, INK, 42, 104, 3, 3, 0);
  box(g, '#3a3550', 20, 24, 44, 7, 2); box(g, '#3a3550', 28, 5, 28, 22, 2); g.fillStyle = '#ffd23c'; g.fillRect(29, 20, 26, 5);
}));
export const cabin = sticker(168, 132, (g) => {
  box(g, '#a04828', 118, 10, 18, 40, 1); box(g, WHITE, 114, 6, 26, 9, 3);
  box(g, '#a83830', 22, 58, 124, 68, 1);
  g.fillStyle = '#7c2430'; for (let y = 72; y < 124; y += 13) g.fillRect(24, y, 120, 2);
  poly(g, WHITE, [[84, 12], [160, 64], [146, 70], [22, 70], [8, 64]]);
  box(g, '#6c3c28', 70, 82, 28, 44, 2);
  for (const x of [34, 108]) { box(g, '#ffd850', x, 82, 26, 24, 1); g.fillStyle = INK; g.fillRect(x + 12, 83, 2, 22); g.fillRect(x + 1, 93, 24, 2); }
});
export const gift = (paper, ribbon) => sticker(48, 48, (g) => {
  oval(g, ribbon, 17, 9, 7, 5); oval(g, ribbon, 31, 9, 7, 5);
  box(g, paper, 6, 15, 36, 28, 2); g.fillStyle = ribbon; g.fillRect(20, 17, 8, 25);
});
export const rug = canvas(64, 64, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d83048' : '#fff0d8'; g.fillRect(x * 16, y * 16, 16, 16); }
});
export const snow = canvas(64, 64, (g) => {
  g.fillStyle = '#c4d8f8'; g.fillRect(0, 0, 64, 64);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i++) { g.fillStyle = ['#e8f4ff', '#a8c0ec', '#d8e8ff'][i % 3]; g.fillRect((r() * 32 | 0) * 2, (r() * 32 | 0) * 2, 2 + (r() * 3 | 0) * 2, 2); }
});
export const blob = canvas(32, 32, (g) => {
  const q = g.createRadialGradient(16, 16, 2, 16, 16, 16);
  q.addColorStop(0, 'rgba(10,10,50,.75)'); q.addColorStop(1, 'rgba(10,10,50,0)');
  g.fillStyle = q; g.fillRect(0, 0, 32, 32);
});
