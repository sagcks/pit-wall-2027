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
    d.ser = a[10]; d.jt = a[11]; d.note = a[12]; d.js = 1;
    G.drivers[d.id] = d; G.ds[d.id] = 0; G.dw[d.id] = 0;
    if (d.ser) { G.jr[d.ser].teams[d.jt].d.push(d.id); G.jr[d.ser].pts[d.id] = 0; }
  });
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
    J.res.push(out);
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
  let n = 0;
  Object.values(G.jr.F3.teams).forEach(t => { while (t.d.length < JR_SEATS.F3) { const d = newRookie(G); d.ser = 'F3'; d.jt = t.id; t.d.push(d.id); n++; } });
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
