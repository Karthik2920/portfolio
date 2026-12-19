{
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const money = n => '$' + fmt(n);

/* =====================================================
   Cutover: checkpointed migration you can kill and resume
   ===================================================== */
const N = 1000, CK = 50;
const grid = $('cells');
grid.innerHTML = '<i></i>'.repeat(N);
const cells = [...grid.children];
const naive = $('naive');
// rows: 0 pending, 1 in flight (uncommitted), 2 committed, 3 duplicate
const S = { rows: new Uint8Array(N), i: 0, ckpt: 0, dups: 0, timer: 0, phase: 'idle' };

const setCell = (k, v) => { S.rows[k] = v; cells[k].className = ['', 'u', 'c', 'd'][v]; };
const log = msg => { const li = document.createElement('li'); li.textContent = msg; $('cLog').append(li); $('cLog').scrollTop = 1e6; };
const ui = () => {
  let flight = 0, done = 0;
  for (const v of S.rows) { if (v === 1) flight++; else if (v >= 2) done++; }
  $('mCommit').textContent = fmt(done);
  $('mFlight').textContent = fmt(flight);
  $('mCk').textContent = naive.checked ? 'None' : fmt(S.ckpt);
  $('mDup').textContent = fmt(S.dups);
  $('mDup').parentElement.classList.toggle('bad', S.dups > 0);
  const run = $('cRun');
  run.textContent = { idle: 'Start migration', run: 'Migrating…', killed: 'Resume', done: 'Run again' }[S.phase];
  run.disabled = S.phase === 'run';
  $('cKill').disabled = S.phase !== 'run';
  naive.disabled = S.phase === 'run' || S.phase === 'killed';
};
const stop = () => { clearInterval(S.timer); S.timer = 0; };
const commit = () => { for (let k = S.ckpt; k < S.i; k++) if (S.rows[k] === 1) setCell(k, 2); S.ckpt = S.i; };
const reset = quiet => {
  stop();
  S.rows.fill(0); cells.forEach(c => c.className = '');
  Object.assign(S, { i: 0, ckpt: 0, dups: 0, phase: 'idle' });
  $('cLog').innerHTML = '';
  if (!quiet) log(naive.checked
    ? 'Ready, without checkpoints. Start, then kill it partway through.'
    : 'Ready. Start the migration, then kill it around row 250.');
  ui();
};
const tick = () => {
  for (let s = 0; s < 5 && S.i < N; s++) {
    const k = S.i++;
    if (naive.checked) {
      if (S.rows[k] >= 2) { S.dups++; setCell(k, 3); } else setCell(k, 2);
    } else {
      setCell(k, 1);
      if (S.i % CK === 0) { commit(); if (S.i % 250 === 0) log(`Checkpoint ${fmt(S.i)} committed.`); }
    }
  }
  if (S.i >= N) {
    if (!naive.checked) commit();
    stop(); S.phase = 'done';
    log(`Done. ${fmt(N)} contacts migrated, ${fmt(S.dups)} duplicate emails.`);
  }
  ui();
};
const start = () => {
  if (S.phase === 'done') reset(true);
  if (S.phase === 'killed') {
    if (naive.checked) { S.i = 0; log('No checkpoint to resume from. Restarting at row 1 and inserting again…'); }
    else log(`Resuming from checkpoint ${fmt(S.ckpt)}. Rows are upserted by email.`);
  } else {
    log(naive.checked ? 'Migration started. Every row is written straight away.' : `Migration started. Committing every ${CK} rows.`);
  }
  S.phase = 'run';
  S.timer = setInterval(tick, 40);
  ui();
};
const kill = () => {
  stop(); S.phase = 'killed';
  const at = S.i;
  if (naive.checked) {
    log(`Process killed at row ${fmt(at)}. ${fmt(at)} rows are already written, with nothing to say where it stopped.`);
  } else {
    let n = 0;
    for (let k = S.ckpt; k < at; k++) if (S.rows[k] === 1) { setCell(k, 0); cells[k].classList.add('r'); n++; }
    S.i = S.ckpt;
    log(`Process killed at row ${fmt(at)}. ${n} in-flight rows rolled back to checkpoint ${fmt(S.ckpt)}.`);
  }
  ui();
};
$('cRun').addEventListener('click', start);
$('cKill').addEventListener('click', kill);
$('cReset').addEventListener('click', () => reset());
naive.addEventListener('change', () => reset());
reset();

/* =====================================================
   Dockside: 81 recovery strategies under a budget
   ===================================================== */
const orders = [
  { n: 'Order A', u: '400 units', p: 500, e: 260, a: 200 },
  { n: 'Order B', u: '250 units', p: 450, e: 250, a: 380 },
  { n: 'Order C', u: '300 units', p: 400, e: 210, a: 150 },
  { n: 'Order D', u: '150 units', p: 350, e: 250, a: 300 }
];
const ACT = ['wait', 'expedite', 'alternate'];
const ACT_LABEL = { wait: 'Wait', expedite: 'Expedite', alternate: 'Alternate supplier' };
const CAP = 2; // alternate supplier has room for two orders
const strategies = [];
for (let m = 0; m < 3 ** orders.length; m++) {
  const pick = orders.map((_, j) => Math.floor(m / 3 ** j) % 3);
  let spend = 0, pen = 0, alt = 0;
  pick.forEach((c, j) => {
    const o = orders[j];
    if (c === 0) pen += o.p; else if (c === 1) spend += o.e; else { spend += o.a; alt++; }
  });
  strategies.push({ pick, spend, total: spend + pen, alt, late: pick.filter(c => c === 0).length });
}
const WAIT = strategies[0].total;
const budget = $('budget');
const bestFor = b => strategies
  .filter(s => s.spend <= b && s.alt <= CAP)
  .reduce((best, s) => (!best || s.total < best.total || (s.total === best.total && s.spend < best.spend)) ? s : best, null);

const svg = $('plot');
const NS = 'http://www.w3.org/2000/svg';
const drawPlot = () => {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W) return;
  const b = +budget.value, best = bestFor(b);
  const m = { l: 52, r: 12, t: 26, b: 40 };
  const x0 = 0, x1 = 1200, y0 = 800, y1 = 1800;
  const X = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r);
  const Y = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
  let h = '';
  for (let v = y0; v <= y1; v += 200) h += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="1" opacity=".6"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">$${fmt(v)}</text>`;
  const xStep = W < 480 ? 400 : 200;
  for (let v = x0; v <= x1; v += xStep) h += `<text x="${X(v)}" y="${H - m.b + 20}" text-anchor="middle">$${fmt(v)}</text>`;
  h += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end">Spent upfront →</text>`;
  h += `<text x="${m.l}" y="12">Total cost, including late penalties</text>`;
  // budget zone + line
  h += `<rect x="${m.l}" y="${m.t}" width="${Math.max(0, X(b) - m.l)}" height="${H - m.t - m.b}" fill="var(--accent)" opacity=".06"/>`;
  h += `<line x1="${X(b)}" x2="${X(b)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  // points
  strategies.forEach(s => {
    const cx = X(s.spend), cy = Y(s.total);
    if (s.alt > CAP) h += `<circle cx="${cx}" cy="${cy}" r="4" fill="none" stroke="var(--mute)" opacity=".45"/>`;
    else if (s.spend <= b) h += `<circle cx="${cx}" cy="${cy}" r="5" fill="var(--accent)" opacity=".75"/>`;
    else h += `<circle cx="${cx}" cy="${cy}" r="5" fill="var(--mute)" opacity=".3"/>`;
  });
  // wait-it-out marker
  h += `<text x="${X(0) + 10}" y="${Y(WAIT) - 10}" class="lbl">Wait it out</text>`;
  if (best) {
    const bx = X(best.spend), by = Y(best.total), left = bx > W * .6;
    h += `<circle cx="${bx}" cy="${by}" r="11" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
    h += `<text x="${bx + (left ? -16 : 16)}" y="${by + 4}" text-anchor="${left ? 'end' : 'start'}" class="lbl">Best: ${money(best.total)}</text>`;
  }
  svg.innerHTML = h;
};
const renderPlan = () => {
  const b = +budget.value, best = bestFor(b);
  $('bOut').textContent = money(b);
  $('dTotal').textContent = money(best.total);
  const on = orders.length - best.late;
  $('dOn').textContent = `${on} of ${orders.length} orders on time · ${money(best.spend)} spent upfront`;
  $('dPlan').innerHTML = orders.map((o, j) => {
    const a = ACT[best.pick[j]], cost = a === 'wait' ? `${money(o.p)} penalty` : money(a === 'expedite' ? o.e : o.a);
    return `<li><span>${o.n}<small>${o.u}</small></span><span><small>${cost}</small> <b class="act ${a}">${ACT_LABEL[a]}</b></span></li>`;
  }).join('');
  $('dVs').innerHTML =
    `<div><em>Wait it out</em><i style="width:100%"></i><b>${money(WAIT)}</b></div>` +
    `<div><em>This plan</em><i class="me" style="width:${(best.total / WAIT * 100).toFixed(1)}%"></i><b>${money(best.total)}</b></div>`;
  drawPlot();
};
budget.addEventListener('input', renderPlan);
const plotRO = new ResizeObserver(drawPlot);
plotRO.observe(svg);
renderPlan();

/* =====================================================
   Tabs (also opened from project cards and ⌘K)
   ===================================================== */
const tabs = [...document.querySelectorAll('.seg [role=tab]')];
const show = name => {
  tabs.forEach(t => {
    const on = t.dataset.tab === name;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
  });
  $('p-cut').hidden = name !== 'cut';
  $('p-dock').hidden = name !== 'dock';
  $(name === 'cut' ? 'p-cut' : 'p-dock').classList.add('in');
  if (name === 'dock') drawPlot();
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) show(t.dataset.tab);
});
tabs.forEach((t, i) => t.addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
  n.focus(); show(n.dataset.tab);
}));
}
