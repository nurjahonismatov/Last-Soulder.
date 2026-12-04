// Synthesized WebAudio sound: ambience, sfx and adaptive music. Browser-only, lazy.
import { settings } from "./state";

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode, ambBus: GainNode;
let noiseBuf: AudioBuffer;
let windGain: GainNode, rainGain: GainNode, waterGain: GainNode;
let musicMode: "prep" | "attack" | "menu" = "menu";
let musicTimer = 0, step = 0;
const last: Record<string, number> = {};

export function initAudio() {
  if (ctx) { void ctx.resume(); return; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.connect(master);
  ambBus = ctx.createGain(); ambBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (freq: number, type: BiquadFilterType, q = 0.7) => {
    const src = ctx!.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx!.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(ambBus); src.start();
    return g;
  };
  windGain = loop(400, "lowpass"); rainGain = loop(2500, "highpass"); waterGain = loop(900, "bandpass", 2);
  applyVolumes();
}

export function applyVolumes() {
  if (!ctx) return;
  const m = settings.muted ? 0 : settings.master;
  master.gain.value = m; sfxBus.gain.value = settings.sfx; musicBus.gain.value = settings.music * 0.55; ambBus.gain.value = 0.6;
}

function env(g: GainNode, t: number, a: number, peak: number, dec: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function tone(freq: number, dur: number, type: OscillatorType, vol: number, bus: GainNode, slide = 0, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  const g = ctx.createGain(); env(g, t, 0.01, vol, dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function burst(freq: number, dur: number, vol: number, type: BiquadFilterType = "bandpass", q = 1, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

export type Sfx = "chop" | "mine" | "build" | "arrow" | "hit" | "growl" | "horn" | "roar" | "magic" | "boom" | "click" | "place" | "error" | "recruit" | "victory" | "death" | "step" | "thunder" | "voice";
export function sfx(name: Sfx, throttle = 0.06) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if ((last[name] ?? 0) + throttle > now) return;
  last[name] = now;
  switch (name) {
    case "chop": burst(900, 0.08, 0.35, "bandpass", 3); tone(180, 0.08, "triangle", 0.2, sfxBus, 0.6); break;
    case "mine": tone(1800 + Math.random() * 400, 0.25, "sine", 0.12, sfxBus, 0.98); burst(3000, 0.05, 0.2, "highpass"); break;
    case "build": burst(500, 0.06, 0.3, "bandpass", 4); tone(240, 0.06, "square", 0.05, sfxBus, 0.7); break;
    case "arrow": burst(2400, 0.18, 0.12, "bandpass", 6); break;
    case "hit": burst(700, 0.07, 0.25, "lowpass"); break;
    case "growl": tone(70 + Math.random() * 30, 0.7, "sawtooth", 0.08, sfxBus, 0.7); burst(300, 0.5, 0.08, "lowpass"); break;
    case "horn": tone(146, 1.6, "sawtooth", 0.14, sfxBus, 1.0); tone(220, 1.6, "sawtooth", 0.08, sfxBus, 1.0, 0.1); break;
    case "roar": tone(110, 1.2, "sawtooth", 0.18, sfxBus, 0.5); burst(600, 1, 0.25, "lowpass"); break;
    case "magic": tone(880, 0.35, "sine", 0.1, sfxBus, 2); tone(1320, 0.3, "triangle", 0.05, sfxBus, 1.5); break;
    case "boom": burst(150, 0.6, 0.5, "lowpass"); tone(60, 0.5, "sine", 0.3, sfxBus, 0.5); break;
    case "click": tone(1200, 0.04, "triangle", 0.06, sfxBus); break;
    case "place": tone(330, 0.12, "triangle", 0.12, sfxBus, 1.5); break;
    case "error": tone(160, 0.18, "square", 0.06, sfxBus, 0.8); break;
    case "recruit": tone(392, 0.14, "triangle", 0.1, sfxBus); tone(523, 0.2, "triangle", 0.1, sfxBus, 1, 0.1); break;
    case "victory": [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "triangle", 0.12, sfxBus, 1, i * 0.15)); break;
    case "death": tone(300, 0.4, "sawtooth", 0.07, sfxBus, 0.3); break;
    case "step": burst(250, 0.04, 0.05, "lowpass"); break;
    case "thunder": burst(90, 2.5, 0.7, "lowpass"); break;
    case "voice": tone(180 + Math.random() * 60, 0.18, "sawtooth", 0.05, sfxBus, 1.3); tone(240, 0.15, "sawtooth", 0.04, sfxBus, 0.8, 0.15); break;
  }
}

const SCALES = { prep: [0, 3, 7, 10, 12, 15], attack: [0, 1, 5, 7, 8, 12], menu: [0, 3, 7, 12, 10, 7] };
export function setMusic(mode: "prep" | "attack" | "menu") { musicMode = mode; }

// Called every frame from the game stepper with ambience params
export function tickAudio(dt: number, p: { wind: number; rain: number; water: number; day: number }) {
  if (!ctx) return;
  windGain.gain.value += (p.wind * 0.25 - windGain.gain.value) * Math.min(1, dt * 2);
  rainGain.gain.value += (p.rain * 0.18 - rainGain.gain.value) * Math.min(1, dt * 2);
  waterGain.gain.value += (p.water * 0.1 - waterGain.gain.value) * Math.min(1, dt * 2);
  if (p.day > 0.5 && Math.random() < dt * 0.25) { // birds
    const f = 2200 + Math.random() * 1500;
    for (let i = 0; i < 3; i++) tone(f, 0.08, "sine", 0.025, ambBus, 1.4, i * 0.12);
  }
  if (p.day < 0.3 && Math.random() < dt * 0.08) tone(420, 0.5, "sine", 0.02, ambBus, 0.9); // owl-ish
  musicTimer -= dt;
  if (musicTimer <= 0) {
    const fast = musicMode === "attack";
    musicTimer = fast ? 0.32 : 0.7;
    const sc = SCALES[musicMode];
    const root = fast ? 98 : 110;
    if (step % 8 === 0) { tone(root / 2, fast ? 2.4 : 5, "sawtooth", 0.05, musicBus); tone(root * 1.5, fast ? 2.4 : 5, "triangle", 0.03, musicBus); }
    if (Math.random() < (fast ? 0.7 : 0.45)) {
      const n = sc[Math.floor(Math.random() * sc.length)]!;
      tone(root * 2 * Math.pow(2, n / 12), fast ? 0.3 : 1.4, fast ? "square" : "triangle", fast ? 0.025 : 0.04, musicBus);
    }
    if (fast) { if (step % 2 === 0) tone(55, 0.25, "sine", 0.22, musicBus, 0.5); if (step % 4 === 2) { if (ctx) burst(200, 0.12, 0.1, "lowpass"); } }
    step++;
  }
}
