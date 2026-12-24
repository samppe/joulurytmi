// Kaikki äänet syntetisoidaan Web Audiolla, ei äänitiedostoja.
import { INTRO, END, PHRASE, MELODY, PHRASES, chordAt, pitch } from './song.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const VOWEL = { A: [720, 1150], E: [500, 1850], I: [310, 2250], O: [480, 850], U: [330, 700], Y: [310, 1850], 'Ä': [750, 1600], 'Ö': [480, 1450] };

export class Music {
  constructor() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* vanha iOS */ }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = (this.ctx = new AC({ latencyHint: 'interactive' }));
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5;
    const master = ctx.createGain(); master.gain.value = 0.72; comp.connect(master); master.connect(ctx.destination);
    this.out = ctx.createGain(); this.out.gain.value = 0.7; this.out.connect(comp);

    const n = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, n, n);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
    // lyhyt PS1-henkinen kaiku
    const len = (n * 0.9) | 0, ir = ctx.createBuffer(2, len, n);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const rev = ctx.createConvolver(); rev.buffer = ir;
    this.wet = ctx.createGain(); this.wet.gain.value = 0.22;
    this.wet.connect(rev); rev.connect(comp);
    this.playing = false; this.offset = null;
  }

  /** Kuuluva aika sekunteina; tasoitettu performance.now():lla, koska currentTime liikkuu portaittain. */
  time(perf = performance.now()) {
    const lat = Math.min(this.ctx.outputLatency || this.ctx.baseLatency || 0, 0.4);
    const raw = this.ctx.currentTime - lat - performance.now() / 1000;
    if (this.offset === null || Math.abs(raw - this.offset) > 0.06) this.offset = raw;
    else this.offset += (raw - this.offset) * 0.05;
    return perf / 1000 + this.offset;
  }

  start(bpm) {
    this.sd = 60 / bpm / 4;
    this.t0 = this.ctx.currentTime + 0.25;
    this.next = 0; this.playing = true; this.offset = null;
  }
  stop() { this.playing = false; }

  schedule() {
    if (!this.playing || this.ctx.state !== 'running') return;
    while (this.playing && this.t0 + this.next * this.sd < this.ctx.currentTime + 0.18) {
      // taustalta palatessa ohitetaan menneet askeleet sen sijaan että ne soisivat kasana
      const t = this.t0 + this.next * this.sd;
      if (t > this.ctx.currentTime - 0.02) this.step(this.next, t);
      if (++this.next > END) this.playing = false;
    }
  }

  step(s, t) {
    const q = s % 16, bar = s >> 4, d = this.sd;
    if (s === END) { [48, 60, 64, 67, 72].forEach((m) => this.tone(t, m, 2.2, 'triangle', 0.16)); this.kick(t); this.sleigh(t, 0.3); this.bell(t, 84, 0.2); return; }
    const inSong = s >= INTRO, response = inSong && (s - INTRO) % PHRASE >= 16;
    const section = inSong ? (s - INTRO) >> 7 : 0; // 4 säettä
    const root = chordAt(s - INTRO);

    if (s >= 32) {
      if (q === 0 || q === 7 || q === 10) this.kick(t);
      if (q === 4 || q === 12) this.snare(t);
      if (q === 15 && bar % 4 === 3) this.snare(t, 0.4);
      const b = { 0: 0, 3: 0, 6: 12, 8: 0, 10: 7, 14: 10 }[q];
      if (b !== undefined) this.bass(t, 36 + root - (root > 5 ? 12 : 0) + b, d * 1.7);
    }
    if (q % 2 === 0) this.sleigh(t, q % 4 === 0 ? 0.13 : 0.07);
    if (s >= 32 && q % 4 === 2) this.hat(t);
    if (q === 6 || q === 14) [0, 4, 7].forEach((i) => this.tone(t, 60 + root - (root > 5 ? 12 : 0) + i, d * 1.4, 'square', 0.028));
    if (section !== 2) for (const [ms, m] of MELODY[((bar - INTRO / 16) % 16 + 16) % 16]) if (ms === q) this.bell(t, m, response ? 0.045 : 0.09);
    if (s >= INTRO - 16 && s < INTRO && q % 4 === 0) this.tone(t, q === 12 ? 84 : 79, 0.09, 'square', 0.09);

    if (inSong && !response) {
      const p = PHRASES[(s - INTRO) / PHRASE | 0], i = p.steps.indexOf(q);
      if (i >= 0) this.sing(t, p.syl[i], pitch(s - INTRO, i), Math.min(((p.steps[i + 1] ?? 16) - q) * d * 0.85, 0.42), false);
    }
  }

  env(t, peak, dur, attack = 0.004, wet = 0) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
    g.connect(this.out);
    if (wet) g.connect(this.wet);
    return g;
  }
  osc(t, type, f, dur, dest) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  noise(t, dur, type, f, qv, dest) {
    const n = this.ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = qv;
    n.connect(b); b.connect(dest); n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.05);
  }
  kick(t) { this.osc(t, 'sine', 150, 0.25, this.env(t, 0.75, 0.25)).frequency.exponentialRampToValueAtTime(42, t + 0.12); }
  snare(t, v = 1) { this.noise(t, 0.16, 'highpass', 1500, 0.7, this.env(t, 0.3 * v, 0.16, 0.001, 1)); this.osc(t, 'triangle', 190, 0.1, this.env(t, 0.3 * v, 0.1)); }
  hat(t) { this.noise(t, 0.05, 'highpass', 8000, 0.7, this.env(t, 0.1, 0.05, 0.001)); }
  sleigh(t, v) { this.noise(t, 0.12, 'bandpass', 7200, 6, this.env(t, v * 2, 0.12, 0.002, 1)); this.noise(t + 0.025, 0.08, 'bandpass', 9400, 8, this.env(t + 0.025, v, 0.08, 0.002)); }
  bass(t, m, dur) {
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
    f.connect(this.env(t, 0.34, dur)); this.osc(t, 'sawtooth', hz(m), dur, f);
  }
  tone(t, m, dur, type, v) { this.osc(t, type, hz(m), dur, this.env(t, v, dur, 0.005, 1)); }
  bell(t, m, v) { const e = this.env(t, v, 0.5, 0.002, 1); this.osc(t, 'sine', hz(m), 0.5, e); const g = this.ctx.createGain(); g.gain.value = 0.35; g.connect(e); this.osc(t, 'sine', hz(m) * 3.01, 0.5, g); }

  /** Formanttilaulaja: tavun vokaalit ohjaavat suodattimia, alkukonsonantti on kohinaa. */
  sing(t, syl, midi, dur, high) {
    const ctx = this.ctx, vs = [...syl].filter((c) => VOWEL[c]);
    const a = VOWEL[vs[0]] || VOWEL.O, b = VOWEL[vs[vs.length - 1]] || a, k = high ? 1.25 : 1, first = syl[0];
    if (first === 'H') this.noise(t, 0.07, 'bandpass', a[1] * k, 1.5, this.env(t, 0.35, 0.07, 0.01));
    else if ('SR'.includes(first)) this.noise(t, 0.07, 'highpass', 4500, 0.7, this.env(t, 0.16, 0.07, 0.008));
    else if ('TKPG'.includes(first)) this.noise(t, 0.025, 'bandpass', first === 'P' ? 900 : 2800, 1, this.env(t, 0.5, 0.025, 0.001));
    const v = t + (first === 'H' ? 0.025 : 0.008), g = this.env(v, high ? 0.75 : 0.95, dur + 0.05, 0.015, 1);
    g.gain.cancelScheduledValues(v);
    g.gain.setValueAtTime(0.0001, v); g.gain.linearRampToValueAtTime(high ? 0.75 : 0.95, v + 0.015);
    g.gain.setValueAtTime(high ? 0.75 : 0.95, v + dur * 0.6); g.gain.linearRampToValueAtTime(0.0001, v + dur);
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    [[0, 1, 7], [1, 0.6, 10], [2, 0.22, 10]].forEach(([i, amp, qv]) => {
      const f = ctx.createBiquadFilter(), ga = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = qv; ga.gain.value = amp * 2.4;
      f.frequency.setValueAtTime((a[i] || 2800) * k, v + dur * 0.35);
      f.frequency.linearRampToValueAtTime((b[i] || 2800) * k, v + dur * 0.7);
      mix.connect(f); f.connect(ga); ga.connect(g);
    });
    for (const det of [-6, 7]) {
      const f0 = hz(midi), o = this.osc(v, 'sawtooth', f0 * 1.12, dur, mix);
      o.detune.value = det;
      o.frequency.exponentialRampToValueAtTime(f0, v + 0.05);
      o.frequency.setValueAtTime(f0, v + dur * 0.6); o.frequency.exponentialRampToValueAtTime(f0 * 0.9, v + dur);
    }
  }

  tap(syl, step, i) { this.sing(this.ctx.currentTime, syl, pitch(step, i) + 12, 0.24, true); }
  oops() { const t = this.ctx.currentTime; this.osc(t, 'square', 150, 0.13, this.env(t, 0.09, 0.13)).frequency.exponentialRampToValueAtTime(80, t + 0.12); }
  reward(gold) { const t = this.ctx.currentTime; (gold ? [84, 88, 91, 96] : [84, 91]).forEach((m, i) => this.bell(t + i * 0.06, m, 0.13)); }
  fanfare(win) { const t = this.ctx.currentTime + 0.05; (win ? [72, 76, 79, 84, 79, 84] : [67, 65, 63, 60]).forEach((m, i) => { this.tone(t + i * 0.13, m, 0.25, 'square', 0.08); this.bell(t + i * 0.13, m + 12, 0.1); }); }
}
