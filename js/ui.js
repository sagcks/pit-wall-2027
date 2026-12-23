// Pit Wall 2027 - all screens and input handling.
{
const KEY = 'pitwall2027_save_v1';
let G = null, nf = 'all', sv = 'season', sSort = 'pts', stRole = 'TD', stSel = null, tmode = 'real', tab = 'hq', RS = null, toastT = null, mkFilter = 'all', mkSel = null, jrTab = 'F2', projNext = false;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = x => (x < 0 ? '-' : '') + '$' + Math.abs(x).toFixed(1) + 'M';
const D = id => G.drivers[id];
const DNm = id => D(id) ? `<a class="dl" data-a="drv" data-id="${esc(id)}">${esc(D(id).n)}</a>` : '—';
const SN = id => D(id) ? esc(surname(D(id).n)) : '—';
const code = id => { const d = D(id); if (!d) return '—'; if (d.code) return d.code; return d.id.length === 3 ? d.id : surname(d.n).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(); };
const TC = t => G.teams[t] ? G.teams[t].col : '#666';
const ty = t => `<span class="ty ty-${t}">${t}</span>`;
const sw = t => `<span class="sw" style="background:${TC(t)}"></span>`;
const bar = (v, col) => `<div class="bar"><i style="width:${clamp(v, 0, 100)}%;${col ? 'background:' + col : ''}"></i></div>`;
const fmtGap = (g, base) => g >= base ? `+${Math.floor(g / base)} lap${g >= 2 * base ? 's' : ''}` : '+' + g.toFixed(1);
const fmtLap = t => { if (!isFinite(t)) return 'No time'; const m = Math.floor(t / 60); return m + ':' + (t - m * 60).toFixed(3).padStart(6, '0'); };
const pct = x => Math.round(x * 100) + '%';
function toast(s) { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = s; clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3500); }
// ---- save codes: trimmed, deflated, base64url ----
function slim(g) {
  const o = JSON.parse(JSON.stringify(g));
  o.news = (o.news || []).slice(0, 30); o.capLog = (o.capLog || []).slice(-10);
  if (o.wk && !['live', 'sres', 'rres'].includes(o.wk.step)) o.race = null;
  if (o.race && o.race.log) o.race.log = o.race.log.slice(-30);
  if (o.wk && o.wk.fpRes) o.wk.fpRes = o.wk.fpRes.slice(-1);
  ['F2', 'F3'].forEach(s => { if (o.jr && o.jr[s]) o.jr[s].res = o.jr[s].res.slice(-1); });
  Object.values(o.drivers || {}).forEach(d => { if (d.rep) d.rep = d.rep.slice(-4); });
  if (Array.isArray(o.res)) o.res = o.res.map((r, i) => !r || i >= o.round - 1 ? r : { R: r.R && { kind: 'R', order: r.R.order, dnf: r.R.dnf } });
  Object.values(o.comp || {}).forEach(c => Object.values(c).forEach(p => { if (p && typeof p.w === 'number') p.w = Math.round(p.w * 1000) / 1000; }));
  if (Array.isArray(o.cal) && !o.legends) o.cal = o.cal.map(t => t.cc + (t.sp ? '*' : ''));
  return o;
}
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function streamBytes(stream) { return new Uint8Array(await new Response(stream).arrayBuffer()); }
async function saveCode(g) {
  const raw = new TextEncoder().encode(JSON.stringify(slim(g), (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v));
  if (typeof CompressionStream === 'undefined') return 'PW0.' + b64u(raw);
  return 'PW4.' + b64u(await streamBytes(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))));
}
async function readCode(code) {
  code = code.replace(/\s+/g, '');
  if (code.startsWith('PW4.')) return JSON.parse(new TextDecoder().decode(await streamBytes(new Blob([unb64u(code.slice(4))]).stream().pipeThrough(new DecompressionStream('deflate-raw')))));
  if (code.startsWith('PW0.')) return JSON.parse(new TextDecoder().decode(unb64u(code.slice(4))));
  if (code.startsWith('{')) return JSON.parse(code);
  return JSON.parse(decodeURIComponent(escape(atob(code)))); // codes from 0.4 and earlier
}
async function loadCode(code) {
  try { const g = await readCode(code); if ((g.v || 1) < 2) { toast('That code is from an older version of the game.'); return; } G = migrate(g); fixLive(); tab = 'hq'; save(); render(); toast('Save loaded.'); }
  catch (e) { toast('That save could not be read.'); }
}
function save() { if (!G) return; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) { } }
function loadSave() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function setTeamColour() { document.documentElement.style.setProperty('--tc', G ? TC(G.me) : '#e10600'); }
function trackSvg(tr, cls) { const d = TRACK_MAPS[tr.map] || ''; const m = d.match(/^M(\d+) (\d+)/); return `<svg class="${cls || 'tmap'}" viewBox="0 0 600 340" aria-label="${esc(tr.c)} layout"><path d="${d}" fill="none" stroke="#3a3a4c" stroke-width="16" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="var(--tc)" stroke-width="3" stroke-linejoin="round"/>${m ? `<circle cx="${m[1]}" cy="${m[2]}" r="7" fill="#fff"/>` : ''}</svg>`; }

// ---------------- top bar ----------------
function tabs() { const t = [['hq', 'Paddock'], ['factory', 'Factory'], ['garage', 'Garage'], ['staff', 'Staff'], ['drivers', 'Drivers']]; if (!G.legends) t.push(['juniors', 'Academy']); return t.concat([['standings', 'Standings'], ['stats', 'Stats'], ['calendar', 'Calendar'], ['news', 'News'], ['records', 'Records'], ['save', 'Settings']]); }
function renderTop() {
  const top = $('top'); if (!G) { top.hidden = true; return; } top.hidden = false;
  const T = G.teams[G.me]; const inWk = !!G.wk;
  top.innerHTML = `<div class="row"><div class="tn"><i></i>${esc(T.name)}</div>
  <span class="kv">${G.legends ? 'Legends season' : 'Season'}<b>${G.year}</b></span><span class="kv">Round<b>${Math.min(G.round + 1, NR(G))}/${NR(G)}</b></span>
  <span class="kv">Cash<b>${M(T.cash)}</b></span><span class="kv">Dev budget left<b style="color:${G.devLeft < 0 ? '#ff6b6b' : 'inherit'}">${M(G.devLeft)}</b></span>
  <span class="kv">Board<b>${Math.round(G.conf)}%</b><span class="conf">${bar(G.conf, G.conf < 30 ? '#ff4d4d' : G.conf < 55 ? '#ffcc00' : '#3ddc84')}</span></span></div>
  ${inWk ? '' : `<nav id="tabs">${tabs().map(([k, n]) => `<button data-a="tab" data-k="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`}`;
}
function render() {
  setTeamColour(); $('hero').hidden = !!G; renderTop();
  const m = $('main');
  if (!G) { m.innerHTML = titleView(); return; }
  if (G.phase === 'draft') { m.innerHTML = draftView(); return; }
  if (G.sacked) { m.innerHTML = sackedView(); return; }
  if (G.wk) { m.innerHTML = weekendView(); if (G.wk.step === 'live') startLive(); return; }
  if (G.phase === 'off' && tab === 'hq') { m.innerHTML = offView(); return; }
  m.innerHTML = ({ hq: hqView, staff: staffView, factory: factoryView, garage: garageView, drivers: driversView, juniors: juniorsView, standings: standingsView, stats: statsView, calendar: calendarView, news: newsView, records: recordsView, save: saveView })[tab]();
  if (tab === 'save' && $('exp')) saveCode(G).then(c => { if ($('exp')) { $('exp').value = c; $('explen').textContent = `${c.length.toLocaleString()} characters (was ${JSON.stringify(G).length.toLocaleString()} in the old format).`; } });
}

// ---------------- title ----------------
const DIFF = t => t.exp <= 3 ? 'Title favourite' : t.exp <= 6 ? 'Midfield fighter' : t.exp <= 8 ? 'Rebuild job' : 'Hard mode';
function titleView() {
  const sv = loadSave(); const old = sv && (sv.v || 1) < 2;
  let html = '';
  if (sv && !old) html += `<div class="card" style="margin-bottom:18px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between"><div><h3>Continue your career</h3><span class="muted">${esc(sv.teams[sv.me].name)} · ${esc(YL(sv, sv.year))} · round ${Math.min(sv.round + 1, NR(sv))}</span></div><button class="go" data-a="continue">Continue</button></div>`;
  if (old) html += `<div class="card" style="margin-bottom:18px;border-color:var(--warn)"><h3>Your save is from an older version</h3><p class="muted">Saves from before 0.3 can't be carried over. Start a new career below.</p></div>`;
  html += `<div class="opt" style="margin-bottom:16px"><button class="${tmode === 'real' ? 'on' : ''}" data-a="tmode" data-k="real">2027 season</button><button class="${tmode === 'leg' ? 'on' : ''}" data-a="tmode" data-k="leg">Legends</button></div>`;
  if (tmode === 'leg') html += legendsPick();
  else {
    const g = newGame('MER');
    html += `<h2>Choose your team</h2><p class="muted">Car ratings come from how the 2026 season finished. Driver ratings are game estimates.</p>
  <div class="grid">${carRank(g).map(id => {
      const t = g.teams[id]; const o = carOvr(g, id); return `<button class="pick" style="--c:${t.col}" data-a="newgame" data-k="${id}">
   <div class="nm">${esc(t.name)}</div><div class="muted small">${t.d.map(x => esc(g.drivers[x].n)).join(' · ')}</div>
   <div class="lv"><span>Car ${o.toFixed(1)}</span><span>${g.pu[t.pu].n} power</span></div><div class="bar" style="margin-top:4px"><i style="width:${(o - 70) * 4}%;background:${t.col}"></i></div>
   <div class="lv"><span>Board target P${t.exp}</span><span>${DIFF(t)}</span></div></button>`;
    }).join('')}</div>`;
  }
  html += `<div class="card" style="margin-top:18px"><h3>Import a save</h3><textarea id="imp" placeholder="Paste a save code"></textarea><p class="opt"><button data-a="import">Load save code</button><label class="btn">Load save file<input type="file" id="impf" accept=".pitwall,.txt,.json" hidden></label></p></div>`;
  return html;
}
function legendsPick() {
  const g = newLegends('MP44');
  return `<h2>Legends: choose your car</h2><p class="muted">Eleven championship-winning cars from 1954 to 2023 race on classic circuits. Then you draft two drivers from 43 all-time greats, in snake order against the other teams. Ratings are game estimates, set so every era can compete.</p>
  <div class="grid">${carRank(g).map(id => {
    const t = g.teams[id]; const o = carOvr(g, id); return `<button class="pick" style="--c:${t.col}" data-a="newleg" data-k="${id}">
   <div class="nm">${esc(t.name)}</div><div class="muted small">${t.yr} · ${esc(g.pu[id].n)} engine · reliability ${t.rel}</div>
   <div class="lv"><span>Car ${o.toFixed(1)}</span><span>Board target P${t.exp}</span></div><div class="bar" style="margin-top:4px"><i style="width:${(o - 84) * 7}%;background:${t.col}"></i></div></button>`;
  }).join('')}</div>`;
}
function draftView() {
  const Dr = G.draft; const myTurn = Dr.order[Dr.i] === G.me; const pool = Object.values(G.drivers).filter(d => !d.team).sort((a, b) => drvRating(b) - drvRating(a));
  return `<h2>Legends draft</h2><p>${myTurn ? `<b>Your pick</b> · pick ${Dr.i + 1} of 22. Choose a driver for the ${esc(G.teams[G.me].name)}.` : 'Waiting…'} <span class="muted">Snake order: the team that picks last in round 1 picks first in round 2.</span></p>
  <div class="hq"><div class="card scroll"><table><tr><th>Driver</th><th>Peak</th><th>Titles</th><th>Rating</th><th>Pace</th><th>Racecraft</th><th>Wet</th><th></th></tr>${pool.map(d => `<tr><td><b>${esc(d.n)}</b> <span class="small muted">${d.nat}</span></td><td>${d.era}</td><td>${d.st.titles || ''}</td><td><b>${drvRating(d)}</b></td><td>${d.pace}</td><td>${d.rc}</td><td>${d.wet}</td><td>${myTurn ? `<button class="go sm" data-a="dpick" data-id="${d.id}">Pick</button>` : ''}</td></tr>`).join('')}</table></div>
  <div><div class="card"><h3>Teams</h3><table>${Object.keys(G.teams).map(t => `<tr class="${t === G.me ? 'me' : ''}"><td>${sw(t)}${esc(G.teams[t].name)}</td><td class="small">${G.teams[t].d.map(id => esc(surname(G.drivers[id].n))).join(', ') || '<span class="muted">—</span>'}</td></tr>`).join('')}</table></div>
  <div class="card" style="margin-top:16px"><h3>Draft log</h3><div class="feed">${Dr.log.map(l => `<p>${esc(l)}</p>`).join('') || '<p class="muted">You pick first.</p>'}</div></div></div></div>`;
}

// ---------------- paddock ----------------
function trackStats(tr) { return [['Overtaking', tr.ov * 100], ['Tyre wear', (tr.wr - .5) * 120], ['Power sensitivity', tr.pw * 100], ['Rain chance', tr.rn * 200]].map(([n, v]) => `<div class="stat"><span>${n}</span>${bar(v)}<span class="small muted">${v < 34 ? 'Low' : v < 67 ? 'Med' : 'High'}</span></div>`).join(''); }
function driverCard(id) {
  const d = D(id); const r = drvRating(d);
  return `<div class="card"><div class="drv"><div class="num">${r}</div><div><h3 style="margin:0">${DNm(id)}</h3><div class="muted small">${d.nat} · ${G.legends ? 'peak year ' + d.era : 'age ' + d.age} · ${d.yrs > 0 ? d.yrs + ' yr' + (d.yrs > 1 ? 's' : '') + ' left' : 'out of contract'} · ${M(d.sal)}/yr</div></div></div>
  <div style="margin-top:10px">${[['Pace', 'pace'], ['Racecraft', 'rc'], ['Tyre care', 'tyre'], ['Wet', 'wet'], ['Consistency', 'cons'], ['Morale', 'mor']].map(([n, k]) => `<div class="attr"><span>${n}</span>${bar(k === 'mor' ? d[k] : (d[k] - 50) * 2, k === 'mor' ? (d.mor < 40 ? '#ff4d4d' : d.mor < 60 ? '#ffcc00' : '#3ddc84') : '')}<b>${Math.round(d[k])}</b></div>`).join('')}</div>
  ${d.leaving ? '<p class="tag r">Leaving at season end</p>' : ''}${d.next && d.next.team === G.me ? `<p class="tag g">Extended: ${d.next.yrs} yrs at ${M(d.next.sal)}</p>` : ''}</div>`;
}
function compAlerts() {
  const out = [];
  myDrivers(G).forEach(id => { const c = compOf(G, id); COMP_KEYS.forEach(k => { if (c[k].w >= 1.4) out.push(`${SN(id)}: ${COMP[k].n} broken - a new one goes in${fitPenalty(G, id, k) ? `, ${fitPenalty(G, id, k)}-place grid drop` : ''}`); else if (c[k].w >= .9) out.push(`${SN(id)}: ${COMP[k].n} at ${pct(c[k].w)} life - failure risk rising`); }); });
  (G.fit[G.me] || []).forEach(f => out.push(`${SN(f.id)}: new ${COMP[f.k].n} queued${fitPenalty(G, f.id, f.k) ? ` (${fitPenalty(G, f.id, f.k)}-place drop)` : ''}`));
  return out;
}
function hqView() {
  if (G.round >= NR(G)) return `<div class="next"><h2>Season complete</h2><p>The ${esc(YL(G, G.year))} championship is over.</p><button class="go" data-a="seasonend">Season review</button></div>`;
  const tr = CAL(G)[G.round]; const T = G.teams[G.me];
  const evs = (G.events || []).map(e => `<div class="card evcard"><span class="tag ${e.k === 'ult' || e.k === 'protest' ? 'r' : 'y'}">${esc(e.title)}</span><p style="margin:8px 0">${esc(e.text)}</p><div class="opt">${e.opts.map(o => `<button data-a="ev" data-id="${e.id}" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div></div>`).join('');
  const ult = G.ult ? `<div class="alert" style="border-color:#ff4d4d;background:#3a1414"><b>Board ultimatum:</b> ${G.cs[G.me] - G.ult.from} of ${G.ult.need} points scored. Deadline: after round ${G.ult.by}.</div>` : '';
  const media = G.media ? `<div class="card" style="border-color:var(--warn);margin-bottom:16px"><span class="tag y">Media</span><h3 style="margin-top:8px">"${esc(G.media.q)}"</h3><div class="opt">${G.media.o.map((o, i) => `<button data-a="media" data-k="${i}">${esc(o.t)}</button>`).join('')}</div></div>` : '';
  const ls = G.lastSum; const lr = G.res[G.round - 1] && G.res[G.round - 1].R;
  const last = ls ? `<div class="card"><h3>Last race${G.round ? ' · ' + CAL(G)[G.round - 1].n : ''}</h3>${lr ? `<p>${myDrivers(G).map(id => { const i = lr.order.indexOf(id); return `${SN(id)} <b>${i < 0 ? (lr.dnf[id] ? 'DNF' : '—') : 'P' + (i + 1)}</b>`; }).join(' · ')}</p>` : ''}
   ${ls.obj ? `<p>${ls.obj.ok ? '<span class="tag g">Bonus won</span>' : '<span class="tag r">Bonus missed</span>'}${esc(ls.obj.txt)}</p>` : ''}
   <table>${ls.money.map(([n, v]) => `<tr><td>${n}</td><td style="text-align:right;color:${v < 0 ? '#ff8a8a' : '#7ef0aa'}">${M(v)}</td></tr>`).join('')}</table>
   ${ls.dev.map(x => `<p>${SIZES[x.size].n} · ${AREAS[x.area]}${x.next ? ' (next year)' : ''}: <b style="color:${x.gain < 0 ? '#ff8a8a' : '#7ef0aa'}">${x.gain >= 0 ? '+' : ''}${x.gain.toFixed(1)}</b></p>`).join('')}
   ${ls.ach.map(a => `<p><span class="tag y">Achievement</span>${esc(a)}</p>`).join('')}
   ${ls.jr ? Object.keys(ls.jr).map(s => `<p class="small">${s} round ${ls.jr[s].rd}: ${DNm(ls.jr[s].fe)} wins the feature, ${DNm(ls.jr[s].sp)} the sprint</p>`).join('') : ''}
   <p class="muted small">Board confidence ${ls.conf >= 0 ? '+' : ''}${ls.conf.toFixed(1)}</p></div>` : '';
  const alerts = compAlerts();
  return `${ult}${evs}${media}<div class="hq"><div>
  <div class="next"><div><span class="tag">Round ${G.round + 1}</span>${tr.sp ? '<span class="tag r">Sprint weekend</span>' : ''}${tr.st ? '<span class="tag">Street circuit</span>' : ''}</div>
  <div class="nexttop"><div><h2 style="margin-top:10px">${tr.n} GP</h2><p class="muted" style="margin-top:-6px">${tr.c} · ${DT(G, G.round)}${G.legends ? '' : ' ' + G.year} · ${tr.laps} laps · around ${tr.tt}°C track</p>
   <p class="small">Tyres: <b>Hard ${compoundLabel(tr, 'H')}</b> · <b>Medium ${compoundLabel(tr, 'M')}</b> · <b>Soft ${compoundLabel(tr, 'S')}</b> · ${tr.sp ? '12 sets (2H 4M 6S)' : '13 sets (2H 3M 8S)'}</p></div>${trackSvg(tr)}</div>
  ${trackStats(tr)}
  ${G.rules && G.rules.list.length && G.round < 3 ? `<p class="small"><span class="tag">${G.rules.major ? 'New regulations' : 'Rule changes'}</span>${esc(G.rules.list.join(' · '))}</p>` : ''}
  ${G.obj ? `<p style="margin-top:14px"><span class="tag y">Sponsor bonus ${M(G.obj.bonus)}</span>${esc(G.obj.txt)}</p>` : ''}
  ${alerts.length ? `<div class="alert">${alerts.map(a => `<p>${a}</p>`).join('')}<button class="sm" data-a="tab" data-k="garage">Garage</button></div>` : ''}
  <div class="opt" style="margin-top:8px"><button class="go" style="min-width:200px" data-a="startwk">Go to ${tr.n}</button><button data-a="simwk" title="Runs practice, qualifying and the races with default calls and the engineer on strategy">Simulate weekend</button></div></div>
  <h3 style="margin-top:20px">Your drivers</h3><div class="grid">${T.d.map(driverCard).join('')}</div></div>
  <div>${last}<div class="card" style="margin-top:${last ? '16px' : '0'}"><h3>Car pace at ${tr.n}</h3><p class="muted small">On paper. Setup work in practice and tyre management decide the rest.</p>
  ${carRank(G).sort((a, b) => carOvr(G, b, tr) - carOvr(G, a, tr)).map(t => { const o = carOvr(G, t, tr); return `<div class="stat" style="grid-template-columns:8em minmax(0,1fr) 3em${t === G.me ? ';font-weight:700' : ''}"><span>${sw(t)}${esc(G.teams[t].name)}</span>${bar((o - 70) * 3.3, TC(t))}<span>${o.toFixed(1)}</span></div>`; }).join('')}</div>
  <div class="card" style="margin-top:16px"><h3>Championship</h3><table>${csOrder(G).slice(0, 6).map((t, i) => `<tr class="${t === G.me ? 'me' : ''}"><td>${i + 1}</td><td>${sw(t)}${esc(G.teams[t].name)}</td><td style="text-align:right">${G.cs[t]}</td></tr>`).join('')}</table></div></div></div>`;
}

// ---------------- weekend ----------------
function stepsBar(W) {
  const st = W.sprint ? [['practice', 'FP1'], ['sq', 'Sprint quali'], ['sprep', 'Sprint'], ['q', 'Qualifying'], ['rprep', 'Race'], ['post', 'Debrief']] : [['practice', 'Practice'], ['q', 'Qualifying'], ['rprep', 'Race'], ['post', 'Debrief']];
  const map = { practice: 'practice', sq: 'sq', sprep: 'sprep', sres: 'sprep', q: 'q', rprep: 'rprep', rres: 'rprep', post: 'post' };
  const cur = W.step === 'live' ? (G.race.kind === 'S' ? 'sprep' : 'rprep') : map[W.step]; const idx = st.findIndex(s => s[0] === cur);
  return `<div class="steps">${st.map((s, i) => `<span class="${i === idx ? 'on' : i < idx ? 'dn' : ''}">${s[1]}</span>`).join('')}</div>`;
}
function weekendView() {
  const W = G.wk; const tr = W.tr;
  const head = `${['live', 'sres', 'rres'].includes(W.step) ? '' : '<div style="float:right"><button class="sm" data-a="simwk">Simulate rest of weekend</button></div>'}<div class="wkhead"><div><h2>${tr.n} GP <span class="muted" style="font-size:.55em">${tr.c} · ${W.temp}°C track</span></h2>${stepsBar(W)}</div>${W.step === 'live' ? '' : trackSvg(tr, 'tmap sm')}</div>`;
  const f = { practice: practiceV, sq: () => qualiV('SQ'), q: () => qualiV('Q'), sprep: () => prepV('S'), rprep: () => prepV('R'), live: liveV, sres: () => resV('S'), rres: () => resV('R') }[W.step];
  return head + f(W);
}
function myPenNote(W) { const l = myDrivers(G).filter(id => W.gridPen[id]); return l.length ? `<div class="alert">${l.map(id => `<p>${SN(id)}: ${W.gridPen[id] > 15 ? 'starts from the back' : W.gridPen[id] + '-place grid drop'} (${esc(W.penNote[id].join(', '))})</p>`).join('')}</div>` : ''; }
function practiceV(W) {
  const done = W.pracDone; const last = W.fpRes[W.fpRes.length - 1]; const sess = W.sess[W.fpi];
  let html = myPenNote(W);
  html += `<div class="hq"><div>`;
  if (!done) {
    const wet = W.wFP[W.fpi];
    html += `<div class="card"><h3>${sess}${W.sess.length > 1 ? ` <span class="muted small">session ${W.fpi + 1} of ${W.sess.length}</span>` : ''} ${wet ? '<span class="tag" style="background:#2f8bff">Wet</span>' : ''}</h3>
    <p class="muted small">Give each car its own run plan. Splitting the work between drivers learns more than doubling up.${W.sprint ? ' Sprint weekend: this is the only practice session.' : ''}</p>
    ${myDrivers(G).map(id => `<div class="planrow"><b>${DNm(id)}</b><div class="opt">${Object.keys(SESS_PLANS).map(k => `<button class="${(W.plans[id] || 'long') === k && !W.rookie[id] ? 'on' : ''}" data-a="plan" data-id="${id}" data-k="${k}" title="${esc(SESS_PLANS[k].d)}">${SESS_PLANS[k].n}</button>`).join('')}</div>
     ${sess === 'FP1' && !G.legends ? rookieOpt(W, id) : ''}<p class="small muted" style="margin:4px 0 0">${W.rookie[id] ? `${DNm(W.rookie[id])} drives this session. Counts toward the rookie FP1 rule.` : esc(SESS_PLANS[W.plans[id] || 'long'].d)}</p></div>`).join('')}
    <button class="go" data-a="runfp">Run ${sess}</button></div>`;
  } else html += `<div class="card"><h3>Practice complete</h3><p>Parc fermé starts with qualifying: the setup is now locked.</p><button class="go" data-a="wkstep" data-k="${W.sprint ? 'sq' : 'q'}">${W.sprint ? 'Sprint qualifying' : 'Qualifying'}</button></div>`;
  if (last) {
    const lr = last.rows.filter(r => r.longAvg).sort((a, b) => a.longAvg - b.longAvg);
    html += `<div class="card" style="margin-top:16px"><h3>${last.s} timesheet</h3><div class="scroll"><table><tr><th>P</th><th>Driver</th><th>Team</th><th>Best</th><th>Laps</th><th>Programme</th></tr>${last.rows.map((r, i) => `<tr class="${r.mine ? 'me' : ''}"><td>${i + 1}</td><td>${DNm(r.id)}${r.id !== r.car ? ' <span class="tag">Rookie</span>' : ''}</td><td>${sw(r.tm)}${esc(G.teams[r.tm].name)}</td><td>${fmtLap(r.t)}</td><td>${r.laps}</td><td class="small">${r.mine ? (r.plan === 'rookie' ? 'Rookie outing' : SESS_PLANS[r.plan].n) : '<span class="muted">—</span>'}${r.note ? ` <span style="color:#ff8a8a">${esc(r.note)}</span>` : ''}</td></tr>`).join('')}</table></div>
    ${lr.length ? `<h3 style="margin-top:14px">Long-run pace</h3><p class="muted small">Average lap on high fuel. Rival figures are estimates: fuel loads are never public.</p><table>${lr.map(r => `<tr class="${r.mine ? 'me' : ''}"><td>${DNm(r.id)}</td><td>${sw(r.tm)}${esc(G.teams[r.tm].name)}</td><td>${fmtLap(r.longAvg)}</td></tr>`).join('')}</table>` : ''}</div>`;
  }
  html += `</div><div><div class="card"><h3>Engineering picture</h3>
   ${myDrivers(G).map(id => `<p style="margin:10px 0 4px"><b>${DNm(id)}</b></p><div class="attr" style="grid-template-columns:8em minmax(0,1fr) 3em"><span>Quali setup</span>${bar(W.setupQ[id] * 100)}<b>${pct(W.setupQ[id])}</b></div><div class="attr" style="grid-template-columns:8em minmax(0,1fr) 3em;margin-top:4px"><span>Race setup</span>${bar(W.setupR[id] * 100)}<b>${pct(W.setupR[id])}</b></div>`).join('')}
   <div class="attr" style="grid-template-columns:8em minmax(0,1fr) 3em;margin-top:14px"><span>Tyre data</span>${bar(W.know * 100, '#ffd400')}<b>${pct(W.know)}</b></div>
   <p class="small muted">More tyre data means tighter tyre-life predictions on the pit wall and slightly better tyre management.</p>
   ${W.unproven ? '<p class="tag r">New parts not validated yet - run an aero test</p>' : ''}</div>
   <div class="card" style="margin-top:16px"><h3>Tyre sets</h3>${myDrivers(G).map(id => `<p class="small"><b>${SN(id)}</b> ${['S', 'M', 'H'].map(c => { const n = setCount(W.sets[id], c); return `${ty(c)} ${n.fresh} new${n.used ? ' + ' + n.used + ' used' : ''}`; }).join(' · ')}</p>`).join('')}</div>
   <div class="card" style="margin-top:16px"><h3>Forecast</h3><p>Qualifying: ${W.fcQ}% rain${W.sprint ? ` · Sprint quali ${W.fcSQ}%` : ''}</p><p>Race: ${W.fc.ch}% · ${esc(W.fc.txt)}${W.fc.heavy ? ' (heavy)' : ''}</p></div></div></div>`;
  return html;
}
function rookieOpt(W, id) {
  const pool = G.academy.map(x => D(x)).filter(Boolean).filter(d => !Object.entries(W.rookie).some(([k, v]) => v === d.id && k !== id));
  if (!pool.length) return `<p class="small muted">Rookie FP1 outings this season: ${G.rookieFP} of 4 required. Sign juniors to your academy in the F2 and F3 tab to run them.</p>`;
  return `<div class="opt" style="margin-top:6px"><span class="small muted">Rookie outing (${G.rookieFP}/4 done):</span>${pool.map(d => `<button class="sm ${W.rookie[id] === d.id ? 'on' : ''}" data-a="rookie" data-id="${id}" data-k="${d.id}">${esc(d.n)}</button>`).join('')}</div>`;
}
function qualiV(kind) {
  const W = G.wk; const S = W.qs && W.qkind === kind ? W.qs : null; const seg = S ? S.seg + 1 : 1; const wet = kind === 'Q' ? W.wQ : W.wSQ;
  const nm = kind === 'Q' ? 'Q' : 'SQ'; const done = kind === 'Q' ? !!W.grid : !!W.sgrid;
  const comp = wet > .3 ? 'I' : kind === 'SQ' && seg < 3 ? 'M' : 'S';
  let html = myPenNote(W) + `<p>${wet ? `<span class="tag" style="background:#2f8bff">Wet session</span>` : '<span class="tag">Dry</span>'} The slowest 6 drop out in ${nm}1 and ${nm}2.${kind === 'SQ' ? ' SQ1 and SQ2 run on mediums, SQ3 on softs.' : ' Q3 runners get one extra set of softs.'} Grid penalties apply after the session.</p>`;
  if (!done) {
    const ids = S ? S.ids.filter(id => D(id).team === G.me) : myDrivers(G);
    html += `<div class="card"><h3>${nm}${seg}</h3>${ids.length ? ids.map(id => { const n = setCount(W.sets[id], comp); return `<div class="planrow"><b>${DNm(id)}</b> <span class="small muted">${ty(comp)} ${n.fresh} new sets left</span>
     <div class="opt"><span class="small muted">Push</span>${Object.keys(RISK).map(r => `<button class="${(W.risk[id] || 'N') === r ? 'on' : ''}" data-a="risk" data-id="${id}" data-k="${r}">${RISK[r].n}</button>`).join('')}
     <span class="small muted" style="margin-left:8px">Runs</span>${[1, 2].map(r => `<button class="${(W.runs[id] || 2) === r ? 'on' : ''}" data-a="runs" data-id="${id}" data-k="${r}">${r} set${r > 1 ? 's' : ''}</button>`).join('')}</div></div>`; }).join('') : '<p class="muted">Neither of your drivers is left in this session.</p>'}
    <p class="muted small">All-in finds about 0.15s but mistakes and crashes are more likely. One run saves a new set for the race but leaves no second chance.</p>
    <button class="go" data-a="qrun" data-k="${kind}">Run ${nm}${seg}</button></div>`;
  }
  if (S) {
    const r = S.res[S.seg]; const n = r.length; const cut = S.seg === 3 ? 0 : 6;
    html += `<div class="card" style="margin-top:16px"><h3>${nm}${S.seg} results</h3><div class="scroll"><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Time</th><th></th></tr>${r.map((x, i) => `<tr class="${D(x.id).team === G.me ? 'me' : ''}" style="${i >= n - cut ? 'opacity:.5' : ''}"><td>${i + 1}</td><td>${DNm(x.id)}</td><td>${sw(D(x.id).team)}${esc(tname(G, D(x.id).team))}</td><td>${fmtLap(x.t)}</td><td class="small muted">${esc(x.note || '')}${i >= n - cut ? ' · out' : ''}</td></tr>`).join('')}</table></div></div>`;
  }
  if (done) {
    const g = kind === 'Q' ? W.grid : W.sgrid; const pole = kind === 'Q' ? W.pole : W.sq.final[0];
    html += `<div class="card" style="margin-top:16px"><h3>${kind === 'Q' ? 'Starting grid' : 'Sprint grid'}</h3><p>Fastest: <b>${DNm(pole)}</b> (${esc(tname(G, D(pole).team))}). ${myDrivers(G).map(id => `${SN(id)} P${g.indexOf(id) + 1}`).join(' · ')}</p>
    <div class="gridlist">${g.map((id, i) => `<span class="${D(id).team === G.me ? 'mine' : ''}">${i + 1} ${sw(D(id).team)}${code(id)}${W.gridPen[id] ? ' <em>pen</em>' : ''}</span>`).join('')}</div>
    <button class="go" data-a="wkstep" data-k="${kind === 'Q' ? 'rprep' : 'sprep'}">${kind === 'Q' ? 'Race prep' : 'Sprint prep'}</button></div>`;
  }
  return html;
}
function lifeEst(W, id, c) { const T = G.teams[G.me]; const d = D(id); return TYRES[c].life / W.tr.wr * (.85 + (T.ch - 70) / 100) * (.85 + (d.tyre - 70) / 100) * (.92 + .16 * (W.setupR[id] || .5)) * (1 - clamp((W.temp - 38) * .006, -.08, .12)); }
function prepV(kind) {
  const W = G.wk; const tr = W.tr; const grid = kind === 'S' ? W.sgrid : W.grid; const laps = kind === 'S' ? Math.max(12, Math.round(tr.laps / 3)) : tr.laps;
  const ws = kind === 'S' ? W.wxS : W.wxR; const wet0 = ws.some(w => w.s === 0); const fc = kind === 'S' ? W.fcS : W.fc;
  W.startC = W.startC || {};
  myDrivers(G).forEach(id => { if (W.startK !== kind || W.start[id] == null) { const c = wet0 ? (ws.find(w => w.s === 0).pk > .75 ? 'W' : 'I') : 'M'; const s = bestSet(W.sets[id], c); W.start[id] = s ? W.sets[id].indexOf(s) : -1; } });
  W.startK = kind; const unc = Math.round((1 - W.know) * 5);
  return `<div class="card"><h3>${kind === 'S' ? 'Sprint' : 'Grand Prix'} · ${laps} laps · ${W.temp}°C track</h3>
  <p>Forecast: ${fc.ch}% rain · ${esc(fc.txt)}. ${wet0 ? '<b>The track is wet at the start.</b>' : ''}</p>
  <p class="small">Engineer's tyre-life estimate (±${unc} laps): Soft ${compoundLabel(tr, 'S')} about <b>${Math.round(lifeEst(W, myDrivers(G)[0], 'S'))}</b> laps, Medium ${compoundLabel(tr, 'M')} about <b>${Math.round(lifeEst(W, myDrivers(G)[0], 'M'))}</b>, Hard ${compoundLabel(tr, 'H')} about <b>${Math.round(lifeEst(W, myDrivers(G)[0], 'H'))}</b>. Pit lane costs about ${tr.pl}s. ${kind === 'R' ? 'Dry races need two different dry compounds.' : 'No stop required in the sprint.'}</p>
  ${myDrivers(G).map(id => { const sets = W.sets[id].map((s, i) => ({ s, i })).filter(x => x.s.w < .95); return `<div class="planrow"><b>P${grid.indexOf(id) + 1} ${DNm(id)}</b>${W.gridPen[id] ? ` <span class="tag r">grid penalty</span>` : ''}
   <div class="opt">${['S', 'M', 'H', 'I', 'W'].map(c => { const best = bestSet(W.sets[id], c); if (!best) return ''; const i = W.sets[id].indexOf(best); return `<button class="${W.start[id] === i ? 'on' : ''}" data-a="stset" data-id="${id}" data-k="${i}">${ty(c)} ${best.w < .02 ? 'New' : 'Used ' + pct(best.w)}</button>`; }).join('')}
   ${sets.filter(x => x.s.u && x.s.w > .02 && !['I', 'W'].includes(x.s.c)).length ? `<span class="small muted">other used sets: ${sets.filter(x => x.s.u && x.s.w > .02 && bestSet(W.sets[id], x.s.c) !== x.s).map(x => `<button class="sm ${W.start[id] === x.i ? 'on' : ''}" data-a="stset" data-id="${id}" data-k="${x.i}">${x.s.c} ${pct(x.s.w)}</button>`).join(' ')}</span>` : ''}</div>
   <label class="small"><input type="checkbox" data-a="autoset" data-id="${id}" ${W.auto[id] ? 'checked' : ''}> Engineer runs the strategy (stops, tyres, modes)</label></div>`; }).join('')}
  <p class="small muted">Battle calls are ${G.battles === 'ask' ? 'on: you decide attack and defence moves in close fights' : 'off: your drivers decide'}. <button class="sm" data-a="battles">${G.battles === 'ask' ? 'Let drivers decide' : 'Ask me'}</button></p>
  <button class="go" data-a="lights" data-k="${kind}" style="min-width:200px">Lights out</button></div>`;
}

// ---------------- live race ----------------
const SPD = { 1: 6400, 2: 3200, 3: 1600, 4: 700 };
function liveV() {
  const R = G.race;
  return `<div class="rhead"><div><span class="lapn" id="lapn"></span> <span class="muted">${R.kind === 'S' ? 'Sprint' : 'Grand Prix'}</span></div><div id="flag"></div><div id="wx" class="small"></div>
  <div class="opt spd">${[['0', 'Pause'], ['1', '0.5x'], ['2', '1x'], ['3', '2x'], ['4', '4x'], ['9', 'Skip to end']].map(([k, n]) => `<button data-a="spd" data-k="${k}" id="spd${k}">${n}</button>`).join('')}</div></div>
  <div id="ask"></div>
  <div class="race"><div><svg id="trk" viewBox="0 0 600 340"><path d="${TRACK_MAPS[R.tr.map]}" fill="none" stroke="#2c2c3a" stroke-width="18" stroke-linejoin="round"/><path id="tpath" d="${TRACK_MAPS[R.tr.map]}" fill="none" stroke="#4a4a5c" stroke-width="2" stroke-dasharray="5 7"/><g id="sf"></g><g id="dots"></g></svg>
   <div class="ctl" id="ctl"></div>
   <div class="card" style="margin-top:12px"><h3>Radio and race control</h3><div class="radio" id="radio"></div></div></div>
  <div class="card tower"><div class="opt" style="margin-bottom:6px"><button class="sm ${RS && RS.int ? '' : 'on'}" data-a="gapmode" data-k="0">Gap</button><button class="sm ${RS && RS.int ? 'on' : ''}" data-a="gapmode" data-k="1">Interval</button></div><table id="tower"></table></div></div>`;
}
function startLive() {
  if (RS && RS.R === G.race) { drawLive(); return; }
  if (RS) cancelAnimationFrame(RS.raf);
  RS = { R: G.race, spd: G.spd || 2, t0: performance.now(), prev: {}, raf: 0, ask: [], int: false };
  G.race.cars.forEach(c => RS.prev[c.id] = c.gap);
  PTH = null; drawLive(); RS.raf = requestAnimationFrame(loop);
}
function nextLap() {
  const R = RS.R;
  if (G.battles === 'ask' && !RS.askedLap) {
    RS.askedLap = true; const calls = battleCalls(G, R);
    if (calls.length) { RS.ask = calls; drawAsk(); return false; }
  }
  RS.askedLap = false;
  R.cars.forEach(c => RS.prev[c.id] = c.gap);
  const ev = raceLap(G, R) || [];
  drawLive();
  if (G.autopause && ev.some(e => ['sc', 'mine', 'radar', 'rain', 'radio', 'red'].includes(e))) { RS.spd = 0; drawSpd(); toast('Paused: ' + (R.log[0] ? R.log[0].txt : 'event')); }
  return true;
}
function loop(now) {
  if (!RS) return; const R = RS.R;
  if (!R.done && RS.spd > 0 && !RS.ask.length) {
    const per = SPD[RS.spd]; const f = (now - RS.t0) / per;
    if (f >= 1) { RS.t0 = now; nextLap(); }
    dots(Math.min(1, f));
  } else dots(R.done ? 1 : (RS.lastF || 0));
  RS.raf = requestAnimationFrame(loop);
}
let PL = null, PTH = null;
function dots(f) {
  const R = RS.R; RS.lastF = f; if (!PTH || !PTH.isConnected) { PTH = $('tpath'); if (!PTH) return; PL = PTH.getTotalLength(); drawSF(); }
  const g = $('dots'); if (!g) return; const base = R.tr.b * (R.sc > 0 ? 1.4 : 1);
  const run = R.cars.filter(c => !c.dnf);
  let h = ''; for (let i = run.length - 1; i >= 0; i--) {
    const c = run[i]; const pg = RS.prev[c.id] ?? c.gap; const gap = pg + (c.gap - pg) * f;
    let p = (f - gap / base) % 1; if (p < 0) p += 1; if (R.done) { p = (1 - gap / base) % 1; if (p < 0) p += 1; }
    const pt = PTH.getPointAtLength(p * PL); const mine = c.mine;
    h += `<g transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})"><circle r="${mine ? 9 : 6}" fill="${TC(c.tm)}" stroke="${mine ? '#fff' : '#000'}" stroke-width="${mine ? 3 : 1.5}"/>${mine || c.pos <= 3 ? `<text y="-13" text-anchor="middle" fill="#fff" font-size="12" font-weight="700" paint-order="stroke" stroke="#000" stroke-width="3">${code(c.id)}</text>` : ''}</g>`;
  }
  g.innerHTML = h;
}
function drawSF() { const a = PTH.getPointAtLength(0), b = PTH.getPointAtLength(4); const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; const nx = -dy / l * 14, ny = dx / l * 14; $('sf').innerHTML = `<line x1="${a.x - nx}" y1="${a.y - ny}" x2="${a.x + nx}" y2="${a.y + ny}" stroke="#fff" stroke-width="4"/>`; }
function wxText(w) { return w < .05 ? 'Dry' : w < .3 ? 'Damp' : w < .75 ? 'Wet' : 'Heavy rain'; }
function drawSpd() { [0, 1, 2, 3, 4].forEach(k => { const b = $('spd' + k); if (b) b.classList.toggle('on', RS.spd === k); }); }
const OPTN = { lunge: ['Late lunge', 'Overtake mode and a dive up the inside. Big chance, big risk.'], clean: ['Clean pass on the straight', 'Overtake mode, pass where it is safe.'], hold: ['Stay behind', 'Sit in his tyre wake, save tyres and battery. Won\'t ask again for a few laps.'],
  hard: ['Defend hard', 'Cover the inside and boost on exit. Risk of contact or a penalty.'], normal: ['Defend normally', 'One move, race clean.'], yield: ['Let him go', 'Don\'t fight. Protects tyres and battery.'] };
function drawAsk() {
  const el = $('ask'); if (!el) return; const b = RS.ask[0];
  if (!b) { el.innerHTML = ''; return; }
  const c = RS.R.cars.find(x => x.id === b.id);
  el.innerHTML = `<div class="askcard"><div><span class="tag y">${b.t === 'att' ? 'Attack' : 'Defend'}</span> <b>${SN(b.id)}</b> is ${b.gap.toFixed(2)}s ${b.t === 'att' ? 'behind' : 'ahead of'} <b>${SN(b.foe)}</b> (${esc(tname(G, D(b.foe).team))}). Battery ${Math.round(c.soc)}%${b.t === 'att' ? ' · overtake mode available' : ''}.</div>
  <div class="askopts">${b.o.map(o => `<button data-a="ans" data-id="${b.id}" data-k="${o.k}"><b>${OPTN[o.k][0]}</b><span>${OPTN[o.k][1]}</span><span class="odds">${b.t === 'att' ? (o.k === 'hold' ? 'No attempt' : `Pass ${pct(o.p)} · contact ${pct(o.risk)}`) : (o.k === 'yield' ? 'Loses the place' : `Keeps place ${pct(1 - o.p)} · contact ${pct(o.risk)}${o.pen ? ' · penalty ' + pct(o.pen) : ''}`)}</span></button>`).join('')}
  <button data-a="ans" data-id="${b.id}" data-k="auto"><b>Driver's call</b><span>Let him read the situation.</span></button></div></div>`;
}
function spark(st) {
  const a = st.slice(-12); if (a.length < 2) return '<span class="small muted">Lap times appear after two laps</span>';
  const mn = Math.min(...a), mx = Math.max(...a); const h = 34, w = 150; const r = Math.max(.3, mx - mn);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="var(--tc)" stroke-width="2" points="${a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / r * (h - 6)).toFixed(1)}`).join(' ')}"/></svg>`;
}
function tyrePanel(R, c) {
  const T = TYRES[c.ty]; const life = tyreLife(G, R, c, c.ty); const mw = { P: 1.4, N: 1, C: .7 }[c.mode];
  const left = Math.max(0, (1 - c.wear) * life / mw); const unc = Math.max(1, Math.round((1 - R.know) * 5));
  const [lo, hi] = T.win; const tPos = clamp((c.temp - (lo - 25)) / ((hi + 25) - (lo - 25)) * 100, 0, 100);
  const st = c.stint; let deg = null; if (st.length >= 4) { const a = st.slice(-4); deg = (a[3] - a[0]) / 3 + .03 * (R.tr.b / 90); }
  const chips = []; if (c.temp < lo) chips.push(['Cold', '#7fc4ff']); else if (c.temp > hi) chips.push(['Overheating', '#ff8a5a']); else chips.push(['In the window', '#3ddc84']);
  if (c.gr > 0) chips.push(['Graining', '#ffcc00']); if (c.bl) chips.push(['Blistering', '#ff4d4d']); if (c.flat) chips.push(['Flat spot', '#ff8a5a']); if (c.wear > 1) chips.push(['Past the cliff', '#ff4d4d']); if (c.dmg) chips.push(['Wing damage', '#ff4d4d']);
  return `<div class="tyre"><div class="tyrehead">${ty(c.ty)}<div><b>${T.n} ${compoundLabel(R.tr, c.ty)}</b> <span class="small muted">${c.age} laps · ${c.w0 < .03 ? 'new set' : 'used set, ' + pct(c.w0) + ' worn at fitting'}</span></div></div>
  <div class="attr" style="grid-template-columns:6em minmax(0,1fr) 5.5em"><span>Life left</span>${bar(100 - Math.min(100, c.wear * 100), c.wear > 1 ? '#ff4d4d' : c.wear > .75 ? '#ffcc00' : '#3ddc84')}<b>${Math.max(0, Math.round(100 - c.wear * 100))}%</b></div>
  <div class="small" style="margin:2px 0 6px">About <b>${Math.round(left)}</b> laps to the cliff (±${unc}) · ${deg == null ? 'deg rate after 4 laps' : `deg <b>${deg >= 0 ? '+' : ''}${deg.toFixed(2)}s</b>/lap`}</div>
  <div class="temp"><span class="small">Surface ${Math.round(c.temp)}°C</span><div class="tbar"><i class="win" style="left:${25 / (hi - lo + 50) * 100}%;width:${(hi - lo) / (hi - lo + 50) * 100}%"></i><i class="cur" style="left:${tPos}%"></i></div><span class="small muted">${lo}-${hi}</span></div>
  <div class="chips">${chips.map(([t, col]) => `<span style="border-color:${col};color:${col}">${t}</span>`).join('')}</div>
  ${spark(c.stint)}</div>`;
}
function drawLive() {
  const R = RS.R; if (!$('lapn')) return;
  $('lapn').textContent = R.done ? 'Finished' : `Lap ${R.lap}/${R.laps}`;
  $('flag').innerHTML = R.done ? '<span class="flag f">Chequered flag</span>' : R.sc > 0 ? `<span class="flag sc">${R.scT === 'SC' ? 'Safety car' : 'Virtual safety car'}</span>` : '<span class="flag g">Green flag</span>';
  const nxt = R.ws.find(w => w.s > R.lap && w.s - R.lap <= 5);
  $('wx').innerHTML = `Track: <b>${wxText(R.wet)}</b>${R.wet > .04 ? ` (${Math.round(R.wet * 100)}%)` : ''} · ${R.temp}°C${nxt ? ` · Radar: rain in about ${Math.max(1, nxt.s - R.lap)} laps` : ''}`;
  drawSpd(); drawAsk();
  const base = R.tr.b;
  $('tower').innerHTML = `<tr><th>P</th><th>Driver</th><th>${RS.int ? 'Int' : 'Gap'}</th><th>Tyre</th><th>Pit</th></tr>` + R.cars.map(c => `<tr class="${c.mine ? 'me' : ''}" style="${c.dnf ? 'opacity:.45' : ''}"><td class="ps">${c.dnf ? '—' : c.pos}</td><td>${sw(c.tm)}<b>${code(c.id)}</b> <span class="small muted">${c.pos < c.grid && !c.dnf ? '▲' + (c.grid - c.pos) : c.pos > c.grid && !c.dnf ? '▼' + (c.pos - c.grid) : ''}</span>${c.om && !c.dnf ? ' <span class="om" title="Overtake mode">OM</span>' : ''}</td>
   <td class="small">${c.dnf ? esc(c.dnf) : c.pos === 1 ? (R.done ? 'Winner' : 'Leader') : RS.int ? '+' + c.int.toFixed(1) : fmtGap(c.gap, base)}${c.pen ? ` <span style="color:#ff8a8a">+${c.pen}s</span>` : ''}${c.inPit && !c.dnf ? ' <span class="tag">PIT</span>' : ''}</td>
   <td>${c.dnf ? '' : ty(c.ty)} <span class="small muted">${c.dnf ? '' : c.age}</span></td><td class="small">${c.pits}</td></tr>`).join('');
  const mine = R.cars.filter(c => c.mine);
  const canSwap = !R.done && (() => { const s = R.cars.filter(c => !c.dnf); for (let i = 1; i < s.length; i++) if (s[i - 1].mine && s[i].mine) return true; return false; })();
  $('ctl').innerHTML = R.done ? `<div class="card"><h3>${DNm(R.cars[0].id)} wins</h3><button class="go" data-a="raceres">Results</button></div>` : mine.map(c => {
    const ahead = R.cars[c.pos - 2], behind = R.cars[c.pos]; const pp = c.dnf ? null : pitProjection(G, R, c); const sets = G.wk.sets[c.id];
    return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">P${c.dnf ? '—' : c.pos} ${SN(c.id)}</h3><span class="small muted">${c.dnf ? esc(c.dnf) : (ahead && !ahead.dnf ? `${code(ahead.id)} +${(c.tot - ahead.tot).toFixed(1)}` : '') + (behind && !behind.dnf ? ` · ${code(behind.id)} -${(behind.tot - c.tot).toFixed(1)}` : '')}</span></div>
    ${c.dnf ? '' : tyrePanel(R, c) + `
    <div class="attr" style="grid-template-columns:6em minmax(0,1fr) 3em;margin-top:8px"><span>Battery</span>${bar(c.soc, c.soc < 20 ? '#ff4d4d' : '#4fb3ff')}<b>${Math.round(c.soc)}%</b></div>
    <div class="ctlrow"><span class="small muted">Energy</span><div class="opt">${[['H', 'Harvest'], ['B', 'Balanced'], ['K', 'Boost']].map(([k, n]) => `<button class="sm ${c.em === k ? 'on' : ''}" data-a="em" data-id="${c.id}" data-k="${k}" ${c.auto ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>
    <div class="ctlrow"><span class="small muted">Tyres</span><div class="opt">${[['C', 'Save'], ['N', 'Normal'], ['P', 'Push']].map(([k, n]) => `<button class="sm ${c.mode === k ? 'on' : ''}" data-a="mode" data-id="${c.id}" data-k="${k}" ${c.auto ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>
    <div class="ctlrow"><span class="small muted">${c.box ? 'Boxing' : 'Box for'}</span><div class="opt">${['S', 'M', 'H', 'I', 'W'].map(t => { const b = bestSet(sets, t); return `<button class="sm ${c.box === t ? 'on' : ''}" data-a="box" data-id="${c.id}" data-k="${t}" ${c.auto || !b ? 'disabled' : ''} title="${b ? (b.w < .02 ? 'new set' : 'used ' + pct(b.w)) : 'none left'}">${ty(t)}<span class="small">${b ? (b.w < .02 ? 'new' : pct(b.w)) : '—'}</span></button>`; }).join('')}</div></div>
    <p class="small proj">${pp ? `Box now: rejoin <b>P${pp.pos}</b>${pp.ahead ? `, ${pp.ahead.gap.toFixed(1)}s behind ${code(pp.ahead.id)}` : ''}${pp.behind ? `, ${pp.behind.gap.toFixed(1)}s ahead of ${code(pp.behind.id)}` : ''}${c.pen ? ` (incl. ${c.pen}s penalty)` : ''}` : ''}</p>
    <label class="small" style="display:block;margin-top:4px"><input type="checkbox" data-a="auto" data-id="${c.id}" ${c.auto ? 'checked' : ''}> Engineer runs strategy</label>`}</div>`;
  }).join('') + (canSwap ? `<div class="card"><h3>Team orders</h3><p class="small muted">Tell the lead car to let the other one through. It will hurt his morale.</p><button data-a="swap">Swap my drivers</button></div>` : '');
  $('radio').innerHTML = R.log.slice(0, 70).map(l => `<p class="${l.m ? 'm' : ''} k-${l.k}"><span class="muted">L${l.l}</span> ${esc(l.txt)}</p>`).join('');
}
function resV(kind) {
  const W = G.wk; const rec = W.res[kind]; const R = G.race;
  const rows = R.cars.map((c, i) => { const p = rec.pts[c.id] || 0; return `<tr class="${c.mine ? 'me' : ''}"><td>${c.dnf ? 'DNF' : i + 1}</td><td>${DNm(c.id)}${R.fl === c.id ? ' <span class="tag" title="Fastest lap">FL</span>' : ''}</td><td>${sw(c.tm)}${esc(tname(G, c.tm))}</td><td>${c.grid}</td><td class="small">${c.dnf ? esc(c.dnf) : i === 0 ? fmtLap(c.tot) : fmtGap(c.gap, R.tr.b)}${c.pen ? ' (incl. ' + c.pen + 's pen)' : ''}</td><td>${c.pits}</td><td><b>${p || ''}</b></td></tr>`; }).join('');
  return `<div class="card"><h3>${kind === 'S' ? 'Sprint' : 'Race'} classification</h3><div class="scroll"><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Grid</th><th>Time / gap</th><th>Stops</th><th>Pts</th></tr>${rows}</table></div>
  ${W.crashCost ? `<p class="small" style="color:#ff8a8a">Crash damage this weekend: ${M(W.crashCost)} (counts against the cost cap)</p>` : ''}
  <p><button class="go" data-a="${kind === 'S' ? 'wkstep' : 'post'}" data-k="q">${kind === 'S' ? 'On to qualifying' : 'Debrief'}</button></p></div>`;
}

// ---------------- factory ----------------
function factoryView() {
  const T = G.teams[G.me]; const pu = G.pu[T.pu]; const works = pu.works === G.me;
  const best = k => Math.max(...Object.values(G.teams).map(t => t[k]));
  const vals = { aero: T.aero, ch: T.ch, pu: pu.r, rel: T.rel }; const bests = { aero: best('aero'), ch: best('ch'), pu: Math.max(...Object.values(G.pu).map(p => p.r)), rel: best('rel') };
  const active = G.projects.filter(p => p.left > 0); const used = T.budget - G.devLeft;
  return `<h2>Factory</h2>
  <div class="hq"><div class="card"><h3>Cost cap ${M(CAP_TOTAL)}</h3>
   <div class="capbar"><i style="width:${CAP_COMMITTED / CAP_TOTAL * 100}%;background:#555"></i><i style="width:${clamp(used, 0, 60) / CAP_TOTAL * 100}%;background:var(--tc)"></i></div>
   <p class="small">Committed (staff, build, operations): <b>${M(CAP_COMMITTED)}</b> · development and repairs so far: <b>${M(used)}</b> · budget left: <b style="color:${G.devLeft < 0 ? '#ff6b6b' : '#7ef0aa'}">${M(G.devLeft)}</b> · room under the cap: <b>${M(COST_CAP - used)}</b></p>
   <p class="small">Your owners fund <b>${M(T.budget)}</b> of the ${M(COST_CAP)} the cap allows for development. ${T.budget < COST_CAP ? 'The big teams spend all of it.' : 'You can spend up to the cap.'}</p>
   <p class="small muted">Crash damage comes out of the same headroom. Overspend up to 5% means a fine and less wind tunnel time next year. More than that costs championship points.</p>
   ${G.capLog.length ? `<details><summary class="small">Spending log</summary><table class="small">${G.capLog.slice(0, 20).map(l => `<tr><td>R${l.r + 1}</td><td>${esc(l.why)}</td><td style="text-align:right">${M(l.cost)}</td></tr>`).join('')}</table></details>` : ''}</div>
  <div class="card"><h3>Wind tunnel: ${G.tunnel} hours left</h3><p class="small muted">Your aero testing allowance is ${Math.round(atr(G, G.me) * 100)}% of the base, set by last year's finish. Aero projects use hours.</p>
   <h3 style="margin-top:14px">Next year's car</h3><p class="small muted">Share of passive development aimed at next year. Gains bank now and arrive at the start of next season.</p>
   <div class="opt">${[0, .25, .5, .75, 1].map(f => `<button class="${Math.abs(G.focus - f) < .01 ? 'on' : ''}" data-a="focus" data-k="${f}">${f * 100}%</button>`).join('')}</div>
   <p class="small">Banked so far: aero <b>+${T.next.aero.toFixed(1)}</b>, chassis <b>+${T.next.ch.toFixed(1)}</b></p></div></div>
  <div class="card" style="margin:16px 0"><h3>Car</h3>${Object.keys(AREAS).map(k => `<div class="stat" style="grid-template-columns:11em minmax(0,1fr) 7em"><span>${AREAS[k]}</span>${bar((vals[k] - 60) * 2.5)}<span><b>${vals[k].toFixed(1)}</b> <span class="small muted">best ${bests[k].toFixed(0)}</span></span></div>`).join('')}
  <p class="small muted">${works ? `You are the ${esc(pu.n)} works team: you develop the power unit, and your customers get your gains too.` : `You are a ${esc(pu.n)} customer. Power-unit gains come from the works team.`}</p></div>
  <h3>Start a project <span class="muted small">(${active.length}/3 running)</span></h3>
  <div class="opt" style="margin-bottom:10px"><button class="${projNext ? '' : 'on'}" data-a="pnext" data-k="0">This year's car</button><button class="${projNext ? 'on' : ''}" data-a="pnext" data-k="1">Next year's car (+20% efficiency, arrives next season)</button></div>
  <div class="grid">${Object.keys(AREAS).filter(a => (a !== 'pu' || works) && (!projNext || a === 'aero' || a === 'ch')).map(a => `<div class="card"><h3>${AREAS[a]}</h3>${Object.keys(SIZES).map(s => {
    const S = SIZES[s]; const e = S.mu * devEff(G, G.me, a) * (projNext ? 1.2 : 1); const dis = G.devLeft < S.cost || active.length >= 3 || G.round >= NR(G) || (a === 'aero' && G.tunnel < S.wt);
    return `<div class="projrow"><span class="small"><b>${S.n}</b><br><span class="muted">${M(S.cost)}${a === 'aero' ? ` · ${S.wt} h tunnel` : ''} · ${Math.max(1, S.races - (G.teams[G.me].fac >= 5 ? 1 : 0))} races · about +${e.toFixed(1)}${s === 'radical' ? ', risky' : ''}</span></span><button data-a="proj" data-k="${a}" data-id="${s}" ${dis ? 'disabled' : ''}>Start</button></div>`;
  }).join('')}</div>`).join('')}</div>
  <h3 style="margin-top:20px">In development</h3>${active.length ? `<div class="card"><table>${active.map(p => `<tr><td>${SIZES[p.size].n}</td><td>${AREAS[p.area]}${p.next ? ' <span class="tag">next year</span>' : ''}</td><td>Arrives in ${p.left} race${p.left > 1 ? 's' : ''}</td></tr>`).join('')}</table></div>` : '<p class="muted">Nothing in the pipeline.</p>'}
  ${facilitiesView(T)}
  ${rulesView()}
  ${engineView(T)}`;
}
function facilitiesView(T) {
  const B = G.builds || [];
  return `<h3 style="margin-top:20px">Facilities <span class="muted small">(built from cash, outside the cap. They take time.)</span></h3>
  <div class="grid">${Object.keys(FACS).map(k => { const b = B.find(x => x.k === k); return `<div class="card"><h3>${FACS[k]}</h3><p style="font-size:24px;font-weight:900;margin:0">${'■'.repeat(T[k])}<span style="opacity:.25">${'■'.repeat(5 - T[k])}</span></p><p class="small muted">${{ tun: 'Aero development rate.', sim: 'Setup quality in practice.', fac: 'Chassis, reliability and PU development. Level 5 delivers parts a race sooner.', pit: 'Faster stops and fewer slow ones.' }[k]}</p>
  ${b ? `<p class="small">Building level ${b.to}: ${b.total - b.left} of ${b.total} races</p>${bar((b.total - b.left) / b.total * 100)}` : T[k] < 5 ? `<button data-a="build" data-k="${k}" ${T.cash < facCost(k, T[k]) || B.length >= 2 ? 'disabled' : ''}>Build level ${T[k] + 1}: ${M(facCost(k, T[k]))}, ${FAC_TIME[k]} races</button>` : '<span class="tag g">Maximum</span>'}</div>`; }).join('')}</div>`;
}
function rulesView() {
  if (G.legends) return '';
  const nm = nextMajor(G.year);
  return `<div class="card" style="margin-top:16px"><h3>Regulations</h3><p class="small">${G.year}: ${esc((G.rules && G.rules.list.join(' · ')) || 'no changes')}</p>
  <p class="small">Next big reset: <b>${nm}</b>${isPuMajor(nm) ? ' (new chassis and new power units' + (nm === 2030 ? ': 2.1-litre turbo V8' : '') + ')' : ' (new chassis rules)'}. In ${nm - G.year} season${nm - G.year > 1 ? 's' : ''}.</p>
  <p class="small muted">At a reset the cars are rebuilt from scratch. What carries over: next-year development you banked, your technical director and heads of department, your facilities and your budget. Plus some luck with the concept. Smaller rule tweaks land every winter, and the FIA can issue technical directives mid-season.</p></div>`;
}
function engineView(T) {
  if (G.legends) return '';
  const p = G.pu[T.pu]; const works = p.works === G.me; const offers = puOffers(G);
  return `<div class="card" style="margin-top:16px"><h3>Power unit: ${esc(p.n)} <span class="muted small">rated ${p.r.toFixed(1)}</span></h3>
  <p class="small">${works ? 'You are the works team.' : `Customer deal until <b>${T.puEnd}</b> · ${M(T.puFee || 0)} a season.`} ${G.pu[T.pu].since ? '' : ''}Suppliers: ${Object.keys(G.pu).map(k => `${esc(G.pu[k].n)} (${puTeams(G, k).map(t => esc(G.teams[t].name)).join(', ')})`).join(' · ')}</p>
  <p class="small muted">Each manufacturer can supply ${supplyLimit(G)} teams${G.year < 2030 ? ', dropping to 2 from 2030' : ''}. Engine makers more than 2% off the best get extra upgrades (ADUO).</p>
  ${!works && T.puEnd <= G.year && G.phase === 'off' ? `<h3>Your deal is up</h3>${offers.map(o => `<div class="projrow"><span class="small"><b>${esc(o.n)}</b> rated ${o.r.toFixed(1)} · ${M(o.fee)}/yr · ${o.chance}% they say yes</span><span>${[2, 3].map(y => `<button class="sm" data-a="pu" data-k="${o.k}" data-id="${y}">${y} yrs</button>`).join(' ')}</span></div>`).join('')}` : ''}
  ${!works ? `<h3 style="margin-top:12px">New manufacturers</h3><p class="small muted">Talk to an engine maker not in F1 yet. If they commit, they arrive as your works partner when the next power unit rules start, with years of development behind them. One approach per season.</p>
  ${MFR_POOL.map(m => { const taken = (G.newMfr || []).find(x => x.id === m.id); return `<div class="projrow"><span class="small"><b>${m.n}</b>${taken ? ` committed to ${esc(G.teams[taken.team].name)} from ${taken.year}` : ''}</span>${taken ? '' : `<button class="sm" data-a="mfr" data-k="${m.id}" ${(G.approached || {})[G.year] ? 'disabled' : ''}>Open talks</button>`}</div>`; }).join('')}` : ''}</div>`;
}

// ---------------- staff ----------------
function staffView() {
  const mine = Object.values(G.staff).filter(s => s.team === G.me);
  const list = Object.values(G.staff).filter(s => s.role === stRole && s.team !== G.me).sort((a, b) => b.r - a.r);
  const sel = stSel && G.staff[stSel] ? staffOffer(G.staff[stSel]) : '';
  const tps = Object.values(G.teams).map(t => ({ t, p: teamTP(G, t.id) }));
  return `<h2>Staff</h2><div class="card" style="margin-bottom:16px"><h3>You</h3><p>Team principal of <b>${esc(G.teams[G.me].name)}</b> · reputation <b>${Math.round(G.mgr.rep)}</b>/100 · ${G.mgr.seasons} season${G.mgr.seasons === 1 ? '' : 's'} · teams: ${G.mgr.teams.map(t => esc(G.teams[t].name)).join(', ')}</p><p class="small muted">Reputation rises when you beat the board's target. It decides which teams call you when a job opens.</p></div>
  <div class="grid">${STAFF_ROLES.map(role => { const all = mine.filter(s => s.role === role); return `<div class="card"><h3>${ROLES[role].n}</h3><p class="small muted">${ROLES[role].d}</p>${all.map(s => `<div class="drv" style="margin:8px 0"><div class="num" style="width:46px;height:46px;font-size:22px">${s.r}</div><div><b>${esc(s.n)}</b>${s.interim ? ' <span class="tag">Interim</span>' : ''}<div class="small muted">${s.nat} · ${s.age} · ${M(s.sal)}/yr · ${s.yrs > 0 ? s.yrs + ' yr' + (s.yrs > 1 ? 's' : '') : 'contract ends'}</div>${(s.join || 0) > G.tick ? `<div class="small" style="color:var(--warn)">Gardening leave: joins in ${s.join - G.tick} races</div>` : ''}${s.leaving ? `<div class="small" style="color:#ff8a8a">Leaving in ${Math.max(0, s.leaving - G.tick)} races</div>` : ''}</div></div>
   <div class="opt">${s.yrs <= 1 && !s.leaving ? `<button class="sm" data-a="srenew" data-id="${s.id}">Renew</button>` : ''}${!s.leaving ? `<button class="sm" data-a="sfire" data-id="${s.id}">Release</button>` : ''}</div>`).join('') || '<p class="small" style="color:#ff8a8a">Vacant - hire someone</p>'}</div>`; }).join('')}</div>
  <h3 style="margin-top:20px">Hire</h3>${sel}
  <div class="opt" style="margin-bottom:10px">${STAFF_ROLES.map(r => `<button class="${stRole === r ? 'on' : ''}" data-a="srole" data-k="${r}">${ROLES[r].n}</button>`).join('')}</div>
  <div class="card scroll"><table><tr><th>Name</th><th>Team</th><th>Age</th><th>Rating</th><th>Salary</th><th></th></tr>${list.map(s => `<tr><td>${esc(s.n)} <span class="small muted">${s.nat}</span>${s.gen && s.age < 41 ? ' <span class="tag">Rising</span>' : ''}</td><td>${s.team ? sw(s.team) + esc(G.teams[s.team].name) : '<span class="muted">Free</span>'}</td><td>${s.age}</td><td><b>${s.r}</b></td><td class="small">${M(s.sal)}</td><td><button class="sm" data-a="ssel" data-id="${s.id}">Approach</button></td></tr>`).join('')}</table></div>
  <h3 style="margin-top:20px">Team principals</h3><div class="card"><table>${tps.map(({ t, p }) => `<tr class="${t.id === G.me ? 'me' : ''}"><td>${sw(t.id)}${esc(t.name)}</td><td>${t.id === G.me ? 'You' : p ? esc(p.n) : '<span class="muted">Vacant</span>'}</td><td>${p && t.id !== G.me ? p.r : ''}</td></tr>`).join('')}</table>
  <p class="small muted" style="margin-top:8px">Available: ${Object.values(G.tps).filter(p => !p.team && !p.away).map(p => esc(p.n)).join(', ') || 'nobody'}</p></div>`;
}
function staffOffer(s) {
  const o = window._so || {}; if (o.id !== s.id) { o.id = s.id; o.sal = +(s.sal * 1.2).toFixed(1); o.yrs = 2; } window._so = o;
  const ch = staffInterest(G, s, o.sal);
  return `<div class="card" style="margin-bottom:16px;border-color:var(--tc)"><h3>${esc(s.n)} <span class="small muted">${ROLES[s.role].n} · rated ${s.r} · ${s.team ? esc(G.teams[s.team].name) : 'free'}</span></h3>
  <div class="opt">${[1, 1.2, 1.5, 2].map(f => { const v = +(s.sal * f).toFixed(1); return `<button class="${Math.abs(o.sal - v) < .05 ? 'on' : ''}" data-a="ssal" data-k="${v}">${M(v)}</button>`; }).join('')}</div>
  <div class="opt" style="margin-top:8px">${[1, 2, 3].map(y => `<button class="${o.yrs === y ? 'on' : ''}" data-a="syrs" data-k="${y}">${y} yr${y > 1 ? 's' : ''}</button>`).join('')}</div>
  <p>Chance he says yes: <b>${ch}%</b>${s.team ? ` · gardening leave: about ${LEAVE[s.role]} races before he starts` : ''}. Whoever holds the role now leaves when he arrives.</p>
  <div class="opt"><button class="go" data-a="shire">Make the offer</button><button data-a="sunsel">Cancel</button></div></div>`;
}

// ---------------- garage: power unit and gearbox ----------------
function garageView() {
  const q = G.fit[G.me] || [];
  return `<h2>Garage</h2><p class="muted">Each driver gets a fixed number of power unit elements and gearboxes per season. Going over the limit means a grid drop: 10 places the first time for an element, 5 places after that (gearbox: 5 places). More than 15 places in one weekend means starting from the back. Worn parts lose power and fail more often. Fitting a fresh unit at a track where passing is easy is a classic tactical penalty.</p>
  <div class="grid">${myDrivers(G).map(id => `<div class="card"><h3>${DNm(id)}</h3><table><tr><th>Element</th><th>Used</th><th>Current unit</th><th></th></tr>${COMP_KEYS.map(k => {
    const c = compOf(G, id)[k]; const queued = q.some(f => f.id === id && f.k === k); const pen = fitPenalty(G, id, k);
    return `<tr><td>${COMP[k].n}</td><td><b style="color:${c.u > COMP[k].max ? '#ff6b6b' : c.u === COMP[k].max ? '#ffcc00' : 'inherit'}">${c.u}</b>/${COMP[k].max}</td><td style="min-width:7em">${c.w >= 1.4 ? '<span class="tag r">Broken</span>' : bar(100 - Math.min(100, c.w * 100), c.w > .9 ? '#ff4d4d' : c.w > .7 ? '#ffcc00' : '#3ddc84')}</td>
    <td>${c.w >= 1.4 ? '<span class="small muted">replaced automatically</span>' : `<button class="sm ${queued ? 'on' : ''}" data-a="fit" data-id="${id}" data-k="${k}">${queued ? 'Queued' : 'Fit new'}${pen ? ` (${pen}p)` : ''}</button>`}</td></tr>`;
  }).join('')}</table><p class="small muted">Power loss from wear: about ${(puLoss(G, id) * 1000).toFixed(0)} ms a lap.</p></div>`).join('')}</div>
  <div class="card" style="margin-top:16px"><h3>Tyre allocation</h3><p class="small">Normal weekends: 13 dry sets (2 hard, 3 medium, 8 soft), 5 intermediates, 2 full wets. Sprint weekends: 12 dry sets (2 hard, 4 medium, 6 soft). Q3 drivers get one extra set of softs. Every set you use in practice and qualifying is one fewer new set for the race.</p></div>`;
}

// ---------------- drivers / market ----------------
function driversView() {
  const T = G.teams[G.me]; const open = marketOpen(G); const seats = seatsNext(G, G.me);
  const list = Object.values(G.drivers).filter(d => !d.pros).filter(d => mkFilter === 'all' ? true : mkFilter === 'fa' ? !d.team && !d.ser : mkFilter === 'jr' ? !!d.ser : d.team && d.team !== G.me).sort((a, b) => drvRating(b) - drvRating(a));
  const sel = mkSel && G.drivers[mkSel] ? offerPanel(G.drivers[mkSel]) : '';
  const tcol = d => d.team ? sw(d.team) + esc(G.teams[d.team].name) : d.ser ? `<span class="tag">${d.ser}</span>${esc(G.jr[d.ser].teams[d.jt].n)}` : '<span class="muted">Free</span>';
  return `<h2>Drivers</h2><div class="grid">${T.d.map(id => driverCard(id) + `<div class="opt" style="margin-top:-6px;margin-bottom:6px">${open && !D(id).leaving ? `<button data-a="sel" data-id="${id}">Extend contract</button><button data-a="rel" data-id="${id}">Release</button>` : ''}</div>`).join('')}</div>
  ${G.me === 'RBR' && G.teams.RB ? `<div class="card" style="margin-top:16px"><h3>Racing Bulls</h3><p class="small muted">Your junior team. You can swap drivers between the two teams at any time - Red Bull always has.</p>${myDrivers(G).map(a => G.teams.RB.d.map(b => `<button class="sm" data-a="rbswap" data-id="${a}" data-k="${b}">Swap ${SN(a)} for ${SN(b)}</button>`).join(' ')).join(' ')}</div>` : ''}
  <div class="card" style="margin:16px 0"><h3>Next season</h3><p>${seats.length ? seats.map(id => DNm(id)).join(' and ') : 'Nobody signed yet'}${seats.length < 2 ? ` · <b style="color:var(--warn)">${2 - seats.length} seat${seats.length === 1 ? '' : 's'} to fill</b>` : ''}</p>
  <p class="small muted">${open ? 'The market is open. Deals made now start next season. Drivers under contract elsewhere need a buyout. F2 drivers jump at an F1 seat.' : `The market opens after round ${SUMR(G) + 1}.`}</p></div>
  ${sel}
  <h3>Driver market</h3><div class="opt" style="margin-bottom:10px">${[['all', 'Everyone'], ['fa', 'Free agents'], ['jr', 'F2 and F3'], ['ct', 'Other F1 teams']].filter(x => !G.legends || x[0] !== 'jr').map(([k, n]) => `<button class="${mkFilter === k ? 'on' : ''}" data-a="mkf" data-k="${k}">${n}</button>`).join('')}</div>
  <div class="card scroll"><table><tr><th>Driver</th><th>Team</th><th>${G.legends ? 'Era' : 'Age'}</th><th>Rating</th><th>Potential</th><th>Contract</th><th>Asks</th><th></th></tr>${list.map(d => `<tr class="${d.team === G.me ? 'me' : ''}"><td>${DNm(d.id)} <span class="small muted">${d.nat}</span>${G.legends ? '' : acadTag(d.id)}</td><td>${tcol(d)}${d.next ? ` <span class="tag">→ ${esc(tname(G, d.next.team))}</span>` : ''}</td><td>${G.legends ? d.era : d.age}</td><td><b>${drvRating(d)}</b></td><td>${!G.legends && d.age <= 25 ? potTxt(d) : ''}${!eligible(G, d) ? ' <span class="tag" title="Not enough super licence points">no SL</span>' : ''}</td><td class="small">${d.team ? d.yrs + ' yr' : ''}</td><td class="small">${M(askSal(d))}</td><td>${d.team !== G.me && open && !d.next ? `<button class="sm" data-a="sel" data-id="${d.id}">Offer</button>` : ''}</td></tr>`).join('')}</table></div>`;
}
function offerPanel(d) {
  const ask = askSal(d); const s = window._os || { sal: ask, yrs: 2 }; if (s.id !== d.id) { s.id = d.id; s.sal = ask; s.yrs = 2; } window._os = s;
  const ch = interest(G, d, s.sal, s.yrs); const bo = buyout(G, d);
  return `<div class="card" style="margin-bottom:16px;border-color:var(--tc)"><h3>${d.team === G.me ? 'Extend' : 'Offer'}: ${esc(d.n)} <span class="muted small">rating ${drvRating(d)} · asks ${M(ask)}/yr</span></h3>
  <div class="small muted">Salary per season</div><div class="opt">${[.8, 1, 1.3, 1.6].map(f => { const v = +(ask * f).toFixed(1); return `<button class="${Math.abs(s.sal - v) < .05 ? 'on' : ''}" data-a="osal" data-k="${v}">${M(v)}</button>`; }).join('')}</div>
  <div class="small muted" style="margin-top:8px">Years</div><div class="opt">${[1, 2, 3].map(y => `<button class="${s.yrs === y ? 'on' : ''}" data-a="oyrs" data-k="${y}">${y}</button>`).join('')}</div>
  <p>Chance he says yes: <b style="font-size:20px">${ch}%</b>${bo ? ` · buyout from ${esc(tname(G, d.team))}: <b>${M(bo)}</b>` : ''}</p>
  <div class="opt"><button class="go" data-a="offer">Make the offer</button><button data-a="unsel">Cancel</button></div></div>`;
}

// ---------------- F2 and F3 ----------------
function potTxt(d) { const r = potRange(G, d); return r ? `<span title="Estimate - scout him for the real figure">${r[0]}-${r[1]}</span>` : `<b>${d.pot}</b>`; }
function acadTag(id) { const a = academyOf(G, id); if (!a) return ''; return a === G.me ? ' <span class="tag g">Your academy</span>' : ` <span class="tag">${esc(famName(G, a))} junior</span>`; }
function juniorsView() {
  const ser = jrTab; const J = G.jr[ser]; const order = jrOrder(G, ser); const cal = jrCal(ser); const last = J.res[J.res.length - 1];
  const done = cal.filter(r => r < G.round).length; const nextR = cal.find(r => r >= G.round);
  const tOrder = Object.keys(J.tpts).sort((a, b) => J.tpts[b] - J.tpts[a]);
  const mine = G.academy.map(id => D(id)).filter(Boolean); const f1 = myDrivers(G).map(id => D(id));
  const pros = Object.values(G.drivers).filter(d => d.pros).sort((a, b) => (potRange(G, b) ? potRange(G, b)[0] : b.pot) - (potRange(G, a) ? potRange(G, a)[0] : a.pot));
  const card = d => { const sl = slp(G, d); const ready = sl >= 40 && drvRating(d) >= 78; const rp = (d.rep || []).slice(-4);
    return `<div class="card"><div class="drv"><div class="num">${drvRating(d)}</div><div><h3 style="margin:0">${DNm(d.id)}</h3><div class="small muted">${d.nat} · ${d.age} · ${d.pros ? esc(d.series) : d.ser ? `${d.ser} · ${esc(G.jr[d.ser].teams[d.jt].n)}` : 'No seat'} · potential ${d.pot}</div></div></div>
    <div class="attr" style="grid-template-columns:7.5em minmax(0,1fr) 3.5em;margin-top:8px"><span>Super licence</span>${bar(Math.min(100, sl / 40 * 100), sl >= 40 ? '#3ddc84' : '#ffcc00')}<b>${sl >= 99 ? 'Yes' : sl + '/40'}</b></div>
    <p class="small" style="margin:6px 0">${ready ? '<span class="tag g">F1 ready</span>' : sl >= 40 ? '<span class="tag">Licence, needs more pace</span>' : '<span class="tag">Not ready</span>'} ${d.ser && J ? `${d.ser} P${jrOrder(G, d.ser).indexOf(d.id) + 1} · ${G.jr[d.ser].pts[d.id] || 0} pts` : ''} · FP1 outings ${d.fp1 || 0}</p>
    ${rp.length ? `<p class="small muted">Recent: ${rp.map(r => `${esc(r.r)} ${r.sp ? 'P' + r.sp : 'DNF'}/${r.fe ? 'P' + r.fe : 'DNF'}`).join(' · ')}</p>` : ''}
    <div class="ctlrow"><span class="small muted">Focus</span><div class="opt">${[['', 'Balanced'], ['pace', 'Pace'], ['rc', 'Racecraft'], ['tyre', 'Tyres'], ['wet', 'Wet'], ['cons', 'Consistency']].map(([k, n]) => `<button class="sm ${(d.focus || '') === k ? 'on' : ''}" data-a="afocus" data-id="${d.id}" data-k="${k}">${n}</button>`).join('')}</div></div>
    <div class="ctlrow"><span class="small muted">Mentor</span><div class="opt"><button class="sm ${!(G.mentor || {})[d.id] ? 'on' : ''}" data-a="amentor" data-id="${d.id}" data-k="">None</button>${f1.map(m => `<button class="sm ${(G.mentor || {})[d.id] === m.id ? 'on' : ''}" data-a="amentor" data-id="${d.id}" data-k="${m.id}">${esc(surname(m.n))}</button>`).join('')}</div></div>
    ${G.phase === 'off' ? `<div class="ctlrow"><span class="small muted">Next year</span><div class="opt">${(d.ser === 'F3' || d.pros ? ['F3', 'F2'] : ['F2']).map(sr => `<select data-a="aseat" data-id="${d.id}" data-k="${sr}"><option value="">Fund ${sr} seat (${sr === 'F2' ? '$1.5M' : '$0.8M'})...</option>${Object.values(G.jr[sr].teams).sort((a, b) => b.s - a.s).map(t => `<option value="${t.id}">${esc(t.n)}</option>`).join('')}</select>`).join('')}</div></div>` : ''}
    <div class="opt" style="margin-top:8px"><button class="sm" data-a="acad" data-id="${d.id}">Release</button></div></div>`; };
  return `<h2>Academy</h2><p class="muted">Your young drivers. Give each a development focus and an F1 mentor, follow their reports, buy them better seats in the off-season, and run them in FP1. Nobody races in F1 without 40 super licence points over three seasons (F2 champion 40, F3 champion 30, FP1 outings 1 each).</p>
  <div class="grid">${mine.map(card).join('') || '<div class="card"><p class="muted">No academy drivers yet. Sign juniors from the F2 and F3 tables below, or prospects from karting and F4.</p></div>'}</div>
  <p class="small muted">${mine.length}/${ACAD_MAX} places · rookie FP1 outings this season ${G.rookieFP}/4</p>
  <h3 style="margin-top:20px">Scouting: karting, F4 and regional prospects</h3><p class="small muted">Potential is a scout's estimate until you send someone to watch ($50k). Prospects you sign get first call on an F3 seat when they turn 16.</p>
  <div class="card scroll"><table><tr><th>Prospect</th><th>Series</th><th>Age</th><th>Rating</th><th>Potential</th><th></th></tr>${pros.map(d => `<tr><td>${DNm(d.id)} <span class="small muted">${d.nat}</span>${acadTag(d.id)}</td><td class="small">${esc(d.series)}</td><td>${d.age}</td><td>${drvRating(d)}</td><td>${potTxt(d)}</td><td class="opt">${potRange(G, d) ? `<button class="sm" data-a="scout" data-id="${d.id}">Scout</button>` : ''}${academyOf(G, d.id) ? '' : `<button class="sm" data-a="acad" data-id="${d.id}">Sign</button>`}</td></tr>`).join('')}</table></div>
  <div class="opt" style="margin:20px 0 12px">${['F2', 'F3'].map(s => `<button class="${jrTab === s ? 'on' : ''}" data-a="jrtab" data-k="${s}">${s}</button>`).join('')}<span class="small muted" style="margin-left:8px">Round ${done} of ${cal.length}${nextR != null && done < cal.length ? ` · next at ${CAL(G)[nextR].n}` : ''}</span></div>
  <div class="hq"><div class="card scroll"><h3>${ser} standings</h3><table><tr><th>P</th><th>Driver</th><th>Team</th><th>Age</th><th>Rtg</th><th>Pot.</th><th>SL</th><th>Pts</th><th></th></tr>${order.map((id, i) => { const d = D(id); const sl = slp(G, d); return `<tr class="${G.academy.includes(id) ? 'me' : ''}"><td>${i + 1}</td><td>${DNm(id)}${d.rookie === G.year ? ' <span class="tag">Rookie</span>' : ''}${acadTag(id)}</td><td class="small">${d.jt ? esc(J.teams[d.jt].n) : '<span class="muted">left</span>'}</td><td>${d.age}</td><td>${drvRating(d)}</td><td>${potTxt(d)}</td><td class="small">${sl >= 99 ? '✓' : sl}</td><td><b>${J.pts[id] || 0}</b></td><td>${G.academy.includes(id) ? '' : `<button class="sm" data-a="acad" data-id="${id}">Sign</button>`}${potRange(G, d) ? ` <button class="sm" data-a="scout" data-id="${id}">Scout</button>` : ''}</td></tr>`; }).join('')}</table></div>
  <div>${last ? `<div class="card"><h3>Latest: ${esc(last.n)}</h3><p class="small">Pole: <b>${DNm(last.q[0])}</b></p><div class="hq2"><div><p class="small muted">Sprint (reversed top ${JR_PTS[ser].rev})</p><ol class="small">${last.sp.slice(0, 8).map(id => `<li>${DNm(id)}</li>`).join('')}</ol></div><div><p class="small muted">Feature race</p><ol class="small">${last.fe.slice(0, 8).map(id => `<li>${DNm(id)}</li>`).join('')}</ol></div></div></div>` : `<div class="card"><h3>Season not started</h3><p class="small muted">${ser} opens at ${CAL(G)[cal[0]].n}.</p></div>`}
  <div class="card" style="margin-top:16px"><h3>Teams</h3><table>${tOrder.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(J.teams[t].n)}</td><td class="small">${J.teams[t].d.map(id => esc(surname(D(id).n))).join(', ')}</td><td><b>${J.tpts[t]}</b></td></tr>`).join('')}</table></div>
  <div class="card" style="margin-top:16px"><h3>Rival academies</h3>${Object.keys(G.acad || {}).map(f => `<p class="small"><b>${esc(famName(G, f))}</b>: ${(G.acad[f] || []).map(id => D(id) ? DNm(id) : '').filter(Boolean).join(', ') || '<span class="muted">none</span>'}</p>`).join('')}</div>
  ${G.jr.hist.length ? `<div class="card" style="margin-top:16px"><h3>Past champions</h3><table>${G.jr.hist.map(h => `<tr><td>${h.y}</td><td>F2: ${esc(h.F2 || '')}</td><td>F3: ${esc(h.F3 || '')}</td></tr>`).join('')}</table></div>` : ''}</div></div>`;
}

// ---------------- driver profile ----------------
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function profile(id) {
  const d = D(id); if (!d) return;
  const s = (G.ss || {})[id]; const st = d.st || {}; const pr = potRange(G, d); const sl = slp(G, d);
  const team = d.team ? `${sw(d.team)}${esc(G.teams[d.team].name)}` : d.ser ? `${d.ser} · ${esc(G.jr[d.ser].teams[d.jt].n)}` : d.pros ? esc(d.series) : 'Free agent';
  const hist = (d.hist || []).map(h => ({ y: h.y, txt: `<td>${h.y}</td><td>${h.team ? sw(h.team) + esc(tname(G, h.team)) : ''}</td><td>F1</td><td>${h.champ ? '<b>Champion</b>' : 'P' + h.pos}</td><td>${h.pts}</td><td>${h.wins}</td><td>${h.pod}</td><td>${h.poles}</td><td>${h.starts}</td><td>${h.avg ?? ''}</td>` }))
    .concat((d.jh || []).map(h => ({ y: h.y, txt: `<td>${h.y}</td><td>${esc(h.team)}</td><td>${h.ser}</td><td>${h.pos === 1 ? '<b>Champion</b>' : 'P' + h.pos}</td><td>${h.pts}</td><td>${h.wins}</td><td></td><td></td><td></td><td></td>` }))).sort((a, b) => b.y - a.y);
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="card prof"><button class="sm close" data-a="closem">Close</button>
  <div class="drv"><div class="num">${drvRating(d)}</div><div><h2 style="margin:0">${esc(d.n)}</h2><div class="small muted">${d.nat} · ${G.legends ? 'peak year ' + d.era : 'age ' + d.age} · ${team}${d.team ? ` · ${d.yrs} yr${d.yrs !== 1 ? 's' : ''} left, ${M(d.sal)}/yr` : ''}</div>${acadTag(id)}${d.note ? `<div class="small muted">${esc(d.note)}</div>` : ''}</div></div>
  <div class="hq" style="margin-top:12px"><div>${[['Pace', 'pace'], ['Racecraft', 'rc'], ['Tyre care', 'tyre'], ['Wet', 'wet'], ['Consistency', 'cons'], ['Morale', 'mor']].map(([n, k]) => `<div class="attr"><span>${n}</span>${bar(k === 'mor' ? d[k] : (d[k] - 50) * 2)}<b>${Math.round(d[k])}</b></div>`).join('')}
   <p class="small">Potential: ${pr ? `${pr[0]}-${pr[1]} (estimate)` : `<b>${d.pot}</b>`} · Super licence: ${sl >= 99 ? 'held' : sl + '/40'}</p></div>
   <div><h3>Career in F1</h3><div class="statgrid">${[['Titles', st.titles || 0], ['Starts', st.starts || 0], ['Wins', st.wins || 0], ['Podiums', st.pod || 0], ['Poles', st.poles || 0], ['Fastest laps', st.fl || 0], ['Points', +(st.pts || 0).toFixed(1)]].map(([n, v]) => `<div><span class="small muted">${n}</span><b>${v}</b></div>`).join('')}</div>
   ${s && s.starts ? `<h3 style="margin-top:10px">${G.year} so far</h3><p class="small">${s.pts} pts · ${pl(s.wins, 'win')} · ${pl(s.pod, 'podium')} · ${pl(s.poles, 'pole')} · ${pl(s.fl, 'fastest lap')} · ${s.dnf} DNF · best P${s.best} · avg finish ${s.fin ? (s.sum / s.fin).toFixed(1) : '—'} · quali vs team-mate ${s.qw}-${s.ql}${s.spw ? ` · ${s.spw} sprint win${s.spw > 1 ? 's' : ''}` : ''}</p>` : ''}</div></div>
  ${hist.length ? `<h3 style="margin-top:12px">Season by season</h3><div class="scroll"><table class="small"><tr><th>Year</th><th>Team</th><th>Series</th><th>Pos</th><th>Pts</th><th>Wins</th><th>Pod</th><th>Poles</th><th>Starts</th><th>Avg</th></tr>${hist.map(h => `<tr>${h.txt}</tr>`).join('')}</table></div>` : ''}
  ${CAREER0[id] && !G.legends ? '<p class="small muted">Career totals include his real record up to the end of 2026.</p>' : ''}
  <div class="opt" style="margin-top:10px">${!d.team && !d.pros && marketOpen(G) || (d.team && d.team !== G.me && marketOpen(G)) ? `<button class="go sm" data-a="profoffer" data-id="${id}">Make an offer</button>` : ''}${!G.legends && !d.team && !academyOf(G, id) ? `<button class="sm" data-a="acad" data-id="${id}">Sign to academy</button>` : ''}${pr ? `<button class="sm" data-a="scout" data-id="${id}">Scout ($50k)</button>` : ''}</div></div>`;
  m.addEventListener('click', e => { if (e.target === m) m.remove(); });
  document.querySelectorAll('.modal').forEach(x => x.remove()); document.body.appendChild(m);
}

// ---------------- stats ----------------
function statsView() {
  const cols = sv === 'season' ? [['n', 'Driver'], ['team', 'Team'], ['pts', 'Pts'], ['wins', 'Wins'], ['pod', 'Pod'], ['poles', 'Poles'], ['fl', 'FL'], ['dnf', 'DNF'], ['best', 'Best'], ['avg', 'Avg'], ['q', 'Quali H2H']]
    : [['n', 'Driver'], ['team', 'Status'], ['titles', 'Titles'], ['starts', 'Starts'], ['wins', 'Wins'], ['pod', 'Pod'], ['poles', 'Poles'], ['fl', 'FL'], ['pts', 'Points'], ['wr', 'Win %']];
  let rows;
  if (sv === 'season') rows = Object.keys(G.ss || {}).filter(id => D(id) && G.ss[id].starts).map(id => { const s = G.ss[id]; return { id, n: D(id).n, team: s.team, pts: s.pts, wins: s.wins, pod: s.pod, poles: s.poles, fl: s.fl, dnf: s.dnf, best: s.best < 99 ? s.best : 99, avg: s.fin ? +(s.sum / s.fin).toFixed(1) : 99, q: s.qw - s.ql, qt: `${s.qw}-${s.ql}` }; });
  else rows = Object.values(G.drivers).filter(d => d.st && d.st.starts).map(d => ({ id: d.id, n: d.n, team: d.team || (d.ser ? d.ser : ''), ...d.st, wr: d.st.starts ? +(d.st.wins / d.st.starts * 100).toFixed(1) : 0 }))
    .concat((G.retired || []).map(r => ({ id: null, n: r.n, team: 'Retired ' + r.last, ...r.st, wr: r.st.starts ? +(r.st.wins / r.st.starts * 100).toFixed(1) : 0 })));
  const asc = ['best', 'avg', 'n'].includes(sSort); rows.sort((a, b) => asc ? (a[sSort] > b[sSort] ? 1 : -1) : (b[sSort] || 0) - (a[sSort] || 0));
  const cell = (r, k) => k === 'n' ? (r.id ? DNm(r.id) : esc(r.n)) : k === 'team' ? (G.teams[r.team] ? sw(r.team) + esc(G.teams[r.team].name) : esc(r.team || '')) : k === 'q' ? r.qt : (k === 'best' || k === 'avg') && r[k] === 99 ? '' : k === 'pts' ? +(+r[k] || 0).toFixed(1) : (r[k] ?? '');
  return `<h2>Stats</h2><div class="opt" style="margin-bottom:12px"><button class="${sv === 'season' ? 'on' : ''}" data-a="sv" data-k="season">${G.year} season</button><button class="${sv === 'all' ? 'on' : ''}" data-a="sv" data-k="all">All time</button><button class="${sv === 'chart' ? 'on' : ''}" data-a="sv" data-k="chart">Title race</button></div>
  ${sv === 'chart' ? chartView() : `<p class="small muted">Click a column to sort. Click a driver for his full record.${sv === 'all' && !G.legends ? ' All-time numbers start from each driver\'s real career up to the end of 2026.' : ''}</p>
  <div class="card scroll"><table><tr>${cols.map(([k, n]) => `<th><a class="dl" data-a="ssort" data-k="${k}">${n}${sSort === k ? ' ▾' : ''}</a></th>`).join('')}</tr>${rows.map(r => `<tr class="${r.team === G.me ? 'me' : ''}">${cols.map(([k]) => `<td>${cell(r, k)}</td>`).join('')}</tr>`).join('')}</table></div>`}`;
}
function chartView() {
  const P = G.prog || []; if (P.length < 2) return '<p class="muted">The chart fills in after a couple of races.</p>';
  const line = (key, ids, colOf, nameOf) => {
    const mx = Math.max(1, ...ids.map(id => P[P.length - 1][key][id] || 0)); const W = 600, H = 240, n = P.length;
    return `<svg viewBox="0 0 ${W + 150} ${H + 40}" class="chart">${[0, .25, .5, .75, 1].map(f => `<line x1="0" x2="${W}" y1="${H - f * H + 10}" y2="${H - f * H + 10}" stroke="#333"/><text x="${W + 4}" y="${H - f * H + 14}" fill="#888" font-size="11">${Math.round(f * mx)}</text>`).join('')}
    ${(() => { const seen = {}; const lab = ids.map(id => ({ id, y: H - (P[n - 1][key][id] || 0) / mx * H + 14 })).sort((a, b) => a.y - b.y); for (let i = 1; i < lab.length; i++) lab[i].y = Math.max(lab[i].y, lab[i - 1].y + 15);
      return ids.map(id => { const c = colOf(id); const dash = seen[c] ? ' stroke-dasharray="6 4"' : ''; seen[c] = 1; const pts = P.map((p, i) => `${(i / (n - 1) * W).toFixed(1)},${(H - (p[key][id] || 0) / mx * H + 10).toFixed(1)}`).join(' ');
        return `<polyline fill="none" stroke="${c}" stroke-width="2.5"${dash} points="${pts}"/><text x="${W + 40}" y="${lab.find(l => l.id === id).y.toFixed(1)}" fill="${c}" font-size="12" font-weight="700">${esc(nameOf(id))}</text>`; }).join(''); })()}</svg>`;
  };
  const tops = Object.keys(P[P.length - 1].d).slice(0, 6); const teams = csOrder(G).slice(0, 6);
  return `<div class="card"><h3>Drivers</h3>${line('d', tops, id => D(id) ? TC(D(id).team) : '#888', id => D(id) ? surname(D(id).n) : id)}</div>
  <div class="card" style="margin-top:16px"><h3>Constructors</h3>${line('c', teams, t => TC(t), t => G.teams[t].name)}</div>`;
}

// ---------------- standings / calendar / news / records / settings ----------------
function standingsView() {
  return `<h2>Standings</h2><div class="hq"><div class="card scroll"><h3>Drivers</h3><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Wins</th><th>Pts</th></tr>${dsOrder(G).filter(id => D(id)).map((id, i) => `<tr class="${D(id).team === G.me ? 'me' : ''}"><td>${i + 1}</td><td>${DNm(id)}</td><td>${D(id).team ? sw(D(id).team) + esc(tname(G, D(id).team)) : ''}</td><td>${G.dw[id] || ''}</td><td><b>${G.ds[id]}</b></td></tr>`).join('')}</table></div>
  <div class="card"><h3>Constructors</h3><table><tr><th>Pos</th><th>Team</th><th>Wins</th><th>Pts</th></tr>${csOrder(G).map((t, i) => `<tr class="${t === G.me ? 'me' : ''}"><td>${i + 1}</td><td>${sw(t)}${esc(G.teams[t].name)}</td><td>${G.cw[t] || ''}</td><td><b>${G.cs[t]}</b></td></tr>`).join('')}</table>
  <p class="small muted">Prize money for P1 is ${M(PRIZE[0])}, falling to ${M(PRIZE[10])} for P11. Board target: P${G.teams[G.me].exp}.</p></div></div>`;
}
function calendarView() {
  return `<h2>${esc(YL(G, G.year))} calendar</h2><div class="card scroll"><table><tr><th>Rd</th><th>Date</th><th></th><th>Grand Prix</th><th>Tyres</th><th>Winner</th><th>Your best</th></tr>${CAL(G).map((t, i) => {
    const r = G.res[i] && G.res[i].R; let best = ''; if (r) { const ps = myDrivers(G).map(id => r.order.indexOf(id)).filter(x => x >= 0); best = ps.length ? 'P' + (Math.min(...ps) + 1) : 'DNF'; }
    return `<tr class="${i === G.round ? 'me' : ''}"><td>${i + 1}</td><td class="small">${DT(G, i)}</td><td>${trackSvg(t, 'tmap xs')}</td><td>${t.n}${t.sp ? ' <span class="tag r">Sprint</span>' : ''}${!G.legends && [8, 11, 16].includes(i) ? ' <span class="tag">Rotating</span>' : ''}${!G.legends && F2_CAL.includes(i) ? ' <span class="tag">F2</span>' : ''}${!G.legends && F3_CAL.includes(i) ? ' <span class="tag">F3</span>' : ''}<div class="small muted">${t.c}</div></td><td class="small">${compoundLabel(t, 'H')}-${compoundLabel(t, 'S')}</td><td>${r ? DNm(r.order[0]) : ''}</td><td>${best}</td></tr>`;
  }).join('')}</table></div>`;
}
function newsView() { const F = { all: () => 1, mkt: n => n.k === 'mkt' || n.k === 'staff' || n.k === 'offer', dev: n => ['dev', 'rules', 'pu', 'cal'].includes(n.k), jr: n => n.k === 'jr', bad: n => ['bad', 'ach', 'good'].includes(n.k) };
  return `<h2>Paddock news</h2><div class="opt" style="margin-bottom:10px">${[['all', 'Everything'], ['mkt', 'Market and staff'], ['dev', 'Factory and rules'], ['jr', 'Juniors'], ['bad', 'Highs and lows']].map(([k, n]) => `<button class="${nf === k ? 'on' : ''}" data-a="nf" data-k="${k}">${n}</button>`).join('')}</div><div class="card feed">${G.news.filter(F[nf]).map(n => `<p><span class="muted small">${n.y} · R${n.r + 1}</span> ${n.k === 'ach' ? '<span class="tag y">Achievement</span>' : n.k === 'mkt' ? '<span class="tag">Market</span>' : n.k === 'dev' ? '<span class="tag g">Factory</span>' : n.k === 'bad' ? '<span class="tag r">Setback</span>' : n.k === 'jr' ? '<span class="tag">Juniors</span>' : ''}${esc(n.s)}</p>`).join('')}</div>`; }
function recordsView() {
  const s = G.stats;
  return `<h2>Records</h2><div class="grid" style="margin-bottom:16px">${[['Starts', s.starts], ['Wins', s.wins], ['Podiums', s.pod], ['Poles', s.poles], ['One-twos', s.onetwo], ['Points', s.pts], ["Drivers' titles", G.titles.wdc], ["Constructors' titles", G.titles.wcc]].map(([n, v]) => `<div class="card"><div class="muted small">${n}</div><div style="font-size:34px;font-weight:900">${v}</div></div>`).join('')}</div>
  <h3>Achievements</h3><div class="grid" style="margin-bottom:16px">${Object.keys(ACH).map(k => `<div class="card" style="${G.ach[k] ? 'border-color:var(--warn)' : 'opacity:.45'}"><b>${ACH[k]}</b><div class="small muted">${G.ach[k] ? `${G.ach[k].y}, round ${G.ach[k].r + 1}` : 'Locked'}</div></div>`).join('')}</div>
  <h3>Seasons</h3>${G.history.length ? `<div class="card scroll"><table><tr><th>Year</th><th>Team</th><th>Finish</th><th>Target</th><th>Wins</th><th>Podiums</th><th>Crash bill</th><th>Champion</th></tr>${G.history.map(h => `<tr><td>${h.year}</td><td>${esc(tname(G, h.team || G.me))}</td><td>P${h.pos}</td><td>P${h.target}</td><td>${h.wins}</td><td>${h.pod}</td><td>${h.crash != null ? M(h.crash) : ''}</td><td>${G.drivers[h.champ] ? DNm(h.champ) : ''}</td></tr>`).join('')}</table></div>` : '<p class="muted">Your first season is still under way.</p>'}`;
}
function saveView() {
  return `<h2>Settings</h2><div class="grid"><div class="card"><h3>Race</h3>
  <label class="chk"><input type="checkbox" data-a="ap" ${G.autopause ? 'checked' : ''}> Pause on safety cars, rain, radio calls and incidents</label>
  <label class="chk"><input type="checkbox" data-a="bt" ${G.battles === 'ask' ? 'checked' : ''}> Ask me in battles (attack and defence calls with odds)</label></div>
  <div class="card"><h3>Save</h3><p class="muted">The game saves in this browser after every session. To move to another device, copy the save code and paste it there.</p>
  <div class="opt"><button data-a="copysave">Copy save code</button><button data-a="dlsave">Download save file</button><label class="btn">Load save file<input type="file" id="impf" accept=".pitwall,.txt,.json" hidden></label></div>
  <textarea id="exp" readonly style="margin-top:10px;height:70px" placeholder="Building code..."></textarea><p class="small muted" id="explen"></p>
  <textarea id="imp" placeholder="Or paste a save code here" style="height:50px"></textarea><button class="sm" data-a="import">Load save code</button></div>
  <div class="card"><h3>New career</h3><p class="muted">This replaces your current save.</p><button data-a="newcareer">Start over</button></div></div>`;
}
function offView() {
  const S = G.offSum; const seats = seatsNext(G, G.me);
  return `<div class="next"><span class="tag">${esc(YL(G, S.year))} review</span><h2 style="margin-top:10px">${esc(G.teams[G.me].name)} finish P${S.pos}</h2>
  <p>${esc(S.verdict)} Target was P${S.target}. Prize money: <b>${M(S.prize)}</b>.</p>
  ${S.breach ? `<p style="color:#ff8a8a">${esc(S.breach)}</p>` : ''}
  <p>Drivers' champion: <b>${S.champ && G.drivers[S.champ] ? DNm(S.champ) : '—'}</b> · Constructors' champion: <b>${esc(G.teams[S.cchamp].name)}</b></p>
  <p>${S.wins} wins · ${S.pod} podiums · ${S.poles} poles · crash damage ${M(S.crash || 0)}</p>${S.ach.map(a => `<p><span class="tag y">Achievement</span>${esc(a)}</p>`).join('')}
  ${S.jr ? `<p class="small">F2 champion: <b>${DNm(S.jr.F2)}</b> · F3 champion: <b>${DNm(S.jr.F3)}</b>${S.jr.up.length ? ` · up to F2: ${esc(S.jr.up.join(', '))}` : ''}</p>` : ''}</div>
  ${(G.offers || []).length ? `<div class="card" style="margin-top:16px;border-color:var(--warn)"><h3>Job offers</h3><p class="small muted">Your reputation is ${Math.round(G.mgr.rep)}. Taking a job means leaving ${esc(G.teams[G.me].name)} now.</p>${G.offers.map(o => { const t = G.teams[o.team]; return `<div class="projrow"><span>${sw(o.team)}<b>${esc(t.name)}</b> <span class="small muted">finished P${csOrder(G).indexOf(o.team) + 1}, car ${carOvr(G, o.team).toFixed(1)}${o.poach ? ' · they want you to walk out on your team' : ''}</span></span><button class="sm" data-a="job" data-k="${o.team}">Accept</button></div>`; }).join('')}</div>` : ''}
  ${!G.legends && G.pu[G.teams[G.me].pu].works !== G.me && G.teams[G.me].puEnd <= G.year ? `<div class="card" style="margin-top:16px;border-color:var(--warn)"><h3>Power unit deal needed</h3><p class="small">Your ${esc(G.pu[G.teams[G.me].pu].n)} contract has run out.</p>${engineView(G.teams[G.me])}</div>` : ''}
  ${Object.values(G.staff).some(s => s.team === G.me && s.expired) ? `<div class="card" style="margin-top:16px;border-color:var(--warn)"><h3>Expiring staff contracts</h3>${Object.values(G.staff).filter(s => s.team === G.me && s.expired).map(s => `<div class="projrow"><span>${esc(s.n)} <span class="small muted">${ROLES[s.role].n}, rated ${s.r}</span></span><button class="sm" data-a="srenew" data-id="${s.id}">Renew</button></div>`).join('')}<p class="small muted">Anyone you don't renew leaves when the new season starts.</p></div>` : ''}
  <div class="card" style="margin-top:16px"><h3>Off-season</h3><p>Your line-up for ${esc(YL(G, G.year + 1))}: ${seats.map(id => DNm(id)).join(' and ') || 'empty'}${seats.length < 2 ? ` · <b style="color:var(--warn)">sign ${2 - seats.length} more in the Drivers tab, or the best free agent goes in the car</b>` : ''}.</p>
  <p class="small muted">Next year's car gets the gains you banked: aero +${G.teams[G.me].next.aero.toFixed(1)}, chassis +${G.teams[G.me].next.ch.toFixed(1)}.</p>
  <div class="opt"><button data-a="tab" data-k="drivers">Driver market</button>${G.legends ? '' : '<button data-a="tab" data-k="juniors">F2 and F3</button>'}<button class="go" data-a="newseason">Start ${esc(YL(G, G.year + 1))}</button></div></div>`;
}
function sackedView() {
  const opts = csOrder(G).slice().reverse().filter(t => t !== G.me).slice(0, G.mgr.rep > 50 ? 3 : 2);
  return `<div class="next"><h2>You have been sacked</h2><p>The ${esc(G.teams[G.me].name)} board has run out of patience. Your reputation drops.</p><p>A few teams at the back are willing to give you a chance:</p>
  <div class="opt">${opts.map(t => `<button class="go" data-a="newjob" data-k="${t}">Join ${esc(G.teams[t].name)}</button>`).join('')}<button data-a="newcareer">Start a new career</button></div></div>`;
}

// ---------------- actions ----------------
const car = id => G.race.cars.find(x => x.id === id);
const A = {
  tab: d => { tab = d.k; mkSel = null; render(); scrollTo(0, 0); },
  tmode: d => { tmode = d.k; render(); },
  newleg: d => { G = newLegends(d.k); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  dpick: d => { draftPick(G, d.id); save(); render(); },
  newgame: d => { G = newGame(d.k); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  continue: () => { G = migrate(loadSave()); fixLive(); tab = 'hq'; save(); render(); },
  import: () => loadCode($('imp').value.trim()),
  dlsave: async () => { const c = await saveCode(G); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/plain' })); a.download = `pitwall-${(G.teams[G.me].name || 'save').replace(/[^\w]+/g, '-').toLowerCase()}-${G.year}-r${G.round + 1}.pitwall`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  startwk: () => { startWeekend(G); render(); scrollTo(0, 0); },
  plan: d => { G.wk.plans[d.id] = d.k; delete G.wk.rookie[d.id]; render(); },
  rookie: d => { if (G.wk.rookie[d.id] === d.k) delete G.wk.rookie[d.id]; else G.wk.rookie[d.id] = d.k; render(); },
  runfp: () => { runPractice(G, G.wk); save(); render(); },
  wkstep: d => { G.wk.step = d.k; render(); scrollTo(0, 0); },
  risk: d => { G.wk.risk[d.id] = d.k; render(); },
  runs: d => { G.wk.runs[d.id] = +d.k; render(); },
  qrun: d => { const W = G.wk; if (W.qkind !== d.k) { W.qkind = d.k; W.qs = null; } const seg = W.qs ? W.qs.seg + 1 : 1; runQuali(G, W, d.k, seg); render(); },
  stset: d => { G.wk.start[d.id] = +d.k; render(); },
  autoset: (d, el) => { G.wk.auto[d.id] = el.checked; },
  battles: () => { G.battles = G.battles === 'ask' ? 'auto' : 'ask'; render(); },
  lights: d => { const W = G.wk; newRace(G, W, d.k); W.step = 'live'; RS = null; render(); scrollTo(0, 0); },
  spd: d => { if (!RS) return; if (d.k === '9') { RS.ask = []; G.race.cars.forEach(c => { if (c.mine) c.auto = true; }); simRaceFast(G, G.race); RS.spd = 0; drawLive(); dots(1); return; } RS.spd = +d.k; if (RS.spd) G.spd = RS.spd; RS.t0 = performance.now(); drawSpd(); },
  gapmode: d => { RS.int = d.k === '1'; $('main').querySelectorAll('[data-a=gapmode]').forEach(b => b.classList.toggle('on', b.dataset.k === d.k)); drawLive(); },
  ans: d => { if (d.k !== 'auto') answerBattle(RS.R, d.id, d.k); if (d.k === 'hold') car(d.id).lastAsk = RS.R.lap + 3; RS.ask.shift(); if (!RS.ask.length) { RS.t0 = performance.now(); if (!RS.spd) RS.spd = 2; nextLap(); } drawAsk(); },
  mode: d => { car(d.id).mode = d.k; drawLive(); },
  em: d => { car(d.id).em = d.k; drawLive(); },
  box: d => { const c = car(d.id); c.box = c.box === d.k ? null : d.k; drawLive(); },
  auto: (d, el) => { const c = car(d.id); c.auto = el.checked; c.box = null; drawLive(); },
  swap: () => { if (teamOrder(G, G.race)) drawLive(); },
  raceres: () => { const R = G.race; applyResult(G, G.wk, R); cancelAnimationFrame(RS.raf); RS = null; G.wk.step = R.kind === 'S' ? 'sres' : 'rres'; save(); render(); scrollTo(0, 0); },
  post: () => { postRace(G, G.wk); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  media: d => { answerMedia(G, +d.k); save(); render(); },
  proj: d => { const e = startProject(G, d.k, d.id, projNext); toast(e || 'Project started.'); save(); render(); },
  pnext: d => { projNext = d.k === '1'; render(); },
  focus: d => { G.focus = +d.k; G.teams[G.me].focus = G.focus; save(); render(); },
  drv: d => profile(d.id),
  closem: () => document.querySelectorAll('.modal').forEach(x => x.remove()),
  profoffer: d => { document.querySelectorAll('.modal').forEach(x => x.remove()); mkSel = d.id; tab = 'drivers'; render(); scrollTo(0, 0); },
  sv: d => { sv = d.k; sSort = d.k === 'all' ? 'wins' : 'pts'; render(); },
  ssort: d => { sSort = d.k; render(); },
  nf: d => { nf = d.k; render(); },
  scout: d => { const e = scout(G, d.id); toast(e || 'Scouted.'); save(); if (document.querySelector('.modal')) profile(d.id); render(); },
  afocus: d => { setFocus(G, d.id, d.k); save(); render(); },
  amentor: d => { setMentor(G, d.id, d.k); save(); render(); },
  rbswap: d => { swapDrivers(G, d.id, d.k, 'mid'); save(); render(); },
  simwk: () => { simWeekend(G); RS = null; save(); render(); scrollTo(0, 0); },
  build: d => { const e = startBuild(G, d.k); toast(e || 'Construction started.'); save(); render(); },
  ev: d => { resolveEvent(G, d.id, d.k); save(); render(); },
  pu: d => { const e = signPU(G, d.k, +d.id); toast(e || 'Deal signed.'); save(); render(); },
  mfr: d => { const e = approachMfr(G, d.k); toast(e || 'They are in!'); save(); render(); },
  job: d => { acceptOffer(G, d.k); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  srole: d => { stRole = d.k; stSel = null; render(); },
  ssel: d => { stSel = d.id; render(); scrollTo(0, document.querySelector('h3:nth-of-type(1)') ? 0 : 0); },
  sunsel: () => { stSel = null; render(); },
  ssal: d => { window._so.sal = +d.k; render(); },
  syrs: d => { window._so.yrs = +d.k; render(); },
  shire: () => { const o = window._so; const r = hireStaff(G, stSel, o.sal, o.yrs); toast(r.msg); if (r.ok) stSel = null; save(); render(); },
  srenew: d => { const e = renewStaff(G, d.id); toast(e || 'Contract renewed.'); save(); render(); },
  sfire: d => { confirmBox(`Release ${G.staff[d.id].n}? Remaining salary is partly paid off.`, () => { fireStaff(G, d.id); aiFillRole(G, G.me, G.staff[d.id] ? G.staff[d.id].role : 'TD'); save(); render(); }); },
  fit: d => { queueFit(G, d.id, d.k); save(); render(); },
  mkf: d => { mkFilter = d.k; render(); },
  sel: d => { mkSel = d.id; render(); },
  unsel: () => { mkSel = null; render(); },
  osal: d => { window._os.sal = +d.k; render(); },
  oyrs: d => { window._os.yrs = +d.k; render(); },
  offer: () => { const s = window._os; const r = offer(G, mkSel, s.sal, s.yrs); toast(r.msg); if (r.ok) mkSel = null; save(); render(); },
  rel: d => { confirmBox(`Release ${G.drivers[d.id].n}? Remaining salary is partly paid off.`, () => { release(G, d.id); save(); render(); }); },
  jrtab: d => { jrTab = d.k; render(); },
  acad: d => { const e = toggleAcademy(G, d.id); toast(e || 'Done.'); save(); document.querySelectorAll('.modal').forEach(x => x.remove()); render(); },
  seasonend: () => { seasonEnd(G); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  newseason: () => { newSeason(G); tab = 'hq'; save(); render(); scrollTo(0, 0); },
  newjob: d => { takeNewJob(G, d.k); tab = 'hq'; save(); render(); },
  newcareer: () => { confirmBox('Start a new career? Your current save will be replaced.', () => { try { localStorage.removeItem(KEY); } catch (e) { } G = null; render(); scrollTo(0, 0); }); },
  copysave: () => { const t = $('exp'); navigator.clipboard && navigator.clipboard.writeText(t.value).then(() => toast('Save code copied.'), () => { t.select(); toast('Select the code and copy it.'); }); },
  ap: (d, el) => { G.autopause = el.checked; save(); },
  bt: (d, el) => { G.battles = el.checked ? 'ask' : 'auto'; save(); }
};
function confirmBox(msg, yes) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="card"><p>${esc(msg)}</p><div class="opt"><button class="go" id="cy">Yes</button><button id="cn">Cancel</button></div></div>`; document.body.appendChild(m);
  m.querySelector('#cy').onclick = () => { m.remove(); yes(); }; m.querySelector('#cn').onclick = () => m.remove();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.tagName === 'INPUT') return; A[b.dataset.a] && A[b.dataset.a](b.dataset, b); });
document.addEventListener('change', e => { if (e.target.id === 'impf' && e.target.files[0]) { e.target.files[0].text().then(loadCode); return; } const sel = e.target.closest('select[data-a=aseat]'); if (sel && sel.value) { const r = fundSeat(G, sel.dataset.id, sel.dataset.k, sel.value); toast(r || 'Seat bought.'); save(); render(); return; } const b = e.target.closest('input[data-a]'); if (!b) return; A[b.dataset.a] && A[b.dataset.a](b.dataset, b); });
document.addEventListener('keydown', e => { if (!RS || !G || !G.race || e.target.tagName === 'TEXTAREA') return; if (e.key === ' ') { e.preventDefault(); RS.spd = RS.spd ? 0 : (G.spd || 2); RS.t0 = performance.now(); drawSpd(); } if (/^[0-4]$/.test(e.key)) { RS.spd = +e.key; if (RS.spd) G.spd = RS.spd; RS.t0 = performance.now(); drawSpd(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(x => x.remove()); });
function fixLive() { if (G && G.wk && G.wk.step === 'live') { G.wk.step = G.race && G.race.kind === 'S' ? 'sprep' : 'rprep'; G.race = null; } }

// boot
render();
}
