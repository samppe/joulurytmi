import { Music } from './audio.js';
import { Stage } from './stage.js';
import { santa, elf, ball, star } from './art.js';
import { text, textWidth } from './font.js';
import { INTRO, PHRASE, PHRASES, END } from './song.js';

const PERFECT = 0.055, OK = 0.12;   // osumaikkunat sekunteina
const PASS = 0.6;                   // säkeestä läpi tällä osuusosuudella
const NEED = 10;                    // koristeita voittoon
const BPM = (round) => Math.min(96 + (round - 1) * 10, 146);

const $ = (id) => document.getElementById(id);
const glc = $('gl'), hudc = $('hud'), g = hudc.getContext('2d');
let stage;
try { stage = new Stage(glc); } catch (e) { $('err').style.display = 'grid'; throw e; }

const store = {
  get() { try { return +localStorage.getItem('joulurytmi.best') || 0; } catch { return 0; } },
  set(v) { try { localStorage.setItem('joulurytmi.best', v); } catch { /* yksityinen selaus */ } },
};
const game = { mode: 'title', paused: false, round: 1, score: 0, best: store.get(), combo: 0, notes: [], extras: 0, awarded: 0, fb: null, sung: -1, evald: -1, lastTurn: null, endAt: 0 };
let music = null, W = 240, H = 480, top = 0, bottom = 0;
window.joulurytmi = game;

function resize() {
  const dpr = window.devicePixelRatio || 1, cw = innerWidth, ch = innerHeight;
  if (!cw || !ch) return;
  const px = Math.max(1, Math.round((Math.min(cw, ch) * dpr) / 240)); // kokonaislukuskaalaus, tasaiset pikselit
  W = Math.ceil((cw * dpr) / px); H = Math.ceil((ch * dpr) / px);
  hudc.width = W; hudc.height = H;
  for (const c of [glc, hudc]) { c.style.width = `${(W * px) / dpr}px`; c.style.height = `${(H * px) / dpr}px`; }
  const s = getComputedStyle($('safe'));
  top = Math.ceil((parseFloat(s.paddingTop) || 0) * dpr / px); bottom = Math.ceil((parseFloat(s.paddingBottom) || 0) * dpr / px);
  stage.resize(W, H);
}
addEventListener('resize', resize); resize();

// ---------- pelin kulku ----------
async function start() {
  if (game.mode === 'loading') return;
  game.mode = 'loading';
  music ??= new Music();
  music.ctx.onstatechange = () => { if (game.mode === 'play' && music.ctx.state !== 'running') game.paused = true; };
  await music.ctx.resume();
  music.start(BPM(game.round));
  Object.assign(game, { mode: 'play', paused: document.hidden, score: game.round === 1 ? 0 : game.score, combo: 0, extras: 0, awarded: 0, fb: null, sung: -1, evald: -1, lastTurn: null });
  if (game.paused) music.ctx.suspend();
  game.notes = PHRASES.flatMap((p, pi) => p.steps.map((s, i) => {
    const step = INTRO + pi * PHRASE + 16 + s;
    return { pi, i, s, step, t: step * music.sd, state: 0 };
  }));
  stage.reset();
}
const songTime = (perf) => music.time(perf) - music.t0;
const feedback = (txt, color) => { game.fb = { txt, color, at: performance.now() }; };
const addScore = (n) => { game.score += n; if (game.score > game.best) game.best = game.score; };

function tap(perf) {
  const t = songTime(perf), now = performance.now() / 1000;
  let best = null;
  for (const n of game.notes) if (!n.state && Math.abs(n.t - t) <= OK && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
  if (best) {
    const perfect = Math.abs(best.t - t) <= PERFECT;
    best.state = perfect ? 2 : 1;
    game.combo++;
    addScore(perfect ? 100 : 50);
    music.tap(PHRASES[best.pi].syl[best.i], best.step - INTRO, best.i);
    stage.elf.sing(now);
    stage.burst(1.1, 1.7, 1, perfect ? 6 : 2);
    feedback(perfect ? 'NAPPIIN!' : best.t > t ? 'AIKAISIN' : 'MYÖHÄSSÄ', perfect ? '#ffe04c' : '#9ce8ff');
    return;
  }
  const s = t / music.sd - INTRO;
  if (s >= 0 && s < PHRASES.length * PHRASE && s % PHRASE >= 15.5) { game.extras++; game.combo = 0; music.oops(); feedback('OHI!', '#ff7080'); }
}

function evaluate(pi) {
  const ns = game.notes.filter((n) => n.pi === pi), hits = ns.filter((n) => n.state === 1 || n.state === 2).length;
  const q = (hits - game.extras * 0.5) / ns.length, gold = hits === ns.length && !game.extras;
  game.extras = 0;
  if (q >= PASS) {
    stage.award(game.awarded++, performance.now() / 1000, gold);
    music.reward(gold);
    addScore(gold ? 300 : 100);
    feedback(gold ? 'TÄYDELLISTÄ!' : 'HYVÄ!', gold ? '#ffe04c' : '#80f0a0');
  } else feedback(q > 0.3 ? 'HMM...' : 'VOI EI!', '#ff7080');
  game.mood = { v: q >= PASS ? 1 : -1, until: performance.now() + 700 };
}

function finish() {
  game.mode = 'result'; game.endAt = performance.now();
  game.win = game.awarded >= NEED;
  stage.lit = game.win; game.fb = null;
  if (game.win) stage.burst(0, 4.5, 0, 36);
  music.fanfare(game.win);
  store.set(game.best);
}

function tick(s, nowS) {
  const t = s * music.sd;
  // pukin tavut samaan aikaan kun ääni kuuluu
  const rel = s - INTRO, pi = Math.floor(rel / PHRASE);
  if (rel >= 0 && pi < PHRASES.length) {
    const q = rel - pi * PHRASE;
    if (q < 16) { const i = PHRASES[pi].steps.filter((x) => x <= q).length - 1, id = pi * 16 + i; if (i >= 0 && id !== game.sung) { game.sung = id; stage.santa.sing(nowS); } }
  }
  for (const n of game.notes) if (!n.state && t > n.t + OK) { n.state = 3; game.combo = 0; }
  const done = Math.min(Math.floor((rel - 0.5) / PHRASE), PHRASES.length) - 1;
  if (done > game.evald) { game.evald++; evaluate(game.evald); }
  if (s > END + 6) finish();
}

// ---------- syöte ----------
const now = () => performance.now();
function advance() { // pointerup/keydown: iOS sallii äänen vain näistä
  if (game.mode === 'title') start();
  else if (game.mode === 'result' && now() - game.endAt > 1300) { game.round = game.win ? game.round + 1 : 1; start(); }
  else if (game.mode === 'play' && game.paused) music.ctx.resume().then(() => { game.paused = false; music.offset = null; });
}
const stamp = (e) => { const d = now() - e.timeStamp; return d >= 0 && d < 150 ? e.timeStamp : now(); };
const press = (e) => { if (game.mode === 'play' && !game.paused) tap(stamp(e)); };
addEventListener('pointerdown', (e) => { if (e.button === 0) press(e); });
addEventListener('pointerup', (e) => { if (e.button === 0) advance(); });
addEventListener('keydown', (e) => {
  if (e.repeat || !['Space', 'Enter'].includes(e.code)) return;
  e.preventDefault();
  if (game.mode === 'play' && !game.paused) press(e); else advance();
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'play') { game.paused = true; music.ctx.suspend(); } });
setInterval(() => music?.schedule(), 40);

// ---------- HUD ----------
const icon = (src) => { const c = document.createElement('canvas'); c.width = c.height = 22; const q = c.getContext('2d'); const k = 22 / src.height; q.drawImage(src, (22 - src.width * k) / 2, 0, src.width * k, 22); return c; };
const icons = [icon(santa.head[0]), icon(elf.head[0])];

function timeline(s) {
  const pw = Math.min(W - 12, 280), x0 = (W - pw) >> 1, y0 = top + 23, rh = 21;
  const rel = s - INTRO, pi = Math.max(0, Math.min(PHRASES.length - 1, Math.floor(rel / PHRASE))), q = rel - pi * PHRASE;
  const X = (st) => x0 + 14 + ((st + 2) / 18) * (pw - 24);
  const p = PHRASES[pi];
  for (let row = 0; row < 2; row++) {
    const y = y0 + row * (rh + 2), active = row ? q >= 14 : q < 14;
    g.fillStyle = '#140c24'; g.fillRect(x0, y, pw, rh);
    g.fillStyle = active ? (row ? '#2c60b8' : '#b02840') : '#38304c'; g.fillRect(x0 + 1, y + 1, pw - 2, rh - 2);
    g.fillStyle = active ? '#ffffff60' : '#ffffff20';
    g.fillRect(X(0) | 0, y + 10, X(16) - X(0) | 0, 1);
    for (let b = 0; b <= 16; b += 4) g.fillRect(X(b) | 0, y + 5, 1, 11);
    p.steps.forEach((st, i) => {
      const x = Math.round(X(st)), n = game.notes.find((k) => k.pi === pi && k.i === i);
      let c = '#fffaf0', r = 3;
      if (row) c = ['#fffaf0', '#80e8ff', '#ffe04c', '#5c5470'][n.state];
      else if (q >= st) c = '#ffe04c';
      const dt = st + 16 - q;
      if (row && !n.state && dt < 3 && dt > -1) { const R = 4 + Math.round(Math.max(0, dt) * 2.5); g.strokeStyle = '#ffe04c'; g.strokeRect(x - R + 0.5, y + 10 - R + 0.5, R * 2, R * 2); }
      if (row && n.state === 2) r = 4;
      g.fillStyle = '#140c24'; g.fillRect(x - r - 1, y + 10 - r, r * 2 + 3, r * 2 + 1); g.fillRect(x - r, y + 9 - r, r * 2 + 1, r * 2 + 3);
      g.fillStyle = c; g.fillRect(x - r, y + 10 - r, r * 2 + 1, r * 2 + 1);
    });
    const at = row ? q - 16 : q;
    if (at >= -2 && at <= 16.5) g.drawImage(icons[row], Math.round(X(at)) - 11, y - 1 - Math.round(Math.abs(Math.sin((s / 4) * Math.PI)) * 3));
  }
  return { pi, q, y: y0 + rh * 2 + 4 };
}

function lyrics(pi, q) {
  const p = PHRASES[pi], me = q >= 16, lines = [[]];
  let i = 0, len = 0;
  const max = Math.floor((W - 12) / 12);
  for (const w of p.words) {
    const n = w.join('').length;
    if (len && len + 1 + n > max) { lines.push([]); len = 0; }
    lines[lines.length - 1].push(w); len += n + (len ? 1 : 0);
  }
  let y = H - bottom - (W > H ? 24 : 52) - (lines.length - 1) * 24;
  for (const line of lines) {
    let x = (W - textWidth(line.map((w) => w.join('')).join(' '), 2)) >> 1;
    for (const w of line) {
      for (const syl of w) {
        const n = game.notes.find((k) => k.pi === pi && k.i === i);
        const c = me ? ['#fffaf0', '#80e8ff', '#ffe04c', '#8c84a0'][n.state] : q >= p.steps[i] ? '#ff8090' : '#fffaf0';
        text(g, syl, x, y, { scale: 2, color: c });
        x += syl.length * 12; i++;
      }
      x += 12;
    }
    y += 24;
  }
}

const mid = (s, y, scale = 1, color = '#fff') => {
  while (scale > 1 && textWidth(s, scale) > W - 8) scale--;
  text(g, s, W / 2, y, { scale, color, align: 0.5 });
};
const wave = (s, y, scale, colors, t) => {
  const w = textWidth(s, scale);
  [...s].forEach((c, i) => text(g, c, (W - w) / 2 + i * 6 * scale, y + Math.sin(t * 4 + i * 0.7) * 3, { scale, color: colors[i % colors.length] }));
};
const veil = (y, h) => { g.fillStyle = '#140c24'; for (let yy = y | 0; yy < y + h; yy++) for (let x = yy & 1; x < W; x += 2) g.fillRect(x, yy, 1, 1); };

function hud(s, t) {
  g.clearRect(0, 0, W, H);
  const tall = H > W;
  if (game.mode === 'title' || game.mode === 'loading') {
    const k = Math.min(6, Math.floor((W - 16) / 30)), y = top + (tall ? H * 0.07 : 10);
    wave('JOULU', y, tall ? k : 4, ['#ff5060', '#fffaf0'], t);
    wave('RYTMI', y + (tall ? k : 4) * 9, tall ? k : 4, ['#60e890', '#ffe04c'], t + 1);
    const b = H - bottom - (tall ? 96 : 56);
    mid('KUUNTELE PUKKIA,', b, 1, '#fffaf0'); mid('TOISTA RYTMI NAPAUTTAMALLA!', b + 13, 1, '#fffaf0');
    if (t % 1 < 0.7) mid('NAPAUTA RUUTUA', b + 32, 2, '#ffe04c');
    if (game.best && tall) mid(`ENNÄTYS ${game.best}`, b + 62, 1, '#9ce8ff');
    return;
  }
  text(g, `${game.score}`, 6, top + 9, { color: '#ffe04c' });
  g.drawImage(ball, Math.round(W / 2) - 22, top + 3, 16, 17); text(g, `${game.awarded}/16`, W / 2 - 4, top + 9);
  text(g, `KIERROS ${game.round}`, W - 6, top + 9, { align: 1, color: '#9ce8ff' });

  if (game.mode === 'result') {
    // otsikko ylös ja luvut lumihankeen, jotta kuusi ja tähti näkyvät
    const y = H - bottom - (tall ? 112 : 64), n = game.awarded;
    mid(game.win ? (n === 16 ? 'TÄYDELLINEN JOULU!' : 'JOULU PELASTETTU!') : 'KUUSI JÄI PIMEÄKSI', top + 28, 2, game.win ? '#ffe04c' : '#ff8090');
    mid(game.win ? `KORISTEITA ${n}/16` : `KORISTEITA ${n}/16 - TARVITAAN ${NEED}`, y, 1);
    mid(`PISTEET ${game.score}`, y + 12, 1, '#9ce8ff');
    mid(game.score && game.score >= game.best ? 'UUSI ENNÄTYS!' : `ENNÄTYS ${game.best}`, y + 24, 1, '#80f0a0');
    if (t % 1 < 0.7 && now() - game.endAt > 1300) mid(game.win ? 'NOPEAMPI KIERROS' : 'YRITÄ UUDESTAAN', H - bottom - (tall ? 60 : 26), 2, '#ffe04c');
    return;
  }

  const { pi, q, y } = timeline(s);
  if (s < INTRO) {
    const b = H - bottom - (tall ? 62 : 34);
    if (s < INTRO - 16) { mid('KUUNTELE PUKKIA,', b, 2); mid('SITTEN SINÄ!', b + 22, 2, '#ffe04c'); }
    else mid(`${Math.min(4, Math.floor((INTRO - s) / 4) + 1)}`, b - 8, 4, '#ffe04c');
  } else if (s < END) {
    lyrics(pi, q);
    if (q >= 13 && q < 17) mid('SINÄ!', y + 10, 3, '#ffe04c');
  }
  const f = game.fb, age = f && (now() - f.at) / 1000;
  if (f && age < 0.7 && !(q >= 13 && q < 16)) mid(f.txt, y + 12 - Math.min(age * 30, 6), 2, f.color);
  if (game.combo >= 5) text(g, `PUTKI ${game.combo}`, W - 6, y + 36, { align: 1, color: '#ffb050' });
  if (game.paused) { veil(0, H); mid('TAUKO', H * 0.42, 4, '#fffaf0'); mid('NAPAUTA JATKAAKSESI', H * 0.42 + 42, 1, '#ffe04c'); }
}

// ---------- pääsilmukka ----------
let last = now();
function frame() {
  requestAnimationFrame(frame);
  const n = now(), t = n / 1000, dt = Math.min((n - last) / 1000, 0.1); last = n;
  let s = 0, beat = t * 1.6, turn = null;
  if (game.mode === 'play') {
    music.schedule();
    if (game.paused) s = game.frozen ?? 0;
    else { s = songTime(n) / music.sd; game.frozen = s; tick(s, t); }
    beat = s / 4;
    const rel = s - INTRO;
    if (rel >= -4 && s < END) turn = ((rel + 32) % 32) >= 14 && rel >= 0 ? 'elf' : 'santa';
    if (turn !== game.lastTurn) { if (turn) stage[turn].flip = t; game.lastTurn = turn; }
  }
  const m = game.mood && n < game.mood.until ? game.mood.v : 0;
  const over = game.mode === 'result' ? (game.win ? 1 : -1) : 0;
  if (!(game.mode === 'play' && game.paused)) stage.render(t, dt, beat, turn, { santa: over > 0 ? 1 : 0, elf: over || m });
  hud(s, t);
}
requestAnimationFrame(frame);
