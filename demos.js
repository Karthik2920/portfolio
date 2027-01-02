{
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const money = n => '$' + fmt(n);

/* =====================================================
   Cutover: checkpointed migration you can kill and resume
   ===================================================== */
const N = 1000, CK = 50;
const grid = $('cells');
let cells = [];
const buildCells = () => { if (!cells.length) { grid.innerHTML = '<i></i>'.repeat(N); cells = [...grid.children]; } };
const cellIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { buildCells(); cellIO.disconnect(); } }, { rootMargin: '400px' });
cellIO.observe(grid);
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
  naive.disabled = false; // v2: always flippable; changing it resets the demo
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
  buildCells();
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
   Dockside: 81 recovery plans, precomputed by running Dockside's own
   planning engine (core.simulate) on its sample data with SHP-101
   delayed 5 days. a = action per shipment (w/e/a), r = recovery spend,
   p = late penalties, t = total, ld = late order-days, s = short orders,
   o = [order, late days, penalty, finish day].
   ===================================================== */
const SHIP = [
  { id: 'SHP-101', sup: 'Apex Electronics', part: 'Control modules', e: 450, a: 1100, late: 5 },
  { id: 'SHP-102', sup: 'Meridian Drives', part: 'Drive motors', e: 350, a: 850 },
  { id: 'SHP-103', sup: 'Apex Electronics', part: 'Control modules', e: 500, a: 1250 },
  { id: 'SHP-104', sup: 'Foundry Works', part: 'Enclosures', e: 250, a: 650 }
];
const CUST = { 'ORD-201': ['Atlas Labs', 3], 'ORD-202': ['Cedar Systems', 6], 'ORD-203': ['Harbor Robotics', 7], 'ORD-204': ['Northline Tools', 10] };
const PLANS = [{"a":"wwww","r":0,"p":1700,"t":1700,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwwe","r":250,"p":1700,"t":1950,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwwa","r":650,"p":1700,"t":2350,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwew","r":500,"p":500,"t":1000,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwee","r":750,"p":500,"t":1250,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwea","r":1150,"p":500,"t":1650,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwaw","r":1250,"p":500,"t":1750,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwae","r":1500,"p":500,"t":2000,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wwaa","r":1900,"p":500,"t":2400,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weww","r":350,"p":1700,"t":2050,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wewe","r":600,"p":1700,"t":2300,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wewa","r":1000,"p":1700,"t":2700,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weew","r":850,"p":500,"t":1350,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weee","r":1100,"p":500,"t":1600,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weea","r":1500,"p":500,"t":2000,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weaw","r":1600,"p":500,"t":2100,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weae","r":1850,"p":500,"t":2350,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"weaa","r":2250,"p":500,"t":2750,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waww","r":850,"p":1700,"t":2550,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wawe","r":1100,"p":1700,"t":2800,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"wawa","r":1500,"p":1700,"t":3200,"ld":5,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",3,1200,9],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waew","r":1350,"p":500,"t":1850,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waee","r":1600,"p":500,"t":2100,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waea","r":2000,"p":500,"t":2500,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waaw","r":2100,"p":500,"t":2600,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waae","r":2350,"p":500,"t":2850,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"waaa","r":2750,"p":500,"t":3250,"ld":2,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",2,500,9],["ORD-204",0,0,10]]},{"a":"ewww","r":450,"p":400,"t":850,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"ewwe","r":700,"p":400,"t":1100,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"ewwa","r":1100,"p":400,"t":1500,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"ewew","r":950,"p":0,"t":950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"ewee","r":1200,"p":0,"t":1200,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"ewea","r":1600,"p":0,"t":1600,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"ewaw","r":1700,"p":0,"t":1700,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"ewae","r":1950,"p":0,"t":1950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"ewaa","r":2350,"p":0,"t":2350,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeww","r":800,"p":400,"t":1200,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eewe","r":1050,"p":400,"t":1450,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eewa","r":1450,"p":400,"t":1850,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eeew","r":1300,"p":0,"t":1300,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeee","r":1550,"p":0,"t":1550,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeea","r":1950,"p":0,"t":1950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeaw","r":2050,"p":0,"t":2050,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeae","r":2300,"p":0,"t":2300,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eeaa","r":2700,"p":0,"t":2700,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaww","r":1300,"p":400,"t":1700,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eawe","r":1550,"p":400,"t":1950,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eawa","r":1950,"p":400,"t":2350,"ld":1,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",1,400,7],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"eaew","r":1800,"p":0,"t":1800,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaee","r":2050,"p":0,"t":2050,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaea","r":2450,"p":0,"t":2450,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaaw","r":2550,"p":0,"t":2550,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaae","r":2800,"p":0,"t":2800,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"eaaa","r":3200,"p":0,"t":3200,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,6],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"awww","r":1100,"p":0,"t":1100,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"awwe","r":1350,"p":0,"t":1350,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"awwa","r":1750,"p":0,"t":1750,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"awew","r":1600,"p":0,"t":1600,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"awee","r":1850,"p":0,"t":1850,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"awea","r":2250,"p":0,"t":2250,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"awaw","r":2350,"p":0,"t":2350,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"awae","r":2600,"p":0,"t":2600,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"awaa","r":3000,"p":0,"t":3000,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aeww","r":1450,"p":0,"t":1450,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"aewe","r":1700,"p":0,"t":1700,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"aewa","r":2100,"p":0,"t":2100,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"aeew","r":1950,"p":0,"t":1950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"aeee","r":2200,"p":0,"t":2200,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aeea","r":2600,"p":0,"t":2600,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aeaw","r":2700,"p":0,"t":2700,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"aeae","r":2950,"p":0,"t":2950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aeaa","r":3350,"p":0,"t":3350,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aaww","r":1950,"p":0,"t":1950,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,9]]},{"a":"aawe","r":2200,"p":0,"t":2200,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"aawa","r":2600,"p":0,"t":2600,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,9]]},{"a":"aaew","r":2450,"p":0,"t":2450,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"aaee","r":2700,"p":0,"t":2700,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aaea","r":3100,"p":0,"t":3100,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aaaw","r":3200,"p":0,"t":3200,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,6],["ORD-204",0,0,7]]},{"a":"aaae","r":3450,"p":0,"t":3450,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]},{"a":"aaaa","r":3850,"p":0,"t":3850,"ld":0,"s":0,"o":[["ORD-201",0,0,1],["ORD-202",0,0,4],["ORD-203",0,0,4],["ORD-204",0,0,6]]}];
const ACT = { w: 'wait', e: 'expedite', a: 'alternate' };
const ACT_LABEL = { wait: 'Wait', expedite: 'Expedite', alternate: 'Alternate supplier' };
const WAIT = PLANS.find(p => p.a === 'wwww');
// Same ranking as Dockside's planner: shortages, total cost, late order-days, recovery spend.
const rank = (x, y) => x.s - y.s || x.t - y.t || x.ld - y.ld || x.r - y.r;
const within = b => PLANS.filter(p => p.r <= b);
const bestFor = b => within(b).sort(rank)[0];
const frontierFor = b => {
  const f = [];
  within(b).sort((x, y) => x.s - y.s || x.r - y.r || x.p - y.p).forEach(c => {
    if (!f.some(p => p.s <= c.s && p.r <= c.r && p.p <= c.p)) f.push(c);
  });
  return f;
};
const budget = $('budget');
const svg = $('plot');
const Y_MAX = Math.ceil(Math.max(...PLANS.map(p => p.t)) / 500) * 500;
const drawPlot = () => {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W) return;
  const b = +budget.value, best = bestFor(b), front = frontierFor(b);
  const m = { l: 56, r: 12, t: 26, b: 40 };
  const x1 = 4000, y0 = 500;
  const X = v => m.l + v / x1 * (W - m.l - m.r);
  const Y = v => H - m.b - (v - y0) / (Y_MAX - y0) * (H - m.t - m.b);
  let h = '';
  for (let v = y0; v <= Y_MAX; v += 1000) h += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" opacity=".6"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">$${fmt(v)}</text>`;
  for (let v = 0; v <= x1; v += W < 480 ? 2000 : 1000) h += `<text x="${X(v)}" y="${H - m.b + 20}" text-anchor="middle">$${fmt(v)}</text>`;
  h += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end">Recovery spend →</text>`;
  h += `<text x="${m.l}" y="12">Total cost: recovery plus late penalties</text>`;
  h += `<rect x="${m.l}" y="${m.t}" width="${Math.max(0, X(b) - m.l)}" height="${H - m.t - m.b}" fill="var(--accent)" opacity=".06"/>`;
  h += `<line x1="${X(b)}" x2="${X(b)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  if (front.length > 1) h += `<polyline points="${front.map(p => X(p.r) + ',' + Y(p.t)).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="1.5" opacity=".5"/>`;
  PLANS.forEach(p => {
    h += p.r <= b
      ? `<circle cx="${X(p.r)}" cy="${Y(p.t)}" r="5" fill="var(--accent)" opacity=".7"/>`
      : `<circle cx="${X(p.r)}" cy="${Y(p.t)}" r="5" fill="var(--mute)" opacity=".3"/>`;
  });
  h += `<text x="${X(0) + 10}" y="${Y(WAIT.t) - 10}" class="lbl">Wait it out</text>`;
  if (best) {
    const bx = X(best.r), by = Y(best.t), left = bx > W * .6;
    h += `<circle cx="${bx}" cy="${by}" r="11" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
    h += `<text x="${bx + (left ? -16 : 16)}" y="${by + 18}" text-anchor="${left ? 'end' : 'start'}" class="lbl">Best: ${money(best.t)}</text>`;
  }
  svg.innerHTML = h;
};
const renderPlan = () => {
  const b = +budget.value, best = bestFor(b);
  $('bOut').textContent = money(b);
  $('dTotal').textContent = money(best.t);
  const on = best.o.filter(o => !o[1]).length;
  $('dOn').textContent = `${on} of 4 orders on time · ${money(best.r)} recovery + ${money(best.p)} penalties · ${within(b).length} of 81 plans fit the budget`;
  $('dPlan').innerHTML = SHIP.map((sh, i) => {
    const act = ACT[best.a[i]], cost = act === 'wait' ? '' : `+${money(act === 'expedite' ? sh.e : sh.a)}`;
    return `<li><span>${sh.id}<small>${sh.part}${sh.late ? ' · 5 days late' : ''}</small></span><span><small>${cost}</small> <b class="act ${act}">${ACT_LABEL[act]}</b></span></li>`;
  }).join('');
  $('dOrders').innerHTML = best.o.map(([id, late, pen, fin]) => {
    const [cust, due] = CUST[id];
    return `<li><span>${cust}<small>due day ${due} · ready day ${fin}</small></span>${late
      ? `<b class="act late">${late} day${late > 1 ? 's' : ''} late · ${money(pen)}</b>`
      : '<b class="act alternate">On time</b>'}</li>`;
  }).join('');
  const top = Math.max(WAIT.t, best.t);
  $('dVs').innerHTML =
    `<div><em>Wait it out</em><i style="width:${(WAIT.t / top * 100).toFixed(1)}%"></i><b>${money(WAIT.t)}</b></div>` +
    `<div><em>This plan</em><i class="me" style="width:${(best.t / top * 100).toFixed(1)}%"></i><b>${money(best.t)}</b></div>`;
  drawPlot();
};
budget.addEventListener('input', renderPlan);
const plotRO = new ResizeObserver(drawPlot);
plotRO.observe(svg);
renderPlan();

/* =====================================================
   Eligibility: clinic records vs insurer responses (synthetic)
   Each case: clinic record, payer response, and how the rules classify it.
   ===================================================== */
const F = ['name', 'dob', 'member', 'payer', 'coverage'];
const FL = { name: 'Name', dob: 'Date of birth', member: 'Member ID', payer: 'Insurer', coverage: 'Coverage on visit day' };
const rec = (name, dob, member, payer, coverage = 'Active') => ({ name, dob, member, payer, coverage });
const CASES = [
  { c: rec('Maria Lopez', '1984-06-02', 'AET88213409', 'Aetna'), p: rec('MARIA LOPEZ', '1984-06-02', 'AET88213409', 'Aetna'), out: 'ok' },
  { c: rec("James O'Neil", '1979-11-23', 'UHC00391827', 'UnitedHealthcare'), p: rec('JAMES ONEIL', '1979-11-23', 'UHC00391827', 'UnitedHealthcare'), out: 'auto', fix: { name: 'Case and punctuation normalised' } },
  { c: rec('Priya Raman', '1992-01-30', 'W123-456-789', 'Cigna'), p: rec('PRIYA RAMAN', '1992-01-30', 'W123456789', 'Cigna'), out: 'auto', fix: { member: 'Separators stripped' } },
  { c: rec('Daniel Kim', '1988-03-14', 'BCB77120934', 'Blue Cross Blue Shield'), p: rec('DANIEL KIM', '1988-04-13', 'BCB77120934', 'Blue Cross Blue Shield'), out: 'review', cat: 'Needs clarification', why: 'Date of birth differs: possible day and month swap', bad: ['dob'] },
  { c: rec('Aisha Bello', '1995-08-19', 'HUM50028871', 'Humana'), p: rec('AISHA BELLO', '1995-08-19', 'HUM50028871', 'Humana', 'Ended 2026-10-31'), out: 'review', cat: 'Insurer rejection', why: 'Coverage ended before the visit', bad: ['coverage'] },
  { c: rec('Tom Becker', '1969-02-11', 'AET66310298', 'Aetna'), p: null, out: 'retry', then: { p: rec('TOM BECKER', '1969-02-11', 'AET66310298', 'Aetna'), out: 'ok' } },
  { c: rec('Grace Chen', '2001-12-05', 'CIG40918273', 'Cigna'), p: rec('GRACE CHEN', '2001-12-05', 'CIG40918273', 'Cigna'), out: 'ok' },
  { c: rec('Luis Ortega', '1976-07-27', '00482913', 'Humana'), p: rec('LUIS ORTEGA', '1976-07-27', '482913', 'Humana'), out: 'auto', fix: { member: 'Leading zeros normalised' } },
  { c: rec('Hannah Wright-Lee', '1990-09-09', 'UHC11820476', 'UnitedHealthcare'), p: rec('HANNAH WRIGHT', '1990-09-09', 'UHC11820476', 'UnitedHealthcare'), out: 'review', cat: 'Needs clarification', why: 'Last name differs beyond formatting', bad: ['name'] },
  { c: rec('Omar Haddad', '1983-05-21', 'BCB20937718', 'Blue Cross Blue Shield'), p: rec('OMAR HADDAD', '1983-05-21', 'BCB20937718', 'Blue Cross Blue Shield'), out: 'ok' },
  { c: rec('Ella Novak', '1998-10-02', 'AET30071264', 'Aetna'), p: null, out: 'retry', then: { p: null, out: 'review', cat: 'Integration error', why: 'Insurer unavailable after 2 attempts' } },
  { c: rec('Sam Patel', '1972-04-16', 'CIG77031952', 'Cigna'), p: rec('No match', '—', '—', 'Cigna', '—'), out: 'review', cat: 'Insurer rejection', why: 'Member not found at this insurer', bad: ['name', 'dob', 'member', 'coverage'] },
  { c: rec('Nina Rossi', '03/07/1990', 'UHC55219038', 'UnitedHealthcare'), p: rec('NINA ROSSI', '1990-03-07', 'UHC55219038', 'UnitedHealthcare'), out: 'auto', fix: { dob: 'Date format converted' } },
  { c: rec('Ben Carter', '1965-12-30', 'HUM90314427', 'Humana'), p: rec('BEN CARTER', '1965-12-30', 'HUM90314427', 'Humana'), out: 'ok' }
];
const E = { st: [], timer: 0, filter: 'all', open: -1 };
const ST_LABEL = { wait: 'Queued', run: 'Checking…', ok: 'Verified', auto: 'Auto-resolved', retry: 'Timed out · retry', review: 'Needs a person' };
const esc = v => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const eState = i => E.st[i] || { s: 'wait' };
const eRender = () => {
  const n = k => E.st.filter(x => x && x.s === k).length;
  $('eOk').textContent = n('ok'); $('eAuto').textContent = n('auto');
  $('eRetry').textContent = n('retry'); $('eReview').textContent = n('review');
  $('eReview').parentElement.classList.toggle('bad', n('review') > 0);
  $('eRetryBtn').disabled = !!E.timer || !n('retry');
  $('eRun').disabled = !!E.timer;
  $('eRun').textContent = E.st.length ? 'Run again' : 'Run eligibility checks';
  $('eList').innerHTML = CASES.map((cs, i) => {
    const st = eState(i);
    if (E.filter !== 'all' && st.s !== E.filter) return '';
    const reason = st.s === 'review' ? st.why : st.s === 'auto' ? Object.values(cs.fix).join(' · ') : st.s === 'retry' ? 'Insurer did not respond in time' : st.s === 'ok' ? 'All fields match' : '';
    const open = E.open === i && st.p !== undefined;
    let detail = '';
    if (open) {
      detail = `<div class="diff"><div class="dh"></div><div class="dh">Clinic record</div><div class="dh">Insurer response</div>` + F.map(f => {
        const bad = (st.bad || []).includes(f), fixed = cs.fix && cs.fix[f];
        const pv = st.p ? st.p[f] : 'No response';
        return `<div class="fl">${FL[f]}</div><div class="${bad ? 'bad' : ''}">${esc(cs.c[f])}</div><div class="${bad ? 'bad' : fixed ? 'fix' : ''}">${esc(pv)}${fixed ? `<small>${esc(fixed)}</small>` : ''}</div>`;
      }).join('') + '</div>';
    }
    return `<li class="s-${st.s}"><button type="button" class="erow" data-i="${i}" aria-expanded="${open}" ${st.p === undefined ? 'disabled' : ''}>
      <span class="who"><b>${esc(cs.c.name)}</b><small>${esc(cs.c.payer)}</small></span>
      <span class="why">${st.cat ? `<b class="cat">${esc(st.cat)}</b>` : ''}${esc(reason)}</span>
      <span class="chip-s">${ST_LABEL[st.s]}</span></button>${detail}</li>`;
  }).join('') || '<li class="empty">Nothing in this view yet.</li>';
};
const eStep = (queue, resolve) => {
  clearInterval(E.timer);
  let k = 0;
  E.timer = setInterval(() => {
    if (k > 0) resolve(queue[k - 1]);
    if (k < queue.length) E.st[queue[k]] = { ...eState(queue[k]), s: 'run' };
    if (k++ >= queue.length) { clearInterval(E.timer); E.timer = 0; }
    eRender();
  }, 160);
};
$('eRun').addEventListener('click', () => {
  E.st = CASES.map(() => ({ s: 'wait' })); E.open = -1;
  eStep(CASES.map((_, i) => i), i => { const cs = CASES[i]; E.st[i] = { s: cs.out, p: cs.p, why: cs.why, cat: cs.cat, bad: cs.bad }; });
});
$('eRetryBtn').addEventListener('click', () => {
  const q = E.st.map((x, i) => x && x.s === 'retry' ? i : -1).filter(i => i >= 0);
  eStep(q, i => { const t = CASES[i].then; E.st[i] = { s: t.out, p: t.p, why: t.why, cat: t.cat, bad: t.bad }; });
});
$('eReset').addEventListener('click', () => { clearInterval(E.timer); E.timer = 0; E.st = []; E.open = -1; eRender(); });
$('eList').addEventListener('click', e => {
  const b = e.target.closest('.erow'); if (!b) return;
  const i = +b.dataset.i; E.open = E.open === i ? -1 : i; eRender();
});
document.querySelectorAll('.seg.mini [data-f]').forEach(b => b.addEventListener('click', () => {
  E.filter = b.dataset.f;
  document.querySelectorAll('.seg.mini [data-f]').forEach(x => x.setAttribute('aria-pressed', x === b));
  eRender();
}));
eRender();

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
  ['cut', 'dock', 'elig'].forEach(k => { $('p-' + k).hidden = k !== name; });
  $('p-' + name).classList.add('in');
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
