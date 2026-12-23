// ---- Spielarten (Varianten) ----
// Alle Spielarten nutzen dasselbe Modell: Kanten zwischen Inseln mit Wegpunkten (für Kreuzungen) und Zeichen-Segmenten.
// p.mode: Schlüssel aus MD · p.rocks: [[x,y]] · p.col: Farbe je Insel (0/1)
// p.hid: Inseln mit „?“ · p.sv: Lösung je Kante (in der Reihenfolge von buildV)
// p.buoys, p.ships: [[x,y]] · p.toll: [[x,y,Zahl]] · p.big: [[Insel,Breite,Höhe]], Inselfeld x,y ist oben links
// p.fl: Höhe einer Etage (Brett = obere Etage, eine Zeile Abstand, untere Etage) · p.stairs: Inseln auf beiden Etagen
// p.fog: {r,s:[[x,y]]} anfangs freie Stellen im Nebel · p.clr: Inseln, um die sich der Nebel schon gelichtet hat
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
  ring:{n:"Ringwelt",d:"Brücken führen über den Rand hinaus",r:"Das Brett ist an den Rändern verbunden: Eine Brücke darf am Rand hinaus und auf der gegenüberliegenden Seite wieder herein. Solche Brücken siehst du im Streifen um das Brett."},
  bojen:{n:"Bojen",d:"Über jede Boje muss eine Brücke führen",r:"Im Wasser schwimmen Bojen. Über jede Boje muss am Ende eine Brücke führen, einfach oder doppelt. Eine überbrückte Boje wechselt die Farbe."},
  schiffe:{n:"Schiffe",d:"Jedes Schiff braucht freie Fahrt zum Rand",r:"Jedes Schiff muss den Rand des Bretts erreichen können. Es fährt waagerecht und senkrecht über freies Wasser, nicht schräg. Inseln und Brücken versperren ihm den Weg, und über das Schiff selbst führt keine Brücke. Ein eingeschlossenes Schiff wird rot."},
  maut:{n:"Maut",d:"Rauten zählen die Brücken ringsum",r:"Die Zahl in einer Raute sagt, auf wie vielen der vier Felder direkt daneben (oben, unten, links, rechts) eine Brücke liegt. Eine doppelte Brücke zählt dabei einfach, Inseln zählen nicht. Über die Raute selbst führt keine Brücke."},
  gross:{n:"Große Inseln",d:"Lange Inseln mit mehr Anlegestellen",r:"Manche Inseln sind zwei oder drei Felder lang. An jedem ihrer Felder können Brücken anlegen, auch mehrere nebeneinander zur selben Nachbarinsel. Die Zahl zählt alle Brücken der ganzen Insel."},
  etagen:{n:"Zwei Etagen",d:"Zwei Bretter, durch Treppen verbunden",r:"Zwei Bretter liegen übereinander. Eckige Inseln sind Treppen: Sie stehen auf beiden Etagen an derselben Stelle und haben auf jeder mindestens eine Brücke. Ihre Zahl zählt die Brücken beider Etagen zusammen. Über die Treppen müssen alle Inseln ein einziges Netz bilden."},
  nebel:{n:"Nebel",d:"Fertige Inseln lichten den Nebel",r:"Anfangs siehst du nur einen Teil des Bretts. Von den nächsten Inseln im Nebel erkennst du den Umriss, aber keine Zahl. Bis dorthin kannst du schon bauen. Hat eine Insel genau die richtigen Brücken, lichtet sich der Nebel um sie herum und bei den verbundenen Inseln. Bleibt er liegen, stimmt dort noch etwas nicht. Raten musst du nie."}};
// Reihenfolge in Auswahl und Bestenliste: Ähnliches beieinander, von klassisch bis ganz anders. [Überschrift, Spielarten]
const GRP=[["Original",["classic"]],["Streng",["baum","netze"]],["Im Wasser",["felsen","bojen","maut","schiffe"]],["Andere Brücken",["drei","kreuz","diag"]],["Andere Hinweise",["frage","nebel"]],["Ganz anders",["gross","ring","etagen"]]],MDK=GRP.flatMap(g=>g[1]);
const hk=(m,z)=>m&&m!=="classic"?m+"-"+z:z;
const MXB=m=>m==="drei"?3:2;

function buildV(p){
  const w=p.w,h=p.h,I=p.islands,n=I.length,mode=p.mode||"classic",wrap=mode==="ring",col=p.col||[];
  // Felder je Insel: meist eins, große Inseln mehrere, Treppen eins je Etage
  const cells=I.map(q=>[[q[0],q[1]]]);
  for(const [i,bw,bh] of p.big||[]){cells[i]=[];for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)cells[i].push([I[i][0]+x,I[i][1]+y])}
  for(const i of p.stairs||[])cells[i].push([I[i][0],I[i][1]+p.fl+1]);
  const pos=new Map();cells.forEach((l,i)=>l.forEach(c=>pos.set(c[1]*w+c[0],i)));
  const rock=new Set([...(p.rocks||[]),...(p.ships||[]),...(p.toll||[])].map(r=>r[1]*w+r[0]));
  if(p.fl)for(let x=0;x<w;x++)rock.add(p.fl*w+x);
  const dirs=mode==="diag"?[[1,0],[0,1],[1,1],[1,-1]]:[[1,0],[0,1]];
  const ea=[],eb=[],keys=[],dir=[],len=[],wr=[],sig=[],pa=[],pb=[];
  for(let i=0;i<n;i++)for(const c0 of cells[i])dirs.forEach(([dx,dy],di)=>{let x=c0[0],y=c0[1],L=0,k=[],wd=false;
    for(let s=0;s<Math.max(w,h);s++){
      let nx=x+dx,ny=y+dy;
      if(dx===1&&dy!==0)k.push("d"+(2*x+1)+","+(2*y+dy));      // Mittelpunkt eines Diagonalschritts
      if(nx<0||nx>=w||ny<0||ny>=h){if(!wrap)return;nx=(nx+w)%w;ny=(ny+h)%h;wd=true}
      L++;x=nx;y=ny;
      if(rock.has(y*w+x))return;
      const j=pos.get(y*w+x);
      if(j!==undefined){if(j===i)return;if(mode==="netze"&&(col[i]|0)!==(col[j]|0))return;
        ea.push(i);eb.push(j);keys.push(k);dir.push([dx,dy]);len.push(L);wr.push(wd);pa.push(c0);pb.push([x,y]);sig.push(i+"-"+j+"-"+di+(mode==="gross"||mode==="etagen"?"@"+(di?x:y):"")+(wd?"w":""));return}
      k.push("p"+x+","+y)}});
  const E=ea.length,xo=Array.from({length:E},()=>[]),own=new Map();
  for(let e=0;e<E;e++)for(const k of keys[e]){if(!own.has(k))own.set(k,[]);own.get(k).push(e)}
  for(const l of own.values())for(let a=0;a<l.length;a++)for(let b=a+1;b<l.length;b++){xo[l[a]].push(l[b]);xo[l[b]].push(l[a])}
  const cross=mode==="kreuz"?xo.map(()=>[]):xo;
  const inc=Array.from({length:n},()=>[]);for(let e=0;e<E;e++){inc[ea[e]].push(e);inc[eb[e]].push(e)}
  // Zeichen-Segmente in Gitterkoordinaten; über den Rand: zwei Stücke, die am Rand abgeschnitten werden
  const seg=[];for(let e=0;e<E;e++){const a=pa[e],b=pb[e],[dx,dy]=dir[e],L=len[e];
    seg.push(wr[e]?[[a[0],a[1],a[0]+dx*L,a[1]+dy*L],[b[0]-dx*L,b[1]-dy*L,b[0],b[1]]]:[[a[0],a[1],b[0],b[1]]])}
  const need=I.map(q=>q[2]);
  const m={n,E,ea,eb,inc,cross,xo,dir,wr,seg,sig,need,keys,cells,pa,pb,mx:MXB(mode)};
  // Treppen: Brücken je Etage; in der Lösung braucht jede Treppe auf beiden Etagen mindestens eine
  if(p.stairs)m.stf=p.stairs.flatMap(i=>[0,1].map(k=>inc[i].filter(e=>(pa[e][1]>p.fl?1:0)===k)));
  if(p.buoys)m.by=p.buoys.map(([x,y])=>own.get("p"+x+","+y)||[]);
  // Neben einer Mautstelle liegt je Seite höchstens eine mögliche Brücke (quer dazu), q[2] ist die Zahl
  if(p.toll)m.tl=p.toll.map(q=>({q,e:[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dy])=>own.get("p"+(q[0]+dx)+","+(q[1]+dy))||[])}));
  if(p.ships){m.w=w;m.h=h;m.sh=p.ships.map(q=>q[1]*w+q[0]);m.wall=new Uint8Array(w*h);for(const c of pos.keys())m.wall[c]=1;
    m.ec=keys.map(k=>k.filter(s=>s[0]==="p").map(s=>{const [x,y]=s.slice(1).split(",").map(Number);return y*w+x}))}
  return m}
// Schiffe: kürzester Weg (Felder) vom Feld s über freies Wasser bis zu einem Randfeld, sonst null. bl: gesperrte Felder
function shipWay(m,bl,s){const{w,h}=m,from=new Int32Array(w*h).fill(-1),q=[s];from[s]=s;
  for(let k=0;k<q.length;k++){const c=q[k],x=c%w,y=(c-x)/w;
    if(!x||!y||x===w-1||y===h-1){const r=[c];let a=c;while(from[a]!==a)r.push(a=from[a]);return r.reverse()}
    for(const d of [c-1,c+1,c-w,c+w])if(from[d]<0&&!bl[d]){from[d]=c;q.push(d)}}
  return null}
const shipBl=(m,v)=>{const b=m.wall.slice();for(let e=0;e<m.E;e++)if(v[e]>0)for(const c of m.ec[e])b[c]=1;return b};
// Zusatzregeln der Spielart für eine Belegung: je Boje, Mautstelle und Schiff, ob sie erfüllt ist
const xState=(m,sv)=>({by:(m.by||[]).map(l=>l.some(e=>sv[e]>0)),tl:(m.tl||[]).map(t=>t.e.filter(e=>sv[e]>0).length),sh:m.sh?(b=>m.sh.map(s=>!!shipWay(m,b,s)))(shipBl(m,sv)):[]});
const stairOk=(m,sv)=>m.stf.every(l=>l.some(e=>sv[e]>0));
const xOk=(m,sv)=>{if(m.stf&&!stairOk(m,sv))return false;if(!m.by&&!m.tl&&!m.sh)return true;const x=xState(m,sv);return x.by.every(a=>a)&&x.sh.every(a=>a)&&x.tl.every((a,k)=>a===m.tl[k].q[2])};
const reToll=(m,sv)=>{for(const t of m.tl||[])t.q[2]=t.e.filter(e=>sv[e]>0).length};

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
  const z=p.free===undefined?-1:p.free;if(z>=0){hid[z]=1;gsz.fill(n-1)}return{hid,col,gsz,z,baum:p.mode==="baum"}}
function initV(m,c){const lo=new Int8Array(m.E),hi=new Int8Array(m.E),nh=i=>c.hid[i]?m.mx:m.need[i];
  for(let e=0;e<m.E;e++)hi[e]=Math.min(m.mx,nh(m.ea[e]),nh(m.eb[e]));return{lo,hi}}
function localV(m,lo,hi,iso,c){const{n,E,inc,cross,need,ea,eb}=m;let ch=true;
  while(ch){ch=false;
    for(let i=0;i<n;i++){const ie=inc[i],nl=i===c.z?0:c.hid[i]?1:need[i],nh=c.hid[i]?99:need[i];let slo=0,shi=0;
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
      for(let e=0;e<E;e++)if(lo[e]===0&&hi[e]>0&&f(ea[e])===f(eb[e])){hi[e]=0;ch=true}}
    if(m.by)for(const l of m.by){let k=0,f=-1;for(const e of l)if(hi[e]>0){k++;f=e}
      if(!k)return false;if(k===1&&!lo[f]){lo[f]=1;ch=true}}
    if(m.tl)for(const t of m.tl){let a=0,b=0;for(const e of t.e){if(lo[e]>0)a++;if(hi[e]>0)b++}
      if(a>t.q[2]||b<t.q[2])return false;
      if(a<b&&(a===t.q[2]||b===t.q[2]))for(const e of t.e)if(!lo[e]&&hi[e]>0){if(a===t.q[2])hi[e]=0;else lo[e]=1;ch=true}}
    // Schiffe: Brücken, die den letzten Weg zum Rand versperren würden, fallen weg (nur Brücken auf dem kürzesten Weg kommen in Frage)
    if(m.sh&&!ch){const bl=shipBl(m,lo);for(const s of m.sh){const way=shipWay(m,bl,s);if(!way)return false;const on=new Set(way);
      for(let e=0;e<E;e++)if(!lo[e]&&hi[e]>0&&m.ec[e].some(c=>on.has(c))){const b=bl.slice();for(const c of m.ec[e])b[c]=1;
        if(!shipWay(m,b,s)){hi[e]=0;ch=true}}}}}
  return true}
function globalV(m,lo,hi,c){const{n,E,ea,eb,inc,need}=m;
  const U=new Int32Array(n);for(let i=0;i<n;i++)U[i]=i;const f=x=>{while(U[x]!==x)x=U[x]=U[U[x]];return x};
  for(let e=0;e<E;e++)if(hi[e]>0)U[f(ea[e])]=f(eb[e]);
  const r=[-1,-1];for(let i=0;i<n;i++){if(i===c.z)continue;const k=c.col[i]|0,q=f(i);if(r[k]<0)r[k]=q;else if(r[k]!==q)return false}
  const L=new Int32Array(n);for(let i=0;i<n;i++)L[i]=i;const g=x=>{while(L[x]!==x)x=L[x]=L[L[x]];return x};
  for(let e=0;e<E;e++)if(lo[e]>0)L[g(ea[e])]=g(eb[e]);
  const open=new Uint8Array(n),size=new Int32Array(n);
  for(let i=0;i<n;i++){let s=0,u=false;for(const e of inc[i]){s+=lo[e];if(hi[e]!==lo[e])u=true}
    if(u||i===c.z||(c.hid[i]?s<1:s!==need[i]))open[g(i)]=1;size[g(i)]++}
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
const touchesAll=(pts,w,h)=>{let l=0,r=0,t=0,b=0;for(const [x,y] of pts){if(x===0)l=1;if(x===w-1)r=1;if(y===0)t=1;if(y===h-1)b=1}return l&&r&&t&&b};
// Zwei Etagen (je w×h): zwei Auslegungen; was auf beiden an derselben Stelle liegt, wird eine Treppe
function layFloors(w,h,cfg){const tg=Math.max(4,Math.floor(w*h*.3)),lay=()=>{for(let k=0;k<60;k++){const l=HashiCore.generateLayout(w,h,tg,Math.random,cfg.dbl,cfg.loops,1.0);if(l.pts.length>=tg*.85&&touchesAll(l.pts,w,h))return l}return null};
  const A=lay(),B=lay();if(!A||!B)return null;
  const at=new Map(A.pts.map((q,i)=>[q[1]*w+q[0],i])),idx=[],isl=A.pts.map(q=>[q[0],q[1],0]),stairs=[];
  B.pts.forEach((q,i)=>{const a=at.get(q[1]*w+q[0]);if(a!==undefined){idx[i]=a;stairs.push(a)}else{idx[i]=isl.length;isl.push([q[0],q[1]+h+1,0])}});
  if(stairs.length<2||stairs.length>Math.max(3,isl.length*.2))return null;
  const p={w,h:2*h+1,islands:isl,mode:"etagen",fl:h,stairs},m=buildV(p),sv=new Array(m.E).fill(0);
  const v=new Map(),put=(L,f,ix)=>{for(const [k,n] of L.bridges){const a=ix(Math.floor(k/100000)),b=ix(k%100000);v.set(f+":"+Math.min(a,b)+"-"+Math.max(a,b),n)}};
  put(A,0,i=>i);put(B,1,i=>idx[i]);
  for(let e=0;e<m.E;e++)sv[e]=v.get((m.pa[e][1]>h?1:0)+":"+Math.min(m.ea[e],m.eb[e])+"-"+Math.max(m.ea[e],m.eb[e]))||0;
  // Einige Brücken weglassen, die nur einen Rundweg über die Treppen schließen: so hängen die Etagen aneinander
  const dg=i=>m.inc[i].reduce((s,e)=>s+sv[e],0);
  for(const e of shuf([...Array(m.E).keys()])){if(!sv[e]||Math.random()<.35||dg(m.ea[e])<=sv[e]||dg(m.eb[e])<=sv[e])continue;
    const o=sv[e];sv[e]=0;const c=compsOf(m.n,m,sv,-1);if(c.some(x=>x!==c[0])||!stairOk(m,sv))sv[e]=o}
  return{p,m,sv}}
// Große Inseln: einzelne Inseln in freies Wasser oder entlang einer eigenen Brücke um ein oder zwei Felder verlängern
function growBig(p,m,sv,want){const{w,h}=p;p.big=[];
  for(const i of shuf([...Array(m.n).keys()])){if(p.big.length>=want)break;
    const occ=new Map(),br=new Map();m.cells.forEach((l,k)=>l.forEach(c=>occ.set(c[1]*w+c[0],k)));
    for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])br.set(k,e);
    const [x0,y0]=p.islands[i],goal=Math.random()<.3?3:2;
    for(const [dx,dy] of shuf([[1,0],[-1,0],[0,1],[0,-1]])){let k=0;
      while(k<goal-1){const x=x0+dx*(k+1),y=y0+dy*(k+1);if(x<0||y<0||x>=w||y>=h||occ.has(y*w+x))break;
        const e=br.get("p"+x+","+y);if(e!==undefined&&!((m.ea[e]===i||m.eb[e]===i)&&!!m.dir[e][0]===!!dx))break;
        if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)return false;const o=occ.get(Y*w+X);return o!==undefined&&o!==i}))break;
        k++}
      if(!k)continue;
      p.islands[i][0]=Math.min(x0,x0+dx*k);p.islands[i][1]=Math.min(y0,y0+dy*k);p.big.push([i,dx?k+1:1,dy?k+1:1]);
      const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;break}}
  return{m,sv}}
// Bojen und Schiffe müssen zur geplanten Lösung passen, Mautzahlen werden neu gezählt
const xOkRe=(m,sv)=>{reToll(m,sv);return xOk(m,sv)};
// Zwei Etagen: mindestens eine Etage zerfällt ohne die andere, die Treppen werden also wirklich gebraucht
function floorsNeed(p,m,sv){return[0,1].some(f=>{const on=e=>(m.pa[e][1]>p.fl?1:0)===f,v=Array.from(sv,(x,e)=>on(e)?x:0),c=compsOf(m.n,m,v,-1),s=new Set();
  m.cells.forEach((l,i)=>{if(l.some(q=>(q[1]>p.fl?1:0)===f))s.add(c[i])});return s.size>1})}
// Schiffe: Wie oft braucht man den Schluss „diese Brücke würde ein Schiff einschließen“? Zum Vergleich zählt ein Schiff nur als
// Hindernis (wie ein Felsen). n: Schiffe, ohne deren Einkreis-Schluss die Stufe nicht aufgeht · list: welche · all: ganz ohne geht es nicht auf
function shipNeed(p,tier,few){const rock=on=>Object.assign({},p,{ships:p.ships.filter((_,i)=>!on(i)),rocks:p.ships.filter((_,i)=>on(i))}),un=(q,k)=>{const s=solveV(q,buildV(q),k);return!s.ok||!s.solved};
  const all=un(rock(()=>true),3);let k=0;
  // few: nach so vielen gebrauchten Schiffen aufhören zu zählen
  const list=p.ships.map((_,i)=>all&&!(k>=few)&&un(rock(j=>j===i),tier)&&!!++k);return{all,list,n:list.filter(x=>x).length}}
// Wie viele Schiffe so gebraucht werden sollen (Mittel und Schwer): 2 auf dem kleinen, bis 6 auf dem größten Brett
// Schwer: eines genügt, pickHard verschärft danach weiter
const shipGoal=(w,h,tier)=>tier>2?1:w*h<60?2:w*h<100?3:w*h<150?4:6;
// Ein eindeutiges Schiffe-Rätsel umbauen, bis genug Schiffe gebraucht werden: eine Brücke ändern und, wenn es dadurch mehrdeutig
// wird, ein Schiff dorthin setzen, wo erst das Einkreisen wieder Eindeutigkeit schafft.
function shipClimb(p,cfg,until){const goal=shipGoal(p.w,p.h,cfg.tier),solvedAt=k=>{const s=solveV(p,buildV(p),k);return s.ok&&s.solved},
    // lv: schwer genug für die Stufe · s: Wertung beim Umbauen
    good=()=>{if(!solvedAt(cfg.tier))return null;const q=shipNeed(p,cfg.tier,goal);q.lv=!solvedAt(cfg.tier-1);q.s=q.n+(q.lv?1.5:0);return q},
    put=(ships,s0,v0)=>{p.ships=ships;p.sv=remapSv(buildV(Object.assign({},p,{ships:s0})),v0,buildV(p))};
  let cur=good(),last=Date.now();if(!cur)return null;const stall=p.w*p.h>140?400:p.w*p.h>90?300:200; // so lange ohne Fortschritt: lieber neu anfangen
  while(Date.now()<until&&Date.now()<last+stall&&(!cur.lv||cur.n<goal)){const s0=p.ships,v0=p.sv,isl=p.islands.map(q=>q[2]);let q=null;
    const m=buildV(p),sv=v0.slice(),e=Math.floor(Math.random()*m.E),v=(sv[e]+1+Math.floor(Math.random()*2))%3;
      if(v&&m.cross[e].some(f=>sv[f]>0))continue;
      sv[e]=v;const c=compsOf(m.n,m,sv,-1);if(c.some(x=>x!==c[0])||!xOk(m,sv))continue;
      p.sv=sv;recount(p,m,sv);
      const r=solveV(p,buildV(p),cfg.tier);if(r.ok&&r.solved)q=good();
      else if(r.ok&&s0.length<shipWant(p.w,p.h))for(const c of shipCells(p,m,sv,r.hi).slice(0,5)){put(s0.concat([c]),s0,sv);if(solvedAt(cfg.tier)){q=good();if(q&&q.s>cur.s)break;q=null}p.ships=s0;p.sv=sv}
    if(q&&(q.s>cur.s||q.s===cur.s&&p.ships.length<=s0.length)){if(q.s>cur.s)last=Date.now();cur=q}
    else{p.ships=s0;p.sv=v0;p.islands.forEach((a,k)=>a[2]=isl[k])}}
  return cur}
// Felder für ein neues Schiff mit freiem Weg zum Rand, nicht direkt am Rand; lange Wege bevorzugt, sie lassen sich leichter einkreisen
// hi: höchstmögliche Brücken; nur Felder, die mit ihnen eingeschlossen wären, denn nur dort hilft das Einkreisen
function shipCells(p,m,sv,hi){const {w,h}=p,rim=Math.min(w,h)<9?1:2,occ=new Set((p.ships||[]).map(q=>q[1]*w+q[0])),bl=shipBl(m,sv),bh=hi&&shipBl(m,hi),out=[];
  for(const l of m.cells)for(const c of l)occ.add(c[1]*w+c[0]);for(let e=0;e<m.E;e++)if(sv[e])for(const k of m.keys[e])if(k[0]==="p"){const [x,y]=k.slice(1).split(",").map(Number);occ.add(y*w+x)}
  for(let y=rim;y<h-rim;y++)for(let x=rim;x<w-rim;x++)if(!occ.has(y*w+x)){const l=shipWay(m,bl,y*w+x);if(l&&!(bh&&shipWay(m,bh,y*w+x)))out.push([Math.random()*l.length*Math.min(x,y,w-1-x,h-1-y),x,y])}
  return out.sort((a,b)=>b[0]-a[0]).map(q=>[q[1],q[2]])}
// Schiffe in Mittel und Schwer: ein leichtes Rätsel mit vielen Schiffen umbauen, bis das Einkreisen gebraucht wird
function deepShips(w,h,level){const cfg=HashiCore.LEVELS[level],goal=shipGoal(w,h,cfg.tier),t0=Date.now(),
    // Schwer sucht kürzer, denn pickHard verschärft das Rätsel danach noch
    end=t0+(w*h>140?1900:1300)*(cfg.tier>2?.3:1);let best=null;
  do{const p=generateV("schiffe",w,h,"leicht");p.level=level;if(p.ships.length<shipWant(w,h)*.7&&Date.now()<end)continue;
    const q=shipClimb(p,cfg,best?end:Math.max(end,Date.now()+500));
    if(q&&q.lv&&q.n&&(!best||q.n>best.need)){p.need=q.n;best=p}
  }while(!(best&&(best.need>=goal||Date.now()>=end))&&Date.now()-t0<6000);
  if(!best)throw new Error("Kein eindeutiges Rätsel gefunden (schiffe, "+w+"×"+h+", "+level+")");return best}
// So viele Schiffe wie möglich ins offene Wasser setzen, mit Abstand zueinander. Die Lösung bleibt gültig und damit die einzige
const shipWant=(w,h)=>Math.round(w*h*.035)+2;
function fillShips(p){for(const gap of [2,1])for(;;){if(p.ships.length>=shipWant(p.w,p.h))return p;const m=buildV(p),
    c=shipCells(p,m,p.sv).filter(c=>p.ships.every(s=>Math.max(Math.abs(s[0]-c[0]),Math.abs(s[1]-c[1]))>gap));if(!c.length)break;
    p.ships=p.ships.concat([c[Math.floor(Math.random()*c.length)]]);p.sv=remapSv(m,p.sv,buildV(p))}
  return p}
function generateV(mode,w,h,level,maxAttempts){
  if(mode==="schiffe"&&HashiCore.LEVELS[level].tier>1)return deepShips(w,h,level);
  const cfg=HashiCore.LEVELS[level],target=Math.max(4,Math.floor(w*h*.3)),mx=MXB(mode);
  for(let att=0;att<(maxAttempts||400);att++){
    let p,m,sv;
    if(mode==="etagen"){const q=layFloors(w,h,cfg);if(!q)continue;({p,m,sv}=q)}
    else{
      const{pts,bridges}=HashiCore.generateLayout(w,h,target,Math.random,cfg.dbl,mode==="baum"||mode==="netze"?0:mode==="schiffe"?cfg.loops*.5:cfg.loops,1.0);
      if(pts.length<target*.85||!touchesAll(pts,w,h))continue;
      const order=pts.map((_,i)=>i).sort((i,j)=>pts[i][1]-pts[j][1]||pts[i][0]-pts[j][0]),re=[];order.forEach((o,k)=>re[o]=k);
      p={w,h,islands:order.map(i=>[pts[i][0],pts[i][1],0]),mode};
      m=buildV(p);const pairs=[];for(const [k,v] of bridges)pairs.push([re[Math.floor(k/100000)],re[k%100000],v]);
      sv=svOf(m,pairs)}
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
    if(mode==="gross"){({m,sv}=growBig(p,m,sv,Math.max(2,Math.round(m.n*.22))));if(p.big.length<2)continue;
      const big=new Set(p.big.map(b=>b[0]));let add=Math.round(m.n*.25);
      for(const e of shuf([...Array(m.E).keys()])){if(!add)break;if(sv[e]||!big.has(m.ea[e])&&!big.has(m.eb[e]))continue;const U=used();
        if(m.keys[e].every(k=>!U.has(k))){sv[e]=Math.random()<cfg.dbl?2:1;add--}}}
    // Bojen, Schiffe, Maut: ein paar von Anfang an, weitere kommen beim Reparieren dazu, wo sie Mehrdeutiges klären
    const XF={bojen:"buoys",schiffe:"ships",maut:"toll"}[mode],A=w*h,xMin=XF?Math.max(2,Math.round(A*(mode==="schiffe"?.02:.03))):0,xMax=XF?Math.max(3,Math.round(A*(mode==="schiffe"?.04:mode==="bojen"?.08:.09))):0;
    if(XF){p[XF]=[];const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1}
    // Mögliche Felder; bei near nur solche, die eine noch offene Brücke betreffen
    const rim=mode==="schiffe"?Math.min(w,h)<9?1:2:0;
    const xCand=near=>{const U=used(),occ=new Set(p[XF].map(q=>q[1]*w+q[0]));for(const l of m.cells)for(const c of l)occ.add(c[1]*w+c[0]);const out=[],nk=near&&new Set(near.flatMap(e=>m.keys[e]));
      const bl=mode==="schiffe"&&shipBl(m,sv);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(occ.has(y*w+x))continue;const k="p"+x+","+y,on=U.has(k);
        if(mode==="bojen"){if(on&&(!nk||nk.has(k)))out.push([x,y])}
        else if(on)continue;
        else if(mode==="maut"){if(!nk||[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>nk.has("p"+(x+a)+","+(y+b))))out.push([x,y,0])}
        else if(Math.min(x,y,w-1-x,h-1-y)>=rim){const l=shipWay(m,bl,y*w+x);if(l)out.push([x,y,l.length])}}
      // Schiffe: lange Wege zum Rand bevorzugen, sie lassen sich leichter einkreisen
      if(mode==="schiffe")return out.map(q=>[Math.random()*q[2],q]).sort((a,b)=>b[0]-a[0]).map(q=>[q[1][0],q[1][1]]);
      return shuf(out)};
    const xAdd=c=>{p[XF]=p[XF].concat([c]);const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;reToll(m,sv)};
    if(XF){for(let k=0;k<xMin;k++){const c=xCand();if(!c.length)break;xAdd(c[0])}if(p[XF].length<xMin)continue}
    // Reparieren, bis eindeutig
    for(let fix=0,FX=mode==="diag"?5000:300;fix<FX;fix++){
      const need=new Array(m.n).fill(0);for(let e=0;e<m.E;e++)if(sv[e]){need[m.ea[e]]+=sv[e];need[m.eb[e]]+=sv[e]}
      if(need.some(d=>d===0))break;
      p.islands.forEach((q,i)=>q[2]=need[i]);m.need=need;reToll(m,sv);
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
        // Die Bojen, Schiffe oder Mautstellen müssen zum Lösen gebraucht werden
        if(XF){const q=Object.assign({},p,{[XF]:[]}),s=solveV(q,buildV(q),3);if(s.ok&&s.solved)break}
        if(mode==="etagen"&&!floorsNeed(p,m,sv))break;
        p.sv=Array.from(sv);p.level=level;return mode==="schiffe"?fillShips(p):p}
      const und=[];for(let e=0;e<m.E;e++)if(res.lo[e]!==res.hi[e])und.push(e);
      let done=false;
      // Felsen: einen Felsen auf ein freies Feld einer offenen Brücke setzen
      if(mode==="felsen"&&(p.rocks||[]).length<w*h*.09&&Math.random()<.85){const U=used(),occ=new Set(p.islands.map(q=>q[1]*w+q[0])),cand=[];
        for(const e of und)if(!sv[e])for(const k of m.keys[e])if(k[0]==="p"&&!U.has(k))cand.push(k.slice(1));
        if(cand.length){const [x,y]=cand[Math.floor(Math.random()*cand.length)].split(",").map(Number);
          if(!occ.has(y*w+x)){p.rocks=(p.rocks||[]).concat([[x,y]]);const m1=buildV(p);sv=remapSv(m,sv,m1);m=m1;done=true}}}
      if(XF&&p[XF].length<xMax&&Math.random()<.6){const c=xCand(und);
        if(mode!=="schiffe"){if(c.length){xAdd(c[0]);done=true}}
        else{ // Schiff dort, wo es am meisten klärt
          let best=null,bu=und.length;for(const q of c.slice(0,8)){const p2=Object.assign({},p,{ships:p.ships.concat([q])}),m2=buildV(p2),s=solveV(p2,m2,Math.min(2,cfg.tier));if(!s.ok)continue;
            let u=0;for(let e=0;e<m2.E;e++)if(s.lo[e]!==s.hi[e])u++;
            if(u<bu){bu=u;best=q}}
          if(best){xAdd(best);done=true}}}
      for(let tr=0;tr<14&&!done;tr++){const e=und[Math.floor(Math.random()*und.length)],vals=[];for(let v=0;v<=mx;v++)if(v!==sv[e])vals.push(v);
        const v=vals[Math.floor(Math.random()*vals.length)];
        if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
        if(mode==="baum"&&v>0&&!sv[e]){const c=compsOf(m.n,m,sv,-1);if(c[m.ea[e]]===c[m.eb[e]])continue}
        const old=sv[e];sv[e]=v;if(v===0&&!conn()||!xOkRe(m,sv)){sv[e]=old;continue}
        done=true}
      if(!done)break}}
  throw new Error("Kein eindeutiges Rätsel gefunden ("+mode+", "+w+"×"+h+", "+level+")")}

// ---------------------------------------------------------------- Schwierigkeit „Schwer“
// Maß: Wie oft bleibt man nach den einfachen Regeln (Stufe 2) stecken und muss vorausdenken (Runden), und wie viele
// Vorausdenk-Schlüsse gibt es dann jeweils zur Auswahl (Breite, wenige = schwer zu finden). Siehe HashiCore.hardRounds.
// min: Wertung, die mindestens erreicht werden muss (spart die teure Prüfung der Schiffe)
function hardV(p,min){const m=buildV(p),c=ctxV(p,m);m.need=p.islands.map(q=>q[2]);
  const s3=solveV(p,m,3);if(!s3.ok||!s3.solved)return null;
  const s2=solveV(p,m,2);if(!s2.ok||s2.solved)return null;
  const r=HashiCore.hardRounds(m,s2.lo,s2.hi,(l,h)=>propV(m,l,h,2,c));if(!r.ok||!r.rounds)return null;
  const score=r.rounds-.05*Math.min(r.width,16);if(score<min)return null;
  // Schiffe: Auch nach dem Verschärfen muss das Einkreisen nötig sein
  if(p.need&&!shipNeed(p,3,1).n)return null;
  return{rounds:r.rounds,width:r.width,score}}
// Kleine Änderungen an der geplanten Lösung ausprobieren und behalten, wenn das Rätsel eindeutig bleibt und nicht
// leichter wird. Brücken, die die Spielart ausmachen (über den Rand, schräg, kreuzend), werden nicht entfernt.
function climbV(p,cur,until){const m=buildV(p),sv=p.sv.slice(),mx=m.mx,mode=p.mode||"classic",col=p.col||[];
  const feat=e=>mode==="ring"?m.wr[e]:mode==="diag"?m.dir[e][0]&&m.dir[e][1]:mode==="kreuz"?m.xo[e].some(f=>sv[f]>0):false;
  const okNet=()=>{const c=compsOf(m.n,m,sv,-1),rt=[-1,-1];for(let i=0;i<m.n;i++){const k=col[i]|0;if(rt[k]<0)rt[k]=c[i];else if(rt[k]!==c[i])return false}
    if(mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(sv[e])u++;if(u!==m.n-1)return false}return true};
  while(Date.now()<until){const e=Math.floor(Math.random()*m.E),o=sv[e];if(o&&feat(e))continue;
    const vals=[];for(let v=0;v<=mx;v++)if(v!==o)vals.push(v);const v=vals[Math.floor(Math.random()*vals.length)];
    if(v>0&&m.cross[e].some(f=>sv[f]>0))continue;
    sv[e]=v;if(!okNet()||!xOkRe(m,sv)){sv[e]=o;continue}
    recount(p,m,sv);if(p.islands.some(q=>!q[2])){sv[e]=o;recount(p,m,sv);reToll(m,sv);continue}
    const s=hardV(p,cur.score);if(s){cur=s;continue}
    sv[e]=o;recount(p,m,sv);reToll(m,sv)}
  p.sv=Array.from(sv);return cur}
// „Schwer“: innerhalb der Zeit mehrere Rätsel erzeugen, jedes etwas verschärfen und das schwerste nehmen.
function pickHard(make,ms){const t0=Date.now(),end=t0+(ms||1300);let best=null,bs=null;
  do{let p;try{p=make()}catch(e){continue}const s=hardV(p);if(!s)continue;
    const s2=climbV(p,s,Math.min(end,Date.now()+Math.max(150,(end-t0)/(p.ships?1.5:4))));
    if(!bs||s2.score>bs.score){best=p;bs=s2}
    if(bs.rounds>=3&&bs.width<=6)break}while(Date.now()<end);
  if(best)best.hard=bs;return best}

// ---------------------------------------------------------------- Nebel
// Der Nebel kommt nachträglich auf ein fertiges klassisches Rätsel. foggy() spielt es durch: Was sich nur aus dem Sichtbaren
// sicher folgern lässt, wird fertig gebaut und lichtet den Nebel. Geht es nicht weiter, kommt eine freie Stelle dazu.
const fogHole=(v,w,h,r,x,y)=>{const R=Math.ceil(r);for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const X=x+a,Y=y+b;if(a*a+b*b<=r*r&&X>=0&&Y>=0&&X<w&&Y<h)v[Y*w+X]=1}};
// Sichtbare Felder: freie Stellen vom Anfang, dazu um jede richtig fertige Insel (clr) und die Inseln, zu denen ihre Brücken
// führen, samt dem Wasser dazwischen. Liegt keine Insel mehr im Nebel, ist alles frei
function fogVis(p,m,clr){const w=p.w,h=p.h,v=new Uint8Array(w*h),I=p.islands;for(const [x,y] of p.fog.s)fogHole(v,w,h,p.fog.r,x,y);
  for(const i of clr||p.clr||[]){fogHole(v,w,h,1.5,I[i][0],I[i][1]);
    for(const e of m.inc[i])if(p.sv[e]){const j=m.ea[e]===i?m.eb[e]:m.ea[e];fogHole(v,w,h,1.5,I[j][0],I[j][1]);for(const c of keyCells(p,m,e))v[c]=1}}
  if(I.every(q=>v[q[1]*w+q[0]]))v.fill(1);return v}
const keyCells=(p,m,e)=>m.keys[e].map(s=>{const [x,y]=s.slice(1).split(",").map(Number);return y*p.w+x});
// vi: Insel sichtbar (mit Zahl). open: Brücke baubar, mindestens ein Ende ist sichtbar. sil: Nachbarinsel im Nebel, nur als Umriss zu sehen
function fogView(p,m,v){const vi=p.islands.map(q=>!!v[q[1]*p.w+q[0]]),open=m.keys.map((_,e)=>vi[m.ea[e]]||vi[m.eb[e]]),sil=new Set();
  for(let e=0;e<m.E;e++)if(open[e])for(const i of [m.ea[e],m.eb[e]])if(!vi[i])sil.add(i);return{vi,open,sil}}
// Wissensstand als Rätsel: sichtbare Inseln, Umrisse (wie „?“) und ein Sammelknoten free für alles, was der Nebel verbirgt
function fogModel(p,m,v){const g=fogView(p,m,v),ids=[],nx=[];p.islands.forEach((_,i)=>{if(g.vi[i]||g.sil.has(i)){nx[i]=ids.length;ids.push(i)}});
  const F=ids.length,ea=[],eb=[],hid=[],real=[],at=[];
  for(let e=0;e<m.E;e++)if(g.open[e]){at[e]=ea.length;ea.push(nx[m.ea[e]]);eb.push(nx[m.eb[e]]);real.push(e)}
  for(const i of g.sil){hid.push(nx[i]);ea.push(nx[i]);eb.push(F);real.push(-1)}
  const E=ea.length,cross=real.map(e=>e<0?[]:m.cross[e].filter(f=>g.open[f]).map(f=>at[f])),inc=Array.from({length:F+1},()=>[]);
  for(let e=0;e<E;e++){inc[ea[e]].push(e);inc[eb[e]].push(e)}
  return{ids,vi:g.vi,real,q:{hid,free:F},m:{n:F+1,E,ea,eb,inc,cross,mx:m.mx,need:ids.map(i=>p.islands[i][2]).concat(0)}}}
// Spielt von den freien Stellen s aus. add: bei Stillstand eine weitere Stelle öffnen (sonst null)
function fogTry(p,m,tier,s,add){p.fog={r:1.5,s};const clr=[],done=new Set();let stages=0;
  for(let guard=0;guard<200;guard++){const v=fogVis(p,m,clr);if(v.every(x=>x))return{s:p.fog.s,stages,free:fogVis(p,m,[]).reduce((a,b)=>a+b,0)};
    const k=fogModel(p,m,v),r=solveV(k.q,k.m,tier);if(!r.ok)return null;
    const nw=k.ids.filter((i,a)=>k.vi[i]&&!done.has(i)&&k.m.inc[a].every(e=>r.lo[e]===r.hi[e]));
    if(nw.length){stages++;for(const i of nw){done.add(i);clr.push(i)}continue}
    if(!add)return null;
    // Festgefahren: eine Insel aufdecken, die bisher nur als Umriss zu sehen ist
    const c=[...fogView(p,m,v).sil],i=c[Math.floor(Math.random()*c.length)];p.fog.s=p.fog.s.concat([[p.islands[i][0],p.islands[i][1]]])}
  return null}
// Startstellen ausprobieren, überflüssige wieder schließen, die Fassung mit dem meisten Nebel nehmen; null, wenn zu wenig bliebe
function foggy(p,level,ms){p.mode="nebel";p.clr=[];const m=buildV(p),tier=HashiCore.LEVELS[level].tier,A=p.w*p.h,end=Date.now()+(ms||400);let best=null;
  for(let k=0;k<8&&(!k||Date.now()<end);k++){const q=p.islands[Math.floor(Math.random()*m.n)];let f=fogTry(p,m,tier,[[q[0],q[1]]],true);if(!f)continue;
    for(const c of shuf(f.s.slice())){if(f.s.length<2||Date.now()>end)break;const g=fogTry(p,m,tier,f.s.filter(x=>x!==c),false);if(g)f=g}
    if(!best||f.free<best.free)best=f}
  if(!best||best.free>A*.55||best.stages<3)return null;p.fog={r:1.5,s:best.s};return p}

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
// Beispiele der neueren Spielarten, vollständig (mit Lösung je Kante)
const EXN={
  bojen:{w:6,h:6,islands:[[0,0,3],[2,0,3],[4,0,3],[0,2,5],[2,2,5],[4,2,4],[4,4,1],[0,5,2],[2,5,3],[5,5,1]],buoys:[[2,4],[2,1],[1,5]],sv:[1,2,1,1,2,2,1,1,1,1,1,1]},
  schiffe:{w:6,h:6,islands:[[0,0,3],[2,0,5],[5,0,2],[0,2,4],[2,2,5],[4,2,2],[0,4,4],[2,4,3],[4,4,1],[5,5,1]],ships:[[3,3],[3,4]],sv:[2,1,1,2,1,1,2,1,1,1,2]},
  maut:{w:6,h:6,islands:[[0,0,1],[1,1,2],[3,1,4],[5,1,2],[0,3,2],[3,3,5],[5,3,4],[1,5,1],[3,5,3],[5,5,2]],toll:[[4,2,3],[2,2,3],[4,4,4]],sv:[1,2,0,0,2,2,1,1,1,1,1,1]},
  gross:{w:6,h:6,islands:[[0,0,3],[5,0,2],[0,2,5],[2,0,4],[1,3,1],[3,3,5],[5,3,4],[0,5,3],[3,5,6],[5,5,3]],big:[[7,2,1],[3,1,3]],sv:[1,2,1,2,1,1,1,0,2,2,1,2,2]},
  etagen:{w:7,h:7,islands:[[6,0,2],[6,2,4],[2,2,3],[0,2,3],[3,0,1],[0,0,2],[4,4,1],[2,4,1],[4,6,4],[1,6,1]],fl:3,stairs:[1,5],sv:[1,1,2,1,0,1,1,1,0,2,1]},
  nebel:{w:6,h:6,islands:[[0,0,1],[3,0,3],[5,0,3],[0,2,4],[3,2,4],[5,2,1],[0,4,1],[1,5,1],[3,5,3],[5,5,1]],fog:{r:1.5,s:[[5,2],[5,5],[5,0],[1,5]]},clr:[],sv:[0,1,2,1,1,2,1,0,1,0,1,1]}};
const EXP={};
function exP(mode){if(EXP[mode])return EXP[mode];let p;
  if(mode==="classic"){const b=HashiCore.generate(7,5,"leicht",20261216);p={w:b.w,h:b.h,islands:b.islands.map(q=>q.slice()),mode};p.sv=svOf(buildV(p),b.solution)}
  else if(EXN[mode]){p=Object.assign({mode},EXN[mode]);if(p.fog)p.clr=p.clr||[]}
  else{const x=EXV[mode];p={w:x.w,h:x.h,islands:x.isl.map(q=>[q[0],q[1],0]),mode,rocks:x.rocks,col:x.col,hid:x.hid};const m=buildV(p);p.sv=svOf(m,x.br);recount(p,m,p.sv)}
  return EXP[mode]=p}

// Prüfen, ob gelöst: Zahlen (bei „?“ mindestens eine Brücke), Zusammenhang (je Farbe), bei „Ohne Kreis“ kein Rundweg
function solvedV(p,m,st,deg){const hid=new Set(p.hid||[]);
  for(let i=0;i<m.n;i++){const d=deg(i);if(hid.has(i)?d<1:d!==p.islands[i][2])return false}
  const c=compsOf(m.n,m,st,-1),col=p.col||[],roots=new Map();
  for(let i=0;i<m.n;i++){const k=col[i]|0;if(!roots.has(k))roots.set(k,c[i]);else if(roots.get(k)!==c[i])return false}
  if(p.mode==="baum"){let u=0;for(let e=0;e<m.E;e++)if(st[e])u++;if(u!==m.n-1)return false}
  return xOk(m,st)}
if(typeof module!=="undefined"&&module.exports)module.exports={shipNeed,fillShips,GRP,hardV,climbV,pickHard,MD,MDK,buildV,svOf,solveV,generateV,solvedV,exP,compsOf,ctxV,initV,propV,xState,xOk,foggy,fogVis,fogView,fogModel,floorsNeed,fogTry,shipWay,shipBl};
