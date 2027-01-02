/* Shared behaviour for the v2 case studies and notes: pixel cursor, sounds,
   theme, reading progress, the big wordmark and the footer clocks. */
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = id => document.getElementById(id);

/* pixel-art cursors, drawn from grids */
const ARROW = `X...........
XX..........
XoX.........
XooX........
XoooX.......
XooooX......
XoooooX.....
XooooooX....
XoooooooX...
XooooooooX..
XoooooooooX.
XooooooXXXXX
XoooXooX....
XooXXooX....
XoX..XooX...
XX...XooX...
X.....XooX..
......XooX..
.......XX...`;
const HAND = `.....XX.........
....XooX........
....XooX........
....XooX........
....XooXXX......
....XooXooXXX...
....XooXooXooXX.
.XX.XooXooXooXoX
XooXXooooooooXoX
XoooXooooooooooX
.XooXooooooooooX
..XoooooooooooX.
..XoooooooooooX.
...XooooooooooX.
...XoooooooooX..
....XooooooooX..
.....XooooooX...
.....XXXXXXXX...`;
if (matchMedia('(pointer:fine)').matches) {
  const url = (g, s = 2) => { const r = g.split('\n'), c = document.createElement('canvas'); c.width = r[0].length * s; c.height = r.length * s; const x = c.getContext('2d');
    r.forEach((row, y) => [...row].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = ch === 'X' ? '#101218' : '#fff'; x.fillRect(i * s, y * s, s, s); } })); return c.toDataURL(); };
  document.documentElement.style.setProperty('--cur', `url(${url(ARROW)}) 1 1,auto`);
  document.documentElement.style.setProperty('--cur-hand', `url(${url(HAND)}) 10 1,pointer`);
}

/* synthesized sounds (same as the homepage) */
let ctx, out, noise, last = 0;
let on = (localStorage.getItem('kv-sound') ?? (matchMedia('(hover:hover) and (pointer:fine)').matches ? 'on' : 'off')) === 'on';
const init = () => { if (ctx) return ctx.state !== 'running' && ctx.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ctx = new A(); out = ctx.createGain(); out.gain.value = .28; out.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * .04, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => on && init(), { capture: true, passive: true }));
const ok = () => on && ctx && ctx.state === 'running';
const tone = (type, f1, f2, vol, dur, delay = 0) => { const t = ctx.currentTime + .002 + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); };
const hiss = () => { const t = ctx.currentTime + .002, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 3000; f.Q.value = 1.4; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.0001, t + .012);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + .03); };
const vary = () => 1 + (Math.random() - .5) * .06;
const tick = () => { if (!ok()) return; const n = performance.now(); if (n - last < 45) return; last = n; const r = vary(); tone('triangle', 2200 * r, 1600 * r, .35, .02); };
const click = () => { if (!ok()) return; last = performance.now(); const r = vary(); tone('sine', 580 * r, 330 * r, .7, .045); hiss(); };
const chime = dark => { if (!ok()) return; const n = dark ? [[880, 740], [587, 494]] : [[523, 587], [784, 880]]; tone('sine', n[0][0], n[0][1], .45, .15); tone('sine', n[1][0], n[1][1], .38, .22, .08); };
const snd = $('snd');
snd.setAttribute('aria-pressed', on);
snd.addEventListener('click', () => { on = !on; localStorage.setItem('kv-sound', on ? 'on' : 'off'); if (on) init(); snd.setAttribute('aria-pressed', on); click(); });
document.addEventListener('pointerover', e => { const t = e.target.closest('a,button'); if (t && !t.contains(e.relatedTarget)) tick(); });
document.addEventListener('click', e => { const t = e.target.closest('a,button'); if (t && t !== snd) click(); });

/* theme */
const saved = localStorage.getItem('kv-theme'); if (saved) document.documentElement.dataset.theme = saved;
$('thm').addEventListener('click', () => { const d = document.documentElement.dataset.theme !== 'dark'; document.documentElement.dataset.theme = d ? 'dark' : 'light'; localStorage.setItem('kv-theme', d ? 'dark' : 'light'); chime(d); });

/* reading progress */
const bar = document.querySelector('.progress');
if (bar) addEventListener('scroll', () => { const h = document.documentElement; bar.style.width = (h.scrollTop / (h.scrollHeight - innerHeight) * 100) + '%'; }, { passive: true });

/* the big karthiksaraf.dev */
const wm = $('wordmark');
wm.innerHTML = [...'karthiksaraf.dev'].map((ch, i) => `<span style="transition-delay:${i * .035}s">${ch}</span>`).join('');
const fit = () => { wm.style.fontSize = '100px'; wm.style.fontSize = Math.floor(100 * (document.documentElement.clientWidth - 24) / wm.scrollWidth) + 'px'; };
document.fonts.ready.then(fit); addEventListener('resize', fit); fit();
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { e.target.classList.add('in'); io.disconnect(); } }, { threshold: .2 }).observe($('word'));

/* clocks */
const clocks = () => { const o = { hour: '2-digit', minute: '2-digit', hour12: false };
  $('tx').textContent = new Date().toLocaleTimeString('en-GB', { ...o, timeZone: 'America/Chicago' }); $('you').textContent = new Date().toLocaleTimeString('en-GB', o); };
clocks(); setInterval(clocks, 15000);
})();
