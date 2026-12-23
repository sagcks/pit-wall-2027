// The world around the team: calendar rotation, regulations, engine supply, facilities,
// staff and team principals, and the events that put pressure on you.

// ================= calendar =================
function trackByCC(cc) { return TRACKS.find(t => t.cc === cc) || POOL.find(t => t.cc === cc); }
function buildCalendar(G) {
  if (G.legends) return;
  if (!G.rot) G.rot = JSON.parse(JSON.stringify(ROT0));
  const cal = TRACKS.map(t => Object.assign({}, t));
  Object.keys(G.rot).forEach(k => {
    const i = +k, slot = G.rot[k];
    if (i === 11 && G.year <= 2032) { slot.cc = G.year % 2 ? 'BEL' : 'CAT'; slot.until = G.year; }
    else if (G.year > slot.until) {
      const used = new Set(cal.map(t => t.cc).concat(Object.values(G.rot).map(s => s.cc)));
      const opts = POOL.concat(TRACKS.filter(t => ['BEL', 'POR', 'TUR'].includes(t.cc))).filter(t => !used.has(t.cc));
      const t = pick(opts); const yrs = RI(2, 3); slot.cc = t.cc; slot.until = G.year + yrs - 1;
      news(G, `Calendar: ${t.n} (${t.c}) takes a rotating slot for ${G.year}${yrs > 1 ? '-' + slot.until : ''}.`, 'cal');
    }
    cal[i] = Object.assign({}, trackByCC(slot.cc));
  });
  cal.forEach(t => t.sp = 0);
  const idx = cal.map((t, i) => i).filter(i => cal[i].cc !== 'MON').sort(() => Math.random() - .5).slice(0, 6);
  idx.forEach(i => cal[i].sp = 1);
  G.cal = cal;
}

// ================= regulations =================
const REG_MAJOR0 = 2030;
const isMajor = y => y >= REG_MAJOR0 && (y - REG_MAJOR0) % 4 === 0;
const isPuMajor = y => y === REG_MAJOR0 || (y > REG_MAJOR0 && (y - REG_MAJOR0) % 8 === 0);
function nextMajor(y) { let x = Math.max(REG_MAJOR0, y + 1); while (!isMajor(x)) x++; return x; }
const RULE_TWEAKS = [
  { n: 'Floor edges and diffuser throat tightened', a: 1.2, c: .3 }, { n: 'Stricter front wing flex tests', a: 1, c: 0 },
  { n: 'Minimum weight up 3 kg', a: .3, c: .8 }, { n: 'Pirelli bring a stiffer tyre construction', a: .2, c: .9 },
  { n: 'Active aero straight-mode limits revised', a: .9, c: .2 }, { n: 'Energy deployment curve changed', pu: 1 },
  { n: 'Brake duct winglets banned', a: .8, c: .2 }, { n: 'Plank wear limits tightened', a: .6, c: .6 },
  { n: 'Suspension geometry restrictions', a: .3, c: 1 }, { n: 'Fuel flow homologation tightened', pu: .8 }
];
function applyRules(G) {
  if (G.legends) return;
  const y = G.year; G.rules = { year: y, major: isMajor(y), list: [] };
  if (isMajor(y)) { majorReset(G, y); return; }
  const picks = RULE_TWEAKS.slice().sort(() => Math.random() - .5).slice(0, 2);
  picks.forEach(r => {
    G.rules.list.push(r.n);
    Object.values(G.teams).forEach(t => { if (r.a) t.aero = clamp(t.aero + gauss() * r.a * .6, 55, 99); if (r.c) t.ch = clamp(t.ch + gauss() * r.c * .6, 55, 99); });
    if (r.pu) Object.values(G.pu).forEach(p => p.r = clamp(p.r + gauss() * r.pu * .6, 65, 99));
  });
  news(G, `Rule changes for ${y}: ${picks.map(p => p.n.toLowerCase()).join('; ')}. Expect small shifts in the order.`, 'rules');
  if (nextMajor(y) - y <= 2) news(G, `The ${nextMajor(y)} regulations are coming${isPuMajor(nextMajor(y)) ? ' (new chassis and new power units)' : ' (new chassis rules)'}. Every hour spent on next year's car now counts double.`, 'rules');
}
function majorReset(G, y) {
  const pu = isPuMajor(y);
  G.rules.list.push(y === REG_MAJOR0 ? 'All-new chassis: lighter, smaller cars' : 'New chassis regulations');
  if (pu) G.rules.list.push(y === REG_MAJOR0 ? 'New power units: 2.1-litre turbo V8, smaller hybrid element' : 'New power unit regulations');
  // the cars are rebuilt from scratch: what matters is preparation, people, facilities and luck with the concept
  Object.values(G.teams).forEach(t => {
    const td = skill(G, t.id, 'TD'), ae = skill(G, t.id, 'AERO'), en = skill(G, t.id, 'ENG');
    const prepA = Math.min(4, t.next.aero * 1.2), prepC = Math.min(4, t.next.ch * 1.2);
    t.aero = clamp(78 + (td - 78) * .15 + (ae - 78) * .12 + (t.tun - 3) * 1.2 + (t.budget - 40) * .3 + prepA + gauss() * 1.7, 68, 95);
    t.ch = clamp(78 + (td - 78) * .12 + (en - 78) * .12 + (t.fac - 3) * 1 + (t.budget - 40) * .25 + prepC + gauss() * 1.4, 68, 95);
    t.next = { aero: 0, ch: 0 };
    t.concept = t.aero > 87 ? 'strong' : t.aero < 80 ? 'flawed' : 'average';
  });
  if (pu) {
    if (!G.pu.GM && y === REG_MAJOR0) { G.pu.GM = { n: 'General Motors', r: 80, works: 'CAD', since: y }; if (G.teams.CAD) { G.teams.CAD.pu = 'GM'; G.teams.CAD.puEnd = 2099; } news(G, 'Cadillac become a works team: the General Motors V8 makes its debut.', 'rules'); }
    (G.newMfr || []).forEach(m => { if (m.year === y && !G.pu[m.id]) { G.pu[m.id] = { n: m.n, r: 80, works: m.team, since: y }; G.teams[m.team].pu = m.id; G.teams[m.team].puEnd = 2099; news(G, `${m.n} arrive in Formula 1 as ${G.teams[m.team].name}'s works partner.`, 'rules'); } });
    Object.keys(G.pu).forEach(k => {
      const p = G.pu[k]; const str = PU_STRENGTH[k] ?? (MFR_POOL.find(m => m.id === k) || { str: 1 }).str;
      const prep = p.prep || 0; const fresh = p.since === y ? -2.5 : 0;
      p.r = clamp(81 + str * 1.3 + prep + fresh + gauss() * 2.8, 72, 96); p.prep = 0;
    });
    enforceSupplyLimit(G);
  }
  news(G, `A new era begins in ${y}: ${G.rules.list.join(', ')}. The order has been reshuffled.`, 'rules');
}

// ================= engines =================
const supplyLimit = G => G.year >= REG_MAJOR0 ? 2 : 4;
function puTeams(G, k) { return Object.values(G.teams).filter(t => t.pu === k).map(t => t.id); }
function puHasRoom(G, k) { return puTeams(G, k).length < supplyLimit(G); }
function enforceSupplyLimit(G) {
  Object.keys(G.pu).forEach(k => {
    const teams = puTeams(G, k); const lim = supplyLimit(G);
    if (teams.length <= lim) return;
    const works = G.pu[k].works; const custs = teams.filter(t => t !== works).sort((a, b) => G.teams[b].rep - G.teams[a].rep);
    custs.slice(lim - 1).forEach(tid => {
      const free = Object.keys(G.pu).filter(x => x !== k && puHasRoom(G, x)).sort((a, b) => G.pu[b].r - G.pu[a].r);
      const to = tid === G.me ? null : free[0];
      if (to) { G.teams[tid].pu = to; G.teams[tid].puEnd = G.year + 2; news(G, `${G.teams[tid].name} lose their ${G.pu[k].n} supply under the two-team limit and switch to ${G.pu[to].n}.`, 'pu'); }
      else if (tid === G.me) { const f = free[0]; if (f) { G.teams[tid].pu = f; G.teams[tid].puEnd = G.year; news(G, `Under the new two-team supply limit ${G.pu[k].n} drop you. You're placed with ${G.pu[f].n} for one season - find a long-term deal.`, 'bad'); } }
    });
  });
}
function puOffers(G) {
  const T = G.teams[G.me]; if (G.pu[T.pu] && G.pu[T.pu].works === G.me) return [];
  return Object.keys(G.pu).filter(k => k === T.pu || puHasRoom(G, k)).map(k => {
    const p = G.pu[k]; const works = G.teams[p.works];
    const beatWorks = works && csOrder(G).indexOf(G.me) < csOrder(G).indexOf(p.works);
    return { k, n: p.n, r: p.r, fee: +(15 + (p.r - 80) * .4).toFixed(1), chance: Math.round(clamp(70 + (T.rep - 60) * .5 - (beatWorks ? 25 : 0) + (k === T.pu ? 15 : 0), 10, 95)) };
  });
}
function signPU(G, k, yrs) {
  const T = G.teams[G.me]; const o = puOffers(G).find(x => x.k === k); if (!o) return 'No supply available.';
  if (Math.random() * 100 > o.chance) { T.puRefused = (T.puRefused || []).concat(k); return `${o.n} turned you down.`; }
  const switching = T.pu !== k; T.pu = k; T.puEnd = G.year + yrs; T.puFee = o.fee;
  if (switching && !isMajor(G.year + 1)) { T.ch = clamp(T.ch - R_(.8, 1.8), 55, 99); news(G, `New power unit deal with ${o.n}. Re-packaging the car around it costs some chassis performance.`, 'pu'); }
  else news(G, `${o.n} will supply your power units until ${T.puEnd}.`, 'pu');
  return null;
}
// new manufacturers: talk to them now, they arrive with the next power unit rules
function approachMfr(G, id) {
  const m = MFR_POOL.find(x => x.id === id); const T = G.teams[G.me];
  if (G.pu[T.pu] && G.pu[T.pu].works === G.me) return 'You are already a works team.';
  if ((G.newMfr || []).some(x => x.id === id)) return `${m.n} have already committed elsewhere.`;
  if ((G.approached || {})[G.year]) return 'You can open one set of manufacturer talks per season.';
  G.approached = G.approached || {}; G.approached[G.year] = id;
  let y = nextMajor(G.year); while (!isPuMajor(y)) y += 4; if (y - G.year < 2) { y += 4; while (!isPuMajor(y)) y += 4; }
  const ch = m.interest * (T.rep / 80) * (G.mgr.rep / 70) * 100;
  if (Math.random() * 100 < ch) { (G.newMfr = G.newMfr || []).push({ id, n: m.n, team: G.me, year: y }); T.cash += 10; news(G, `${m.n} commit to Formula 1 from ${y} as your works partner. They put $10M into the team now.`, 'pu'); return null; }
  return `${m.n} are not ready to commit. Chance was about ${Math.round(ch)}%.`;
}

// ================= facilities =================
const FAC_TIME = { tun: 36, sim: 16, fac: 28, pit: 6 };
const facCost = (k, lv) => ({ tun: 12 + lv * 8, sim: 5 + lv * 4, fac: 10 + lv * 7, pit: 1 + lv * 1.5 })[k];
function startBuild(G, k) {
  const T = G.teams[G.me]; G.builds = G.builds || [];
  if (T[k] >= 5) return 'Already at the top level.';
  if (G.builds.some(b => b.k === k)) return 'Already under construction.';
  if (G.builds.length >= 2) return 'Two building projects at once is the most the team can manage.';
  const cost = +facCost(k, T[k]).toFixed(1); if (T.cash < cost) return 'Not enough cash.';
  T.cash -= cost; G.builds.push({ k, to: T[k] + 1, left: FAC_TIME[k], total: FAC_TIME[k], cost });
  news(G, `Work starts on the ${FACS[k].toLowerCase()} upgrade (level ${T[k] + 1}). Expected in ${FAC_TIME[k]} races.`, 'dev'); return null;
}
function progressBuilds(G) {
  (G.builds || []).forEach(b => { b.left--; if (b.left <= 0) { G.teams[G.me][b.k] = b.to; news(G, `The new ${FACS[b.k].toLowerCase()} is operational: level ${b.to}.`, 'dev'); } });
  G.builds = (G.builds || []).filter(b => b.left > 0);
  // AI teams build too, slowly
  Object.values(G.teams).forEach(t => {
    if (t.id === G.me) return; t.ab = t.ab || null;
    if (t.ab) { t.ab.left--; if (t.ab.left <= 0) { t[t.ab.k] = t.ab.to; if (t.ab.k === 'tun') news(G, `${t.name}'s new wind tunnel comes online.`, 'dev'); t.ab = null; } }
    else if (Math.random() < .012 * (t.rep / 70)) { const k = pick(['tun', 'sim', 'fac', 'pit'].filter(x => t[x] < 5)); if (k) t.ab = { k, to: t[k] + 1, left: FAC_TIME[k] }; }
  });
}

// ================= people =================
const STAFF_ROLES = Object.keys(ROLES);
function staffSal(r, role) { return +(Math.max(.3, (r - 60) * (role === 'TD' || role === 'AERO' ? .18 : .1))).toFixed(1); }
function mkStaff(G, a) { const [id, n, role, team, r, age, nat] = a; return { id, n, role, team, r, pot: Math.min(99, r + (age < 45 ? RI(1, 6) : 0)), age, nat, sal: staffSal(r, role), yrs: team ? RI(1, 3) : 0, join: 0 }; }
function genStaff(G, role, r, age) {
  G.seq++; const id = 'G' + G.seq; let n; const names = new Set(Object.values(G.staff).map(s => s.n));
  do { n = pick(FIRST) + ' ' + pick(LAST); } while (names.has(n));
  const s = mkStaff(G, [id, n, role, null, Math.round(r), age, pick(NATS)]); s.pot = Math.min(97, s.r + RI(2, 14)); s.gen = 1; G.staff[id] = s; return s;
}
function initPeople(G) {
  G.staff = {}; G.tps = {}; G.mgr = { rep: 55, seasons: 0, teams: [G.me] };
  if (!G.legends) STAFF0.forEach(a => { G.staff[a[0]] = mkStaff(G, a); });
  Object.values(G.teams).forEach(t => STAFF_ROLES.forEach(role => {
    if (!Object.values(G.staff).some(s => s.team === t.id && s.role === role)) { const s = genStaff(G, role, 66 + t.rep * .17 + R_(-4, 4), RI(36, 55)); s.team = t.id; s.yrs = RI(1, 3); }
  }));
  for (let i = 0; i < 6; i++) genStaff(G, pick(STAFF_ROLES), R_(64, 80), RI(32, 50));
  if (!G.legends) TP0.forEach(a => { const [id, n, team, r, age, nat] = a; G.tps[id] = { id, n, team, r, age, nat }; });
  else Object.values(G.teams).forEach(t => { G.seq++; const id = 'TP' + G.seq; G.tps[id] = { id, n: pick(FIRST) + ' ' + pick(LAST), team: t.id, r: RI(72, 88), age: RI(40, 60), nat: pick(NATS) }; });
  // the player takes over: the incumbent moves aside
  Object.values(G.tps).forEach(p => { if (p.team === G.me) { p.team = null; p.away = 2; } });
}
const activeStaff = (G, tid, role) => Object.values(G.staff).find(s => s.team === tid && s.role === role && (s.join || 0) <= (G.tick || 0));
function skill(G, tid, role) { const s = activeStaff(G, tid, role); return s ? s.r : 62; }
const staffMult = (G, tid, roles) => .2 + .9 * roles.reduce((a, r) => a + skill(G, tid, r), 0) / roles.length / 100;
function teamTP(G, tid) { return Object.values(G.tps).find(p => p.team === tid); }
function staffInterest(G, s, sal) {
  const myRank = carRank(G).indexOf(G.me); const theirRank = s.team ? carRank(G).indexOf(s.team) : 8;
  let v = 45 + (theirRank - myRank) * 4 + (sal / s.sal - 1) * 60 + (s.team ? 0 : 25) + (G.mgr.rep - 60) * .3;
  return Math.round(clamp(v, 3, 95));
}
const LEAVE = { TD: 12, AERO: 10, ENG: 8, STRAT: 6, SPORT: 6 };
function hireStaff(G, id, sal, yrs) {
  const s = G.staff[id]; if (s.team === G.me) return { ok: false, msg: 'He already works for you.' };
  if (s.refused === G.tick) return { ok: false, msg: `${s.n} won't talk again until after the next race.` };
  const T = G.teams[G.me];
  if (Math.random() * 100 > staffInterest(G, s, sal)) { s.refused = G.tick; return { ok: false, msg: `${s.n} turns you down.` }; }
  const from = s.team; const leave = from ? LEAVE[s.role] : 0;
  const cur = Object.values(G.staff).find(x => x.team === G.me && x.role === s.role && x !== s);
  if (from) { aiFillRole(G, from, s.role, s.id); news(G, `${s.n} leaves ${tname(G, from)} for ${T.name}. ${leave ? `Gardening leave: he starts in ${leave} races.` : ''}`, 'staff'); }
  else news(G, `${s.n} joins ${T.name} as ${ROLES[s.role].n.toLowerCase()}.`, 'staff');
  s.team = G.me; s.sal = sal; s.yrs = yrs; s.join = (G.tick || 0) + leave;
  if (cur) { if (leave) cur.leaving = s.join; else { cur.team = null; cur.yrs = 0; news(G, `${cur.n} leaves the team.`, 'staff'); } }
  return { ok: true, msg: `${s.n} accepts${leave ? `. He joins after ${leave} races of gardening leave` : ''}.` };
}
function fireStaff(G, id) { const s = G.staff[id]; const cost = +(s.sal * s.yrs * .5).toFixed(1); G.teams[G.me].cash -= cost; s.team = null; s.yrs = 0; news(G, `${s.n} leaves the team${cost ? ` ($${cost}M paid off)` : ''}.`, 'staff'); }
function aiFillRole(G, tid, role, exclude) {
  const pool = Object.values(G.staff).filter(s => !s.team && s.role === role && s.id !== exclude).sort((a, b) => b.r - a.r);
  const pickS = pool.find(s => s.r <= skill(G, tid, role) + 6) || pool[0];
  if (pickS && tid !== G.me) { pickS.team = tid; pickS.yrs = RI(1, 3); pickS.join = (G.tick || 0) + 2; }
  else { const s = genStaff(G, role, 62 + R_(0, 8), RI(34, 48)); s.team = tid; s.yrs = 1; s.n += ''; s.interim = 1; }
}
// staff whose arrival date has passed replace the people they're taking over from
function settleStaff(G) {
  Object.values(G.staff).forEach(s => { if (s.leaving && s.leaving <= G.tick && s.team) { news(G, `${s.n} has left ${tname(G, s.team)}.`, 'staff'); s.team = null; s.yrs = 0; s.leaving = 0; } });
}
function staffSeasonEnd(G) {
  Object.values(G.staff).forEach(s => {
    s.age++; if (s.age < 45 && s.r < s.pot) s.r = Math.min(s.pot, s.r + RI(0, 2)); if (s.age > 60) s.r = Math.max(50, s.r - RI(0, 2));
    if (s.team) { s.yrs--; if (s.yrs <= 0) { if (s.team === G.me) { s.expired = G.year; } else if (Math.random() < .75) s.yrs = RI(1, 3); else { news(G, `${s.n} leaves ${tname(G, s.team)} at the end of his contract.`, 'staff'); const t = s.team; s.team = null; aiFillRole(G, t, s.role, s.id); } } }
    if (s.age >= (s.r >= 95 ? 74 : 68) && Math.random() < .35) { if (s.team === G.me) news(G, `${s.n} retires.`, 'staff'); const t = s.team; s.team = null; s.retired = 1; if (t && t !== G.me) aiFillRole(G, t, s.role, s.id); }
  });
  Object.keys(G.staff).forEach(id => { if (G.staff[id].retired) delete G.staff[id]; });
  // your expired contracts walk unless you renewed them
  Object.values(G.staff).forEach(s => { if (s.team === G.me && s.expired && s.yrs <= 0) { news(G, `${s.n}'s contract ran out and he has left. Hire a replacement.`, 'bad'); s.team = null; s.expired = 0; const n = genStaff(G, s.role, 60 + R_(0, 6), RI(32, 45)); n.team = G.me; n.yrs = 1; n.interim = 1; } });
  // big teams poach from smaller ones
  carRank(G).slice(0, 4).forEach(tid => {
    if (tid === G.me || Math.random() > .3) return; const role = pick(['TD', 'AERO', 'ENG']);
    const target = Object.values(G.staff).filter(s => s.role === role && s.team && s.team !== tid && s.team !== G.me && s.r > skill(G, tid, role) + 3).sort((a, b) => b.r - a.r)[0];
    if (target) { const from = target.team; const old = activeStaff(G, tid, role); if (old) { old.team = from; } target.team = tid; target.join = (G.tick || 0) + LEAVE[role]; news(G, `${target.n} moves from ${tname(G, from)} to ${tname(G, tid)}.`, 'staff'); }
  });
  for (let i = 0; i < 6; i++) genStaff(G, pick(STAFF_ROLES), R_(58, 78), RI(30, 40));
}
function renewStaff(G, id) { const s = G.staff[id]; const sal = +(s.sal * 1.1).toFixed(1); if (Math.random() * 100 > staffInterest(G, Object.assign({}, s, { team: null }), sal) + 20) return `${s.n} wants to move on.`; s.yrs = RI(2, 3); s.sal = sal; s.expired = 0; news(G, `${s.n} signs a new contract.`, 'staff'); return null; }

// ================= team principals and job offers =================
function tpSeasonEnd(G) {
  const order = csOrder(G); G.offers = [];
  Object.values(G.tps).forEach(p => { p.age++; if (p.away) p.away--; });
  Object.values(G.teams).forEach(t => {
    if (t.id === G.me) return; const p = teamTP(G, t.id); const pos = order.indexOf(t.id) + 1; const was = G.lastRank[t.id] || pos;
    const bad = pos - was; if (!p || (bad >= 3 && Math.random() < .6) || (bad >= 2 && Math.random() < .25) || (p.age > 70 && Math.random() < .3)) {
      if (p) { news(G, `${t.name} part ways with team principal ${p.n}.`, 'staff'); p.team = null; p.away = 1; }
      t.vacant = 1;
    }
  });
  // you get approached if your reputation is good enough
  Object.values(G.teams).forEach(t => { if (t.vacant && t.id !== G.me && G.mgr.rep >= 30 + t.rep * .5) G.offers.push({ team: t.id }); });
  if (G.mgr.rep >= 75 && Math.random() < .35) { const big = carRank(G).slice(0, 4).find(t => t !== G.me && !G.offers.some(o => o.team === t)); if (big) G.offers.push({ team: big, poach: 1 }); }
  G.offers.slice(0, 3).forEach(o => news(G, `${G.teams[o.team].name} want to talk to you about their team principal job.`, 'offer'));
}
function fillVacantTPs(G) {
  Object.values(G.teams).forEach(t => {
    if (t.id === G.me) { t.vacant = 0; return; }
    if (teamTP(G, t.id)) { t.vacant = 0; return; }
    const free = Object.values(G.tps).filter(p => !p.team && !p.away).sort((a, b) => b.r - a.r);
    let p = free.find(x => x.r <= 70 + t.rep * .25) || free[free.length - 1];
    if (!p) { G.seq++; const id = 'TP' + G.seq; p = G.tps[id] = { id, n: pick(FIRST) + ' ' + pick(LAST), r: RI(66, 80), age: RI(38, 52), nat: pick(NATS) }; }
    p.team = t.id; t.vacant = 0; news(G, `${t.name} appoint ${p.n} as team principal.`, 'staff');
  });
}
function acceptOffer(G, tid) {
  const old = G.me; const oldT = G.teams[old];
  G.me = tid; G.mgr.teams.push(tid); oldT.vacant = 1; G.offers = [];
  const p = teamTP(G, tid); if (p) { p.team = null; p.away = 1; }
  if (G.acad) { G.acad[fam(old)] = G.academy; G.academy = G.acad[fam(tid)] || []; delete G.acad[fam(tid)]; } else G.academy = [];
  G.conf = 60; G.projects = []; G.builds = []; G.fit = {}; G.events = []; G.ult = null; G.focus = 0;
  G.devLeft = Math.min(G.devLeft, TEAM_BUDGET[tid] || 40);
  G.teams[tid].exp = Math.max(1, Math.min(10, (G.lastRank[tid] || 8) - (G.lastRank[tid] > 1 ? 1 : 0)));
  fillVacantTPs(G);
  news(G, `You leave ${oldT.name} to become team principal of ${G.teams[tid].name}.`, 'offer');
}
function repSeasonEnd(G, pos) {
  const T = G.teams[G.me]; const d = (T.exp - pos) * 3 + (pos === 1 ? 8 : 0); G.mgr.rep = clamp(G.mgr.rep + d, 5, 100); G.mgr.seasons++;
}

// ================= pressure =================
function addEvent(G, e) { G.events = G.events || []; G.seq++; e.id = 'E' + G.seq; G.events.push(e); }
function eventsAfterRace(G) {
  if (G.legends && !G.events) G.events = [];
  const me = G.me, T = G.teams[me]; const pos = csOrder(G).indexOf(me) + 1; const r = G.round;
  // board ultimatum
  if (G.ult && G.round >= G.ult.by) {
    const got = G.cs[me] - G.ult.from;
    if (got >= G.ult.need) { G.conf = clamp(G.conf + 10, 0, 100); news(G, `Ultimatum met: ${got} points in four races. The board backs off for now.`, 'good'); }
    else { G.sacked = true; news(G, `Ultimatum failed: ${got} of ${G.ult.need} points. The board has dismissed you.`, 'bad'); }
    G.ult = null;
  }
  if ((r === 8 || r === 16) && !G.ult && pos > T.exp + 1 && G.conf < 55) {
    const need = Math.max(2, Math.round(EXPPPR[T.exp - 1] * 4 * .6));
    G.ult = { need, by: r + 4, from: G.cs[me] };
    addEvent(G, { k: 'ult', title: 'Board ultimatum', text: `You're P${pos}, the target is P${T.exp}. The board wants ${need} points from the next four races, or you're out.`, opts: [{ t: 'Understood', k: 'ok' }] });
  }
  // a rival wants one of your people
  if (r > 4 && Math.random() < .07) {
    const s = Object.values(G.staff).filter(x => x.team === me && x.r >= 78 && (x.join || 0) <= G.tick).sort(() => Math.random() - .5)[0];
    const rival = carRank(G).filter(t => t !== me)[RI(0, 4)];
    if (s && rival) addEvent(G, { k: 'poach', s: s.id, rival, title: 'Poaching attempt', text: `${G.teams[rival].name} have offered ${s.n} (${ROLES[s.role].n.toLowerCase()}, rated ${s.r}) a big contract.`, opts: [{ t: `Match it (+${M2(s.sal * .5)}/yr, ${M2(1)} signing bonus)`, k: 'match' }, { t: 'Let him go and take the compensation', k: 'go' }] });
  }
  // unhappy driver
  T.d.forEach(id => {
    const d = G.drivers[id]; if (d.mor < 35 && d.unrest !== G.year) {
      d.unrest = G.year;
      addEvent(G, { k: 'unrest', d: id, title: `${d.n} is unhappy`, text: `${surname(d.n)}'s morale is at ${Math.round(d.mor)}. He wants to be the team's clear number one.`, opts: [{ t: 'Give him number one status', k: 'yes' }, { t: 'Refuse: both drivers are equal', k: 'no' }, { t: 'Promise to review it in the summer', k: 'later' }] });
    }
  });
  // money trouble
  if (T.cash < -5 && !G.events.some(e => e.k === 'cash')) addEvent(G, { k: 'cash', title: 'The owners are worried', text: `The team is ${M2(-T.cash)} in the red.`, opts: [{ t: 'Take an owner loan (+$20M, board confidence drops)', k: 'loan' }, { t: 'Cut the development budget by $6M', k: 'cut' }] });
  // sponsor nerves
  if (r === 12 && pos > T.exp + 2) { T.sponsorRisk = 1; addEvent(G, { k: 'info', title: 'Title sponsor review', text: `Your title sponsor is unhappy with P${pos}. Finish the season in the top ${T.exp + 2} or lose a chunk of next year's income.`, opts: [{ t: 'Understood', k: 'ok' }] }); }
  // FIA technical directive
  if (r > 4 && Math.random() < .06) {
    const hit = Object.values(G.teams).sort((a, b) => b.aero - a.aero).slice(0, RI(1, 3)).filter(() => Math.random() < .8);
    if (hit.length) {
      hit.forEach(t => t.aero = clamp(t.aero - R_(.4, 1.3), 55, 99));
      news(G, `FIA technical directive on flexible bodywork. Hit hardest: ${hit.map(t => t.name).join(', ')}.`, 'rules');
      if (hit.some(t => t.id === me)) addEvent(G, { k: 'info', title: 'Technical directive', text: 'The FIA has clamped down on flexible bodywork and your car is one of those affected. You lose some aero performance.', opts: [{ t: 'Back to the drawing board', k: 'ok' }] });
    }
  }
  // engine catch-up (ADUO): checked each quarter of the season
  if (!G.legends && [6, 12, 18].includes(r)) {
    const best = Math.max(...Object.values(G.pu).map(p => p.r));
    Object.keys(G.pu).forEach(k => { const p = G.pu[k]; const gap = (best - p.r) / best * 100; const n = gap >= 4 ? 2 : gap >= 2 ? 1 : 0; if (n) { for (let i = 0; i < n; i++) p.r = clamp(p.r + R_(.3, .8), 60, 99); news(G, `${p.n} qualify for ${n} extra engine upgrade${n > 1 ? 's' : ''} under ADUO.`, 'rules'); } });
  }
  if (T.pu && G.pu[T.pu].works !== me && r === 16 && csOrder(G).indexOf(me) < csOrder(G).indexOf(G.pu[T.pu].works)) news(G, `${G.pu[T.pu].n} aren't thrilled that a customer is beating their works team. Renewing your supply could get harder.`, 'pu');
}
const M2 = x => '$' + x.toFixed(1) + 'M';
function resolveEvent(G, id, k) {
  const e = (G.events || []).find(x => x.id === id); if (!e) return; const T = G.teams[G.me];
  if (e.k === 'poach') {
    const s = G.staff[e.s];
    if (k === 'match') { s.sal = +(s.sal * 1.5).toFixed(1); s.yrs += 1; T.cash -= 1; news(G, `${s.n} stays after you match ${G.teams[e.rival].name}'s offer.`, 'staff'); }
    else { s.team = e.rival; s.join = G.tick + LEAVE[s.role]; T.cash += 2; aiFillRole(G, G.me, s.role); const old = Object.values(G.staff).find(x => x.team === e.rival && x.role === s.role && x !== s); if (old) { old.team = null; } news(G, `${s.n} leaves for ${G.teams[e.rival].name}. An interim takes over his role.`, 'staff'); }
  }
  if (e.k === 'unrest') {
    const d = G.drivers[e.d]; const mate = myDrivers(G).find(x => x !== e.d);
    if (k === 'yes') { d.mor = clamp(d.mor + 20, 10, 100); d.no1 = 1; if (mate) G.drivers[mate].mor = clamp(G.drivers[mate].mor - 15, 10, 100); }
    if (k === 'no') { d.mor = clamp(d.mor - 8, 10, 100); if (Math.random() < .4) { d.wantsOut = 1; news(G, `${d.n} is said to be looking at options elsewhere.`, 'bad'); } }
    if (k === 'later') { d.mor = clamp(d.mor + 6, 10, 100); d.promise = G.year; }
  }
  if (e.k === 'rbcall') { if (k === 'yes') swapDrivers(G, e.down, e.up, 'mid'); else { G.conf = clamp(G.conf - 15, 0, 100); news(G, 'You refuse Red Bull. The owners are not impressed.', 'bad'); } }
  if (e.k === 'cash') { if (k === 'loan') { T.cash += 20; G.conf = clamp(G.conf - 8, 0, 100); } else { G.devLeft -= 6; } }
  if (e.k === 'protest') {
    const p = e.p;
    if (k === 'fight') { T.cash -= 1; if (Math.random() < .6) news(G, 'The stewards dismiss the protest. Your upgrade stays.', 'good'); else { applyGain(T, p.area, -p.gain); news(G, 'Protest upheld: the upgrade has to come off the car.', 'bad'); } }
    else { applyGain(T, p.area, -p.gain * .5); news(G, 'You modify the parts to end the dispute. Some of the gain is lost.', 'dev'); }
  }
  G.events = G.events.filter(x => x !== e);
}

// ================= setting up the world =================
function initWorld(G) {
  if (!G.staff) { initPeople(G); fillVacantTPs(G); }
  G.tick = G.tick || 0; G.events = G.events || []; G.builds = G.builds || []; G.offers = G.offers || [];
  Object.values(G.teams).forEach(t => { if (t.budget == null) t.budget = G.legends ? 45 : (TEAM_BUDGET[t.id] || 40); if (t.puEnd == null) t.puEnd = { MCL: 2030, WIL: 2030, ALP: 2030, HAA: 2028, CAD: 2029, RB: 2030 }[t.id] || 2099; if (!t.puFee) t.puFee = G.pu[t.pu] && G.pu[t.pu].works === t.id ? 0 : 17; });
  if (!G.legends && !G.cal) buildCalendar(G);
  if (!G.rules) G.rules = { year: G.year, major: false, list: G.legends ? [] : ['New 2026 rules in their second year: big development gains still on the table'] };
}
// bring a 0.3 save forward
function migrate(G) {
  if (Array.isArray(G.cal) && typeof G.cal[0] === 'string') G.cal = G.cal.map(c => Object.assign({}, trackByCC(c.replace('*', '')), { sp: c.endsWith('*') ? 1 : 0 }));
  if ((G.v || 1) >= 3) { if (!G.acad && !G.legends) { G.acad = {}; Object.keys(G.teams).forEach(t => { if (fam(t) !== fam(G.me)) G.acad[fam(t)] = G.acad[fam(t)] || []; }); for (let i = 0; i < 8; i++) newProspect(G); } return G; }
  if (!G.cal && !G.legends) G.cal = TRACKS.map(t => Object.assign({}, t));
  initWorld(G);
  if (!G.acad && !G.legends) { G.acad = {}; Object.keys(G.teams).forEach(t => { if (fam(t) !== fam(G.me)) G.acad[fam(t)] = G.acad[fam(t)] || []; }); for (let i = 0; i < 8; i++) newProspect(G); }
  G.v = 3; return G;
}
