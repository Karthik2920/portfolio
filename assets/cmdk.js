/* ⌘K / Ctrl+K command menu, shared by every page. Self-contained: it adds its own styles. */
(() => {
const home = location.pathname === '/' || location.pathname === '/index.html';
const go = hash => () => { if (home) { const el = document.querySelector(hash); if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; } } location.href = '/' + hash; };
const open = url => () => { location.href = url; };
const tab = url => () => { window.open(url, '_blank', 'noopener'); };
const demo = name => () => { if (home) { document.querySelector(`[data-tab="${name}"]`)?.click(); document.getElementById('demos')?.scrollIntoView({ behavior: 'smooth' }); } else location.href = '/#demos'; };
const click = sel => () => document.querySelector(sel)?.click();

const ITEMS = [
  ['Go to', 'Home', open('/'), 'start top'],
  ['Go to', 'Experience', go('#work'), 'work athelas zoho jobs'],
  ['Go to', 'Projects', go('#projects'), 'portfolio'],
  ['Go to', 'Live demos', go('#demos'), 'simulation'],
  ['Go to', 'Highlights', go('#proof'), 'numbers results'],
  ['Go to', 'What I work on', go('#skills'), 'skills stack'],
  ['Go to', 'How I work', go('#how'), 'process'],
  ['Go to', 'Recently shipped', go('#shipped'), 'github commits activity'],
  ['Go to', 'FAQ', go('#faq'), 'questions'],
  ['Go to', 'Contact', go('#contact'), 'email hello'],
  ['Project', 'Prepd: case study', open('/projects/prepd'), 'interview mac app maya'],
  ['Project', 'Prepd: meet Maya and download', open('/prepd'), 'download mac app'],
  ['Project', 'Cutover: case study', open('/projects/cutover'), 'crm migration'],
  ['Project', 'Dockside: case study', open('/projects/dockside'), 'supply chain planner'],
  ['Project', 'RAG pipeline: case study', open('/projects/rag-agent'), 'retrieval llm langgraph'],
  ['Project', 'Pharma pipeline: case study', open('/projects/pharma-pipeline'), 'pyspark snowflake data'],
  ['Demo', 'Cutover: kill a migration halfway', demo('cut'), 'live simulation'],
  ['Demo', 'Dockside: pick the cheapest recovery', demo('dock'), 'live simulation budget'],
  ['Demo', 'Eligibility: insurance checks', demo('elig'), 'live simulation athelas'],
  ['Note', 'How Prepd checks the AI’s quotes', open('/notes/prepd-quote-check'), 'grounding'],
  ['Note', 'The feature that made my lead-scoring model look brilliant', open('/notes/leakage-in-lead-scoring'), 'leakage ml'],
  ['Note', 'Idempotent resume', open('/notes/idempotent-resume'), 'migration checkpoint'],
  ['Note', 'Teaching a RAG agent to say “I don’t know”', open('/notes/rag-that-says-i-dont-know'), 'retrieval'],
  ['Note', 'All notes', open('/notes'), 'writing blog'],
  ['Do', 'Open résumé (PDF)', tab('/resume.pdf'), 'cv download'],
  ['Do', 'Ask about my work (AI chat)', () => home ? click('#askOpen')() : (location.href = '/#faq'), 'chat assistant'],
  ['Do', 'Replay the intro', () => home ? (scrollTo({ top: 0 }), click('[data-intro]')()) : (location.href = '/?intro'), 'ks animation'],
  ['Do', 'Switch light / dark theme', click('#thm'), 'dark mode'],
  ['Do', 'Turn sound effects on or off', click('#snd'), 'mute audio'],
  ['Elsewhere', 'GitHub', tab('https://github.com/Karthik2920'), 'code'],
  ['Elsewhere', 'LinkedIn', tab('https://www.linkedin.com/in/karthik-saraf-6b12b4247/'), 'profile']
];

const css = `.cmdk{position:fixed;inset:0;z-index:200;background:#0e0e1166;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 0}
.cmdk[hidden]{display:none}
.cmdk-box{width:min(620px,100%);background:var(--raised,#fff);color:var(--ink,#111);border:1px solid var(--line,#0001);border-radius:14px;box-shadow:0 30px 80px -20px #0008;overflow:hidden;font-family:Switzer,system-ui,sans-serif}
.cmdk input{width:100%;border:0;border-bottom:1px solid var(--line,#0001);padding:18px 20px;font:500 17px Switzer,system-ui,sans-serif;background:transparent;color:inherit;outline:none}
.cmdk ul{list-style:none;margin:0;padding:6px;max-height:min(420px,56vh);overflow:auto}
.cmdk li{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:8px;font-size:15px;cursor:var(--cur-hand,pointer)}
.cmdk li small{flex:none;width:74px;font:600 10px Switzer,system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--mute,#888)}
.cmdk li[aria-selected=true]{background:var(--accent,#5b3fd6);color:#fff}.cmdk li[aria-selected=true] small{color:#ffffffb0}
.cmdk .empty{padding:18px;color:var(--mute,#888);font-size:14px}
.cmdk-foot{display:flex;gap:16px;padding:10px 16px;border-top:1px solid var(--line,#0001);font-size:12px;color:var(--mute,#888)}
.cmdk kbd{font:600 11px ui-monospace,Menlo,monospace;border:1px solid var(--line2,#0002);border-radius:4px;padding:1px 5px;margin-right:4px}`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
const mac = /Mac|iPhone|iPad/.test(navigator.platform);
document.body.insertAdjacentHTML('beforeend', `<div class="cmdk" id="cmdk" hidden role="dialog" aria-modal="true" aria-label="Search this site">
  <div class="cmdk-box"><input id="cmdkQ" type="text" placeholder="Jump to a section, project or note…" autocomplete="off" spellcheck="false" aria-controls="cmdkL">
  <ul id="cmdkL" role="listbox"></ul>
  <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd>move</span><span><kbd>↵</kbd>open</span><span><kbd>esc</kbd>close</span><span style="margin-left:auto"><kbd>${mac ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd>anytime</span></div></div></div>`);
const box = document.getElementById('cmdk'), q = document.getElementById('cmdkQ'), list = document.getElementById('cmdkL');
let shown = [], sel = 0, lastFocus = null;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function render() {
  const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
  shown = ITEMS.filter(([g, label, , keys]) => { const hay = (g + ' ' + label + ' ' + keys).toLowerCase(); return words.every(w => hay.includes(w)); });
  sel = Math.min(sel, Math.max(0, shown.length - 1));
  list.innerHTML = shown.length ? shown.map(([g, label], i) => `<li role="option" id="ck${i}" data-i="${i}" aria-selected="${i === sel}"><small>${g}</small>${esc(label)}</li>`).join('') : '<li class="empty">Nothing matches. Try “demo”, “Prepd” or “résumé”.</li>';
  q.setAttribute('aria-activedescendant', shown.length ? 'ck' + sel : '');
  list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}
function show() { lastFocus = document.activeElement; box.hidden = false; q.value = ''; sel = 0; render(); q.focus(); }
function hide() { box.hidden = true; lastFocus?.focus?.(); }
function run(i) { const it = shown[i]; if (!it) return; hide(); it[2](); }
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.hidden ? show() : hide(); return; }
  if (box.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); hide(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); }
  else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
});
q.addEventListener('input', () => { sel = 0; render(); });
list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) run(+li.dataset.i); });
list.addEventListener('mousemove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; render(); } });
box.addEventListener('click', e => { if (e.target === box) hide(); });
document.querySelectorAll('[data-cmdk]').forEach(b => b.addEventListener('click', show));
})();
