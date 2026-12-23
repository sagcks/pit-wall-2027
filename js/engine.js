// Pit Wall 2027 - race weekend simulation, development, components, market and season flow.
// No DOM in here, so it also runs under node (see tests/simulate.js).

// ================= helpers =================
const R_ = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R_(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], SPTS = [8, 7, 6, 5, 4, 3, 2, 1];
const SAVE_VERSION = 3;

// win = optimal surface temperature window (C)
const TYRES = {
  S: { n: 'Soft', off: 0, life: 18, win: [90, 110] },
  M: { n: 'Medium', off: .55, life: 28, win: [95, 115] },
  H: { n: 'Hard', off: 1.0, life: 40, win: [100, 122] },
  I: { n: 'Inter', off: 0, life: 32, win: [55, 80] },
  W: { n: 'Wet', off: 0, life: 42, win: [45, 70] }
};
const isWetTy = t => t === 'I' || t === 'W';
// Power unit elements and gearbox: per-driver season allocation, design life in race weekends
const COMP = {
  ICE: { n: 'Engine (ICE)', max: 4, life: 6.5 },
  TC: { n: 'Turbocharger', max: 4, life: 6.5 },
  EX: { n: 'Exhaust', max: 4, life: 6.5 },
  MGUK: { n: 'MGU-K', max: 3, life: 8.5 },
  ES: { n: 'Energy store', max: 3, life: 8.5 },
  CE: { n: 'Control electronics', max: 3, life: 8.5 },
  GB: { n: 'Gearbox', max: 4, life: 6.5 }
};
const COMP_KEYS = Object.keys(COMP);
const SIZES = {
  minor: { n: 'Minor update', cost: 2.5, races: 3, mu: .35, sd: .3, wt: 35 },
  major: { n: 'Major package', cost: 6, races: 5, mu: .9, sd: .7, wt: 80 },
  radical: { n: 'Radical concept', cost: 10, races: 7, mu: 1.7, sd: 1.6, wt: 130 }
};
const AREAS = { aero: 'Aerodynamics', ch: 'Chassis and tyre wear', pu: 'Power unit', rel: 'Reliability' };
const FACS = { tun: 'Wind tunnel', sim: 'Simulator', fac: 'Factory', pit: 'Pit crew' };
const ATR = [.8, .85, .9, .95, 1, 1.03, 1.06, 1.09, 1.12, 1.15, 1.18];
const PRIZE = [60, 54, 48, 43, 39, 35, 31, 28, 25, 22, 20];
const EXPPPR = [30, 24, 18, 14, 7, 5, 3, 2, 1.3, .8, .4];
const CAP_TOTAL = 215;     // $M cost cap
const CAP_COMMITTED = 170; // staff, manufacturing, operations already committed
const COST_CAP = CAP_TOTAL - CAP_COMMITTED; // what is left for development and repairs
const TUNNEL_BASE = 420;   // wind tunnel hours at 100% ATR

// ================= game setup =================
function mkDriver(a) {
  return { id: a[0], n: a[1], nat: a[2], age: a[3], pace: a[4], rc: a[5], tyre: a[6], wet: a[7], cons: a[8], pot: a[9], team: a[10], sal: a[11], yrs: a[12], mor: 65, next: null, st: { starts: 0, wins: 0, pod: 0, pts: 0, poles: 0, titles: 0, fl: 0 }, hist: [] };
}
function newComp() { const o = {}; COMP_KEYS.forEach(k => o[k] = { u: 1, w: 0 }); return o; }
function baseGame(me) {
  return {
    v: SAVE_VERSION, year: YEAR0, round: 0, me, teams: {}, pu: {}, drivers: {}, ds: {}, cs: {}, dw: {}, cw: {}, res: [], projects: [], devLeft: COST_CAP,
    conf: 60, news: [], ach: {}, history: [], titles: { wdc: 0, wcc: 0 }, stats: { wins: 0, pod: 0, poles: 0, pts: 0, starts: 0, onetwo: 0 },
    lastRank: {}, autopause: true, battles: 'ask', phase: 'hq', obj: null, media: null, sacked: false, seq: 0,
    season: { wins: 0, pod: 0, poles: 0, dnf: 0, crash: 0 }, comp: {}, fit: {}, focus: 0, tunnel: 0, academy: [], rookieFP: 0, capLog: []
  };
}
function newGame(me) {
  const G = baseGame(me);
  G.pu = JSON.parse(JSON.stringify(PU0));
  TEAMS0.forEach((t, i) => { G.teams[t.id] = Object.assign({}, t, { d: [], cash: Math.round(20 + t.rep * .5), next: { aero: 0, ch: 0 }, focus: 0 }); G.lastRank[t.id] = i + 1; G.cs[t.id] = 0; G.cw[t.id] = 0; });
  DRV0.forEach(a => {
    const d = mkDriver(a); G.drivers[d.id] = d; if (d.team) G.teams[d.team].d.push(d.id); G.ds[d.id] = 0; G.dw[d.id] = 0;
    const c = CAREER0[d.id]; if (c) d.st = { titles: c[0], starts: c[1], poles: c[2], wins: c[3], pod: c[4], fl: c[5], pts: c[6] };
    if (!d.team && !c && d.id !== 'VRR') d.slp = { 2026: 40 };
  });
  initJuniors(G); initAcademies(G);
  Object.values(G.drivers).forEach(d => { if (d.team) G.comp[d.id] = newComp(); });
  G.tunnel = Math.round(TUNNEL_BASE * atr(G, me));
  initWorld(G); G.devLeft = G.teams[me].budget;
  G.obj = makeObjective(G);
  news(G, `You take charge of ${G.teams[me].name} for the ${YL(G, G.year)} season. Board target: P${G.teams[me].exp} or better in the constructors' championship.`);
  return G;
}
function news(G, s, kind) { G.news.unshift({ y: G.year, r: G.round, s, k: kind || '' }); if (G.news.length > 150) G.news.length = 150; }
const tname = (G, id) => G.teams[id] ? G.teams[id].name : 'Free agent';
const surname = n => n.split(' ').slice(1).join(' ') || n;
function drvRating(d) { return Math.round(d.pace * .45 + d.rc * .2 + d.tyre * .15 + d.wet * .1 + d.cons * .1); }
function myDrivers(G) { return G.teams[G.me].d; }
function ss(G, id) { G.ss = G.ss || {}; return G.ss[id] || (G.ss[id] = { starts: 0, wins: 0, pod: 0, poles: 0, fl: 0, pts: 0, dnf: 0, best: 99, sum: 0, fin: 0, spw: 0, qw: 0, ql: 0, team: G.drivers[id] && G.drivers[id].team }); }
// super licence: 40 points over the current season and the two before. Anyone who has started a GP already holds one
function slp(G, d) {
  if (!d || G.legends || (d.st && d.st.starts > 0)) return 99;
  const ys = G.phase === 'off' || !d.ser ? [G.year - (G.phase === 'off' ? 0 : 1), G.year - (G.phase === 'off' ? 1 : 2), G.year - (G.phase === 'off' ? 2 : 3)] : [G.year - 1, G.year - 2];
  let t = ys.reduce((a, y) => a + ((d.slp || {})[y] || 0), 0) + Math.min(10, d.fp1 || 0);
  if (G.phase !== 'off' && d.ser && G.jr) { const i = jrOrder(G, d.ser).indexOf(d.id); if (i >= 0) t += (d.ser === 'F2' ? SL_F2 : SL_F3)[i] || 0; }
  return t;
}
const eligible = (G, d) => slp(G, d) >= 40;
const fam = tid => tid === 'RB' ? 'RBR' : tid;
function compOf(G, id) { if (!G.comp[id]) G.comp[id] = newComp(); return G.comp[id]; }

// ================= car performance =================
function carOvr(G, tid, tr) {
  const t = G.teams[tid]; const pw = tr ? tr.pw : .5; const pu = G.pu[t.pu].r;
  return t.aero * (.55 - .25 * pw) + pu * (.15 + .3 * pw) + t.ch * (.3 - .05 * pw);
}
function carDelta(G, tid, tr) { return (95 - carOvr(G, tid, tr)) * .12; }
function carRank(G) { return Object.keys(G.teams).sort((a, b) => carOvr(G, b) - carOvr(G, a)); }
function csOrder(G) { return Object.keys(G.teams).sort((a, b) => G.cs[b] - G.cs[a] || G.cw[b] - G.cw[a] || carOvr(G, b) - carOvr(G, a)); }
function dsOrder(G) { return Object.keys(G.ds).filter(id => G.drivers[id] && (G.ds[id] > 0 || G.drivers[id].team)).sort((a, b) => G.ds[b] - G.ds[a] || G.dw[b] - G.dw[a]); }
function atr(G, tid) { return ATR[(G.lastRank[tid] || 6) - 1]; }
// worn power units lose a little power
function puLoss(G, id) { const c = compOf(G, id); return .12 * Math.max(0, c.ICE.w - .3) + .05 * Math.max(0, c.TC.w - .3) + .04 * Math.max(0, c.ES.w - .4); }

// ================= tyres =================
function compoundLabel(tr, t) { if (isWetTy(t)) return t === 'I' ? 'Intermediate' : 'Full wet'; return 'C' + (tr.ch + { H: 0, M: 1, S: 2 }[t]); }
function mkSets(sprint) {
  const s = []; const add = (c, n) => { for (let i = 0; i < n; i++)s.push({ c, w: 0, u: 0 }); };
  if (sprint) { add('H', 2); add('M', 4); add('S', 6); } else { add('H', 2); add('M', 3); add('S', 8); }
  add('I', 5); add('W', 2); return s;
}
// best available set of a compound: fresh first, then least worn
function bestSet(sets, c) { const l = sets.filter(s => s.c === c && s.w < .95).sort((a, b) => a.w - b.w); return l[0] || null; }
function setCount(sets, c) { return { fresh: sets.filter(s => s.c === c && !s.u).length, used: sets.filter(s => s.c === c && s.u && s.w < .95).length }; }

// ================= weekend =================
const SESS_PLANS = {
  setup: { n: 'Quali setup', d: 'Low-fuel runs on softs. Builds one-lap pace.', q: .38, r: .08, k: .05, ty: ['S'] },
  long: { n: 'Long run', d: 'High-fuel stint. Builds race setup and tyre data.', q: .05, r: .36, k: .28, ty: ['M'] },
  tyre: { n: 'Tyre programme', d: 'Back-to-back compound runs. Best for tyre data.', q: .06, r: .16, k: .45, ty: ['H', 'S'] },
  aero: { n: 'Aero test', d: 'Flow-vis and rakes. Validates new parts.', q: .1, r: .1, k: .02, ty: ['M'], val: true },
  quiet: { n: 'Short programme', d: 'Few laps. Saves engine and gearbox mileage.', q: .1, r: .07, k: .04, ty: [], save: true }
};
const RISK = { S: { n: 'Safe', off: .08, err: .02 }, N: { n: 'Normal', off: 0, err: .05 }, A: { n: 'All-in', off: -.15, err: .13 } };

function startWeekend(G) {
  const tr = CAL(G)[G.round];
  const W = { round: G.round, tr, sprint: !!tr.sp, step: 'practice', fpi: 0, sess: tr.sp ? ['FP1'] : ['FP1', 'FP2', 'FP3'], plans: {}, rookie: {}, fpRes: [],
    setupQ: {}, setupR: {}, know: G.legends ? .4 : .2, risk: {}, runs: {}, q: null, grid: null, sgrid: null, res: {}, start: {}, auto: {}, sets: {}, gridPen: {}, penNote: {}, crashCost: 0, unproven: false };
  W.temp = Math.round(tr.tt + R_(-6, 6));
  const rainy = Math.random() < tr.rn * 1.5;
  W.wFP = W.sess.map(() => rainy && Math.random() < .35 ? R_(.3, .9) : 0);
  W.wQ = rainy && Math.random() < .45 ? R_(.3, .95) : 0;
  W.wSQ = rainy && Math.random() < .35 ? R_(.3, .9) : 0;
  W.wxR = rainy && Math.random() < .75 ? mkWindows(tr.laps) : [];
  W.wxS = rainy && Math.random() < .4 ? mkWindows(Math.round(tr.laps / 3)) : [];
  W.fc = forecast(W.wxR, tr.laps, tr.rn, rainy);
  W.fcS = forecast(W.wxS, Math.round(tr.laps / 3), tr.rn, rainy);
  W.fcQ = W.wQ ? RI(60, 90) : RI(0, Math.round(tr.rn * 80 + (rainy ? 25 : 0)));
  W.fcSQ = W.wSQ ? RI(55, 90) : RI(0, Math.round(tr.rn * 80 + (rainy ? 20 : 0)));
  Object.values(G.teams).forEach(t => t.d.forEach(id => {
    const b = .28 + t.sim * .03; W.setupQ[id] = b + R_(0, .05); W.setupR[id] = b + R_(0, .05);
    W.sets[id] = mkSets(W.sprint);
  }));
  const md = G.teams[G.me].d; if (md[0]) W.plans[md[0]] = 'setup'; if (md[1]) W.plans[md[1]] = 'long';
  W.unproven = G.projects.some(p => p.left === 0 && p.done !== undefined && !p.valid && !p.next);
  applyComponents(G, W);
  aiFocus(G);
  G.wk = W; return W;
}
function mkWindows(laps) {
  const ws = []; const n = Math.random() < .25 ? 2 : 1;
  for (let i = 0; i < n; i++) { const s = Math.random() < .2 ? 0 : RI(2, Math.floor(laps * .8)); ws.push({ s, e: Math.min(laps + 5, s + RI(5, Math.max(8, Math.floor(laps * .35)))), pk: R_(.3, 1) }); }
  return ws;
}
function forecast(ws, laps, rn, rainy) {
  if (!ws.length) return { ch: RI(0, Math.round(rn * 70 + (rainy ? 20 : 0))), txt: 'Dry expected' };
  const w = ws[0]; const lo = Math.max(0, w.s - RI(2, 6)), hi = Math.min(laps, w.s + RI(2, 6));
  return { ch: RI(55, 92), txt: w.s === 0 ? 'Wet at the start' : `Rain likely around laps ${lo}-${hi}`, heavy: w.pk > .7 };
}

// ---------- components ----------
function fitPenalty(G, id, k) {
  const c = compOf(G, id)[k]; const n = c.u + 1;
  if (n <= COMP[k].max) return 0;
  if (k === 'GB') return 5;
  return n === COMP[k].max + 1 ? 10 : 5;
}
function fitComponent(G, W, id, k, why) {
  const pen = fitPenalty(G, id, k); const c = compOf(G, id)[k];
  c.u++; c.w = 0;
  if (pen) { W.gridPen[id] = (W.gridPen[id] || 0) + pen; (W.penNote[id] = W.penNote[id] || []).push(`${COMP[k].n} #${c.u}`); }
  if (G.drivers[id].team === G.me || pen) news(G, `${G.drivers[id].n}: new ${COMP[k].n.toLowerCase()} fitted${why ? ' (' + why + ')' : ''}${pen ? ` - ${pen}-place grid penalty` : ''}.`, pen ? 'bad' : '');
}
function applyComponents(G, W) {
  Object.values(G.teams).forEach(t => t.d.forEach(id => {
    const c = compOf(G, id);
    COMP_KEYS.forEach(k => {
      if (c[k].w >= 1.4) { fitComponent(G, W, id, k, 'failed last time'); return; }
      if (t.id === G.me) return;
      // AI: replace worn parts; take tactical penalties at tracks where passing is easy
      const worn = c[k].w >= 1.0 || (c[k].w > .82 && Math.random() < .35);
      if (worn) { if (fitPenalty(G, id, k) === 0 || W.tr.ov >= .6 || c[k].w >= 1.05) fitComponent(G, W, id, k, 'end of life'); }
    });
  }));
  (G.fit[G.me] || []).forEach(f => { if (G.teams[G.me].d.includes(f.id)) fitComponent(G, W, f.id, f.k, 'your call'); });
  G.fit[G.me] = [];
}
function queueFit(G, id, k) {
  G.fit[G.me] = G.fit[G.me] || []; const i = G.fit[G.me].findIndex(f => f.id === id && f.k === k);
  if (i >= 0) G.fit[G.me].splice(i, 1); else G.fit[G.me].push({ id, k });
}
function wearComponents(G, W) {
  Object.values(G.teams).forEach(t => t.d.forEach(id => {
    const c = compOf(G, id);
    COMP_KEYS.forEach(k => { if (c[k].w < 1.4) c[k].w += (1 / COMP[k].life) * (W.sprint ? 1.25 : 1) * (W.saveMiles && W.saveMiles[id] ? 1 - .06 * W.saveMiles[id] : 1) * R_(.9, 1.1); });
  }));
}
function compRisk(G, id) { const c = compOf(G, id); let p = 0; COMP_KEYS.forEach(k => { const w = c[k].w; if (w > .85) p += (w - .85) * .0035 * (k === 'GB' ? 1.2 : 1); }); return p; }

// ---------- practice ----------
function aiPlan(G, W, id, i) {
  const t = G.teams[G.drivers[id].team]; const first = t.d[0] === id;
  const s = W.sess[W.fpi];
  if (W.sprint) return first ? 'setup' : 'long';
  if (s === 'FP1') return pick(['tyre', 'aero', first ? 'setup' : 'long']);
  if (s === 'FP2') return first ? 'long' : pick(['long', 'setup']);
  return 'setup';
}
function runPractice(G, W) {
  const sess = W.sess[W.fpi]; const wet = W.wFP[W.fpi]; const tr = W.tr; const rows = [];
  W.saveMiles = W.saveMiles || {};
  const myPlans = {};
  Object.values(G.teams).forEach(t => t.d.forEach((id, i) => {
    const mine = t.id === G.me;
    let plan = mine ? (W.plans[id] || 'long') : aiPlan(G, W, id, i);
    let driver = id;
    if (mine && sess === 'FP1' && W.rookie[id]) { driver = W.rookie[id]; plan = 'rookie'; }
    const P = SESS_PLANS[plan] || { q: .06, r: .06, k: .04, ty: ['M'] };
    const d = G.drivers[driver];
    let eff = (.75 + t.sim * .06 + (d.rc + d.cons - 160) / 200 + (skill(G, t.id, 'ENG') - 78) / 200) * (wet ? .45 : 1) * (W.unproven && mine ? .8 : 1);
    if (mine) { const same = Object.values(myPlans).filter(x => x === plan).length; if (same) eff *= .6; myPlans[id] = plan; }
    let note = '';
    // practice crash
    if (Math.random() < .012 * (1 + wet * 2) * (plan === 'setup' ? 1.3 : 1) * (1 + (85 - d.cons) / 25)) {
      eff *= .3; note = pick(['Crashed - session over', 'Spun into the barrier', 'Heavy off at the final corner']);
      crashBill(G, W, id, R_(.4, 1.8), 'practice crash');
    }
    if (plan !== 'rookie') {
      W.setupQ[id] = clamp(W.setupQ[id] + (1 - W.setupQ[id]) * P.q * eff, 0, 1);
      W.setupR[id] = clamp(W.setupR[id] + (1 - W.setupR[id]) * P.r * eff, 0, 1);
    } else { d.pace = Math.min(d.pot, d.pace + .3); d.rc = Math.min(d.pot, d.rc + .2); G.rookieFP++; d.fp1 = (d.fp1 || 0) + 1; }
    if (mine) { W.know = clamp(W.know + (1 - W.know) * P.k * (wet ? .4 : 1), 0, 1); if (P.val && !wet) { G.projects.forEach(p => { if (p.left === 0 && !p.valid) p.valid = true; }); W.unproven = false; } if (P.save) W.saveMiles[id] = (W.saveMiles[id] || 0) + 1; }
    (P.ty || []).forEach(c => { const s = bestSet(W.sets[id], c); if (s) { s.u = 1; s.w = Math.min(.95, s.w + (plan === 'long' ? .45 : .28)); } });
    // timesheet
    const fuel = plan === 'long' ? 1.6 : plan === 'tyre' ? .8 : plan === 'quiet' ? .9 : plan === 'rookie' ? 1.0 : .25;
    const best = tr.b - 1.2 + carDelta(G, t.id, tr) + (95 - d.pace) * .04 + fuel - (W.setupQ[id] - .5) * .3 + wet * 9 + Math.abs(gauss()) * .25 + (W.fpi < W.sess.length - 1 ? .4 : 0);
    const longAvg = plan === 'long' ? tr.b + 1.4 + carDelta(G, t.id, tr) + (95 - d.pace) * .035 - (W.setupR[id] - .5) * .2 + gauss() * (mine ? .08 : .25) + wet * 9 : null;
    rows.push({ id: driver, car: id, tm: t.id, plan, t: best * (tr.b / 90) / (tr.b / 90), laps: plan === 'quiet' ? RI(10, 16) : plan === 'long' ? RI(24, 32) : RI(18, 28), longAvg, note, mine });
  }));
  rows.sort((a, b) => a.t - b.t);
  W.fpRes.push({ s: sess, wet, rows });
  W.fpi++;
  if (W.fpi >= W.sess.length) W.pracDone = true;
  return rows;
}
function crashBill(G, W, id, cost, why) {
  const d = G.drivers[id]; const tid = d.team; if (!tid) return;
  cost = +cost.toFixed(2);
  if (tid === G.me) { G.devLeft -= cost; G.teams[tid].cash -= cost; G.capLog.unshift({ y: G.year, r: G.round, why: `${surname(d.n)}: ${why}`, cost }); if (G.capLog.length > 40) G.capLog.length = 40; if (W) W.crashCost += cost; G.season.crash += cost; }
  else G.teams[tid].capHit = (G.teams[tid].capHit || 0) + cost;
}

// ---------- qualifying ----------
function qRun(G, W, id, risk, wet, evo, fresh) {
  const d = G.drivers[id], tr = W.tr, rk = RISK[risk || 'N'];
  const sc = tr.b / 90;
  let t = -1.5 - evo + carDelta(G, d.team, tr) + puLoss(G, id) + (95 - d.pace) * .026 - (W.setupQ[id] - .5) * .35 + (65 - d.mor) * .0015 + rk.off + (fresh ? 0 : .35);
  t += wet * (9 + (88 - d.wet) * .035);
  t += gauss() * (.08 + (100 - d.cons) * .004 + wet * .15);
  t = tr.b + t * sc; let note = '';
  if (Math.random() < rk.err * (1 + wet * 1.5) * (tr.st ? 1.4 : 1)) {
    if (Math.random() < .13) return { t: Infinity, crash: true, note: 'Crashed' };
    t += R_(.6, 2.5) * sc; note = pick(['Lap deleted - track limits', 'Big lock-up', 'Ran wide', 'Snap of oversteer']);
  }
  return { t, note };
}
function qualiSeg(G, W, kind, seg, ids) {
  const wet = kind === 'Q' ? W.wQ : W.wSQ; const evo = (seg - 1) * .25;
  const comp = wet > .3 ? 'I' : (kind === 'SQ' && seg < 3 ? 'M' : 'S');
  return ids.map(id => {
    const mine = G.drivers[id].team === G.me;
    const risk = mine ? (W.risk[id] || 'N') : pick(['S', 'N', 'N', 'N', 'A']);
    const runs = mine ? (W.runs[id] || 2) : (seg === 1 && carRank(G).indexOf(G.drivers[id].team) < 4 ? 1 : 2);
    let best = { t: Infinity, note: '' }, crash = false;
    for (let r = 0; r < runs && !crash; r++) {
      const s = bestSet(W.sets[id], comp); const fresh = !!(s && !s.u);
      if (s) { s.u = 1; s.w = Math.max(s.w, .18); }
      const x = qRun(G, W, id, risk, wet, evo + r * .08, fresh || isWetTy(comp));
      if (x.crash) { crash = true; crashBill(G, W, id, R_(.5, 2.2), 'qualifying crash'); if (Math.random() < .25) compOf(G, id).GB.w = 1.5; }
      if (x.t < best.t) best = x; else if (!best.note && x.note) best.note = best.t === Infinity ? x.note : best.note;
    }
    return { id, t: best.t, note: crash ? 'Crashed' : best.note, crash, risk, runs };
  }).sort((a, b) => a.t - b.t);
}
function runQuali(G, W, kind, seg) {
  if (seg === 1) { const all = Object.values(G.teams).flatMap(t => t.d); W.qs = { seg: 1, ids: all, res: {}, final: [] }; W.qkind = kind; }
  const S = W.qs;
  if (seg === 3 && !(kind === 'SQ')) S.ids.forEach(id => W.sets[id].push({ c: 'S', w: 0, u: 0, q3: 1 }));
  const r = qualiSeg(G, W, kind, seg, S.ids); S.res[seg] = r;
  const n = r.length; const cut = seg === 3 ? 0 : 6;
  const out = cut ? r.slice(n - cut) : []; S.final = out.map(x => x.id).concat(S.final);
  S.ids = r.slice(0, n - cut).map(x => x.id); S.seg = seg;
  if (seg === 3) {
    S.final = r.map(x => x.id).concat(S.final);
    const pole = S.final[0];
    const grid = applyGridPens(W, S.final, kind);
    if (kind === 'Q') {
      ss(G, pole).poles++;
      Object.values(G.teams).forEach(t => { const [a, b] = t.d; if (!a || !b) return; const w = S.final.indexOf(a) < S.final.indexOf(b) ? [a, b] : [b, a]; ss(G, w[0]).qw++; ss(G, w[1]).ql++; });
      W.grid = grid; W.q = S; W.pole = pole; G.drivers[pole].st.poles++; if (G.drivers[pole].team === G.me) { G.stats.poles++; G.season.poles++; } }
    else { W.sgrid = grid; W.sq = S; }
  }
  return r;
}
// grid drops: a penalised car slots in behind cars on its new position; over 15 places means back of the grid
function applyGridPens(W, order, kind) {
  const n = order.length;
  return order.map((id, i) => { const p = W.gridPen[id] || 0; return { id, k: p > 15 ? 100 + i : i + p + (p ? .5 : 0) }; })
    .sort((a, b) => a.k - b.k).map(x => x.id).slice(0, n);
}

// ================= race =================
function aiStartTyre(R, pos) {
  const w = R.wet; if (w > .75) return 'W'; if (w > .3) return 'I';
  if (R.kind === 'S') return Math.random() < .6 ? 'M' : 'S';
  const r = Math.random(); if (pos <= 10) return r < .7 ? 'M' : (r < .85 ? 'S' : 'H'); return r < .4 ? 'M' : (r < .7 ? 'H' : 'S');
}
function newRace(G, W, kind) {
  const tr = W.tr; const laps = kind === 'S' ? Math.max(12, Math.round(tr.laps / 3)) : tr.laps;
  const grid = kind === 'S' ? W.sgrid : W.grid; const ws = kind === 'S' ? W.wxS : W.wxR;
  const wet0 = ws.some(w => w.s === 0) ? ws.find(w => w.s === 0).pk : 0;
  const R = { kind, laps, lap: 0, tr, ws, wet: wet0, everWet: wet0 > .3, sc: 0, scT: '', log: [], done: false, me: G.me, red: false, temp: W.temp, setup: W.setupR, know: W.know, asked: null, laps0: 0 };
  R.cars = grid.map((id, i) => {
    const d = G.drivers[id]; const mine = d.team === G.me;
    let set = null;
    if (mine && W.start[id] != null && W.start[id] >= 0) set = W.sets[id][W.start[id]];
    if (!set) set = bestSet(W.sets[id], mine && W.startC && W.startC[id] ? W.startC[id] : aiStartTyre(R, i + 1)) || bestSet(W.sets[id], 'M') || W.sets[id][0];
    set.u = 1;
    const c = { id, tm: d.team, mine, grid: i + 1, pos: i + 1, tot: i * .22, ty: set.c, set, age: 0, wear: set.w, used: { [set.c]: 1 }, pits: 0, mode: 'N', em: 'B', soc: 70, om: false, temp: 82, gr: 0, bl: false, flat: false, dmg: 0, tl: 0,
      w0: set.w, dnf: null, pen: 0, last: 0, best: Infinity, box: null, auto: mine ? !!W.auto[id] : true, thr: R_(.82, 1.02), punct: false, gap: 0, warned: {}, stint: [], att: null, def: null };
    if (isWetTy(set.c)) R.everWet = true; return c;
  });
  G.race = R; return R;
}
function tyreLife(G, R, c, ty) {
  const d = G.drivers[c.id], t = G.teams[c.tm], T = TYRES[ty];
  let L = T.life / R.tr.wr * (.85 + (t.ch - 70) / 100) * (.85 + (d.tyre - 70) / 100) * (.92 + .16 * (R.setup[c.id] || .5)) * (c.mine ? .97 + R.know * .06 : 1);
  if (isWetTy(ty) && R.wet < .25) L *= .45;
  if (!isWetTy(ty)) L *= 1 - clamp((R.temp - 38) * .006, -.08, .12);
  return L;
}
function rainTarget(R, L) { let t = 0; R.ws.forEach(w => { if (L >= w.s && L <= w.e) t = Math.max(t, w.pk); }); return t; }
function dryChoice(G, R, c, rem) {
  const lS = tyreLife(G, R, c, 'S'), lM = tyreLife(G, R, c, 'M'), lH = tyreLife(G, R, c, 'H');
  let ch = rem <= lS * .95 ? 'S' : rem <= lM * .95 ? 'M' : rem <= lH * .95 ? 'H' : (rem > lH * 1.6 ? 'H' : 'M');
  if (R.kind === 'R' && !R.everWet) { const dry = Object.keys(c.used).filter(k => !isWetTy(k)); if (dry.length === 1 && dry[0] === ch) ch = ch === 'M' ? 'H' : ch === 'S' ? 'M' : 'M'; }
  const sets = G.wk.sets[c.id]; if (!bestSet(sets, ch)) ch = ['M', 'H', 'S'].find(x => bestSet(sets, x) && (R.kind !== 'R' || R.everWet || Object.keys(c.used).filter(k => !isWetTy(k)).some(u => u !== x))) || ch;
  return ch;
}
function stratOf(G, c) { return skill(G, c.tm, 'STRAT') / 100; }
function aiPit(G, R, c) {
  const rem = R.laps - R.lap + 1; const w = R.wet; const st = stratOf(G, c);
  if (c.punct || c.dmg >= 2) return isWetTy(c.ty) ? c.ty : dryChoice(G, R, c, rem);
  if (rem <= 1) return null;
  const late = Math.random() > st; // weaker strategy teams react later
  if (!isWetTy(c.ty) && w > .35 && !(late && w < .5)) return w > .78 ? 'W' : 'I';
  if (c.ty === 'I' && w > .85 && c.age >= 4 && Math.random() < .4) return 'W';
  if (c.ty === 'W' && w < .5 && c.age >= 4) return 'I';
  if (isWetTy(c.ty)) { if (w < .18 && rem > 3 && Math.random() < .35 + st * .4) return dryChoice(G, R, c, rem); return null; }
  const life = tyreLife(G, R, c, c.ty);
  const needSecond = R.kind === 'R' && !R.everWet && Object.keys(c.used).filter(k => !isWetTy(k)).length < 2;
  if (needSecond && rem <= 6) return dryChoice(G, R, c, rem);
  if (!needSecond && c.wear + rem / life <= 1.08) return null;
  if (R.sc > 0 && c.wear > .4 && rem > 10 && !c.scPit && Math.random() < (R.scT === 'SC' ? .85 : .5) * st) { c.scPit = true; return dryChoice(G, R, c, rem); }
  if (c.bl && c.wear > .5) return dryChoice(G, R, c, rem);
  return c.wear >= c.thr ? dryChoice(G, R, c, rem) : null;
}
// deterministic pace (no noise): used for lap times and for the odds shown to the player
function paceOf(G, R, c) {
  const d = G.drivers[c.id], tr = R.tr, w = R.wet; const T = TYRES[c.ty];
  let t = carDelta(G, c.tm, tr) + puLoss(G, c.id) - ((R.setup[c.id] || .5) - .5) * .15 + (95 - d.pace) * .022 + (65 - d.mor) * .0015;
  t += w * 9 + w * (88 - d.wet) * .02;
  if (!isWetTy(c.ty)) { t += T.off; if (w > .2) t += (w - .2) * 22; }
  else if (c.ty === 'I') { if (w < .25) t += (.25 - w) * 14 + 1.2; if (w > .75) t += (w - .75) * 14; }
  else { if (w < .6) t += (.6 - w) * 10 + .5; }
  t += 1.4 * c.wear * c.wear + (c.wear > 1 ? (c.wear - 1) * 15 : 0);
  const [lo, hi] = T.win; if (c.temp < lo) t += (lo - c.temp) * .025; if (c.temp > hi) t += (c.temp - hi) * .03;
  if (c.gr > 0) t += .45; if (c.bl) t += .6; if (c.flat) t += .3; if (c.dmg) t += c.dmg * .55;
  t += { P: -.28, N: 0, C: .35 }[c.mode];
  t += { K: -.25, B: 0, H: .35 }[c.em] + (c.soc <= 2 ? .6 : 0);
  return t;
}
function lapTime(G, R, c, L) {
  const d = G.drivers[c.id], tr = R.tr;
  const life = tyreLife(G, R, c, c.ty); let mw = { P: 1.4, N: 1, C: .7 }[c.mode];
  if (c.temp > TYRES[c.ty].win[1]) mw *= 1 + (c.temp - TYRES[c.ty].win[1]) * .03;
  if (c.gr > 0) mw *= 1.25; if (c.bl) mw *= 1.3; if (c.flat) mw *= 1.3;
  if (R.sc > 0) { c.wear += .3 / life; c.age++; return tr.b * (R.scT === 'SC' ? 1.4 : 1.3) + gauss() * .15; }
  c.wear += mw / life; c.age++;
  let t = paceOf(G, R, c) + (R.laps - L) * .03 + gauss() * (.12 + (100 - d.cons) * .006);
  if (c.om) t -= .22;
  if (c.punct) t += 25;
  return tr.b + t * (tr.b / 90);
}
function stopTime(G, tid) { const p = G.teams[tid].pit; const sp = skill(G, tid, 'SPORT'); let s = 2.4 + (5 - p) * .15 + (85 - sp) * .012 + Math.abs(gauss()) * .3; let slow = false; if (Math.random() < (.085 - p * .012) * (1 + (80 - sp) / 50)) { s += R_(3, 9); slow = true; } return { s, slow }; }
function log(R, txt, k, mine) { R.log.unshift({ l: R.lap, txt, k: k || '', m: !!mine }); if (R.log.length > 250) R.log.length = 250; }
const DN = (G, id) => surname(G.drivers[id].n);

// ---------- battles ----------
// chance that `b` (behind) gets past `a` this lap for a given attack option / defence option
function passOdds(G, R, a, b, att, def) {
  const tr = R.tr; const da = G.drivers[a.id], db = G.drivers[b.id];
  const delta = (paceOf(G, R, a) - paceOf(G, R, b)) + (b.om ? .22 : 0) + (b.em === 'K' ? .1 : 0) - (a.em === 'K' ? .1 : 0);
  let p = tr.ov * (.25 + .6 * clamp((delta + .25) / 1, 0, 1)) * clamp(1 + (db.rc - da.rc) / 90, .6, 1.4);
  if (R.wet > .3) p *= 1.1;
  p *= { lunge: 1.75, clean: 1.15, hold: 0 }[att] ?? 1;
  p *= { hard: .55, normal: 1, yield: 0 }[def] ?? 1;
  if (def === 'yield') p = 1;
  let risk = .012 * (1 + (85 - db.rc) / 20) * ({ lunge: 3.2, clean: .6, hold: 0 }[att] ?? 1) * ({ hard: 1.7, normal: 1, yield: 0 }[def] ?? 1);
  if (R.lap === 1) risk *= 2;
  return { p: clamp(p, 0, .95), risk: clamp(risk, 0, .35), pen: def === 'hard' ? .06 : 0 };
}
// what the player needs to decide before this lap
function battleCalls(G, R) {
  if (R.sc > 0 || R.done || R.lap < 1) return [];
  const run = R.cars.filter(c => !c.dnf); const out = [];
  run.forEach((c, i) => {
    if (!c.mine || c.auto && G.battles !== 'ask') return;
    const ahead = run[i - 1], behind = run[i + 1];
    if (ahead && !ahead.mine && c.tot - ahead.tot < 1.0 && (c.lastAsk || -9) < R.lap - 2) {
      const o = ['lunge', 'clean', 'hold'].map(k => Object.assign({ k }, passOdds(G, R, ahead, Object.assign({}, c, { om: c.soc >= 10 }), k, 'normal')));
      out.push({ t: 'att', id: c.id, foe: ahead.id, gap: c.tot - ahead.tot, o });
    } else if (behind && !behind.mine && behind.tot - c.tot < .8 && paceOf(G, R, behind) < paceOf(G, R, c) + .15 && (c.lastAsk || -9) < R.lap - 2) {
      const o = ['hard', 'normal', 'yield'].map(k => Object.assign({ k }, passOdds(G, R, c, Object.assign({}, behind, { om: true }), 'clean', k)));
      out.push({ t: 'def', id: c.id, foe: behind.id, gap: behind.tot - c.tot, o });
    }
  });
  return out;
}
function answerBattle(R, id, k) {
  const c = R.cars.find(x => x.id === id); if (!c) return;
  if (['lunge', 'clean', 'hold'].includes(k)) c.att = k; else c.def = k;
  c.lastAsk = R.lap;
}
// where would this car rejoin if it pitted now?
function pitProjection(G, R, c) {
  const loss = R.tr.pl * (R.sc > 0 ? (R.scT === 'SC' ? .5 : .65) : 1) + 2.6 + (c.dmg ? 7 : 0) + (c.pen || 0);
  const t = c.tot + loss; const run = R.cars.filter(x => !x.dnf && x !== c);
  let pos = 1; let ahead = null, behind = null;
  run.forEach(x => { if (x.tot < t) { pos++; if (!ahead || x.tot > ahead.tot) ahead = x; } else if (!behind || x.tot < behind.tot) behind = x; });
  return { pos, ahead: ahead && { id: ahead.id, gap: t - ahead.tot }, behind: behind && { id: behind.id, gap: behind.tot - t }, loss };
}

// ---------- one lap ----------
function raceLap(G, R) {
  if (R.done) return [];
  R.lap++; const L = R.lap, tr = R.tr; const ev = [];
  // weather
  const tgt = rainTarget(R, L); const pw = R.wet;
  R.wet = R.wet < tgt ? Math.min(tgt, R.wet + .12) : Math.max(tgt, R.wet - .05);
  if (R.wet > .3) R.everWet = true;
  if (pw < .05 && R.wet >= .05) { log(R, 'Rain has started to fall', 'wx'); ev.push('rain'); }
  if (pw < .35 && R.wet >= .35) log(R, 'Track is properly wet now - slicks are struggling', 'wx');
  if (pw < .75 && R.wet >= .75) log(R, 'Heavy rain - full wets territory', 'wx');
  if (pw > .2 && R.wet <= .2 && tgt === 0) log(R, 'Dry line appearing - slick time soon', 'wx');
  R.ws.forEach(w => { if (w.s - L === 3 && !w.told) { w.told = true; log(R, 'Radar: rain expected in about 3 laps', 'wx', true); ev.push('radar'); } });
  const run = R.cars.filter(c => !c.dnf).sort((a, b) => a.tot - b.tot);
  const scOn = R.sc > 0;
  // overtake mode: within a second of the car ahead at the detection point
  run.forEach((c, i) => { c.om = !scOn && L > 2 && i > 0 && c.tot - run[i - 1].tot < 1.0; c.dirty = i > 0 && c.tot - run[i - 1].tot < 1.2; });
  // AI intents and energy for cars the player is not controlling
  run.forEach((c, i) => {
    if (!c.mine || c.auto) {
      const ahead = run[i - 1], behind = run[i + 1]; const d = G.drivers[c.id];
      if (!c.att && ahead && c.om) c.att = d.rc > 88 && Math.random() < .25 ? 'lunge' : 'clean';
      if (!c.def && behind && behind.tot - c.tot < .8) c.def = Math.random() < .15 + (d.rc - 80) / 100 ? 'hard' : 'normal';
      c.em = c.om && c.soc > 25 ? 'K' : c.soc < 25 ? 'H' : (behind && behind.tot - c.tot < 1 && c.soc > 40 ? 'K' : 'B');
    } else { if (!c.def) c.def = 'normal'; }
  });
  // pit decisions
  const pitTeams = {};
  run.forEach(c => {
    let comp = null;
    if (c.mine && !c.auto) { comp = c.box; if ((c.punct || c.dmg >= 2) && !comp) comp = isWetTy(c.ty) ? c.ty : dryChoice(G, R, c, R.laps - L + 1); }
    else comp = aiPit(G, R, c);
    if (R.laps - L < 0) comp = null;
    c.pitNow = comp;
  });
  run.forEach(c => {
    let t = lapTime(G, R, c, L);
    if (c.pitNow) {
      const st = stopTime(G, c.tm); const loss = tr.pl * (scOn ? (R.scT === 'SC' ? .5 : .65) : 1);
      let extra = 0; const notes = [];
      if (pitTeams[c.tm]) { extra += R_(2.5, 4.5); notes.push('double stack'); }
      pitTeams[c.tm] = 1;
      if (c.pen) { extra += c.pen; notes.push(`served ${c.pen}s penalty`); c.pen = 0; }
      if (c.dmg) { extra += 7; notes.push('new front wing'); crashBill(G, null, c.id, R_(.15, .4), 'front wing'); c.dmg = 0; }
      t += loss + st.s + extra;
      if (c.set) c.set.w = Math.min(.95, Math.max(c.set.w, c.wear));
      const was = c.ty; const sets = G.wk.sets[c.id]; const set = bestSet(sets, c.pitNow) || bestSet(sets, ['M', 'H', 'S'].find(x => bestSet(sets, x)) || 'I');
      if (set) { set.u = 1; c.set = set; c.ty = set.c; c.wear = set.w; } else { c.ty = c.pitNow; c.wear = .6; }
      c.w0 = c.wear;
      c.age = 0; c.pits++; c.used[c.ty] = 1; c.box = null; c.punct = false; c.warned = {}; c.temp = 72; c.gr = 0; c.bl = false; c.flat = false; c.stint = [];
      if (isWetTy(c.ty)) R.everWet = true;
      const dn = DN(G, c.id);
      if (c.mine) log(R, `${dn} pits: ${TYRES[was].n} to ${c.w0 < .03 ? 'new ' : 'used '}${TYRES[c.ty].n}, ${st.s.toFixed(1)}s${st.slow ? ' - slow stop!' : ''}${notes.length ? ' (' + notes.join(', ') + ')' : ''}`, 'pit', true);
      else if (st.slow) log(R, `Slow stop for ${dn} (${st.s.toFixed(1)}s)`, 'pit');
      if (Math.random() < .004) { c.pen += 5; log(R, `5s penalty for ${dn} - unsafe release`, 'pen', c.mine); }
      else if (Math.random() < .002) { c.pen += 5; log(R, `5s penalty for ${dn} - speeding in the pit lane`, 'pen', c.mine); }
      c.inPit = true; c.thr = R_(.82, 1.02) + (1 - stratOf(G, c)) * R_(-.12, .12);
    } else c.inPit = false;
    c.new = c.tot + t; c.last = t;
    if (!c.inPit && !scOn && t < c.best) c.best = t;
  });
  // battles
  if (!scOn) {
    const arr = run.slice();
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1], b = arr[i]; if (a.inPit || b.inPit) continue;
      const close = b.tot - a.tot < 1.0;
      if (b.att === 'hold') { b.new = Math.max(b.new, a.new + .8); continue; }
      if (a.def === 'yield' && close) { b.new = Math.min(b.new, a.new - .1); arr[i - 1] = b; arr[i] = a; log(R, `${DN(G, a.id)} lets ${DN(G, b.id)} through`, 'ovt', a.mine || b.mine); continue; }
      if (b.new < a.new + .3 || (close && (b.att === 'lunge' || b.att === 'clean'))) {
        const da = G.drivers[a.id], db = G.drivers[b.id];
        const od = passOdds(G, R, a, b, b.att || 'clean', a.def || 'normal');
        let ch = od.p; if (L === 1) ch = Math.min(.9, ch + .25);
        if (b.new > a.new + .3) ch *= .5; // trying to force it without the pace
        if (b.att === 'lunge') b.soc = Math.max(0, b.soc - 8);
        if (a.def === 'hard') { a.soc = Math.max(0, a.soc - 8); a.temp += 3; }
        if (Math.random() < ch) {
          b.new = Math.min(b.new, a.new - .05 - Math.random() * .2); arr[i - 1] = b; arr[i] = a;
          if (a.mine || b.mine || i <= 3) log(R, `${DN(G, b.id)} passes ${DN(G, a.id)} for P${i}${b.att === 'lunge' ? ' - late lunge!' : ''}`, 'ovt', a.mine || b.mine);
        } else {
          b.new = a.new + R_(.25, .6); b.temp += 2;
          if (Math.random() < od.risk) contact(G, R, a, b, ev);
          else if (Math.random() < od.pen) { a.pen += 5; log(R, `5s penalty for ${DN(G, a.id)} - moving under braking`, 'pen', a.mine || b.mine); }
        }
      }
    }
  }
  // incidents, errors, track limits, failures
  let crashed = false, big = false;
  run.forEach(c => {
    if (c.dnf) return; const d = G.drivers[c.id], t = G.teams[c.tm];
    const slickWet = !isWetTy(c.ty) && R.wet > .3; const cold = c.temp < TYRES[c.ty].win[0] - 10;
    const p = .00035 * (1 + (90 - d.cons) / 12) * (c.mode === 'P' ? 1.8 : 1) * (1 + R.wet * 3 * (1.2 - d.wet / 100)) * (slickWet ? 5 : 1) * (cold ? 1.6 : 1) * (L === 1 ? 6 : 1) * tr.sc * (scOn ? .2 : 1);
    if (Math.random() < p) { c.dnf = 'Crash'; crashed = true; if (Math.random() < .12) big = true; log(R, `CRASH! ${d.n} is out${slickWet ? ' - caught out on slicks' : cold ? ' - cold tyres' : ''}`, 'dnf', c.mine); crashBill(G, null, c.id, R_(.8, 3.5), 'race crash'); if (Math.random() < .4) compOf(G, c.id).GB.w = 1.5; if (c.mine) ev.push('mine'); return; }
    const mech = (100 - t.rel) * .00004 + compRisk(G, c.id);
    if (Math.random() < mech) {
      const comp = COMP_KEYS.slice().sort((x, y) => compOf(G, c.id)[y].w - compOf(G, c.id)[x].w)[Math.random() < .6 ? 0 : RI(0, 6)];
      compOf(G, c.id)[comp].w = 1.5; c.dnf = COMP[comp].n + ' failure';
      log(R, `${d.n} retires - ${COMP[comp].n.toLowerCase()} failure`, 'dnf', c.mine); if (c.mine) ev.push('mine'); if (Math.random() < .25) crashed = true; return;
    }
    if (!scOn) {
      const pe = .0016 * (1 + (90 - d.cons) / 10) * (c.mode === 'P' ? 1.6 : 1) * (1 + 3 * R.wet) * (cold ? 1.5 : 1);
      if (Math.random() < pe) {
        const r = Math.random();
        if (r < .4) { c.flat = true; c.new += R_(.6, 1.5); log(R, `${DN(G, c.id)} locks up - flat-spotted tyre`, 'err', c.mine); }
        else if (r < .8) { c.new += R_(2, 6); log(R, `${DN(G, c.id)} runs wide and loses time`, 'err', c.mine); }
        else { c.new += R_(8, 15); log(R, `${DN(G, c.id)} spins!`, 'err', c.mine); if (c.mine) ev.push('mine'); }
      }
      if (Math.random() < .004 * (c.mode === 'P' ? 2 : 1) * (1 + (85 - d.cons) / 20)) {
        c.tl++; if (c.tl === 3) log(R, `Black and white flag for ${DN(G, c.id)} - track limits`, 'pen', c.mine);
        if (c.tl === 4 || c.tl === 7) { c.pen += 5; log(R, `5s penalty for ${DN(G, c.id)} - track limits`, 'pen', c.mine); }
      }
    }
  });
  // energy and tyre temperatures
  run.forEach(c => {
    if (c.dnf) return;
    const T = TYRES[c.ty]; const mid = (T.win[0] + T.win[1]) / 2;
    let target = mid + (R.temp - 35) * .6 + { P: 6, N: 0, C: -5 }[c.mode] + (c.dirty ? 5 : 0) - (isWetTy(c.ty) ? 0 : R.wet * 30) + (isWetTy(c.ty) ? (.5 - R.wet) * 25 : 0);
    if (scOn) target -= 22;
    c.temp += (target - c.temp) * .45 + gauss() * 1.2;
    if (!isWetTy(c.ty) && c.ty !== 'H' && c.temp < T.win[0] - 4 && c.gr === 0 && c.age < 8 && Math.random() < .12) { c.gr = RI(3, 6); if (c.mine) log(R, `${DN(G, c.id)}: front-left graining`, 'radio', true); }
    else if (c.gr > 0) c.gr--;
    if (!c.bl && c.temp > T.win[1] + 8 && Math.random() < .1) { c.bl = true; if (c.mine) log(R, `${DN(G, c.id)}: blistering on the rears!`, 'radio', true); }
    if (!scOn) c.soc = clamp(c.soc + { K: -25, B: 4, H: 22 }[c.em] + (c.om ? 6 : 0), 0, 100); else c.soc = clamp(c.soc + 15, 0, 100);
    if (c.soc === 0 && c.mine && !c.warned.e) { c.warned.e = 1; log(R, `${DN(G, c.id)}: battery empty - we are clipping`, 'radio', true); }
    if (c.soc > 20) c.warned.e = 0;
    c.stint.push(+c.last.toFixed(3)); if (c.stint.length > 25) c.stint.shift();
  });
  run.forEach(c => { if (!c.dnf) c.tot = c.new; c.att = null; c.def = null; });
  // safety car, VSC, red flag
  if (scOn) {
    const s = R.cars.filter(c => !c.dnf).sort((a, b) => a.tot - b.tot);
    if (R.scT === 'SC') for (let i = 1; i < s.length; i++) { const g = s[i].tot - s[i - 1].tot; s[i].tot = s[i - 1].tot + Math.max(.4, g * .35); }
    R.sc--; if (R.sc === 0) log(R, R.scT === 'SC' ? 'Safety car in this lap - racing resumes!' : 'VSC ending - green flag', 'sc');
  } else if (L < R.laps - 1) {
    if (big || (R.wet > .97 && Math.random() < .3)) redFlag(G, R, ev);
    else if (crashed) { const r = Math.random(); if (r < .55) { R.sc = RI(3, 5); R.scT = 'SC'; log(R, 'SAFETY CAR deployed', 'sc'); ev.push('sc'); } else if (r < .85) { R.sc = RI(2, 3); R.scT = 'VSC'; log(R, 'Virtual safety car', 'sc'); ev.push('sc'); } }
    else if (Math.random() < tr.sc * .0022) { R.sc = RI(2, 4); R.scT = Math.random() < .5 ? 'SC' : 'VSC'; log(R, `${R.scT === 'SC' ? 'SAFETY CAR' : 'Virtual safety car'} - debris on track`, 'sc'); ev.push('sc'); }
  }
  // AI driving modes and engineer radio for manual cars
  const rem = R.laps - L;
  R.cars.forEach(c => {
    if (c.dnf) return;
    if (!c.mine || c.auto) c.mode = rem < 8 && c.wear < .85 && Math.random() < .5 ? 'P' : (c.wear > .9 && rem > 5 ? 'C' : 'N');
    if (c.mine && !c.auto) {
      const dn = DN(G, c.id); const life = tyreLife(G, R, c, c.ty);
      if (!isWetTy(c.ty) && c.wear + rem / life > 1.05) {
        if (c.wear > .7 && !c.warned.a) { c.warned.a = 1; log(R, `${dn}: ${Math.max(0, Math.round(100 - c.wear * 100))}% tyre life left - box window open. Suggest ${TYRES[dryChoice(G, R, c, rem)].n}`, 'radio', true); ev.push('radio'); }
        if (c.wear > 1 && !c.warned.b) { c.warned.b = 1; log(R, `${dn}: "These tyres are gone!" - box now`, 'radio', true); ev.push('radio'); }
      }
      if (!isWetTy(c.ty) && R.wet > .35 && !c.warned.w) { c.warned.w = 1; log(R, `${dn}: "It's soaking out here, I need inters!"`, 'radio', true); ev.push('radio'); }
      if (isWetTy(c.ty) && R.wet < .2 && !c.warned.d) { c.warned.d = 1; log(R, `${dn}: "Track is drying - slicks?"`, 'radio', true); ev.push('radio'); }
      if (R.kind === 'R' && !R.everWet && rem === 10 && Object.keys(c.used).filter(k => !isWetTy(k)).length < 2) { log(R, `${dn}: you still need a second dry compound or you will be disqualified!`, 'radio', true); ev.push('radio'); }
      if (c.dmg && !c.warned.f) { c.warned.f = 1; log(R, `${dn}: front wing damage - losing time in the corners. Box for a new nose?`, 'radio', true); ev.push('radio'); }
    }
  });
  if (ev.includes('sc')) R.cars.forEach(c => { if (c.mine && !c.auto && !c.dnf) log(R, `${DN(G, c.id)}: safety car - cheap pit stop available`, 'radio', true); });
  sortCars(R);
  if (L >= R.laps) finishRace(G, R);
  return ev;
}
function contact(G, R, a, b, ev) {
  const r = Math.random(); const da = G.drivers[a.id], db = G.drivers[b.id]; const m = a.mine || b.mine;
  if (r < .35) { b.pen += b.att === 'lunge' ? 10 : 5; b.dmg = 1; log(R, `Contact! ${surname(db.n)} hits ${surname(da.n)} - ${b.att === 'lunge' ? 10 : 5}s penalty and front wing damage`, 'pen', m); }
  else if (r < .65) { a.punct = true; log(R, `Contact! ${surname(da.n)} has a puncture after a hit from ${surname(db.n)}`, 'inc', m); }
  else if (r < .85) { b.dmg = 1; a.new += R_(1, 3); log(R, `Wheel-to-wheel contact between ${surname(db.n)} and ${surname(da.n)} - damage for ${surname(db.n)}`, 'inc', m); }
  else { a.dnf = 'Collision'; log(R, `${surname(da.n)} OUT after contact with ${surname(db.n)}`, 'dnf', a.mine); crashBill(G, null, a.id, R_(.8, 2.5), 'collision'); ev.push('crash'); if (Math.random() < .3) { R.sc = RI(3, 5); R.scT = 'SC'; log(R, 'SAFETY CAR deployed', 'sc'); ev.push('sc'); } }
  if (m) ev.push('mine');
}
function redFlag(G, R, ev) {
  log(R, 'RED FLAG - the race is suspended. Free tyre change for everyone.', 'sc'); ev.push('sc'); ev.push('red');
  const s = R.cars.filter(c => !c.dnf).sort((a, b) => a.tot - b.tot); const lead = s[0].tot;
  const rem = R.laps - R.lap;
  s.forEach((c, i) => {
    c.tot = lead + i * .4; const comp = R.wet > .3 ? (R.wet > .75 ? 'W' : 'I') : dryChoice(G, R, c, rem);
    const set = bestSet(G.wk.sets[c.id], comp); if (set) { set.u = 1; c.set = set; c.ty = set.c; c.wear = set.w; c.used[c.ty] = 1; }
    c.w0 = c.wear; c.age = 0; c.temp = 75; c.gr = 0; c.bl = false; c.flat = false; c.dmg = 0; c.punct = false; c.stint = [];
  });
  R.sc = 1; R.scT = 'SC';
}
function sortCars(R) {
  R.cars.sort((a, b) => { if (!!a.dnf !== !!b.dnf) return a.dnf ? 1 : -1; return a.tot - b.tot; });
  const lead = R.cars[0]; R.cars.forEach((c, i) => { c.pos = i + 1; c.gap = c.tot - lead.tot; c.int = i ? c.tot - R.cars[i - 1].tot : 0; });
}
function finishRace(G, R) {
  R.done = true;
  R.cars.forEach(c => { if (c.set) c.set.w = Math.min(.95, Math.max(c.set.w, c.wear)); });
  R.cars.forEach(c => {
    if (c.dnf) return; c.tot += c.pen;
    if (R.kind === 'R' && !R.everWet && Object.keys(c.used).filter(k => !isWetTy(k)).length < 2) { c.dnf = 'DSQ (one compound)'; log(R, `${G.drivers[c.id].n} disqualified - only used one dry compound`, 'pen', c.mine); }
  });
  sortCars(R);
  let fl = null; R.cars.forEach(c => { if (!c.dnf && (!fl || c.best < fl.best)) fl = c; }); R.fl = fl && fl.id;
  log(R, `CHEQUERED FLAG - ${G.drivers[R.cars[0].id].n} wins!`, 'fin');
}
// run the rest of the weekend with default calls: practice plans, normal quali, engineer strategy
function simWeekend(G) {
  const W = G.wk || startWeekend(G);
  while (!W.pracDone) runPractice(G, W);
  const run = kind => { myDrivers(G).forEach(id => W.auto[id] = true); const R = newRace(G, W, kind); simRaceFast(G, R); applyResult(G, W, R); return R; };
  if (W.sprint && !W.res.S) { if (!W.sgrid) for (let q = W.qkind === 'SQ' && W.qs ? W.qs.seg + 1 : 1; q <= 3; q++) runQuali(G, W, 'SQ', q); run('S'); }
  if (!W.res.R) { if (!W.grid) for (let q = W.qkind === 'Q' && W.qs ? W.qs.seg + 1 : 1; q <= 3; q++) runQuali(G, W, 'Q', q); run('R'); }
  W.step = 'rres'; return W;
}
function simRaceFast(G, R) { let n = 0; while (!R.done && n++ < 400) raceLap(G, R); }
function teamOrder(G, R) {
  const s = R.cars.filter(c => !c.dnf);
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1], b = s[i];
    if (a.mine && b.mine) { const t = a.tot; a.tot = b.tot + .3; b.tot = t; G.drivers[a.id].mor = clamp(G.drivers[a.id].mor - 10, 10, 100); log(R, `Team orders: ${DN(G, a.id)} lets ${DN(G, b.id)} through. He is not happy.`, 'radio', true); sortCars(R); return true; }
  }
  return false;
}

// ================= results & post-race =================
function applyResult(G, W, R) {
  const pts = R.kind === 'S' ? SPTS : PTS; const order = R.cars.filter(c => !c.dnf).map(c => c.id); const out = R.cars.filter(c => c.dnf).map(c => c.id);
  const rec = { kind: R.kind, order, out, dnf: {}, grid: {}, pts: {}, fl: R.fl, wet: R.everWet };
  R.cars.forEach(c => { rec.grid[c.id] = c.grid; if (c.dnf) rec.dnf[c.id] = c.dnf; });
  order.forEach((id, i) => {
    const p = pts[i] || 0; const d = G.drivers[id]; rec.pts[id] = p; G.ds[id] = (G.ds[id] || 0) + p; G.cs[d.team] += p; d.st.pts += p;
    if (R.kind === 'R') { if (i === 0) { G.dw[id] = (G.dw[id] || 0) + 1; G.cw[d.team]++; d.st.wins++; } if (i < 3) d.st.pod++; }
    if (d.team === G.me) G.stats.pts += p;
  });
  if (R.kind === 'R') R.cars.forEach(c => G.drivers[c.id].st.starts++);
  R.cars.forEach(c => {
    const s = ss(G, c.id); s.team = c.tm; s.pts += rec.pts[c.id] || 0; const p = order.indexOf(c.id) + 1;
    if (R.kind === 'R') { s.starts++; if (c.dnf) s.dnf++; else { s.fin++; s.sum += p; s.best = Math.min(s.best, p); if (p === 1) s.wins++; if (p <= 3) s.pod++; } }
    else if (p === 1) s.spw++;
  });
  if (R.kind === 'R' && R.fl) { ss(G, R.fl).fl++; G.drivers[R.fl].st.fl = (G.drivers[R.fl].st.fl || 0) + 1; }
  W.res[R.kind] = rec;
  if (!G.res[W.round]) G.res[W.round] = {}; G.res[W.round][R.kind] = rec;
  return rec;
}
function achieve(G, key, txt, out) { if (!G.ach[key]) { G.ach[key] = { y: G.year, r: G.round, txt }; out.push(txt); news(G, `Achievement: ${txt}`, 'ach'); } }
const ACH = { pts: 'First points', pod: 'First podium', win: 'First win', pole: 'First pole position', dbl: 'Both cars in the points', onetwo: 'One-two finish', rain: 'Won in the wet', rocket: 'Won from P10 or lower', grand: 'Pole and win', sprint: 'Sprint win', monaco: 'Won in Monaco', ten: '10 podiums', wdc: 'Drivers\' champion', wcc: 'Constructors\' champion', sign: 'Signed a world champion', survive: 'Survived a full season', penalty: 'Won after taking a grid penalty' };
function postRace(G, W) {
  const me = G.me, T = G.teams[me], rec = W.res.R, out = []; const sum = { ach: out, money: [], msgs: [] };
  const mine = rec.order.filter(id => G.drivers[id].team === me); const myPos = mine.map(id => rec.order.indexOf(id) + 1);
  let racePts = 0; myDrivers(G).forEach(id => racePts += (rec.pts[id] || 0) + (W.res.S && W.res.S.pts[id] || 0));
  G.stats.starts++;
  if (racePts > 0) achieve(G, 'pts', ACH.pts, out);
  if (myPos.some(p => p <= 3)) achieve(G, 'pod', ACH.pod, out);
  myPos.forEach(p => { if (p <= 3) { G.stats.pod++; G.season.pod++; } });
  if (G.stats.pod >= 10) achieve(G, 'ten', ACH.ten, out);
  if (myPos.includes(1)) {
    G.stats.wins++; G.season.wins++; achieve(G, 'win', ACH.win, out);
    const wid = rec.order[0]; if (rec.grid[wid] >= 10) achieve(G, 'rocket', ACH.rocket, out); if (rec.grid[wid] === 1 && W.pole === wid) achieve(G, 'grand', ACH.grand, out);
    if (rec.wet) achieve(G, 'rain', ACH.rain, out); if (W.tr.cc === 'MON') achieve(G, 'monaco', ACH.monaco, out);
    if (W.gridPen[wid]) achieve(G, 'penalty', ACH.penalty, out);
  }
  if (myPos.length === 2 && myPos.every(p => p <= 10)) achieve(G, 'dbl', ACH.dbl, out);
  if (myPos.includes(1) && myPos.includes(2)) { G.stats.onetwo++; achieve(G, 'onetwo', ACH.onetwo, out); }
  if (W.pole && G.drivers[W.pole].team === me) achieve(G, 'pole', ACH.pole, out);
  if (W.res.S && G.drivers[W.res.S.order[0]] && G.drivers[W.res.S.order[0]].team === me) achieve(G, 'sprint', ACH.sprint, out);
  G.season.dnf += Object.keys(rec.dnf).filter(id => G.drivers[id].team === me).length;
  // money
  const spon = +((0.3 + T.rep * .025) * (G.legends ? 1.6 : 1)).toFixed(1); T.cash += spon; sum.money.push(['Sponsor income', spon]);
  const sal = +(myDrivers(G).reduce((s, id) => s + G.drivers[id].sal, 0) / NR(G)).toFixed(1); T.cash -= sal; sum.money.push(['Driver salaries', -sal]);
  T.cash -= 1.2; sum.money.push(['Operations and travel', -1.2]);
  const stf = +(Object.values(G.staff).filter(x => x.team === me).reduce((a, x) => a + x.sal, 0) / NR(G)).toFixed(2); if (stf) { T.cash -= stf; sum.money.push(['Senior staff salaries', -stf]); }
  if (T.puFee) { const f = +(T.puFee / NR(G)).toFixed(2); T.cash -= f; sum.money.push([`${G.pu[T.pu].n} power unit lease`, -f]); }
  if (G.academy.length) { const a = +(G.academy.reduce((x, id) => x + (G.drivers[id] && G.drivers[id].pros ? .1 : .3), 0) / NR(G)).toFixed(2); T.cash -= a; sum.money.push(['Driver academy', -a]); }
  if (W.crashCost) sum.money.push(['Crash damage (also counts against the cost cap)', -+W.crashCost.toFixed(1)]);
  if (G.obj) { const ok = checkObj(G, G.obj, W); sum.obj = { txt: G.obj.txt, ok, bonus: G.obj.bonus }; if (ok) { T.cash += G.obj.bonus; sum.money.push(['Sponsor bonus', G.obj.bonus]); T.rep = Math.min(100, T.rep + .5); } }
  // board confidence
  const exp = EXPPPR[T.exp - 1]; const cp = csOrder(G).indexOf(me) + 1;
  const delta = clamp((racePts - exp) / Math.max(exp, 2) * 2, -2.5, 4) + (cp <= T.exp ? 1 : -.8) + (T.cash < 0 ? -3 : 0) + (G.devLeft < -3 ? -1 : 0);
  G.conf = clamp(G.conf + delta, 0, 100); sum.conf = delta;
  // morale
  myDrivers(G).forEach(id => {
    const d = G.drivers[id]; const p = rec.order.indexOf(id); const tm = myDrivers(G).find(x => x !== id); const tp = tm ? rec.order.indexOf(tm) : -1;
    let m = p < 0 ? -4 : (p < 3 ? 6 : p < 10 ? 2 : -1); if (tp >= 0 && p >= 0 && p < tp) m += 2; d.mor = clamp(d.mor + m, 10, 100);
  });
  Object.values(G.drivers).forEach(d => { if (d.team && d.team !== me) { const p = rec.order.indexOf(d.id); d.mor = clamp(d.mor + (p < 0 ? -3 : p < 5 ? 3 : p < 10 ? 1 : -1), 20, 100); } });
  wearComponents(G, W);
  // development
  sum.dev = progressProjects(G);
  developAll(G);
  if (!G.legends) sum.jr = juniorRound(G, W.round);
  aiNews(G, W, rec);
  G.media = makeMedia(G, W, rec);
  (G.prog = G.prog || []).push({ d: Object.fromEntries(dsOrder(G).slice(0, 10).map(id => [id, G.ds[id]])), c: Object.assign({}, G.cs) });
  G.round++; G.wk = null; G.race = null; G.tick = (G.tick || 0) + 1;
  settleStaff(G); progressBuilds(G); eventsAfterRace(G);
  if (G.conf <= 0 && G.round >= 8 && !G.sacked) { G.sacked = true; news(G, `The board has lost all confidence. You have been dismissed by ${T.name}.`, 'bad'); }
  if (G.round < NR(G)) G.obj = makeObjective(G); else G.obj = null;
  if (G.round === SUMR(G) + 1) { aiExtend(G); summerRedBull(G); news(G, 'Summer break: the driver market is open. Contracts you sign now start next season.', 'mkt'); }
  COMP_KEYS.forEach(k => myDrivers(G).forEach(id => { const c = compOf(G, id)[k]; if (c.w >= 1.4) news(G, `${G.drivers[id].n} needs a new ${COMP[k].n.toLowerCase()} for the next race.`, 'bad'); }));
  G.lastSum = sum;
  return sum;
}
function aiNews(G, W, rec) {
  const w = G.drivers[rec.order[0]]; news(G, `${W.tr.n} GP: ${w.n} wins for ${tname(G, w.team)}${G.dw[w.id] === 1 ? ' - a first win this season' : ''}.`);
  const pens = Object.keys(W.gridPen).filter(id => W.gridPen[id]); if (pens.length) news(G, `Grid penalties in ${W.tr.n}: ${pens.map(id => `${surname(G.drivers[id].n)} (${W.gridPen[id] > 15 ? 'back of grid' : W.gridPen[id] + ' places'})`).join(', ')}.`);
  const dn = Object.keys(rec.dnf).filter(id => /failure/.test(rec.dnf[id]));
  if (dn.length >= 3) news(G, `Reliability headaches: ${dn.length} mechanical retirements in ${W.tr.n}.`);
}
// ---------- sponsor objectives ----------
function makeObjective(G) {
  const rank = carRank(G).indexOf(G.me) + 1; const tr = CAL(G)[G.round];
  const opts = [];
  const tp = Math.min(20, Math.max(1, rank * 2 - 1 + RI(-1, 1)));
  opts.push({ k: 'top', n: tp, txt: `Finish P${tp} or better with either car` });
  if (rank <= 8) opts.push({ k: 'both', n: Math.min(10, rank * 2 + 2), txt: `Both cars finish P${Math.min(10, rank * 2 + 2)} or better` });
  const rivals = carRank(G).filter(t => t !== G.me); const ri = carRank(G).indexOf(G.me); const rv = rivals[clamp(ri - 1 + RI(0, 1), 0, rivals.length - 1)];
  opts.push({ k: 'beat', t: rv, txt: `Beat both ${G.teams[rv].name} cars with your lead driver` });
  opts.push({ k: 'gain', n: 4, txt: 'Gain 4+ places from the grid with either car' });
  if (rank > 4) opts.push({ k: 'pts', n: 1, txt: 'Score at least 1 point this weekend' });
  opts.push({ k: 'fin', txt: 'Both cars see the chequered flag' });
  const o = pick(opts); o.bonus = +(1 + Math.random() * 2.5 + (11 - rank) * .1).toFixed(1); o.where = tr.n; return o;
}
function checkObj(G, o, W) {
  const rec = W.res.R; const mine = myDrivers(G); const pos = id => { const i = rec.order.indexOf(id); return i < 0 ? 99 : i + 1; };
  if (o.k === 'top') return mine.some(id => pos(id) <= o.n);
  if (o.k === 'both') return mine.every(id => pos(id) <= o.n);
  if (o.k === 'beat') { const best = Math.min(...mine.map(pos)); return best < 99 && G.teams[o.t].d.every(id => pos(id) > best); }
  if (o.k === 'gain') return mine.some(id => pos(id) < 99 && rec.grid[id] - pos(id) >= o.n);
  if (o.k === 'pts') { let p = 0; mine.forEach(id => p += (rec.pts[id] || 0) + (W.res.S && W.res.S.pts[id] || 0)); return p >= o.n; }
  if (o.k === 'fin') return mine.every(id => pos(id) < 99);
  return false;
}
// ---------- media ----------
function makeMedia(G, W, rec) {
  if (Math.random() < .35) return null;
  const ds = myDrivers(G).map(id => G.drivers[id]); if (ds.length < 2) return null;
  const pos = id => { const i = rec.order.indexOf(id); return i < 0 ? 99 : i + 1; };
  const [a, b] = pos(ds[0].id) <= pos(ds[1].id) ? ds : [ds[1], ds[0]];
  const star = Object.values(G.drivers).filter(d => d.team && d.team !== G.me && drvRating(d) >= 88).sort(() => Math.random() - .5)[0];
  const T = [
    { q: `${surname(b.n)} finished behind ${surname(a.n)} again. Is he under pressure for his seat?`, o: [{ t: 'He has my full support', e: { [b.id]: 8, [a.id]: -2 } }, { t: 'Results matter in this sport', e: { [b.id]: -8, conf: 3 } }, { t: 'Ask me at the end of the season', e: { [b.id]: -3 } }] },
    { q: `Fans are saying ${surname(a.n)} is carrying this team. Agree?`, o: [{ t: 'He is a superstar, simple as that', e: { [a.id]: 8, [b.id]: -6 } }, { t: 'We win and lose as a team', e: { [a.id]: -2, [b.id]: 3, conf: 1 } }, { t: 'Both drivers are delivering', e: { [a.id]: 1, [b.id]: 2 } }] },
    { q: 'Is the car good enough for your targets this year?', o: [{ t: 'Upgrades are coming - we will fight', e: { conf: 3, rep: 1, all: 2 } }, { t: 'We have work to do at the factory', e: { conf: -2, all: -1 } }, { t: 'Our targets have not changed', e: { conf: 1 } }] },
    star ? { q: `Rumours say you have spoken to ${star.n}. True?`, o: [{ t: 'Every top team talks to top drivers', e: { all: -6, rep: 2 } }, { t: 'I am happy with my line-up', e: { all: 5 } }, { t: 'No comment', e: { all: -2 } }] } : null,
    { q: 'A rival principal called your car "a copy" of theirs. Response?', o: [{ t: 'They should focus on their own car', e: { rep: 2, all: 2 } }, { t: 'Flattered they are watching us', e: { rep: 1 } }, { t: 'We will let the FIA decide', e: { conf: -1 } }] },
    { q: 'Your sponsors want more TV time. Will you change the driver schedule?', o: [{ t: 'Yes, partners matter', e: { cash: 2, all: -3 } }, { t: 'No, racing comes first', e: { all: 3, rep: -1 } }, { t: 'We will find a balance', e: { cash: 1, all: -1 } }] },
    W.crashCost > 1 ? { q: `That weekend cost you $${W.crashCost.toFixed(1)}M in crash damage. Worried about the cost cap?`, o: [{ t: 'It hurts. The drivers know it', e: { all: -4, conf: 2 } }, { t: 'Racing incidents happen', e: { all: 2, conf: -1 } }, { t: 'We have planned for it', e: { conf: 1 } }] } : null
  ].filter(Boolean);
  return pick(T);
}
function answerMedia(G, i) {
  const m = G.media; if (!m) return; const e = m.o[i].e; const T = G.teams[G.me];
  Object.keys(e).forEach(k => {
    const v = e[k];
    if (k === 'conf') G.conf = clamp(G.conf + v, 0, 100); else if (k === 'rep') T.rep = clamp(T.rep + v, 0, 100); else if (k === 'cash') T.cash += v;
    else if (k === 'all') myDrivers(G).forEach(id => G.drivers[id].mor = clamp(G.drivers[id].mor + v, 10, 100));
    else if (G.drivers[k]) G.drivers[k].mor = clamp(G.drivers[k].mor + v, 10, 100);
  });
  G.media = null;
}

// ================= development =================
function devEff(G, tid, area) { const t = G.teams[tid]; const f = area === 'aero' ? t.tun : t.fac; return atr(G, tid) * (.8 + f * .06) * staffMult(G, tid, area === 'aero' ? ['TD', 'AERO'] : ['TD', 'ENG']) * (t.dev || 1); }
function canPU(G) { return G.pu[G.teams[G.me].pu].works === G.me; }
function startProject(G, area, size, next) {
  const S = SIZES[size]; if (G.devLeft < S.cost) return 'Not enough left under the cost cap.';
  if (G.projects.filter(p => p.left > 0).length >= 3) return 'The factory can run 3 projects at once.';
  if (area === 'pu' && !canPU(G)) return 'Only works teams can develop their power unit.';
  if (area === 'aero' && G.tunnel < S.wt) return `Not enough wind tunnel hours left (${G.tunnel} h).`;
  if (G.round >= NR(G)) return 'The season is over.';
  const eff = devEff(G, G.me, area) * (next ? 1.2 : 1); const races = Math.max(1, S.races - (G.teams[G.me].fac >= 5 ? 1 : 0));
  const gain = (S.mu + gauss() * S.sd) * eff;
  G.devLeft -= S.cost; if (area === 'aero') G.tunnel -= S.wt;
  G.projects.push({ area, size, left: races, gain, next: !!next, id: Date.now() + Math.random() });
  G.capLog.unshift({ y: G.year, r: G.round, why: `${S.n} (${AREAS[area]}${next ? ', next year' : ''})`, cost: S.cost });
  return null;
}
function applyGain(obj, key, g) { const x = obj[key]; const room = clamp((100 - x) / 8, .15, 1); obj[key] = clamp(x + (g > 0 ? g * room : g), 40, 99.5); }
function progressProjects(G) {
  const out = []; const T = G.teams[G.me];
  G.projects.forEach(p => {
    if (p.left <= 0) return; p.left--;
    if (p.left === 0) {
      if (p.next) { T.next[p.area === 'pu' ? 'aero' : p.area === 'rel' ? 'ch' : p.area] += p.gain; p.done = +p.gain.toFixed(2); p.valid = true; out.push({ area: p.area, size: p.size, gain: p.done, next: true }); news(G, `${SIZES[p.size].n} for next year's car (${AREAS[p.area]}) is banked: ${p.done >= 0 ? '+' : ''}${p.done.toFixed(1)}.`, 'dev'); return; }
      const obj = p.area === 'pu' ? G.pu[T.pu] : T; const key = p.area === 'pu' ? 'r' : p.area; const before = obj[key]; applyGain(obj, key, p.gain);
      p.done = +(obj[key] - before).toFixed(2); p.valid = false; out.push({ area: p.area, size: p.size, gain: p.done });
      if (p.size === 'radical' && p.done > .5 && p.area !== 'pu' && Math.random() < .35) { const rival = carRank(G).filter(t => t !== G.me)[RI(0, 5)]; addEvent(G, { k: 'protest', p: { area: p.area, gain: p.done }, title: 'Protest', text: `${G.teams[rival].name} have protested your new ${AREAS[p.area].toLowerCase()} parts.`, opts: [{ t: 'Fight it at the stewards ($1M, about 60% to win)', k: 'fight' }, { t: 'Modify the parts (lose half the gain)', k: 'modify' }] }); }
      news(G, `${SIZES[p.size].n} (${AREAS[p.area]}) arrives: ${p.done >= 0 ? '+' : ''}${p.done.toFixed(1)} rating${p.done < 0 ? ' - the parts did not correlate with the wind tunnel' : ''}. Run an aero test in practice to validate it.`, p.done < 0 ? 'bad' : 'dev');
    }
  });
  G.projects = G.projects.slice(-14);
  return out;
}
// every team develops a little each race; focus splits effort between this car and next year's
function aiFocus(G) {
  const order = csOrder(G); const n = NR(G);
  Object.values(G.teams).forEach(t => {
    if (t.id === G.me) { t.focus = G.focus; return; }
    const pos = order.indexOf(t.id) + 1; const prog = G.round / n;
    const toMajor = G.legends ? 9 : nextMajor(G.year) - G.year;
    t.focus = clamp((prog - .35) * 1.2 + (pos > 3 ? .15 : 0) + (pos > 6 ? .1 : 0) + (toMajor === 1 ? .35 : toMajor === 2 ? .1 : 0), 0, .95);
  });
}
function developAll(G) {
  Object.values(G.teams).forEach(t => {
    const mine = t.id === G.me; const base = .09 * (t.budget || 45) / 45 * Math.max(.6, 1 - (t.capHit || 0) / 40);
    ['aero', 'ch'].forEach(a => {
      const g = base * R_(0, 2) * devEff(G, t.id, a);
      applyGain(t, a, g * (1 - t.focus)); t.next[a] += g * t.focus * 1.25;
    });
    if (!mine) t.rel = clamp(t.rel + R_(0, .3), 50, 98);
  });
  Object.values(G.pu).forEach(p => applyGain(p, 'r', .03 * R_(0, 2)));
}


// ================= driver market =================
const askSal = d => +Math.max(.5, 1 + Math.max(0, drvRating(d) - 76) ** 2 * .12).toFixed(1);
function seatsNext(G, tid) { if (G.phase === 'off') return G.teams[tid].d.slice(); return Object.values(G.drivers).filter(d => (d.next && d.next.team === tid) || (!d.next && d.team === tid && d.yrs > 1 && !d.leaving)).map(d => d.id); }
function marketOpen(G) { return G.round > SUMR(G) || G.phase === 'off'; }
function interest(G, d, sal, yrs) {
  const me = G.me; const myO = carOvr(G, me); const theirO = d.team ? carOvr(G, d.team) : 76;
  const rank = carRank(G).indexOf(me) + 1;
  let v = 50 + (myO - theirO) * 4 + (sal / askSal(d) - 1) * 70;
  if (!d.team) v += 20;
  if (d.ser) v += 15; // juniors jump at an F1 seat
  if (G.academy.includes(d.id)) v += 10;
  if (d.team === me) v += 10 + (d.mor - 60) * .6;
  if (drvRating(d) >= 88 && rank > 5) v -= 25;
  if (d.age >= 33 && yrs >= 2) v += 5;
  if (d.age <= 24 && yrs >= 3) v -= 5;
  if (d.next) v -= 30;
  return Math.round(clamp(v, 3, 95));
}
function buyout(G, d) { if (!d.team || d.team === G.me) return 0; const left = G.phase === 'off' ? d.yrs : d.yrs - 1; if (left <= 0) return 0; return +(d.sal * left * .6).toFixed(1); }
function offer(G, id, sal, yrs) {
  const d = G.drivers[id]; const me = G.me; const T = G.teams[me];
  if (!marketOpen(G)) return { ok: false, msg: `The driver market opens after round ${SUMR(G) + 1}.` };
  if (d.refused === G.round + ':' + G.year) return { ok: false, msg: `${d.n} will not talk again until after the next race.` };
  if (d.next) return { ok: false, msg: `${d.n} has already signed for ${tname(G, d.next.team)} next season.` };
  if (!eligible(G, d)) return { ok: false, msg: `${d.n} doesn't have a super licence yet: ${slp(G, d)} of the 40 points needed.` };
  const seats = seatsNext(G, me).filter(x => x !== id); if (seats.length >= 2) return { ok: false, msg: 'You already have two drivers signed for next season. Release one first.' };
  const bo = buyout(G, d); if (T.cash < bo) return { ok: false, msg: `You need $${bo}M cash for the buyout.` };
  const ch = interest(G, d, sal, yrs);
  if (Math.random() * 100 < ch) {
    T.cash -= bo;
    if (d.team === me && G.phase !== 'off') { d.yrs = yrs + 1; d.next = { team: me, sal, yrs }; d.mor = clamp(d.mor + 8, 10, 100); }
    else d.next = { team: me, sal, yrs };
    if (G.phase === 'off') applyNext(G, d);
    if (d.st.titles > 0 && d.team !== me) achieve(G, 'sign', ACH.sign, []);
    news(G, `${d.n} signs for ${G.teams[me].name}: ${yrs} year${yrs > 1 ? 's' : ''} at $${sal}M a season${bo ? ` (buyout $${bo}M)` : ''}.`, 'mkt');
    if (d.team && d.team !== me && G.phase !== 'off') news(G, `${d.n} will leave ${tname(G, d.team)} at the end of the season.`, 'mkt');
    return { ok: true, msg: `${d.n} accepts!` };
  }
  d.refused = G.round + ':' + G.year; if (d.team === me) d.mor = clamp(d.mor - 5, 10, 100);
  return { ok: false, msg: `${d.n} turns down your offer.` };
}
function applyNext(G, d) {
  if (d.team && G.teams[d.team]) G.teams[d.team].d = G.teams[d.team].d.filter(x => x !== d.id);
  if (d.ser) leaveJunior(G, d);
  d.team = d.next.team; d.sal = d.next.sal; d.yrs = d.next.yrs; d.next = null; d.leaving = false;
  if (!G.teams[d.team].d.includes(d.id)) G.teams[d.team].d.push(d.id);
  G.comp[d.id] = newComp(); G.academy = G.academy.filter(x => x !== d.id);
}
function release(G, id) {
  const d = G.drivers[id]; const T = G.teams[G.me];
  if (G.phase === 'off') { const cost = +(d.sal * Math.max(0, d.yrs) * .5).toFixed(1); T.cash -= cost; T.d = T.d.filter(x => x !== id); d.team = null; d.yrs = 0; news(G, `${d.n} released${cost ? ` ($${cost}M paid off)` : ''}.`, 'mkt'); return null; }
  if (d.next && d.next.team === G.me && d.team !== G.me) { d.next = null; news(G, `Deal with ${d.n} cancelled.`, 'mkt'); return null; }
  const cost = +(d.sal * Math.max(0, d.yrs - 1) * .5).toFixed(1); T.cash -= cost; d.leaving = true; d.next = null; d.mor = clamp(d.mor - 20, 10, 100);
  news(G, `${d.n} will leave at the end of the season${cost ? ` ($${cost}M settlement)` : ''}.`, 'mkt'); return null;
}
function aiExtend(G) {
  Object.values(G.drivers).forEach(d => {
    if (!d.team || d.team === G.me || d.yrs !== 1 || d.next) return;
    if (drvRating(d) >= 80 && d.age < 39 && Math.random() < .6) { d.yrs += RI(1, 3); d.sal = Math.max(d.sal, askSal(d) * .9); news(G, `${d.n} extends with ${tname(G, d.team)}.`, 'mkt'); }
  });
}
// academy: juniors you back. They can drive FP1 (rookie outings) and like your offers more
function toggleAcademy(G, id) {
  const i = G.academy.indexOf(id);
  if (i >= 0) { G.academy.splice(i, 1); return null; }
  if (G.academy.length >= 4) return 'Your academy is full (4 drivers).';
  const d = G.drivers[id]; if (d.team) return 'He already races in F1.';
  G.academy.push(id); news(G, `${d.n} joins the ${G.teams[G.me].name} driver academy.`, 'mkt'); return null;
}

// ================= season end / off-season =================
function seasonEnd(G) {
  const me = G.me, T = G.teams[me];
  // cost cap check
  let breach = null;
  const capOver = (T.budget - G.devLeft) - COST_CAP;
  if (capOver > 0) {
    const over = capOver; const pct = over / CAP_TOTAL * 100;
    if (pct <= 5) { const fine = +(over * 1.5).toFixed(1); T.cash -= fine; T.atrCut = .1; breach = `Minor cost cap breach ($${over.toFixed(1)}M over): $${fine}M fine and 10% less wind tunnel time next year.`; }
    else { const ded = Math.round(over * 3); G.cs[me] = Math.max(0, G.cs[me] - ded); T.atrCut = .2; breach = `Major cost cap breach ($${over.toFixed(1)}M over): ${ded} constructors' points deducted and 20% less wind tunnel time next year.`; }
    news(G, breach, 'bad');
  }
  if (!G.legends && G.rookieFP < 4) { const miss = 4 - G.rookieFP; T.cash -= miss; news(G, `Rookie FP1 requirement missed by ${miss} session${miss > 1 ? 's' : ''}: $${miss}M fine.`, 'bad'); }
  const cso = csOrder(G), dso = dsOrder(G); const pos = cso.indexOf(me) + 1;
  const champ = dso[0], cchamp = cso[0];
  G.drivers[champ].st.titles++;
  Object.keys(G.ss || {}).forEach(id => {
    const d = G.drivers[id], s = G.ss[id]; if (!d || !s.starts) return;
    (d.hist = d.hist || []).push({ y: G.year, team: s.team, pos: dso.indexOf(id) + 1, pts: G.ds[id] || 0, starts: s.starts, wins: s.wins, pod: s.pod, poles: s.poles, fl: s.fl, dnf: s.dnf, best: s.best < 99 ? s.best : null, avg: s.fin ? +(s.sum / s.fin).toFixed(1) : null, champ: id === champ ? 1 : 0, q: s.qw + '-' + s.ql });
  });
  const S = { year: G.year, team: me, pos, pts: G.cs[me], wins: G.season.wins, pod: G.season.pod, poles: G.season.poles, crash: +G.season.crash.toFixed(1), champ, champT: G.drivers[champ].team, cchamp, target: T.exp, dso: dso.slice(0, 10), cso: cso.slice(), breach };
  const prize = PRIZE[pos - 1]; T.cash += prize; S.prize = prize;
  const out = [];
  if (G.drivers[champ].team === me) { G.titles.wdc++; achieve(G, 'wdc', ACH.wdc, out); }
  if (cchamp === me) { G.titles.wcc++; achieve(G, 'wcc', ACH.wcc, out); }
  achieve(G, 'survive', ACH.survive, out);
  const diff = T.exp - pos; G.conf = clamp(G.conf + diff * 6 + (diff >= 0 ? 10 : 0), 0, 100);
  repSeasonEnd(G, pos);
  if (T.sponsorRisk && pos > T.exp + 2) { T.rep = clamp(T.rep - 8, 20, 100); news(G, 'Your title sponsor walks away. Sponsor income drops next season.', 'bad'); } T.sponsorRisk = 0;
  myDrivers(G).forEach(id => { const d = G.drivers[id]; if (d.wantsOut && d.yrs > 1 && Math.random() < .5) { d.leaving = true; news(G, `${d.n} pays his way out of his contract.`, 'bad'); } d.wantsOut = 0; d.no1 = 0; });
  S.verdict = diff >= 2 ? 'The board is delighted.' : diff >= 0 ? 'The board is satisfied - target met.' : diff >= -2 ? 'The board is disappointed.' : 'The board is furious.';
  if (G.conf < 15 && pos > T.exp + 1) { G.sacked = true; S.verdict = 'The board has dismissed you.'; }
  S.ach = out;
  if (!G.legends) S.jr = juniorSeasonEnd(G);
  staffSeasonEnd(G); tpSeasonEnd(G); G.ult = null; G.events = [];
  G.history.push(S);
  news(G, `${YL(G, G.year)} champions: ${G.drivers[champ].n} (${tname(G, G.drivers[champ].team)}) and ${G.teams[cchamp].name}. ${T.name} finished P${pos}.`);
  G.phase = 'off'; G.offSum = S;
  Object.values(G.drivers).forEach(d => {
    if (d.next) { applyNext(G, d); return; }
    if (!d.team) return;
    d.yrs--; if (d.yrs <= 0 || d.leaving) { G.teams[d.team].d = G.teams[d.team].d.filter(x => x !== d.id); d.team = null; d.yrs = 0; d.leaving = false; }
  });
  if (!G.legends) {
    Object.values(G.drivers).forEach(d => {
      d.age++; const k = ['pace', 'rc', 'tyre', 'wet', 'cons'];
      k.forEach(a => {
        let g = 0; if (d.age <= 21) g = RI(1, 4); else if (d.age <= 24) g = RI(0, 3); else if (d.age <= 29) g = RI(0, 1); else if (d.age >= 34) g = -RI(0, d.age >= 38 ? 2 : 1);
        if (g > 0) d[a] = Math.min(d.pot + (a === 'rc' || a === 'cons' ? 2 : 0), d[a] + g); else d[a] = Math.max(50, d[a] + g);
      });
      d.mor = 65;
      if (!d.team && !d.ser && d.age >= 37 && Math.random() < (d.age - 36) * .22) { d.retired = true; news(G, `${d.n} retires from Formula 1.`); }
      if (!d.team && !d.ser && d.age >= 30 && drvRating(d) < 74 && Math.random() < .5) d.retired = true;
    });
    Object.keys(G.drivers).forEach(id => { const d = G.drivers[id]; if (d.retired && !d.team) { if (d.st.starts) (G.retired = G.retired || []).push({ id, n: d.n, nat: d.nat, st: d.st, hist: d.hist, last: G.year }); delete G.drivers[id]; delete G.ds[id]; delete G.dw[id]; delete G.comp[id]; G.academy = G.academy.filter(x => x !== id); } });
  }
  redBullMoves(G);
  aiFillSeats(G);
  return S;
}
// Racing Bulls is Red Bull's junior team: young drivers only, the best move up, the rest get dropped
function redBullMoves(G) {
  if (G.legends || !G.teams.RB || !G.teams.RBR) return;
  const rb = G.teams.RB, rbr = G.teams.RBR;
  if (G.me !== 'RB') rb.d.slice().forEach(id => { const d = G.drivers[id]; d.rbY = (d.rbY || 0) + 1; if (d.age >= 27 || d.rbY >= 4) { rb.d = rb.d.filter(x => x !== id); d.team = null; d.yrs = 0; news(G, `Red Bull drop ${d.n} from Racing Bulls.`, 'mkt'); } });
  if (G.me === 'RBR' || G.me === 'RB') return;
  const pts = id => (G.ss && G.ss[id] ? G.ss[id].pts : 0);
  const weak = rbr.d.slice().sort((a, b) => pts(a) - pts(b))[0], star = rb.d.slice().sort((a, b) => pts(b) - pts(a))[0];
  if (weak && star && (pts(star) > pts(weak) * 1.15 || drvRating(G.drivers[star]) > drvRating(G.drivers[weak]) + 1)) swapDrivers(G, weak, star, 'season');
}
function summerRedBull(G) {
  if (G.legends || !G.teams.RB || !G.teams.RBR || G.me === 'RBR') return;
  const pts = id => (G.ss && G.ss[id] ? G.ss[id].pts : 0);
  const weak = G.teams.RBR.d.slice().sort((a, b) => pts(a) - pts(b))[0], star = G.teams.RB.d.slice().sort((a, b) => pts(b) - pts(a))[0];
  if (!weak || !star || pts(star) <= pts(weak) * 1.3 + 4) return;
  if (G.me === 'RB') addEvent(G, { k: 'rbcall', up: star, down: weak, title: 'Red Bull call', text: `Red Bull want ${G.drivers[star].n} now. ${G.drivers[weak].n} would come to you in exchange.`, opts: [{ t: 'Agree to the swap', k: 'yes' }, { t: 'Refuse (Red Bull won\'t like it)', k: 'no' }] });
  else if (Math.random() < .5) swapDrivers(G, weak, star, 'mid');
}
function swapDrivers(G, a, b, when) {
  const da = G.drivers[a], db = G.drivers[b]; const ta = da.team, tb = db.team;
  G.teams[ta].d = G.teams[ta].d.map(x => x === a ? b : x); G.teams[tb].d = G.teams[tb].d.map(x => x === b ? a : x);
  da.team = tb; db.team = ta; db.yrs = Math.max(db.yrs, 2); da.mor = clamp(da.mor - 15, 10, 100); db.mor = clamp(db.mor + 12, 10, 100);
  if (tb === 'RB') da.rbY = da.rbY || 0;
  news(G, `${db.n} is promoted to ${G.teams[ta].name}${when === 'mid' ? ' with immediate effect' : ''}. ${da.n} goes the other way to ${G.teams[tb].name}.`, 'mkt');
}
function seatScore(G, tid, d) {
  const rank = carRank(G).indexOf(tid); let v = drvRating(d) + R_(-1.5, 1.5);
  if (d.age <= 23) v += (d.pot - drvRating(d)) * .3;
  if (d.age >= 33) v -= (d.age - 32) * (rank < 4 ? 1 : 2.5);
  if ((G.acad && G.acad[fam(tid)] || []).includes(d.id)) v += 6;
  if (tid === 'RB' && (d.age > 25 || (d.rbY || 0) >= 4 || (d.st.starts > 60 && !(G.acad && (G.acad.RBR || []).includes(d.id))))) return -999;
  if (rank < 4 && drvRating(d) < 84) v -= 8;
  if (d.ser === 'F3') v -= 4;
  return v;
}
function aiFillSeats(G) {
  const order = carRank(G).filter(t => t !== 'RBR'); if (G.teams.RBR) order.unshift('RBR');
  order.forEach(tid => {
    if (tid === G.me) return; const t = G.teams[tid];
    while (t.d.length < 2) {
      let pool = Object.values(G.drivers).filter(d => !d.team && !d.retired && !G.academy.includes(d.id) && !d.pros && eligible(G, d));
      if (tid === 'RBR' && G.me !== 'RB' && G.teams.RB) pool = pool.concat(G.teams.RB.d.map(id => G.drivers[id]));
      const d = pool.map(x => ({ x, v: seatScore(G, tid, x) })).filter(o => o.v > -900).sort((a, b) => b.v - a.v)[0]?.x;
      if (!d) break;
      if (d.team === 'RB') { G.teams.RB.d = G.teams.RB.d.filter(x => x !== d.id); news(G, `${d.n} steps up from Racing Bulls to Red Bull.`, 'mkt'); }
      else if (d.ser) leaveJunior(G, d);
      d.team = tid; d.yrs = d.age >= 33 ? 1 : d.age >= 29 ? RI(1, 2) : RI(1, 3); d.sal = askSal(d); t.d.push(d.id); G.comp[d.id] = newComp(); if (tid === 'RB') d.rbY = d.rbY || 0;
      news(G, `${d.n} joins ${t.name} for ${YL(G, G.year + 1)}.`, 'mkt');
    }
  });
}
function newSeason(G) {
  if (G.teams[G.me].d.length < 2) {
    const fa = Object.values(G.drivers).filter(d => !d.team && !d.pros && eligible(G, d)).sort((a, b) => drvRating(b) - drvRating(a));
    while (G.teams[G.me].d.length < 2 && fa.length) { const d = fa.shift(); if (d.ser) leaveJunior(G, d); d.team = G.me; d.yrs = 1; d.sal = askSal(d); G.teams[G.me].d.push(d.id); news(G, `With a seat empty, ${d.n} is placed in your car on a one-year deal.`, 'mkt'); }
  }
  aiFillSeats(G);
  const order = csOrder(G); order.forEach((t, i) => G.lastRank[t] = i + 1);
  const major = isMajor(G.year + 1) && !G.legends;
  Object.values(G.teams).forEach(t => {
    if (!major) ['aero', 'ch'].forEach(a => { t[a] = clamp(t[a] - (t[a] - 84) * .08 + R_(-.6, .6) + (t.next[a] || 0), 55, 99); t.next[a] = 0; });
    t.rel = clamp(t.rel + R_(-2, 3), 60, 97); t.capHit = 0;
    t.rep = clamp(t.rep + (6 - G.lastRank[t.id]) * 1.2, 30, 100);
    if (t.id === G.me) t.exp = Math.max(1, Math.min(10, G.lastRank[t.id] - (G.lastRank[t.id] > 1 ? 1 : 0)));
  });
  Object.values(G.pu).forEach(p => p.r = clamp(p.r - (p.r - 85) * .04, 70, 99));
  G.year++; G.round = 0; G.phase = 'hq'; G.devLeft = G.teams[G.me].budget; G.focus = 0;
  if (!G.legends) { applyRules(G); buildCalendar(G); renewPU(G); }
  fillVacantTPs(G);
  G.tunnel = Math.round(TUNNEL_BASE * atr(G, G.me) * (1 - (G.teams[G.me].atrCut || 0))); G.teams[G.me].atrCut = 0;
  G.projects = G.projects.filter(p => p.left > 0); G.rookieFP = 0; G.fit = {};
  Object.keys(G.ds).forEach(k => { G.ds[k] = 0; G.dw[k] = 0; }); Object.keys(G.cs).forEach(k => { G.cs[k] = 0; G.cw[k] = 0; });
  Object.values(G.teams).forEach(t => t.d.forEach(id => G.comp[id] = newComp()));
  G.res = []; G.season = { wins: 0, pod: 0, poles: 0, dnf: 0, crash: 0 }; G.ss = {}; G.prog = [];
  if (!G.legends) { juniorNewSeason(G); academySeasonStart(G); }
  G.obj = makeObjective(G);
  news(G, `The ${YL(G, G.year)} season begins. Board target: P${G.teams[G.me].exp} or better.`);
}
function renewPU(G) {
  Object.values(G.teams).forEach(t => {
    if (!t.puEnd || t.puEnd >= G.year || (G.pu[t.pu] && G.pu[t.pu].works === t.id)) return;
    if (puHasRoom(G, t.pu) || puTeams(G, t.pu).includes(t.id)) { t.puEnd = G.year + RI(1, 3); if (t.id === G.me) news(G, `Your ${G.pu[t.pu].n} deal rolls over until ${t.puEnd} at a higher price.`, 'pu'); if (t.id === G.me) t.puFee += 2; }
  });
}
function takeNewJob(G, pickT) {
  const old = G.me; const tid = pickT || csOrder(G).slice().reverse().find(t => t !== G.me); G.teams[G.me].vacant = 1; G.me = tid; G.sacked = false; G.conf = 55; G.teams[tid].exp = Math.min(10, G.lastRank[tid] || 10);
  if (G.acad) { G.acad[fam(old)] = G.academy; } G.academy = (G.acad && G.acad[fam(tid)]) || []; if (G.acad) delete G.acad[fam(tid)];
  G.events = []; G.ult = null; G.projects = []; G.builds = []; G.mgr.teams.push(tid); G.mgr.rep = Math.max(5, G.mgr.rep - 10);
  const p = teamTP(G, tid); if (p) { p.team = null; p.away = 1; }
  G.devLeft = Math.min(G.devLeft, G.teams[tid].budget); fillVacantTPs(G);
  news(G, `${G.teams[tid].name} hire you as team principal. A fresh start.`);
}

if (typeof module !== 'undefined') module.exports = {};
