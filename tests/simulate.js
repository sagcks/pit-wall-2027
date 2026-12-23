// Headless sanity check: plays full seasons with no browser and checks the numbers look sane.
// Run with: npm test   (or: node tests/simulate.js)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const src = ['js/data.js', 'js/tracks.js', 'js/engine.js', 'js/world.js', 'js/juniors.js', 'js/legends.js']
  .map(f => fs.readFileSync(path.join(root, f), 'utf8'))
  .join('\n');

const ctx = { console, Math, Date, JSON };
vm.createContext(ctx);
vm.runInContext(src + `
this.api = { newGame, newLegends, draftPick, drvRating, startWeekend, runPractice, runQuali, newRace, raceLap, battleCalls, answerBattle,
  simRaceFast, applyResult, postRace, seasonEnd, newSeason, csOrder, dsOrder, NR, startProject, jrOrder, COMP_KEYS, TRACK_MAPS, CAL, offer, toggleAcademy, carOvr, carRank, resolveEvent, acceptOffer, teamTP, skill, isMajor, eligible, slp, simWeekend, scout, fundSeat };`, ctx);
const A = ctx.api;

let failures = 0;
const check = (cond, msg) => { if (!cond) { failures++; console.log('  FAIL ' + msg); } };

function playRound(G, stats) {
  const W = A.startWeekend(G);
  check(A.TRACK_MAPS[W.tr.map], `no map for ${W.tr.n}`);
  G.teams[G.me].d.forEach((id, i) => (W.plans[id] = i ? 'long' : 'setup'));
  while (!W.pracDone) A.runPractice(G, W);
  const race = kind => {
    W.auto = {};
    G.teams[G.me].d.forEach(id => (W.auto[id] = true));
    const R = A.newRace(G, W, kind);
    let guard = 0;
    while (!R.done && guard++ < 300) {
      A.battleCalls(G, R).forEach(b => A.answerBattle(R, b.id, b.o[Math.floor(Math.random() * 3)].k));
      A.raceLap(G, R);
    }
    check(R.done, `${W.tr.n} ${kind} did not finish`);
    A.applyResult(G, W, R);
    return R;
  };
  if (W.sprint) { [1, 2, 3].forEach(q => A.runQuali(G, W, 'SQ', q)); race('S'); }
  [1, 2, 3].forEach(q => A.runQuali(G, W, 'Q', q));
  check(W.grid.length === 22, `grid has ${W.grid.length} cars`);
  stats.pens += Object.values(W.gridPen).filter(Boolean).length;
  const R = race('R');
  R.cars.forEach(c => { stats.cars++; if (c.dnf) stats.dnf++; else stats.stops[c.pits] = (stats.stops[c.pits] || 0) + 1; });
  stats.ovt += R.log.filter(l => l.k === 'ovt').length;
  stats.sc += R.log.some(l => l.k === 'sc') ? 1 : 0;
  stats.red += R.log.some(l => /^RED FLAG/.test(l.txt)) ? 1 : 0;
  A.postRace(G, W);
}

function season(G, label) {
  const stats = { cars: 0, dnf: 0, stops: {}, pens: 0, ovt: 0, sc: 0, red: 0 };
  for (let r = 0; r < A.NR(G); r++) {
    if (r % 4 === 0 && G.devLeft >= 7) A.startProject(G, 'ch', 'major');
    playRound(G, stats);
  }
  const S = A.seasonEnd(G);
  const top = A.csOrder(G)[0];
  (G.events || []).slice().forEach(e => A.resolveEvent(G, e.id, e.opts[0].k));
  console.log(`${label}: champions ${G.teams[top].name}, you P${S.pos}, retirements ${(stats.dnf / stats.cars * 100).toFixed(1)}%, ` +
    `grid penalties ${stats.pens}, overtakes/race ${(stats.ovt / A.NR(G)).toFixed(1)}, SC races ${stats.sc}, red flags ${stats.red}, stops ${JSON.stringify(stats.stops)}, cap left ${G.devLeft.toFixed(1)}`);
  check(stats.dnf / stats.cars < 0.2, `${label}: retirement rate too high`);
  if (S.jr) console.log(`   F2 champion ${G.drivers[S.jr.F2] ? G.drivers[S.jr.F2].n : '?'}, F3 champion ${G.drivers[S.jr.F3] ? G.drivers[S.jr.F3].n : '?'}, up to F2: ${S.jr.up.length}, F3 rookies: ${S.jr.rookies}`);
  console.log('   points: ' + A.csOrder(G).map(t => t + ' ' + G.cs[t]).join(', '));
  if (G.offers && G.offers.length) console.log('   job offers: ' + G.offers.map(o => o.team).join(', '));
  A.newSeason(G);
  if (!G.legends) console.log(`   ${G.year} ${A.isMajor(G.year) ? 'NEW RULES' : 'rules'}: ${G.rules.list.join('; ')} | sprints: ${G.cal.filter(t => t.sp).map(t => t.cc).join(' ')} | rotation: ${G.cal[8].cc} ${G.cal[11].cc} ${G.cal[16].cc}`);
  console.log('   car order: ' + A.carRank(G).map(t => t + ' ' + A.carOvr(G, t).toFixed(1)).join(', ') + ' | PU: ' + Object.keys(G.pu).map(k => k + ' ' + G.pu[k].r.toFixed(1) + '[' + Object.values(G.teams).filter(t => t.pu === k).map(t => t.id).join('/') + ']').join(' '));
  if (G.sacked) { console.log('   (sacked - taking a new job)'); }
  if (!G.legends && G.teams.RB && G.me !== 'RB') {
    G.teams.RB.d.forEach(id => { const d = G.drivers[id]; check(d.age <= 27, `${label}: ${d.n} (${d.age}) is at Racing Bulls`); check((d.rbY || 0) < 4, `${label}: ${d.n} kept at Racing Bulls after ${d.rbY} seasons`); });
    console.log('   Racing Bulls: ' + G.teams.RB.d.map(id => G.drivers[id].n + ' ' + G.drivers[id].age).join(', ') + ' | Red Bull: ' + G.teams.RBR.d.map(id => G.drivers[id].n).join(', '));
    console.log('   academies: ' + Object.keys(G.acad).map(f => f + ' ' + G.acad[f].length).join(' ') + ' | mine ' + G.academy.length + ' | prospects ' + Object.values(G.drivers).filter(d => d.pros).length);
    Object.values(G.teams).forEach(t => t.d.forEach(id => check(A.eligible(G, G.drivers[id]), `${label}: ${G.drivers[id].n} races without a super licence`)));
  }
  Object.values(G.teams).forEach(t => check(t.d.length === 2, `${label}: ${t.name} has ${t.d.length} drivers`));
  if (G.jr) ['F2', 'F3'].forEach(s => Object.values(G.jr[s].teams).forEach(t => check(t.d.length === (s === 'F2' ? 2 : 3), `${label}: ${s} ${t.n} has ${t.d.length}`)));
}

const rbSeen = {};
console.log('2027 mode');
const G = A.newGame('MCL');
season(G, 'Season 1');
season(G, 'Season 2');
season(G, 'Season 3');
season(G, 'Season 4');
season(G, 'Season 5');
const ham = G.drivers.HAM; console.log('   Hamilton career:', JSON.stringify(ham && ham.st), 'seasons', ham && ham.hist.length);
const champ = Object.values(G.drivers).sort((a, b) => (b.st ? b.st.titles : 0) - (a.st ? a.st.titles : 0))[0]; console.log('   most titles:', champ.n, champ.st.titles, '| retired logged:', (G.retired || []).length);
check(Object.values(G.drivers).some(d => d.jh && d.jh.length), 'junior history recorded');
console.log('   F1 grid now:', Object.values(G.teams).map(t => t.d.map(id => G.drivers[id].n.split(' ').pop()).join('/')).join(' | '));

console.log('Legends mode');
const L = A.newLegends('L79');
while (L.phase === 'draft') {
  const best = Object.values(L.drivers).filter(d => !d.team).sort((a, b) => A.drvRating(b) - A.drvRating(a))[0];
  A.draftPick(L, best.id);
}
Object.values(L.teams).forEach(t => check(t.d.length === 2, `draft: ${t.name} has ${t.d.length} drivers`));
season(L, 'Legends 1');

console.log(failures ? `\n${failures} check(s) failed` : '\nall good');
process.exit(failures ? 1 : 0);
