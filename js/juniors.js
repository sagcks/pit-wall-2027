// F2 and F3: simulated alongside the F1 season. View only, the player doesn't race here,
// but the drivers develop, get promoted, and turn up on the F1 market.

const JR_PTS = {
  F2: { fe: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sp: [10, 8, 6, 5, 4, 3, 2, 1], rev: 10 },
  F3: { fe: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sp: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1], rev: 12 }
};
const JR_SEATS = { F2: 2, F3: 3 };

function initJuniors(G) {
  G.jr = { hist: [] };
  [['F2', F2_TEAMS], ['F3', F3_TEAMS]].forEach(([s, list]) => {
    G.jr[s] = { teams: {}, pts: {}, tpts: {}, wins: {}, res: [] };
    list.forEach(([id, n, str]) => { G.jr[s].teams[id] = { id, n, s: str, d: [] }; G.jr[s].tpts[id] = 0; });
  });
  JR0.forEach(a => {
    const d = mkDriver([a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], null, .5, 0]);
    d.ser = a[10]; d.jt = a[11]; d.note = a[12]; d.js = 1; d.slp = noteSLP(a[12], d.age);
    G.drivers[d.id] = d; G.ds[d.id] = 0; G.dw[d.id] = 0;
    if (d.ser) { G.jr[d.ser].teams[d.jt].d.push(d.id); G.jr[d.ser].pts[d.id] = 0; }
  });
}
function noteSLP(note, age) {
  const m = /^(F2|F3) (champion|runner-up|(\d+)\w\w) (\d{4})/.exec(note || ''); const o = {};
  if (m) { const pos = m[2] === 'champion' ? 1 : m[2] === 'runner-up' ? 2 : +m[3]; o[m[4]] = ((m[1] === 'F2' ? SL_F2 : SL_F3)[pos - 1] || 0); }
  if (age >= 22) o[2025] = RI(0, 20);
  return o;
}
function jrCal(ser) { return ser === 'F2' ? F2_CAL : F3_CAL; }
function jrPerf(G, ser, d) {
  const t = G.jr[ser].teams[d.jt];
  return d.pace * .55 + d.rc * .2 + d.tyre * .15 + d.cons * .1 + (t ? t.s : 0) + gauss() * 2.6;
}
function jrRace(G, ser, grid, pts, tag, out) {
  const n = grid.length; const J = G.jr[ser];
  const rows = grid.map((id, i) => { const d = G.drivers[id]; return { id, s: jrPerf(G, ser, d) + (n - i) * .12, dnf: Math.random() < .05 }; });
  rows.sort((a, b) => (a.dnf - b.dnf) || (b.s - a.s));
  const order = rows.filter(r => !r.dnf).map(r => r.id); const dnf = rows.filter(r => r.dnf).map(r => r.id);
  order.forEach((id, i) => { const p = pts[i] || 0; J.pts[id] = (J.pts[id] || 0) + p; const jt = G.drivers[id].jt; if (jt) J.tpts[jt] = (J.tpts[jt] || 0) + p; });
  if (order[0]) J.wins[order[0]] = (J.wins[order[0]] || 0) + 1;
  out[tag] = order; out[tag + 'Dnf'] = dnf;
  return order;
}
function juniorRound(G, round) {
  const sum = {};
  ['F2', 'F3'].forEach(ser => {
    const idx = jrCal(ser).indexOf(round); if (idx < 0) return;
    const J = G.jr[ser]; const P = JR_PTS[ser];
    const ids = Object.values(J.teams).flatMap(t => t.d).filter(id => G.drivers[id]);
    if (ids.length < 8) return;
    const q = ids.map(id => ({ id, s: jrPerf(G, ser, G.drivers[id]) })).sort((a, b) => b.s - a.s).map(x => x.id);
    J.pts[q[0]] = (J.pts[q[0]] || 0) + 2; // pole
    const out = { r: round, n: CAL(G)[round].n, q };
    const rev = q.slice(0, P.rev).reverse().concat(q.slice(P.rev));
    jrRace(G, ser, rev, P.sp, 'sp', out);
    jrRace(G, ser, q, P.fe, 'fe', out);
    J.res.push(out); if (J.res.length > 3) J.res.shift();
    academyRound(G, ser, out);
    sum[ser] = { fe: out.fe[0], sp: out.sp[0], pole: q[0], rd: idx + 1, of: jrCal(ser).length };
    news(G, `${ser} round ${idx + 1} (${out.n}): ${G.drivers[out.fe[0]].n} wins the feature race, ${G.drivers[out.sp[0]].n} the sprint.`, 'jr');
  });
  return sum;
}
function jrOrder(G, ser) { const J = G.jr[ser]; return Object.keys(J.pts).filter(id => G.drivers[id]).sort((a, b) => J.pts[b] - J.pts[a] || (J.wins[b] || 0) - (J.wins[a] || 0)); }
function leaveJunior(G, d) {
  if (d.ser && G.jr && G.jr[d.ser] && G.jr[d.ser].teams[d.jt]) G.jr[d.ser].teams[d.jt].d = G.jr[d.ser].teams[d.jt].d.filter(x => x !== d.id);
  d.ser = null; d.jt = null;
}
function newRookie(G) {
  G.seq++; const id = 'N' + G.seq; const pot = Math.round(72 + Math.pow(Math.random(), 1.3) * 22); const base = Math.round(60 + (pot - 72) * .25 + R_(0, 3));
  const names = new Set(Object.values(G.drivers).map(d => d.n)); let n; let tries = 0;
  do { n = pick(FIRST) + ' ' + pick(LAST); } while (names.has(n) && tries++ < 30);
  const d = mkDriver([id, n, pick(NATS), RI(17, 18), base, base + RI(-2, 2), base + RI(-2, 2), base + RI(-3, 3), base + RI(-3, 2), pot, null, .3, 0]);
  d.js = 0; d.rookie = G.year + 1; G.drivers[id] = d; G.ds[id] = 0; G.dw[id] = 0; return d;
}
function juniorSeasonEnd(G) {
  const out = {};
  ['F2', 'F3'].forEach(ser => { const o = jrOrder(G, ser); out[ser] = o[0]; out[ser + 'top'] = o.slice(0, 3); });
  const f2c = G.drivers[out.F2], f3c = G.drivers[out.F3];
  if (f2c) news(G, `${f2c.n} is the ${G.year} F2 champion.`, 'jr');
  if (f3c) news(G, `${f3c.n} is the ${G.year} F3 champion.`, 'jr');
  G.jr.hist.push({ y: G.year, F2: f2c && f2c.n, F3: f3c && f3c.n, F2t: tops(G, 'F2'), F3t: tops(G, 'F3') });
  ['F2', 'F3'].forEach(ser => jrOrder(G, ser).forEach((id, i) => {
    const d = G.drivers[id]; if (!d) return; const J = G.jr[ser];
    (d.slp = d.slp || {})[G.year] = (ser === 'F2' ? SL_F2 : SL_F3)[i] || 0;
    (d.jh = d.jh || []).push({ y: G.year, ser, team: J.teams[d.jt] ? J.teams[d.jt].n : '', pos: i + 1, pts: J.pts[id] || 0, wins: J.wins[id] || 0 });
    if (d.focus && d.age <= 25) d[d.focus] = Math.min(d.pot + 2, d[d.focus] + 1);
  }));
  // F2: the champion must move on, so do drivers out of time or out of age
  const f2o = jrOrder(G, 'F2'); const leavers = [];
  f2o.forEach((id, i) => { const d = G.drivers[id]; if (!d || d.ser !== 'F2') return; d.js = (d.js || 1) + 1; if (i === 0 || d.js > 3 || d.age >= 27 || (i < 3 && Math.random() < .5)) leavers.push(d); });
  leavers.forEach(d => { leaveJunior(G, d); news(G, `${d.n} leaves F2 and is looking for an F1 drive.`, 'jr'); });
  // F3: the best step up into free F2 seats
  const f3o = jrOrder(G, 'F3');
  f3o.forEach(id => { const d = G.drivers[id]; if (d && d.ser === 'F3') d.js = (d.js || 1) + 1; });
  out.up = fillF2(G, f3o);
  // F3 drivers out of time drop out of the ladder
  f3o.forEach(id => { const d = G.drivers[id]; if (d && d.ser === 'F3' && (d.js > 3 || d.age >= 23)) { leaveJunior(G, d); d.retired = true; } });
  out.rookies = fillF3(G);
  return out;
}
function tops(G, ser) { return jrOrder(G, ser).slice(0, 3).map(id => G.drivers[id].n); }
function fillF2(G, f3o) {
  const up = [];
  Object.values(G.jr.F2.teams).forEach(t => {
    while (t.d.length < JR_SEATS.F2) {
      const id = f3o.find(x => G.drivers[x] && G.drivers[x].ser === 'F3') || Object.values(G.drivers).filter(d => d.ser === 'F3').sort((a, b) => drvRating(b) - drvRating(a))[0]?.id;
      if (!id) break; const d = G.drivers[id]; leaveJunior(G, d); d.ser = 'F2'; d.jt = t.id; d.js = 1; t.d.push(id); up.push(d.n);
    }
  });
  if (up.length) news(G, `Moving up to F2: ${up.join(', ')}.`, 'jr');
  return up;
}
function fillF3(G) {
  let n = 0; const backed = id => G.academy.includes(id) || Object.values(G.acad || {}).some(a => a.includes(id));
  const pros = () => Object.values(G.drivers).filter(d => d.pros && d.age >= 16).sort((a, b) => (backed(b.id) - backed(a.id)) || (b.pot - a.pot));
  Object.values(G.jr.F3.teams).sort((a, b) => b.s - a.s).forEach(t => { while (t.d.length < JR_SEATS.F3) {
    let d = pros()[0]; if (d) { d.pros = 0; d.rookie = G.year + 1; } else d = newRookie(G);
    d.ser = 'F3'; d.jt = t.id; d.js = 0; t.d.push(d.id); n++; } });
  if (n) news(G, `${n} rookies join the F3 grid for ${G.year + 1}.`, 'jr');
  return n;
}
function juniorNewSeason(G) {
  // F1 teams may have taken F2 drivers in the off-season
  fillF2(G, jrOrder(G, 'F3')); fillF3(G);
  ['F2', 'F3'].forEach(ser => {
    const J = G.jr[ser]; J.pts = {}; J.wins = {}; J.res = [];
    Object.keys(J.tpts).forEach(k => J.tpts[k] = 0);
    Object.values(J.teams).forEach(t => { t.d.forEach(id => J.pts[id] = 0); t.s = clamp(t.s + R_(-.4, .4), -.3, 2); });
  });
}

// ================= academies =================
const famName = (G, f) => f === 'RBR' ? 'Red Bull' : (G.teams[f] ? G.teams[f].name : f);
function academyOf(G, id) {
  if (G.academy.includes(id)) return G.me;
  for (const f in (G.acad || {})) if (G.acad[f].includes(id)) return f;
  return null;
}
function initAcademies(G) {
  if (G.legends) return;
  G.acad = {}; const taken = new Set();
  const pool = Object.values(G.drivers).filter(d => d.ser).sort((a, b) => (b.pot + R_(0, 8)) - (a.pot + R_(0, 8)));
  const fams = [...new Set(Object.keys(G.teams).map(fam))];
  fams.forEach(f => { G.acad[f] = []; const n = f === 'RBR' ? 4 : RI(1, 3); for (let i = 0; i < n; i++) { const d = pool.find(x => !taken.has(x.id)); if (d) { taken.add(d.id); G.acad[f].push(d.id); } } });
  G.academy = G.acad[fam(G.me)] || []; delete G.acad[fam(G.me)];
  for (let i = 0; i < 8; i++) newProspect(G);
}
// karting and F4 talent: only potential ranges are known until you scout them
function newProspect(G) {
  G.seq++; const id = 'P' + G.seq; const pot = Math.round(70 + Math.pow(Math.random(), 1.2) * 26); const base = Math.round(55 + (pot - 70) * .2 + R_(0, 3));
  const names = new Set(Object.values(G.drivers).map(d => d.n)); let n; do { n = pick(FIRST) + ' ' + pick(LAST); } while (names.has(n));
  const d = mkDriver([id, n, pick(NATS), RI(14, 16), base, base + RI(-2, 2), base + RI(-2, 2), base + RI(-3, 3), base + RI(-3, 2), pot, null, .1, 0]);
  d.pros = 1; d.series = pick(['Karting', 'F4', 'F4', 'Formula Regional']); G.drivers[id] = d; G.ds[id] = 0; G.dw[id] = 0; return d;
}
function potRange(G, d) {
  if (d.sc || G.academy.includes(d.id) || d.age >= 25 || d.team) return null;
  if (d.pe == null) d.pe = RI(-6, 6);
  return [d.pot + d.pe - 5, d.pot + d.pe + 5];
}
function scout(G, id) { const d = G.drivers[id]; const T = G.teams[G.me]; if (d.sc) return 'Already scouted.'; if (T.cash < .05) return 'Not enough cash.'; T.cash -= .05; d.sc = 1; return null; }
const ACAD_MAX = 6;
function toggleAcademy(G, id) {
  const i = G.academy.indexOf(id);
  if (i >= 0) { G.academy.splice(i, 1); const d = G.drivers[id]; d.focus = null; G.mentor && delete G.mentor[id]; news(G, `${d.n} leaves your academy.`, 'jr'); return null; }
  if (G.academy.length >= ACAD_MAX) return `Your academy is full (${ACAD_MAX} drivers).`;
  const d = G.drivers[id]; if (d.team) return 'He already races in F1.';
  const other = academyOf(G, id);
  if (other) { if (Math.random() < .7) return `${d.n} is tied to the ${famName(G, other)} academy and won't break that deal.`; G.acad[other] = G.acad[other].filter(x => x !== id); news(G, `${d.n} walks out on the ${famName(G, other)} academy to join yours.`, 'jr'); }
  G.academy.push(id); d.sc = 1; news(G, `${d.n} joins the ${G.teams[G.me].name} driver academy.`, 'jr'); return null;
}
function setFocus(G, id, f) { G.drivers[id].focus = f || null; }
function setMentor(G, id, m) { G.mentor = G.mentor || {}; if (m) G.mentor[id] = m; else delete G.mentor[id]; }
// each round: academy work and a report
function academyRound(G, ser, out) {
  const mine = G.academy.filter(id => G.drivers[id] && G.drivers[id].ser === ser);
  mine.forEach(id => {
    const d = G.drivers[id];
    if (d.focus) d[d.focus] = Math.min(d.pot + 2, d[d.focus] + .1);
    const m = G.mentor && G.mentor[id] && G.drivers[G.mentor[id]]; if (m) { d.rc = Math.min(d.pot + 2, d.rc + .05); d.cons = Math.min(d.pot + 2, d.cons + .05); m.mor = clamp(m.mor + .5, 10, 100); }
    const fe = out.fe.indexOf(id) + 1, sp = out.sp.indexOf(id) + 1;
    (d.rep = d.rep || []).push({ y: G.year, r: out.n, sp, fe, q: out.q.indexOf(id) + 1 }); if (d.rep.length > 12) d.rep.shift();
  });
  if (mine.length) news(G, `Academy report, ${ser} at ${out.n}: ` + mine.map(id => { const d = G.drivers[id]; const fe = out.fe.indexOf(id) + 1, sp = out.sp.indexOf(id) + 1; return `${surname(d.n)} ${sp ? 'P' + sp : 'DNF'} sprint, ${fe ? 'P' + fe : 'DNF'} feature`; }).join(' · '), 'jr');
}
// buy a better seat for next season, or a step up from F3 to F2
function fundSeat(G, id, ser, tid) {
  const d = G.drivers[id]; const T = G.teams[G.me]; const cost = ser === 'F2' ? 1.5 : .8;
  if (G.phase !== 'off') return 'Seats for next season are sorted in the off-season.';
  if (T.cash < cost) return 'Not enough cash.';
  const J = G.jr[ser]; const t = J.teams[tid]; if (!t) return 'No such team.';
  const out = t.d.map(x => G.drivers[x]).filter(x => x && !academyOf(G, x.id)).sort((a, b) => drvRating(a) - drvRating(b))[0];
  if (!out && t.d.length >= JR_SEATS[ser]) return `${t.n} have no seat to sell.`;
  const fromSer = d.ser, fromT = d.jt;
  leaveJunior(G, d);
  if (out) { leaveJunior(G, out); if (fromSer && G.jr[fromSer].teams[fromT]) { out.ser = fromSer; out.jt = fromT; G.jr[fromSer].teams[fromT].d.push(out.id); } }
  d.ser = ser; d.jt = tid; t.d.push(id); d.pros = 0; T.cash -= cost;
  news(G, `${d.n} will race for ${t.n} in ${ser} next season (seat funded: $${cost}M).`, 'jr'); return null;
}
function academySeasonStart(G) {
  if (G.legends) return;
  // prospects age, new ones appear, rival academies sign some
  Object.values(G.drivers).forEach(d => { if (d.pros && d.age > 18 && !academyOf(G, d.id)) { delete G.drivers[d.id]; delete G.ds[d.id]; delete G.dw[d.id]; } });
  for (let i = 0; i < 8; i++) newProspect(G);
  Object.keys(G.acad || {}).forEach(f => {
    G.acad[f] = G.acad[f].filter(id => G.drivers[id] && !(G.drivers[id].team && G.drivers[id].team !== f && fam(G.drivers[id].team) !== f));
    if (G.acad[f].length < 4 && Math.random() < .6) { const p = Object.values(G.drivers).filter(d => d.pros && !academyOf(G, d.id)).sort((a, b) => b.pot - a.pot)[RI(0, 2)]; if (p) { G.acad[f].push(p.id); news(G, `${famName(G, f)} sign ${p.series} prospect ${p.n} (${p.age}) to their academy.`, 'jr'); } }
  });
  G.academy = G.academy.filter(id => G.drivers[id] && !G.drivers[id].team && !(G.drivers[id].st && G.drivers[id].st.starts));
}
