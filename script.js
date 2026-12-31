{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);

/* ---------- data ---------- */
const projects = [
  { name: 'Prepd', sub: 'Spoken interview practice for Mac',
    text: 'Reads your resume and the job, interviews you in a human voice, and gives one fix at a time. Code checks every quote against what you really said.',
    big: 'Speech stays on the Mac. Free to download',
    tags: ['Electron', 'Node.js', 'Claude API', 'Vercel', 'Redis'], bg: '#3d0f1d', art: 'prepd', cs: 'prepd', site: '/prepd' },
  { name: 'RAG Pipeline', sub: 'Real-time ingestion and retrieval',
    text: 'Team project (Corpus Architect). Chunks PDFs and Markdown, tags source metadata, skips duplicates and stores embeddings in ChromaDB. Three LangGraph nodes rewrite the question, retrieve, and answer with citations, or refuse.',
    big: 'Answers scored out of 10, with hallucination safeguards',
    tags: ['LangChain', 'LangGraph', 'ChromaDB', 'Streamlit'], bg: '#0b0b0f', art: 'rag', cs: 'rag-agent', repo: 'rag-agent' },
  { name: 'Pharma Sales Analytics', sub: 'Medallion data pipeline',
    text: 'Three PySpark Glue jobs move a Kaggle pharmacy sales dataset through Bronze, Silver and Gold layers on S3, into Snowflake tables and Databricks views of seasonal demand and drug rankings.',
    big: '6 years of daily sales across 8 drug categories',
    tags: ['PySpark', 'AWS Glue', 'Snowflake', 'Databricks'], bg: '#f3ede4', art: 'pharma', cs: 'pharma-pipeline', repo: 'pharma-sales-pipeline' },
  { name: 'Cutover', sub: 'Recoverable CRM migration',
    text: 'Configurable CSV field mapping with validation rehearsals, SQLite transactional checkpoints, idempotent resume and conflict-aware rollback.',
    big: '1,000 contacts recovered, zero duplicates',
    tags: ['Python', 'SQLite', 'GitHub Actions'], bg: '#e6f0fd', art: 'cutover', cs: 'cutover', repo: 'cutover', demo: 'cut' },
  { name: 'Dockside', sub: 'Supply disruption recovery planner',
    text: 'Joins inventory, shipments, orders and bills of materials to trace shortages, then compares 81 recovery strategies with exportable decision reports.',
    big: 'Modelled cost cut from $1,700 to $850',
    tags: ['Python', 'HTTP APIs', 'Scenario modelling'], bg: '#e9f5ee', art: 'dock', cs: 'dockside', repo: 'dockside', demo: 'dock' }
];

const art = {
  prepd: `<svg viewBox="0 0 200 120"><path d="M78 40H122V84H78Z" fill="#6b2038"/><path d="M92 84H108L150 120H50Z" fill="#ff4a1c"/>
    <path d="M8 6L52 28V96L8 118Z" fill="#2440dc"/><path d="M192 6L148 28V96L192 118Z" fill="#2c7a55"/><rect x="90" y="50" width="20" height="34" fill="#ff4a1c"/>
    <circle cx="46" cy="64" r="2.4" fill="#ffd9a0"/><circle cx="154" cy="64" r="2.4" fill="#ffd9a0"/><circle class="pulse" cx="106" cy="68" r="1.8" fill="#fff"/></svg>`,
  rag: `<svg viewBox="0 0 200 120">${[0,1,2].map(i=>`<rect x="${10+i*8}" y="${20+i*8}" width="46" height="60" rx="6" fill="#1d1d24" stroke="#3a3a46"/>`).join('')}
    ${[0,1,2,3].map(i=>`<rect x="${34}" y="${46+i*10}" width="${24-i*4}" height="3" rx="1.5" fill="#55556a"/>`).join('')}
    ${Array.from({length:18},(_,i)=>{const a=i*2.4,r=18+(i%5)*7;return `<circle class="pulse" style="animation-delay:${(i*.13).toFixed(2)}s" cx="${145+Math.cos(a)*r}" cy="${60+Math.sin(a)*r*.8}" r="${2.5+(i%3)}" fill="#2997ff"/>`}).join('')}
    <path d="M78 60 H112" stroke="#2997ff" stroke-width="2" stroke-dasharray="4 5" class="dash"/></svg>`,
  pharma: `<svg viewBox="0 0 200 120">${[['#b07a46','Bronze',90],['#a7a9ac','Silver',64],['#d4a52c','Gold',38]].map(([c,l,w],i)=>
    `<rect x="${100-w}" y="${18+i*32}" width="${w*2}" height="22" rx="11" fill="${c}" class="grow" style="animation-delay:${i*.25}s"/>
     <text x="100" y="${33+i*32}" text-anchor="middle" font-size="11" font-weight="600" fill="#fff" font-family="Inter,system-ui">${l}</text>`).join('')}</svg>`,
  cutover: `<svg viewBox="0 0 200 120"><rect x="10" y="56" width="180" height="8" rx="4" fill="#c8dcf7"/>
    <rect x="10" y="56" width="180" height="8" rx="4" fill="#0071e3" class="fill"/>
    ${[40,80,120,160].map((x,i)=>`<circle cx="${x}" cy="60" r="9" fill="#fff" stroke="#0071e3" stroke-width="3"/><path d="M${x-4} 60 l3 3 l5 -6" stroke="#0071e3" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}
    <text x="10" y="40" font-size="11" fill="#33507a" font-family="Inter,system-ui">checkpoint</text><text x="190" y="88" font-size="11" fill="#33507a" text-anchor="end" font-family="Inter,system-ui">resume</text></svg>`,
  dock: `<svg viewBox="0 0 200 120"><path d="M10 96 H190" stroke="#2f7a4f" stroke-width="2"/>
    ${[['#2f7a4f',20],['#e07b39',62],['#2f7a4f',104],['#3e6fb0',146]].map(([c,x],i)=>`<rect x="${x}" y="${66-(i%2)*30}" width="36" height="26" rx="3" fill="${c}" class="drop" style="animation-delay:${i*.18}s"/>`).join('')}
    <path d="M30 24 Q100 -6 170 24" stroke="#2f7a4f" stroke-width="2" fill="none" stroke-dasharray="4 5" class="dash"/></svg>`
};

const skills = [
  ['Code', ['Python', 'TypeScript', 'JavaScript', 'SQL', 'React', 'FastAPI', 'REST APIs']],
  ['ML', ['PyTorch', 'TensorFlow', 'Scikit-learn', 'Feature engineering', 'NLP', 'Predictive modelling']],
  ['GenAI', ['LLMs', 'RAG', 'LangChain', 'LangGraph', 'Hugging Face', 'FAISS', 'Embeddings']],
  ['Data', ['Pandas', 'PostgreSQL', 'MongoDB', 'PySpark', 'Snowflake', 'ETL pipelines']],
  ['Cloud', ['AWS', 'SageMaker', 'Docker', 'Kubernetes', 'MLflow', 'CI/CD']]
];

/* ---------- render ---------- */
const rail = $('rail');
rail.innerHTML = projects.map(p => `
  <article class="card">
    <div class="art" style="background:${p.bg}">${art[p.art]}</div>
    <div class="card-body">
      <p>${p.sub}</p>
      <h3>${p.name}</h3>
      <p>${p.text}</p>
      <p class="big">${p.big}</p>
      <div class="tags">${p.tags.map(t => `<span>${t}</span>`).join('')}</div>
      <div class="card-links">
        <a class="link try" href="/projects/${p.cs}">Case study ›</a>
        ${p.site ? `<a class="link try" href="${p.site}">Try it ›</a>` : ''}
        ${p.demo ? `<a class="link try" href="#demos" data-tab="${p.demo}">Live demo ›</a>` : ''}
        ${p.repo ? `<a class="link try" href="https://github.com/Karthik2920/${p.repo}" target="_blank" rel="noopener">Code ›</a>` : ''}
      </div>
    </div>
  </article>`).join('');

const all = skills.flatMap(([g, items]) => items.map(s => `<span class="chip"><i>${g}</i>${s}</span>`));
const half = Math.ceil(all.length / 2);
const row = (list, rev) => `<div class="track${rev ? ' rev' : ''}">${list.join('')}</div>`;
const rowDup = (list, rev) => `<div class="track${rev ? ' rev' : ''}">${list.join('')}${list.join('').replace(/class="chip"/g, 'class="chip" aria-hidden="true"')}</div>`;
$('marquee').innerHTML = reduce ? row(all) : rowDup(all.slice(0, half)) + rowDup(all.slice(half), true);

/* svg micro-animations */
const css = document.createElement('style');
css.textContent = reduce ? '' : `
  .pulse{animation:pulse 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
  @keyframes pulse{50%{opacity:.35;transform:scale(.6)}}
  .dash{animation:dash 1.2s linear infinite}@keyframes dash{to{stroke-dashoffset:-18}}
  .grow{transform-box:fill-box;transform-origin:center;animation:grow 3s var(--ease) infinite alternate}
  @keyframes grow{from{transform:scaleX(.55)}}
  .fill{transform-origin:10px 60px;animation:fill 4s var(--ease) infinite}
  @keyframes fill{from{transform:scaleX(0)}70%,to{transform:scaleX(1)}}
  .drop{transform-box:fill-box;animation:drop 3.6s var(--ease) infinite}
  @keyframes drop{0%{transform:translateY(-30px);opacity:0}20%,80%{transform:none;opacity:1}100%{opacity:0}}`;
document.head.appendChild(css);

/* ---------- story words ---------- */
const words = $('words');
words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span>${w} </span>`).join('');
const spans = [...words.children];
const story = $('story');

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.rv').forEach((el, i) => {
  el.style.transitionDelay = (el.closest('.grid4,.edu,.ctas') ? (i % 4) * 90 : 0) + 'ms';
  io.observe(el);
});

/* ---------- counters ---------- */
const counter = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  counter.unobserve(e.target);
  const el = e.target, to = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  const fmt = n => pre + Math.round(n).toLocaleString('en-US') + suf;
  if (reduce) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1600;
  const tick = t => {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = fmt(to * (1 - (1 - p) ** 4));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}), { threshold: .6 });
document.querySelectorAll('[data-to]').forEach(el => counter.observe(el));

/* ---------- scroll-linked effects ---------- */
const nav = $('nav'), stage = $('stage'), bar = $('bar');
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = scrollY, vh = innerHeight;
  nav.classList.toggle('on', y > 10);
  bar.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh))})`;
  if (reduce) return;
  const hp = Math.min(1, y / vh);
  stage.style.transform = `scale(${1 - hp * .08}) translateY(${hp * 40}px)`;
  const r = story.getBoundingClientRect();
  const p = Math.max(0, Math.min(1, -r.top / (r.height - vh)));
  const n = Math.round(p * 1.15 * spans.length);
  spans.forEach((s, i) => s.classList.toggle('lit', i < n));
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ---------- carousel controls ---------- */
const step = dir => {
  const card = rail.querySelector('.card');
  rail.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: reduce ? 'auto' : 'smooth' });
};
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
rail.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
});

/* ---------- copy email ---------- */
const EMAIL = 'karthiksaraf67@gmail.com';
const copyBtn = $('copy');
const copyEmail = async () => {
  try { await navigator.clipboard.writeText(EMAIL); copyBtn.textContent = 'Copied ✓'; }
  catch { copyBtn.textContent = EMAIL; }
  setTimeout(() => copyBtn.textContent = 'Copy email', 2200);
};
copyBtn.addEventListener('click', copyEmail);

/* ---------- "how I work" line ---------- */
const stepsIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { e.target.classList.add('in'); stepsIO.disconnect(); } }, { threshold: .4 });
stepsIO.observe($('steps'));


/* ---------- command menu (⌘K / Ctrl K) ---------- */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (!isMac) { $('kkey').textContent = 'Ctrl K'; $('kfoot').textContent = 'Ctrl K'; }
const pal = $('pal'), palq = $('palq'), pall = $('pall');
const go = hash => () => document.querySelector(hash).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
const openLink = href => () => { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.click(); };
const demo = tab => () => { document.querySelector(`[role=tab][data-tab="${tab}"]`).click(); go('#demos')(); };
const cmds = [
  { t: 'Work', k: 'Section', run: go('#work') },
  { t: 'How I work', k: 'Section', run: go('#how') },
  { t: 'Projects', k: 'Section', run: go('#projects') },
  { t: 'Try the Cutover demo', k: 'Demo', run: demo('cut') },
  { t: 'Try the Dockside demo', k: 'Demo', run: demo('dock') },
  { t: 'Skills and education', k: 'Section', run: go('#skills') },
  { t: 'Notes: technical write-ups', k: 'Page', run: () => { location.href = '/notes'; } },
  { t: 'Prepd: try it or download it', k: 'Page', run: () => { location.href = '/prepd'; } },
  { t: 'Case study: Prepd', k: 'Page', run: () => { location.href = '/projects/prepd'; } },
  { t: 'Case study: Cutover', k: 'Page', run: () => { location.href = '/projects/cutover'; } },
  { t: 'Case study: Dockside', k: 'Page', run: () => { location.href = '/projects/dockside'; } },
  { t: 'Case study: RAG agent', k: 'Page', run: () => { location.href = '/projects/rag-agent'; } },
  { t: 'Case study: Pharma pipeline', k: 'Page', run: () => { location.href = '/projects/pharma-pipeline'; } },
  { t: 'Try the Eligibility demo', k: 'Demo', run: demo('elig') },
  { t: 'Contact', k: 'Section', run: go('#contact') },
  { t: 'Ask about my work (chat)', k: 'Action', run: () => $('askOpen').click() },
  { t: 'Copy email address', k: 'Action', run: copyEmail },
  { t: 'View résumé', k: 'PDF', run: () => openResume() },
  { t: 'LinkedIn', k: 'Link', run: openLink($('lnLinkedIn').href) },
  { t: 'GitHub', k: 'Link', run: openLink($('lnGitHub').href) },
  { t: 'Back to top', k: 'Section', run: go('#top') }
];
let shown = [], sel = 0, lastFocus = null;
const renderPal = () => {
  const q = palq.value.trim().toLowerCase();
  shown = cmds.filter(c => (c.t + ' ' + c.k).toLowerCase().includes(q));
  sel = Math.min(sel, Math.max(0, shown.length - 1));
  pall.innerHTML = shown.length
    ? shown.map((c, i) => `<li role="option" id="pc${i}" data-i="${i}" aria-selected="${i === sel}">${c.t}<span>${c.k}</span></li>`).join('')
    : '<li aria-disabled="true">Nothing matches<span>Try “demo”</span></li>';
  palq.setAttribute('aria-activedescendant', shown.length ? 'pc' + sel : '');
  pall.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
};
const openPal = () => { lastFocus = document.activeElement; pal.hidden = false; palq.value = ''; sel = 0; renderPal(); palq.focus(); };
const closePal = () => { pal.hidden = true; lastFocus?.focus?.(); };
const runSel = i => { const c = shown[i]; if (!c) return; closePal(); c.run(); };
$('kbtn').addEventListener('click', openPal);
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
  else if (!pal.hidden && e.key === 'Escape') closePal();
});
palq.addEventListener('input', () => { sel = 0; renderPal(); });
palq.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); renderPal(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); renderPal(); }
  if (e.key === 'Enter') { e.preventDefault(); runSel(sel); }
});
pall.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) runSel(+li.dataset.i); });
pall.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; renderPal(); } });
pal.addEventListener('click', e => { if (e.target === pal) closePal(); });

/* ---------- résumé viewer (page images, with the PDF to download) ---------- */
const rvw = $('rvw'), rvPages = $('rvPages');
const RESUME_PAGES = ['resume-1.png', 'resume-2.png'];
let rvFrom = null;
const renderResume = () => {
  if (rvPages.childElementCount) return;
  rvPages.innerHTML = RESUME_PAGES.map((src, i) =>
    `<img src="${src}" width="1530" height="1980" alt="Résumé page ${i + 1} of ${RESUME_PAGES.length}" decoding="async">`).join('');
};
const openResume = () => {
  rvFrom = document.activeElement;
  rvw.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  $('rvClose').focus();
  renderResume();
  if (saver) fetchPdf().catch(() => {});
};
const closeResume = () => {
  rvw.hidden = true;
  document.documentElement.style.overflow = '';
  rvFrom?.focus?.();
};
document.querySelectorAll('a.cv').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openResume(); }));
$('rvClose').addEventListener('click', closeResume);

/* Download: a plain link on a normal host; inside the Claude viewer, which blocks
   plain downloads, hand the PDF over through its downloads capability instead. */
const rvDl = $('rvDl');
let saver = null, pdfBlob = null;
window.claude?.use?.('downloads').then(n => { saver = n; }).catch(() => {});
const fetchPdf = () => pdfBlob ? Promise.resolve(pdfBlob)
  : fetch('resume.pdf').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => (pdfBlob = b));
rvDl.addEventListener('click', async e => {
  if (!saver) return; // ordinary site: let the link download the file
  e.preventDefault();
  const label = rvDl.textContent;
  try {
    await saver.save({ filename: 'Karthik-Saraf-Resume.pdf', data: await fetchPdf() });
    rvDl.textContent = 'Saved ✓';
  } catch (err) {
    rvDl.textContent = err?.code === 'declined' ? label : 'Download unavailable here';
  }
  setTimeout(() => { rvDl.textContent = label; }, 2400);
});
rvw.addEventListener('click', e => { if (e.target === rvw || e.target === rvPages) closeResume(); });
addEventListener('keydown', e => { if (!rvw.hidden && e.key === 'Escape') closeResume(); });

/* ---------- "Ask about my work" chat (POST /api/chat) ---------- */
const ask = $('ask'), askLog = $('askLog'), askQ = $('askQ'), askSend = $('askSend');
const chat = [];
let asking = false;
const escHTML = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const addMsg = (cls, html) => {
  const d = document.createElement('div');
  d.className = 'msg ' + cls; d.innerHTML = html;
  askLog.append(d); askLog.scrollTop = askLog.scrollHeight;
  return d;
};
const renderAnswer = (text, sources) => {
  const byId = Object.fromEntries(sources.map(s => [s.id, s]));
  const order = sources.map(s => s.id);
  let html = escHTML(text)
    .replace(/\[([a-z, ]+)\]/g, (m, list) => list.split(/\s*,\s*/).map(id => byId[id] ? `<a class="cite" href="${byId[id].url}" title="${escHTML(byId[id].title)}">${order.indexOf(id) + 1}</a>` : '').join(''))
    .split('\n').map(l => l.trim()).filter(Boolean)
    .map(l => l.startsWith('- ') ? `<li>${l.slice(2)}</li>` : `<p>${l}</p>`).join('')
    .replace(/(<li>.*?<\/li>)+/g, m => `<ul>${m}</ul>`);
  if (sources.length) html += `<div class="srcs">${sources.map((s, i) => `<a href="${s.url}"><span>${i + 1}</span>${escHTML(s.title)}</a>`).join('')}</div>`;
  return html;
};
const sendQ = async q => {
  q = q.trim().slice(0, 500);
  if (!q || asking) return;
  $('askSugs')?.remove();
  asking = true; askSend.disabled = true; askQ.value = '';
  addMsg('me', escHTML(q));
  chat.push({ role: 'user', content: q });
  const wait = addMsg('bot typing', '<i></i><i></i><i></i>');
  try {
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: chat.slice(-6) }) });
    const data = await r.json().catch(() => ({}));
    wait.remove();
    if (!r.ok || !data.answer) {
      chat.pop();
      addMsg('bot err', escHTML(data.error || 'The assistant is only available on karthiksaraf.dev.'));
    } else {
      chat.push({ role: 'assistant', content: data.answer });
      addMsg('bot', renderAnswer(data.answer, data.sources || []));
    }
  } catch {
    wait.remove(); chat.pop();
    addMsg('bot err', 'The assistant is only available on karthiksaraf.dev.');
  }
  asking = false; askSend.disabled = false; askQ.focus();
};
$('askOpen').addEventListener('click', () => { ask.hidden = false; $('askOpen').hidden = true; askQ.focus(); });
$('askClose').addEventListener('click', () => { ask.hidden = true; $('askOpen').hidden = false; $('askOpen').focus(); });
addEventListener('keydown', e => { if (!ask.hidden && e.key === 'Escape' && rvw.hidden && pal.hidden) $('askClose').click(); });
$('askForm').addEventListener('submit', e => { e.preventDefault(); sendQ(askQ.value); });
askLog.addEventListener('click', e => { const b = e.target.closest('.sugs button'); if (b) sendQ(b.textContent); });

/* ---------- hero flow canvas ---------- */
const cv = $('flow'), ctx = cv.getContext('2d');
const nodes = [
  { l: 'Clinic EHR', s: 'EHR', x: .1, y: .2 }, { l: 'Payer API', s: 'Payer', x: .1, y: .5 }, { l: 'Sales CRM', s: 'CRM', x: .1, y: .8 },
  { l: 'FastAPI service', s: 'FastAPI', x: .5, y: .5, hub: true },
  { l: 'PostgreSQL', s: 'Postgres', x: .9, y: .2 }, { l: 'React dashboard', s: 'React', x: .9, y: .5 }, { l: 'ML model', s: 'Model', x: .9, y: .8 }
];
const links = [[0,3],[1,3],[2,3],[3,4],[3,5],[3,6]];
let W = 0, H = 0, col = {}, pts = [], dots = [];

const probe = document.createElement('i');
probe.style.display = 'none';
document.body.appendChild(probe);
const resolve = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
const readColors = () => {
  col = { ink: resolve('--ink'), line: resolve('--line'), acc: resolve('--accent'),
          card: resolve('--alt'), bg: resolve('--bg') };
};
const layout = () => {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  readColors();
  const small = W < 640, fs = small ? 12 : 15;
  ctx.font = `600 ${fs}px -apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif`;
  pts = nodes.map(n => {
    const label = small ? n.s : n.l;
    const w = ctx.measureText(label).width + (n.hub ? 44 : 32), h = n.hub ? (small ? 44 : 56) : (small ? 34 : 42);
    const x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, n.x * W));
    return { ...n, label, w, h, x, y: n.y * H, fs };
  });
};
const bez = (a, b, t) => {
  const x0 = a.x + (a.x < b.x ? a.w / 2 : -a.w / 2), x3 = b.x - (a.x < b.x ? b.w / 2 : -b.w / 2);
  const mx = (x0 + x3) / 2, u = 1 - t;
  return { x: u**3*x0 + 3*u*u*t*mx + 3*u*t*t*mx + t**3*x3, y: u**3*a.y + 3*u*u*t*a.y + 3*u*t*t*b.y + t**3*b.y };
};
const spawn = (li, t = 0) => dots.push({ li, t, v: .004 + Math.random() * .004 });
for (let i = 0; i < 14; i++) spawn(i % 3, Math.random());

const pill = (p, fill, stroke, text) => {
  const r = p.h / 2;
  ctx.beginPath(); ctx.roundRect(p.x - p.w / 2, p.y - r, p.w, p.h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(p.label, p.x, p.y + 1);
};
let frame = 0;
const draw = now => {
  ctx.clearRect(0, 0, W, H);
  ctx.lineWidth = 1.5; ctx.strokeStyle = col.line;
  links.forEach(([a, b]) => {
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += .04) { const q = bez(pts[a], pts[b], t); t ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
    ctx.stroke();
  });
  // dots
  dots.forEach(d => {
    const [a, b] = links[d.li], q = bez(pts[a], pts[b], d.t);
    ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, 7); ctx.fillStyle = col.acc; ctx.fill();
    ctx.globalAlpha = .15; ctx.beginPath(); ctx.arc(q.x, q.y, 9, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  });
  // hub pulse
  const hub = pts[3], ph = reduce ? 0 : (now / 1600) % 1;
  if (!reduce) {
    ctx.beginPath(); ctx.roundRect(hub.x - hub.w / 2 - ph * 18, hub.y - hub.h / 2 - ph * 18, hub.w + ph * 36, hub.h + ph * 36, hub.h / 2 + ph * 18);
    ctx.strokeStyle = col.acc; ctx.globalAlpha = (1 - ph) * .5; ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.font = `600 ${hub.fs}px -apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif`;
  pts.forEach(p => p.hub ? pill(p, col.ink, null, col.bg) : pill(p, col.card, col.line, col.ink));
};
const loop = now => {
  dots.forEach(d => d.t += d.v);
  for (let i = dots.length - 1; i >= 0; i--) {
    const d = dots[i];
    if (d.t >= 1) { dots.splice(i, 1); spawn(d.li < 3 ? 3 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 3)); }
  }
  if (++frame % 120 === 0) readColors();
  draw(now);
  if (visible) requestAnimationFrame(loop); else running = false;
};
let visible = true, running = false;
const start = () => { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } };
const vis = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
vis.observe(cv);
const ro = new ResizeObserver(() => { layout(); draw(performance.now()); });
ro.observe(cv);
const themeWatch = new MutationObserver(() => { readColors(); draw(performance.now()); });
themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); draw(performance.now()); });
layout(); draw(performance.now()); start();
}
