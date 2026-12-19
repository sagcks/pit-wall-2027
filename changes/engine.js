// Pit Wall 2027 - race weekend simulation, development, market and season flow.
// No DOM in here, so it also runs under node (see tests/simulate.js).

// ================= helpers =================
const R_=(a,b)=>a+Math.random()*(b-a);
const RI=(a,b)=>Math.floor(R_(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
const PTS=[25,18,15,12,10,8,6,4,2,1], SPTS=[8,7,6,5,4,3,2,1];
const TYRES={S:{n:'Soft',off:0,life:18},M:{n:'Medium',off:.55,life:28},H:{n:'Hard',off:1.0,life:40},I:{n:'Inter',off:0,life:32},W:{n:'Wet',off:0,life:42}};
const isWetTy=t=>t==='I'||t==='W';
const YEAR0=2027;

// ================= game setup =================
function mkDriver(a){return{id:a[0],n:a[1],nat:a[2],age:a[3],pace:a[4],rc:a[5],tyre:a[6],wet:a[7],cons:a[8],pot:a[9],team:a[10],sal:a[11],yrs:a[12],mor:65,next:null,st:{starts:0,wins:0,pod:0,pts:0,poles:0,titles:0}};}
function newGame(me){
 const G={v:1,year:YEAR0,round:0,me,teams:{},pu:JSON.parse(JSON.stringify(PU0)),drivers:{},ds:{},cs:{},dw:{},cw:{},res:[],projects:[],devLeft:COST_CAP,conf:60,news:[],ach:{},history:[],titles:{wdc:0,wcc:0},
  stats:{wins:0,pod:0,poles:0,pts:0,starts:0,onetwo:0},lastRank:{},autopause:true,phase:'hq',obj:null,media:null,sacked:false,jr:0,season:{wins:0,pod:0,poles:0,dnf:0}};
 TEAMS0.forEach((t,i)=>{G.teams[t.id]=Object.assign({},t,{d:[],cash:Math.round(20+t.rep*.5)});G.lastRank[t.id]=i+1;G.cs[t.id]=0;G.cw[t.id]=0;});
 DRV0.forEach(a=>{const d=mkDriver(a);G.drivers[d.id]=d;if(d.team)G.teams[d.team].d.push(d.id);G.ds[d.id]=0;G.dw[d.id]=0;});
 G.obj=makeObjective(G);
 news(G,`You take charge of ${G.teams[me].name} for the ${YL(G,G.year)} season. Board target: P${G.teams[me].exp} or better in the constructors' championship.`);
 return G;
}
function news(G,s,kind){G.news.unshift({y:G.year,r:G.round,s,k:kind||''});if(G.news.length>120)G.news.length=120;}
const tname=(G,id)=>G.teams[id]?G.teams[id].name:'Free agent';
const dname=(G,id)=>G.drivers[id].n;
const surname=n=>n.split(' ').slice(1).join(' ')||n;
function drvRating(d){return Math.round(d.pace*.45+d.rc*.2+d.tyre*.15+d.wet*.1+d.cons*.1);}
function myDrivers(G){return G.teams[G.me].d;}

// ================= car performance =================
function carOvr(G,tid,tr){const t=G.teams[tid];const pw=tr?tr.pw:.5;const pu=G.pu[t.pu].r;
 return t.aero*(.55-.25*pw)+pu*(.15+.3*pw)+t.ch*(.3-.05*pw);}
function carDelta(G,tid,tr){return (95-carOvr(G,tid,tr))*.09;}
function carRank(G){return Object.keys(G.teams).sort((a,b)=>carOvr(G,b)-carOvr(G,a));}
function csOrder(G){return Object.keys(G.teams).sort((a,b)=>G.cs[b]-G.cs[a]||G.cw[b]-G.cw[a]||carOvr(G,b)-carOvr(G,a));}
function dsOrder(G){return Object.keys(G.ds).filter(id=>G.ds[id]>0||(G.drivers[id]&&G.drivers[id].team)).sort((a,b)=>G.ds[b]-G.ds[a]||G.dw[b]-G.dw[a]);}
function atr(G,tid){return ATR[(G.lastRank[tid]||6)-1];}

// ================= weekend =================
function startWeekend(G){
 const tr=CAL(G)[G.round];
 const W={round:G.round,tr,sprint:!!tr.sp,step:'practice',setupQ:{},setupR:{},risk:{},q:null,grid:null,sgrid:null,sq:null,res:{},start:{}};
 const rainy=Math.random()<tr.rn*1.5;
 W.wQ=rainy&&Math.random()<.45?R_(.3,.95):0;
 W.wSQ=rainy&&Math.random()<.35?R_(.3,.9):0;
 W.wxR=rainy&&Math.random()<.75?mkWindows(tr.laps):[];
 W.wxS=rainy&&Math.random()<.4?mkWindows(Math.round(tr.laps/3)):[];
 W.fc=forecast(W.wxR,tr.laps,tr.rn,rainy);
 W.fcS=forecast(W.wxS,Math.round(tr.laps/3),tr.rn,rainy);
 W.fcQ=W.wQ?RI(60,90):RI(0,Math.round(tr.rn*80+(rainy?25:0)));
 W.fcSQ=W.wSQ?RI(55,90):RI(0,Math.round(tr.rn*80+(rainy?20:0)));
 Object.keys(G.teams).forEach(t=>{W.setupQ[t]=R_(.3,.8);W.setupR[t]=R_(.3,.8);});
 G.wk=W;return W;
}
function mkWindows(laps){
 const ws=[];const n=Math.random()<.25?2:1;
 for(let i=0;i<n;i++){const s=Math.random()<.2?0:RI(2,Math.floor(laps*.8));ws.push({s,e:Math.min(laps+5,s+RI(5,Math.max(8,Math.floor(laps*.35)))),pk:R_(.3,1)});}
 return ws;
}
function forecast(ws,laps,rn,rainy){
 if(!ws.length)return{ch:RI(0,Math.round(rn*70+(rainy?20:0))),txt:'Dry expected'};
 const w=ws[0];const lo=Math.max(0,w.s-RI(2,6)),hi=Math.min(laps,w.s+RI(2,6));
 return{ch:RI(55,92),txt:w.s===0?'Wet at the start':`Rain likely around laps ${lo}-${hi}`,heavy:w.pk>.7};
}
const PROGS={Q:{n:'Qualifying sims',d:'Low-fuel runs. Better one-lap pace, less race setup work.',q:[.6,1],r:[.2,.6]},B:{n:'Balanced programme',d:'Split time between short and long runs.',q:[.4,.85],r:[.4,.85]},R:{n:'Long runs',d:'High-fuel stints. Kinder on tyres in the race, less quali pace.',q:[.2,.6],r:[.6,1]}};
function practice(G,W,prog){
 const p=PROGS[prog];const sim=(G.teams[G.me].sim-3)*.04;
 W.setupQ[G.me]=clamp(R_(p.q[0],p.q[1])+sim,0,1);W.setupR[G.me]=clamp(R_(p.r[0],p.r[1])+sim,0,1);W.prog=prog;
 // AI teams get a setup based on their simulator
 Object.keys(G.teams).forEach(t=>{if(t!==G.me){const s=(G.teams[t].sim-3)*.04;W.setupQ[t]=clamp(R_(.3,.85)+s,0,1);W.setupR[t]=clamp(R_(.3,.85)+s,0,1);}});
 W.step=W.sprint?'squali':'quali';
}
// ================= qualifying =================
const RISK={S:{n:'Safe',off:.08,err:.02},N:{n:'Normal',off:0,err:.05},A:{n:'All-in',off:-.15,err:.13}};
function qRun(G,W,id,risk,wet,evo){
 const d=G.drivers[id],tr=W.tr,rk=RISK[risk||'N'];
 const sc=tr.b/90;let t=-1.5-evo+carDelta(G,d.team,tr)+(95-d.pace)*.04-(W.setupQ[d.team]-.5)*.3+(65-d.mor)*.002+rk.off;
 t+=wet*(9+(88-d.wet)*.05);
 t+=gauss()*(.08+(100-d.cons)*.004+wet*.15);
 t=tr.b+t*sc;let note='';
 if(Math.random()<rk.err*(1+wet*1.5)*(tr.st?1.4:1)){
  if(Math.random()<.13){return{t:Infinity,crash:true,note:'Crashed'};}
  t+=R_(.6,2.5)*sc;note=pick(['Lap deleted - track limits','Big lock-up','Ran wide','Snap of oversteer']);
 }
 return{t,note};
}
// kind 'Q' or 'SQ'. seg 1..3. ids: drivers in segment. returns sorted list
function qualiSeg(G,W,kind,seg,ids){
 const wet=kind==='Q'?W.wQ:W.wSQ;const evo=(seg-1)*.25;
 const out=ids.map(id=>{
  const mine=G.drivers[id].team===G.me;const risk=mine?(W.risk[id]||'N'):pick(['S','N','N','N','A']);
  const r1=qRun(G,W,id,risk,wet,evo);let r2=r1.crash?{t:Infinity,note:''}:qRun(G,W,id,risk,wet,evo+.1);
  const best=r1.t<=r2.t?r1:r2;
  return{id,t:Math.min(r1.t,r2.t),note:best.note||(r1.crash||r2.crash?'Crashed':''),crash:r1.crash||r2.crash&&r2.t===Infinity,risk};
 });
 out.sort((a,b)=>a.t-b.t);return out;
}
function runQuali(G,W,kind,seg){
 // W.qs holds state for the session
 if(seg===1){const all=Object.values(G.teams).flatMap(t=>t.d);W.qs={seg:1,ids:all,res:{},final:[]};}
 const S=W.qs;const r=qualiSeg(G,W,kind,seg,S.ids);S.res[seg]=r;
 const n=r.length;const cut=seg===3?0:6;
 const out=cut?r.slice(n-cut):[];S.final=out.map(x=>x.id).concat(S.final);
 S.ids=r.slice(0,n-cut).map(x=>x.id);S.seg=seg;
 if(seg===3){S.final=r.map(x=>x.id).concat(S.final);
  const grid=S.final.slice();
  if(kind==='Q'){W.grid=grid;W.q=S;const pole=grid[0];G.drivers[pole].st.poles++;if(G.drivers[pole].team===G.me){G.stats.poles++;G.season.poles++;}}
  else{W.sgrid=grid;W.sq=S;}
 }
 return r;
}

// ================= race =================
function aiStartTyre(R,pos){const w=R.wet;if(w>.75)return'W';if(w>.3)return'I';
 if(R.kind==='S')return Math.random()<.6?'M':'S';
 const r=Math.random();if(pos<=10)return r<.7?'M':(r<.85?'S':'H');return r<.4?'M':(r<.7?'H':'S');}
function newRace(G,W,kind){
 const tr=W.tr;const laps=kind==='S'?Math.max(15,Math.round(tr.laps/3)):tr.laps;
 const grid=kind==='S'?W.sgrid:W.grid;const ws=kind==='S'?W.wxS:W.wxR;
 const wet0=ws.some(w=>w.s===0)?ws.find(w=>w.s===0).pk:0;
 const R={kind,laps,lap:0,tr,ws,wet:wet0,everWet:wet0>.3,sc:0,scT:'',log:[],done:false,me:G.me,rwarn:{},fl:null,setup:W.setupR};
 R.cars=grid.map((id,i)=>{const d=G.drivers[id];const mine=d.team===G.me;
  const ty=mine&&W.start[id]?W.start[id]:aiStartTyre(R,i+1);
  const c={id,tm:d.team,mine,grid:i+1,pos:i+1,tot:i*.22,ty,age:0,wear:0,used:{[ty]:1},pits:0,mode:'N',dnf:null,pen:0,last:0,best:Infinity,box:null,auto:mine?!!(W.auto&&W.auto[id]):true,thr:R_(.82,1.02),punct:false,gap:0,warned:{}};
  if(isWetTy(ty))R.everWet=true;return c;});
 G.race=R;return R;
}
function tyreLife(G,R,c,ty){
 const d=G.drivers[c.id],t=G.teams[c.tm],T=TYRES[ty];
 let L=T.life/R.tr.wr*(.85+(t.ch-70)/100)*(.85+(d.tyre-70)/100)*(.92+.16*(R.setup[c.tm]||.5));
 if(isWetTy(ty)&&R.wet<.25)L*=.45;
 return L;
}
function rainTarget(R,L){let t=0;R.ws.forEach(w=>{if(L>=w.s&&L<=w.e)t=Math.max(t,w.pk);});return t;}
function dryChoice(G,R,c,rem){
 const lS=tyreLife(G,R,c,'S'),lM=tyreLife(G,R,c,'M'),lH=tyreLife(G,R,c,'H');
 let ch=rem<=lS*.95?'S':rem<=lM*.95?'M':rem<=lH*.95?'H':(rem>lH*1.6?'H':'M');
 if(R.kind==='R'&&!R.everWet){const dry=Object.keys(c.used).filter(k=>!isWetTy(k));if(dry.length===1&&dry[0]===ch)ch=ch==='M'?'H':ch==='S'?'M':'M';}
 return ch;
}
function aiPit(G,R,c){
 const rem=R.laps-R.lap+1;const w=R.wet;
 if(c.punct)return isWetTy(c.ty)?c.ty:dryChoice(G,R,c,rem);
 if(rem<=1)return null;
 if(!isWetTy(c.ty)&&w>.35)return w>.78?'W':'I';
 if(c.ty==='I'&&w>.82&&Math.random()<.4)return'W';
 if(c.ty==='W'&&w<.55)return'I';
 if(isWetTy(c.ty)){if(w<.18&&rem>3&&Math.random()<.6)return dryChoice(G,R,c,rem);return null;}
 const life=tyreLife(G,R,c,c.ty);
 const needSecond=R.kind==='R'&&!R.everWet&&Object.keys(c.used).filter(k=>!isWetTy(k)).length<2;
 if(needSecond&&rem<=6)return dryChoice(G,R,c,rem);
 if(!needSecond&&c.wear+rem/life<=1.08)return null;
 if(R.sc>0&&R.scT==='SC'&&c.wear>.4&&rem>10&&!c.scPit&&Math.random()<.8){c.scPit=true;return dryChoice(G,R,c,rem);}
 return c.wear>=c.thr?dryChoice(G,R,c,rem):null;
}
function lapTime(G,R,c,L){
 const d=G.drivers[c.id],tr=R.tr,w=R.wet;
 const life=tyreLife(G,R,c,c.ty);const mw={P:1.4,N:1,C:.7}[c.mode];
 if(R.sc>0){c.wear+=.3/life;c.age++;return tr.b*(R.scT==='SC'?1.4:1.3)+gauss()*.15;}
 c.wear+=mw/life;c.age++;
 let t=carDelta(G,c.tm,tr)-((R.setup[c.tm]||.5)-.5)*.15+(95-d.pace)*.035+(65-d.mor)*.002;
 t+=w*9+w*(88-d.wet)*.03;
 if(!isWetTy(c.ty)){t+=TYRES[c.ty].off;if(w>.2)t+=(w-.2)*22;}
 else if(c.ty==='I'){if(w<.25)t+=(.25-w)*14+1.2;if(w>.75)t+=(w-.75)*14;}
 else{if(w<.6)t+=(.6-w)*10+.5;}
 t+=1.4*c.wear*c.wear+(c.wear>1?(c.wear-1)*15:0);
 t+={P:-.28,N:0,C:.35}[c.mode];
 t+=(R.laps-L)*.03;
 t+=gauss()*(.12+(100-d.cons)*.006);
 if(c.punct)t+=25;
 return tr.b+t*(tr.b/90);
}
function projectStrategy(G, R, c, stints, mode = 'N') {
  const d = G.drivers[c.id], tr = R.tr, tm = G.teams[c.tm];
  const mw = { P: 1.4, N: 1, C: 0.7 }[mode];
  const mOff = { P: -0.28, N: 0, C: 0.35 }[mode];
  const baseDelta =
    carDelta(G, c.tm, tr) -
    ((R.setup[c.tm] || 0.5) - 0.5) * 0.15 +
    (95 - d.pace) * 0.035 +
    (65 - d.mor) * 0.002;
  const pitAvg = tr.pl + 2.4 + (5 - tm.pit) * 0.15;

  let wear = 0, total = 0, sIdx = 0, peakWear = 0;
  const used = new Set([stints[0].ty]);
  const laps = [];

  for (let L = 1; L <= R.laps; L++) {
    const next = stints[sIdx + 1];
    const pitted = Boolean(next && L === next.pitLap);
    if (pitted) {
      sIdx++;
      wear = 0;
      used.add(stints[sIdx].ty);
      total += pitAvg;
    }
    const ty = stints[sIdx].ty;
    const life = tyreLife(G, R, c, ty);
    wear += mw / life;
    if (wear > peakWear) peakWear = wear;

    let t = baseDelta + TYRES[ty].off;
    t += 1.4 * wear * wear + (wear > 1 ? (wear - 1) * 15 : 0);
    t += mOff + (R.laps - L) * 0.03;
    const lapSec = tr.b + t * (tr.b / 90);

    total += lapSec;
    laps.push({ L, ty, lapSec, wear, pitted });
  }

  const dryCount = [...used].filter((k) => !isWetTy(k)).length;
  return {
    label: stints.map((s) => s.ty).join(' -> '),
    pitLaps: stints.slice(1).map((s) => s.pitLap),
    total,
    peakWear,
    legal: R.kind !== 'R' || dryCount >= 2,
    laps,
  };
}

function strategyTable(G, R, c, mode = 'N') {
  const p1 = Math.round(R.laps * 0.36);
  const p1Late = Math.round(R.laps * 0.44);
  const p2a = Math.round(R.laps * 0.30);
  const p2b = Math.round(R.laps * 0.65);
  const plans = [
    [{ ty: 'S' }, { ty: 'H', pitLap: p1 }],
    [{ ty: 'M' }, { ty: 'H', pitLap: p1Late }],
    [{ ty: 'S' }, { ty: 'M', pitLap: p2a }, { ty: 'S', pitLap: p2b }],
    [{ ty: 'M' }, { ty: 'M', pitLap: Math.round(R.laps * 0.5) }],
  ];
  return plans
    .map((p) => projectStrategy(G, R, c, p, mode))
    .sort((a, b) => a.total - b.total);
}
function stopTime(G,tid){const p=G.teams[tid].pit;let s=2.4+(5-p)*.15+Math.abs(gauss())*.3;let slow=false;if(Math.random()<.085-p*.012){s+=R_(3,9);slow=true;}return{s,slow};}
function log(R,txt,k,mine){R.log.unshift({l:R.lap,txt,k:k||'',m:!!mine});if(R.log.length>200)R.log.length=200;}
function raceLap(G,R){
 if(R.done)return;
 R.lap++;const L=R.lap,tr=R.tr;const ev=[];
 // weather
 const tgt=rainTarget(R,L);const pw=R.wet;
 R.wet=R.wet<tgt?Math.min(tgt,R.wet+.12):Math.max(tgt,R.wet-.05);
 if(R.wet>.3)R.everWet=true;
 if(pw<.05&&R.wet>=.05){log(R,'Rain has started to fall','wx');ev.push('rain');}
 if(pw<.35&&R.wet>=.35)log(R,'Track is properly wet now - slicks are struggling','wx');
 if(pw<.75&&R.wet>=.75)log(R,'Heavy rain - full wets territory','wx');
 if(pw>.2&&R.wet<=.2&&tgt===0)log(R,'Dry line appearing - slick time soon','wx');
 R.ws.forEach(w=>{if(w.s-L===3&&!w.told){w.told=true;log(R,'Radar: rain expected in about 3 laps','wx',true);ev.push('radar');}});
 const run=R.cars.filter(c=>!c.dnf).sort((a,b)=>a.tot-b.tot);
 const scOn=R.sc>0;
 // pit decisions
 run.forEach(c=>{
  let comp=null;
  if(c.mine&&!c.auto){comp=c.box;if(c.punct&&!comp)comp=c.ty==='S'||c.ty==='M'||c.ty==='H'?dryChoice(G,R,c,R.laps-L+1):c.ty;}
  else comp=aiPit(G,R,c);
  if(R.laps-L<0)comp=null;
  c.pitNow=comp;
 });
 run.forEach(c=>{
  let t=lapTime(G,R,c,L);
  if(c.pitNow){
   const st=stopTime(G,c.tm);const loss=tr.pl*(scOn?(R.scT==='SC'?.5:.65):1);
   t+=loss+st.s;const was=c.ty;c.ty=c.pitNow;c.age=0;c.wear=0;c.pits++;c.used[c.ty]=1;c.box=null;c.punct=false;c.warned={};
   if(isWetTy(c.ty))R.everWet=true;
   const dn=surname(G.drivers[c.id].n);
   if(c.mine)log(R,`${dn} pits: ${TYRES[was].n} to ${TYRES[c.ty].n}, ${st.s.toFixed(1)}s${st.slow?' - slow stop!':''}`,'pit',true);
   else if(st.slow)log(R,`Slow stop for ${dn} (${st.s.toFixed(1)}s)`,'pit');
   c.inPit=true;c.thr=R_(.82,1.02);
  }else c.inPit=false;
  c.new=c.tot+t;c.last=t;
  if(!c.inPit&&!scOn&&t<c.best){c.best=t;}
 });
 // overtaking / dirty air
 if(!scOn){
  const arr=run.slice();
  for(let i=1;i<arr.length;i++){
   const a=arr[i-1],b=arr[i];if(a.inPit||b.inPit)continue;
   if(b.new<a.new+.3){
    const da=G.drivers[a.id],db=G.drivers[b.id];
    let ch=tr.ov*(.35+.65*clamp((a.new-b.new+.3)/1,0,1))*clamp(1+(db.rc-da.rc)/60,.4,1.6);
    if(L===1)ch=Math.min(.9,ch+.25);
    if(R.wet>.3)ch*=1.1;
    if(Math.random()<ch){
     b.new=Math.min(b.new,a.new-.05-Math.random()*.2);arr[i-1]=b;arr[i]=a;
     if(a.mine||b.mine)log(R,`${surname(db.n)} passes ${surname(da.n)} for P${i}`,'ovt',true);
    }else{
     b.new=a.new+R_(.25,.6);
     if(Math.random()<.012*(1+(85-db.rc)/20)*(L===1?3:1)){
      const r=Math.random();
      if(r<.45){b.pen+=5;log(R,`5s penalty for ${surname(db.n)} - causing a collision with ${surname(da.n)}`,'pen',a.mine||b.mine);}
      else if(r<.85){a.punct=true;log(R,`Contact! ${surname(da.n)} has a puncture after a hit from ${surname(db.n)}`,'inc',a.mine||b.mine);ev.push(a.mine?'mine':'inc');}
      else{a.dnf='Collision';log(R,`${surname(da.n)} OUT after contact with ${surname(db.n)}`,'dnf',a.mine);ev.push('crash');if(a.mine)ev.push('mine');}
     }
    }
   }
  }
 }
 // incidents
 let crashed=false;
 run.forEach(c=>{if(c.dnf)return;const d=G.drivers[c.id],t=G.teams[c.tm];
  const slickWet=!isWetTy(c.ty)&&R.wet>.3;
  let p=.00035*(1+(90-d.cons)/12)*(c.mode==='P'?1.8:1)*(1+R.wet*3*(1.2-d.wet/100))*(slickWet?5:1)*(L===1?6:1)*tr.sc*(scOn?.2:1);
  if(Math.random()<p){c.dnf='Crash';crashed=true;log(R,`CRASH! ${d.n} is out${slickWet?' - caught out on slicks':''}`,'dnf',c.mine);if(c.mine)ev.push('mine');return;}
  if(Math.random()<(100-t.rel)*.00005){c.dnf=pick(['Power unit','Gearbox','Hydraulics','Brakes','Electrics','Overheating']);log(R,`${d.n} retires - ${c.dnf.toLowerCase()} failure`,'dnf',c.mine);if(c.mine)ev.push('mine');if(Math.random()<.25)crashed=true;return;}
  if(Math.random()<.0007){c.pen+=5;log(R,`5s penalty for ${surname(d.n)} - track limits`,'pen',c.mine);}
 });
 // commit times
 run.forEach(c=>{if(!c.dnf)c.tot=c.new;});
 if(scOn){
  const s=R.cars.filter(c=>!c.dnf).sort((a,b)=>a.tot-b.tot);
  if(R.scT==='SC')for(let i=1;i<s.length;i++){const g=s[i].tot-s[i-1].tot;s[i].tot=s[i-1].tot+Math.max(.4,g*.35);}
  R.sc--;if(R.sc===0){log(R,R.scT==='SC'?'Safety car in this lap - racing resumes!':'VSC ending - green flag','sc');}
 }else if(L<R.laps-1){
  if(crashed){const r=Math.random();if(r<.55){R.sc=RI(3,5);R.scT='SC';log(R,'SAFETY CAR deployed','sc');ev.push('sc');}else if(r<.85){R.sc=RI(2,3);R.scT='VSC';log(R,'Virtual safety car','sc');ev.push('sc');}}
  else if(Math.random()<tr.sc*.0022){R.sc=RI(2,4);R.scT=Math.random()<.5?'SC':'VSC';log(R,`${R.scT==='SC'?'SAFETY CAR':'Virtual safety car'} - debris on track`,'sc');ev.push('sc');}
 }
 // AI modes, engineer radio for manual cars
 const rem=R.laps-L;
 R.cars.forEach(c=>{if(c.dnf)return;
  if(!c.mine||c.auto){c.mode=rem<8&&c.wear<.85&&Math.random()<.5?'P':(c.wear>.9&&rem>5?'C':'N');}
  if(c.mine&&!c.auto){const dn=surname(G.drivers[c.id].n);const life=tyreLife(G,R,c,c.ty);
   if(!isWetTy(c.ty)&&c.wear+rem/life>1.05){
    if(c.wear>.7&&!c.warned.a){c.warned.a=1;log(R,`${dn}: ${Math.max(0,Math.round(100-c.wear*100))}% tyre life left - box window open. Suggest ${TYRES[dryChoice(G,R,c,rem)].n}`,'radio',true);ev.push('radio');}
    if(c.wear>1&&!c.warned.b){c.warned.b=1;log(R,`${dn}: "These tyres are gone!" - box now`,'radio',true);ev.push('radio');}
   }
   if(!isWetTy(c.ty)&&R.wet>.35&&!c.warned.w){c.warned.w=1;log(R,`${dn}: "It's soaking out here, I need inters!"`,'radio',true);ev.push('radio');}
   if(isWetTy(c.ty)&&R.wet<.2&&!c.warned.d){c.warned.d=1;log(R,`${dn}: "Track is drying - slicks?"`,'radio',true);ev.push('radio');}
   if(R.kind==='R'&&!R.everWet&&rem===10&&Object.keys(c.used).filter(k=>!isWetTy(k)).length<2){log(R,`${dn}: you still need a second dry compound or you will be disqualified!`,'radio',true);ev.push('radio');}
  }
 });
 if(ev.includes('sc'))R.cars.forEach(c=>{if(c.mine&&!c.auto&&!c.dnf)log(R,`${surname(G.drivers[c.id].n)}: safety car - cheap pit stop available`,'radio',true);});
 sortCars(R);
 if(L>=R.laps)finishRace(G,R);
 return ev;
}
function sortCars(R){
 R.cars.sort((a,b)=>{if(!!a.dnf!==!!b.dnf)return a.dnf?1:-1;return a.tot-b.tot;});
 const lead=R.cars[0];R.cars.forEach((c,i)=>{c.pos=i+1;c.gap=c.tot-lead.tot;c.int=i?c.tot-R.cars[i-1].tot:0;});
}
function finishRace(G,R){
 R.done=true;
 R.cars.forEach(c=>{if(c.dnf)return;c.tot+=c.pen;
  if(R.kind==='R'&&!R.everWet&&Object.keys(c.used).filter(k=>!isWetTy(k)).length<2){c.dnf='DSQ (one compound)';log(R,`${G.drivers[c.id].n} disqualified - only used one dry compound`,'pen',c.mine);}});
 sortCars(R);
 let fl=null;R.cars.forEach(c=>{if(!c.dnf&&(!fl||c.best<fl.best))fl=c;});R.fl=fl&&fl.id;
 log(R,`CHEQUERED FLAG - ${G.drivers[R.cars[0].id].n} wins!`,'fin');
}
function simRaceFast(G,R){while(!R.done)raceLap(G,R);}

// ================= results & post-race =================
function applyResult(G,W,R){
 const pts=R.kind==='S'?SPTS:PTS;const order=R.cars.filter(c=>!c.dnf).map(c=>c.id);const out=R.cars.filter(c=>c.dnf).map(c=>c.id);
 const rec={kind:R.kind,order,out,dnf:{},grid:{},pts:{}};
 R.cars.forEach(c=>{rec.grid[c.id]=c.grid;if(c.dnf)rec.dnf[c.id]=c.dnf;});
 order.forEach((id,i)=>{const p=pts[i]||0;const d=G.drivers[id];rec.pts[id]=p;G.ds[id]=(G.ds[id]||0)+p;G.cs[d.team]+=p;d.st.pts+=p;
  if(R.kind==='R'){if(i===0){G.dw[id]=(G.dw[id]||0)+1;G.cw[d.team]++;d.st.wins++;}if(i<3)d.st.pod++;}
  if(d.team===G.me)G.stats.pts+=p;});
 if(R.kind==='R')R.cars.forEach(c=>G.drivers[c.id].st.starts++);
 W.res[R.kind]=rec;
 if(!G.res[W.round])G.res[W.round]={};G.res[W.round][R.kind]=rec;
 return rec;
}
function achieve(G,key,txt,out){if(!G.ach[key]){G.ach[key]={y:G.year,r:G.round,txt};out.push(txt);news(G,`Achievement: ${txt}`,'ach');}}
const ACH={pts:'First points',pod:'First podium',win:'First win',pole:'First pole position',dbl:'Both cars in the points',onetwo:'One-two finish',rain:'Won in the wet',rocket:'Won from P10 or lower',grand:'Pole and win',sprint:'Sprint win',monaco:'Won in Monaco',ten:'10 podiums',wdc:'Drivers\' champion',wcc:'Constructors\' champion',sign:'Signed a world champion',survive:'Survived a full season'};
function postRace(G,W){
 const me=G.me,T=G.teams[me],rec=W.res.R,out=[];const sum={ach:out,money:[],msgs:[]};
 const mine=rec.order.filter(id=>G.drivers[id].team===me);const myPos=mine.map(id=>rec.order.indexOf(id)+1);
 let racePts=0;myDrivers(G).forEach(id=>racePts+=(rec.pts[id]||0)+(W.res.S&&W.res.S.pts[id]||0));
 G.stats.starts++;
 if(racePts>0)achieve(G,'pts',ACH.pts,out);
 if(myPos.some(p=>p<=3)){achieve(G,'pod',ACH.pod,out);}
 myPos.forEach(p=>{if(p<=3){G.stats.pod++;G.season.pod++;}});
 if(G.stats.pod>=10)achieve(G,'ten',ACH.ten,out);
 if(myPos.includes(1)){G.stats.wins++;G.season.wins++;achieve(G,'win',ACH.win,out);
  const wid=rec.order[0];if(rec.grid[wid]>=10)achieve(G,'rocket',ACH.rocket,out);if(rec.grid[wid]===1)achieve(G,'grand',ACH.grand,out);
  if(G.race&&G.race.everWet)achieve(G,'rain',ACH.rain,out);if(W.tr.cc==='MON')achieve(G,'monaco',ACH.monaco,out);}
 if(myPos.length===2&&myPos.every(p=>p<=10))achieve(G,'dbl',ACH.dbl,out);
 if(myPos.includes(1)&&myPos.includes(2)){G.stats.onetwo++;achieve(G,'onetwo',ACH.onetwo,out);}
 if(W.grid&&G.drivers[W.grid[0]].team===me)achieve(G,'pole',ACH.pole,out);
 if(W.res.S&&G.drivers[W.res.S.order[0]]&&G.drivers[W.res.S.order[0]].team===me)achieve(G,'sprint',ACH.sprint,out);
 G.season.dnf+=Object.keys(rec.dnf).filter(id=>G.drivers[id].team===me).length;
 // money
 const spon=+((0.3+T.rep*.025)*(G.legends?1.6:1)).toFixed(1);T.cash+=spon;sum.money.push(['Sponsor income',spon]);
 const sal=+(myDrivers(G).reduce((s,id)=>s+G.drivers[id].sal,0)/NR(G)).toFixed(1);T.cash-=sal;sum.money.push(['Driver salaries',-sal]);T.cash-=1.2;sum.money.push(['Operations and travel',-1.2]);
 // objective
 if(G.obj){const ok=checkObj(G,G.obj,W);sum.obj={txt:G.obj.txt,ok,bonus:G.obj.bonus};if(ok){T.cash+=G.obj.bonus;sum.money.push(['Sponsor bonus',G.obj.bonus]);T.rep=Math.min(100,T.rep+.5);}}
 // board confidence
 const exp=EXPPPR[T.exp-1];const cp=csOrder(G).indexOf(me)+1;const delta=clamp((racePts-exp)/Math.max(exp,2)*2,-2.5,4)+(cp<=T.exp?1:-.8)+(T.cash<0?-3:0);G.conf=clamp(G.conf+delta,0,100);sum.conf=delta;
 // morale
 myDrivers(G).forEach(id=>{const d=G.drivers[id];const p=rec.order.indexOf(id);const tm=myDrivers(G).find(x=>x!==id);const tp=tm?rec.order.indexOf(tm):-1;
  let m=p<0?-4:(p<3?6:p<10?2:-1);if(tp>=0&&p>=0&&p<tp)m+=2;d.mor=clamp(d.mor+m,10,100);});
 Object.values(G.drivers).forEach(d=>{if(d.team&&d.team!==me){const p=rec.order.indexOf(d.id);d.mor=clamp(d.mor+(p<0?-3:p<5?3:p<10?1:-1),20,100);}});
 // development
 sum.dev=progressProjects(G);
 aiDevelop(G);
 // stories
 aiNews(G,W,rec);
 G.media=makeMedia(G,W,rec);
 G.round++;G.wk=null;G.race=null;
 if(G.conf<=0&&G.round>=8&&!G.sacked){G.sacked=true;news(G,`The board has lost all confidence. You have been dismissed by ${T.name}.`,'bad');}
 if(G.round<NR(G))G.obj=makeObjective(G);else G.obj=null;
 if(G.round===SUMR(G)+1){aiExtend(G);}
 if(G.round===SUMR(G)+1)news(G,'Summer break: the driver market is open. Contracts you sign now start next season.','mkt');
 G.lastSum=sum;
 return sum;
}
function aiNews(G,W,rec){
 const w=G.drivers[rec.order[0]];news(G,`${W.tr.n} GP: ${w.n} wins for ${tname(G,w.team)}${G.dw[w.id]===1?' - a first win this season':''}.`);
 const dn=Object.keys(rec.dnf).filter(id=>!rec.dnf[id].startsWith('DSQ')&&rec.dnf[id]!=='Crash'&&rec.dnf[id]!=='Collision');
 if(dn.length>=3)news(G,`Reliability headaches: ${dn.length} mechanical retirements in ${W.tr.n}.`);
}
// ---------- sponsor objectives ----------
function makeObjective(G){
 const T=G.teams[G.me];const rank=carRank(G).indexOf(G.me)+1;const tr=CAL(G)[G.round];
 const opts=[];
 const tp=Math.min(20,Math.max(1,rank*2-1+RI(-1,1)));
 opts.push({k:'top',n:tp,txt:`Finish P${tp} or better with either car`});
 if(rank<=8)opts.push({k:'both',n:Math.min(10,rank*2+2),txt:`Both cars finish P${Math.min(10,rank*2+2)} or better`});
 const rivals=carRank(G).filter(t=>t!==G.me);const ri=carRank(G).indexOf(G.me);const rv=rivals[clamp(ri-1+RI(0,1),0,rivals.length-1)];
 opts.push({k:'beat',t:rv,txt:`Beat both ${G.teams[rv].name} cars with your lead driver`});
 opts.push({k:'gain',n:4,txt:'Gain 4+ places from the grid with either car'});
 if(rank>4)opts.push({k:'pts',n:1,txt:'Score at least 1 point this weekend'});
 opts.push({k:'fin',txt:'Both cars see the chequered flag'});
 const o=pick(opts);o.bonus=+(1+Math.random()*2.5+(11-rank)*.1).toFixed(1);o.where=tr.n;return o;
}
function checkObj(G,o,W){
 const rec=W.res.R;const mine=myDrivers(G);const pos=id=>{const i=rec.order.indexOf(id);return i<0?99:i+1;};
 if(o.k==='top')return mine.some(id=>pos(id)<=o.n);
 if(o.k==='both')return mine.every(id=>pos(id)<=o.n);
 if(o.k==='beat'){const best=Math.min(...mine.map(pos));return best<99&&G.teams[o.t].d.every(id=>pos(id)>best);}
 if(o.k==='gain')return mine.some(id=>pos(id)<99&&rec.grid[id]-pos(id)>=o.n);
 if(o.k==='pts'){let p=0;mine.forEach(id=>p+=(rec.pts[id]||0)+(W.res.S&&W.res.S.pts[id]||0));return p>=o.n;}
 if(o.k==='fin')return mine.every(id=>pos(id)<99);
 return false;
}
// ---------- media questions ----------
function makeMedia(G,W,rec){
 if(Math.random()<.35)return null;
 const ds=myDrivers(G).map(id=>G.drivers[id]);if(ds.length<2)return null;
 const pos=id=>{const i=rec.order.indexOf(id);return i<0?99:i+1;};
 const [a,b]=pos(ds[0].id)<=pos(ds[1].id)?ds:[ds[1],ds[0]];
 const star=Object.values(G.drivers).filter(d=>d.team&&d.team!==G.me&&drvRating(d)>=88).sort(()=>Math.random()-.5)[0];
 const T=[
  {q:`${surname(b.n)} finished behind ${surname(a.n)} again. Is he under pressure for his seat?`,o:[
   {t:'He has my full support',e:{[b.id]:8,[a.id]:-2}},{t:'Results matter in this sport',e:{[b.id]:-8,conf:3}},{t:'Ask me at the end of the season',e:{[b.id]:-3}}]},
  {q:`Fans are saying ${surname(a.n)} is carrying this team. Agree?`,o:[
   {t:'He is a superstar, simple as that',e:{[a.id]:8,[b.id]:-6}},{t:'We win and lose as a team',e:{[a.id]:-2,[b.id]:3,conf:1}},{t:'Both drivers are delivering',e:{[a.id]:1,[b.id]:2}}]},
  {q:'Is the car good enough for your targets this year?',o:[
   {t:'Upgrades are coming - we will fight',e:{conf:3,rep:1,all:2}},{t:'We have work to do at the factory',e:{conf:-2,all:-1}},{t:'Our targets have not changed',e:{conf:1}}]},
  star?{q:`Rumours say you have spoken to ${star.n}. True?`,o:[
   {t:'Every top team talks to top drivers',e:{all:-6,rep:2}},{t:'I am happy with my line-up',e:{all:5}},{t:'No comment',e:{all:-2}}]}:null,
  {q:`A rival principal called your car "a copy" of theirs. Response?`,o:[
   {t:'They should focus on their own car',e:{rep:2,all:2}},{t:'Flattered they are watching us',e:{rep:1}},{t:'We will let the FIA decide',e:{conf:-1}}]},
  {q:`Your sponsors want more TV time. Will you change the driver schedule?`,o:[
   {t:'Yes, partners matter',e:{cash:2,all:-3}},{t:'No, racing comes first',e:{all:3,rep:-1}},{t:'We will find a balance',e:{cash:1,all:-1}}]}
 ].filter(Boolean);
 return pick(T);
}
function answerMedia(G,i){
 const m=G.media;if(!m)return;const e=m.o[i].e;const T=G.teams[G.me];
 Object.keys(e).forEach(k=>{const v=e[k];
  if(k==='conf')G.conf=clamp(G.conf+v,0,100);else if(k==='rep')T.rep=clamp(T.rep+v,0,100);else if(k==='cash')T.cash+=v;
  else if(k==='all')myDrivers(G).forEach(id=>G.drivers[id].mor=clamp(G.drivers[id].mor+v,10,100));
  else if(G.drivers[k])G.drivers[k].mor=clamp(G.drivers[k].mor+v,10,100);});
 G.media=null;
}

// ================= development =================
function devEff(G,tid,area){const t=G.teams[tid];const f=area==='aero'?t.tun:t.fac;return atr(G,tid)*(.85+f*.05)*(t.dev||1);}
function canPU(G){return G.pu[G.teams[G.me].pu].works===G.me;}
function startProject(G,area,size){
 const S=SIZES[size];if(G.devLeft<S.cost)return'Not enough budget left under the cost cap.';
 if(G.projects.filter(p=>p.left>0).length>=3)return'The factory can run 3 projects at once.';
 if(area==='pu'&&!canPU(G))return'Only works teams can develop their power unit.';
 if(G.round>=NR(G))return'The season is over.';
 const eff=devEff(G,G.me,area);const races=Math.max(1,S.races-(G.teams[G.me].fac>=5?1:0));
 const gain=(S.mu+gauss()*S.sd)*eff;
 G.devLeft-=S.cost;G.projects.push({area,size,left:races,gain,id:Date.now()+Math.random()});
 return null;
}
function applyGain(obj,key,g){const x=obj[key];const room=clamp((100-x)/8,.15,1);obj[key]=clamp(x+(g>0?g*room:g),40,99.5);}
function progressProjects(G){
 const out=[];const T=G.teams[G.me];
 G.projects.forEach(p=>{if(p.left<=0)return;p.left--;if(p.left===0){
  const obj=p.area==='pu'?G.pu[T.pu]:T;const key=p.area==='pu'?'r':p.area;const before=obj[key];applyGain(obj,key,p.gain);
  p.done=+(obj[key]-before).toFixed(2);out.push({area:p.area,size:p.size,gain:p.done});
  news(G,`${SIZES[p.size].n} (${AREAS[p.area]}) arrives: ${p.done>=0?'+':''}${p.done.toFixed(1)} rating${p.done<0?' - the parts did not correlate with the wind tunnel':''}.`,p.done<0?'bad':'dev');}});
 G.projects=G.projects.filter(p=>p.left>0||G.round-0<99).slice(-12);
 return out;
}
function aiDevelop(G){
 Object.values(G.teams).forEach(t=>{if(t.id===G.me)return;
  ['aero','ch'].forEach(a=>applyGain(t,a,.24*R_(0,2)*devEff(G,t.id,a)));
  t.rel=clamp(t.rel+R_(0,.3),50,98);});
 Object.values(G.pu).forEach(p=>{if(p.works!==G.me)applyGain(p,'r',.1*R_(0,2));});
}
function upgradeFacility(G,k){
 const T=G.teams[G.me];const lv=T[k];if(lv>=5)return'Already at the top level.';
 const cost=facCost(lv);if(T.cash<cost)return'Not enough cash.';
 T.cash-=cost;T[k]++;news(G,`${FACS[k]} upgraded to level ${T[k]}.`,'dev');return null;
}
const facCost=lv=>lv*8+4;

// ================= driver market =================
const askSal=d=>+Math.max(.5,1+Math.max(0,drvRating(d)-76)**2*.12).toFixed(1);
function seatsNext(G,tid){if(G.phase==='off')return G.teams[tid].d.slice();return Object.values(G.drivers).filter(d=>(d.next&&d.next.team===tid)||(!d.next&&d.team===tid&&d.yrs>1&&!d.leaving)).map(d=>d.id);}
function marketOpen(G){return G.round>SUMR(G)||G.phase==='off';}
function interest(G,d,sal,yrs){
 const me=G.me;const myO=carOvr(G,me);const theirO=d.team?carOvr(G,d.team):76;
 const rank=carRank(G).indexOf(me)+1;
 let v=50+(myO-theirO)*4+(sal/askSal(d)-1)*70;
 if(!d.team)v+=20;
 if(d.team===me)v+=10+(d.mor-60)*.6;
 if(drvRating(d)>=88&&rank>5)v-=25;
 if(d.age>=33&&yrs>=2)v+=5;
 if(d.age<=24&&yrs>=3)v-=5;
 if(d.next)v-=30;
 return Math.round(clamp(v,3,95));
}
function buyout(G,d){if(!d.team||d.team===G.me)return 0;const left=G.phase==='off'?d.yrs:d.yrs-1;if(left<=0)return 0;return +(d.sal*left*.6).toFixed(1);}
function offer(G,id,sal,yrs){
 const d=G.drivers[id];const me=G.me;const T=G.teams[me];
 if(!marketOpen(G))return{ok:false,msg:'The driver market opens after the Hungarian GP.'};
 if(d.refused===G.round+':'+G.year)return{ok:false,msg:`${d.n} will not talk again until after the next race.`};
 if(d.next)return{ok:false,msg:`${d.n} has already signed for ${tname(G,d.next.team)} next season.`};
 const seats=seatsNext(G,me).filter(x=>x!==id);if(seats.length>=2)return{ok:false,msg:'You already have two drivers signed for next season. Release one first.'};
 const bo=buyout(G,d);if(T.cash<bo)return{ok:false,msg:`You need $${bo}M cash for the buyout.`};
 const ch=interest(G,d,sal,yrs);
 if(Math.random()*100<ch){
  T.cash-=bo;
  if(d.team===me&&G.phase!=='off'){d.yrs=yrs+1;d.next={team:me,sal,yrs};d.mor=clamp(d.mor+8,10,100);}
  else d.next={team:me,sal,yrs};
  if(G.phase==='off')applyNext(G,d);
  if(d.st.titles>0&&d.team!==me)achieve(G,'sign',ACH.sign,[]);
  news(G,`${d.n} signs for ${G.teams[me].name}: ${yrs} year${yrs>1?'s':''} at $${sal}M a season${bo?` (buyout $${bo}M)`:''}.`,'mkt');
  if(d.team&&d.team!==me&&G.phase!=='off')news(G,`${d.n} will leave ${tname(G,d.team)} at the end of the season.`,'mkt');
  return{ok:true,msg:`${d.n} accepts!`};
 }
 d.refused=G.round+':'+G.year;if(d.team===me)d.mor=clamp(d.mor-5,10,100);
 return{ok:false,msg:`${d.n} turns down your offer.`};
}
function applyNext(G,d){
 if(d.team&&G.teams[d.team])G.teams[d.team].d=G.teams[d.team].d.filter(x=>x!==d.id);
 d.team=d.next.team;d.sal=d.next.sal;d.yrs=d.next.yrs;d.next=null;d.leaving=false;
 if(!G.teams[d.team].d.includes(d.id))G.teams[d.team].d.push(d.id);
}
function release(G,id){
 const d=G.drivers[id];const T=G.teams[G.me];
 if(G.phase==='off'){const cost=+(d.sal*Math.max(0,d.yrs)*.5).toFixed(1);T.cash-=cost;T.d=T.d.filter(x=>x!==id);d.team=null;d.yrs=0;news(G,`${d.n} released${cost?` ($${cost}M paid off)`:''}.`,'mkt');return null;}
 if(d.next&&d.next.team===G.me&&d.team!==G.me){d.next=null;news(G,`Deal with ${d.n} cancelled.`,'mkt');return null;}
 const cost=+(d.sal*Math.max(0,d.yrs-1)*.5).toFixed(1);T.cash-=cost;d.leaving=true;d.next=null;d.mor=clamp(d.mor-20,10,100);
 news(G,`${d.n} will leave at the end of the season${cost?` ($${cost}M settlement)`:''}.`,'mkt');return null;
}
function aiExtend(G){
 Object.values(G.drivers).forEach(d=>{if(!d.team||d.team===G.me||d.yrs!==1||d.next)return;
  if(drvRating(d)>=80&&d.age<39&&Math.random()<.6){d.yrs+=RI(1,3);d.sal=Math.max(d.sal,askSal(d)*.9);news(G,`${d.n} extends with ${tname(G,d.team)}.`,'mkt');}});
}
function teamOrder(G,R){
 const s=R.cars.filter(c=>!c.dnf);for(let i=1;i<s.length;i++){const a=s[i-1],b=s[i];if(a.mine&&b.mine){
  const t=a.tot;a.tot=b.tot+.3;b.tot=t;G.drivers[a.id].mor=clamp(G.drivers[a.id].mor-10,10,100);
  log(R,`Team orders: ${surname(G.drivers[a.id].n)} lets ${surname(G.drivers[b.id].n)} through. He is not happy.`,'radio',true);sortCars(R);return true;}}
 return false;
}
function newJunior(G){
 G.jr++;const id='J'+G.jr;const pot=RI(78,93);const base=RI(68,75);
 const d=mkDriver([id,pick(FIRST)+' '+pick(LAST),pick(NATS),RI(18,20),base,base+RI(-2,2),base+RI(-2,2),base+RI(-3,3),base+RI(-3,2),pot,null,.5,0]);
 G.drivers[id]=d;G.ds[id]=0;G.dw[id]=0;return d;
}

// ================= season end / off-season =================
function seasonEnd(G){
 const me=G.me,T=G.teams[me];const cso=csOrder(G),dso=dsOrder(G);const pos=cso.indexOf(me)+1;
 const champ=dso[0],cchamp=cso[0];
 G.drivers[champ].st.titles++;
 const S={year:G.year,team:me,pos,pts:G.cs[me],wins:G.season.wins,pod:G.season.pod,poles:G.season.poles,champ,champT:G.drivers[champ].team,cchamp,target:T.exp,dso:dso.slice(0,10),cso:cso.slice()};
 const prize=PRIZE[pos-1];T.cash+=prize;S.prize=prize;
 const out=[];
 if(G.drivers[champ].team===me){G.titles.wdc++;achieve(G,'wdc',ACH.wdc,out);}
 if(cchamp===me){G.titles.wcc++;achieve(G,'wcc',ACH.wcc,out);}
 achieve(G,'survive',ACH.survive,out);
 const diff=T.exp-pos;G.conf=clamp(G.conf+diff*6+(diff>=0?10:0),0,100);
 S.verdict=diff>=2?'The board is delighted.':diff>=0?'The board is satisfied - target met.':diff>=-2?'The board is disappointed.':'The board is furious.';
 if(G.conf<15&&pos>T.exp+1){G.sacked=true;S.verdict='The board has dismissed you.';}
 S.ach=out;G.history.push(S);
 news(G,`${YL(G,G.year)} champions: ${G.drivers[champ].n} (${tname(G,G.drivers[champ].team)}) and ${G.teams[cchamp].name}. ${T.name} finished P${pos}.`);
 G.phase='off';G.offSum=S;
 // contracts roll: pre-signed deals apply, expiring drivers become free agents
 Object.values(G.drivers).forEach(d=>{
  if(d.next){applyNext(G,d);return;}
  if(!d.team)return;
  d.yrs--;if(d.yrs<=0||d.leaving){G.teams[d.team].d=G.teams[d.team].d.filter(x=>x!==d.id);d.team=null;d.yrs=0;d.leaving=false;}
 });
 // ageing, development, retirements
 if(!G.legends){Object.values(G.drivers).forEach(d=>{
  d.age++;const k=['pace','rc','tyre','wet','cons'];
  k.forEach(a=>{let g=0;if(d.age<=24)g=RI(0,3);else if(d.age<=29)g=RI(0,1);else if(d.age>=34)g=-RI(0,d.age>=38?2:1);
   if(g>0)d[a]=Math.min(d.pot+(a==='rc'||a==='cons'?2:0),d[a]+g);else d[a]=Math.max(55,d[a]+g);});
  d.mor=65;
  if(!d.team&&d.age>=37&&Math.random()<(d.age-36)*.22){d.retired=true;news(G,`${d.n} retires from Formula 1.`);}
 });
 Object.keys(G.drivers).forEach(id=>{if(G.drivers[id].retired&&!G.drivers[id].team){delete G.drivers[id];delete G.ds[id];delete G.dw[id];}});
 for(let i=0;i<4;i++)newJunior(G);}
 // AI teams sign drivers for empty seats, best teams pick first
 aiFillSeats(G);
 return S;
}
function aiFillSeats(G){
 carRank(G).forEach(tid=>{if(tid===G.me)return;const t=G.teams[tid];
  while(t.d.length<2){const fa=Object.values(G.drivers).filter(d=>!d.team&&!d.retired).sort((a,b)=>(drvRating(b)+(b.pot-drvRating(b))*.25*(b.age<23)+R_(-2,2))-(drvRating(a)+(a.pot-drvRating(a))*.25*(a.age<23)));
   const d=fa[0];if(!d)break;d.team=tid;d.yrs=RI(1,3);d.sal=askSal(d);t.d.push(d.id);news(G,`${d.n} joins ${t.name} for ${YL(G,G.year+1)}.`,'mkt');}});
}
function newSeason(G){
 if(G.teams[G.me].d.length<2){const fa=Object.values(G.drivers).filter(d=>!d.team).sort((a,b)=>drvRating(b)-drvRating(a));
  while(G.teams[G.me].d.length<2&&fa.length){const d=fa.shift();d.team=G.me;d.yrs=1;d.sal=askSal(d);G.teams[G.me].d.push(d.id);news(G,`With a seat empty, ${d.n} is placed in your car on a one-year deal.`,'mkt');}}
 aiFillSeats(G);
 const order=csOrder(G);order.forEach((t,i)=>G.lastRank[t]=i+1);
 // regulations converge the field a little
 Object.values(G.teams).forEach(t=>{['aero','ch'].forEach(a=>t[a]=clamp(t[a]-(t[a]-84)*.22+R_(-1,1),55,99));t.rel=clamp(t.rel+R_(-2,3),60,97);
  t.rep=clamp(t.rep+(6-G.lastRank[t.id])*1.2,30,100);t.exp=t.id===G.me?Math.max(1,Math.min(10,G.lastRank[t.id]-(G.lastRank[t.id]>1?1:0))):t.exp;});
 Object.values(G.pu).forEach(p=>p.r=clamp(p.r-(p.r-85)*.15,70,99));
 G.year++;G.round=0;G.phase='hq';G.devLeft=COST_CAP;G.projects=G.projects.filter(p=>p.left>0);
 Object.keys(G.ds).forEach(k=>{G.ds[k]=0;G.dw[k]=0;});Object.keys(G.cs).forEach(k=>{G.cs[k]=0;G.cw[k]=0;});
 G.res=[];G.season={wins:0,pod:0,poles:0,dnf:0};
 G.obj=makeObjective(G);
 news(G,`The ${YL(G,G.year)} season begins. Board target: P${G.teams[G.me].exp} or better.`);
}
function takeNewJob(G){
 // after sacking: offered the lowest team
 const tid=csOrder(G).slice().reverse().find(t=>t!==G.me);G.me=tid;G.sacked=false;G.conf=55;G.teams[tid].exp=Math.min(10,G.lastRank[tid]||10);
 news(G,`${G.teams[tid].name} hire you as team principal. A fresh start.`);
}


if(typeof module!=='undefined')module.exports={};
