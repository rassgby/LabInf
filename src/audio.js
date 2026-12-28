// Sons synthétisés (Web Audio) : aucun fichier à télécharger.
export class Audio {
  constructor() { this.on = true; }
  init() { if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (this.c = new C()); this.out_ = c.createGain(); this.out_.gain.value = 0.55; this.out_.connect(c.destination);
    const b = (this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; const f = (this.ff = c.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 420; const g = (this.fg = c.createGain()); g.gain.value = 0; s.connect(f).connect(g).connect(this.out_); s.start(); const o = (this.fo = c.createOscillator()); o.type = 'triangle'; o.frequency.value = 60; const og = (this.og = c.createGain()); og.gain.value = 0; o.connect(og).connect(this.out_); o.start(); }
  mute(m) { this.on = !m; if (this.out_) this.out_.gain.value = m ? 0 : 0.55; }
  noise(t, d, f, q, v, type = 'bandpass') { if (!this.c) return; const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), T = c.currentTime + t; s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.0008, T + d); s.connect(b).connect(g).connect(this.out_); s.start(T, Math.random()); s.stop(T + d); }
  tone(t, d, f, v, type = 'sine', sq) { if (!this.c) return; const c = this.c, o = c.createOscillator(), g = c.createGain(), T = c.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, T); if (sq) g.gain.setValueAtTime(v, T + d - 0.01); g.gain.exponentialRampToValueAtTime(0.0008, T + d); o.connect(g).connect(this.out_); o.start(T); o.stop(T + d); }
  click(id) { if (['psu', 'motherboard', 'gpu', 'hdd', 'panel', 'cooler'].includes(id)) { this.noise(0, 0.12, 320, 1, 0.7); this.noise(0.03, 0.05, 2400, 2, 0.4); } else { this.noise(0, 0.025, 3100, 2, 0.8); this.noise(0.045, 0.03, 2100, 2, 0.6); } }
  out() { this.noise(0, 0.07, 1200, 1, 0.35); } plug() { this.noise(0, 0.03, 1500, 2, 0.6); this.noise(0.05, 0.025, 3400, 3, 0.8); } unplug() { this.noise(0, 0.05, 2200, 2, 0.5); }
  drop(s) { this.noise(0, 0.09 + s * 0.12, 240 - s * 90, 0.9, 0.5 + s * 0.5, 'lowpass'); this.noise(0, 0.03, 1700, 1, 0.2); } tink() { this.tone(0, 0.16, 5200, 0.05); this.tone(0.03, 0.12, 6900, 0.035); this.noise(0, 0.02, 6000, 3, 0.2); }
  ratchet() { for (let i = 0; i < 7; i++) this.noise(i * 0.055, 0.018, 2700 + (i % 2) * 500, 4, 0.35); } lever() { this.noise(0, 0.1, 900, 2, 0.4); this.noise(0.22, 0.03, 2900, 2, 0.6); } rocker() { this.noise(0, 0.03, 1900, 1.5, 0.9); this.noise(0.012, 0.04, 700, 1.5, 0.6); }
  button() { this.noise(0, 0.02, 2600, 2, 0.5); this.noise(0.08, 0.02, 2100, 2, 0.35); } tap() { this.noise(0, 0.02, 1500, 2, 0.3); } squish() { this.noise(0.45, 0.5, 600, 1, 0.12); } error() { this.tone(0, 0.09, 220, 0.1, 'triangle'); this.tone(0.1, 0.14, 175, 0.1, 'triangle'); } ok() { this.tone(0, 0.12, 660, 0.09); this.tone(0.1, 0.22, 880, 0.09); }
  porte() { this.noise(0, 0.03, 1700, 2, 0.5); this.noise(0.05, 0.05, 700, 1.2, 0.5); this.noise(0.1, 0.55, 260, 0.8, 0.22, 'lowpass'); }
  close() { this.c?.close(); this.c = null; }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(i * 0.11, 0.4, f, 0.09)); }
  beeps(p) { let t = 0; for (const k of p || '') { const d = k === 'L' ? 0.75 : 0.16; this.tone(t, d, 1000, 0.09, 'square', true); t += d + 0.22; } }
  fan(v) { if (!this.c) return; const t = this.c.currentTime; this.fg.gain.setTargetAtTime(v * 0.075, t, 0.1); this.ff.frequency.setTargetAtTime(160 + v * 420, t, 0.1); this.og.gain.setTargetAtTime(v * 0.008, t, 0.1); this.fo.frequency.setTargetAtTime(30 + v * 86, t, 0.1); }
}
