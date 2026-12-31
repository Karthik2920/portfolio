// The building's sounds: steps on carpet, doors, a chair, lamps, paper, a pencil. All made here from filtered
// noise and a few soft tones, so there are no audio files to load or license. Quiet on purpose, never while
// the microphone is on, and one switch turns them all off.
(() => {
  const RATE = 44100, made = new Map(), log = [];
  let ctx = null, out = null, off = false, last = {};
  try { off = localStorage.getItem("sounds-off") === "1"; } catch { /* not remembered */ }

  // Each recipe paints into an offline mix. n = noise through a filter, t = a tone; both fade in and out.
  const kit = (c, to) => {
    const len = RATE * 2, white = c.createBuffer(1, len, RATE), d = white.getChannelData(0);
    let seed = 11;
    for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 1073741823) - 1; }
    const shape = (g, at, up, down, level) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + up); g.gain.exponentialRampToValueAtTime(0.0001, at + up + down); };
    const n = (at, up, down, level, type, f0, f1 = f0, q = 0.8) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = white; s.loop = true; f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + up + down);
      shape(g, at, up, down, level); s.connect(f).connect(g).connect(to); s.start(at, (at * 0.37) % 1); s.stop(at + up + down + 0.02);
    };
    const t = (at, up, down, level, f0, f1 = f0, type = "sine") => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + up + down);
      shape(g, at, up, down, level); o.connect(g).connect(to); o.start(at); o.stop(at + up + down + 0.02);
    };
    // wood under strain: a run of tiny knocks through a narrow band, speeding up then slowing
    const creak = (at, long, level, f0, f1) => { for (let x = 0, i = 0; x < long; i++) { const k = x / long; n(at + x, 0.001, 0.014, level * Math.sin(Math.PI * (0.08 + k * 0.9)), "bandpass", f0 + (f1 - f0) * k + (i % 3) * 14, undefined, 14); x += 0.012 + 0.016 * Math.abs(k - 0.45); } };
    return { n, t, creak };
  };
  // name: [seconds, how much hallway echo, how to make it]
  const RECIPES = {
    stepA: [0.3, 0.16, ({ n, t }) => { t(0, 0.004, 0.09, 0.3, 150, 80); n(0, 0.004, 0.08, 0.6, "bandpass", 620, 330, 0.9); n(0.055, 0.008, 0.06, 0.2, "bandpass", 1500, 900); }],
    stepB: [0.3, 0.16, ({ n, t }) => { t(0, 0.004, 0.08, 0.28, 132, 72); n(0, 0.004, 0.09, 0.56, "bandpass", 520, 290, 0.9); n(0.062, 0.008, 0.055, 0.18, "bandpass", 1250, 800); }],
    door: [1.3, 0.3, ({ n, t, creak }) => { n(0, 0.001, 0.025, 0.5, "bandpass", 2300, 1500, 3); t(0.004, 0.001, 0.03, 0.2, 640, 380, "triangle"); n(0.09, 0.001, 0.035, 0.35, "bandpass", 1300, 800, 2); creak(0.2, 0.62, 0.5, 430, 660); n(0.2, 0.3, 0.6, 0.05, "lowpass", 700, 300); }],
    shut: [0.9, 0.34, ({ n, t }) => { n(0, 0.12, 0.06, 0.06, "lowpass", 500, 900); t(0.16, 0.003, 0.2, 0.75, 96, 44); n(0.16, 0.002, 0.09, 0.5, "lowpass", 900, 200); n(0.215, 0.001, 0.022, 0.24, "bandpass", 2100, 1500, 3); }],
    wall: [1.6, 0.2, ({ n, t }) => { n(0, 0.45, 0.85, 0.32, "lowpass", 160, 420); t(0, 0.4, 0.8, 0.22, 46, 58); t(1.14, 0.004, 0.2, 0.4, 70, 42); }],
    chair: [1.1, 0.2, ({ n, t, creak }) => { n(0, 0.16, 0.2, 0.16, "bandpass", 700, 420, 1.2); t(0.4, 0.01, 0.16, 0.42, 86, 50); n(0.4, 0.02, 0.3, 0.22, "lowpass", 620, 200); creak(0.52, 0.22, 0.22, 300, 240); }],
    lamp: [1.5, 0.24, ({ n, t }) => { n(0, 0.001, 0.014, 0.6, "bandpass", 3200, 2400, 2); n(0.05, 0.001, 0.02, 0.42, "bandpass", 1900, 1500, 2.5); t(0.07, 0.05, 1.1, 0.1, 392); t(0.1, 0.06, 1.1, 0.07, 587.3); t(0.13, 0.07, 1, 0.035, 784); }],
    paper: [0.6, 0.08, ({ n }) => { n(0, 0.05, 0.2, 0.3, "bandpass", 2600, 5200, 0.7); n(0.1, 0.02, 0.1, 0.16, "highpass", 4200, 3600); n(0.23, 0.004, 0.09, 0.3, "bandpass", 1500, 700, 0.8); }],
    stamp: [0.5, 0.14, ({ n, t }) => { t(0, 0.002, 0.14, 0.85, 130, 56); n(0, 0.001, 0.05, 0.5, "lowpass", 1500, 260); n(0.1, 0.01, 0.06, 0.08, "bandpass", 2600, 1800); }],
    drawer: [0.7, 0.12, ({ n, t }) => { n(0, 0.08, 0.28, 0.3, "bandpass", 420, 760, 1.1); n(0.02, 0.1, 0.24, 0.09, "bandpass", 1900, 2600, 2); t(0.35, 0.002, 0.08, 0.45, 150, 84); n(0.35, 0.001, 0.04, 0.3, "bandpass", 1100, 600, 1.5); }],
    book: [0.6, 0.12, ({ n, t }) => { n(0, 0.07, 0.16, 0.22, "bandpass", 900, 1700, 0.9); t(0.25, 0.003, 0.09, 0.42, 128, 70); n(0.25, 0.002, 0.07, 0.24, "lowpass", 1300, 300); }],
    pencil: [2.2, 0.06, ({ n }) => { let x = 0; for (let i = 0; i < 17; i++) { const long = [0.07, 0.11, 0.05, 0.09, 0.13][i % 5]; n(x, 0.012, long, 0.15 + (i % 3) * 0.04, "bandpass", i % 2 ? 3300 : 2700, i % 2 ? 2500 : 3700, 1.6); x += long + [0.03, 0.05, 0.02, 0.11][i % 4]; } }],
    right: [0.8, 0.2, ({ t }) => { t(0, 0.008, 0.28, 0.2, 523.3); t(0.09, 0.008, 0.5, 0.2, 784); t(0.09, 0.008, 0.3, 0.04, 1568); }],
    wrong: [0.3, 0.08, ({ n, t }) => { t(0, 0.004, 0.13, 0.36, 180, 130, "triangle"); n(0, 0.002, 0.04, 0.12, "lowpass", 700, 300); }],
    snip: [0.3, 0.06, ({ n }) => { n(0, 0.012, 0.05, 0.3, "bandpass", 4200, 5600, 1.6); n(0.075, 0.002, 0.025, 0.4, "bandpass", 3000, 2300, 2); }],
    message: [0.4, 0.1, ({ t }) => { t(0, 0.006, 0.09, 0.2, 440, 520); t(0.07, 0.006, 0.2, 0.16, 659.3); }],
  };
  const LEVEL = { stepA: 0.75, stepB: 0.75, lamp: 0.35, pencil: 0.5, wall: 0.7, wrong: 0.6, right: 0.6, message: 0.55 };

  // Render once, then reuse. The echo is a short burst of fading noise, like a carpeted corridor.
  function render(name) {
    if (!made.has(name)) made.set(name, (async () => {
      const [seconds, wet, paint] = RECIPES[name];
      const c = new OfflineAudioContext(1, Math.ceil(RATE * (seconds + 0.5)), RATE), dry = c.createGain();
      const room = c.createConvolver(), send = c.createGain(), ir = c.createBuffer(1, RATE * 0.45, RATE), d = ir.getChannelData(0);
      let seed = 5;
      for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = ((seed / 1073741823) - 1) * (1 - i / d.length) ** 3.2; }
      room.buffer = ir;
      send.gain.value = wet;
      dry.connect(c.destination);
      dry.connect(room).connect(send).connect(c.destination);
      paint(kit(c, dry));
      const buf = await c.startRendering(), v = buf.getChannelData(0);
      let peak = 0;
      for (const x of v) peak = Math.max(peak, Math.abs(x));
      const k = 0.8 / (peak || 1), tail = RATE * 0.05;
      for (let i = 0; i < v.length; i++) v[i] *= k * Math.min(1, (v.length - i) / tail); // same loudness for all, and never a click at the end
      return buf;
    })());
    return made.get(name);
  }

  const micOn = () => typeof rec !== "undefined" && Boolean(rec.stream);
  async function play(name, { level = 1, every = 60 } = {}) {
    if (off || micOn() || document.hidden || !RECIPES[name]) return;
    const now = performance.now();
    if (now - (last[name] || -1e9) < every) return;
    last[name] = now;
    try {
      if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination); }
      if (ctx.state === "suspended") await ctx.resume();
      const buf = await render(name);
      if (off || micOn() || performance.now() - now > 400) return; // too late to match what's on screen
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buf;
      s.playbackRate.value = 0.96 + Math.random() * 0.08; // never exactly the same twice
      g.gain.value = (LEVEL[name] || 0.8) * level;
      s.connect(g).connect(out);
      s.start();
      log.push(name);
      if (log.length > 200) log.shift();
    } catch { /* no sound is fine */ }
  }
  let foot = 0;
  const watchers = [];
  window.sound = {
    play, render, log, names: Object.keys(RECIPES),
    step: (level = 1) => play((foot ^= 1) ? "stepA" : "stepB", { level, every: 170 }),
    get off() { return off; },
    turn(on) { off = !on; try { if (on) localStorage.removeItem("sounds-off"); else localStorage.setItem("sounds-off", "1"); } catch { /* not remembered */ } if (off) ctx?.suspend(); watchers.forEach((f) => f()); if (on) play("lamp"); },
    watch: (f) => watchers.push(f),
    hush() { ctx?.suspend(); }, // the microphone is about to listen
  };
  // Ready before the first door opens.
  addEventListener("load", () => setTimeout(() => { if (!off) for (const n of Object.keys(RECIPES)) render(n).catch(() => {}); }, 1200));
})();
