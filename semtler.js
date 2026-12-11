'use strict';
// =============================================================== semtler: İstanbul'u İstanbul yapan proplar ve anıtlar
// Modeller Blender'da kurulur (tools/blender/istanbul.py → assets/istanbul.json, atlas assets/istanbul.jpg) ve donati.js'in
// örnekli çizimiyle (tür başına tek InstancedMesh, yalnız oyuncunun çevresi) sahneye girer. Bu dosya yalnız *nereye ne konacağını*
// söyler; araştırma, model listesi ve kaynaklar docs/istanbul-proplari.md'de.
//  · ANIT: eşsiz anıtlar gerçek yerlerinde (OSM koordinatı): Dikilitaş, Örme Dikilitaş, Yılanlı Sütun, Alman Çeşmesi,
//    Çemberlitaş, Beyazıt Kulesi, üniversite kapısı, III. Ahmet çeşmeleri, saat kulesi, Boğa, Kartal… Yerlerindeki kaba
//    OSM kutuları gizlenir (r.gizli), çarpışmaları modelin kendi parçalarıyla yenilenir.
//  · BOLGE: semt karakterleri (çarşı, turistik, eski mahalle, gece hayatı, modern, balık pazarı, Boğaz köyü…). Kurallar
//    yol sınıfına ve semte bakar: çarşı sokağına tezgâh ve flama, eski mahalleye çamaşır ipi ve kahvehane masası,
//    meyhane sokağına ampul dizisi, kıyıya oltacı, baba, can simidi, sandal ve kayalar, cami çevresine şadırvan ve hazire.
//  · her yerde: bayrak, İETT ve dolmuş tabelası, taksi durağı, yangın musluğu, ATM, kedi, köpek, martı, tüp, kasa…
//  · cephe: balkona asılı bayrak, pencere önü sardunya, kapı üstü nazar boncuğu (donati.js cephe kancası).
//  · TABELA: modellerdeki yazılı yüzlerin (TAKSİ, İETT, BALIK EKMEK…) dokusu burada tuvale çizilir; sırası
//    tools/blender/ist_ortak.py'deki T_* sabitleriyle aynıdır.
(()=>{
const D=window.MAPDATA;if(!D||!window.DONATI||typeof THREE==='undefined')return;
const DN=DONATI,hs=DN.hs,TAU_=Math.PI*2;

// ---------------------------------------------------------------- tabela atlası (4×4; o: yüzün en/boy oranı)
const F='"Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif';
function yaz(x,m,cx,cy,maxW,px,renk,agir){x.fillStyle=renk;x.textAlign='center';x.textBaseline='middle';x.font=`${agir||800} ${px}px ${F}`;
 const w=x.measureText(m).width;if(w>maxW){px*=maxW/w;x.font=`${agir||800} ${px}px ${F}`;}x.fillText(m,cx,cy+px*0.05);}
const cerceve=(x,W,k,renk)=>{x.strokeStyle=renk;x.lineWidth=k;x.strokeRect(k/2+2,k/2+2,W-k-4,100-k-4);};
const TABELA=[
 {o:3.8,ciz(x,W){x.fillStyle='#f7c600';x.fillRect(0,0,W,100);cerceve(x,W,6,'#111');yaz(x,'TAKSİ',W/2,50,W-50,74,'#111',900);}},
 {o:0.74,ciz(x,W){x.fillStyle='#fff';x.fillRect(0,0,W,100);x.fillStyle='#d5001c';x.fillRect(0,0,W,34);yaz(x,'İETT',W/2,17,W-12,26,'#fff',900);
   x.fillStyle='#0a57a4';x.beginPath();x.roundRect(W/2-22,42,44,26,5);x.fill();x.fillStyle='#fff';x.fillRect(W/2-17,46,34,9);x.fillStyle='#111';x.beginPath();x.arc(W/2-12,69,4,0,TAU_);x.arc(W/2+12,69,4,0,TAU_);x.fill();
   yaz(x,'DURAK',W/2,86,W-10,17,'#d5001c',900);}},
 {o:1,ciz(x,W){x.fillStyle='#f7c600';x.fillRect(0,0,W,100);cerceve(x,W,5,'#0a2a6b');x.fillStyle='#0a2a6b';x.beginPath();x.arc(50,38,26,0,TAU_);x.fill();yaz(x,'D',50,38,40,40,'#f7c600',900);yaz(x,'DOLMUŞ',50,82,84,22,'#0a2a6b',900);}},
 {o:1,ciz(x,W){x.fillStyle='#e30a17';x.fillRect(0,0,W,100);x.fillStyle='#fff';x.beginPath();x.roundRect(10,8,80,62,10);x.fill();yaz(x,'M',50,40,70,62,'#e30a17',900);yaz(x,'METRO',50,85,84,20,'#fff',900);}},
 {o:1,ciz(x,W){x.fillStyle='#16255a';x.fillRect(0,0,W,100);x.strokeStyle='#4fc3f7';x.lineWidth=5;for(let k=0;k<3;k++){x.beginPath();for(let i=0;i<=20;i++){const px=12+i*3.8,py=30+k*13+Math.sin(i*0.9)*4;i?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
   yaz(x,'MARMARAY',50,82,86,21,'#fff',900);}},
 {o:6.8,ciz(x,W){x.fillStyle='#8f1013';x.fillRect(0,0,W,100);cerceve(x,W,7,'#e7b93c');yaz(x,'TARİHİ EMİNÖNÜ BALIK EKMEK',W/2,50,W-60,62,'#f3cf5b',900);}},
 {o:3,ciz(x,W){x.fillStyle='#fff';x.fillRect(0,0,W,100);cerceve(x,W,6,'#c8102e');yaz(x,'ÇAY · SİMİT',W/2,50,W-40,62,'#c8102e',900);}},
 {o:3.2,ciz(x,W){x.fillStyle='#fff3d6';x.fillRect(0,0,W,100);cerceve(x,W,6,'#b3140f');yaz(x,'MISIR · KESTANE',W/2,50,W-40,60,'#b3140f',900);}},
 {o:1,ciz(x,W){x.fillStyle='#0a57a4';x.fillRect(0,0,W,100);yaz(x,'P',50,38,70,70,'#fff',900);x.fillStyle='#f7c600';x.fillRect(0,72,W,28);yaz(x,'OTOPARK',50,86,88,20,'#0a2a6b',900);}},
 {o:1.4,ciz(x,W){x.fillStyle='#ffcb05';x.fillRect(0,0,W,100);yaz(x,'PTT',W/2,50,W-24,66,'#0a57a4',900);}},
 {o:3.4,ciz(x,W){x.fillStyle='#0d2f6e';x.fillRect(0,0,W,100);cerceve(x,W,5,'#fff');yaz(x,'POLİS',W/2,50,W-60,70,'#fff',900);}},
 {o:2.4,ciz(x,W){x.fillStyle='#0a57a4';x.fillRect(0,0,W,100);yaz(x,'BİLETMATİK',W/2,50,W-24,54,'#fff',900);}},
 {o:5.45,ciz(x,W){x.fillStyle='#f7c600';x.fillRect(0,0,W,100);cerceve(x,W,7,'#c8102e');yaz(x,'KUMPİR · WAFFLE',W/2,50,W-60,66,'#c8102e',900);}},
 {o:2.9,ciz(x,W){x.fillStyle='#fff';x.fillRect(0,0,W,100);cerceve(x,W,6,'#0a2a6b');yaz(x,'MİDYE DOLMA',W/2,50,W-30,54,'#0a2a6b',900);}},
 {o:6.5,ciz(x,W){x.fillStyle='#fff';x.fillRect(0,0,W,100);x.fillStyle='#0a2a6b';x.fillRect(0,84,W,16);yaz(x,'VAPUR İSKELESİ',W/2,44,W-70,68,'#0a2a6b',900);}},
 {o:3.4,ciz(x,W){x.fillStyle='#0b5e8e';x.fillRect(0,0,W,100);yaz(x,'ATM',W/2,50,W-60,72,'#fff',900);}}];
function tabelaDoku(renderer){const mob=typeof isTouch!=='undefined'&&isTouch,CW=mob?256:512,CH=mob?128:256,c=document.createElement('canvas');c.width=CW*4;c.height=CH*4;
 const x=c.getContext('2d');if(!x.roundRect)x.roundRect=function(a,b,w,h){this.rect(a,b,w,h);};
 TABELA.forEach((t,i)=>{x.save();x.translate((i%4)*CW,((i/4)|0)*CH);x.beginPath();x.rect(0,0,CW,CH);x.clip();x.scale(CW/(t.o*100),CH/100);try{t.ciz(x,t.o*100);}catch(e){}x.restore();});
 const tx=new THREE.CanvasTexture(c);tx.encoding=renderer.outputEncoding;tx.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tx;}

// ---------------------------------------------------------------- semt karakterleri
const CARSI=1,TURIST=2,ESKI=4,GECE=8,MODERN=16,BALIK=32,BOGAZ=64,KAFE=128,BAHARAT=256,HALI=512,NARGILE=1024,PALMIYE=2048;
// [ad, enlem, boylam, yarıçap (m), karakter]
const BOLGE=[
 ['Eminönü-Tahtakale',41.0165,28.9690,380,CARSI|BAHARAT|BALIK],['Mahmutpaşa',41.0128,28.9705,230,CARSI],['Kapalıçarşı',41.0107,28.9680,300,CARSI|HALI|TURIST],
 ['Sultanahmet',41.0062,28.9772,430,TURIST|HALI|KAFE],['Sirkeci',41.0138,28.9768,230,KAFE|TURIST],['Kumkapı',41.0042,28.9642,210,GECE|BALIK],
 ['Fener-Balat',41.0312,28.9482,520,ESKI|KAFE],['Ayvansaray',41.0372,28.9438,300,ESKI],['Zeyrek',41.0200,28.9565,330,ESKI],['Çarşamba',41.0250,28.9440,360,ESKI],
 ['Samatya',40.9990,28.9345,380,ESKI|BALIK],['Kocamustafapaşa',41.0030,28.9290,360,ESKI],['Süleymaniye',41.0165,28.9625,260,ESKI],
 ['Galata',41.0258,28.9740,260,TURIST|KAFE|HALI],['Karaköy',41.0232,28.9778,230,KAFE|BALIK|GECE],['İstiklal',41.0325,28.9768,330,GECE|KAFE],['Asmalımescit',41.0297,28.9745,170,GECE],
 ['Nevizade',41.0348,28.9778,150,GECE|BALIK],['Cihangir',41.0318,28.9835,300,KAFE|MODERN],['Taksim',41.0370,28.9852,220,TURIST],['Tophane',41.0270,28.9822,190,NARGILE|KAFE],
 ['Kasımpaşa',41.0332,28.9662,360,ESKI],['Beşiktaş Çarşı',41.0432,29.0055,270,CARSI|BALIK|GECE|PALMIYE],['Ortaköy',41.0475,29.0258,230,TURIST|BOGAZ|KAFE],
 ['Nişantaşı',41.0510,28.9930,520,MODERN|KAFE],['Üsküdar',41.0262,29.0162,380,CARSI|BALIK],['Kuzguncuk',41.0365,29.0302,300,ESKI|BOGAZ|KAFE],
 ['Beylerbeyi',41.0445,29.0442,280,BOGAZ|ESKI],['Çengelköy',41.0505,29.0522,260,BOGAZ|KAFE],['Kadıköy Çarşı',40.9905,29.0252,330,CARSI|BALIK|GECE|PALMIYE],
 ['Kadıköy Barlar',40.9880,29.0292,230,GECE|KAFE],['Moda',40.9830,29.0272,480,MODERN|KAFE|PALMIYE],['Yeldeğirmeni',40.9952,29.0272,280,ESKI|KAFE],
 ['Yenikapı',41.0010,28.9530,330,PALMIYE],['Salacak',41.0205,29.0090,260,BOGAZ|KAFE]].map(b=>{const p=P(b[1],b[2]);return{ad:b[0],x:p[0],y:p[1],r:b[3],k:b[4]};});
const SC=new Map();
function semt(x,y){const k=((x/48)|0)*4096+((y/48)|0);let v=SC.get(k);if(v!==undefined)return v;v=0;for(const b of BOLGE){const dx=x-b.x,dy=y-b.y;if(dx*dx+dy*dy<b.r*b.r)v|=b.k;}SC.set(k,v);return v;}

// ---------------------------------------------------------------- anıtlar: [model, enlem, boylam, {s ölçek, bak:[enlem,boylam] önünün baktığı yer, giz: eski kaydı gizle, hiza: kaydın kenarına hizala}]
const ANIT=[
 ['dikilitas',41.00593,28.97540,{bak:[41.00541,28.97484],giz:14}],['yilanli_sutun',41.00566,28.97511,{giz:14}],['orme_dikilitas',41.00541,28.97484,{bak:[41.00593,28.97540],giz:14}],
 ['alman_cesmesi',41.00711,28.97668,{bak:[41.00593,28.97540],giz:16}],['milyon_tasi',41.00807,28.97802,{}],['cemberlitas',41.00855,28.97128,{giz:20}],
 ['meydan_cesmesi',41.00825,28.98126,{giz:30,hiza:1}],['meydan_cesmesi',41.02682,29.01535,{s:0.73,giz:24,hiza:1}],['meydan_cesmesi',41.02675,28.98127,{s:0.8,giz:24,hiza:1}],
 ['beyazit_kulesi',41.01279,28.96490,{giz:22}],['iu_kapisi',41.01099,28.96423,{bak:[41.01040,28.96450]}],['kiztasi',41.01544,28.95028,{}],['gotlar_sutunu',41.01464,28.98568,{}],
 ['hava_sehitleri',41.01607,28.95263,{}],['dolmabahce_saat_kulesi',41.03766,28.99636,{giz:22,hiza:1}],['deniz_feneri',41.00631,28.98546,{}],['deniz_feneri',40.99256,29.01492,{s:0.42}],
 ['boga',40.99049,29.02921,{bak:[40.99090,29.02860]}],['kartal',41.04355,29.00420,{}],['barbaros_aniti',41.04158,29.00636,{bak:[41.04050,29.00720]}],
 ['ataturk_aniti',41.01626,28.98613,{bak:[41.01630,28.98760]}],
 ['nisan_tasi',41.05173,28.99152,{}],['nisan_tasi',41.05060,28.99340,{}],['nisan_tasi',41.05290,28.99010,{}]];
// vapur iskeleleri (OSM), metro ve Marmaray istasyon girişleri (yaklaşık)
const ISKELE=[[41.02143,28.97673],[41.01744,28.97507],[41.04004,29.00558],[41.03300,28.99401],[41.02771,29.01515],[41.04497,29.04462],[41.03687,29.02977],[41.04727,29.02563],[41.03095,28.95262],[41.03482,28.94921],[40.99285,29.02299],[40.99162,29.02168],[40.97899,29.02510]];
const METRO=[[41.0052,28.9508],[41.0124,28.9593],[41.0229,28.9664],[41.0284,28.9739],[41.0370,28.9857],[41.0531,28.9874],[41.0117,28.9483],[41.0177,28.9389],[40.9906,29.0222],[41.0003,29.0301],[41.0256,29.0149]];
const MARMARAY=[[41.0150,28.9770],[41.0048,28.9517],[41.0258,29.0143],[41.0000,29.0302],[40.9924,28.9180]];

// ---------------------------------------------------------------- yardımcılar
const sudur=(x,y)=>x>6&&y>6&&x<WX-6&&y<WY-6&&!(mb(x,y)&1)&&hAt(x,y)<0.3;
const carp=(x,y,r)=>{const p=pushCircle(x,y,r||0.3);return !!(p[0]||p[1]);};
const RENK={kedi:[[1,1,1],[1,0.72,0.42],[0.45,0.45,0.48],[0.16,0.16,0.17],[0.85,0.7,0.5],[1,0.95,0.85]],
 semsiye:[[1,1,1],[0.95,0.35,0.3],[0.4,0.62,0.85],[1,0.85,0.4],[0.5,0.75,0.55]],sandal:[[1,1,1],[0.5,0.78,0.95],[0.95,0.45,0.38],[1,0.9,0.5],[0.55,0.85,0.65]]};
let SAY=0;
// modeli koy; çarpışmasını modelin kendi bilgisinden (kol / cap / kutu) kur
function koy(t,x,y,a,o){const j=DN.MOD[t];if(!j)return null;o=o||{};const R=RENK[t];if(R&&!o.renk)o.renk=R[(hs(x,y,41)*R.length)|0];
 const p=DN.ekle(t,x,y,a,o),s=o.s||1,ca=Math.cos(a),sa=Math.sin(a);SAY++;
 if(o.kolsuz)return p;
 if(j.kol)for(const k of j.kol){const wx=x+s*(k[0]*ca-k[1]*sa),wy=y+s*(-k[0]*sa-k[1]*ca);if(k.length===3)DN.cember(wx,wy,k[2]*s);else DN.kutuC(wx,wy,-a,k[2]*s,k[3]*s);}
 else if(j.cap)DN.cember(x,y,j.cap*s);else if(j.kutu)DN.kutuC(x,y,-a,j.kutu[0]*s,j.kutu[1]*s);
 return p;}
// yakındaki boş nokta (araç yolu dışında, çarpışmasız)
function yer(x,y,r,uz){if(DN.bosYer(x,y,r))return[x,y];for(let d=2;d<=(uz||30);d+=2)for(let k=0;k<12;k++){const a=k/12*TAU_+d,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(DN.bosYer(px,py,r))return[px,py];}return null;}
// en yakın suyun yönü (birim vektör ve uzaklık)
function suYonu(x,y,uz){for(let d=2;d<=(uz||40);d+=2)for(let k=0;k<16;k++){const a=k/16*TAU_,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(sudur(px,py))return[Math.cos(a),Math.sin(a),d];}return null;}
const yonA=(dx,dy)=>Math.atan2(dx,dy);          // modelin önü (dx,dy)'ye baksın
const enA=(tx,ty)=>Math.atan2(-ty,tx);           // modelin eni (yerel X) (tx,ty) doğrultusunda olsun

// ---------------------------------------------------------------- eski OSM kayıtlarını gizle (harita kurulmadan, 3D döşemeler oluşmadan önce)
function kolSil(r){const ait=c=>r.parts.some(p=>{if(p.nc)return false;
  if(c.k===0)return(p.t==='cyl'||p.t==='cone'||p.t==='tree')&&!p.z0&&p.x===c.x&&p.y===c.y;
  if(c.k===1)return!!p.ob&&p.ob.cx===c.cx&&p.ob.cy===c.cy&&p.ob.hl===c.hl;
  return p.t==='box'&&!!p.c&&p.c.length===c.n&&p.c[0][0]===c.f[0]&&p.c[0][1]===c.f[1];});
 const i0=clamp((r.x0/CGC)|0,0,CGW-1),i1=clamp((r.x1/CGC)|0,0,CGW-1),j0=clamp((r.y0/CGC)|0,0,CGH-1),j1=clamp((r.y1/CGC)|0,0,CGH-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*CGW+i;CGRID[k]=CGRID[k].filter(c=>!ait(c));}}
let GIZLENDI=false;
function gizle(){if(GIZLENDI||typeof STATIC==='undefined'||!STATIC.length)return;GIZLENDI=true;
 const H=ANIT.filter(a=>a[3].giz).map(a=>{const p=P(a[1],a[2]);return{a,x:p[0],y:p[1],m:a[3].giz*2};});
 for(const r of STATIC){if(r.gizli)continue;for(const h of H){if(h.x<r.x0-1.5||h.x>r.x1+1.5||h.y<r.y0-1.5||h.y>r.y1+1.5||r.x1-r.x0>h.m||r.y1-r.y0>h.m)continue;
   if(r.parts.every(p=>p.t==='tree'||p.t==='bush'))continue;
   // hizalama: kutunun en uzun kenarı modelin enine gelsin
   if(h.a[3].hiza&&h.a[3].aci===undefined){const b=r.parts.find(p=>p.t==='box'&&p.c&&p.c.length>=4);if(b){let en=0;for(let i=0;i<b.c.length;i++){const u=b.c[i],v=b.c[(i+1)%b.c.length],L=Math.hypot(v[0]-u[0],v[1]-u[1]);if(L>en){en=L;h.a[3].aci=enA((v[0]-u[0])/L,(v[1]-u[1])/L);}}}}
   kolSil(r);r.gizli=1;for(const p of r.parts)p.gd=1;break;}}}
try{gizle();}catch(e){console.warn('semtler: gizleme',e);}
if(typeof buildMap==='function'){const bm=buildMap;window.buildMap=function(){const o=bm.apply(this,arguments);try{gizle();}catch(e){console.warn('semtler: gizleme',e);}return o;};}

// ---------------------------------------------------------------- yerleşim kuralları (donati.js yerleşimi bitince bir kez)
function anitlar(){for(const[t,la,lo,o]of ANIT){if(!DN.MOD[t])continue;let[x,y]=P(la,lo);const s=o.s||1;
  if(mb(x,y)&2||!(mb(x,y)&1)){const q=yer(x,y,1.2,40);if(!q)continue;[x,y]=q;}
  let a=o.aci!==undefined?o.aci:0;if(o.bak){const b=P(o.bak[0],o.bak[1]);a=yonA(b[0]-x,b[1]-y);}else if(o.aci===undefined)a=hs(x,y,40)*0.6-0.3;
  koy(t,x,y,a,s!==1?{s}:{});}}

function ip(t,Pt,s,h,ar){const q=at(Pt,s),nx=-q[3],ny=q[2];let dL=0,dR=0;
 for(let d=1.5;d<=8.5;d+=0.5){if(!dL&&carp(q[0]+nx*d,q[1]+ny*d)&&carp(q[0]+nx*(d+1.4),q[1]+ny*(d+1.4),0.6))dL=d;if(!dR&&carp(q[0]-nx*d,q[1]-ny*d)&&carp(q[0]-nx*(d+1.4),q[1]-ny*(d+1.4),0.6))dR=d;if(dL&&dR)break;}
 if(!dL||!dR||dL+dR<3.4)return false;const k=(dL-dR)/2,cx=q[0]+nx*k,cy=q[1]+ny*k;if(DN.yakin(t,cx,cy,ar))return false;
 DN.ekle(t,cx,cy,enA(nx,ny),{sx:(dL+dR+0.3)/5,dz:h});SAY++;return true;}

// yol kenarına: [model, olasılık, aynı türden en az aralık (m), boş yarıçap, kaldırım payı, gereken semt karakteri]
const ANA=[['yangin_muslugu',0.10,90,0.3,0.5],['atm',0.06,260,0.7,0.9],['ptt_kutusu',0.03,420,0.4,0.6],['dolmus_tabelasi',0.05,380,0.3,0.5],['taksi_duragi',0.05,520,1.4,1.6],
 ['ispark_kulubesi',0.04,450,1.0,1.3],['yeralti_cop',0.05,160,1.0,1.0],['biletmatik',0.03,420,0.6,0.8],['ciceklik',0.16,26,0.6,0.8,MODERN|TURIST|KAFE],['misir_arabasi',0.03,300,1.0,1.3,TURIST|CARSI|GECE],
 ['polis_bariyeri',0.03,240,1.3,0.9,TURIST],['cekcek',0.02,300,0.9,1.0],['kedi',0.05,40,0.3,0.6],['cicekci',0.02,500,1.4,1.6,MODERN|KAFE]];
const ARA=[['kedi',0.10,22,0.25,0.5],['kedi_evi',0.012,140,0.4,0.5],['tup_damacana',0.035,70,0.5,0.6],['kasa_yigini',0.05,40,0.5,0.6,ESKI|CARSI],['kahve_masasi',0.06,60,0.8,0.9,ESKI],
 ['cay_masasi',0.05,45,0.6,0.7,ESKI|CARSI|BOGAZ],['kopek',0.02,120,0.5,0.7],['cekcek',0.015,260,0.9,1.0],['el_arabasi',0.04,60,0.6,0.7,CARSI],['hamal_kufesi',0.03,80,0.4,0.5,CARSI],
 ['kafe_masasi',0.10,14,0.7,0.8,MODERN|KAFE|TURIST],['bar_masasi',0.10,10,0.55,0.7,GECE],['yangin_muslugu',0.03,110,0.3,0.5],['ciceklik',0.07,30,0.6,0.7,MODERN|KAFE|BOGAZ],
 ['nargile',0.06,30,0.5,0.7,NARGILE],['manav_tezgahi',0.03,120,1.3,1.2,ESKI|CARSI|BALIK],['boyaci_sandigi',0.02,200,0.5,0.7,CARSI|TURIST],['midye_tezgahi',0.03,120,0.5,0.7,GECE]];
function sec(T,r,z){let top=0;for(const k of T){if(k[5]&&!(z&k[5]))continue;top+=k[1];if(r<top)return k;}return null;}
function yollar(){EDGES.forEach((e,ei)=>{const Pt=e.P,L=Pt.len,c=e.c;if(L<14||c===0||c===7||c>6)return;const w=RW[c]/2,m=EMID[ei],z=semt(m[0],m[1]),T=c<=3?ANA:ARA,ad=c<=3?34:17;
  for(let s=ad*0.6,i=0;s<L-6;s+=ad,i++){const k=sec(T,hs(ei,i,21),z);if(!k)continue;const taraf=hs(ei,i,22)<0.5?1:-1,p=DN.kenar(Pt,s,taraf,w,k[4]);
   if(!p||!DN.bosYer(p.x,p.y,k[3])||DN.yakin(k[0],p.x,p.y,k[2]))continue;
   const t=k[0],a=t==='kedi'||t==='kopek'||t==='kasa_yigini'?hs(ei,i,23)*TAU_:p.a;koy(t,p.x,p.y,a);
   if(t==='kafe_masasi'&&hs(ei,i,24)<0.5){const ox=Math.cos(p.a)*1.1,oy=-Math.sin(p.a)*1.1;if(DN.bosYer(p.x+ox,p.y+oy,0.3))koy('semsiye',p.x+ox,p.y+oy,0);}}
  // dar sokaklarda evden eve gerilen ipler: eski mahallede çamaşır, meyhane sokağında ampul, çarşıda flama
  if(c>=4&&c<=6&&L>18&&(z&(ESKI|GECE|CARSI)))for(let s=9,i=0;s<L-6;s+=13,i++){const r=hs(ei,i,25);
   if((z&ESKI)&&r<0.5)ip('camasir_ipi',Pt,s,5.6+hs(ei,i,26)*2.4,16);else if((z&GECE)&&r<0.75)ip('isik_ipi',Pt,s,4.9,10);else if((z&CARSI)&&r<0.5)ip('bayrak_ipi',Pt,s,5.2,14);}});}

// yaya sokakları: çarşıda iki yanda tezgâh, meyhane sokağında masa ve ampul, turistik sokakta kafe masası
function tezgah(z,r){if(z&BAHARAT&&r<0.45)return'baharat_tezgahi';if(z&HALI)return r<0.3?'hali_aski':r<0.6?'lamba_standi':r<0.8?'bakir_tezgahi':'kasa_yigini';
 if(z&BALIK&&r<0.5)return'balik_tezgahi';return r<0.75?'manav_tezgahi':'kasa_yigini';}
function yayaYollari(){ROADS.forEach((r,ri)=>{if(!(r.c===8||r.c===10)||r.gd||!r.pts||r.pts.length<2)return;const Pt=mkPath(r.pts),L=Pt.len;if(L<12)return;
  const mi=at(Pt,L/2),z=semt(mi[0],mi[1]),w=RW[r.c]/2;if(!z)return;const K=(s,taraf,ek,rr)=>{const p=DN.kenar(Pt,s,taraf,w,ek);return p&&DN.bosYer(p.x,p.y,rr)?p:null;};
  if(r.c===8&&(z&CARSI))for(let s=6,i=0;s<L-4;s+=6.5,i++){if(hs(ri,i,27)<0.35)continue;const taraf=i%2?1:-1,t=tezgah(z,hs(ri,i,28)),p=K(s,taraf,-1.0,1.0);if(p&&!DN.yakin('tezgah',p.x,p.y,5))koy(t,p.x,p.y,p.a);}
  else if(r.c===8&&(z&GECE))for(let s=4,i=0;s<L-3;s+=3.6,i++){if(hs(ri,i,27)<0.3)continue;const taraf=i%2?1:-1,p=K(s,taraf,-0.9,0.55);if(p&&!DN.yakin('masa',p.x,p.y,2.6))koy(hs(ri,i,28)<0.6?'bar_masasi':'kafe_masasi',p.x,p.y,p.a);}
  else if(r.c===8&&(z&(KAFE|TURIST|MODERN)))for(let s=7,i=0;s<L-4;s+=7.5,i++){const h=hs(ri,i,27);if(h<0.45)continue;const taraf=i%2?1:-1,p=K(s,taraf,-0.9,0.7);if(!p||DN.yakin('masa',p.x,p.y,4))continue;
   if(h>0.93&&(z&HALI))koy(hs(ri,i,28)<0.5?'hali_aski':'lamba_standi',p.x,p.y,p.a);else if(h>0.88)koy('ciceklik',p.x,p.y,0);else{koy('kafe_masasi',p.x,p.y,p.a);if(h>0.7){const ox=Math.cos(p.a)*1.1,oy=-Math.sin(p.a)*1.1;if(DN.bosYer(p.x+ox,p.y+oy,0.3))koy('semsiye',p.x+ox,p.y+oy,0);}}}
  else if(z&(ESKI|BOGAZ))for(let s=8,i=0;s<L-4;s+=14,i++){const h=hs(ri,i,27);if(h<0.5)continue;const p=K(s,i%2?1:-1,-0.7,0.6);if(p&&!DN.yakin('masa',p.x,p.y,8))koy(h<0.75?'cay_masasi':h<0.9?'kedi':'ciceklik',p.x,p.y,hs(ri,i,29)*TAU_);}
  for(let s=7,i=0;s<L-5;s+=12,i++){const h=hs(ri,i,30);if((z&GECE)&&h<0.8)ip('isik_ipi',Pt,s,4.7,9);else if((z&CARSI)&&h<0.6)ip('bayrak_ipi',Pt,s,5.0,12);else if((z&ESKI)&&h<0.5)ip('camasir_ipi',Pt,s,5.6+h*3,15);}});}

// meydanlar: bayrak direği, büst, lale tarhı, seyyar satıcılar, ulu çınar
function meydanlar(){if(!D.plaza)return;D.plaza.forEach((pz,pi)=>{const[pts]=dec(pz,0),n=pts.length;if(n<3)return;const b=bbox(pts),alan=(b[2]-b[0])*(b[3]-b[1]);if(alan<150||alan>400000)return;
  const[cx,cy]=centroid(pts),z=semt(cx,cy),R=Math.min(60,Math.sqrt(alan)/2),h=k=>hs(pi,k,31);
  const N=(t,r0,r1,rr,k,a)=>{const q=DN.bosNokta(cx,cy,r0,r1,rr,pi*7+k);if(!q||!pip(q[0],q[1],pts))return null;return koy(t,q[0],q[1],a===undefined?h(k+50)*TAU_:a);};
  if(alan>700&&h(1)<0.7)N('bayrak_diregi',R*0.3,R*0.8,0.5,1);
  if(alan>350&&alan<9000&&h(2)<0.16)N('ataturk_bustu',1,R*0.5,1.2,2);
  const lale=(z&(TURIST|MODERN))?3:h(3)<0.35?1:0;for(let i=0;i<lale;i++)N('lale_tarhi',R*0.3,R*0.9,1.6,10+i);
  if((z&(CARSI|TURIST))&&h(4)<0.6)N('boyaci_sandigi',2,R,0.7,4);
  if(h(5)<((z&(TURIST|CARSI|GECE))?0.7:0.25))N('misir_arabasi',3,R,1.1,5);
  if((z&TURIST)&&h(6)<0.6)N('dondurmaci',3,R,1.3,6);
  if(h(7)<0.2)N('salep_gugumu',3,R,0.7,7);
  if((z&(MODERN|KAFE|TURIST))&&h(8)<0.35)N('cicekci',3,R,1.5,8);
  if((z&(BOGAZ|ESKI))&&alan>250&&h(9)<0.7)N('cinar_seki',1,R*0.6,2.5,9);
  if((z&GECE)&&h(14)<0.6)N('midye_tezgahi',2,R,0.7,14);
  if(h(15)<0.5)N('kopek',2,R,0.6,15);
  for(let i=0;i<2;i++)if(h(16+i)<0.6)N('kedi',1,R,0.3,16+i);
  if((z&(KAFE|TURIST|BOGAZ))&&alan>400){const q=DN.bosNokta(cx,cy,3,R,2.4,pi*7+20);if(q&&pip(q[0],q[1],pts)){const a=h(21)*TAU_;for(const[ox,oy]of[[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]])if(DN.bosYer(q[0]+ox,q[1]+oy,0.6))koy((z&BOGAZ)?'cay_masasi':'kafe_masasi',q[0]+ox,q[1]+oy,a);koy('semsiye',q[0],q[1],0);}}
  if((z&TURIST)&&alan>2500&&h(22)<0.7){const q=DN.bosNokta(cx,cy,R*0.5,R,1.5,pi*7+23);if(q){const a=h(24)*TAU_,ux=Math.cos(a),uy=-Math.sin(a);for(let i=-1;i<=1;i++)if(DN.bosYer(q[0]+ux*i*2.6,q[1]+uy*i*2.6,0.5))koy('polis_bariyeri',q[0]+ux*i*2.6,q[1]+uy*i*2.6,a);}}});}

// cami çevresi: şadırvan, hazire (mezar taşları), musalla taşı, çınar, kediler
function camiler(){const yeni=P(41.01707,28.97150);for(const n of NAMED){if(n.d!=='Cami'||n.r<8)continue;if(Math.hypot(n.x-yeni[0],n.y-yeni[1])<110)continue;const k=(n.x*3+n.y)|0,h=i=>hs(k,i,32);
  const N=(t,r0,r1,rr,i,yuz)=>{const q=DN.bosNokta(n.x,n.y,r0,r1,rr,k+i);if(!q)return;koy(t,q[0],q[1],yuz?yonA(n.x-q[0],n.y-q[1])+Math.PI:h(i+40)*TAU_);};
  if(n.r>=24)N('sadirvan',n.r+5,n.r+26,4.4,1);
  if(h(2)<0.75)N('mezar_taslari',n.r+1.5,n.r+15,2.0,2,true);
  if(n.r>=11&&h(3)<0.5)N('musalla_tasi',n.r+1.5,n.r+12,1.4,3,true);
  if(n.r>=11&&h(4)<0.4)N('cinar_seki',n.r+3,n.r+22,2.6,4);
  if(h(5)<0.7)N('kedi',n.r+1,n.r+10,0.3,5);}}

// duraklar, iskeleler, istasyonlar
function duraklar(){const L=[];for(const c of DN.IZG.values())for(const p of c)if(p.t==='durak')L.push(p);
 for(const p of L){const ux=Math.cos(p.a),uy=-Math.sin(p.a);for(const d of[2.3,-2.3]){const x=p.x+ux*d,y=p.y+uy*d;if(DN.bosYer(x,y,0.3)){koy('iett_duragi',x,y,p.a);break;}}
  if(hs(p.x,p.y,33)<0.3){const x=p.x-ux*3.4,y=p.y-uy*3.4;if(DN.bosYer(x,y,0.7))koy('biletmatik',x,y,p.a);}}}
function istasyonlar(){for(const[L,t]of[[METRO,'metro_totem'],[MARMARAY,'marmaray_totem']])for(const[la,lo]of L){const[x,y]=P(la,lo),q=yer(x,y,0.6,36);if(q)koy(t,q[0],q[1],hs(x,y,34)*TAU_);}
 for(const[la,lo]of ISKELE){let[x,y]=P(la,lo);const q=yer(x,y,1.4,50);if(!q)continue;const w=suYonu(q[0],q[1],60);const a=w?yonA(-w[0],-w[1]):0;koy('iskele_tabelasi',q[0],q[1],a,{kolsuz:1});
  const ux=Math.cos(a),uy=-Math.sin(a);for(const[t,d,rr]of[['biletmatik',4.2,0.7],['midye_tezgahi',-4.4,0.6],['misir_arabasi',-7.5,1.0],['marti',6.5,0.3],['marti',-2.4,0.3]]){const px=q[0]+ux*d,py=q[1]+uy*d;if(DN.bosYer(px,py,rr))koy(t,px,py,t==='marti'?d:a);}}}

// kıyı: yolların yanında su varsa rıhtım noktası; oltacı, baba, can simidi, dürbün, martı, kayalar, palmiye, sandal
function kiyi(){const gor=new Set(),K=[];
 for(const r of ROADS){if(!r.pts||r.pts.length<2||r.c===0||r.c===7)continue;const w=RW[r.c]/2;
  for(let i=0;i<r.pts.length-1;i++){const a=r.pts[i],b=r.pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],Ls=Math.hypot(dx,dy);if(Ls<1)continue;const ux=dx/Ls,uy=dy/Ls;
   for(let s=i?0:3;s<Ls;s+=7){const x=a[0]+ux*s,y=a[1]+uy*s;if(!(mb(x,y)&8))continue;   // köprü üstü değil, kara
    for(const t of[1,-1]){const nx=-uy*t,ny=ux*t;let d=0;for(let o=w+1;o<=w+15;o+=1){if(!(mb(x+nx*o,y+ny*o)&9)){d=o;break;}}
     if(!d||!sudur(x+nx*(d+2),y+ny*(d+2)))continue;const ex=x+nx*(d-1.2),ey=y+ny*(d-1.2),k=((ex/6)|0)*8192+((ey/6)|0);if(gor.has(k))continue;gor.add(k);K.push([ex,ey,nx,ny]);}}}}
 K.forEach(([x,y,nx,ny],i)=>{const h=hs(x,y,35),z=semt(x,y),a=yonA(nx,ny),bos=r=>DN.bosYer(x,y,r);
  if(h<0.14){if(bos(0.5)&&!DN.yakin('oltaci',x,y,9))koy('oltaci',x,y,a);}
  else if(h<0.30){const bx=x+nx*0.6,by=y+ny*0.6;if(DN.bosYer(bx,by,0.3)&&!DN.yakin('iskele_babasi',bx,by,11)){koy('iskele_babasi',bx,by,h*40);if(h<0.2)koy('marti',bx,by,h*90,{dz:0.57,kolsuz:1});}}
  else if(h<0.34){if(bos(0.3)&&!DN.yakin('can_simidi',x,y,70))koy('can_simidi',x,y,a+Math.PI);}
  else if(h<0.37){if(bos(0.4)&&!DN.yakin('durbun',x,y,160))koy('durbun',x,y,a);}
  else if(h<0.47){if(bos(0.3))koy('marti',x,y,h*77);}
  else if(h<0.50){if(bos(0.6)&&!DN.yakin('cay_masasi',x,y,25))koy('cay_masasi',x,y,a);}
  else if(h<0.53){if(bos(0.3))koy('kedi',x,y,a+1.2);}
  else if(h<0.70){const kx=x+nx*3.4,ky=y+ny*3.4;if(sudur(kx,ky)&&!DN.yakin('sahil_kayasi',kx,ky,7)){DN.ekle('sahil_kayasi',kx,ky,h*50,{dz:-0.35,s:0.8+hs(x,y,36)*0.7});SAY++;}}
  else if(h<0.80){if(z&PALMIYE){const px=x-nx*2.5,py=y-ny*2.5;if(DN.bosYer(px,py,0.5)&&!DN.yakin('palmiye',px,py,12))koy('palmiye',px,py,h*60,{s:0.85+hs(x,y,37)*0.4});}}
  else if(h<0.80+((z&(BOGAZ|BALIK|ESKI))?0.2:0.05)){const sx=x+nx*6,sy=y+ny*6;if(sudur(sx,sy)&&sudur(sx+nx*3,sy+ny*3)&&sudur(sx-ny*3,sy+nx*3)&&sudur(sx+ny*3,sy-nx*3)&&!DN.yakin('sandal',sx,sy,13)){koy('sandal',sx,sy,enA(-ny,nx)+(hs(x,y,38)-0.5)*0.5,{kolsuz:1});
    if(hs(x,y,39)<0.4&&bos(0.9)&&!DN.yakin('ag_yigini',x,y,40))koy('ag_yigini',x,y,a);}}});
 SEMTLER.kiyi=K.length;}

// tek tek kurulan köşeler: Eminönü'nün balık ekmek tekneleri, Ortaköy kumpircileri
function ozel(){
 {const[x,y]=P(41.0181,28.9722),w=suYonu(x,y,80);if(w){const tx=-w[1],ty=w[0];let n=0;
   for(const d of[-14,0,14]){let bx=x+tx*d,by=y+ty*d,ok=false;for(let k=0;k<70;k++){bx+=w[0];by+=w[1];if(sudur(bx,by)){ok=true;break;}}
    if(!ok)continue;bx+=w[0]*3.2;by+=w[1]*3.2;if(!sudur(bx+w[0]*2,by+w[1]*2))continue;koy('balik_ekmek_teknesi',bx,by,enA(tx,ty),{kolsuz:1});n++;
    for(const o of[-3,0,3]){const mx=bx-w[0]*7+tx*o,my=by-w[1]*7+ty*o;if(DN.bosYer(mx,my,0.6))koy('cay_masasi',mx,my,o);}}
   SEMTLER.tekne=n;}}
 {const[x,y]=P(41.04745,29.02612);let en=null,eu=120;for(const r of ROADS){if(r.c!==8||!r.pts)continue;for(const q of r.pts){const d=Math.hypot(q[0]-x,q[1]-y);if(d<eu){eu=d;en=r;}}}
  if(en){const Pt=mkPath(en.pts),w=RW[8]/2;let n=0;for(let s=3;s<Pt.len-2&&n<7;s+=3.3){const p=DN.kenar(Pt,s,1,w,-0.8);if(p&&DN.bosYer(p.x,p.y,1.2)){koy('kumpir_tezgahi',p.x,p.y,p.a);n++;}}SEMTLER.kumpir=n;}}}

function kur(){if(!DN.MOD||!DN.MOD.dikilitas)return;      // istanbul.json yüklenmemişse yalnız eski donatı kalır
 const t0=performance.now();
 for(const f of[anitlar,istasyonlar,duraklar,yollar,yayaYollari,meydanlar,camiler,ozel])try{f();}catch(e){console.warn('semtler:',f.name,e);}
 // kıyı kuralı kara maskesini (bit 8, ulasim.js) bekler
 let dene=0;const kiyiDene=()=>{const p=P(41.0107,28.9680);if(mb(p[0],p[1])&8){try{kiyi();}catch(e){console.warn('semtler: kıyı',e);}SEMTLER.say=SAY;DN.yeniden();}else if(dene++<40)setTimeout(kiyiDene,500);};kiyiDene();
 SEMTLER.say=SAY;SEMTLER.ms=Math.round(performance.now()-t0);}
DN.kurucu(kur);

// ---------------------------------------------------------------- cephe: balkon bayrağı, sardunya, nazar boncuğu
DN.cepheKural(c=>{const{out,nokta,p,L,zs,H,KAT,BAY,a,b,bx,by}=c;if(L<3||!DN.MOD||!DN.MOD.bayrak_cephe)return;const z=semt(bx,by),h=hs(a[0]+b[1],a[1]-b[0],45);
 if(H>=6&&h<((z&(CARSI|ESKI))?0.08:0.04)){const q=nokta(L*(0.25+hs(a[0],b[0],46)*0.5),Math.min(H-1.7,(zs||KAT)+0.9));q.t='bayrak_cephe';out.push(q);}
 if(!p.win||zs)return;
 if((z&(ESKI|MODERN|KAFE|BOGAZ))&&L>=BAY*0.55){const nb=Math.max(1,Math.round(L/BAY)),ar=L/nb,kat=Math.min(3,Math.floor((H-(p.par||0))/KAT));
  for(let j=0;j<nb;j++)for(let f=1;f<kat;f++){if(hs(a[0]+j*3.1,a[1]+f*7.7,47)>0.13)continue;const q=nokta((j+0.5)*ar,f*KAT+0.8);q.t='sardunya';out.push(q);}}
 if((z&(ESKI|CARSI))&&h>0.9&&L<12){const q=nokta(L/2,2.5);q.t='nazar';out.push(q);}});

window.SEMTLER={tabelaDoku,semt,BOLGE,ANIT,TABELA,say:0,kiyi:0};
})();
