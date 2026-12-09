'use strict';
// =============================================================== trafik levhaları ve yönlendirme tabelaları
// Modeller Blender'da kuruldu (tools/blender/levhalar.py → assets/levhalar.json); yüzler burada tuvale çizilir,
// döşeme başına tek doku atlasında toplanır. Yerleşim yol grafiğinden (EDGES/NODES) kurallarla çıkarılır:
//  · ana yola çıkan ara sokak: DUR (mahalle) ya da YOL VER (üçüncül) + dur çizgisi
//  · tek yönün ters ucu: GİRİLMEZ; tek yönün girişi: mavi TEK YÖN
//  · ana cadde başı 50, mahalle sokağı başı 30 km/sa
//  · büyük kavşağa yaklaşırken yönlendirme panosu (mavi: semt, kahverengi: turistik yer)
//  · kavşak köşelerinde lacivert emaye sokak tabelası, ana yaklaşımlarda yaya geçidi levhası + zebra
//  · tramvay hattını kesen yollarda DİKKAT TRAMVAY
// 2D'de levhalar direğin tepesinde küçük, hep okunur simgeler; 3D'de gerçek boyutlu (oyun için ×1,35).
(()=>{
const U='assets/';
let MOD=null,HAZIR=false;const LV=[];      // tüm levhalar
const TUR=new Image();TUR.src=U+'ui/turistik.png';
fetch(U+'levhalar.json').then(r=>r.json()).then(j=>{MOD=j.modeller;}).catch(e=>console.warn('levha modelleri yüklenemedi',e));

// ---------------------------------------------------------------- yardımcılar
const TAU2=Math.PI*2,aci=(a,b)=>{let d=b-a;while(d>Math.PI)d-=TAU2;while(d<-Math.PI)d+=TAU2;return d;};
const yon=(e,ucB)=>{const P=e.P,s=ucB?Math.max(0,P.len-6):Math.min(6,P.len),q=at(P,s),u=at(P,ucB?P.len:0);return Math.atan2(q[1]-u[1],q[0]-u[0]);}; // düğümden kenara doğru
const KISA=[[/\bCaddesi\b/,'Cd.'],[/\bSokağı\b/,'Sk.'],[/\bSokak\b/,'Sk.'],[/\bBulvarı\b/,'Blv.'],[/\bMeydanı\b/,'Myd.'],[/\bYokuşu\b/,'Ykş.'],[/\bÇıkmazı\b/,'Çkm.']];
const kisalt=n=>{for(const[r,k]of KISA)n=n.replace(r,k);return n;};
function bosYer(x,y){try{if(!(mb(x,y)&1)||(mb(x,y)&2))return false;const p=pushCircle(x,y,0.35);return !(p[0]||p[1]);}catch(e){return true;}}
// sağ kaldırım: yol kenarı + 0,9 m; dolu ise biraz içeri/dışarı dene
function kenar(e,s,ileri,ek=0.9){const q=at(e.P,s),dx=q[2]*ileri,dy=q[3]*ileri,rx=-dy,ry=dx,w=RW[e.c]/2;
 for(const o of[w+ek,w+ek+0.8,w+ek-0.4,w+ek+1.6]){const x=q[0]+rx*o,y=q[1]+ry*o;if(bosYer(x,y))return{x,y,dx,dy};}return null;}
// aynı türden levhalar birbirine çok yakın düşmesin
const IZ=new Map();function yakinVar(t,x,y,r){const k=t+':'+((x/r)|0)+':'+((y/r)|0);if(IZ.has(k))return true;
 for(const[i,j]of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]){const q=IZ.get(t+':'+(((x/r)|0)+i)+':'+(((y/r)|0)+j));if(q&&Math.hypot(q[0]-x,q[1]-y)<r)return true;}IZ.set(k,[x,y]);return false;}

// ---------------------------------------------------------------- yerleşim
const TURISTIK={'Ayasofya':1,'Sultanahmet Camii':0,'Topkapı Sarayı':3,'Hipodrom ve Dikilitaş':7,'Yerebatan Sarnıcı':6,'Kapalıçarşı':4,'Süleymaniye Camii':0,
 'Beyazıt Kulesi':2,'Mısır Çarşısı':4,'Yeni Cami':0,'Galata Kulesi':2,'Arkeoloji Müzeleri':6,'Fatih Camii':0,'Kariye':6,'Yedikule Hisarı':3,'Eminönü İskeleleri':5};
const TADI={'Hipodrom ve Dikilitaş':'Hipodrom','Eminönü İskeleleri':'Eminönü İskelesi','Kariye':'Kariye Müzesi'};
function kur(){
 const deg=NODES.map((_,i)=>(NADJ[i]||[]).length);
 const giren=NODES.map(()=>[]);      // düğüme araçla girilebilen kenarlar: {e, ucB(düğüm kenarın b ucunda mı)}
 EDGES.forEach((e,i)=>{if(e.o>=0)giren[e.b].push({e,i,ucB:true});if(e.o<=0)giren[e.a].push({e,i,ucB:false});});
 const enBuyuk=NODES.map((_,n)=>Math.min(9,...(NADJ[n]||[]).map(q=>EDGES[q[2]].c)));
 // tramvay hattı ızgarası
 const TG=new Set();if(typeof TRAM!=='undefined'&&TRAM)for(let s=0;s<TRAM.len;s+=6){const q=at(TRAM,s);TG.add(((q[0]/12)|0)+':'+((q[1]/12)|0));}
 const tramYakin=(x,y)=>TG.has(((x/12)|0)+':'+((y/12)|0));
 const ZEB=[],CZG=[];
 const ekle=(t,o)=>{LV.push(Object.assign({t},o));};
 for(let n=0;n<NODES.length;n++){if(deg[n]<3)continue;const anaC=enBuyuk[n];
  for(const g of giren[n]){const e=g.e,L=e.P.len;if(L<14)continue;
   // yaklaşma yönü (kavşağa doğru): kenarın düğüm ucunda
   const ileri=g.ucB?1:-1,sUc=g.ucB?L:0,sGeri=d=>g.ucB?L-d:d;
   // DUR / YOL VER
   if(e.c>=3&&anaC<=2&&e.c-anaC>=2){const s=sGeri(Math.min(5.5,L*0.35)),p=kenar(e,s,ileri);
    if(p&&!yakinVar('dur',p.x,p.y,10)){ekle(e.c>=4?'dur':'yolver',p);
     const q=at(e.P,sGeri(Math.min(3.2,L*0.25))),rx=-q[3]*ileri,ry=q[2]*ileri,w=RW[e.c]/2,b0=e.o===0?0:-(w-0.3);CZG.push([q[0]+rx*b0,q[1]+ry*b0,q[0]+rx*(w-0.3),q[1]+ry*(w-0.3)]);}}
   // tramvay
   if(tramYakin(...NODES[n])&&L>=36){const p=kenar(e,sGeri(26),ileri);if(p&&!yakinVar('tram',p.x,p.y,40))ekle('tramvay',p);}
   // yaya geçidi + zebra (ana yaklaşımlar)
   if(e.c<=3&&anaC<=3&&L>=30){const s=sGeri(7),q=at(e.P,s);ZEB.push([q[0],q[1],q[2],q[3],RW[e.c]]);
    const p=kenar(e,sGeri(11),ileri);if(p&&!yakinVar('yaya',p.x,p.y,45))ekle('yaya',p);}
  }
  // çıkışlar: hız sınırı, tek yön, girilmez
  for(const q of NADJ[n]){const e=EDGES[q[2]],ucB=e.b===n&&e.a!==n?true:false,L=e.P.len;if(L<16)continue;
   const disari=ucB?-1:1;          // düğümden uzaklaşan yön (kenar parametresine göre)
   const serbest=e.o===0||(e.o===1&&!ucB)||(e.o===-1&&ucB);
   const s0=d=>ucB?L-d:d;
   if(!serbest){ // ters uç: düğümden bu kenara girilemez → GİRİLMEZ, düğüme bakan
    const p=kenar(e,s0(4),disari);if(p&&!yakinVar('gir',p.x,p.y,12))ekle('girilmez',p);continue;}
   if(e.o!==0){const p=kenar(e,s0(6),disari);if(p&&!yakinVar('tek',p.x,p.y,30))ekle('tekyon',p);}
   if(e.c<=2&&L>=120){const p=kenar(e,s0(24),disari);if(p&&!yakinVar('h50',p.x,p.y,140))ekle('hiz',Object.assign(p,{v:50}));}
   else if((e.c===4||e.c===5)&&L>=70){const p=kenar(e,s0(16),disari);if(p&&!yakinVar('h30',p.x,p.y,110))ekle('hiz',Object.assign(p,{v:30}));}}
  // sokak tabelaları: köşede, adı başka yerde yakında yoksa
  const adlar=new Set();
  for(const q of NADJ[n]){const e=EDGES[q[2]],ucB=e.b===n&&e.a!==n,L=e.P.len;if(L<12)continue;
   const disari=ucB?-1:1,s=ucB?L-7:7,m=at(e.P,s);const ad=typeof streetAt==='function'?streetAt(m[0],m[1],6):'';if(!ad||adlar.has(ad))continue;adlar.add(ad);
   const p=kenar(e,s,disari,0.7);if(!p||yakinVar('sk:'+ad,p.x,p.y,90))continue;ekle('sokak',Object.assign(p,{ad:kisalt(ad),par:true}));}
 }
 // yönlendirme panoları: ana yoldan büyük kavşağa yaklaşırken
 const HEDEF=[];for(const d of DISTRICTS)HEDEF.push({n:d.n,x:d.x,y:d.y,k:'semt'});
 for(const l of LANDMARKS)if(l.n in TURISTIK)HEDEF.push({n:TADI[l.n]||l.n,x:l.x,y:l.y,k:'tur',p:TURISTIK[l.n]});
 for(let n=0;n<NODES.length;n++){if(deg[n]<3||enBuyuk[n]>2)continue;const[nx,ny]=NODES[n];
  for(const g of giren[n]){const e=g.e,L=e.P.len;if(e.c>2||L<70)continue;const ileri=g.ucB?1:-1;
   const gelis=aci(0,yon(e,g.ucB)+Math.PI);   // kavşağa yaklaşma başlığı
   const satir=[],kul=new Set();
   for(const o of ADJ[n]){const f=EDGES[o.e];if(f===e)continue;const cik=yon(f,o.dir===-1);const rel=aci(gelis,cik);
    const ad=Math.abs(rel)<0.55?'ileri':rel>0?'sag':'sol';if(satir.some(r=>r.y===ad))continue;
    let en=null,ep=1e9;for(const h of HEDEF){if(kul.has(h.n))continue;const D=Math.hypot(h.x-nx,h.y-ny);if(D<220||D>2600)continue;const da=Math.abs(aci(cik,Math.atan2(h.y-ny,h.x-nx)));if(da>0.75)continue;
     const p=da*700+D*(h.k==='tur'?0.32:0.4);if(p<ep){ep=p;en={...h,D};}}
    if(en){kul.add(en.n);satir.push({y:ad,n:en.n,k:en.k,p:en.p,km:en.D});}}
   if(!satir.length)continue;satir.sort((a,b)=>({sol:0,ileri:1,sag:2}[a.y]-{sol:0,ileri:1,sag:2}[b.y]));
   const p=kenar(e,g.ucB?L-32:32,ileri,1.6);if(!p||yakinVar('pano',p.x,p.y,150))continue;ekle('pano',Object.assign(p,{satir:satir.slice(0,3)}));}}
 // zemin: zebra ve dur çizgileri 2D döşemelere eklenir; 3D zemin döşemeleri yeniden çizilir
 LAYERS.push({key:'zebra',col:'rgba(244,242,232,0.92)',kind:'stroke',w:0.42,boya3:1},{key:'durcz',col:'rgba(244,242,232,0.95)',kind:'stroke',w:0.38,boya3:1});
 // 3D'de keskin şerit olarak yolcizgi.js çizer
 const YB=window.YOLBOYA||(window.YOLBOYA={zebra:[],dur:[]});YB.zebra.push(...ZEB);YB.dur.push(...CZG);
 const kirli=new Set();const tk=(x,y)=>clamp(Math.floor(y/TS),0,THh-1)*TW+clamp(Math.floor(x/TS),0,TW-1);
 for(const[x,y,dx,dy,w]of ZEB){const nx=-dy,ny=dx,h=w/2-0.5;tileAdd([x-w,y-w,x+w,y+w],'zebra',p=>{for(let t=-h;t<=h+0.01;t+=0.85){const cx=x+nx*t,cy=y+ny*t;p.moveTo(cx-dx*1.25,cy-dy*1.25);p.lineTo(cx+dx*1.25,cy+dy*1.25);}});kirli.add(tk(x,y));}
 for(const[x0,y0,x1,y1]of CZG){tileAdd([Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1)],'durcz',p=>{p.moveTo(x0,y0);p.lineTo(x1,y1);});kirli.add(tk(x0,y0));}
 if(typeof R3!=='undefined'&&R3)for(const k of kirli){const m=R3.ground[k];if(m){R3.scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();delete R3.ground[k];}}
 // ızgara (2D çizim ve 3D döşeme)
 for(const l of LV){l.a=Math.atan2(l.dy,l.dx);l.tk=tk(l.x,l.y);}
 for(const l of LV)(GR.get(l.tk)||GR.set(l.tk,[]).get(l.tk)).push(l);
 HAZIR=true;
 const say={};for(const l of LV)say[l.t]=(say[l.t]||0)+1;console.info('levhalar',LV.length,say,'zebra',ZEB.length);
 window.LEVHA={liste:LV,say,
  // test/hata ayıklama: verilen noktanın çevresindeki levha döşemelerini hemen kur
  yukle(x,y,r=300){if(!MOD||!R3)return 0;let n=0;for(const k of GR.keys()){const i=k%TW,j=(k/TW)|0;if(Math.hypot(i*TS+TS/2-x,j*TS+TS/2-y)<r&&!T3.has(k)){T3.set(k,doseme3(k));n++;}}return n;}};}
const GR=new Map();

// ---------------------------------------------------------------- yüz çizimi (tuval)
const FD="'Big Shoulders Display',Impact,'Arial Black',sans-serif",FB="'Barlow','Trebuchet MS',sans-serif";
const KIRMIZI='#c8102e',MAVI='#0b5aa6',KAHVE='#7a4a26',LAC='#142a4c',KEMIK='#f4efe2',SIYAH='#16181c';
function ok(c,x,y,s,yonu){c.save();c.translate(x,y);c.rotate({ileri:-Math.PI/2,sol:Math.PI,sag:0}[yonu]||0);c.beginPath();
 c.moveTo(s*0.5,0);c.lineTo(0,-s*0.42);c.lineTo(0,-s*0.16);c.lineTo(-s*0.5,-s*0.16);c.lineTo(-s*0.5,s*0.16);c.lineTo(0,s*0.16);c.lineTo(0,s*0.42);c.closePath();c.fill();c.restore();}
function sigdir(c,t,maxw,px,font){let f=px;c.font=`800 ${f}px ${font}`;while(c.measureText(t).width>maxw&&f>8){f-=1;c.font=`800 ${f}px ${font}`;}}
function yaya(c,x,y,s){c.save();c.translate(x,y);c.scale(s/100,s/100);c.beginPath();c.arc(4,-38,9,0,TAU2);c.fill();c.lineCap='round';c.lineJoin='round';c.lineWidth=11;
 c.beginPath();c.moveTo(2,-24);c.lineTo(-4,8);c.lineTo(-20,34);c.moveTo(-4,8);c.lineTo(14,32);c.moveTo(0,-18);c.lineTo(-18,-2);c.moveTo(0,-18);c.lineTo(20,-6);c.stroke();c.restore();}
function cizYuz(c,l,W,H){c.save();c.textAlign='center';c.textBaseline='middle';
 const t=l.t;
 if(t==='dur'){c.fillStyle=KIRMIZI;c.fillRect(0,0,W,H);const r=W/2/Math.cos(Math.PI/8)*0.9;c.strokeStyle='#fff';c.lineWidth=W*0.035;c.beginPath();
  for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;c[i?'lineTo':'moveTo'](W/2+r*Math.cos(a),H/2+r*Math.sin(a));}c.closePath();c.stroke();
  c.fillStyle='#fff';c.font=`900 ${W*0.36}px ${FD}`;c.fillText('DUR',W/2,H/2+W*0.02);}
 else if(t==='girilmez'){c.fillStyle=KIRMIZI;c.fillRect(0,0,W,H);c.fillStyle='#fff';c.fillRect(W*0.17,H*0.41,W*0.66,H*0.18);}
 else if(t==='hiz'){c.fillStyle=KIRMIZI;c.fillRect(0,0,W,H);c.fillStyle='#fff';c.beginPath();c.arc(W/2,H/2,W*0.39,0,TAU2);c.fill();
  c.fillStyle=SIYAH;c.font=`900 ${W*0.44}px ${FD}`;c.fillText(String(l.v),W/2,H/2+W*0.03);}
 else if(t==='yolver'||t==='tramvay'){ // üçgen: tepe üstte (yol ver modeli 180° döner)
  c.fillStyle=KIRMIZI;c.fillRect(0,0,W,H);const ix=W*0.16,top=H*0.19,bot=H*0.88;c.fillStyle='#fff';c.beginPath();c.moveTo(W/2,top);c.lineTo(W-ix,bot);c.lineTo(ix,bot);c.closePath();c.fill();
  if(t==='tramvay'){c.fillStyle=SIYAH;const cx=W/2,cy=H*0.66,s=W*0.2;c.fillRect(cx-s*0.9,cy-s*0.55,s*1.8,s*0.95);c.fillStyle='#fff';c.fillRect(cx-s*0.72,cy-s*0.4,s*0.6,s*0.35);c.fillRect(cx+s*0.12,cy-s*0.4,s*0.6,s*0.35);
   c.fillStyle=SIYAH;c.fillRect(cx-s*0.06,cy-s*1.05,s*0.12,s*0.5);c.fillRect(cx-s*0.4,cy-s*1.08,s*0.8,s*0.09);c.fillRect(cx-s,cy+s*0.5,s*2,s*0.1);}}
 else if(t==='yaya'||t==='tekyon'){c.fillStyle=MAVI;c.fillRect(0,0,W,H);c.strokeStyle='#fff';c.lineWidth=W*0.03;c.strokeRect(W*0.05,H*0.05,W*0.9,H*0.9);
  c.fillStyle='#fff';if(t==='tekyon'){ok(c,W/2,H/2,W*0.62,'ileri');}
  else{c.beginPath();c.moveTo(W/2,H*0.14);c.lineTo(W*0.88,H*0.86);c.lineTo(W*0.12,H*0.86);c.closePath();c.fill();c.fillStyle=SIYAH;yaya(c,W*0.5,H*0.6,W*0.42);
   c.fillStyle=SIYAH;for(let i=0;i<4;i++)c.fillRect(W*(0.3+i*0.11),H*0.79,W*0.06,H*0.04);}}
 else if(t==='sokak'){c.fillStyle=LAC;c.fillRect(0,0,W,H);c.strokeStyle=KEMIK;c.lineWidth=H*0.05;const m=H*0.12;c.beginPath();c.roundRect?c.roundRect(m,m,W-2*m,H-2*m,H*0.12):c.rect(m,m,W-2*m,H-2*m);c.stroke();
  c.fillStyle=KEMIK;sigdir(c,l.ad,W*0.86,H*0.5,FD);c.fillText(l.ad,W/2,H*0.53);}
 else if(t==='pano'){const rh=H/l.satir.length;c.fillStyle='#d9dde2';c.fillRect(0,0,W,H);
  l.satir.forEach((r,i)=>{const y=i*rh,bg=r.k==='tur'?KAHVE:MAVI;c.fillStyle=bg;c.fillRect(W*0.012,y+H*0.012,W*0.976,rh-H*0.024);
   c.strokeStyle='#fff';c.lineWidth=rh*0.035;c.strokeRect(W*0.03,y+rh*0.1,W*0.94,rh*0.8);c.fillStyle='#fff';
   const okx=r.y==='sag'?W-rh*0.55:rh*0.55;ok(c,okx,y+rh/2,rh*0.52,r.y);
   let x0=r.y==='sag'?rh*0.3:rh*1.05,x1=r.y==='sag'?W-rh*1.05:W-rh*0.3;
   if(r.k==='tur'&&TUR.complete&&TUR.naturalWidth){const cw=TUR.naturalWidth/4,ch=TUR.naturalHeight/2,ix=r.p%4,iy=(r.p/4)|0,ph=rh*0.62,pw=ph*cw/ch;
    c.drawImage(TUR,ix*cw,iy*ch,cw,ch,x0,y+rh*0.19,pw,ph);x0+=pw+rh*0.12;}
   const km=r.km>=1000?(r.km/1000).toFixed(1).replace('.',',')+' km':Math.round(r.km/50)*50+' m';
   c.textAlign='right';c.font=`700 ${rh*0.3}px ${FB}`;c.fillText(km,x1,y+rh*0.53);const kw=c.measureText(km).width+rh*0.25;
   c.textAlign='left';sigdir(c,r.n,x1-x0-kw,rh*0.5,FD);c.fillText(r.n,x0,y+rh*0.54);});}
 c.restore();}
// pano boyutu (m): satır başına 0,55 m; genişlik metne göre 2,4–4,4 m
const ol=document.createElement('canvas').getContext('2d');
function panoBoyut(l){if(l.bw)return;ol.font=`800 50px ${FD}`;let w=0;for(const r of l.satir)w=Math.max(w,ol.measureText(r.n).width+(r.k==='tur'?70:0));
 l.bh=0.08+l.satir.length*0.55;l.bw=clamp(1.2+w/50*0.32,2.4,4.4);}

// ---------------------------------------------------------------- 3D: döşeme başına birleşik geometri + atlas
const OL=1.35,MODEL={dur:'sekizgen',girilmez:'daire',hiz:'daire',yolver:'ucgen',tramvay:'ucgen',yaya:'kare',tekyon:'kare',sokak:'sokak',pano:'pano'};
const PXM={dur:180,girilmez:180,hiz:180,yolver:170,tramvay:170,yaya:180,tekyon:180,sokak:330,pano:140}; // piksel / metre
const BOY={sekizgen:[0.74,0.74],daire:[0.68,0.68],ucgen:[0.9,0.78],kare:[0.6,0.6],sokak:[0.78,0.24]};
const T3=new Map();let metalMat=null,sonT=0;
function atlasYap(list){const AW=1024;let x=0,y=0,rowH=0;const yer=[];
 for(const l of list){const m=MODEL[l.t];let w,h;if(m==='pano'){panoBoyut(l);w=Math.round(l.bw*PXM.pano);h=Math.round(l.bh*PXM.pano);}else{const b=BOY[m];w=Math.round(b[0]*PXM[l.t]);h=Math.round(b[1]*PXM[l.t]);}
  if(x+w>AW){x=0;y+=rowH+2;rowH=0;}yer.push([x,y,w,h]);x+=w+2;rowH=Math.max(rowH,h);}
 const AH=Math.min(2048,1<<Math.ceil(Math.log2(Math.max(64,y+rowH))));const cv=document.createElement('canvas');cv.width=AW;cv.height=AH;const c=cv.getContext('2d');
 list.forEach((l,i)=>{const[x,y,w,h]=yer[i];if(y+h>AH)return;c.save();c.translate(x,y);cizYuz(c,l,w,h);c.restore();});
 return{cv,yer,AW,AH};}
function tasi(arr,grp,M,uvr,A){ // grp: {p,n,uv?}; M: {x,y,z,ps,pc,sx,sy,sz,rz}
 const p=grp.p,nn=grp.n,uv=grp.uv,cr=Math.cos(M.rz||0),sr=Math.sin(M.rz||0);
 for(let i=0,k=0;i<p.length;i+=3,k+=2){let lx=p[i]*M.sx,ly=p[i+1]*M.sy,lz=p[i+2]*M.sz;let nx=nn[i],ny=nn[i+1],nz=nn[i+2];
  if(M.rz){const a=lx*cr-ly*sr,b=lx*sr+ly*cr;lx=a;ly=b;const c=nx*cr-ny*sr,d=nx*sr+ny*cr;nx=c;ny=d;}
  arr.P.push(M.x+lx*M.pc+lz*M.ps,M.z+ly,M.y-lx*M.ps+lz*M.pc);arr.N.push(nx*M.pc+nz*M.ps,ny,-nx*M.ps+nz*M.pc);
  if(arr.U){if(uvr){const[x,y,w,h]=uvr;const u=uv[k],v=uv[k+1];arr.U.push((x+u*w)/A.AW,1-(y+h)/A.AH+v*h/A.AH);}else arr.U.push(0,0);}}}
function doseme3(k){const list=GR.get(k);if(!list||!MOD)return null;
 const A=atlasYap(list),Y={P:[],N:[],U:[]},Mt={P:[],N:[]};
 list.forEach((l,i)=>{if(l.gizle)return;const h=hAt(l.x,l.y),ps=-l.dx,pc=-l.dy;  // ön yüz yaklaşan sürücüye bakar
  const yy=-l.dy,yc=l.dx;                                     // sokak tabelası yola paralel (iki yüzlü)
  const m=MOD[MODEL[l.t]];if(!m)return;
  if(l.t==='pano'){const sx=l.bw,sy=l.bh,zc=h+2.5+sy/2;
   tasi(Y,m.yuz,{x:l.x,y:l.y,z:zc,ps,pc,sx,sy,sz:1},A.yer[i],A);tasi(Mt,m.metal,{x:l.x,y:l.y,z:zc,ps,pc,sx,sy,sz:1});
   for(const s of[-1,1]){const ox=s*(sx/2-0.35),bx=l.x+ox*pc,by=l.y-ox*ps;const bz=-0.09;
    tasi(Mt,MOD.direk_uzun.metal,{x:bx+bz*ps,y:by+bz*pc,z:h,ps,pc,sx:1,sy:(2.5+sy)/4.4,sz:1});}
   for(const zz of[zc-sy*0.3,zc+sy*0.3])tasi(Mt,MOD.kiris.metal,{x:l.x-0.05*ps,y:l.y-0.05*pc,z:zz,ps,pc,sx:sx-0.2,sy:1,sz:1});
   return;}
  const zc=h+(l.t==='sokak'?2.75:2.3),S=l.t==='sokak'?1.25:OL,rz=l.t==='yolver'?Math.PI:0;
  const iki=l.t==='sokak'?[[yy,yc],[-yy,-yc]]:[[ps,pc]];
  for(const[a,b]of iki)tasi(Y,m.yuz,{x:l.x+a*0.013,y:l.y+b*0.013,z:zc,ps:a,pc:b,sx:S,sy:S,sz:1,rz},A.yer[i],A),tasi(Mt,m.metal,{x:l.x+a*0.013,y:l.y+b*0.013,z:zc,ps:a,pc:b,sx:S,sy:S,sz:1,rz});
  const bz=l.t==='sokak'?0:-0.075;tasi(Mt,MOD.direk.metal,{x:l.x+bz*ps,y:l.y+bz*pc,z:h,ps,pc,sx:1,sy:l.t==='sokak'?1.03:1,sz:1});});
 const grp=new THREE.Group();
 const geo=(o,uv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.N,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(o.U,2));g.computeBoundingSphere();return g;};
 if(Y.P.length){const tex=new THREE.CanvasTexture(A.cv);tex.anisotropy=Math.min(8,R3.maxAniso||4);
  const mat=new THREE.MeshLambertMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:0});const me=new THREE.Mesh(geo(Y,true),mat);me.castShadow=true;me.userData.yuz=true;grp.add(me);}
 if(Mt.P.length){metalMat=metalMat||new THREE.MeshLambertMaterial({color:0x8d949b});const me=new THREE.Mesh(geo(Mt),metalMat);me.castShadow=true;grp.add(me);}
 R3.scene.add(grp);return grp;}
function birak(k){const g=T3.get(k);if(g){R3.scene.remove(g);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.userData.yuz){o.material.map.dispose();o.material.dispose();}}});}T3.delete(k);}
function guncel3(){if(!HAZIR||!MOD||typeof R3==='undefined'||!R3)return;const now=performance.now();if(now-sonT<350)return;sonT=now;
 const c=R3.camera.position,RAD=420;let butce=2;
 for(const k of GR.keys()){const i=k%TW,j=(k/TW)|0,d=Math.hypot(i*TS+TS/2-c.x,j*TS+TS/2-c.z);
  if(d<RAD){if(!T3.has(k)&&butce-->0)T3.set(k,doseme3(k));}else if(d>RAD+200&&T3.has(k))birak(k);}
 // gece: levha yüzleri farlarla parlıyormuş gibi hafif ışır (retroreflektif)
 for(const g of T3.values())if(g)for(const o of g.children)if(o.userData.yuz)o.material.emissiveIntensity=DARK*0.55;}
HOOK.sync3.push(guncel3);

// ---------------------------------------------------------------- 2D: direk + hep okunur küçük levha
const K2=new Map();
function resim2(l){let r=K2.get(l);if(r)return r;const m=MODEL[l.t];let w,h;if(m==='pano'){panoBoyut(l);w=Math.round(l.bw*60);h=Math.round(l.bh*60);}else{const b=BOY[m];w=Math.round(b[0]*90);h=Math.round(b[1]*90);}
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
 // biçim maskesi: daire, sekizgen, üçgen
 c.save();c.beginPath();if(m==='daire')c.arc(w/2,h/2,w/2,0,TAU2);else if(m==='sekizgen'){const r=w/2/Math.cos(Math.PI/8);for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;c[i?'lineTo':'moveTo'](w/2+r*Math.cos(a),h/2+r*Math.sin(a));}}
 else if(m==='ucgen'){c.moveTo(w/2,0);c.lineTo(w,h);c.lineTo(0,h);}else c.rect(0,0,w,h);c.clip();cizYuz(c,l,w,h);c.restore();
 if(l.t==='yolver'){const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.translate(w,h);x.rotate(Math.PI);x.drawImage(cv,0,0);r=t;}else r=cv;
 if(K2.size>600)K2.delete(K2.keys().next().value);K2.set(l,r);return r;}
function ciz2(l){if(SC<5.5)return;const H_=l.t==='pano'?2.5+l.bh:l.t==='sokak'?2.9:2.7,f=pf(H_),tx=CX+(l.x-CX)*f,ty=CY+(l.y-CY)*f;
 g.strokeStyle='rgba(70,76,82,0.95)';g.lineWidth=0.12;g.beginPath();g.moveTo(l.x,l.y);g.lineTo(tx,ty);g.stroke();
 const im=resim2(l),s=l.t==='pano'?l.bw*0.55:l.t==='sokak'?1.6:1.15,w=s,h=s*im.height/im.width;
 g.save();g.translate(tx,ty);g.rotate(Math.PI/2+VROT);g.shadowColor='rgba(0,0,0,0.35)';g.shadowBlur=3;g.drawImage(im,-w/2,-h,w,h);g.restore();}
HOOK.dyn.push(dyn=>{if(!HAZIR||SC<5.5)return;const ra=-Math.PI/2-VROT,ca=Math.abs(Math.cos(ra)),sa=Math.abs(Math.sin(ra)),hw=(W/2*ca+H/2*sa)/SC,hh=(W/2*sa+H/2*ca)/SC;
 const i0=clamp(Math.floor((VX-hw)/TS),0,TW-1),i1=clamp(Math.floor((VX+hw)/TS),0,TW-1),j0=clamp(Math.floor((VY-hh)/TS),0,THh-1),j1=clamp(Math.floor((VY+hh)/TS),0,THh-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const L=GR.get(j*TW+i);if(L)for(const l of L)if(!l.gizle)dyn(l.x,l.y,3,ciz2,l);}});

// dünya hazır olunca kur (init() bu dosyadan sonra çalışabilir)
const bekle=setInterval(()=>{if(typeof EDGES==='undefined'||!EDGES.length||typeof NADJ==='undefined'||!NADJ.length||!LANDMARKS.length||!SGRID)return;clearInterval(bekle);
 const t0=performance.now();try{kur();}catch(e){console.error('levhalar kurulamadı',e);}console.info('levha yerleşimi',Math.round(performance.now()-t0),'ms');},250);
})();
