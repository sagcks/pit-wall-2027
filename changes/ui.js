// Pit Wall 2027 - all screens and input handling.
{
const KEY='pitwall2027_save_v1';
let G=null,tmode='real',tab='hq',RS=null,toastT=null,mkFilter='all',mkSel=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=x=>(x<0?'-':'')+'$'+Math.abs(x).toFixed(1)+'M';
const D=id=>G.drivers[id];
const DN=id=>D(id)?esc(D(id).n):'—';
const SN=id=>D(id)?esc(surname(D(id).n)):'—';
const code=id=>{const d=D(id);if(!d)return'—';if(d.code)return d.code;return d.id.length===3?d.id:surname(d.n).slice(0,3).toUpperCase();};
const TC=t=>G.teams[t]?G.teams[t].col:'#666';
const ty=t=>`<span class="ty ty-${t}">${t}</span>`;
const sw=t=>`<span class="sw" style="background:${TC(t)}"></span>`;
const bar=(v,col)=>`<div class="bar"><i style="width:${clamp(v,0,100)}%;${col?'background:'+col:''}"></i></div>`;
const fmtGap=(g,base)=>g>=base?`+${Math.floor(g/base)} lap${g>=2*base?'s':''}`:'+'+g.toFixed(1);
function toast(s){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t);}t.textContent=s;clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),3200);}
function save(){if(!G)return;try{localStorage.setItem(KEY,JSON.stringify(G));}catch(e){}}
function loadSave(){try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):null;}catch(e){return null;}}
function setTeamColour(){const c=G?TC(G.me):'#e10600';document.documentElement.style.setProperty('--tc',c);}

// ---------------- top bar ----------------
const TABS=[['hq','Paddock'],['factory','Factory'],['drivers','Drivers'],['standings','Standings'],['calendar','Calendar'],['news','News'],['records','Records'],['save','Save']];
function renderTop(){
 const top=$('top');if(!G){top.hidden=true;return;}top.hidden=false;
 const T=G.teams[G.me];const inWk=!!G.wk;
 top.innerHTML=`<div class="row"><div class="tn"><i></i>${esc(T.name)}</div>
 <span class="kv">${G.legends?'Legends season':'Season'}<b>${G.year}</b></span><span class="kv">Round<b>${Math.min(G.round+1,NR(G))}/${NR(G)}</b></span>
 <span class="kv">Cash<b>${M(T.cash)}</b></span><span class="kv">Cost cap left<b>${M(G.devLeft)}</b></span>
 <span class="kv">Board<b>${Math.round(G.conf)}%</b><span class="conf">${bar(G.conf,G.conf<30?'#ff4d4d':G.conf<55?'#ffcc00':'#3ddc84')}</span></span></div>
 ${inWk?'':`<nav id="tabs">${TABS.map(([k,n])=>`<button data-a="tab" data-k="${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</nav>`}`;
}
function render(){
 setTeamColour();$('hero').hidden=!!G;renderTop();
 const m=$('main');
 if(!G){m.innerHTML=titleView();return;}
 if(G.phase==='draft'){m.innerHTML=draftView();return;}
 if(G.sacked){m.innerHTML=sackedView();return;}
 if(G.wk){m.innerHTML=weekendView();if(G.wk.step==='live')startLive();return;}
 if(G.phase==='off'&&tab==='hq'){m.innerHTML=offView();return;}
 m.innerHTML=({hq:hqView,factory:factoryView,drivers:driversView,standings:standingsView,calendar:calendarView,news:newsView,records:recordsView,save:saveView})[tab]();
}

// ---------------- title ----------------
const DIFF=t=>t.exp<=3?'Title favourite':t.exp<=6?'Midfield fighter':t.exp<=8?'Rebuild job':'Hard mode';
function titleView(){
 const sv=loadSave();const g=newGame('MER');
 return `${sv?`<div class="card" style="margin-bottom:18px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between"><div><h3>Continue your career</h3><span class="muted">${esc(sv.teams[sv.me].name)} · ${esc(YL(sv,sv.year))} · round ${Math.min(sv.round+1,NR(sv))}</span></div><button class="go" data-a="continue">Continue</button></div>`:''}
 <div class="opt" style="margin-bottom:16px"><button class="${tmode==='real'?'on':''}" data-a="tmode" data-k="real">2027 season</button><button class="${tmode==='leg'?'on':''}" data-a="tmode" data-k="leg">Legends</button></div>
 ${tmode==='leg'?legendsPick():`<h2>Choose your team</h2><p class="muted">Car ratings come from how the 2026 season finished. Driver ratings are game estimates.</p>
 <div class="grid">${carRank(g).map(id=>{const t=g.teams[id];const o=carOvr(g,id);return`<button class="pick" style="--c:${t.col}" data-a="newgame" data-k="${id}">
  <div class="nm">${esc(t.name)}</div><div class="muted small">${t.d.map(x=>esc(g.drivers[x].n)).join(' · ')}</div>
  <div class="lv"><span>Car ${o.toFixed(1)}</span><span>${g.pu[t.pu].n} power</span></div>${`<div class="bar" style="margin-top:4px"><i style="width:${(o-70)*4}%;background:${t.col}"></i></div>`}
  <div class="lv"><span>Board target P${t.exp}</span><span>${DIFF(t)}</span></div></button>`;}).join('')}</div>`}
 <div class="card" style="margin-top:18px"><h3>Import a save</h3><textarea id="imp" placeholder="Paste a save code"></textarea><p><button data-a="import">Load save code</button></p></div>`;
}

function legendsPick(){
 const g=newLegends('MP44');
 return`<h2>Legends: choose your car</h2><p class="muted">Eleven championship-winning cars from 1954 to 2023 race on a calendar of classic circuits. Then you draft two drivers from 43 all-time greats, picking in a snake order against the other teams. Ratings are game estimates, set so that every era can compete.</p>
 <div class="grid">${carRank(g).map(id=>{const t=g.teams[id];const o=carOvr(g,id);return`<button class="pick" style="--c:${t.col}" data-a="newleg" data-k="${id}">
  <div class="nm">${esc(t.name)}</div><div class="muted small">${t.yr} · ${esc(g.pu[id].n)} engine · reliability ${t.rel}</div>
  <div class="lv"><span>Car ${o.toFixed(1)}</span><span>Board target P${t.exp}</span></div><div class="bar" style="margin-top:4px"><i style="width:${(o-84)*7}%;background:${t.col}"></i></div></button>`;}).join('')}</div>`;
}
function draftView(){
 const Dr=G.draft;const myTurn=Dr.order[Dr.i]===G.me;const pool=Object.values(G.drivers).filter(d=>!d.team).sort((a,b)=>drvRating(b)-drvRating(a));
 const pickNo=Dr.i+1;
 return`<h2>Legends draft</h2><p>${myTurn?`<b>Your pick</b> · pick ${pickNo} of 22. Choose a driver for the ${esc(G.teams[G.me].name)}.`:'Waiting…'} <span class="muted">Snake order: the team that picks last in round 1 picks first in round 2.</span></p>
 <div class="hq"><div class="card scroll"><table><tr><th>Driver</th><th>Peak</th><th>Titles</th><th>Rating</th><th>Pace</th><th>Racecraft</th><th>Wet</th><th></th></tr>${pool.map(d=>`<tr><td><b>${esc(d.n)}</b> <span class="small muted">${d.nat}</span></td><td>${d.era}</td><td>${d.st.titles||''}</td><td><b>${drvRating(d)}</b></td><td>${d.pace}</td><td>${d.rc}</td><td>${d.wet}</td><td>${myTurn?`<button class="go" data-a="dpick" data-id="${d.id}" style="min-height:36px;padding:4px 12px">Pick</button>`:''}</td></tr>`).join('')}</table></div>
 <div><div class="card"><h3>Teams</h3><table>${Object.keys(G.teams).map(t=>`<tr class="${t===G.me?'me':''}"><td>${sw(t)}${esc(G.teams[t].name)}</td><td class="small">${G.teams[t].d.map(id=>esc(surname(G.drivers[id].n))).join(', ')||'<span class="muted">—</span>'}</td></tr>`).join('')}</table></div>
 <div class="card" style="margin-top:16px"><h3>Draft log</h3><div class="feed">${Dr.log.map(l=>`<p>${esc(l)}</p>`).join('')||'<p class="muted">You pick first.</p>'}</div></div></div></div>`;
}
// ---------------- HQ ----------------
function trackStats(tr){return[['Overtaking',tr.ov*100],['Tyre wear',(tr.wr-.5)*120],['Power sensitivity',tr.pw*100],['Rain chance',tr.rn*200]].map(([n,v])=>`<div class="stat"><span>${n}</span>${bar(v)}<span class="small muted">${v<34?'Low':v<67?'Med':'High'}</span></div>`).join('');}
function driverCard(id){const d=D(id);const r=drvRating(d);
 return`<div class="card"><div class="drv"><div class="num">${r}</div><div><h3 style="margin:0">${DN(id)}</h3><div class="muted small">${d.nat} · ${G.legends?'peak year '+d.era:'age '+d.age} · ${d.yrs>0?d.yrs+' yr'+(d.yrs>1?'s':'')+' left':'out of contract'} · ${M(d.sal)}/yr</div></div></div>
 <div style="margin-top:10px">${[['Pace','pace'],['Racecraft','rc'],['Tyre care','tyre'],['Wet','wet'],['Consistency','cons'],['Morale','mor']].map(([n,k])=>`<div class="attr"><span>${n}</span>${bar(k==='mor'?d[k]:(d[k]-50)*2,k==='mor'?(d.mor<40?'#ff4d4d':d.mor<60?'#ffcc00':'#3ddc84'):'')}<b>${Math.round(d[k])}</b></div>`).join('')}</div>
 ${d.leaving?'<p class="tag r">Leaving at season end</p>':''}${d.next&&d.next.team===G.me?`<p class="tag g">Extended: ${d.next.yrs} yrs at ${M(d.next.sal)}</p>`:''}</div>`;}
function hqView(){
 if(G.round>=NR(G))return`<div class="next"><h2>Season complete</h2><p>The ${esc(YL(G,G.year))} championship is over.</p><button class="go" data-a="seasonend">Season review</button></div>`;
 const tr=CAL(G)[G.round];const T=G.teams[G.me];const ranks=carRank(G);
 const media=G.media?`<div class="card" style="border-color:var(--warn);margin-bottom:16px"><span class="tag y">Media</span><h3 style="margin-top:8px">"${esc(G.media.q)}"</h3><div class="opt">${G.media.o.map((o,i)=>`<button data-a="media" data-k="${i}">${esc(o.t)}</button>`).join('')}</div></div>`:'';
 const ls=G.lastSum;const lr=G.res[G.round-1]&&G.res[G.round-1].R;const last=ls?`<div class="card"><h3>Last race${G.round?' · '+CAL(G)[G.round-1].n:''}</h3>${lr?`<p>${myDrivers(G).map(id=>{const i=lr.order.indexOf(id);return `${SN(id)} <b>${i<0?(lr.dnf[id]?'DNF':'—'):'P'+(i+1)}</b>`;}).join(' · ')}</p>`:''}${ls.obj?`<p>${ls.obj.ok?'<span class="tag g">Bonus won</span>':'<span class="tag r">Bonus missed</span>'}${esc(ls.obj.txt)}</p>`:''}
  <table>${ls.money.map(([n,v])=>`<tr><td>${n}</td><td style="text-align:right;color:${v<0?'#ff8a8a':'#7ef0aa'}">${M(v)}</td></tr>`).join('')}</table>
  ${ls.dev.map(x=>`<p>${SIZES[x.size].n} · ${AREAS[x.area]}: <b style="color:${x.gain<0?'#ff8a8a':'#7ef0aa'}">${x.gain>=0?'+':''}${x.gain.toFixed(1)}</b></p>`).join('')}
  ${ls.ach.map(a=>`<p><span class="tag y">Achievement</span>${esc(a)}</p>`).join('')}
  <p class="muted small">Board confidence ${ls.conf>=0?'+':''}${ls.conf.toFixed(1)}</p></div>`:'';
 return`${media}<div class="hq"><div>
 <div class="next"><div><span class="tag">Round ${G.round+1}</span>${tr.sp?'<span class="tag r">Sprint weekend</span>':''}${tr.st?'<span class="tag">Street circuit</span>':''}</div>
 <h2 style="margin-top:10px">${tr.n} GP</h2><p class="muted" style="margin-top:-6px">${tr.c} · ${DT(G,G.round)}${G.legends?'':' '+G.year} · ${tr.laps} laps</p>
 ${trackStats(tr)}
 ${G.obj?`<p style="margin-top:14px"><span class="tag y">Sponsor bonus ${M(G.obj.bonus)}</span>${esc(G.obj.txt)}</p>`:''}
 <button class="go" style="margin-top:8px;min-width:200px" data-a="startwk">Go to ${tr.n}</button></div>
 <h3 style="margin-top:20px">Your drivers</h3><div class="grid">${T.d.map(driverCard).join('')}</div></div>
 <div>${last}<div class="card" style="margin-top:${last?'16px':'0'}"><h3>Car pace at ${tr.n}</h3><p class="muted small">Your car is P${ranks.indexOf(G.me)+1} of 11 on paper here.</p>
 ${carRank(G).sort((a,b)=>carOvr(G,b,tr)-carOvr(G,a,tr)).map(t=>{const o=carOvr(G,t,tr);return`<div class="stat" style="grid-template-columns:8em minmax(0,1fr) 3em${t===G.me?';font-weight:700':''}"><span>${sw(t)}${esc(G.teams[t].name)}</span>${bar((o-70)*3.3,TC(t))}<span>${o.toFixed(1)}</span></div>`;}).join('')}</div>
 <div class="card" style="margin-top:16px"><h3>Championship</h3><table>${csOrder(G).slice(0,6).map((t,i)=>`<tr class="${t===G.me?'me':''}"><td>${i+1}</td><td>${sw(t)}${esc(G.teams[t].name)}</td><td style="text-align:right">${G.cs[t]}</td></tr>`).join('')}</table></div></div></div>`;
}

// ---------------- weekend ----------------
function stepsBar(W){const st=W.sprint?[['practice','Practice'],['sq','Sprint quali'],['sprep','Sprint'],['q','Qualifying'],['rprep','Race'],['post','Debrief']]:[['practice','Practice'],['q','Qualifying'],['rprep','Race'],['post','Debrief']];
 const map={practice:'practice',sq:'sq',sprep:'sprep',sres:'sprep',q:'q',rprep:'rprep',rres:'rprep',post:'post'};
 let cur=W.step==='live'?(G.race.kind==='S'?'sprep':'rprep'):map[W.step];const idx=st.findIndex(s=>s[0]===cur);
 return`<div class="steps">${st.map((s,i)=>`<span class="${i===idx?'on':i<idx?'dn':''}">${s[1]}</span>`).join('')}</div>`;}
function weekendView(){
 const W=G.wk;const tr=W.tr;const head=`<h2>${tr.n} GP <span class="muted" style="font-size:.55em">${tr.c}</span></h2>${stepsBar(W)}`;
 const f={practice:practiceV,sq:()=>qualiV('SQ'),q:()=>qualiV('Q'),sprep:()=>prepV('S'),rprep:()=>prepV('R'),live:liveV,sres:()=>resV('S'),rres:()=>resV('R'),post:postV}[W.step];
 return head+f(W);
}
function practiceV(W){
 if(W.prog)return`<div class="card"><h3>${PROGS[W.prog].n} complete</h3>
 <div class="attr" style="grid-template-columns:9em minmax(0,1fr) 3em"><span>Qualifying setup</span>${bar(W.setupQ[G.me]*100)}<b>${Math.round(W.setupQ[G.me]*100)}%</b></div>
 <div class="attr" style="grid-template-columns:9em minmax(0,1fr) 3em;margin-top:6px"><span>Race setup</span>${bar(W.setupR[G.me]*100)}<b>${Math.round(W.setupR[G.me]*100)}%</b></div>
 <p class="muted small">A higher qualifying setup means more one-lap pace. A higher race setup means more race pace and longer tyre life.</p>
 <button class="go" data-a="wkstep" data-k="${W.sprint?'sq':'q'}">${W.sprint?'Sprint qualifying':'Qualifying'}</button></div>`;
 return`<p class="muted">Free practice: choose the team's programme. Your simulator level is ${G.teams[G.me].sim}/5.</p>
 <div class="grid">${Object.keys(PROGS).map(k=>`<div class="card"><h3>${PROGS[k].n}</h3><p class="muted">${PROGS[k].d}</p><button class="go" data-a="prac" data-k="${k}">Run this</button></div>`).join('')}</div>
 <div class="card" style="margin-top:16px"><h3>Forecast</h3><p>Qualifying: ${W.fcQ}% chance of rain${W.sprint?` · Sprint qualifying ${W.fcSQ}%`:''}</p><p>Race: ${W.fc.ch}% · ${esc(W.fc.txt)}${W.fc.heavy?' (heavy)':''}</p></div>`;
}
function qualiV(kind){
 const W=G.wk;const S=W.qs&&W.qkind===kind?W.qs:null;const seg=S?S.seg+1:1;const wet=kind==='Q'?W.wQ:W.wSQ;
 const nm=kind==='Q'?'Q':'SQ';
 const done=kind==='Q'?!!W.grid:!!W.sgrid;
 let html=`<p>${wet?`<span class="tag" style="background:#2f8bff">Wet session</span>`:'<span class="tag">Dry</span>'} Two runs per session. The slowest 6 drop out in ${nm}1 and ${nm}2.</p>`;
 if(!done){
  const ids=S?S.ids.filter(id=>D(id).team===G.me):myDrivers(G);
  html+=`<div class="card"><h3>${nm}${seg}: how hard do your drivers push?</h3>${ids.length?ids.map(id=>`<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0"><b style="width:9em">${DN(id)}</b><div class="opt">${Object.keys(RISK).map(r=>`<button class="${(W.risk[id]||'N')===r?'on':''}" data-a="risk" data-id="${id}" data-k="${r}">${RISK[r].n}</button>`).join('')}</div></div>`).join(''):'<p class="muted">Neither of your drivers is left in this session.</p>'}
  <p class="muted small">All-in finds about 0.15s but mistakes and crashes are much more likely. Safe gives up a little time.</p>
  <button class="go" data-a="qrun" data-k="${kind}">Run ${nm}${seg}</button></div>`;
 }
 if(S){const r=S.res[S.seg];const n=r.length;const cut=S.seg===3?0:6;
  html+=`<div class="card" style="margin-top:16px"><h3>${nm}${S.seg} results</h3><div class="scroll"><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Time</th><th></th></tr>${r.map((x,i)=>`<tr class="${D(x.id).team===G.me?'me':''}" style="${i>=n-cut?'opacity:.5':''}"><td>${i+1}</td><td>${DN(x.id)}</td><td>${sw(D(x.id).team)}${esc(tname(G,D(x.id).team))}</td><td>${x.t===Infinity?'No time':fmtLap(x.t)}</td><td class="small muted">${esc(x.note||'')}${i>=n-cut?' · out':''}</td></tr>`).join('')}</table></div></div>`;}
 if(done){const g=kind==='Q'?W.grid:W.sgrid;html+=`<div class="card" style="margin-top:16px"><h3>${kind==='Q'?'Starting grid':'Sprint grid'}</h3><p>Pole: <b>${DN(g[0])}</b> (${esc(tname(G,D(g[0]).team))}). ${myDrivers(G).map(id=>`${SN(id)} P${g.indexOf(id)+1}`).join(' · ')}</p><button class="go" data-a="wkstep" data-k="${kind==='Q'?'rprep':'sprep'}">${kind==='Q'?'Race prep':'Sprint prep'}</button></div>`;}
 return html;
}
const fmtLap=t=>{const m=Math.floor(t/60);return m+':'+(t-m*60).toFixed(3).padStart(6,'0');};
function lifeEst(tr,c){const T=G.teams[G.me];return Math.round(TYRES[c].life/tr.wr*(.85+(T.ch-70)/100)*(.92+.16*(G.wk.setupR[G.me]||.5)));}
function pwFmtTot(s){
 var h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=(s%60).toFixed(1).padStart(4,'0');
 return h?(h+':'+String(m).padStart(2,'0')+':'+sec):(m+':'+sec);
}
function pwEvalStrat(tr,laps,id,stints){
 var d=G.drivers[id],tm=G.teams[G.me];
 var base=carDelta(G,G.me,tr)-((G.wk.setupR[G.me]||.5)-.5)*.15+(95-d.pace)*.035+(65-d.mor)*.002;
 var pitAvg=tr.pl+2.4+(5-tm.pit)*.15;
 var segs=[],cur=[],sIdx=0,wear=0,total=0,maxWear=0;
 for(var L=1;L<=laps;L++){
  var nxt=stints[sIdx+1];
  if(nxt&&L===nxt.pit){
   cur.push({L:L,v:Math.max(0,(1-wear)*100)});
   segs.push({ty:stints[sIdx].ty,pts:cur});
   cur=[];sIdx++;wear=0;total+=pitAvg;
  }
  var ty=stints[sIdx].ty;
  var life=TYRES[ty].life/tr.wr*(.85+(tm.ch-70)/100)*(.85+(d.tyre-70)/100)*(.92+.16*(G.wk.setupR[G.me]||.5));
  cur.push({L:L,v:Math.max(0,(1-wear)*100)});
  wear+=1/life;
  if(wear>maxWear)maxWear=wear;
  var deg=1.4*wear*wear+(wear>1?(wear-1)*15:0);
  total+=tr.b+(base+TYRES[ty].off+deg+(laps-L)*.03)*(tr.b/90);
 }
 if(cur.length)segs.push({ty:stints[sIdx].ty,pts:cur});
 return{stints:stints,segs:segs,total:total,maxWear:maxWear,stops:stints.length-1};
}
function pwRenderStrat(label,tr,laps,id,ev){
 var cols={S:'#ff3b30',M:'#f5c518',H:'#d0d4dc'};
 var pLaps=ev.stints.slice(1).map(function(s){return s.pit;});
 var W=600,H=152,pL=58,pR=14,pT=20,pB=34;
 function x(L){return pL+((L-1)/Math.max(1,laps-1))*(W-pL-pR);}
 function y(v){return pT+(1-v/100)*(H-pT-pB);}
 var midY=(pT+(H-pB))/2;
 var midX=(pL+(W-pR))/2;
 var axes='<line x1="'+pL+'" y1="'+pT+'" x2="'+pL+'" y2="'+y(0)+'" stroke="currentColor" stroke-opacity=".2"/>';
 axes+='<line x1="'+pL+'" y1="'+y(0)+'" x2="'+(W-pR)+'" y2="'+y(0)+'" stroke="currentColor" stroke-opacity=".2"/>';
 axes+='<text x="'+(pL-6)+'" y="'+(pT+4)+'" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">100%</text>';
 axes+='<text x="'+(pL-6)+'" y="'+(H-pB+3)+'" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">0%</text>';
 axes+='<line x1="'+pL+'" y1="'+y(30).toFixed(1)+'" x2="'+(W-pR)+'" y2="'+y(30).toFixed(1)+'" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="2,3"/>';
 axes+='<text x="'+(pL-6)+'" y="'+(y(30)+3).toFixed(1)+'" text-anchor="end" font-size="8.5" fill="currentColor" opacity=".55">30%</text>';
 axes+='<text x="14" y="'+midY.toFixed(1)+'" text-anchor="middle" font-size="9.5" fill="currentColor" opacity=".7" transform="rotate(-90 14 '+midY.toFixed(1)+')">Tyre life (%)</text>';
 axes+='<text x="'+pL+'" y="'+(H-18)+'" font-size="9" fill="currentColor" opacity=".6">L1</text>';
 pLaps.forEach(function(pl){axes+='<text x="'+x(pl).toFixed(1)+'" y="'+(H-18)+'" text-anchor="middle" font-size="9" fill="currentColor" opacity=".7">L'+pl+'</text>';});
 axes+='<text x="'+(W-pR)+'" y="'+(H-18)+'" text-anchor="end" font-size="9" fill="currentColor" opacity=".6">L'+laps+'</text>';
 axes+='<text x="'+midX.toFixed(1)+'" y="'+(H-4)+'" text-anchor="middle" font-size="9.5" fill="currentColor" opacity=".7">Lap</text>';
 var lines=ev.segs.map(function(seg,idx){
  var col=cols[seg.ty]||'#d0d4dc';
  var dStr=seg.pts.map(function(p,i){return (i?'L':'M')+x(p.L).toFixed(1)+','+y(p.v).toFixed(1);}).join(' ');
  var jump='';
  if(idx>0){
   var prev=ev.segs[idx-1].pts[ev.segs[idx-1].pts.length-1];
   var px=x(prev.L).toFixed(1);
   jump='<line x1="'+px+'" y1="'+y(prev.v).toFixed(1)+'" x2="'+x(seg.pts[0].L).toFixed(1)+'" y2="'+y(seg.pts[0].v).toFixed(1)+'" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3,3"/>';
   jump+='<text x="'+px+'" y="'+(pT-6)+'" text-anchor="middle" font-size="9" fill="currentColor" opacity=".8">Pit window</text>';
  }
  return jump+'<path d="'+dStr+'" fill="none" stroke="'+col+'" stroke-width="2.2"/>';
 }).join('');
 var pitTxt=pLaps.length?' (pit '+pLaps.map(function(l){return 'L'+l;}).join(', ')+')':' (no stop)';
 var title=ev.stints.map(function(s){return TYRES[s.ty].n;}).join(' -> ')+pitTxt;
 return '<div style="margin:12px 0"><div style="margin-bottom:4px"><b>'+label+' · Est. '+pwFmtTot(ev.total)+' · '+title+' ('+DN(id)+')</b></div><svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block">'+axes+lines+'</svg></div>';
}
function stratBox(kind,tr,laps){
 var id=myDrivers(G)[0];if(!id)return'';
 var cands=[];
 var dry=['S','M','H'];
 if(kind==='S'){
  dry.forEach(function(ty){cands.push([{ty:ty}]);});
 }
 var pairs=[['S','M'],['M','S'],['S','H'],['H','S'],['M','H'],['H','M']];
 var minP=Math.max(2,Math.floor(laps*.22)),maxP=Math.min(laps-1,Math.ceil(laps*.78));
 for(var p=minP;p<=maxP;p++){
  pairs.forEach(function(pr){cands.push([{ty:pr[0]},{ty:pr[1],pit:p}]);});
 }
 if(kind==='R'&&laps>=24){
  var triples=[];
  dry.forEach(function(a){dry.forEach(function(b){dry.forEach(function(c){
   if(a!==b||b!==c)triples.push([a,b,c]);
  });});});
  var step=laps>45?2:1;
  var p1Min=Math.max(4,Math.floor(laps*.20)),p1Max=Math.floor(laps*.45);
  var p2Max=Math.min(laps-3,Math.ceil(laps*.82));
  for(var p1=p1Min;p1<=p1Max;p1+=step){
   for(var p2=p1+Math.max(5,Math.floor(laps*.20));p2<=p2Max;p2+=step){
    triples.forEach(function(t){cands.push([{ty:t[0]},{ty:t[1],pit:p1},{ty:t[2],pit:p2}]);});
   }
  }
 }
 var all=cands.map(function(st){return pwEvalStrat(tr,laps,id,st);}).sort(function(a,b){return a.total-b.total;});
 var clean=all.filter(function(e){return e.maxWear<=0.7;});
 if(!clean.length&&kind==='R'&&laps>=32){
  var threeCands=[];
  var quads=[['S','M','M','S'],['S','M','H','S'],['M','M','M','S'],['M','H','M','S'],['S','H','H','M'],['M','H','H','S']];
  var q1=Math.round(laps*.25),q2=Math.round(laps*.50),q3=Math.round(laps*.75);
  [-2,0,2].forEach(function(d1){
   [-2,0,2].forEach(function(d2){
    [-2,0,2].forEach(function(d3){
     var a=q1+d1,b=q2+d2,c=q3+d3;
     if(a>=4&&b-a>=6&&c-b>=6&&c<=laps-3){
      quads.forEach(function(q){threeCands.push([{ty:q[0]},{ty:q[1],pit:a},{ty:q[2],pit:b},{ty:q[3],pit:c}]);});
     }
    });
   });
  });
  var threeEval=threeCands.map(function(st){return pwEvalStrat(tr,laps,id,st);}).sort(function(x,y){return x.total-y.total;});
  clean=threeEval.filter(function(e){return e.maxWear<=0.7;});
  if(!clean.length)all=all.concat(threeEval).sort(function(x,y){return x.total-y.total;});
 }
 var pool=clean.length?clean:all;
 var rec=pool[0];
 var alt=pool.find(function(e){
  return e!==rec&&(e.stops!==rec.stops||e.stints.map(function(s){return s.ty;}).join('')!==rec.stints.map(function(s){return s.ty;}).join(''));
 })||pool[1]||rec;
 return pwRenderStrat('Recommended strategy',tr,laps,id,rec)+pwRenderStrat('Alternate strategy',tr,laps,id,alt);
}
function prepV(kind){
 const W=G.wk;const tr=W.tr;const grid=kind==='S'?W.sgrid:W.grid;const laps=kind==='S'?Math.max(15,Math.round(tr.laps/3)):tr.laps;
 const ws=kind==='S'?W.wxS:W.wxR;const wet0=ws.some(w=>w.s===0);const fc=kind==='S'?W.fcS:W.fc;
 W.auto=W.auto||{};
 myDrivers(G).forEach(id=>{if(!W.start[id]||W.startK!==kind)W.start[id]=wet0?(ws.find(w=>w.s===0).pk>.75?'W':'I'):(kind==='S'?'M':'M');});W.startK=kind;
 return`<div class="card"><h3>${kind==='S'?'Sprint':'Grand Prix'} · ${laps} laps</h3>
 <p>Forecast: ${fc.ch}% rain · ${esc(fc.txt)}. ${wet0?'<b>The track is wet at the start.</b>':''}</p>
 <p class="muted small">Engineer's tyre estimate here: Soft about ${lifeEst(tr,'S')} laps, Medium about ${lifeEst(tr,'M')}, Hard about ${lifeEst(tr,'H')}. Pit lane costs about ${tr.pl}s. ${kind==='R'?'In a dry race you must use two different dry compounds.':'No pit stop is required in the sprint.'}</p>
 ${myDrivers(G).map(id=>`<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0;padding-top:10px;border-top:1px solid var(--line)"><b style="width:10em">P${grid.indexOf(id)+1} ${DN(id)}</b>
  <div class="opt">${['S','M','H','I','W'].map(t=>`<button class="${W.start[id]===t?'on':''}" data-a="stty" data-id="${id}" data-k="${t}">${ty(t)} ${TYRES[t].n}</button>`).join('')}</div>
  <label class="small"><input type="checkbox" data-a="autoset" data-id="${id}" ${W.auto[id]?'checked':''}> Let the engineer run his strategy</label></div>`).join('')}
 ${stratBox(kind,tr,laps)}
 <button class="go" data-a="lights" data-k="${kind}" style="min-width:200px">Lights out</button></div>`;
}

// ---------------- live race ----------------
const TRK="M90,300 L430,300 C500,300 540,262 540,214 C540,168 500,152 462,152 L392,152 C356,152 344,128 360,104 L392,60 C408,34 392,18 360,18 L182,18 C138,18 118,40 118,72 L118,122 C118,154 98,166 78,176 C46,192 34,218 34,246 C34,276 56,300 90,300 Z";
function liveV(W){
 const R=G.race;
 return`<div class="rhead"><div><span class="lapn" id="lapn"></span> <span class="muted">${R.kind==='S'?'Sprint':'Grand Prix'}</span></div><div id="flag"></div><div id="wx" class="small"></div>
 <div class="opt spd">${[['0','Pause'],['1','1x'],['2','2x'],['4','4x'],['9','Skip to end']].map(([k,n])=>`<button data-a="spd" data-k="${k}" id="spd${k}">${n}</button>`).join('')}</div></div>
 <div class="race"><div><svg id="trk" viewBox="0 0 580 330"><path d="${TRK}" fill="none" stroke="#2c2c3a" stroke-width="26" stroke-linejoin="round"/><path id="tpath" d="${TRK}" fill="none" stroke="#4a4a5c" stroke-width="2" stroke-dasharray="6 8"/>
  <line x1="300" y1="286" x2="300" y2="314" stroke="#fff" stroke-width="4"/><text x="290" y="326" fill="#888" font-size="11" text-anchor="end">START / FINISH</text><g id="dots"></g></svg>
  <div class="ctl" id="ctl"></div>
  <div class="card" style="margin-top:12px"><h3>Radio and race control</h3><div class="radio" id="radio"></div></div></div>
 <div class="card tower"><table id="tower"></table></div></div>`;
}
function startLive(){
 if(RS&&RS.R===G.race){drawLive();return;}
 if(RS)cancelAnimationFrame(RS.raf);
 RS={R:G.race,spd:1,t0:performance.now(),prev:{},raf:0,paused:false};
 G.race.cars.forEach(c=>RS.prev[c.id]=c.gap);
 drawLive();RS.raf=requestAnimationFrame(loop);
}
const SPD={1:1100,2:550,4:220};
function loop(now){
 if(!RS)return;const R=RS.R;
 if(!R.done&&RS.spd>0){const per=SPD[RS.spd];const f=(now-RS.t0)/per;
  if(f>=1){RS.t0=now;R.cars.forEach(c=>RS.prev[c.id]=c.gap);const ev=raceLap(G,R)||[];
   drawLive();
   if(G.autopause&&ev.some(e=>['sc','mine','radar','rain','radio'].includes(e))){RS.spd=0;drawSpd();toast('Paused: '+(R.log[0]?R.log[0].txt:'event'));}
   if(R.done){drawLive();}}
  dots(Math.min(1,f));}
 else dots(R.done?1:(RS.lastF||0));
 RS.raf=requestAnimationFrame(loop);
}
let PL=null,PTH=null;
function dots(f){
 const R=RS.R;RS.lastF=f;if(!PTH||!PTH.isConnected){PTH=$('tpath');if(!PTH)return;PL=PTH.getTotalLength();}
 const g=$('dots');if(!g)return;const base=R.tr.b*(R.sc>0?1.4:1);
 const run=R.cars.filter(c=>!c.dnf);
 let h='';for(let i=run.length-1;i>=0;i--){const c=run[i];const pg=RS.prev[c.id]??c.gap;const gap=pg+(c.gap-pg)*f;
  let p=((R.lap%1)+f-gap/base)%1;if(p<0)p+=1;if(R.done)p=(1-gap/base)%1;
  const pt=PTH.getPointAtLength(((p+.42)%1)*PL);const mine=c.mine;
  h+=`<g transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})"><circle r="${mine?10:7}" fill="${TC(c.tm)}" stroke="${mine?'#fff':'#000'}" stroke-width="${mine?3:1.5}"/>${mine||c.pos<=3?`<text y="-14" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">${code(c.id)}</text>`:''}</g>`;}
 g.innerHTML=h;
}
function wxText(w){return w<.05?'Dry':w<.3?'Damp':w<.75?'Wet':'Heavy rain';}
function drawSpd(){[0,1,2,4].forEach(k=>{const b=$('spd'+k);if(b)b.classList.toggle('on',RS.spd===k);});}
function drawLive(){
 const R=RS.R;if(!$('lapn'))return;
 $('lapn').textContent=R.done?'Finished':`Lap ${R.lap}/${R.laps}`;
 $('flag').innerHTML=R.done?'<span class="flag f">Chequered flag</span>':R.sc>0?`<span class="flag sc">${R.scT==='SC'?'Safety car':'Virtual safety car'}</span>`:'<span class="flag g">Green flag</span>';
 const nxt=R.ws.find(w=>w.s>R.lap&&w.s-R.lap<=5);
 $('wx').innerHTML=`Track: <b>${wxText(R.wet)}</b>${R.wet>.04?` (${Math.round(R.wet*100)}%)`:''}${nxt?` · Radar: rain in about ${Math.max(1,nxt.s-R.lap+RI(-1,1))} laps`:''}`;
 drawSpd();
 const base=R.tr.b;
 $('tower').innerHTML=`<tr><th>P</th><th>Driver</th><th>Gap</th><th>Tyre</th><th>Pits</th></tr>`+R.cars.map(c=>`<tr class="${c.mine?'me':''}" style="${c.dnf?'opacity:.45':''}"><td class="ps">${c.dnf?'—':c.pos}</td><td>${sw(c.tm)}<b>${code(c.id)}</b> <span class="small muted">${c.pos<c.grid&&!c.dnf?'▲'+(c.grid-c.pos):c.pos>c.grid&&!c.dnf?'▼'+(c.pos-c.grid):''}</span></td>
  <td class="small">${c.dnf?esc(c.dnf):c.pos===1?(R.done?'Winner':'Leader'):fmtGap(c.gap,base)}${c.pen?` <span style="color:#ff8a8a">+${c.pen}s</span>`:''}${c.inPit&&!c.dnf?' <span class="tag">PIT</span>':''}</td>
  <td>${c.dnf?'':ty(c.ty)} <span class="small muted">${c.dnf?'':c.age}</span></td><td class="small">${c.pits}</td></tr>`).join('');
 const mine=R.cars.filter(c=>c.mine);
 const canSwap=!R.done&&(()=>{const s=R.cars.filter(c=>!c.dnf);for(let i=1;i<s.length;i++)if(s[i-1].mine&&s[i].mine)return true;return false;})();
 $('ctl').innerHTML=R.done?`<div class="card"><h3>${DN(R.cars[0].id)} wins</h3><button class="go" data-a="raceres">Results</button></div>`:mine.map(c=>{
  const ahead=R.cars[c.pos-2],behind=R.cars[c.pos];
  return`<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h3 style="margin:0">P${c.dnf?'—':c.pos} ${SN(c.id)}</h3><span class="small muted">${c.dnf?esc(c.dnf):(ahead&&!ahead.dnf?`${code(ahead.id)} +${(c.tot-ahead.tot).toFixed(1)}`:'')+(behind&&!behind.dnf?` · ${code(behind.id)} -${(behind.tot-c.tot).toFixed(1)}`:'')}</span></div>
  ${c.dnf?'':`<div style="display:flex;gap:8px;align-items:center;margin:8px 0">${ty(c.ty)}<div style="flex:1">${bar(100-Math.min(100,c.wear*100),c.wear>1?'#ff4d4d':c.wear>.75?'#ffcc00':'#3ddc84')}</div><span class="small">${Math.max(0,Math.round(100-c.wear*100))}% · ${c.age} laps</span></div>
  <div class="small muted">Driving mode</div><div class="opt">${[['C','Save'],['N','Normal'],['P','Push']].map(([k,n])=>`<button class="${c.mode===k?'on':''}" data-a="mode" data-id="${c.id}" data-k="${k}" ${c.auto?'disabled':''}>${n}</button>`).join('')}</div>
  <div class="small muted" style="margin-top:6px">${c.box?`Boxing this lap for ${TYRES[c.box].n} · tap again to cancel`:'Box for'}</div><div class="opt">${['S','M','H','I','W'].map(t=>`<button class="${c.box===t?'on':''}" data-a="box" data-id="${c.id}" data-k="${t}" ${c.auto?'disabled':''}>${ty(t)}</button>`).join('')}</div>
  <label class="small" style="display:block;margin-top:8px"><input type="checkbox" data-a="auto" data-id="${c.id}" ${c.auto?'checked':''}> Engineer runs strategy</label>`}</div>`;}).join('')+(canSwap?`<div class="card"><h3>Team orders</h3><p class="small muted">Tell the lead car to let the other one through. It will hurt his morale.</p><button data-a="swap">Swap my drivers</button></div>`:'');
 $('radio').innerHTML=R.log.slice(0,60).map(l=>`<p class="${l.m?'m':''} k-${l.k}"><span class="muted">L${l.l}</span> ${esc(l.txt)}</p>`).join('');
}
function resV(kind){
 const W=G.wk;const rec=W.res[kind];const R=G.race;
 const rows=R.cars.map((c,i)=>{const p=rec.pts[c.id]||0;return`<tr class="${c.mine?'me':''}"><td>${c.dnf?'DNF':i+1}</td><td>${DN(c.id)}</td><td>${sw(c.tm)}${esc(tname(G,c.tm))}</td><td>${c.grid}</td><td class="small">${c.dnf?esc(c.dnf):i===0?fmtLap(c.tot):fmtGap(c.gap,R.tr.b)}${c.pen?' (incl. '+c.pen+'s pen)':''}</td><td>${c.pits}</td><td><b>${p||''}</b></td></tr>`;}).join('');
 return`<div class="card"><h3>${kind==='S'?'Sprint':'Race'} classification</h3><div class="scroll"><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Grid</th><th>Time / gap</th><th>Stops</th><th>Pts</th></tr>${rows}</table></div>
 <p><button class="go" data-a="${kind==='S'?'wkstep':'post'}" data-k="q">${kind==='S'?'On to qualifying':'Debrief'}</button></p></div>`;
}
function postV(){return'';}

// ---------------- factory ----------------
function factoryView(){
 const T=G.teams[G.me];const pu=G.pu[T.pu];const works=pu.works===G.me;
 const best=k=>Math.max(...Object.values(G.teams).map(t=>t[k]));
 const vals={aero:T.aero,ch:T.ch,pu:pu.r,rel:T.rel};const bests={aero:best('aero'),ch:best('ch'),pu:Math.max(...Object.values(G.pu).map(p=>p.r)),rel:best('rel')};
 const active=G.projects.filter(p=>p.left>0);
 return`<h2>Factory</h2><p class="muted">Development budget under the cost cap: <b style="color:#fff">${M(G.devLeft)}</b> of ${M(COST_CAP)} left this season. Wind tunnel time depends on last year's finish: your efficiency is ${Math.round(atr(G,G.me)*100)}%.</p>
 <div class="card" style="margin-bottom:16px"><h3>Car</h3>${Object.keys(AREAS).map(k=>`<div class="stat" style="grid-template-columns:11em minmax(0,1fr) 7em"><span>${AREAS[k]}</span>${bar((vals[k]-60)*2.5)}<span><b>${vals[k].toFixed(1)}</b> <span class="small muted">best ${bests[k].toFixed(0)}</span></span></div>`).join('')}
 <p class="small muted">${works?`You are the ${esc(pu.n)} works team: you can develop the power unit, and your customers get your gains too.`:`You are a ${esc(pu.n)} customer. Power-unit gains come from the works team.`}</p></div>
 <h3>Start a project <span class="muted small">(${active.length}/3 running)</span></h3>
 <div class="grid">${Object.keys(AREAS).filter(a=>a!=='pu'||works).map(a=>`<div class="card"><h3>${AREAS[a]}</h3>${Object.keys(SIZES).map(s=>{const S=SIZES[s];const e=S.mu*devEff(G,G.me,a);return`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0"><span class="small"><b>${S.n}</b><br><span class="muted">${M(S.cost)} · ${Math.max(1,S.races-(T.fac>=5?1:0))} races · about +${e.toFixed(1)}${s==='radical'?', risky':''}</span></span><button data-a="proj" data-k="${a}" data-id="${s}" ${G.devLeft<S.cost||active.length>=3||G.round>=24?'disabled':''}>Start</button></div>`;}).join('')}</div>`).join('')}</div>
 <h3 style="margin-top:20px">In development</h3>${active.length?`<div class="card"><table>${active.map(p=>`<tr><td>${SIZES[p.size].n}</td><td>${AREAS[p.area]}</td><td>Arrives in ${p.left} race${p.left>1?'s':''}</td></tr>`).join('')}</table></div>`:'<p class="muted">Nothing in the pipeline.</p>'}
 <h3 style="margin-top:20px">Facilities <span class="muted small">(paid from cash, outside the cap)</span></h3>
 <div class="grid">${Object.keys(FACS).map(k=>`<div class="card"><h3>${FACS[k]}</h3><p style="font-size:24px;font-weight:900;margin:0">${'■'.repeat(T[k])}<span style="opacity:.25">${'■'.repeat(5-T[k])}</span></p><p class="small muted">${{tun:'Better aero development.',sim:'Better practice setups.',fac:'Better chassis, PU and reliability development. Level 5 delivers parts a race sooner.',pit:'Faster stops and fewer slow ones.'}[k]}</p>${T[k]<5?`<button data-a="fac" data-k="${k}" ${T.cash<facCost(T[k])?'disabled':''}>Upgrade for ${M(facCost(T[k]))}</button>`:'<span class="tag g">Maximum</span>'}</div>`).join('')}</div>`;
}

// ---------------- drivers / market ----------------
function driversView(){
 const T=G.teams[G.me];const open=marketOpen(G);const seats=seatsNext(G,G.me);
 const list=Object.values(G.drivers).filter(d=>mkFilter==='all'?true:mkFilter==='fa'?!d.team:mkFilter==='jr'?d.age<=23&&!d.team:d.team&&d.team!==G.me).sort((a,b)=>drvRating(b)-drvRating(a));
 const sel=mkSel&&G.drivers[mkSel]?offerPanel(G.drivers[mkSel]):'';
 return`<h2>Drivers</h2><div class="grid">${T.d.map(id=>driverCard(id)+`<div class="opt" style="margin-top:-6px;margin-bottom:6px">${open&&!D(id).leaving?`<button data-a="sel" data-id="${id}">Extend contract</button><button data-a="rel" data-id="${id}">Release</button>`:''}</div>`).join('')}</div>
 <div class="card" style="margin:16px 0"><h3>Next season</h3><p>${seats.length?seats.map(id=>DN(id)).join(' and '):'Nobody signed yet'}${seats.length<2?` · <b style="color:var(--warn)">${2-seats.length} seat${seats.length===1?'':'s'} to fill</b>`:''}</p>
 <p class="small muted">${open?'The market is open. Deals made now start next season. Drivers under contract elsewhere need a buyout.':`The market opens after round ${SUMR(G)+1}.`}</p></div>
 ${sel}
 <h3>Driver market</h3><div class="opt" style="margin-bottom:10px">${[['all','Everyone'],['fa','Free agents'],['jr','Young prospects'],['ct','Other teams']].map(([k,n])=>`<button class="${mkFilter===k?'on':''}" data-a="mkf" data-k="${k}">${n}</button>`).join('')}</div>
 <div class="card scroll"><table><tr><th>Driver</th><th>Team</th><th>${G.legends?'Era':'Age'}</th><th>Rating</th><th>Potential</th><th>Contract</th><th>Asks</th><th></th></tr>${list.map(d=>`<tr class="${d.team===G.me?'me':''}"><td>${esc(d.n)} <span class="small muted">${d.nat}</span></td><td>${d.team?sw(d.team)+esc(G.teams[d.team].name):'<span class="muted">Free</span>'}${d.next?` <span class="tag">→ ${esc(tname(G,d.next.team))}</span>`:''}</td><td>${G.legends?d.era:d.age}</td><td><b>${drvRating(d)}</b></td><td>${!G.legends&&d.age<=25?d.pot:''}</td><td class="small">${d.team?d.yrs+' yr':''}</td><td class="small">${M(askSal(d))}</td><td>${d.team!==G.me&&open&&!d.next?`<button data-a="sel" data-id="${d.id}" style="min-height:36px;padding:4px 10px">Offer</button>`:''}</td></tr>`).join('')}</table></div>`;
}
function offerPanel(d){
 const ask=askSal(d);const s=window._os||{sal:ask,yrs:2};if(s.id!==d.id){s.id=d.id;s.sal=ask;s.yrs=2;}window._os=s;
 const ch=interest(G,d,s.sal,s.yrs);const bo=buyout(G,d);
 return`<div class="card" style="margin-bottom:16px;border-color:var(--tc)"><h3>${d.team===G.me?'Extend':'Offer'}: ${esc(d.n)} <span class="muted small">rating ${drvRating(d)} · asks ${M(ask)}/yr</span></h3>
 <div class="small muted">Salary per season</div><div class="opt">${[.8,1,1.3,1.6].map(f=>{const v=+(ask*f).toFixed(1);return`<button class="${Math.abs(s.sal-v)<.05?'on':''}" data-a="osal" data-k="${v}">${M(v)}</button>`;}).join('')}</div>
 <div class="small muted" style="margin-top:8px">Years</div><div class="opt">${[1,2,3].map(y=>`<button class="${s.yrs===y?'on':''}" data-a="oyrs" data-k="${y}">${y}</button>`).join('')}</div>
 <p>Chance he says yes: <b style="font-size:20px">${ch}%</b>${bo?` · buyout from ${esc(tname(G,d.team))}: <b>${M(bo)}</b>`:''}</p>
 <div class="opt"><button class="go" data-a="offer">Make the offer</button><button data-a="unsel">Cancel</button></div></div>`;
}

// ---------------- standings / calendar / news / records / save ----------------
function standingsView(){
 const rounds=G.res.length;
 return`<h2>Standings</h2><div class="hq"><div class="card scroll"><h3>Drivers</h3><table><tr><th>Pos</th><th>Driver</th><th>Team</th><th>Wins</th><th>Pts</th></tr>${dsOrder(G).filter(id=>D(id)).map((id,i)=>`<tr class="${D(id).team===G.me?'me':''}"><td>${i+1}</td><td>${DN(id)}</td><td>${D(id).team?sw(D(id).team)+esc(tname(G,D(id).team)):''}</td><td>${G.dw[id]||''}</td><td><b>${G.ds[id]}</b></td></tr>`).join('')}</table></div>
 <div class="card"><h3>Constructors</h3><table><tr><th>Pos</th><th>Team</th><th>Wins</th><th>Pts</th></tr>${csOrder(G).map((t,i)=>`<tr class="${t===G.me?'me':''}"><td>${i+1}</td><td>${sw(t)}${esc(G.teams[t].name)}</td><td>${G.cw[t]||''}</td><td><b>${G.cs[t]}</b></td></tr>`).join('')}</table>
 <p class="small muted">Prize money for P1 is ${M(PRIZE[0])}, falling to ${M(PRIZE[10])} for P11. Board target: P${G.teams[G.me].exp}.</p></div></div>`;
}
function calendarView(){
 return`<h2>${esc(YL(G,G.year))} calendar</h2><div class="card scroll"><table><tr><th>Rd</th><th>Date</th><th>Grand Prix</th><th>Winner</th><th>Your best</th></tr>${CAL(G).map((t,i)=>{const r=G.res[i]&&G.res[i].R;let best='';if(r){const ps=myDrivers(G).map(id=>r.order.indexOf(id)).filter(x=>x>=0);best=ps.length?'P'+(Math.min(...ps)+1):'DNF';}
 return`<tr class="${i===G.round?'me':''}"><td>${i+1}</td><td class="small">${DT(G,i)}</td><td>${t.n}${t.sp?' <span class="tag r">Sprint</span>':''}</td><td>${r?DN(r.order[0]):''}</td><td>${best}</td></tr>`;}).join('')}</table></div>`;
}
function newsView(){return`<h2>Paddock news</h2><div class="card feed">${G.news.map(n=>`<p><span class="muted small">${n.y} · R${n.r+1}</span> ${n.k==='ach'?'<span class="tag y">Achievement</span>':n.k==='mkt'?'<span class="tag">Market</span>':n.k==='dev'?'<span class="tag g">Factory</span>':n.k==='bad'?'<span class="tag r">Setback</span>':''}${esc(n.s)}</p>`).join('')}</div>`;}
function recordsView(){
 const s=G.stats;
 return`<h2>Records</h2><div class="grid" style="margin-bottom:16px">${[['Starts',s.starts],['Wins',s.wins],['Podiums',s.pod],['Poles',s.poles],['One-twos',s.onetwo],['Points',s.pts],["Drivers' titles",G.titles.wdc],["Constructors' titles",G.titles.wcc]].map(([n,v])=>`<div class="card"><div class="muted small">${n}</div><div style="font-size:34px;font-weight:900">${v}</div></div>`).join('')}</div>
 <h3>Achievements</h3><div class="grid" style="margin-bottom:16px">${Object.keys(ACH).map(k=>`<div class="card" style="${G.ach[k]?'border-color:var(--warn)':'opacity:.45'}"><b>${ACH[k]}</b><div class="small muted">${G.ach[k]?`${G.ach[k].y}, round ${G.ach[k].r+1}`:'Locked'}</div></div>`).join('')}</div>
 <h3>Seasons</h3>${G.history.length?`<div class="card scroll"><table><tr><th>Year</th><th>Team</th><th>Finish</th><th>Target</th><th>Wins</th><th>Podiums</th><th>Champion</th></tr>${G.history.map(h=>`<tr><td>${h.year}</td><td>${esc(tname(G,h.team||G.me))}</td><td>P${h.pos}</td><td>P${h.target}</td><td>${h.wins}</td><td>${h.pod}</td><td>${G.drivers[h.champ]?DN(h.champ):''}</td></tr>`).join('')}</table></div>`:'<p class="muted">Your first season is still under way.</p>'}`;
}
function saveView(){
 return`<h2>Save</h2><div class="grid"><div class="card"><h3>Auto-save</h3><p class="muted">The game saves in this browser after every session. To move to another device, copy the save code and paste it there.</p>
 <button data-a="copysave">Copy save code</button><textarea id="exp" readonly style="margin-top:10px">${esc(btoa(unescape(encodeURIComponent(JSON.stringify(G)))))}</textarea></div>
 <div class="card"><h3>Settings</h3><label><input type="checkbox" data-a="ap" ${G.autopause?'checked':''}> Pause the race on safety cars, rain, radio calls and incidents</label>
 <h3 style="margin-top:20px">New career</h3><p class="muted">This replaces your current save.</p><button data-a="newcareer">Start over</button></div></div>`;
}
function offView(){
 const S=G.offSum;const seats=seatsNext(G,G.me);
 return`<div class="next"><span class="tag">${esc(YL(G,S.year))} review</span><h2 style="margin-top:10px">${esc(G.teams[G.me].name)} finish P${S.pos}</h2>
 <p>${esc(S.verdict)} Target was P${S.target}. Prize money: <b>${M(S.prize)}</b>.</p>
 <p>Drivers' champion: <b>${S.champ&&G.drivers[S.champ]?DN(S.champ):'—'}</b> · Constructors' champion: <b>${esc(G.teams[S.cchamp].name)}</b></p>
 <p>${S.wins} wins · ${S.pod} podiums · ${S.poles} poles</p>${S.ach.map(a=>`<p><span class="tag y">Achievement</span>${esc(a)}</p>`).join('')}</div>
 <div class="card" style="margin-top:16px"><h3>Off-season</h3><p>Your line-up for ${esc(YL(G,G.year+1))}: ${seats.map(id=>DN(id)).join(' and ')||'empty'}${seats.length<2?` · <b style="color:var(--warn)">sign ${2-seats.length} more in the Drivers tab, or the best free agent will be placed in the car</b>`:''}.</p>
 <div class="opt"><button data-a="tab" data-k="drivers">Driver market</button><button class="go" data-a="newseason">Start ${esc(YL(G,G.year+1))}</button></div></div>`;
}
function sackedView(){
 const lowest=csOrder(G).slice().reverse().find(t=>t!==G.me);
 return`<div class="next"><h2>You have been sacked</h2><p>The ${esc(G.teams[G.me].name)} board has run out of patience.</p><p>${esc(G.teams[lowest].name)} have offered you their team principal job.</p>
 <div class="opt"><button class="go" data-a="newjob">Join ${esc(G.teams[lowest].name)}</button><button data-a="newcareer">Start a new career</button></div></div>`;
}

// ---------------- actions ----------------
const A={
 tab:d=>{tab=d.k;mkSel=null;render();scrollTo(0,0);},
 tmode:d=>{tmode=d.k;render();},
 newleg:d=>{G=newLegends(d.k);tab='hq';save();render();scrollTo(0,0);},
 dpick:d=>{draftPick(G,d.id);save();render();},
 newgame:d=>{G=newGame(d.k);tab='hq';save();render();scrollTo(0,0);},
 continue:()=>{G=loadSave();fixLive();tab='hq';render();},
 import:()=>{try{G=JSON.parse(decodeURIComponent(escape(atob($('imp').value.trim()))));tab='hq';save();render();}catch(e){toast('That save code could not be read.');}},
 startwk:()=>{startWeekend(G);render();scrollTo(0,0);},
 prac:d=>{practice(G,G.wk,d.k);G.wk.step='practice';render();},
 wkstep:d=>{G.wk.step=d.k;render();scrollTo(0,0);},
 risk:d=>{G.wk.risk[d.id]=d.k;render();},
 qrun:d=>{const W=G.wk;if(W.qkind!==d.k){W.qkind=d.k;W.qs=null;}const seg=W.qs?W.qs.seg+1:1;runQuali(G,W,d.k,seg);if(seg===3)W.qkind=d.k;render();},
 stty:d=>{G.wk.start[d.id]=d.k;render();},
 autoset:(d,el)=>{G.wk.auto[d.id]=el.checked;},
 lights:d=>{newRace(G,G.wk,d.k);G.wk.step='live';RS=null;render();scrollTo(0,0);},
 spd:d=>{if(!RS)return;if(d.k==='9'){G.race.cars.forEach(c=>{if(c.mine)c.auto=true;});simRaceFast(G,G.race);RS.spd=0;drawLive();dots(1);return;}RS.spd=+d.k;RS.t0=performance.now();drawSpd();},
 mode:d=>{const c=G.race.cars.find(x=>x.id===d.id);c.mode=d.k;drawLive();},
 box:d=>{const c=G.race.cars.find(x=>x.id===d.id);c.box=c.box===d.k?null:d.k;drawLive();},
 auto:(d,el)=>{const c=G.race.cars.find(x=>x.id===d.id);c.auto=el.checked;c.box=null;drawLive();},
 swap:()=>{if(teamOrder(G,G.race))drawLive();},
 raceres:()=>{const R=G.race;applyResult(G,G.wk,R);cancelAnimationFrame(RS.raf);RS=null;G.wk.step=R.kind==='S'?'sres':'rres';save();render();scrollTo(0,0);},
 post:()=>{postRace(G,G.wk);tab='hq';save();render();scrollTo(0,0);},
 media:d=>{answerMedia(G,+d.k);save();render();},
 proj:d=>{const e=startProject(G,d.k,d.id);toast(e||'Project started.');save();render();},
 fac:d=>{const e=upgradeFacility(G,d.k);toast(e||'Facility upgraded.');save();render();},
 mkf:d=>{mkFilter=d.k;render();},
 sel:d=>{mkSel=d.id;render();},
 unsel:()=>{mkSel=null;render();},
 osal:d=>{window._os.sal=+d.k;render();},
 oyrs:d=>{window._os.yrs=+d.k;render();},
 offer:()=>{const s=window._os;const r=offer(G,mkSel,s.sal,s.yrs);toast(r.msg);if(r.ok)mkSel=null;save();render();},
 rel:d=>{if(!confirmBox(`Release ${G.drivers[d.id].n}? Remaining salary is partly paid off.`,()=>{release(G,d.id);save();render();}))return;},
 seasonend:()=>{seasonEnd(G);tab='hq';save();render();scrollTo(0,0);},
 newseason:()=>{newSeason(G);tab='hq';save();render();scrollTo(0,0);},
 newjob:()=>{takeNewJob(G);save();render();},
 newcareer:()=>{confirmBox('Start a new career? Your current save will be replaced.',()=>{try{localStorage.removeItem(KEY);}catch(e){}G=null;render();scrollTo(0,0);});},
 copysave:()=>{const t=$('exp');navigator.clipboard&&navigator.clipboard.writeText(t.value).then(()=>toast('Save code copied.'),()=>{t.select();toast('Select the code and copy it.');});},
 ap:(d,el)=>{G.autopause=el.checked;save();}
};
function confirmBox(msg,yes){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card"><p>${esc(msg)}</p><div class="opt"><button class="go" id="cy">Yes</button><button id="cn">Cancel</button></div></div>`;document.body.appendChild(m);
 m.querySelector('#cy').onclick=()=>{m.remove();yes();};m.querySelector('#cn').onclick=()=>m.remove();return false;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(b.tagName==='INPUT')return;A[b.dataset.a]&&A[b.dataset.a](b.dataset,b);});
document.addEventListener('change',e=>{const b=e.target.closest('input[data-a]');if(!b)return;A[b.dataset.a]&&A[b.dataset.a](b.dataset,b);});
document.addEventListener('keydown',e=>{if(!RS||!G||!G.race||e.target.tagName==='TEXTAREA')return;if(e.key===' '){e.preventDefault();RS.spd=RS.spd?0:1;RS.t0=performance.now();drawSpd();}});

function fixLive(){if(G&&G.wk&&G.wk.step==='live'){G.wk.step=G.race&&G.race.kind==='S'?'sprep':'rprep';G.race=null;}}
// boot
render();
}
