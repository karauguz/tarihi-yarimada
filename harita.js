'use strict';
// =============================================================== büyük harita (M)
// index.html büyük haritanın durumunu (bm: merkez ve zoom), sürükleme, tekerlek ve tıklama girişini tutar; drawBigMap() her karede
// HARITA.ciz()'i çağırır. Bu dosya çizer ve arayüzü kurar:
//  · zemin: karo önbelleği (256 px, zoom basamakları LOD). Her karo seviyenin paletiyle bir kez çizilir, sonra yalnız kopyalanır.
//  · dört seviye (SEVIYE): ŞEHİR · İLÇE · SEMT · SOKAK. Her birinin rengi, etiket yoğunluğu ve sponsor kalıbı ayrı.
//  · ulaşım katmanı: harita-veri.js (tools/harita/ulasim.js, OSM). Hat, durak ve iskeleye tıklayınca bilgi kartı açılır.
//  · etiketler: öncelik sırasıyla yerleşir, dönük kutular (SAT) çakışırsa sonraki atlanır. Sokak adı yolun yönünde yazılır.
//  · sponsor yerleri: assets/harita/sponsorlar.json (biçimi docs/harita.md). Dosya yoksa aşağıdaki VARSAYILAN kullanılır.
// Tasarım: docs/harita.md. Görseller: assets/harita/ (Higgsfield, GPT Image 2.6).
(function(){
const V=window.HARITA_VERI;if(!V){console.warn('harita-veri.js yüklenmedi: büyük harita ulaşımsız çalışır');}
const VERI=V||{hatlar:[],duraklar:[],iskeleler:[],vapurlar:[],ilceler:[],semtler:[],sinirlar:[]};
const P=(la,lo)=>[(lo-MAPDATA.lon0)*MAPDATA.kx,(MAPDATA.lat0-la)*MAPDATA.ky];
const AZALT=matchMedia('(prefers-reduced-motion: reduce)').matches;

// --------------------------------------------------------------- seviyeler
// min: bu seviyenin başladığı ölçek (ekran pikseli / metre). hedef: merdivenden atlayınca gidilen ölçek.
// yol: [kasa, dolgu, en az px] üç sınıf için: A otoyol ve ana arter (genişlik ≥12 m), B cadde (7–10 m), C sokak (<7 m). null: çizilmez.
const SEVIYE=[
 {id:'sehir',ad:'ŞEHİR',ruh:'Gece mavisi',min:0,hedef:0,
  p:{su:'#081226',kara:'#151a25',kiyi:'rgba(31,79,224,.55)',kiyiG:5,yesil:'#132820',meydan:'#1b2130',iskele:'#232a3a',bina:null,
     yol:[['#5a3d00','#ffc61a',1.6],['#0e121b','#39415a',0.7],null],yaya:null,ray:'#2c3346',etiket:'#f5f1e8',hale:'rgba(8,18,38,.9)',ilce:'#f5f1e8',golge:'#1f4fe0',suYazi:'#4f7fe8',sinir:'rgba(124,200,255,.38)'}},
 {id:'ilce',ad:'İLÇE',ruh:'Sodyum lamba',min:0.1,hedef:0.17,
  p:{su:'#0b1a2b',kara:'#1e1611',kiyi:'rgba(255,138,0,.28)',kiyiG:4,yesil:'#1d2a17',meydan:'#2a2018',iskele:'#2c2a2a',bina:null,
     yol:[['#3d2200','#ff9b2f',2],['#1a1009','#8a5426',1.1],['#1e140d','#4a3021',0.6]],yaya:'#3a2a1d',ray:'#4a3a2e',etiket:'#ffe9cc',hale:'rgba(20,12,6,.92)',ilce:'#ffd9a0',golge:'#a0420a',suYazi:'#5c86b8',sinir:'rgba(255,155,47,.42)'}},
 {id:'semt',ad:'SEMT',ruh:'Büfe neonu',min:0.33,hedef:0.55,
  p:{su:'#071f29',kara:'#1a1222',kiyi:'rgba(61,224,208,.35)',kiyiG:3,yesil:'#13281f',meydan:'#2a1d33',iskele:'#2a2a33',bina:['#251a31','#2f2240'],
     yol:[['#3a0a22','#ff4f9a',3],['#07302d','#3de0d0',2],['#1c1426','#5a4170',1.2]],yaya:'#4d3a5e',ray:'#59506a',etiket:'#ffe6f3',hale:'rgba(18,8,26,.92)',ilce:'#ffd1e8',golge:'#7a1d58',suYazi:'#3de0d0',sinir:'rgba(255,79,154,.4)'}},
 {id:'sokak',ad:'SOKAK',ruh:'Kâğıt pafta',min:1.0,hedef:1.7,
  p:{su:'#9cc3cf',kara:'#efe5cf',kiyi:'rgba(40,70,90,.55)',kiyiG:1.6,yesil:'#bcd49c',meydan:'#f7f0de',iskele:'#c8bda8',bina:['#d89070','#4a3326'],
     yol:[['#2b2420','#ffd36b',6],['#2b2420','#fffaf0',4.5],['#3a312b','#fffdf6',3]],yaya:'#e6d6b4',ray:'#6d635a',etiket:'#1d1a16',hale:'rgba(247,240,222,.95)',ilce:'#1d1a16',golge:'#d89070',suYazi:'#2d5f73',sinir:'rgba(60,40,30,.35)'}},
];
const seviyeOf=sc=>{let s=SEVIYE[0];for(const v of SEVIYE)if(sc>=v.min)s=v;return s;};
const TUR={metro:'Metro',banliyo:'Banliyö (Marmaray)',tramvay:'Tramvay',funikuler:'Füniküler',teleferik:'Teleferik',metrobus:'Metrobüs'};
const TUR_SIM={metro:0,banliyo:1,tramvay:2,funikuler:3,teleferik:4,metrobus:5};
const SIM={vapur:6,deniz:7,gorev:8,tamir:9,dukkan:10,simge:11,pin:12,sponsor:13,katman:14,semt:15};
const SU_ADLARI=[['İSTANBUL BOĞAZI',41.068,29.043,-62],['HALİÇ',41.038,28.957,-28],['MARMARA DENİZİ',40.986,28.985,0]];

// --------------------------------------------------------------- durum
const K={ulasim:true,semtler:true,sokaklar:true,yerler:true};
try{Object.assign(K,JSON.parse(localStorage.getItem('haritaKatman')||'{}'));}catch(e){}
let sv=SEVIYE[1],onceki=null,secili=null,sonEtiket=[],sonDurum={},sponsorlar=null,hatPath=null,vapurPath=null,sinirPath=null;
const hatById=new Map(VERI.hatlar.map(h=>[h.id,h])),durakById=new Map(VERI.duraklar.map(d=>[d.id,d]));

// --------------------------------------------------------------- simgeler (tek renk beyaz siluet, 4×4 sayfa; boyanarak kullanılır)
const SAYFA=new Image();SAYFA.src='assets/harita/simgeler.png';
const simCache=new Map();
function simge(i,renk,px){const d=Math.min(2,DPR||1),k=i+'|'+renk+'|'+px+'|'+d;let c=simCache.get(k);if(c)return c;
 if(!SAYFA.complete||!SAYFA.naturalWidth)return null;
 c=document.createElement('canvas');c.width=c.height=Math.ceil(px*d);const x=c.getContext('2d'),s=SAYFA.naturalWidth/4;
 x.drawImage(SAYFA,(i%4)*s,((i/4)|0)*s,s,s,0,0,c.width,c.height);x.globalCompositeOperation='source-in';x.fillStyle=renk;x.fillRect(0,0,c.width,c.height);
 simCache.set(k,c);return c;}

// --------------------------------------------------------------- zemin karoları
const LOD=[0.05,0.1,0.2,0.4,0.8,1.6,3.2],TP=256,KARO_EN=220;
const karolar=new Map();let kuyruk=[],bidx=null;
function binaIndeksi(){bidx=new Map();const C=512;
 for(const r of STATIC)for(const p of r.parts){if(p.t!=='box'||p.z0||!p.c||p.c.length<3)continue;let x=0,y=0;for(const q of p.c){x+=q[0];y+=q[1];}x/=p.c.length;y/=p.c.length;
  const k=((x/C)|0)+','+((y/C)|0);let L=bidx.get(k);if(!L)bidx.set(k,L=[]);L.push(p.c);}}
// karo anahtarı yol genişliğini taşır ('road4.5'): ondalık noktası atılmamalı, yoksa 4.5 m'lik sokak 45 m'lik otoyol gibi çizilir
const yolGen=k=>{const w=parseFloat(k.replace(/^[a-z]+/i,''));return w>0?w:0;};
function karoCiz(svi,l,i,j){const S=SEVIYE[svi],p=S.p,lod=LOD[l],wm=TP/lod,x0=i*wm,y0=j*wm;
 const c=document.createElement('canvas');c.width=c.height=TP;const x=c.getContext('2d');
 x.fillStyle=p.su;x.fillRect(0,0,TP,TP);x.setTransform(lod,0,0,lod,-x0*lod,-y0*lod);x.lineCap='round';x.lineJoin='round';
 if(p.kiyi){x.strokeStyle=p.kiyi;x.lineWidth=p.kiyiG/lod;x.stroke(LANDPATH);}
 x.fillStyle=p.kara;x.fill(LANDPATH);
 const i0=clamp(Math.floor(x0/TS)-1,0,TW-1),i1=clamp(Math.floor((x0+wm)/TS)+1,0,TW-1),j0=clamp(Math.floor(y0/TS)-1,0,THh-1),j1=clamp(Math.floor((y0+wm)/TS)+1,0,THh-1);
 const each=f=>{for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++)f(TILES[jj*TW+ii]);};
 each(t=>{for(const k of['green0','green1','green2'])if(t[k]){x.fillStyle=p.yesil;x.fill(t[k]);}if(t.plaza){x.fillStyle=p.meydan;x.fill(t.plaza);}if(t.pier){x.fillStyle=p.iskele;x.fill(t.pier);}});
 if(p.bina&&lod>=0.4){if(!bidx)binaIndeksi();const C=512;x.fillStyle=p.bina[0];x.strokeStyle=p.bina[1];x.lineWidth=(svi===3?0.9:0.6)/lod;
  for(let cj=Math.floor(y0/C)-1;cj<=Math.floor((y0+wm)/C);cj++)for(let ci=Math.floor(x0/C)-1;ci<=Math.floor((x0+wm)/C);ci++){const L=bidx.get(ci+','+cj);if(!L)continue;
   for(const b of L){polyTo(x,b);x.fill();if(lod>=0.8)x.stroke();}}}
 const sinif=w=>w>=12?0:w>=7?1:2;
 for(const pass of[0,1])each(t=>{for(const k in t){const w=yolGen(k);if(!w)continue;
  if(k.startsWith('road')||k.startsWith('bus')){const st=p.yol[sinif(w)];if(!st)continue;x.strokeStyle=st[pass];
   const minPx=st[2]*(pass?1:1)+(pass?0:(svi===3?1.6:1)),ww=w*(svi===3?1:0.75);x.lineWidth=Math.max(ww+(pass?0:(svi===3?2.2:1.4)),minPx/lod);x.stroke(t[k]);}
  else if(k.startsWith('closed')&&pass&&p.yaya){x.strokeStyle=p.yaya;x.lineWidth=Math.max(w,1/lod);x.stroke(t[k]);}}});
 if(lod>=0.2)each(t=>{if(t.rail){x.strokeStyle=p.ray;x.lineWidth=Math.max(1.4,0.8/lod);x.setLineDash([5,4]);x.stroke(t.rail);x.setLineDash([]);}});
 return c;}
function karoIste(svi,l,i,j){const k=svi+'|'+l+'|'+i+'|'+j,e=karolar.get(k);if(e){e.t=performance.now();return e.c;}if(!kuyruk.includes(k))kuyruk.push(k);return null;}
function karoAta(svi,l,i,j){for(let d=1;d<=l;d++){const ll=l-d,f=1<<d,e=karolar.get(svi+'|'+ll+'|'+((i/f)|0)+'|'+((j/f)|0));if(e)return[e.c,ll,f];}return null;}
function kuyrukIsle(butce){const t0=performance.now();
 while(kuyruk.length&&performance.now()-t0<butce){const k=kuyruk.shift(),[a,b,c,d]=k.split('|').map(Number);if(karolar.has(k))continue;karolar.set(k,{c:karoCiz(a,b,c,d),t:performance.now()});}
 if(karolar.size>KARO_EN){const L=[...karolar.entries()].sort((a,b)=>a[1].t-b[1].t);for(let n=0;n<karolar.size-KARO_EN;n++)karolar.delete(L[n][0]);}}
function zeminCiz(a){const svi=SEVIYE.indexOf(sv),p=sv.p,d=DPR||1,hedefLod=a.sc*Math.min(d,1.5);
 let l=LOD.findIndex(v=>v>=hedefLod);if(l<0)l=LOD.length-1;const lod=LOD[l],wm=TP/lod;
 // hazır olmayan karoların yerine: su ve kara düz renk, sonra varsa kaba atası
 g.fillStyle=p.su;g.fillRect(0,0,W,H);g.save();g.setTransform(d*a.sc,0,0,d*a.sc,d*a.ox,d*a.oy);g.fillStyle=p.kara;g.fill(LANDPATH);g.restore();
 const x0=-a.ox/a.sc,y0=-a.oy/a.sc,x1=(W-a.ox)/a.sc,y1=(H-a.oy)/a.sc;
 const i0=Math.max(0,Math.floor(x0/wm)),i1=Math.min(Math.floor(WX/wm),Math.floor(x1/wm)),j0=Math.max(0,Math.floor(y0/wm)),j1=Math.min(Math.floor(WY/wm),Math.floor(y1/wm));
 const ek=wm*a.sc;g.imageSmoothingEnabled=true;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const sx=a.ox+i*wm*a.sc,sy=a.oy+j*wm*a.sc,c=karoIste(svi,l,i,j);
  if(c){g.drawImage(c,sx,sy,ek+0.6,ek+0.6);continue;}
  const at=karoAta(svi,l,i,j);if(at){const[ac,,f]=at,s=TP/f;g.drawImage(ac,(i%f)*s,(j%f)*s,s,s,sx,sy,ek+0.6,ek+0.6);}}
 kuyrukIsle(isTouch?6:9);}

// --------------------------------------------------------------- ulaşım yolları (dünya koordinatında Path2D)
function yolKur(){const iz=(izler)=>{const p=new Path2D();for(const z of izler){p.moveTo(z[0],z[1]);for(let k=2;k<z.length;k+=2)p.lineTo(z[k],z[k+1]);}return p;};
 hatPath=new Map(VERI.hatlar.map(h=>[h.id,iz(h.izler)]));vapurPath=VERI.vapurlar.map(v=>({v,p:iz(v.izler)}));sinirPath=iz(VERI.sinirlar);}
function hatCiz(a){if(!hatPath)yolKur();const d=DPR||1,sc=a.sc;g.save();g.setTransform(d*sc,0,0,d*sc,d*a.ox,d*a.oy);g.lineCap='round';g.lineJoin='round';
 const kalin={sehir:3.2,ilce:4.2,semt:5,sokak:6.5}[sv.id],koyu=sv.id==='sokak'?'#1d1a16':'#05070c';
 // vapur ve deniz otobüsü hatları: kesik çizgi
 for(const{v,p}of vapurPath){g.globalAlpha=secili&&secili.tur!=='iskele'?0.25:0.85;g.strokeStyle=v.deniz?'#ff8a00':'#41d0e8';g.lineWidth=(v.deniz?1.6:1.8)/sc;g.setLineDash([7/sc,6/sc]);g.stroke(p);}
 g.setLineDash([]);g.globalAlpha=1;
 const sira=[...VERI.hatlar].sort((x,y)=>(secili&&secili.tur==='hat'&&secili.o===y?-1:0)-(secili&&secili.tur==='hat'&&secili.o===x?-1:0));
 for(const h of sira){const p=hatPath.get(h.id),sec=secili&&secili.tur==='hat'&&secili.o===h,sonuk=secili&&secili.tur==='hat'&&!sec;
  const w=(h.tur==='funikuler'||h.tur==='teleferik'?kalin*0.7:h.tur==='tramvay'?kalin*0.85:kalin)*(sec?1.5:1);
  g.globalAlpha=sonuk?0.22:1;
  if(sec){g.strokeStyle=h.renk;g.globalAlpha=0.35;g.lineWidth=(w+10)/sc;g.stroke(p);g.globalAlpha=1;}
  g.strokeStyle=koyu;g.lineWidth=(w+2.4)/sc;g.stroke(p);
  if(h.tur==='teleferik'){g.strokeStyle=h.renk;g.lineWidth=w/sc;g.setLineDash([0.1/sc,w*1.9/sc]);g.lineWidth=w*1.15/sc;g.stroke(p);g.setLineDash([]);continue;}
  g.strokeStyle=h.renk;g.lineWidth=w/sc;g.stroke(p);
  if(h.tur==='metrobus'||h.tur==='banliyo'){g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=Math.max(1,w*0.28)/sc;g.setLineDash([w*1.6/sc,w*1.6/sc]);g.stroke(p);g.setLineDash([]);}}
 g.globalAlpha=1;
 if(K.semtler&&(sv.id==='sehir'||sv.id==='ilce')){g.strokeStyle=sv.p.sinir;g.lineWidth=1.3/sc;g.setLineDash([6/sc,4/sc]);g.stroke(sinirPath);g.setLineDash([]);}
 g.restore();}
// sınırlar ulaşım kapalıyken de çizilsin
function sinirCiz(a){if(!sinirPath)yolKur();if(!K.semtler||!(sv.id==='sehir'||sv.id==='ilce'))return;const d=DPR||1;g.save();g.setTransform(d*a.sc,0,0,d*a.sc,d*a.ox,d*a.oy);g.strokeStyle=sv.p.sinir;g.lineWidth=1.3/a.sc;g.setLineDash([6/a.sc,4/a.sc]);g.stroke(sinirPath);g.restore();}

// --------------------------------------------------------------- etiket yerleşimi (dönük kutu çakışması)
let kutular=[];
function kutu(cx,cy,w,h,an){const c=Math.cos(an),s=Math.sin(an),hw=w/2,hh=h/2;return[[cx-c*hw+s*hh,cy-s*hw-c*hh],[cx+c*hw+s*hh,cy+s*hw-c*hh],[cx+c*hw-s*hh,cy+s*hw+c*hh],[cx-c*hw-s*hh,cy-s*hw+c*hh]];}
function ayrik(A,B){for(const Q of[A,B])for(let i=0;i<4;i++){const p=Q[i],q=Q[(i+1)%4],nx=q[1]-p[1],ny=p[0]-q[0];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
 for(const v of A){const d=v[0]*nx+v[1]*ny;a0=Math.min(a0,d);a1=Math.max(a1,d);}for(const v of B){const d=v[0]*nx+v[1]*ny;b0=Math.min(b0,d);b1=Math.max(b1,d);}if(a1<b0||b1<a0)return true;}return false;}
function yer(K4,tip,ad,sadeceEngel){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const v of K4){x0=Math.min(x0,v[0]);y0=Math.min(y0,v[1]);x1=Math.max(x1,v[0]);y1=Math.max(y1,v[1]);}
 if(!sadeceEngel&&(x1<4||y1<4||x0>W-4||y0>H-4))return false;
 for(const o of kutular){if(o.x0>x1||o.x1<x0||o.y0>y1||o.y1<y0)continue;if(!ayrik(o.k,K4))return false;}
 kutular.push({k:K4,x0,y0,x1,y1,tip,ad});return true;}
const olcCache=new Map();
function olc(font,s){const k=font+'|'+s;let w=olcCache.get(k);if(w===undefined){g.font=font;w=g.measureText(s).width;olcCache.set(k,w);if(olcCache.size>6000)olcCache.clear();}return w;}
const FD="'Bungee',Impact,'Arial Black',sans-serif",FB="'Barlow Condensed','Arial Narrow',Arial,sans-serif";
function yaz(s,x,y,font,renk,hale,haleW,an,hiza){g.save();g.translate(x,y);if(an)g.rotate(an);g.font=font;g.textAlign=hiza||'center';g.textBaseline='middle';g.lineJoin='round';
 if(hale){g.strokeStyle=hale;g.lineWidth=haleW;g.strokeText(s,0,0);}g.fillStyle=renk;g.fillText(s,0,0);g.restore();}

// sokak adı adayları: aynı adlı parçalar arasında uzun ve düz olanlar; 512 m hücrelere bölünmüş
let sokakIdx=null;
function sokakKur(){sokakIdx=new Map();const C=512;
 for(const r of ROADS){const ad=ROADNAMES[r.n];if(!ad||r.c>9||r.pts.length<2)continue;const q=r.pts;let L=0;for(let i=1;i<q.length;i++)L+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);if(L<25)continue;
  // orta noktadaki doğrultu: orta noktanın iki yanından ±L/6 uzaktaki noktalar
  const nokta=h=>{for(let i=1;i<q.length;i++){const l=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);if(h<=l){const t=l?h/l:0;return[q[i-1][0]+(q[i][0]-q[i-1][0])*t,q[i-1][1]+(q[i][1]-q[i-1][1])*t];}h-=l;}return q[q.length-1];};
  const m=nokta(L/2),u=nokta(L/2-L/5),v=nokta(L/2+L/5),duz=Math.hypot(v[0]-u[0],v[1]-u[1])/(L*0.4);if(duz<0.82)continue;
  let an=Math.atan2(v[1]-u[1],v[0]-u[0]);if(an>Math.PI/2)an-=Math.PI;if(an<-Math.PI/2)an+=Math.PI;
  const o={ad,x:m[0],y:m[1],an,L,c:r.c,onem:(r.c<=3?2e4:r.c<=6?8e3:0)+L},k=((m[0]/C)|0)+','+((m[1]/C)|0);let A=sokakIdx.get(k);if(!A)sokakIdx.set(k,A=[]);A.push(o);}
 for(const A of sokakIdx.values())A.sort((a,b)=>b.onem-a.onem);}

// --------------------------------------------------------------- çizim
const tp=(a,x,y)=>[a.ox+x*a.sc,a.oy+y*a.sc];
function etiketler(a){const p=sv.p,sc=a.sc,id=sv.id,adlar=[];
 // 0) arayüz panelleri ve haritaya çakılı sponsorlar engel sayılır: etiket altlarına girmesin
 for(const el of UI.engeller()){const r=el.getBoundingClientRect();if(!r.width)continue;yer(kutu(r.left+r.width/2,r.top+r.height/2,r.width+6,r.height+6,0),'ui','',true);}
 // 1) ilçe adları
 if(K.semtler&&(id==='sehir'||id==='ilce'))for(const il of VERI.ilceler){const[x,y]=tp(a,il.x,il.y),fs=id==='sehir'?Math.round(clamp(15+sc*60,16,24)):15,f=fs+'px '+FD,s=il.ad.toLocaleUpperCase('tr');
  const w=olc(f,s);if(!yer(kutu(x,y,w+8,fs+6,0),'ilce',il.ad))continue;adlar.push(il.ad);
  g.save();g.globalAlpha=id==='ilce'?0.72:1;yaz(s,x+2.5,y+2.5,f,p.golge,null,0);yaz(s,x,y,f,p.ilce,'#05070c',4);g.restore();}
 // 2) su adları
 if(id==='sehir'||id==='ilce')for(const[s,la,lo,deg]of SU_ADLARI){const[wx,wy]=P(la,lo),[x,y]=tp(a,wx,wy),fs=id==='sehir'?13:15,f='italic 700 '+fs+'px '+FB,sp=s.split('').join(' ');
  const w=olc(f,sp)*1.25;if(yer(kutu(x,y,w,fs+4,deg*Math.PI/180),'su',s)){g.save();g.globalAlpha=0.9;g.letterSpacing='3px';yaz(s,x,y,f,p.suYazi,null,0,deg*Math.PI/180);g.restore();}}
 // 3) duraklar ve iskeleler (adlar): şehir seviyesinde yalnız aktarma, ilçede aktarma + uç, semt ve sokakta hepsi
 if(K.ulasim&&id!=='sehir'){const fs=id==='ilce'?12:13,f='700 '+fs+'px '+FB;
  const L=VERI.duraklar.map(d=>({d,o:d.hatlar.length*10+(d.turler.includes('metro')||d.turler.includes('banliyo')?5:0)})).sort((x,y)=>y.o-x.o);
  for(const{d}of L){if(id==='ilce'&&d.hatlar.length<2)continue;const[x,y]=tp(a,d.x,d.y);if(x<-40||y<-40||x>W+40||y>H+40)continue;const w=olc(f,d.ad);
   for(const[dx,dy,h]of[[10,0,'left'],[-10,0,'right'],[0,-13,'center'],[0,13,'center']]){const cx=h==='left'?x+dx+w/2:h==='right'?x+dx-w/2:x;
    if(yer(kutu(cx,y+dy,w+6,fs+4,0),'durak',d.ad)){yaz(d.ad,x+dx,y+dy,f,p.etiket,p.hale,3.5,0,h);break;}}}
  if(id!=='ilce'||sc>0.2)for(const k of VERI.iskeleler){const[x,y]=tp(a,k.x,k.y);if(x<-40||y<-40||x>W+40||y>H+40)continue;const s=k.ad,w=olc(f,s);
   for(const[dx,dy,h]of[[12,0,'left'],[-12,0,'right'],[0,14,'center']]){const cx=h==='left'?x+dx+w/2:h==='right'?x+dx-w/2:x;
    if(yer(kutu(cx,y+dy,w+6,fs+4,0),'iskele',s)){yaz(s,x+dx,y+dy,'italic '+f,k.deniz?'#ffb35c':'#7fe3f5',p.hale,3.5,0,h);break;}}}}
 // 4) semt (quarter) ve mahalle adları
 if(K.semtler&&id!=='sehir')for(const s of VERI.semtler){if(id==='ilce'&&s.d>1)continue;if(id==='sokak'&&s.d===1&&sc>2.2)continue;const[x,y]=tp(a,s.x,s.y);if(x<-60||y<-30||x>W+60||y>H+30)continue;
  const ana=s.d===1,fs=ana?(id==='ilce'?14:16):13,f=(ana?'800 ':'italic 600 ')+fs+'px '+FB,t=ana?s.ad.toLocaleUpperCase('tr'):s.ad,w=olc(f,t)*(ana?1.12:1);
  if(!yer(kutu(x,y,w+8,fs+4,0),'semt',s.ad))continue;g.save();if(ana)g.letterSpacing='1.5px';g.globalAlpha=ana?0.95:0.78;yaz(t,x,y,f,ana?p.ilce:p.etiket,p.hale,4);g.restore();adlar.push(s.ad);}
 // 5) sokak adları (semt: yalnız ana caddeler; sokak: hepsi)
 if(K.sokaklar&&(id==='semt'||id==='sokak')){if(!sokakIdx)sokakKur();const C=512,x0=-a.ox/sc,y0=-a.oy/sc,x1=(W-a.ox)/sc,y1=(H-a.oy)/sc,fs=id==='sokak'?12:11.5,f='600 '+fs+'px '+FB;
  const ad=[],gorulen=new Map();for(let cj=Math.floor(y0/C);cj<=Math.floor(y1/C);cj++)for(let ci=Math.floor(x0/C);ci<=Math.floor(x1/C);ci++){const A=sokakIdx.get(ci+','+cj);if(A)for(const o of A){if(id==='semt'&&o.c>3)break;ad.push(o);}}
  ad.sort((x,y)=>y.onem-x.onem);let n=0;
  for(const o of ad){if(n>320)break;const[x,y]=tp(a,o.x,o.y);if(x<0||y<0||x>W||y>H)continue;const w=olc(f,o.ad);if(o.L*sc<w*1.08)continue;
   const g0=gorulen.get(o.ad);if(g0&&g0.some(q=>Math.hypot(q[0]-x,q[1]-y)<260))continue;n++;
   if(!yer(kutu(x,y,w+6,fs+3,o.an),'sokak',o.ad))continue;(g0||(gorulen.set(o.ad,[]),gorulen.get(o.ad))).push([x,y]);
   yaz(o.ad,x,y,f,id==='sokak'?'#2b2420':'#f0e6ff',id==='sokak'?'rgba(255,253,246,.95)':'rgba(18,8,26,.9)',3,o.an);}}
 return adlar;}

function duraklarCiz(a){const id=sv.id,p=sv.p,dark=id!=='sokak';
 // iskeleler: vapur simgesi
 for(const k of VERI.iskeleler){if(id==='sehir'&&!k.hatlar.length)continue;const[x,y]=tp(a,k.x,k.y);if(x<-20||y<-20||x>W+20||y>H+20)continue;const r=id==='sehir'?5:id==='ilce'?7:8.5;
  g.fillStyle=k.deniz?'#ff8a00':'#1aa6c8';g.strokeStyle=dark?'#05070c':'#1d1a16';g.lineWidth=1.6;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();
  const s=simge(k.deniz?SIM.deniz:SIM.vapur,'#fff',r*1.5);if(s)g.drawImage(s,x-r*0.75,y-r*0.75,r*1.5,r*1.5);
  if(secili&&secili.o===k){g.strokeStyle='#ffc61a';g.lineWidth=3;g.beginPath();g.arc(x,y,r+4,0,TAU);g.stroke();}}
 for(const d of VERI.duraklar){const akt=d.hatlar.length>1;if(id==='sehir'&&!akt)continue;const[x,y]=tp(a,d.x,d.y);if(x<-20||y<-20||x>W+20||y>H+20)continue;
  const sonuk=secili&&secili.tur==='hat'&&!d.hatlar.includes(secili.o.id);g.globalAlpha=sonuk?0.3:1;
  const r=(id==='sehir'?2.6:id==='ilce'?3.6:4.6)*(akt?1.35:1);g.fillStyle='#fff';g.strokeStyle='#05070c';g.lineWidth=akt?2.4:1.8;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();
  if(akt&&id!=='sehir'){g.strokeStyle='#05070c';g.lineWidth=1;g.beginPath();g.arc(x,y,r*0.45,0,TAU);g.stroke();}
  if(secili&&secili.o===d){g.strokeStyle='#ffc61a';g.lineWidth=3;g.beginPath();g.arc(x,y,r+4,0,TAU);g.stroke();}}
 g.globalAlpha=1;}

function yerlerCiz(a){const id=sv.id;
 const isaret=(x,y,i,renk,r,halka)=>{g.fillStyle=halka||'#0d0e12';g.beginPath();g.arc(x,y,r+2,0,TAU);g.fill();g.fillStyle=renk;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();const s=simge(i,'#0d0e12',r*1.3);if(s)g.drawImage(s,x-r*0.65,y-r*0.65,r*1.3,r*1.3);};
 if(K.yerler){
  for(const l of LANDMARKS){const[x,y]=tp(a,l.x,l.y);if(x<-10||y<-10||x>W+10||y>H+10)continue;const dd=state.disc[l.n],r=id==='sehir'?4:6;
   if(id==='sehir'){g.fillStyle=dd?'#ffc61a':'#8a8f99';g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill();continue;}
   isaret(x,y,SIM.simge,dd?'#ffc61a':'#a9adb8',r);if(id==='semt'||id==='sokak'){const f='700 12px '+FB,w=olc(f,l.n);if(yer(kutu(x,y-r-9,w+6,15,0),'yer',l.n))yaz(l.n,x,y-r-9,f,dd?(id==='sokak'?'#6b4a00':'#ffe08a'):sv.p.etiket,sv.p.hale,3.5);}}
  for(const s of SHOPPOS){const[x,y]=tp(a,s[0],s[1]);if(x<-10||y<-10||x>W+10||y>H+10)continue;if(id==='sehir')continue;isaret(x,y,SIM.tamir,'#ff8a00',id==='ilce'?5:7);}}
 for(const k in PLACES){const pl=PLACES[k],[x,y]=tp(a,pl.x,pl.y);if(x<-10||y<-10||x>W+10||y>H+10)continue;const r=id==='sehir'?5:7;g.fillStyle='#0d0e12';g.beginPath();g.arc(x,y,r+2,0,TAU);g.fill();g.fillStyle=pl.col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  if(id==='semt'||id==='sokak'){const s=pl.n,f='800 12px '+FB,w=olc(f,s);if(yer(kutu(x,y+r+10,w+6,15,0),'mekan',pl.n))yaz(s,x,y+r+10,f,pl.col,'#05070c',3.5);}}
 for(const pe of peds)if(pe.quest){const[x,y]=tp(a,pe.x,pe.y);isaret(x,y,SIM.gorev,'#ffc61a',7);}
 MOTO_EV.forEach((ev,i)=>{if(state.motos[i])return;const[x,y]=ev.ent?tp(a,ev.ent.x,ev.ent.y):tp(a,...ev.spot);
  if(ev.ent){g.fillStyle='#41d0e8';g.beginPath();g.arc(x,y,6+Math.sin(T*6)*2,0,TAU);g.fill();}
  else{g.strokeStyle='#41d0e8';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,TAU);g.stroke();const s='MOTOR '+clockStr(ev.from)+'–'+clockStr(ev.to),f='700 11px '+FB;if(sv.id!=='sehir'&&yer(kutu(x,y+15,olc(f,s)+6,14,0),'moto',s))yaz(s,x,y+15,f,'#41d0e8','#05070c',3);}});
 if(mission.stage){const[x,y]=tp(a,mission.target[0],mission.target[1]);isaret(x,y,SIM.gorev,mission.col||'#ffc61a',8,'#fff');}}

function rotaCiz(a){if(!gps.path)return;const Q=gps.path;g.save();g.lineJoin='round';g.lineCap='round';g.beginPath();
 for(let i=gps.pi;i<Q.length;i++){const x=a.ox+Q[i][0]*a.sc,y=a.oy+Q[i][1]*a.sc;i===gps.pi?g.moveTo(x,y):g.lineTo(x,y);}
 g.strokeStyle='#05070c';g.lineWidth=8;g.stroke();g.strokeStyle=gps.col;g.lineWidth=5;g.stroke();
 if(!AZALT){g.setLineDash([2,12]);g.lineDashOffset=-T*24;g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2.4;g.stroke();}g.restore();}

function oyuncuCiz(a){const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y,[x,y]=tp(a,px,py),an=player.car?player.car.a:player.a;
 g.save();g.globalAlpha=0.35;g.fillStyle='#e5322d';g.beginPath();g.arc(x,y,13+(AZALT?0:Math.sin(T*5)*3),0,TAU);g.fill();g.globalAlpha=1;
 g.translate(x,y);g.rotate(an);g.fillStyle='#ff3b3b';g.strokeStyle='#fff';g.lineWidth=2.2;g.beginPath();g.moveTo(11,0);g.lineTo(-7,-7.5);g.lineTo(-3,0);g.lineTo(-7,7.5);g.closePath();g.fill();g.stroke();g.restore();
 yer(kutu(x,y,26,26,0),'oyuncu','',true);
 if(state.wp){const[wx,wy]=tp(a,state.wp[0],state.wp[1]);g.fillStyle='#c58cff';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(wx,wy);g.lineTo(wx-8,wy-15);g.arc(wx,wy-18,8,Math.PI*0.8,Math.PI*0.2);g.closePath();g.fill();g.stroke();
  g.fillStyle='#fff';g.beginPath();g.arc(wx,wy-18,3,0,TAU);g.fill();yer(kutu(wx,wy-14,22,30,0),'hedef','',true);}}

// Diğer modüllerin (helikopter, yarış, sinema, asker, çevrimiçi) çizimleri etiketlerin altında kalır;
// şehir ve ilçe katmanlarında yazıları susturulur, yalnız işaretleri görünür: genel bakış sade kalsın.
function modulCiz(a){const sus=sv.id==='sehir'||sv.id==='ilce',ft=g.fillText,st=g.strokeText;
 if(sus){g.fillText=g.strokeText=function(){};}
 try{drawStoryBig(a.ox,a.oy,a.sc);hook('big',(x,y)=>tp(a,x,y),a.sc);}finally{if(sus){g.fillText=ft;g.strokeText=st;}}}

function ciz(){if(!MAPDATA)return;bm.zmax=Math.max(9,3.2/bmGeom().base);const a=bmGeom(),yeni=seviyeOf(a.sc);
 if(yeni!==sv){onceki=sv;sv=yeni;UI.seviye(sv,onceki);}
 if(MAPC.hazir===false)MAPC.bitir();
 g.save();zeminCiz(a);
 if(K.ulasim)hatCiz(a);else sinirCiz(a);
 rotaCiz(a);
 if(K.ulasim)duraklarCiz(a);
 kutular=[];
 oyuncuCiz(a);UI.sponsorKonum(a);
 yerlerCiz(a);
 modulCiz(a);
 sonEtiket=etiketler(a);
 g.restore();UI.kare(a);
 sonDurum={seviye:sv.id,sc:a.sc,etiket:kutular.filter(k=>k.tip!=='ui'&&k.ad).map(k=>({tip:k.tip,ad:k.ad,k:k.k})),karo:karolar.size,kuyruk:kuyruk.length};}

// --------------------------------------------------------------- tıklama: hat, durak, iskele
function bul(sx,sy){const a=bmGeom();if(!K.ulasim)return null;let en=null,ed=isTouch?20:12;
 for(const d of VERI.duraklar){if(sv.id==='sehir'&&d.hatlar.length<2)continue;const[x,y]=tp(a,d.x,d.y),e=Math.hypot(x-sx,y-sy);if(e<ed){ed=e;en={tur:'durak',o:d};}}
 for(const k of VERI.iskeleler){const[x,y]=tp(a,k.x,k.y),e=Math.hypot(x-sx,y-sy);if(e<ed){ed=e;en={tur:'iskele',o:k};}}
 if(en)return en;ed=isTouch?11:6;
 for(const h of VERI.hatlar)for(const z of h.izler)for(let i=2;i<z.length;i+=2){const[x0,y0]=tp(a,z[i-2],z[i-1]),[x1,y1]=tp(a,z[i],z[i+1]);
  const dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy,t=L?clamp(((sx-x0)*dx+(sy-y0)*dy)/L,0,1):0,e=Math.hypot(x0+dx*t-sx,y0+dy*t-sy);if(e<ed){ed=e;en={tur:'hat',o:h};}}
 return en;}
HOOK.bigClick.push((sx,sy)=>{const s=bul(sx,sy);if(!s)return false;sec(s);return true;});
function sec(s){secili=s;UI.kart(s);}
function hedefKoy(x,y,ad){let px=x,py=y;const ni=nearNode(x,y);if(ni>=0&&Math.hypot(NODES[ni][0]-x,NODES[ni][1]-y)<120){px=NODES[ni][0];py=NODES[ni][1];}
 state.wp=[px,py];state.wpName=ad;gps.tx=null;gps.t=0;toast('📍 Hedef: '+ad+' — mor rotayı takip et','good');tone([660,880],0.12,'triangle',0.05);}
let anim=null;
function odakla(x,y,sc){const a=bmGeom(),z=sc?clamp(sc/a.base,1,bm.zmax||80):bm.z;
 if(AZALT){bm.cx=x;bm.cy=y;bm.z=z;bmClamp();return;}anim={t:0,cx0:bm.cx,cy0:bm.cy,z0:bm.z,cx:x,cy:y,z};}
function animTick(dt){if(!anim)return;anim.t=Math.min(1,anim.t+dt/0.35);const e=1-Math.pow(1-anim.t,3);
 bm.cx=anim.cx0+(anim.cx-anim.cx0)*e;bm.cy=anim.cy0+(anim.cy-anim.cy0)*e;bm.z=Math.exp(Math.log(anim.z0)+(Math.log(anim.z)-Math.log(anim.z0))*e);bmClamp();if(anim.t>=1)anim=null;}
HOOK.tick.push(dt=>{if(bigMap)animTick(dt||0.016);});

// --------------------------------------------------------------- arayüz (DOM)
const esc=s=>String(s).replace(/[<&>"]/g,c=>({'<':'&lt;','&':'&amp;','>':'&gt;','"':'&quot;'})[c]);
const UI=(function(){
 const st=document.createElement('style');st.textContent=`
#harita{position:fixed;inset:0;z-index:5;pointer-events:none;display:none;font-family:var(--fb,'Barlow Condensed',sans-serif);color:#f5f1e8}
body.harita #harita{display:block}
body.harita #hud,body.harita #mini,body.harita #street,body.harita #card,body.harita #status,body.harita #help,body.harita #radio,body.harita #zone,body.harita #obj,body.harita #osm,body.harita .tb:not(#tbM),body.harita #halka,body.harita #tzoom,body.harita #tcoach{visibility:hidden!important}
#harita .hr-etk{pointer-events:auto}
#harita button{font:inherit;color:inherit;cursor:pointer}
#harita button:focus-visible,#harita [tabindex]:focus-visible{outline:3px solid #7cc8ff;outline-offset:2px}
.hr-ust{position:absolute;left:16px;top:12px;display:flex;align-items:flex-start;gap:12px}
.hr-logo{width:clamp(150px,17vw,230px);height:auto;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
.hr-sv{margin-top:6px;background:#ffc61a;color:#0d0e12;border:3px solid #0d0e12;box-shadow:4px 4px 0 #1f4fe0;padding:2px 12px 4px;transform:rotate(-2deg);transform-origin:left center}
.hr-sv b{display:block;font:400 24px/1.05 var(--fd,'Bungee',Impact,sans-serif);letter-spacing:.5px}
.hr-sv span{display:block;font:700 13px/1.1 var(--fb);text-transform:uppercase;letter-spacing:1px;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hr-sv.vur{animation:hrDamga .32s cubic-bezier(.2,1.6,.4,1)}
@keyframes hrDamga{from{transform:rotate(-8deg) scale(1.35);opacity:.2}to{transform:rotate(-2deg) scale(1);opacity:1}}
.hr-panel{position:absolute;right:14px;top:12px;width:250px;max-height:calc(100% - 250px);overflow:auto;background:rgba(13,14,18,.88);border:3px solid #0d0e12;outline:2px solid rgba(255,198,26,.85);outline-offset:-5px;border-radius:6px;padding:12px 12px 10px;box-shadow:6px 6px 0 rgba(0,0,0,.45);scrollbar-width:thin}
.hr-panel h2{margin:2px 0 8px;font:400 15px var(--fd);color:#0d0e12;background:#ffc61a;display:inline-block;padding:2px 9px 1px;transform:skewX(-8deg)}
.hr-kat{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;padding:5px 2px;min-height:34px;text-align:left;font:700 16px var(--fb);letter-spacing:.6px;text-transform:uppercase}
.hr-kat i{width:18px;height:18px;background:currentColor;-webkit-mask:url(assets/harita/simgeler.png) 0 0/400% 400% no-repeat;mask:url(assets/harita/simgeler.png) 0 0/400% 400% no-repeat;flex:none}
.hr-kat .sw{margin-left:auto;width:38px;height:20px;border-radius:12px;background:#2a2d36;border:2px solid #0d0e12;position:relative;transition:background .18s}
.hr-kat .sw:after{content:'';position:absolute;top:1px;left:2px;width:14px;height:14px;border-radius:50%;background:#a9adb8;transition:transform .18s,background .18s}
.hr-kat[aria-checked=true] .sw{background:#ffc61a}.hr-kat[aria-checked=true] .sw:after{transform:translateX(17px);background:#0d0e12}
.hr-kat[aria-checked=false]{color:#a9adb8}
.hr-ayir{height:2px;background:repeating-linear-gradient(90deg,#ffc61a 0 8px,transparent 8px 14px);opacity:.5;margin:10px 0}
.hr-grup{font:700 12px var(--fb);letter-spacing:1.4px;color:#a9adb8;text-transform:uppercase;margin:8px 0 4px}
.hr-cipler{display:flex;flex-wrap:wrap;gap:5px}
.hr-cip{min-width:34px;height:26px;padding:0 7px;border:2px solid #0d0e12;border-radius:5px;font:800 13px var(--fb)!important;color:#fff!important;text-shadow:0 1px 0 rgba(0,0,0,.5);box-shadow:2px 2px 0 rgba(0,0,0,.5)}
.hr-cip:hover{transform:translateY(-1px)}
.hr-cip.sec{outline:3px solid #ffc61a;outline-offset:1px}
.hr-lj{display:flex;align-items:center;gap:8px;font:600 14px var(--fb);color:#e8e2d6;margin:3px 0}
.hr-lj s{display:inline-block;width:30px;height:0;border-top:3px dashed #41d0e8;text-decoration:none}
.hr-zoom{position:absolute;left:16px;bottom:54px;display:flex;flex-direction:column;align-items:center;gap:8px}
.hr-zb{width:48px;height:48px;border-radius:50%;background:#0d0e12;border:3px solid #ffc61a!important;font:400 26px/1 var(--fd)!important;color:#ffc61a!important;box-shadow:3px 3px 0 #1f4fe0}
.hr-zb:active{transform:scale(.94)}
.hr-merdiven{display:flex;flex-direction:column;gap:3px;background:rgba(13,14,18,.85);border:2px solid #0d0e12;border-radius:6px;padding:4px}
.hr-merdiven button{background:none;border:0;padding:3px 6px;min-height:26px;font:400 11px var(--fd)!important;color:#a9adb8!important;text-align:center}
.hr-merdiven button.on{background:#ffc61a;color:#0d0e12!important;border-radius:3px}
.hr-pusula{width:46px;height:46px;border-radius:50%;border:3px solid #1f4fe0;background:radial-gradient(circle,#0d0e12 55%,#7cc8ff 56%,#7cc8ff 63%,#0d0e12 64%);display:grid;place-items:center;font:400 17px var(--fd);color:#ffc61a}
.hr-kart{position:absolute;left:84px;bottom:54px;width:min(360px,calc(100% - 110px));max-height:min(60%,430px);display:flex;flex-direction:column;background:rgba(13,14,18,.94);border:3px solid #0d0e12;outline:2px solid #ffc61a;outline-offset:-5px;border-radius:8px;box-shadow:6px 6px 0 rgba(0,0,0,.5);padding:12px 14px;transition:opacity .18s,transform .18s}
.hr-kart[hidden]{display:none}
.hr-kart .bas{display:flex;align-items:center;gap:10px}
.hr-kart .rozet{min-width:44px;height:32px;padding:0 8px;display:grid;place-items:center;border:2px solid #0d0e12;border-radius:6px;font:400 15px var(--fd);color:#fff;text-shadow:1px 1px 0 #000;box-shadow:2px 2px 0 rgba(0,0,0,.6)}
.hr-kart h3{margin:0;font:400 19px/1.1 var(--fd);color:#ffc61a;flex:1}
.hr-kart .x{margin-left:auto;width:34px;height:34px;border-radius:6px;background:#ffc61a;border:2px solid #0d0e12;color:#0d0e12!important;font:400 16px var(--fd)!important}
.hr-kart .tur{font:700 13px var(--fb);letter-spacing:1.2px;color:#a9adb8;text-transform:uppercase;margin:6px 0 2px}
.hr-kart p{margin:4px 0;font:500 15px/1.35 var(--fb);color:#e8e2d6}
.hr-kart ol{list-style:none;margin:6px 0 0;padding:0 0 0 4px;overflow:auto;flex:1;min-height:0;scrollbar-width:thin}
.hr-kart li{position:relative;padding:3px 0 3px 20px;font:600 15px var(--fb)}
.hr-kart li:before{content:'';position:absolute;left:3px;top:0;bottom:0;width:4px;background:var(--hc,#fff)}
.hr-kart li:after{content:'';position:absolute;left:0;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:#fff;border:2px solid #0d0e12}
.hr-kart li button{background:none;border:0;padding:0;text-align:left;font:inherit;color:#f5f1e8!important}
.hr-kart li button:hover{color:#ffc61a!important}
.hr-kart li small{margin-left:6px;color:#a9adb8;font-size:12px}
.hr-kart .eylem{margin-top:10px;display:flex;gap:8px;flex-wrap:wrap}
.hr-kart .eylem button{min-height:38px;padding:4px 14px;border:2px solid #0d0e12;border-radius:6px;background:#c58cff;color:#0d0e12!important;font:400 13px var(--fd)!important;box-shadow:3px 3px 0 rgba(0,0,0,.5)}
.hr-ipucu{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(13,14,18,.82);border:2px solid #0d0e12;border-radius:6px;padding:4px 12px;font:600 13px var(--fb);color:#d8d2c6;white-space:nowrap;letter-spacing:.3px}
.hr-ipucu b{color:#ffc61a;font-weight:800}
.hr-ipucu em{font-style:normal;color:#8a8f99;margin-left:8px}
.hr-katbtn{display:none;position:absolute;right:12px;top:12px;width:48px;height:48px;border-radius:50%;background:#0d0e12;border:3px solid #ffc61a!important;color:#ffc61a!important}
.hr-katbtn i{display:block;width:24px;height:24px;margin:auto;background:currentColor;-webkit-mask:url(assets/harita/simgeler.png) 66.666% 100%/400% 400% no-repeat;mask:url(assets/harita/simgeler.png) 66.666% 100%/400% 400% no-repeat}
/* sponsor kalıpları */
.hr-sp{position:absolute;display:none;cursor:pointer}
.hr-sp.on{display:block}
.hr-sp .gorsel{display:block;max-width:100%;max-height:100%;object-fit:cover}
.hr-sp-pano{right:14px;bottom:52px;width:min(250px,24vw)}
.hr-sp-pano .yuz{position:relative;background:linear-gradient(160deg,#f3eee2,#d9d0bd);border:4px solid #0d0e12;box-shadow:inset 0 0 0 3px var(--v,#ffc61a),5px 5px 0 rgba(0,0,0,.5);padding:12px 12px 10px;text-align:center;color:#0d0e12}
.hr-sp-pano .yuz:before{content:'';position:absolute;left:8%;right:8%;top:-14px;height:10px;background:repeating-linear-gradient(90deg,#0d0e12 0 18px,transparent 18px 44px)}
.hr-sp-pano .yuz:after{content:'';position:absolute;inset:-60px -10px auto;height:60px;background:radial-gradient(ellipse at 20% 100%,rgba(255,236,170,.35),transparent 60%),radial-gradient(ellipse at 80% 100%,rgba(255,236,170,.35),transparent 60%);pointer-events:none}
.hr-sp-pano b{display:block;font:400 clamp(16px,2vw,24px)/1 var(--fd);transform:rotate(-3deg)}
.hr-sp-pano span{display:block;margin-top:6px;font:700 13px var(--fb);letter-spacing:.6px;text-transform:uppercase}
.hr-sp-pano .ayak{display:flex;justify-content:space-around;height:26px}.hr-sp-pano .ayak i{width:8px;background:#0d0e12}
.hr-sp-tabela{right:278px;top:64px;width:190px;transform-origin:50% -10px}
.hr-sp-tabela.on{animation:hrSalla 3.2s ease-in-out infinite}
@keyframes hrSalla{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
.hr-sp-tabela .ip{display:flex;justify-content:space-between;padding:0 26px;height:16px}.hr-sp-tabela .ip i{width:2px;background:#a9adb8}
.hr-sp-tabela .yuz{background:#f5f1e8;color:#0d0e12;border:3px solid #0d0e12;border-radius:6px;box-shadow:inset 0 0 0 3px var(--v,#ff8a00),4px 4px 0 rgba(0,0,0,.5);padding:8px 10px;text-align:center}
.hr-sp-tabela b{display:block;font:400 17px/1.05 var(--fd);color:#c0161d}
.hr-sp-tabela span{display:block;margin-top:3px;font:700 12px var(--fb);letter-spacing:.5px;text-transform:uppercase}
.hr-sp-neon{transform:translate(-50%,-100%);pointer-events:auto}
.hr-sp-neon .yuz{background:rgba(10,4,16,.9);border:2px solid var(--v,#ff3b8d);border-radius:8px;padding:5px 11px 6px;box-shadow:0 0 12px var(--v,#ff3b8d),inset 0 0 10px rgba(255,255,255,.08);text-align:center;white-space:nowrap}
.hr-sp-neon b{display:block;font:400 17px/1 var(--fd);color:#fff;text-shadow:0 0 6px var(--v,#ff3b8d),0 0 14px var(--v,#ff3b8d)}
.hr-sp-neon span{display:block;font:600 11px var(--fb);color:var(--v,#ff3b8d);letter-spacing:1px;text-transform:uppercase}
.hr-sp-neon:after{content:'';display:block;width:2px;height:12px;margin:0 auto;background:var(--v,#ff3b8d);box-shadow:0 0 6px var(--v,#ff3b8d)}
.hr-sp-pin{transform:translate(-50%,-100%);pointer-events:auto}
.hr-sp-pin .yuz{display:flex;align-items:center;gap:8px;background:#fffaf0;border:2px solid #2b2420;border-radius:8px;padding:5px 10px 5px 6px;box-shadow:3px 3px 0 rgba(43,36,32,.45);white-space:nowrap;color:#2b2420}
.hr-sp-pin .yuz i{width:22px;height:22px;background:var(--v,#e5322d);-webkit-mask:url(assets/harita/simgeler.png) 0 100%/400% 400% no-repeat;mask:url(assets/harita/simgeler.png) 0 100%/400% 400% no-repeat;flex:none}
.hr-sp-pin b{display:block;font:400 14px/1 var(--fd)}
.hr-sp-pin span{display:block;font:600 11px var(--fb);color:#6d635a;letter-spacing:.4px;text-transform:uppercase}
.hr-sp-pin:after{content:'';display:block;width:0;height:0;margin:0 auto;border:7px solid transparent;border-top:9px solid #2b2420;border-bottom:0}
.hr-sp .etiket{position:absolute;top:-9px;right:-6px;background:#0d0e12;color:#ffc61a;font:700 9px var(--fb);letter-spacing:1px;padding:1px 5px;border-radius:3px;text-transform:uppercase}
body.harita #msearch{top:14px}
body.harita #msearch input{border:3px solid #0d0e12;outline:2px solid #c58cff;outline-offset:-5px;border-radius:8px;font-family:var(--fb);font-weight:600;font-size:17px}
@media (max-width:760px),(max-height:480px){
 .hr-panel{display:none;top:68px;right:12px;max-height:calc(100% - 150px)}.hr-panel.ac{display:block}
 .hr-katbtn{display:block}
 .hr-logo{width:120px}.hr-sv b{font-size:17px}.hr-sv span{font-size:11px;max-width:150px}
 .hr-ipucu{display:none}
 .hr-zoom{bottom:14px;left:10px}.hr-pusula{display:none}
 .hr-kart{left:72px;bottom:14px;width:calc(100% - 86px);max-height:50%}
 .hr-sp-pano{width:150px;bottom:128px;right:10px}
 .hr-sp-tabela{width:140px;top:70px;right:72px}.hr-sp-tabela b{font-size:14px}.hr-sp-tabela span{font-size:10px}.hr-sp-pano b{font-size:14px}.hr-sp-pano span{font-size:10px}
 body.harita #msearch{top:auto;bottom:70px;width:min(340px,calc(100% - 100px));left:auto;right:10px;transform:none}
}
@media (max-height:480px){.hr-ust{display:none}.hr-merdiven{display:none}.hr-sp-tabela{top:6px}.hr-sp-pano{bottom:14px;right:auto;left:72px}}
@media (prefers-reduced-motion:reduce){.hr-sv.vur,.hr-sp-tabela.on{animation:none}}
`;document.head.appendChild(st);
 const el=document.createElement('div');el.id='harita';el.setAttribute('aria-label','Büyük harita');
 const kat=[['ulasim','Ulaşım',0],['semtler','Semtler',15],['sokaklar','Sokak adları',12],['yerler','Yerler',11]];
 const pos=i=>`${(i%4)*33.333}% ${((i/4)|0)*33.333}%`;
 const gruplar=[['metro','Metro'],['banliyo','Marmaray'],['tramvay','Tramvay'],['funikuler','Füniküler'],['teleferik','Teleferik'],['metrobus','Metrobüs']];
 el.innerHTML=`
<div class="hr-ust"><img class="hr-logo" src="assets/harita/baslik.png" alt="Harita"><div class="hr-sv" aria-live="polite"><b>İLÇE</b><span></span></div></div>
<button class="hr-katbtn hr-etk" aria-label="Katmanlar ve lejant" aria-expanded="false"><i></i></button>
<aside class="hr-panel hr-etk" aria-label="Katmanlar ve lejant">
 <h2>KATMANLAR</h2>
 ${kat.map(([k,ad,i])=>`<button class="hr-kat" role="switch" data-k="${k}" aria-checked="${K[k]}"><i style="-webkit-mask-position:${pos(i)};mask-position:${pos(i)}"></i>${ad}<span class="sw"></span></button>`).join('')}
 <div class="hr-ayir"></div><h2>LEJANT</h2>
 ${gruplar.map(([t,ad])=>{const L=VERI.hatlar.filter(h=>h.tur===t);if(!L.length)return'';return`<div class="hr-grup">${ad}</div><div class="hr-cipler">${L.map(h=>`<button class="hr-cip" data-hat="${esc(h.id)}" style="background:${h.renk}" title="${esc(h.kisa+' '+h.ad)}" aria-label="${esc(h.kisa+' '+h.ad)}">${esc(h.kisa==='MARMARAY'?'B1':h.kisa==='METROBÜS'?'34':h.kisa)}</button>`).join('')}</div>`;}).join('')}
 <div class="hr-grup">Deniz</div>
 <div class="hr-lj"><s></s>Vapur hattı · iskele</div><div class="hr-lj"><s style="border-color:#ff8a00"></s>Deniz otobüsü</div>
 <div class="hr-grup">Yol</div>
 <div class="hr-lj"><s style="border-top:5px solid #ffc61a"></s>Otoyol, ana arter</div><div class="hr-lj"><s style="border-top:3px solid #8a8f99"></s>Cadde</div><div class="hr-lj"><s style="border-top:4px solid #c58cff"></s>Rotan</div>
</aside>
<div class="hr-zoom hr-etk">
 <button class="hr-zb" data-z="1" aria-label="Yakınlaştır">+</button>
 <div class="hr-merdiven" role="group" aria-label="Zoom seviyesi">${SEVIYE.slice().reverse().map(s=>`<button data-sv="${s.id}" aria-label="${s.ad} seviyesine geç">${s.ad}</button>`).join('')}</div>
 <button class="hr-zb" data-z="-1" aria-label="Uzaklaştır">−</button>
 <div class="hr-pusula" aria-hidden="true">K</div>
</div>
<section class="hr-kart hr-etk" hidden aria-live="polite"></section>
<div class="hr-ipucu"><b>Sürükle</b> kaydır · <b>Tekerlek</b> yakınlaş · <b>Tıkla</b> hedef koy · <b>Hat / durak</b> bilgi · <b>Esc</b> kapat<em>© OpenStreetMap katkıcıları</em></div>`;
 document.body.appendChild(el);
 const $$=s=>el.querySelector(s),kart=$$('.hr-kart'),svEl=$$('.hr-sv'),panel=$$('.hr-panel'),katBtn=$$('.hr-katbtn');
 for(const b of el.querySelectorAll('.hr-kat'))b.addEventListener('click',()=>{const k=b.dataset.k;K[k]=!K[k];b.setAttribute('aria-checked',K[k]);try{localStorage.setItem('haritaKatman',JSON.stringify(K));}catch(e){}if(k==='ulasim'&&!K.ulasim&&secili){secili=null;kart.hidden=true;}});
 for(const b of el.querySelectorAll('.hr-cip'))b.addEventListener('click',()=>{const h=hatById.get(b.dataset.hat);sec({tur:'hat',o:h});const z=h.izler.flat(),xs=z.filter((_,i)=>i%2===0),ys=z.filter((_,i)=>i%2);hatOdak(xs,ys);});
 for(const b of el.querySelectorAll('.hr-zb'))b.addEventListener('click',()=>bmZoom(b.dataset.z>0?1.6:1/1.6));
 for(const b of el.querySelectorAll('.hr-merdiven button'))b.addEventListener('click',()=>{const s=SEVIYE.find(v=>v.id===b.dataset.sv),a=bmGeom();odakla(bm.cx,bm.cy,s.id==='sehir'?a.base:s.hedef);});
 katBtn.addEventListener('click',()=>{const ac=panel.classList.toggle('ac');katBtn.setAttribute('aria-expanded',ac);});
 kart.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('x')){secili=null;kart.hidden=true;return;}
  if(b.dataset.durak){const d=durakById.get(b.dataset.durak);sec({tur:'durak',o:d});odakla(d.x,d.y,Math.max(bmGeom().sc,0.5));return;}
  if(b.dataset.hat){const h=hatById.get(b.dataset.hat);sec({tur:'hat',o:h});return;}
  if(b.dataset.git&&secili){const o=secili.o;hedefKoy(o.x,o.y,o.ad);}});
 function hatOdak(xs,ys){const x0=Math.max(0,Math.min(...xs)),x1=Math.min(WX,Math.max(...xs)),y0=Math.max(0,Math.min(...ys)),y1=Math.min(WY,Math.max(...ys));
  const sc=Math.min((W-340)/Math.max(200,x1-x0),(H-160)/Math.max(200,y1-y0));odakla((x0+x1)/2,(y0+y1)/2,clamp(sc,bmGeom().base,0.9));}
 // --- bilgi kartı
 function rozet(h){return`<span class="rozet" style="background:${h.renk}">${esc(h.kisa==='MARMARAY'?'B1':h.kisa==='METROBÜS'?'34':h.kisa)}</span>`;}
 function kartAc(s){if(!s){kart.hidden=true;return;}const o=s.o;let h='';
  if(s.tur==='hat'){h=`<div class="bas">${rozet(o)}<h3>${esc(o.kisa==='MARMARAY'||o.kisa==='METROBÜS'?o.ad.split(':')[0]:o.kisa)}</h3><button class="x" aria-label="Kartı kapat">✕</button></div>
   <div class="tur">${TUR[o.tur]}</div><p>${esc(o.ad.replace(/^[^:]*:\s*/,''))}</p>${o.not?`<p style="color:#a9adb8">${esc(o.not)}</p>`:''}
   <ol style="--hc:${o.renk}">${o.duraklar.map((z,zi)=>(zi?`<li style="list-style:none;padding-left:0;color:#a9adb8;font-size:12px;letter-spacing:1px">AKTARMA KOLU</li>`:'')+z.map(id=>{const d=durakById.get(id),diger=d.hatlar.filter(x=>x!==o.id);
    return`<li><button data-durak="${d.id}">${esc(d.ad)}</button>${diger.length?`<small>↔ ${diger.map(x=>esc(hatById.get(x).kisa==='MARMARAY'?'Marmaray':hatById.get(x).kisa)).join(' · ')}</small>`:''}</li>`;}).join('')).join('')}</ol>
   <p style="font-size:12px;color:#8a8f99;margin-top:6px">Haritada görünen duraklar · OSM, ${esc(VERI.uretim||'')}</p>`;}
  else if(s.tur==='durak'){const turler=[...new Set(o.hatlar.map(x=>TUR[hatById.get(x).tur]))].join(' · ');
   h=`<div class="bas"><h3>${esc(o.ad)}</h3><button class="x" aria-label="Kartı kapat">✕</button></div><div class="tur">${turler}${o.hatlar.length>1?' · aktarma':''}</div>
   <div class="hr-cipler" style="margin:6px 0">${o.hatlar.map(x=>{const hh=hatById.get(x);return`<button class="hr-cip" data-hat="${esc(hh.id)}" style="background:${hh.renk}" aria-label="${esc(hh.kisa+' '+hh.ad)}">${esc(hh.kisa==='MARMARAY'?'B1':hh.kisa==='METROBÜS'?'34':hh.kisa)}</button>`;}).join('')}</div>
   <p>${o.hatlar.map(x=>esc(hatById.get(x).ad)).join('<br>')}</p><div class="eylem"><button data-git="1">BURAYA GİT</button></div>`;}
  else{h=`<div class="bas"><span class="rozet" style="background:${o.deniz?'#ff8a00':'#1aa6c8'}">${o.deniz?'DO':'⛴'}</span><h3>${esc(o.ad)} İskelesi</h3><button class="x" aria-label="Kartı kapat">✕</button></div>
   <div class="tur">${o.deniz?'Vapur ve deniz otobüsü':'Vapur iskelesi'}</div><p>İşletme: ${esc(o.isletme.join(', '))}</p>
   ${o.hatlar.length?`<p>Hatlar:<br>${o.hatlar.map(esc).join('<br>')}</p>`:'<p style="color:#a9adb8">Bu iskelenin seferleri OSM\'de hat olarak işlenmemiş.</p>'}<div class="eylem"><button data-git="1">BURAYA GİT</button></div>`;}
  kart.innerHTML=h;kart.hidden=false;
  for(const c of panel.querySelectorAll('.hr-cip'))c.classList.toggle('sec',s.tur==='hat'&&c.dataset.hat===o.id);}
 // --- sponsor yerleri
 const VARSAYILAN={surum:1,yerler:[{id:'sehir-pano',seviye:'sehir',bicim:'pano',baslik:'REKLAM ALANI',alt:'Bu pano kiralık',vurgu:'#ffc61a'},{id:'ilce-tabela',seviye:'ilce',bicim:'tabela',baslik:'BURAYA TABELA',alt:'Dolmuş camında yerin hazır',vurgu:'#ff8a00'},
  {id:'semt-neon',seviye:'semt',bicim:'neon',konum:[41.0338,28.9786],baslik:'TOSTÇU',alt:'neon tabela · reklam alanı',vurgu:'#ff3b8d'},{id:'sokak-pin',seviye:'sokak',bicim:'pin',konum:[41.0252,28.9762],baslik:'KÖŞE BÜFE',alt:'Sponsorlu nokta · yer tutucu',vurgu:'#e5322d'}]};
 let spEl=[];
 function sponsorKur(json){for(const s of spEl)s.el.remove();spEl=[];const L=(json&&Array.isArray(json.yerler)?json.yerler:VARSAYILAN.yerler).filter(y=>y&&SEVIYE.some(s=>s.id===y.seviye));
  for(const y of L){const d=document.createElement('div');d.className='hr-sp hr-etk hr-sp-'+(y.bicim||'pano');d.dataset.id=y.id;d.dataset.seviye=y.seviye;d.style.setProperty('--v',y.vurgu||'#ffc61a');
   d.setAttribute('role',y.baglanti?'link':'note');d.setAttribute('aria-label','Sponsor alanı: '+(y.baslik||''));if(y.baglanti)d.tabIndex=0;
   const ic=y.gorsel?`<img class="gorsel" src="${esc(y.gorsel)}" alt="${esc(y.baslik||'Sponsor')}">`:`<b>${esc(y.baslik||'REKLAM ALANI')}</b><span>${esc(y.alt||'')}</span>`;
   d.innerHTML=y.bicim==='pin'?`<div class="yuz"><i></i><div>${ic}</div></div>`:y.bicim==='tabela'?`<div class="ip"><i></i><i></i></div><div class="yuz">${ic}</div>`
    :y.bicim==='pano'?`<div class="yuz">${ic}<em class="etiket">sponsor</em></div><div class="ayak"><i></i><i></i></div>`:`<div class="yuz">${ic}</div>`;
   const ac=()=>{if(y.baglanti&&/^https:\/\//.test(y.baglanti))window.open(y.baglanti,'_blank','noopener');else toast('📣 Bu alan sponsor bekliyor: '+(y.baslik||''),'');};
   d.addEventListener('click',e=>{e.stopPropagation();ac();});d.addEventListener('keydown',e=>{if(e.key==='Enter'){e.stopPropagation();ac();}});
   el.appendChild(d);const p=y.konum?P(y.konum[0],y.konum[1]):null;spEl.push({el:d,y,p});}}
 fetch('assets/harita/sponsorlar.json').then(r=>r.ok?r.json():null).then(j=>{sponsorlar=j;sponsorKur(j);}).catch(()=>sponsorKur(null));
 sponsorKur(null);
 return{
  seviye(s,o){svEl.querySelector('b').textContent=s.ad;svEl.classList.remove('vur');void svEl.offsetWidth;if(o)svEl.classList.add('vur');svEl.setAttribute('aria-label','Zoom seviyesi: '+s.ad);
   for(const b of el.querySelectorAll('.hr-merdiven button'))b.classList.toggle('on',b.dataset.sv===s.id);},
  kart:kartAc,
  engeller(){const L=[...el.querySelectorAll('.hr-ust,.hr-panel,.hr-zoom,.hr-kart:not([hidden]),.hr-ipucu,.hr-katbtn,.hr-sp.on')];const ms=document.getElementById('msearch');if(ms)L.push(ms);return L;},
  sponsorKonum(a){for(const s of spEl){let on=s.y.seviye===sv.id;
    if(on&&s.p){const[x,y]=tp(a,s.p[0],s.p[1]);on=x>30&&y>60&&x<W-30&&y<H-10;if(on)s.el.style.left=x+'px',s.el.style.top=y+'px';}
    s.el.classList.toggle('on',on);}},
  kare(a){let alt='İstanbul';const cx=bm.cx,cy=bm.cy,yakin=(L,f)=>{let en=null,ed=1e18;for(const o of L){if(f&&!f(o))continue;const d=(o.x-cx)**2+(o.y-cy)**2;if(d<ed){ed=d;en=o;}}return en;};
   if(sv.id==='ilce'){const i=yakin(VERI.ilceler);if(i)alt=i.ad;}else if(sv.id==='semt'){const s=yakin(VERI.semtler,o=>o.d===1),i=yakin(VERI.ilceler);alt=(s?s.ad:'')+(i?' · '+i.ad:'');}
   else if(sv.id==='sokak'){const n=streetAt(cx,cy,80),s=yakin(VERI.semtler);alt=n||(s?s.ad:'');}
   const sp=svEl.querySelector('span');if(sp.textContent!==alt)sp.textContent=alt;},
  ac(on){document.body.classList.toggle('harita',on);if(on&&document.pointerLockElement)document.exitPointerLock();if(!on){secili=null;kart.hidden=true;panel.classList.remove('ac');}else UI.seviye(sv,null);},
  sponsorKur,spEl:()=>spEl,
 };})();

// --------------------------------------------------------------- iki parmakla yakınlaştırma (dokunmatik)
const parmak=new Map();let pinch=null;
addEventListener('pointerdown',e=>{if(!bigMap||MODE!=='world'||e.target.closest('.hr-etk')||e.target.closest('#msearch'))return;parmak.set(e.pointerId,[e.clientX,e.clientY]);
 if(parmak.size===2){bm.drag=null;const[p,q]=[...parmak.values()];pinch={d:Math.hypot(p[0]-q[0],p[1]-q[1])};}},true);
addEventListener('pointermove',e=>{if(!parmak.has(e.pointerId))return;parmak.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&parmak.size===2){const[p,q]=[...parmak.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch.d>10&&d>10){bmZoom(d/pinch.d,(p[0]+q[0])/2,(p[1]+q[1])/2);pinch.d=d;}}},true);
const birak=e=>{parmak.delete(e.pointerId);if(parmak.size<2)pinch=null;};
addEventListener('pointerup',birak,true);addEventListener('pointercancel',birak,true);

// --------------------------------------------------------------- dışa açık
window.HARITA={ciz,ac:on=>{UI.ac(on);if(on)anim=null;},sec,odakla,hedefKoy,SEVIYE,K,
 seviye:()=>sv.id,durum:()=>sonDurum,bul,
 // sponsor verisini çalışırken değiştirmek için (ör. sunucudan): HARITA.sponsorYukle({yerler:[...]})
 yolGen,sponsorYukle:j=>UI.sponsorKur(j),sponsorlar:()=>UI.spEl().map(s=>({id:s.y.id,seviye:s.y.seviye,bicim:s.y.bicim,gorunur:s.el.classList.contains('on')})),
 seviyeyeGit:id=>{const s=SEVIYE.find(v=>v.id===id),a=bmGeom();bm.z=clamp((id==='sehir'?a.base:s.hedef)/a.base,1,bm.zmax||80);bmClamp();}};
})();
