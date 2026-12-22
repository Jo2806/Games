// ---- Spielarten (Varianten) ----
// Alle Spielarten nutzen dasselbe Modell: Kanten zwischen Inseln mit Wegpunkten (für Kreuzungen) und Zeichen-Segmenten.
// p.mode: classic|felsen|drei|frage|baum|kreuz|netze|diag|ring · p.rocks: [[x,y]] · p.col: Farbe je Insel (0/1)
// p.hid: Inseln mit „?“ · p.sv: Lösung je Kante (in der Reihenfolge von buildV)
// Klassische Rätsel kommen aus HashiCore.generate. Für die anderen Spielarten gibt es hier einen eigenen Löser,
// der die Zusatzregeln kennt, und einen Generator, der nur Rätsel mit genau einer Lösung liefert.
// n: Name, d: kurze Zeile in der Liste, r: Regel oben in der Anleitung
const MD={
  classic:{n:"Klassisch",d:"Waagerecht, senkrecht, höchstens doppelt",r:""},
  felsen:{n:"Felsen",d:"Felsen im Wasser sperren den Weg",r:"Im Wasser liegen Felsen. Über einen Felsen führt keine Brücke, eine Insel dahinter musst du auf einem anderen Weg erreichen."},
  drei:{n:"Drei Brücken",d:"Bis zu drei Brücken zwischen zwei Inseln",r:"Zwischen zwei Inseln dürfen bis zu drei Brücken liegen. Jedes Wischen legt eine Brücke mehr, nach der dritten wird die Verbindung wieder entfernt."},
  frage:{n:"Fragezeichen",d:"Manche Inseln verraten ihre Zahl nicht",r:"Eine Insel mit „?“ verrät ihre Zahl nicht. Sie braucht mindestens eine Brücke, wie viele genau, ergibt sich aus den anderen Inseln."},
  baum:{n:"Ohne Kreis",d:"Kein Rundweg, jede Insel auf genau einem Weg",r:"Die Brücken dürfen keinen Rundweg bilden: Von jeder Insel führt genau ein Weg zu jeder anderen. Eine doppelte Brücke zählt dabei nicht als Rundweg."},
  kreuz:{n:"Kreuzungen",d:"Brücken dürfen übereinander führen",r:"Brücken dürfen übereinander führen und sich kreuzen. Alle anderen Regeln bleiben gleich."},
  netze:{n:"Zwei Netze",d:"Gold und Violett bilden je ein eigenes Netz",r:"Goldene und violette Inseln bilden je ein eigenes Netz. Brücken verbinden nur Inseln gleicher Farbe und dürfen sich auch zwischen den Netzen nicht kreuzen."},
  diag:{n:"Diagonalen",d:"Brücken auch schräg im 45°-Winkel",r:"Brücken laufen auch schräg im 45°-Winkel. Du wischst dafür in acht Richtungen. Auch schräge Brücken dürfen sich nicht kreuzen."},
  ring:{n:"Ringwelt",d:"Brücken führen über den Rand hinaus",r:"Das Brett ist an den Rändern verbunden: Eine Brücke darf am Rand hinaus und auf der gegenüberliegenden Seite wieder herein. Solche Brücken siehst du im Streifen um das Brett."}},MDK=Object.keys(MD);
const hk=(m,z)=>m&&m!=="classic"?m+"-"+z:z;
const MXB=m=>m==="drei"?3:2;

function buildV(p){
  const w=p.w,h=p.h,I=p.islands,n=I.length,mode=p.mode||"classic",wrap=mode==="ring",col=p.col||[];
  const pos=new Map();I.forEach((q,i)=>pos.set(q[1]*w+q[0],i));
  const rock=new Set((p.rocks||[]).map(r=>r[1]*w+r[0]));
  const dirs=mode==="diag"?[[1,0],[0,1],[1,1],[1,-1]]:[[1,0],[0,1]];
  const ea=[],eb=[],keys=[],dir=[],len=[],wr=[],sig=[];
  for(let i=0;i<n;i++)dirs.forEach(([dx,dy],di)=>{let x=I[i][0],y=I[i][1],L=0,k=[],wd=false;
    for(let s=0;s<Math.max(w,h);s++){
      let nx=x+dx,ny=y+dy;
      if(dx===1&&dy!==0)k.push("d"+(2*x+1)+","+(2*y+dy));      // Mittelpunkt eines Diagonalschritts
      if(nx<0||nx>=w||ny<0||ny>=h){if(!wrap)return;nx=(nx+w)%w;ny=(ny+h)%h;wd=true}
      L++;x=nx;y=ny;
      if(rock.has(y*w+x))return;
      const j=pos.get(y*w+x);
      if(j!==undefined){if(j===i)return;if(mode==="netze"&&(col[i]|0)!==(col[j]|0))return;
        ea.push(i);eb.push(j);keys.push(k);dir.push([dx,dy]);len.push(L);wr.push(wd);sig.push(i+"-"+j+"-"+di+(wd?"w":""));return}
      k.push("p"+x+","+y)}});
  const E=ea.length,xo=Array.from({length:E},()=>[]),own=new Map();
  for(let e=0;e<E;e++)for(const k of keys[e]){if(!own.has(k))own.set(k,[]);own.get(k).push(e)}
  for(const l of own.values())for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){xo[l[a]].push(l[b]);xo[l[b]].push(l[a])}
  const cross=mode==="kreuz"?xo.map(()=>[]):xo;
  const inc=Array.from({length:n},()=>[]);for(let e=0;e<E;e++){inc[ea[e]].push(e);inc[eb[e]].push(e)}
  // Zeichen-Segmente in Gitterkoordinaten; über den Rand: zwei Stücke, die am Rand abgeschnitten werden
  const seg=[];for(let e=0;e<E;e++){const a=I[ea[e]],b=I[eb[e]],[dx,dy]=dir[e],L=len[e];
    seg.push(wr[e]?[[a[0],a[1],a[0]+dx*L,a[1]+dy*L],[b[0]-dx*L,b[1]-dy*L,b[0],b[1]]]:[[a[0],a[1],b[0],b[1]]])}
  const need=I.map(q=>q[2]);
  return{n,E,ea,eb,inc,cross,xo,dir,wr,seg,sig,need,keys,mx:MXB(mode)}}

const svOf=(m,pairs)=>{const sv=new Int8Array(m.E),k=new Map();for(let e=0;e<m.E;e++)k.set(Math.min(m.ea[e],m.eb[e])+"-"+Math.max(m.ea[e],m.eb[e])+(m.wr[e]?"w":""),e);
  for(const [a,b,v,w] of pairs){const e=k.get(Math.min(a,b)+"-"+Math.max(a,b)+(w?"w":""));if(e!==undefined)sv[e]=v}return Array.from(sv)};
const recount=(p,m,sv)=>{p.islands.forEach(q=>q[2]=0);for(let e=0;e<m.E;e++)if(sv[e]){p.islands[m.ea[e]][2]+=sv[e];p.islands[m.eb[e]][2]+=sv[e]}};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function compsOf(n,m,sv,skip){const p=Array.from({length:n},(_,i)=>i),f=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x};
  for(let e=0;e<m.E;e++)if(sv[e]&&e!==skip){const a=f(m.ea[e]),b=f(m.eb[e]);if(a!==b)p[a]=b}return Array.from({length:n},(_,i)=>f(i))}
// Lösungswerte über die Kanten-Kennung (sig) auf ein neu gebautes Modell übertragen
const remapSv=(m0,sv,m1)=>{const v=new Map();for(let e=0;e<m0.E;e++)if(sv[e])v.set(m0.sig[e],sv[e]);return m1.sig.map(s=>v.get(s)||0)};

// ---------------------------------------------------------------- Löser
// Wie der klassische Löser (Stufe 1: Zählen und Kreuzungen, 2: + Teilnetz-Schlüsse, 3: + einen Schritt vorausdenken),
// zusätzlich: Inseln mit „?“ (mindestens eine Brücke), bis zu drei Brücken, Netze je Farbe, kein Rundweg.
// Alle Schlüsse sind zwingend: ist danach alles entschieden, hat das Rätsel genau eine Lösung.
function ctxV(p,m){const n=m.n,hid=new Uint8Array(n),col=p.col||[],gs=[0,0],gsz=new Int32Array(n);
  for(const i of p.hid||[])hid[i]=1;for(let i=0;i<n;i++)gs[col[i]|0]++;for(let i=0;i<n;i++)gsz[i]=gs[col[i]|0];
  return{hid,col,gsz,baum:p.mode==="baum"}}
function initV(m,c){const lo=new Int8Array(m.E),hi=new Int8Array(m.E),nh=i=>c.hid[i]?m.mx:m.need[i];
  for(let e=0;e<m.E;e++)hi[e]=Math.min(m.mx,nh(m.ea[e]),nh(m.eb[e]));return{lo,hi}}
function localV(m,lo,hi,iso,c){const{n,E,inc,cross,need,ea,eb}=m;let ch=true;
  while(ch){ch=false;
    for(let i=0;i<n;i++){const ie=inc[i],nl=c.hid[i]?1:need[i],nh=c.hid[i]?99:need[i];let slo=0,shi=0;
      for(const e of ie){slo+=lo[e];shi+=hi[e]}
      if(slo>nh||shi<nl)return false;
      for(const e of ie){const a=Math.max(lo[e],nl-(shi-hi[e])),b=Math.min(hi[e],nh-(slo-lo[e]));if(a>b)return false;
        if(a!==lo[e]||b!==hi[e]){slo+=a-lo[e];shi+=b-hi[e];lo[e]=a;hi[e]=b;ch=true}}}
    for(let e=0;e<E;e++){
      if(lo[e]>0)for(const f of cross[e])if(hi[f]>0){if(lo[f]>0)return false;hi[f]=0;ch=true}
      const a=ea[e],b=eb[e];
      if(iso&&!c.hid[a]&&!c.hid[b]&&c.gsz[a]>2&&hi[e]>lo[e]&&hi[e]===need[a]&&hi[e]===need[b]){hi[e]--;ch=true}}
    if(c.baum){const p=new Int32Array(n);for(let i=0;i<n;i++)p[i]=i;const f=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x};
      for(let e=0;e<E;e++)if(lo[e]>0){const a=f(ea[e]),b=f(eb[e]);if(a===b)return false;p[a]=b}
      for(let e=0;e<E;e++)if(lo[e]===0&&hi[e]>0&&f(ea[e])===f(eb[e])){hi[e]=0;ch=true}}}
  return true}
function globalV(m,lo,hi,c){const{n,E,ea,eb,inc,need}=m;
  const U=new Int32Array(n);for(let i=0;i<n;i++)U[i]=i;const f=x=>{while(U[x]!==x)x=U[x]=U[U[x]];return x};
  for(let e=0;e<E;e++)if(hi[e]>0)U[f(ea[e])]=f(eb[e]);
  const r=[-1,-1];for(let i=0;i<n;i++){const k=c.col[i]|0,q=f(i);if(r[k]<0)r[k]=q;else if(r[k]!==q)return false}
  const L=new Int32Array(n);for(let i=0;i<n;i++)L[i]=i;const g=x=>{while(L[x]!==x)x=L[x]=L[L[x]];return x};
  for(let e=0;e<E;e++)if(lo[e]>0)L[g(ea[e])]=g(eb[e]);
  const open=new Uint8Array(n),size=new Int32Array(n);
  for(let i=0;i<n;i++){let s=0,u=false;for(const e of inc[i]){s+=lo[e];if(hi[e]!==lo[e])u=true}
    if(u||(c.hid[i]?s<1:s!==need[i]))open[g(i)]=1;size[g(i)]++}
  for(let i=0;i<n;i++)if(g(i)===i&&!open[i]&&size[i]<c.gsz[i])return false;
  return true}
const propV=(m,lo,hi,t,c)=>t<2?localV(m,lo,hi,false,c):localV(m,lo,hi,true,c)&&globalV(m,lo,hi,c);
function lookV(m,lo,hi,c,st){let pr=true;
  while(pr){pr=false;
    for(let e=0;e<m.E;e++){if(lo[e]===hi[e])continue;
      for(const v of [lo[e],hi[e]]){const l2=lo.slice(),h2=hi.slice();l2[e]=h2[e]=v;
        if(!propV(m,l2,h2,2,c)){if(v===lo[e])lo[e]++;else hi[e]--;if(!propV(m,lo,hi,2,c))return false;st.steps++;pr=true;break}}}}
  return true}
const doneV=(lo,hi)=>{for(let e=0;e<lo.length;e++)if(lo[e]!==hi[e])return false;return true};
function solveV(p,m,tier){const c=ctxV(p,m),{lo,hi}=initV(m,c);
  if(!propV(m,lo,hi,tier,c))return{ok:false};
  if(doneV(lo,hi)||tier<3)return{ok:true,solved:doneV(lo,hi),steps:0,lo,hi};
  const st={steps:0};if(!lookV(m,lo,hi,c,st))return{ok:false};
  return{ok:true,solved:doneV(lo,hi),steps:st.steps,lo,hi}}

// ---------------------------------------------------------------- Generator
// Ablauf wie beim klassischen Generator: Inseln und eine geplante Lösung auslegen, die Spielart einbauen,
// dann logisch lösen. Bleibt etwas offen, wird an einer offenen Stelle repariert (Brücke ändern, bei Felsen
// bevorzugt einen Felsen setzen), bis das Rätsel mit den Techniken der Stufe eindeutig lösbar ist.
function generateV(mode,w,h,level,maxAttempts){
  const cfg=HashiCore.LEVELS[level],target=Math.max(4,Math.floor(w*h*.3)),mx=MXB(mode);
  for(let att=0;att<(maxAttempts||400);att++){
    const{pts,bridges}=HashiCore.generateLayout(w,h,target,Math.random,cfg.dbl,mode==="baum"||mode==="netze"?0:cfg.loops,1.0);
    if(pts.length<target*.85)continue;
    let l=0,r=0,t=0,b=0;for(const [x,y] of pts){if(x===0)l=1;if(x===w-1)r=1;if(y===0)t=1;if(y===h-1)b=1}
    if(!(l&&r&&t&&b))continue;
    const order=pts.map((_,i)=>i).sort((i,j)=>pts[i][1]-pts[j][1]||pts[i][0]-pts[j][0]),re=[];order.forEach((o,k)=>re[o]=k);
    const p={w,h,islands:order.map(i=>[pts[i][0],pts[i][1],0]),mode};
    let m=buildV(p);const pairs=[];for(const [k,v] of bridges)pairs.push([re[Math.floor(k/100000)],re[k%100000],v]);
    let sv=svOf(m,pairs);
    const used=()=>{const s=new Set();for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])s.add(k);return s};
    const conn=()=>{const c=compsOf(m.n,m,sv,-1),col=p.col||[],rt=[-1,-1];for(let i=0;i<m.n;i++){const k=col[i]|0;if(rt[k]<0)rt[k]=c[i];else if(rt[k]!==c[i])return false}return true};
    // Spielart einbauen
    if(mode==="felsen"){ // Grundbestand an Felsen auf freien Feldern ungenutzter Brücken
      const U=used(),occ=new Set(p.islands.map(q=>q[1]*w+q[0])),cand=new Set();
      for(let e=0;e<m.E;e++)if(!sv[e])for(const k of m.keys[e])if(k[0]==="p"&&!U.has(k))cand.add(k.slice(1));
      p.rocks=shuf([...cand]).slice(0,Math.round(w*h*(level==="schwer"?.015:.04))).map(c=>c.split(",").map(Number)).filter(([x,y])=>!occ.has(y*w+x));
      const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    if(mode==="drei")for(let e=0;e<m.E;e++)if(sv[e]===2&&Math.random()<.5)sv[e]=3;
    if(mode==="netze"){let best=-1,bs=0;
      for(let e=0;e<m.E;e++)if(sv[e]){const c=compsOf(m.n,m,sv,e),k=c.filter(x=>x===c[0]).length,s=Math.min(k,m.n-k);if(s>bs){bs=s;best=e}}
      if(bs<m.n*.3)continue;
      const c=compsOf(m.n,m,sv,best);p.col=c.map(x=>x===c[0]?0:1);if(p.col.filter(x=>x).length>m.n/2)p.col=p.col.map(x=>1-x);
      sv[best]=0;const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    if(mode==="kreuz"||mode==="diag"||mode==="ring"){
      const want=mode==="kreuz"?Math.max(3,Math.round(m.n*.15)):mode==="diag"?Math.round(m.n*.4):Math.max(3,Math.round(m.n*.2));let add=0;
      for(const e of shuf([...Array(m.E).keys()])){if(add>=want)break;if(sv[e])continue;const U=used(),free=m.keys[e].every(k=>!U.has(k));
        const ok=mode==="kreuz"?m.xo[e].some(f=>sv[f])&&m.keys[e].length<7:mode==="diag"?m.dir[e][1]!==0&&m.dir[e][0]!==0&&free:m.wr[e]&&free;
        if(ok){sv[e]=Math.random()<cfg.dbl?2:1;add++}}
      if(mode==="ring"&&!add)continue}
    // Reparieren, bis eindeutig
    for(let fix=0,FX=mode==="diag"?5000:300;fix<FX;fix++){
      const need=new Array(m.n).fill(0);for(let e=0;e<m.E;e++)if(sv[e]){need[m.ea[e]]+=sv[e];need[m.eb[e]]+=sv[e]}
      if(need.some(d=>d===0))break;
      p.islands.forEach((q,i)=>q[2]=need[i]);m.need=need;
      // Stufe 3 ist teuer: solange nach Stufe 2 noch viel offen ist, gleich dort reparieren
      let res=null;if(cfg.tier===3&&m.E>70){const r2=solveV(p,m,2);if(!r2.ok)break;let u=0;for(let e=0;e<m.E;e++)if(r2.lo[e]!==r2.hi[e])u++;if(!r2.solved&&u>m.E*.2)res=r2}
      if(!res)res=solveV(p,m,cfg.tier);if(!res.ok)break;
      if(res.solved){
        if(res.steps/m.n<cfg.min)break;
        if(cfg.tier>1){const lo=solveV(p,m,cfg.tier-1);let op=0;for(let e=0;e<m.E;e++)if(lo.lo[e]!==lo.hi[e])op++;if(lo.solved||op<cfg.open*m.E)break}
        if(mode==="frage"){ // Zahlen verstecken, solange das Rätsel eindeutig und gleich schwer bleibt
          const hid=[],cap=Math.max(2,Math.round(m.n*.25));
          for(const i of shuf([...Array(m.n).keys()])){if(hid.length>=cap)break;p.hid=hid.concat(i);
            const s=solveV(p,m,cfg.tier);if(s.ok&&s.solved)hid.push(i)}
          p.hid=hid.sort((a,b)=>a-b);if(hid.length<Math.min(cap,3))break}
        if(mode==="felsen"&&!(p.rocks||[]).length)break;
        p.sv=sv;p.level=level;return p}
      const und=[];for(let e=0;e<m.E;e++)if(res.lo[e]!==res.hi[e])und.push(e);
      let done=false;
      // Felsen: einen Felsen auf ein freies Feld einer offenen Brücke setzen
      if(mode==="felsen"&&(p.rocks||[]).length<w*h*.09&&Math.random()<.85){const U=used(),occ=new Set(p.islands.map(q=>q[1]*w+q[0])),cand=[];
        for(const e of und)if(!sv[e])for(const k of m.keys[e])if(k[0]==="p"&&!U.has(k))cand.push(k.slice(1));
        if(cand.length){const [x,y]=cand[Math.floor(Math.random()*cand.length)].split(",").map(Number);
          if(!occ.has(y*w+x)){p.rocks=(p.rocks||[]).concat([[x,y]]);const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;done=true}}}
      for(let tr=0;tr<14&&!done;tr++){const e=und[Math.floor(Math.random()*und.length)],vals=[];for(let v=0;v<=mx;v++)if(v!==sv[e])vals.push(v);
        const v=vals[Math.floor(Math.random()*vals.length)];
        if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
        if(mode==="baum"&&v>0&&!sv[e]){const c=compsOf(m.n,m,sv,-1);if(c[m.ea[e]]===c[m.eb[e]])continue}
        const old=sv[e];sv[e]=v;if(v===0&&!conn()){sv[e]=old;continue}
        done=true}
      if(!done)break}}
  throw new Error("Kein eindeutiges Rätsel gefunden ("+mode+", "+w+"×"+h+", "+level+")")}

// ---------------------------------------------------------------- Schwierigkeit „Schwer“
// Maß: Wie oft bleibt man nach den einfachen Regeln (Stufe 2) stecken und muss vorausdenken (Runden), und wie viele
// Vorausdenk-Schlüsse gibt es dann jeweils zur Auswahl (Breite, wenige = schwer zu finden). Siehe HashiCore.hardRounds.
function hardV(p){const m=buildV(p),c=ctxV(p,m);m.need=p.islands.map(q=>q[2]);
  const s3=solveV(p,m,3);if(!s3.ok||!s3.solved)return null;
  const s2=solveV(p,m,2);if(!s2.ok||s2.solved)return null;
  const r=HashiCore.hardRounds(m,s2.lo,s2.hi,(l,h)=>propV(m,l,h,2,c));if(!r.ok||!r.rounds)return null;
  return{rounds:r.rounds,width:r.width,score:r.rounds-.05*Math.min(r.width,16)}}
// Kleine Änderungen an der geplanten Lösung ausprobieren und behalten, wenn das Rätsel eindeutig bleibt und nicht
// leichter wird. Brücken, die die Spielart ausmachen (über den Rand, schräg, kreuzend), werden nicht entfernt.
function climbV(p,cur,until){const m=buildV(p),sv=p.sv.slice(),mx=m.mx,mode=p.mode||"classic",col=p.col||[];
  const feat=e=>mode==="ring"?m.wr[e]:mode==="diag"?m.dir[e][0]&&m.dir[e][1]:mode==="kreuz"?m.xo[e].some(f=>sv[f]>0):false;
  const okNet=()=>{const c=compsOf(m.n,m,sv,-1),rt=[-1,-1];for(let i=0;i<m.n;i++){const k=col[i]|0;if(rt[k]<0)rt[k]=c[i];else if(rt[k]!==c[i])return false}
    if(mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(sv[e])u++;if(u!==m.n-1)return false}return true};
  while(Date.now()<until){const e=Math.floor(Math.random()*m.E),o=sv[e];if(o&&feat(e))continue;
    const vals=[];for(let v=0;v<=mx;v++)if(v!==o)vals.push(v);const v=vals[Math.floor(Math.random()*vals.length)];
    if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
    sv[e]=v;if(!okNet()){sv[e]=o;continue}
    recount(p,m,sv);if(p.islands.some(q=>!q[2])){sv[e]=o;recount(p,m,sv);continue}
    const s=hardV(p);if(s&&s.score>=cur.score){cur=s;continue}
    sv[e]=o;recount(p,m,sv)}
  p.sv=Array.from(sv);return cur}
// „Schwer“: innerhalb der Zeit mehrere Rätsel erzeugen, jedes etwas verschärfen und das schwerste nehmen.
function pickHard(make,ms){const t0=Date.now(),end=t0+(ms||1300);let best=null,bs=null;
  do{let p;try{p=make()}catch(e){continue}const s=hardV(p);if(!s)continue;
    const s2=climbV(p,s,Math.min(end,Date.now()+Math.max(150,(end-t0)/4)));
    if(!bs||s2.score>bs.score){best=p;bs=s2}
    if(bs.rounds>=3&&bs.width<=6)break}while(Date.now()<end);
  if(best)best.hard=bs;return best}

// Kleine handgebaute Beispiele für Startseite und Auswahlliste
const EXV={
  classic:null,
  felsen:{w:6,h:6,isl:[[0,0],[5,0],[0,3],[3,3],[5,3],[0,5],[3,5]],br:[[0,2,2],[2,3,1],[3,4,2],[1,4,2],[2,5,1],[5,6,2],[3,6,1]],rocks:[[2,0],[4,1],[1,4]]},
  drei:{w:5,h:5,isl:[[0,0],[4,0],[0,2],[2,2],[4,2],[2,4],[4,4]],br:[[0,1,3],[0,2,2],[2,3,3],[3,4,1],[1,4,2],[4,6,3],[6,5,1],[3,5,2]]},
  frage:{w:6,h:6,isl:[[0,0],[3,0],[5,0],[0,2],[3,2],[5,3],[0,5],[3,5],[5,5]],br:[[0,1,2],[1,2,1],[0,3,1],[1,4,2],[3,4,1],[2,5,2],[4,7,1],[3,6,2],[6,7,1],[7,8,2],[5,8,1]],hid:[4,8]},
  baum:{w:5,h:5,isl:[[0,0],[3,0],[0,2],[3,2],[0,4],[3,4]],br:[[0,1,2],[0,2,1],[2,3,2],[3,5,1],[2,4,2]]},
  kreuz:{w:5,h:5,isl:[[0,0],[2,0],[4,0],[0,2],[4,2],[0,4],[2,4],[4,4]],br:[[3,4,1],[1,6,2],[0,1,1],[0,3,2],[3,5,1],[5,6,1],[6,7,2],[7,4,1],[1,2,1],[2,4,2]]},
  netze:{w:6,h:6,isl:[[0,0],[4,0],[2,1],[5,1],[0,3],[4,3],[0,5],[2,5],[5,5]],col:[0,0,1,1,0,0,1,1,1],br:[[0,1,2],[1,5,1],[0,4,2],[2,7,2],[7,8,1],[6,7,1],[3,8,2]]},
  diag:{w:5,h:5,isl:[[0,0],[2,0],[0,2],[2,2],[4,2],[0,4],[4,4]],br:[[0,1,1],[1,3,1],[0,3,2],[1,4,2],[3,4,1],[4,6,2],[3,6,1],[2,3,1],[5,2,2],[5,3,1]]},
  ring:{w:5,h:5,isl:[[1,0],[1,2],[4,2],[1,4],[4,4]],br:[[0,1,1],[1,2,2,1],[2,4,1],[0,3,2,1],[3,4,1,1]]}};
const EXP={};
function exP(mode){if(EXP[mode])return EXP[mode];let p;
  if(mode==="classic"){const b=HashiCore.generate(7,5,"leicht",20261216);p={w:b.w,h:b.h,islands:b.islands.map(q=>q.slice()),mode};p.sv=svOf(buildV(p),b.solution)}
  else{const x=EXV[mode];p={w:x.w,h:x.h,islands:x.isl.map(q=>[q[0],q[1],0]),mode,rocks:x.rocks,col:x.col,hid:x.hid};const m=buildV(p);p.sv=svOf(m,x.br);recount(p,m,p.sv)}
  return EXP[mode]=p}

// Prüfen, ob gelöst: Zahlen (bei „?“ mindestens eine Brücke), Zusammenhang (je Farbe), bei „Ohne Kreis“ kein Rundweg
function solvedV(p,m,st,deg){const hid=new Set(p.hid||[]);
  for(let i=0;i<m.n;i++){const d=deg(i);if(hid.has(i)?d<1:d!==p.islands[i][2])return false}
  const c=compsOf(m.n,m,st,-1),col=p.col||[],roots=new Map();
  for(let i=0;i<m.n;i++){const k=col[i]|0;if(!roots.has(k))roots.set(k,c[i]);else if(roots.get(k)!==c[i])return false}
  if(p.mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(st[e])u++;if(u!==m.n-1)return false}
  return true}
if(typeof module!=="undefined"&&module.exports)module.exports={hardV,climbV,pickHard,MD,MDK,buildV,svOf,solveV,generateV,solvedV,exP,compsOf,ctxV,initV,propV};
