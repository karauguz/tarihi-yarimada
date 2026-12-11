// =============================================================== Eminönü: Yeni Cami, Mısır Çarşısı ve güvercinli meydan
// Oyunun başladığı meydan, gerçek fotoğraflara ve yüksek çözünürlüklü uydu görüntüsüne (Esri World Imagery, ≈0,22 m) bakılarak
// kuruldu. Taban çizgileri OSM'den (Yeni Camii ilişkisi 7574356, Mısır Çarşısı yolu 24234971); uydudaki kubbe ve minareler
// bakış açısı yüzünden ≈10 m kaydığı için yerleşim OSM tabanına, ayrıntılar görüntüye göre.
//  · Yeni Cami (1597-1665): 41 m'lik kare harim; 17,5 m çaplı ana kubbe (≈36 m), dört yarım kubbe, dört köşe kubbesi, dört ağırlık
//    kulesi; iki yanda iki katlı revaklı galeri; avlu kuzeybatıda: üç yanı kubbeli revak, harim önünde yedi kubbeli son cemaat yeri,
//    ortada sekizgen şadırvan; avlu ile harimin birleştiği köşelerde üç şerefeli iki minare
//  · avlu meydandan ≈3 m yüksek bir sekide: taç kapıya güvercinlerin toplandığı geniş merdivenle çıkılır, yan kapılara da
//    merdiven var. Seki ve merdivenler yürünür (hAt kancası: KOPRUH zinciri)
//  · Mısır Çarşısı: L biçimli iki kol; dış cephede kemerli lünet pencereler, altta dükkânlar ve kırmızı tenteler; kolların
//    ortasında uzun kurşun çatı, iki yanında sıra sıra küçük dükkân kubbeleri; kol uçlarında tuğla-taş almaşık kapı yapıları
//  · meydan: güvercin sürüleri (yaklaşınca havalanır, döner, geri konar), yem satıcısı tezgâhları, simitçi arabası
// Gece taşlar aşağıdan aydınlatılmış gibi sıcak parlar, pencereler ve dükkânlar yanar, şerefelerde kandiller yanar.
(()=>{
const D=window.MAPDATA;if(!D||typeof THREE==='undefined')return;
const TAU_=Math.PI*2;
// ---------------------------------------------------------------- yerel çerçeve (cami ekseni)
// s: kıble eksenine dik (kuzeydoğuya), q: kıble ekseni (avludan harime, güneydoğuya). Köken: avlu ortası.
const IC=[4779.2,12011.98],U=[0.7541,-0.6568],V=[0.6568,0.7541],ROT=Math.atan2(0.6568,0.7541);
const W=(s,q)=>[IC[0]+s*U[0]+q*V[0],IC[1]+s*U[1]+q*V[1]];
const L_=(x,y)=>[(x-IC[0])*U[0]+(y-IC[1])*U[1],(x-IC[0])*V[0]+(y-IC[1])*V[1]];
const EKS=1.5;                                  // simetri ekseni (s)
const AS0=-18.5,AS1=21.5,AQ0=-19.3,AQ1=12.5;    // avlu dış sınırı
const RD=6.4,PQ0=6.4;                           // revak derinliği, son cemaat yeri başlangıcı
const HS0=-19,HS1=22,HQ0=12.5,HQ1=55,GS0=-25,GS1=28,GQ1=58.6;   // harim çekirdeği ve galeriler
const QC=(HQ0+HQ1)/2;                           // ana kubbe ekseni (q)
const PL=8.0;                                   // seki (avlu zemini) yüksekliği
const MIN=[[-21.5,10.5],[24.5,10.5]];            // minareler
const CAMI_DIS=[[4840.1,12036.08],[4816.7,12008.78],[4814.3,12010.88],[4807.8,12003.38],[4802.7,12007.68],[4800.5,12005.28],[4782,11984.08],[4766.5,11997.58],[4751.6,12010.48],[4765.6,12026.48],[4762,12029.58],[4767.4,12035.98],[4799.1,12072.18],[4830.7,12044.88]];
const CARSI=[[4767.4,12173.28],[4775.8,12160.58],[4784.1,12148.18],[4775.8,12142.58],[4773,12146.58],[4719.8,12110.18],[4713.1,12105.58],[4681.2,12083.78],[4734.6,12005.68],[4725.2,11999.58],[4718.6,11995.38],[4716.3,11998.68],[4704.6,11991.38],[4674.1,12036.28],[4672.4,12038.28],[4676.3,12041.28],[4651.2,12077.48],[4642.7,12090.98],[4656.2,12100.08],[4656.9,12099.18],[4697.8,12125.68]];
// çarşı kolları (uydudaki sırt çizgileri): köşe KOS'tan uçlara. t: kol boyunca, n: sola. E: uç cephe, gt: kapı yapısının iç yüzü,
// gn: kapı yapısının enine sınırları. İç sokak n=±KORH arasında; iki kol köşede pandantifli kubbeyle birleşir.
const KOS=[4662,12087.48],CH=7.4,KORH=3;
const KOL=[{u:[0.8349,0.5503],E:135.3,gt:124.5,gn:[-16.6,13.6]},{u:[0.6063,-0.7952],E:108.4,gt:101.5,gn:[-10.8,8.1]}];
for(const k of KOL)k.n=[-k.u[1],k.u[0]];
const kN=(k,p)=>(p[0]-KOS[0])*k.n[0]+(p[1]-KOS[1])*k.n[1];
const AW=(k,t,n)=>[KOS[0]+k.u[0]*t+k.n[0]*n,KOS[1]+k.u[1]*t+k.n[1]*n];
// Turhan Hatice Sultan Türbesi (bahçenin güney köşesi): OSM tabanı 45° eğik bir L; büyük kubbe uydudan
const TURBE_K=[4780.5,12111.98],TO=[4789,12088.98],TA=[-0.7110,0.7040],TB=[0.7031,0.7111];
const TW=(a,b)=>[TO[0]+TA[0]*a+TB[0]*b,TO[1]+TA[1]*a+TB[1]*b];
const CSKIP=new Set([0,1,2,3,8,9,10]);   // kapı yapılarının kapattığı uç kenarlar

// merdivenler (yerel): [s0,s1,q0,q1, yön('q-' dışa q azalır, 's+', 's-')] — üst kenar sekide
const MERD=[{s0:EKS-8,s1:EKS+8,ust:AQ0-1.6,yon:'q-'},{q0:-5.5,q1:-0.5,ust:AS1,yon:'s+'},{q0:-5.5,q1:-0.5,ust:AS0,yon:'s-'}];
const RISE=0.17,RUN=0.32;
function avluIc(s,q){return s>AS0+1.1&&s<AS1-1.1&&q>AQ0+1.1&&q<AQ1;}
function sekiIc(s,q){return(s>AS0-0.2&&s<AS1+0.2&&q>AQ0-1.8&&q<AQ1)||(s>GS0&&s<GS1&&q>=AQ1&&q<GQ1);}
// merdivenin alt ucunda arazi; basamak sayısı kurulurken bulunur
for(const m of MERD){m.n=0;}
function merdH(s,q,h){for(const m of MERD){if(!m.n)continue;const Lm=m.n*RUN;
  if(m.yon==='q-'){if(s<m.s0||s>m.s1||q>m.ust||q<m.ust-Lm)continue;const t=(m.ust-q)/Lm;return PL-t*m.n*RISE;}
  if(q<m.q0||q>m.q1)continue;
  if(m.yon==='s+'){if(s<m.ust||s>m.ust+Lm)continue;return PL-(s-m.ust)/Lm*m.n*RISE;}
  if(s>m.ust||s<m.ust-Lm)continue;return PL-(m.ust-s)/Lm*m.n*RISE;}
 return null;}
// hAt kancası: seki ve merdivenler (köprü kancasının arkasına zincirlenir)
let onceki=null;
function ekH(x,y,h){if(onceki)h=onceki(x,y,h);const dx=x-IC[0],dy=y-IC[1];if(dx*dx+dy*dy>110*110)return h;
 const[s,q]=L_(x,y);if(sekiIc(s,q))return PL;const m=merdH(s,q,h);return m==null?h:m;}
function kancala(){try{if(typeof KOPRUH==='undefined')return;if(KOPRUH!==ekH){onceki=KOPRUH;KOPRUH=ekH;}}catch(e){}}

// ---------------------------------------------------------------- harita kayıtları: eski modelleri gizle, çarpışmayı yenile
const E={cami:null,turbe:null,carsiR:null,hazir:false,o:null,mats:null,kus:null};
function kolSil(r){const ait=c=>r.parts.some(p=>{if(p.nc)return false;
  if(c.k===0)return(p.t==='cyl'||p.t==='cone')&&!p.z0&&p.x===c.x&&p.y===c.y&&p.r===c.r;
  if(c.k===1)return!!p.ob&&p.ob.cx===c.cx&&p.ob.cy===c.cy&&p.ob.hl===c.hl;
  return p.t==='box'&&!!p.c&&p.c.length===c.n&&p.c[0][0]===c.f[0]&&p.c[0][1]===c.f[1];});
 const i0=clamp((r.x0/CGC)|0,0,CGW-1),i1=clamp((r.x1/CGC)|0,0,CGW-1),j0=clamp((r.y0/CGC)|0,0,CGH-1),j1=clamp((r.y1/CGC)|0,0,CGH-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*CGW+i;CGRID[k]=CGRID[k].filter(c=>!ait(c));}}
// yerel dikdörtgen kutu → harita parçası (2D çizim, çatı, çarpışma)
function lbox(s0,s1,q0,q1,h,col=STONE,roof=ROOFL,o={}){const[cx,cy]=W((s0+s1)/2,(q0+q1)/2);const p=Box(cx,cy,s1-s0,q1-q0,h,col,roof,Math.atan2(U[1],U[0]),o);p.gd=1;return p;}
function kenarUzak(x,y,P){let m=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L2));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));}return m;}
// yarım düzlemle kırp (Sutherland-Hodgman): f(p)>=0 içeride
function kirp(P,f){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],fa=f(a),fb=f(b);if(fa>=0)o.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return o;}
function carsiKayit(){if(E.carsiR)return;
 // OSM çarşı yapısı iç sokakları yaya yolu olduğu için yolpayı kuralında düşüyor: 2D harita için kendi kaydı; çarpışma iç sokaklar açık
 const p=mkBox(CARSI,CH,STONE,ROOFL);p.gd=1;p.nc=1;addR([p],{nocol:1});const r=STATIC[STATIC.length-1];r.gizli=1;E.carsiR=r;
 const[K1,K2]=KOL,KY=KORH;
 for(const P of[kirp(CARSI,q=>kN(K1,q)-KY),kirp(kirp(CARSI,q=>-KY-kN(K1,q)),q=>kN(K2,q)-KY),kirp(CARSI,q=>-KY-kN(K2,q))])if(P.length>2)addCol(polyCol(P));}
function hazirla(){if(E.hazir)return;E.hazir=true;try{carsiKayit();}catch(e){console.warn('Eminönü çarşı',e);}
 for(const r of STATIC){const cx=(r.x0+r.x1)/2,cy=(r.y0+r.y1)/2;
  if(!E.cami&&r.parts.some(p=>p.t==='dome')&&pip(cx,cy,CAMI_DIS))E.cami=r;
  else if(!E.turbe&&r.x1-r.x0<70&&r.parts.some(p=>p.t==='box'&&p.c&&!p.z0&&pip(TURBE_K[0],TURBE_K[1],p.c))){E.turbe=r;r.gizli=1;for(const p of r.parts)p.gd=1;}
}
 // avlunun içine düşen OSM parçaları (şadırvan çokgeni kutu bina olarak çıkıyor): gizle, çarpışmasını kaldır
 for(const q of STATIC){if(q===E.cami||q.gizli)continue;const pts=q.parts.flatMap(p=>p.c||[[p.x,p.y]]);
  if(pts.length&&pts.every(([x,y])=>{const[s,qq]=L_(x,y);return s>AS0&&s<AS1&&qq>AQ0&&qq<AQ1;})){kolSil(q);q.gizli=1;for(const p of q.parts)p.gd=1;}}
 const r=E.cami;if(!r)return;kolSil(r);r.gizli=1;
 // yeni parçalar: harim, galeriler, avlu duvarları (kapı boşluklu), taç kapı ayakları, minareler, kubbeler
 const ps=[],H0=PL-hAt0(...W(EKS,QC));   // yükseklikler binaH'a göre (binaH sekiyi verir)
 ps.push(lbox(HS0,HS1,HQ0,HQ1,15),lbox(GS0,HS0,HQ0+0.5,GQ1-1,8.3),lbox(HS1,GS1,HQ0+0.5,GQ1-1,8.3),lbox(EKS-5.5,EKS+6.5,HQ1,GQ1,11));
 const t=1.1;
 ps.push(lbox(AS0,EKS-1.8,AQ0,AQ0+t,7.2),lbox(EKS+1.8,AS1,AQ0,AQ0+t,7.2));                  // kuzeybatı duvarı, taç kapı boşluğu
 for(const[s0,s1]of[[AS1-t,AS1],[AS0,AS0+t]])ps.push(lbox(s0,s1,AQ0,-5.2,7.2),lbox(s0,s1,-0.8,AQ1,7.2));   // yan duvarlar, yan kapılar
 ps.push(lbox(EKS-5,EKS-1.8,AQ0-1.6,AQ0,11.5),lbox(EKS+1.8,EKS+5,AQ0-1.6,AQ0,11.5));      // taç kapı ayakları
 for(const[s,q]of MIN){const[x,y]=W(s,q);ps.push(Cyl(x,y,2.2,0,52,STONE),Cone(x,y,1.75,52,60.5,LEAD));}
 {const[x,y]=W(EKS,QC);ps.push(Dome(x,y,8.75,27.3));for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const[x2,y2]=W(EKS+a*9.2,QC+b*9.2);ps.push(Dome(x2,y2,5.5,17.5));}}
 {const[x,y]=W(EKS,(AQ0+RD+PQ0)/2);ps.push(Cyl(x,y,3.3,0,4.7,STONE));}
 for(const p of ps)p.gd=1;
 r.parts.length=0;r.parts.push(...ps);r.parts.sort((a,b)=>a.top-b.top);r.bhT=null;
 for(const p of ps){if(p.t==='box'&&!p.z0&&p.h>=1.5)addCol({k:1,...p.ob});else if(p.t==='cyl'&&!p.z0)addCol({k:0,x:p.x,y:p.y,r:p.r});}
 // revak sütunları ve son cemaat yeri sütunları
 for(const[s,q]of sutunlar())addCol({k:0,...(([x,y])=>({x,y}))(W(s,q)),r:0.5});
 // tezgâhlar
 for(const t_ of TEZGAH){const[x,y]=W(t_[0],t_[1]);addCol({k:0,x,y,r:t_[3]==='simit'?0.9:0.75});}
 kancala();}
// buildMap'ten (2D harita) hemen önce: harita yeni parçalarla çizilsin
if(typeof buildMap==='function'){const bm=buildMap;window.buildMap=function(){try{hazirla();}catch(e){console.warn('Eminönü',e);}return bm.apply(this,arguments);};}

// ---------------------------------------------------------------- yerleşim listeleri
// avlu revakı: kuzeybatı kolu (köşeler dahil 7 göz), yan kollar (3'er göz), son cemaat yeri (7 göz)
const NW_GOZ=(()=>{const a=[AS0,AS0+RD],m=(AS1-AS0-2*RD)/5;for(let i=1;i<=5;i++)a.push(AS0+RD+m*i);a.push(AS1);return a;})();
const YAN_GOZ=(()=>{const a=[AQ0+RD],m=(PQ0-AQ0-RD)/3;for(let i=1;i<=3;i++)a.push(AQ0+RD+m*i);return a;})();
const SC_GOZ=(()=>{const a=[],m=(AS1-AS0-2.2)/7;for(let i=0;i<=7;i++)a.push(AS0+1.1+m*i);return a;})();   // son cemaat revakının gözleri (duvar içinden duvar içine)
function sutunlar(){const o=[];
 for(let i=1;i<NW_GOZ.length-1;i++)o.push([NW_GOZ[i],AQ0+RD]);
 for(let i=1;i<YAN_GOZ.length-1;i++){o.push([AS0+RD,YAN_GOZ[i]]);o.push([AS1-RD,YAN_GOZ[i]]);}
 for(let i=1;i<SC_GOZ.length-1;i++)o.push([SC_GOZ[i],PQ0]);return o;}
// yem satıcısı tezgâhları ve simitçi (yerel s, q, açı, tür)
const TEZGAH=[[EKS-11,-31,0.3,'yem'],[EKS+10.5,-30,-0.2,'yem'],[29,-20,1.2,'yem'],[-27,-27,0.6,'yem'],[33,-12,1.57,'simit']];

// ---------------------------------------------------------------- dokular
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];}
function rng(s){let x=s|0||1;return()=>{x=(x*16807)%2147483647;return x/2147483647;};}
function kesmeDoku(){const S=512,px=S/4,[c,x]=cv(S,S),[b,y]=cv(S,S),r=rng(7);x.fillStyle='#a99f8c';x.fillRect(0,0,S,S);y.fillStyle='#202020';y.fillRect(0,0,S,S);
 const ch=0.46*px;for(let yy=0,row=0;yy<S-1;yy+=ch,row++){let xx=-r()*px;while(xx<S){const L=(0.7+r()*0.8)*px,v=0.9+r()*0.14,h=ch;
   x.fillStyle=`rgb(${214*v|0},${206*v|0},${189*v|0})`;x.fillRect(xx+1.5,yy+1.5,L-3,h-3);y.fillStyle=`rgb(${150+r()*40|0},${150+r()*40|0},${150+r()*40|0})`;y.fillRect(xx+2,yy+2,L-4,h-4);
   if(xx+L>S){x.fillRect(xx+1.5-S,yy+1.5,L-3,h-3);}
   xx+=L;}}
 for(let i=0;i<5000;i++){const a=r()*S,b2=r()*S,v=r()<0.5?0:255;x.fillStyle=`rgba(${v},${v},${v},0.06)`;x.fillRect(a,b2,1.5,1.5);}
 return[c,b];}
function kursunDoku(){const S=256,[c,x]=cv(S,S),r=rng(11);x.fillStyle='#7c8a95';x.fillRect(0,0,S,S);
 for(let i=0;i<S;i+=S/4){x.fillStyle='#8f9ca7';x.fillRect(i,0,3,S);x.fillStyle='#69757f';x.fillRect(i+3,0,2,S);}
 for(let i=0;i<1500;i++){x.fillStyle=`rgba(${r()<0.5?40:200},${r()<0.5?50:210},${r()<0.5?60:220},0.07)`;x.fillRect(r()*S,r()*S,3,3);}return c;}
function tuglaDoku(){const S=512,px=S/4,[c,x]=cv(S,S),r=rng(5);x.fillStyle='#b9ae9a';x.fillRect(0,0,S,S);
 const tas=0.34*px,tug=0.08*px;let yy=0;while(yy<S){// taş sırası
   let xx=-r()*px;while(xx<S){const L=(0.6+r()*0.5)*px,v=0.92+r()*0.1;x.fillStyle=`rgb(${212*v|0},${202*v|0},${184*v|0})`;x.fillRect(xx+1,yy+1,L-2,tas-2);xx+=L;}
   yy+=tas;for(let k=0;k<3;k++){let x2=-(k%2)*0.12*px;while(x2<S){const v=0.85+r()*0.25;x.fillStyle=`rgb(${168*v|0},${86*v|0},${58*v|0})`;x.fillRect(x2+1,yy+1.5,0.24*px-2,tug-3);x2+=0.24*px;}yy+=tug;}}
 return c;}
function kafesDoku(){const S=128,[c,x]=cv(S,S);x.fillStyle='#1e2124';x.fillRect(0,0,S,S);x.strokeStyle='#6a6f74';x.lineWidth=3;
 for(let i=-S;i<2*S;i+=S/5){x.beginPath();x.moveTo(i,0);x.lineTo(i+S,S);x.stroke();x.beginPath();x.moveTo(i+S,0);x.lineTo(i,S);x.stroke();}
 x.strokeStyle='#8a8f94';x.lineWidth=2;x.strokeRect(1,1,S-2,S-2);return c;}
function mermerDoku(){const S=512,px=S/4.8,[c,x]=cv(S,S),r=rng(3);x.fillStyle='#b5ada0';x.fillRect(0,0,S,S);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=0.93+r()*0.07;x.fillStyle=`rgb(${232*v|0},${227*v|0},${218*v|0})`;x.fillRect(i*1.2*px+1.5,j*1.2*px+1.5,1.2*px-3,1.2*px-3);
  for(let k=0;k<5;k++){x.strokeStyle=`rgba(150,145,140,${0.1+r()*0.15})`;x.lineWidth=1;x.beginPath();const a=i*1.2*px+r()*1.2*px,b=j*1.2*px+r()*1.2*px;x.moveTo(a,b);x.quadraticCurveTo(a+r()*60-30,b+r()*60-30,a+r()*80-40,b+r()*80-40);x.stroke();}}
 return c;}
function sivaDoku(){const S=256,[c,x]=cv(S,S),r=rng(23);x.fillStyle='#e6dcc6';x.fillRect(0,0,S,S);
 for(let i=0;i<2500;i++){const v=r()<0.5?120:255;x.fillStyle=`rgba(${v},${v-10},${v-30},0.05)`;x.fillRect(r()*S,r()*S,2+r()*3,2+r()*3);}return c;}
function almasikDoku(){const[c,x]=cv(64,16);for(let i=0;i<2;i++){x.fillStyle=i?'#e8dfcb':'#a5432c';x.fillRect(i*32,0,32,16);}return c;}
// dükkân tabelaları: koyu zemin, altın harf (genel adlar, marka yok)
const TABELA=['BAHARATÇI','LOKUMCU','KURUYEMİŞ','AKTAR','KAHVECİ','PASTIRMACI','ŞİFALI OTLAR','ÇAY & BAHARAT'];
function tabelaDoku(){const[c,x]=cv(512,512);TABELA.forEach((s,i)=>{const y=i*64;x.fillStyle=i%3===0?'#1f3d2c':i%3===1?'#5a1a1a':'#1d2a44';x.fillRect(0,y,512,64);
  x.strokeStyle='#c9a54a';x.lineWidth=3;x.strokeRect(5,y+5,502,54);x.fillStyle='#e8c766';x.font='bold 34px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,256,y+34);});return c;}
function tenteDoku(){const S=128,[c,x]=cv(S,S);for(let i=0;i<8;i++){x.fillStyle=i%2?'#a01e22':'#c22a2a';x.fillRect(i*S/8,0,S/8,S);}x.fillStyle='rgba(0,0,0,0.25)';x.fillRect(0,S-10,S,10);return c;}
// dükkân içi: raflar, renk renk baharat, lokum ve kuruyemiş yığınları, asılı biber ve patlıcan kuruları (tuvalde, 4 çeşit)
function dukkanDoku(){const S=512,[c,x]=cv(S,S/2),r=rng(17);const W4=S/4,Hh=S/2;
 const RENKLER=['#b8331f','#d9822b','#e3b331','#7a3a1c','#4d6b2a','#c9a36b','#8c1f2e','#e8d6a8','#5a2d16','#d24b6a','#f2efe6','#6f7d34'];
 for(let k=0;k<4;k++){const x0=k*W4;x.fillStyle='#3a2a1c';x.fillRect(x0,0,W4,Hh);
  // arka raflar
  for(let j=0;j<5;j++){x.fillStyle='#5b4330';x.fillRect(x0+4,14+j*30,W4-8,4);for(let i=0;i<9;i++){x.fillStyle=RENKLER[(r()*RENKLER.length)|0];x.fillRect(x0+8+i*13,2+j*30,10,12);}}
  // asılı kurular
  if(k%2===0)for(let i=0;i<7;i++){const ax=x0+10+i*17;x.strokeStyle='#2a1a10';x.beginPath();x.moveTo(ax,0);x.lineTo(ax,40+r()*30);x.stroke();for(let m=0;m<6;m++){x.fillStyle=r()<0.5?'#8c1f1a':'#3d2a4a';x.beginPath();x.arc(ax,8+m*8,3.5,0,TAU_);x.fill();}}
  // ön tezgâh: yığınlar
  x.fillStyle='#6b4a2e';x.fillRect(x0,Hh-70,W4,70);
  for(let i=0;i<6;i++){const cx_=x0+12+i*20,col=k===1?(i%2?'#e8a7c0':'#f0e6c8'):RENKLER[(r()*RENKLER.length)|0];x.fillStyle=col;x.beginPath();x.moveTo(cx_-10,Hh-52);x.quadraticCurveTo(cx_,Hh-82-r()*12,cx_+10,Hh-52);x.fill();
   x.fillStyle='#d9d4c8';x.fillRect(cx_-11,Hh-52,22,5);}
  // ışık
  const g=x.createRadialGradient(x0+W4/2,30,4,x0+W4/2,60,W4*0.8);g.addColorStop(0,'rgba(255,220,150,0.35)');g.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=g;x.fillRect(x0,0,W4,Hh);
  x.fillStyle='#1a120c';x.fillRect(x0,0,3,Hh);x.fillRect(x0+W4-3,0,3,Hh);}
 return c;}
const tx=(c,rep=true)=>{const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}t.anisotropy=Math.min(8,(window.R3&&R3.maxAniso)||4);return t;};

function malzemeler(){if(E.mats)return E.mats;
 const[kc,kb]=kesmeDoku();const kt=tx(kc),kbt=tx(kb);
 const iz=0x6a4a26;
 const P_=(o)=>new THREE.MeshPhongMaterial(Object.assign({shininess:4,specular:0x111111,emissive:iz,emissiveIntensity:0},o));
 const M={
  tas:P_({map:kt,bumpMap:kbt,bumpScale:0.05}),
  tasKoyu:P_({map:kt,color:0xb8ae9c}),
  kursun:P_({map:tx(kursunDoku()),shininess:22,specular:0x445566,emissive:0x2a3440}),
  tugla:P_({map:tx(tuglaDoku())}),
  mermer:P_({map:tx(mermerDoku()),color:0xc4bdb1,shininess:10,specular:0x181818,emissive:0x5a4a36}),
  kafes:new THREE.MeshPhongMaterial({map:tx(kafesDoku()),emissive:0xffb060,emissiveIntensity:0,shininess:2}),
  kapi:new THREE.MeshPhongMaterial({color:0x4a2c18,shininess:6}),
  karanlik:new THREE.MeshBasicMaterial({color:0x17130f}),
  altin:new THREE.MeshPhongMaterial({color:0xc9a03c,specular:0xffe9a0,shininess:70,emissive:0x5a4010,emissiveIntensity:0.2}),
  ahsap:new THREE.MeshPhongMaterial({color:0x5c3b22,shininess:5}),
  tente:new THREE.MeshLambertMaterial({map:tx(tenteDoku()),side:THREE.DoubleSide}),
  dukkan:new THREE.MeshLambertMaterial({map:tx(dukkanDoku(),false),emissive:0xffffff,emissiveMap:null,emissiveIntensity:0}),
  cam:new THREE.MeshPhongMaterial({color:0x2b3540,specular:0x8899aa,shininess:60,emissive:0xffc070,emissiveIntensity:0}),
  korkuluk:new THREE.MeshPhongMaterial({map:tx(kafesDoku()),side:THREE.DoubleSide,shininess:3}),
  kandil:new THREE.MeshBasicMaterial({color:0x5a4a30}),
  kirmizi:new THREE.MeshLambertMaterial({color:0xb4252a}),
  lamba:new THREE.MeshBasicMaterial({color:0xffd58c}),
  siva:P_({map:tx(sivaDoku()),emissive:0x5a4020}),
  almasik:P_({map:tx(almasikDoku())}),
  tabela:new THREE.MeshLambertMaterial({map:tx(tabelaDoku(),false),emissive:0x332200,emissiveIntensity:0}),
  // tek yüzlü çatı ve dış duvarların gölgesi: görünmez, iki yüzlü gölge kabuğu (iç sokaklara güneş sızmasın)
  golge:new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}),
  boya:new THREE.MeshLambertMaterial({color:0xe9e2d2}),
 };
 M.dukkan.emissiveMap=M.dukkan.map;M.almasik.map.repeat.set(9,1);M.korkuluk.map.repeat.set(24,1);
 return E.mats=M;}
// triplanar UV ölçeği (m): doku kaç metrede bir tekrar eder
const TRI={siva:3,tas:4,tasKoyu:4,kursun:2,tugla:4,mermer:4.8};

// ---------------------------------------------------------------- geometri tamponları (malzeme başına tek parça)
let TP={};
const m4=new THREE.Matrix4(),n3=new THREE.Matrix3(),v3=new THREE.Vector3(),q4=new THREE.Quaternion(),e3=new THREE.Euler(),s3=new THREE.Vector3(),p3=new THREE.Vector3();
function mat(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1){e3.set(rx,ry,rz,'YXZ');q4.setFromEuler(e3);return new THREE.Matrix4().compose(p3.set(x,y,z),q4,s3.set(sx,sy,sz));}
function koy(k,geo,m){const g=geo.index?geo.toNonIndexed():geo,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;n3.getNormalMatrix(m);const T=TP[k]||(TP[k]={P:[],N:[],U:[]});
 for(let i=0;i<pa.count;i++){v3.fromBufferAttribute(pa,i).applyMatrix4(m);T.P.push(v3.x,v3.y,v3.z);v3.fromBufferAttribute(na,i).applyMatrix3(n3).normalize();T.N.push(v3.x,v3.y,v3.z);
  if(ua)T.U.push(ua.getX(i),ua.getY(i));else T.U.push(0,0);}
 if(g!==geo)g.dispose();geo.dispose();}
function bitir(grup,M){for(const k in TP){const T=TP[k];if(!T.P.length)continue;const ts=TRI[k];
  if(ts)for(let i=0,j=0;i<T.P.length;i+=3,j+=2){const nx=Math.abs(T.N[i]),ny=Math.abs(T.N[i+1]),nz=Math.abs(T.N[i+2]);
   if(ny>0.6){T.U[j]=T.P[i]/ts;T.U[j+1]=T.P[i+2]/ts;}else if(nx>nz){T.U[j]=T.P[i+2]/ts;T.U[j+1]=T.P[i+1]/ts;}else{T.U[j]=T.P[i]/ts;T.U[j+1]=T.P[i+1]/ts;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(T.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(T.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T.U,2));
  g.computeBoundingSphere();const me=new THREE.Mesh(g,M[k]);me.castShadow=k!=='kafes'&&k!=='dukkan'&&k!=='karanlik';me.receiveShadow=true;me.matrixAutoUpdate=false;grup.add(me);}
 TP={};}
// yardımcı şekiller (yerel: X=s, Y=yükseklik, Z=q)
const kutu=(k,x0,x1,y0,y1,z0,z1,ry=0,ox,oz)=>{const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);if(ry&&ox!=null){koy(k,g,mat(ox,0,oz,ry).multiply(mat((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)));}else koy(k,g,mat((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,ry));};
const silindir=(k,x,z,r0,r1,y0,y1,seg=16,acik=false)=>koy(k,new THREE.CylinderGeometry(r1,r0,y1-y0,seg,1,acik),mat(x,(y0+y1)/2,z));
const kubbe=(k,x,z,r,y,seg=24,ry=0,yari=false,sy=1)=>koy(k,new THREE.SphereGeometry(r,seg,Math.max(5,seg/3|0),0,yari?Math.PI:TAU_,0,Math.PI/2),mat(x,y,z,ry,0,0,1,sy,1));
function sivri(w,h,yay=0.55){const s=new THREE.Shape(),sp=h-w*yay;s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,sp);s.bezierCurveTo(w/2,sp+w*yay*0.55,w*0.18,sp+w*yay*0.9,0,h);
 s.bezierCurveTo(-w*0.18,sp+w*yay*0.9,-w/2,sp+w*yay*0.55,-w/2,sp);s.lineTo(-w/2,0);return s;}
function sivriUst(w,h,y0,yay=0.55){const s=new THREE.Shape(),sp=h-w*yay;s.moveTo(-w/2,y0);s.lineTo(w/2,y0);s.lineTo(w/2,sp);s.bezierCurveTo(w/2,sp+w*yay*0.55,w*0.18,sp+w*yay*0.9,0,h);
 s.bezierCurveTo(-w*0.18,sp+w*yay*0.9,-w/2,sp+w*yay*0.55,-w/2,sp);s.lineTo(-w/2,y0);return s;}
function sivriYol(w,h,yay=0.55){const s=new THREE.Path(),sp=h-w*yay;s.moveTo(-w/2,0);s.lineTo(-w/2,sp);s.bezierCurveTo(-w/2,sp+w*yay*0.55,-w*0.18,sp+w*yay*0.9,0,h);
 s.bezierCurveTo(w*0.18,sp+w*yay*0.9,w/2,sp+w*yay*0.55,w/2,sp);s.lineTo(w/2,0);s.lineTo(-w/2,0);return s;}
// cephe düzlemine yerleştir: (x,z) noktasında, dışa normal (nx,nz)
const yuzey=(x,y,z,nx,nz)=>mat(x,y,z,Math.atan2(nx,nz));
function pencere(x,y,z,nx,nz,w,h,cerc=0.22,k='kafes'){const ry=Math.atan2(nx,nz);
 const sg=new THREE.ShapeGeometry(sivri(w,h),6);sg.scale(1,1,1);const ua=sg.attributes.uv;for(let i=0;i<ua.count;i++)ua.setXY(i,ua.getX(i)*1.6,ua.getY(i)*1.6);
 koy(k,sg,mat(x+nx*0.04,y,z+nz*0.04,ry));
 const fr=sivri(w+cerc*2,h+cerc);fr.holes.push(sivriYol(w,h));const fg=new THREE.ExtrudeGeometry(fr,{depth:0.14,bevelEnabled:false,curveSegments:6});koy('tas',fg,mat(x,y,z,ry));}
// revak duvarı: L boyunca n göz, sivri kemerli açıklıklar; yerel x boyunca, kalınlık z
function revak(k,L,H,goz,ayak,yayB,kal){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(L,0);s.lineTo(L,H);s.lineTo(0,H);s.lineTo(0,0);
 const m=L/goz;for(let i=0;i<goz;i++){const w=m-ayak,cx=m*(i+0.5),p=sivriYol(w,yayB+w*0.55);const pts=p.getPoints(8).map(v=>new THREE.Vector2(v.x+cx,v.y));s.holes.push(new THREE.Path(pts));}
 const g=new THREE.ExtrudeGeometry(s,{depth:kal,bevelEnabled:false,curveSegments:8});g.translate(0,0,-kal/2);return g;}
function alem(x,y,z,o=1){const pts=[[0,0],[0.32,0],[0.36,0.15],[0.22,0.32],[0.3,0.55],[0.12,0.8],[0.09,1.25],[0.2,1.45],[0.06,1.7],[0.05,2.3],[0.15,2.45],[0.04,2.6],[0,2.75]].map(([a,b])=>new THREE.Vector2(a*o,b*o));
 koy('altin',new THREE.LatheGeometry(pts,10),mat(x,y,z));}

// ---------------------------------------------------------------- Yeni Cami
function camiKur(Y0){
 // ---- seki: avlu zemini, harim tabanı, istinat duvarları
 kutu('tas',AS0,AS1,Y0,0,AQ0,AQ1);kutu('tas',GS0,GS1,Y0,0,AQ1,GQ1);
 {const g=new THREE.PlaneGeometry(AS1-AS0-2.2,AQ1-AQ0-1.1).rotateX(-Math.PI/2);koy('mermer',g,mat((AS0+AS1)/2,0.02,(AQ0+1.1+AQ1)/2));}
 // ---- merdivenler (basamak sayısı araziye göre)
 for(const m of MERD){if(!m.n)continue;for(let i=0;i<m.n;i++){const yt=-(i+1)*RISE,a=i*RUN,b=(i+1)*RUN;
   if(m.yon==='q-')kutu('mermer',m.s0,m.s1,Y0,yt+RISE,m.ust-b,m.ust-a);
   else if(m.yon==='s+')kutu('mermer',m.ust+a,m.ust+b,Y0,yt+RISE,m.q0,m.q1);
   else kutu('mermer',m.ust-b,m.ust-a,Y0,yt+RISE,m.q0,m.q1);}
  // yanlarda taş korkuluk duvarları
  const Lm=m.n*RUN;if(m.yon==='q-'){for(const s of[m.s0-0.6,m.s1])kutu('tas',s,s+0.6,Y0,0.9,m.ust-Lm,m.ust);}
  else{const a=m.yon==='s+'?m.ust:m.ust-Lm,b=m.yon==='s+'?m.ust+Lm:m.ust;for(const q of[m.q0-0.6,m.q1])kutu('tas',a,b,Y0,0.9,q,q+0.6);}}

 // ---- avlu dış duvarı (kapı boşluklu), pencereler, korniş
 const AH=7.2,t=1.1;
 kutu('tas',AS0,EKS-1.8,Y0,AH,AQ0,AQ0+t);kutu('tas',EKS+1.8,AS1,Y0,AH,AQ0,AQ0+t);
 for(const[s0,s1]of[[AS1-t,AS1],[AS0,AS0+t]]){kutu('tas',s0,s1,Y0,AH,AQ0,-5.2);kutu('tas',s0,s1,Y0,AH,-0.8,AQ1);}
 kutu('tasKoyu',AS0-0.25,AS1+0.25,AH,AH+0.35,AQ0-0.25,AQ0+t);for(const s of[AS0-0.25,AS1-t])kutu('tasKoyu',s,s+t+0.25,AH,AH+0.35,AQ0,AQ1);
 // dış pencereler: dikdörtgen, üstte sivri kemerli alınlık
 for(let s=AS0+3;s<AS1-2;s+=4.6){if(Math.abs(s-EKS)<6)continue;pencere(s,1.6,AQ0,0,-1,1.3,2.6);pencere(s,4.6,AQ0,0,-1,0.9,1.6);}
 for(let q=AQ0+3;q<AQ1-1;q+=4.6){if(q>-6.5&&q<0.5)continue;for(const[s,n]of[[AS1,1],[AS0,-1]]){pencere(s,1.6,q,n,0,1.3,2.6);pencere(s,4.6,q,n,0,0.9,1.6);}}
 // ---- taç kapı (kuzeybatı): iki ayak, üstte kemerli niş ve mukarnas yerine kademeli silme
 {const q0=AQ0-1.6,q1=AQ0+0.3;kutu('tas',EKS-5,EKS-1.8,Y0,11.5,q0,q1);kutu('tas',EKS+1.8,EKS+5,Y0,11.5,q0,q1);kutu('tas',EKS-1.8,EKS+1.8,5.4,11.5,q0,q1);
  kutu('tasKoyu',EKS-5.3,EKS+5.3,11.5,12.1,q0-0.3,q1);
  const fr=sivri(4.4,9.4,0.5);fr.holes.push(sivriYol(3.6,8.9,0.5));koy('tasKoyu',new THREE.ExtrudeGeometry(fr,{depth:0.25,bevelEnabled:false,curveSegments:8}),mat(EKS,0,q0-0.25,Math.PI));
  const ni=new THREE.ShapeGeometry(sivriUst(3.6,8.9,5.4,0.5),8);koy('karanlik',ni,mat(EKS,0,q0+0.05,Math.PI));
  // kemer içinde kapı kanatları (açık): iki yanda
  kutu('kapi',EKS-1.75,EKS-1.45,0,4.6,q0+0.2,q0+1.4);kutu('kapi',EKS+1.45,EKS+1.75,0,4.6,q0+0.2,q0+1.4);
  for(const s of[EKS-3.4,EKS+3.4])pencere(s,7.2,q0,0,-1,0.8,1.6);}
 // ---- yan kapılar
 for(const[s,n]of[[AS1,1],[AS0,-1]]){const a=n>0?s-0.3:s-1.1,b=n>0?s+0.9:s+0.3;kutu('tas',a,b,Y0,9,-7.2,-5.2);kutu('tas',a,b,Y0,9,-0.8,1.2);kutu('tas',a,b,5,9,-5.2,-0.8);
  kutu('tasKoyu',a-0.2,b+0.2,9,9.5,-7.5,1.5);const fr=sivri(3.9,5.3);fr.holes.push(sivriYol(3.3,4.95));koy('tasKoyu',new THREE.ExtrudeGeometry(fr,{depth:0.2,bevelEnabled:false,curveSegments:8}),mat(n>0?b:a,0,-3,n>0?Math.PI/2:-Math.PI/2));}

 // ---- revak: iç kemer dizileri, sütunlar, örtü, kubbeler
 const RH=6.6;
 {const L=NW_GOZ[NW_GOZ.length-2]-NW_GOZ[1];koy('tas',revak('tas',L,RH,5,0.5,3.5,0.7),mat(NW_GOZ[1],0,AQ0+RD));}
 for(const s of[AS0+RD,AS1-RD]){const L=PQ0-(AQ0+RD);koy('tas',revak('tas',L,RH,3,0.5,3.5,0.7),mat(s,0,AQ0+RD,-Math.PI/2));}
 // revak örtüsü: dış duvarla kemer dizisi arası
 kutu('tas',AS0+t,AS1-t,RH,AH,AQ0+t,AQ0+RD+0.35);for(const[a,b]of[[AS0+t,AS0+RD+0.35],[AS1-RD-0.35,AS1-t]])kutu('tas',a,b,RH,AH,AQ0+RD,PQ0);
 for(const[s,q]of sutunlar()){silindir('mermer',s,q,0.42,0.38,0,3.6,12);kutu('tasKoyu',s-0.55,s+0.55,3.6,3.95,q-0.55,q+0.55);kutu('mermer',s-0.6,s+0.6,0,0.35,q-0.6,q+0.6);}
 // revak kubbeleri: köşeler dahil
 const kb=(s,q,r)=>{silindir('tas',s,q,r*1.08,r*1.08,AH,AH+0.55,16);kubbe('kursun',s,q,r,AH+0.55,18);alem(s,AH+0.55+r,q,0.32);};
 for(let i=0;i<NW_GOZ.length-1;i++)kb((NW_GOZ[i]+NW_GOZ[i+1])/2,AQ0+RD/2+0.3,Math.min(NW_GOZ[i+1]-NW_GOZ[i],RD)*0.4);
 for(let i=0;i<YAN_GOZ.length-1;i++){const q=(YAN_GOZ[i]+YAN_GOZ[i+1])/2,r=Math.min(YAN_GOZ[i+1]-YAN_GOZ[i],RD)*0.4;kb(AS0+RD/2+0.3,q,r);kb(AS1-RD/2-0.3,q,r);}
 // ---- son cemaat yeri: yüksek revak, yedi kubbe
 {const PH=8.2;koy('tas',revak('tas',AS1-AS0-2*t,PH,7,0.55,4.2,0.8),mat(AS0+t,0,PQ0));kutu('tas',AS0+t,AS1-t,PH,PH+0.7,PQ0-0.4,AQ1);
  kutu('tasKoyu',AS0+t-0.2,AS1-t+0.2,PH+0.7,PH+1.0,PQ0-0.6,PQ0+0.2);
  for(let i=0;i<7;i++){const s=(SC_GOZ[i]+SC_GOZ[i+1])/2,q=(PQ0+AQ1)/2,r=2.45;silindir('tas',s,q,r*1.1,r*1.1,PH+0.7,PH+1.5,16);kubbe('kursun',s,q,r,PH+1.5,18);alem(s,PH+1.5+r,q,0.36);}}
 // ---- şadırvan: sekizgen, sütunlu, kafesli, kubbeli
 {const s=EKS,q=(AQ0+RD+PQ0)/2,r=3.0;
  silindir('mermer',s,q,3.7,3.7,0,0.35,8);silindir('mermer',s,q,3.2,3.2,0.35,1.1,8);
  for(let i=0;i<8;i++){const a=i/8*TAU_+Math.PI/8;silindir('mermer',s+Math.cos(a)*r,q+Math.sin(a)*r,0.2,0.18,1.1,4.0,10);
   const b=a+Math.PI/8,px=s+Math.cos(b)*r*0.9,pz=q+Math.sin(b)*r*0.9,w=2*r*Math.sin(Math.PI/8)*0.86;const g=new THREE.PlaneGeometry(w,2.4);koy('kafes',g,mat(px,2.35,pz,Math.atan2(Math.cos(b),Math.sin(b))));}
  silindir('tas',s,q,3.4,3.4,4.0,4.8,8);silindir('tasKoyu',s,q,3.55,3.55,4.8,5.0,8);silindir('tas',s,q,2.9,2.9,5.0,5.4,16);kubbe('kursun',s,q,2.8,5.4,20);alem(s,8.2,q,0.5);}

 // ---- harim: çekirdek, korniş, pencere dizileri
 const HW=15;
 kutu('tas',HS0,HS1,0,HW,HQ0,HQ1);kutu('tasKoyu',HS0-0.4,HS1+0.4,HW,HW+0.5,HQ0-0.4,HQ1+0.4);
 kutu('tas',EKS-5.5,EKS+6.5,0,11,HQ1,GQ1);kutu('tasKoyu',EKS-5.8,EKS+6.8,11,11.4,HQ1,GQ1+0.3);   // mihrap çıkıntısı
 for(let q=HQ0+3.4;q<HQ1-2;q+=4.7)for(const[s,n]of[[HS1,1],[HS0,-1]]){pencere(s,9.4,q,n,0,1.5,2.9);pencere(s,12.6,q,n,0,0.8,1.5);}
 for(let s=HS0+3.2;s<HS1-2;s+=4.7){if(Math.abs(s-EKS-0.5)<6.5){pencere(s,12.6,GQ1,0,1,0.8,1.5);continue;}pencere(s,2.2,HQ1,0,1,1.5,2.9);pencere(s,9.4,HQ1,0,1,1.5,2.9);pencere(s,12.6,HQ1,0,1,0.8,1.5);}
 // ön cephe (son cemaat yerinde): ana kapı ve pencereler
 {const ni=new THREE.ShapeGeometry(sivri(2.6,5.4),8);koy('kapi',ni,mat(EKS,0,HQ0-0.05,Math.PI));for(const s of[EKS-9,EKS-4.5,EKS+4.5,EKS+9])pencere(s,1.4,HQ0,0,-1,1.4,2.8);
  for(const s of[EKS-11,EKS-5.5,EKS,EKS+5.5,EKS+11])pencere(s,10.2,HQ0,0,-1,1.3,2.6);}
 // ---- yan galeriler: iki katlı revak, eğik kurşun çatı
 for(const[s0,s1,n]of[[GS0,HS0,-1],[HS1,GS1,1]]){const so=n<0?s0:s1,L=GQ1-1-(HQ0+0.5);
  for(const[y0,h,goz]of[[0,4.2,9],[4.6,3.3,9]]){koy('tas',revak('tas',L,h,goz,0.8,h-2.4,0.6),mat(so-n*0.3,y0,HQ0+0.5,-Math.PI/2));}
  kutu('tas',s0,s1,4.2,4.6,HQ0+0.5,GQ1-1);kutu('tas',s0,s1,Y0,0,HQ0+0.5,GQ1-1);
  // eğik çatı
  const g=new THREE.BoxGeometry(s1-s0+0.8,0.25,L+0.6);koy('kursun',g,mat((s0+s1)/2,8.55,(HQ0+0.5+GQ1-1)/2,0,0,n*0.14));
  kutu('tasKoyu',n<0?s0-0.35:s1-0.05,n<0?s0+0.05:s1+0.35,7.9,8.2,HQ0+0.5,GQ1-1);}
 // ---- kubbe sistemi
 const QC_=QC,R0=8.75;
 kutu('tas',EKS-9.6,EKS+9.6,HW,25.4,QC_-9.6,QC_+9.6);
 // yarım kubbeler (dört yöne) ve altlarındaki pencereli kasnak
 for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const x=EKS+a*9.6,z=QC_+b*9.6,ry=Math.atan2(a,b);
  const kg=new THREE.CylinderGeometry(8.4,8.4,2.1,20,1,false,0,Math.PI);koy('tas',kg,mat(x,HW+1.05+0.5,z,ry-Math.PI/2));
  kubbe('kursun',x,z,8.2,HW+2.6,26,ry,true,0.95);
  for(let i=1;i<6;i++){const t=i/6*Math.PI,lx=-Math.cos(t),lz=Math.sin(t),c=Math.cos(ry),sn=Math.sin(ry);
   const wx=lx*c+lz*sn,wz=-lx*sn+lz*c;pencere(x+wx*8.42,HW+0.8,z+wz*8.42,wx,wz,0.7,1.4,0.12);}
  // eksedra küçük yarım kubbeleri
  for(const k of[-1,1]){const ex=x+(b?k*6.2:a*5.2),ez=z+(a?k*6.2:b*5.2);kubbe('kursun',ex,ez,2.6,HW+0.5,16,ry,true,0.9);}}
 // köşe kubbeleri
 for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=EKS+a*14.3,z=QC_+b*14.3;silindir('tas',x,z,4.5,4.5,HW,HW+1.3,16);kubbe('kursun',x,z,4.2,HW+1.3,20);alem(x,HW+1.3+4.2,z,0.42);
  for(let i=0;i<8;i++){const t=i/8*TAU_;pencere(x+Math.cos(t)*4.52,HW+0.15,z+Math.sin(t)*4.52,Math.cos(t),Math.sin(t),0.6,0.95,0.1);}}
 // ağırlık kuleleri
 for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=EKS+a*9.9,z=QC_+b*9.9;silindir('tas',x,z,1.7,1.6,HW,29,8);silindir('tasKoyu',x,z,1.85,1.85,29,29.3,8);kubbe('kursun',x,z,1.5,29.3,12);alem(x,30.8,z,0.3);}
 // harim köşe kuleleri (küçük)
 for(const[a,b]of[[HS0,HQ0],[HS1,HQ0],[HS0,HQ1],[HS1,HQ1]]){silindir('tas',a,b,1.2,1.1,HW,18,8);kubbe('kursun',a,b,1.05,18,10);alem(a,19.05,b,0.22);}
 // kasnak ve ana kubbe
 silindir('tas',EKS,QC_,9.45,9.45,25.4,27.3,32);silindir('tasKoyu',EKS,QC_,9.6,9.6,27.1,27.4,32);
 for(let i=0;i<24;i++){const t=i/24*TAU_;pencere(EKS+Math.cos(t)*9.47,25.55,QC_+Math.sin(t)*9.47,Math.cos(t),Math.sin(t),0.85,1.5,0.12);}
 for(let i=0;i<24;i++){const t=(i+0.5)/24*TAU_;kutu('tas',-0.35,0.35,25.4,27.3,-0.4,0.4,-t,EKS+Math.cos(t)*9.75,QC_+Math.sin(t)*9.75);}   // payandalar
 kubbe('kursun',EKS,QC_,R0,27.3,40,0,false,0.92);alem(EKS,27.3+R0*0.92-0.1,QC_,1.05);
 // ---- minareler: kare kaide, çokgen gövde, üç şerefe, kurşun külah
 for(const[s,q]of MIN){kutu('tas',s-2.2,s+2.2,Y0,9,q-2.2,q+2.2);kutu('tasKoyu',s-2.35,s+2.35,9,9.35,q-2.35,q+2.35);
  koy('tas',new THREE.CylinderGeometry(1.72,2.3,1.6,12),mat(s,10.15,q));
  silindir('tas',s,q,1.66,1.55,10.95,51,12);
  for(const y of[27,35.5,44]){koy('tasKoyu',new THREE.CylinderGeometry(2.4,1.58,1.4,16),mat(s,y-0.7,q));silindir('tas',s,q,2.42,2.42,y,y+0.16,16);
   koy('korkuluk',new THREE.CylinderGeometry(2.36,2.36,1.0,24,1,true),mat(s,y+0.66,q));silindir('tasKoyu',s,q,2.4,2.4,y+1.12,y+1.22,24,true);
   kandiller.push([s,y+1.0,q]);}
  silindir('tas',s,q,1.38,1.38,51,53,12);silindir('tasKoyu',s,q,1.6,1.6,52.8,53.1,12);koy('kursun',new THREE.ConeGeometry(1.72,7.6,12),mat(s,53.1+3.8,q));alem(s,60.6,q,0.75);}
}
const kandiller=[];

// ---------------------------------------------------------------- Mısır Çarşısı (dünya koordinatında)
// dünya koordinatında üçgen: A,B,C = [x,y,z,(u,v)]; N istenen yüz normali (sarım ona göre çevrilir)
function ucgen(k,A,B,C,N){const T=TP[k]||(TP[k]={P:[],N:[],U:[]});
 const e1x=B[0]-A[0],e1y=B[1]-A[1],e1z=B[2]-A[2],e2x=C[0]-A[0],e2y=C[1]-A[1],e2z=C[2]-A[2];
 if((e1y*e2z-e1z*e2y)*N[0]+(e1z*e2x-e1x*e2z)*N[1]+(e1x*e2y-e1y*e2x)*N[2]<0){const s=B;B=C;C=s;}
 for(const p of[A,B,C]){T.P.push(p[0],p[1],p[2]);T.N.push(N[0],N[1],N[2]);T.U.push(p[3]||0,p[4]||0);}}
const dortgen=(k,A,B,C,D,N)=>{ucgen(k,A,B,C,N);ucgen(k,A,C,D,N);};
function carsiKur(){if(!E.carsiR)return;const H=CH,yer=(x,y)=>hAt0(x,y);
 const C=CARSI,n=C.length;let alan=0;for(let i=0;i<n;i++){const a=C[i],b=C[(i+1)%n];alan+=a[0]*b[1]-b[0]*a[1];}const yon=alan>0?1:-1;
 // ---- dış cephe: köşeler kendi arazisinde, üstte korniş; kemerli lünet pencereler, dükkân ağızları, kırmızı tenteler
 for(let k=0;k<n;k++){if(CSKIP.has(k))continue;const a=C[k],b=C[(k+1)%n],ha=yer(a[0],a[1]),hb=yer(b[0],b[1]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)continue;
  const nx=yon*(b[1]-a[1])/L,ny=-yon*(b[0]-a[0])/L,N=[nx,0,ny];
  dortgen('tas',[a[0],ha-0.8,a[1]],[b[0],hb-0.8,b[1]],[b[0],hb+H,b[1]],[a[0],ha+H,a[1]],N);dortgen('golge',[a[0],ha-0.8,a[1]],[b[0],hb-0.8,b[1]],[b[0],hb+H,b[1]],[a[0],ha+H,a[1]],N);
  const ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
  koy('tasKoyu',new THREE.BoxGeometry(0.5,0.35,L+0.5),mat((a[0]+b[0])/2+nx*0.15,(ha+hb)/2+H+0.1,(a[1]+b[1])/2+ny*0.15,ang));
  if(L<5)continue;const m=Math.floor(L/4.6),st=L/m;
  for(let i=0;i<m;i++){const f=(i+0.5)*st/L,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,h=yer(x,y),ry=Math.atan2(nx,ny);
   const lw=st-1.0,lr=lw/2,ls=new THREE.Shape();ls.moveTo(-lr,0);ls.absarc(0,0,lr,Math.PI,0,true);ls.lineTo(-lr,0);
   koy('cam',new THREE.ShapeGeometry(ls,10),mat(x+nx*0.05,h+4.5,y+ny*0.05,ry));
   const lf=new THREE.Shape();lf.moveTo(-lr-0.4,0);lf.absarc(0,0,lr+0.4,Math.PI,0,true);lf.lineTo(lr,0);lf.absarc(0,0,lr,0,Math.PI,false);lf.lineTo(-lr-0.4,0);
   koy('tasKoyu',new THREE.ExtrudeGeometry(lf,{depth:0.18,bevelEnabled:false,curveSegments:10}),mat(x,h+4.5,y,ry));
   const dg=new THREE.PlaneGeometry(st-0.9,3.3),cell=(hs_(x,y)*3)|0,ua=dg.attributes.uv;for(let j=0;j<ua.count;j++)ua.setXY(j,(cell+2*ua.getX(j))/4,ua.getY(j));
   koy('dukkan',dg,mat(x+nx*0.04,h+1.75,y+ny*0.04,ry));
   kutu('tasKoyu',-0.35,0.35,h-0.3,h+4.5,-0.15,0.25,ry,x+(b[0]-a[0])/L*st/2+nx*0.05,y+(b[1]-a[1])/L*st/2+ny*0.05);
   koy('tente',new THREE.PlaneGeometry(st-0.5,1.9),mat(x+nx*0.9,h+3.25,y+ny*0.9,ry,1.05));}}
 // ---- çatı kapağı: çokgen, köşeler kendi yüksekliğinde
 {const tris=THREE.ShapeUtils.triangulateShape(C.map(q=>new THREE.Vector2(q[0],q[1])),[]);
  for(const tr of tris){const P=tr.map(i=>[C[i][0],yer(C[i][0],C[i][1])+H,C[i][1]]);ucgen('kursun',P[0],P[1],P[2],[0,1,0]);ucgen('golge',P[0],P[1],P[2],[0,1,0]);}}
 // ---- iç sokaklar: dükkân sıraları, beşik tonoz, kemer kuşakları, asma kandiller
 const R=KORH,SP=4,   /* tonoz tepesi (SP+R) ışıklığın altında kalsın */ P3=(k,t,nn,dy)=>{const[x,z]=AW(k,t,nn);return[x,yer(...AW(k,t,0))+dy,z];};
 const hm=(k,t)=>yer(...AW(k,t,0));
 // duvar dizisi: kol k, n=s tarafı, t0..t1; tepe: sabit SP ya da kubbe yayı (lünet)
 function duvar(k,s,t0,t1,tepe){const N3=[-s*k.n[0],0,-s*k.n[1]],L=t1-t0,m=Math.max(1,Math.round(L/3.4)),st=L/m;
  for(let i=0;i<m;i++){const a=t0+i*st,b=a+st,c=(hs_(...AW(k,a+st/2,s))*3)|0;
   const A=P3(k,a+0.25,s,0),B=P3(k,b-0.25,s,0),Bu=P3(k,b-0.25,s,3),Au=P3(k,a+0.25,s,3);
   A.push(c/4,0);B.push((c+2)/4,0);Bu.push((c+2)/4,1);Au.push(c/4,1);dortgen('dukkan',A,B,Bu,Au,N3);
   // ayaklar ve kuşak
   const[px,pz]=AW(k,a,s),py=hm(k,a),ry=Math.atan2(k.u[0],k.u[1]);kutu('tasKoyu',-0.28,0.28,py-0.2,py+3.3,-0.28,0.28,ry,px,pz);
   const[cx,cz]=AW(k,a+st/2,s-s*0.06),cy=hm(k,a+st/2);kutu('tasKoyu',-0.12,0.12,cy+3.0,cy+3.3,-st/2,st/2,ry,cx,cz);
   // üst duvar: 3 m'den tepeye (lünette yaya göre parçalı)
   const sg=tepe?6:1;for(let j=0;j<sg;j++){const u0=a+st*j/sg,u1=a+st*(j+1)/sg,y0=tepe?tepe(u0):SP,y1=tepe?tepe(u1):SP;
    dortgen('siva',P3(k,u0,s,3),P3(k,u1,s,3),P3(k,u1,s,y1),P3(k,u0,s,y0),N3);}
   {const rw=(hs_(...AW(k,a,s+7))*8)|0,A=P3(k,a+0.45,s-s*0.09,3.38),B=P3(k,b-0.45,s-s*0.09,3.38),Bu=P3(k,b-0.45,s-s*0.09,3.95),Au=P3(k,a+0.45,s-s*0.09,3.95);
    const u0=s>0?1:0,u1=1-u0;A.push(u0,1-(rw+1)/8);B.push(u1,1-(rw+1)/8);Bu.push(u1,1-rw/8);Au.push(u0,1-rw/8);/* n=+R duvarında t sola akar */dortgen('tabela',A,B,Bu,Au,N3);}}
  const[px,pz]=AW(k,t1,s),py=hm(k,t1);kutu('tasKoyu',-0.28,0.28,py-0.2,py+3.3,-0.28,0.28,Math.atan2(k.u[0],k.u[1]),px,pz);}
 // beşik tonoz: yarıçap R, üzengi SP; iç yüzü görünür
 const SEG=12;
 function tonoz(k,t0,t1){const L=t1-t0,m=Math.max(1,Math.round(L/2.5)),st=L/m;
  for(let i=0;i<m;i++){const a=t0+i*st,b=a+st;
   for(let j=0;j<SEG;j++){const q0=j/SEG*Math.PI,q1=(j+1)/SEG*Math.PI,qm=(q0+q1)/2,c=Math.cos(qm),s=Math.sin(qm);
    const N=[-c*k.n[0],-s,-c*k.n[1]];
    dortgen('siva',P3(k,a,R*Math.cos(q0),SP+R*Math.sin(q0)),P3(k,b,R*Math.cos(q0),SP+R*Math.sin(q0)),P3(k,b,R*Math.cos(q1),SP+R*Math.sin(q1)),P3(k,a,R*Math.cos(q1),SP+R*Math.sin(q1)),N);}}
  // kemer kuşakları ve kandiller
  for(let t=t0+3.4;t<t1-1;t+=6.8){const[x,z]=AW(k,t,0),y=hm(k,t),ry=Math.atan2(-k.n[1],k.n[0]);
   koy('almasik',new THREE.TorusGeometry(R-0.08,0.2,4,18,Math.PI),mat(x,y+SP,z,ry));
   const[lx,lz]=AW(k,t+3.4,0),ly=hm(k,t+3.4);if(t+3.4<t1-1){silindir('karanlik',lx,lz,0.015,0.015,ly+4.1,ly+SP+R-0.05,4);kubbe('lamba',lx,lz,0.2,ly+3.95,8,0,false,1);koy('lamba',new THREE.SphereGeometry(0.2,8,4,0,TAU_,Math.PI/2,Math.PI/2),mat(lx,ly+3.95,lz));lambalar.push([lx,ly+3.9,lz]);}}
  // taban taşı
  for(let i=0;i<m;i++){const a=t0+i*st,b=a+st;dortgen('tasKoyu',P3(k,a,-R,0.04),P3(k,b,-R,0.04),P3(k,b,R,0.04),P3(k,a,R,0.04),[0,1,0]);}}
 const[K1,K2]=KOL;
 tonoz(K1,R,K1.gt);tonoz(K2,R,K2.gt);
 duvar(K1,1,R,K1.gt);duvar(K1,-1,R,K1.gt);duvar(K2,1,R,K2.gt);duvar(K2,-1,R,K2.gt);
 // köşe: pandantifli (yelken) kubbe; kenar yayları kolların tonozuyla aynı
 {const RS=R*Math.SQRT2,G=10,hy=(t,nn)=>SP+Math.sqrt(Math.max(0,RS*RS-t*t-nn*nn));
  for(let i=0;i<G;i++)for(let j=0;j<G;j++){const t0=-R+2*R*i/G,t1=t0+2*R/G,n0=-R+2*R*j/G,n1=n0+2*R/G,tm=(t0+t1)/2,nm=(n0+n1)/2,ym=hy(tm,nm)-SP;
   const N=[-(tm*K1.u[0]+nm*K1.n[0])/RS,-ym/RS,-(tm*K1.u[1]+nm*K1.n[1])/RS];
   dortgen('siva',P3(K1,t0,n0,hy(t0,n0)),P3(K1,t1,n0,hy(t1,n0)),P3(K1,t1,n1,hy(t1,n1)),P3(K1,t0,n1,hy(t0,n1)),N);
   dortgen('tasKoyu',P3(K1,t0,n0,0.04),P3(K1,t1,n0,0.04),P3(K1,t1,n1,0.04),P3(K1,t0,n1,0.04),[0,1,0]);}
  // dış taraf lüneti (n=+R) ve arka lünet (t=-R): dükkânlı duvar, tepe yaya göre
  duvar(K1,1,-R,R,t=>hy(t,R));
  {const N3=[K1.u[0],0,K1.u[1]],m=2,st=2*R/m;for(let i=0;i<m;i++){const a=-R+i*st,b=a+st,c=(hs_(...AW(K1,-R,a))*3)|0;
    const A=P3(K1,-R,a+0.25,0),B=P3(K1,-R,b-0.25,0),Bu=P3(K1,-R,b-0.25,3),Au=P3(K1,-R,a+0.25,3);A.push(c/4,0);B.push((c+2)/4,0);Bu.push((c+2)/4,1);Au.push(c/4,1);dortgen('dukkan',A,B,Bu,Au,N3);
    for(let j=0;j<6;j++){const u0=a+st*j/6,u1=a+st*(j+1)/6;dortgen('siva',P3(K1,-R,u0,3),P3(K1,-R,u1,3),P3(K1,-R,u1,hy(-R,u1)),P3(K1,-R,u0,hy(-R,u0)),N3);}}}
  const[x,z]=AW(K1,0,0),y=hm(K1,0);lambalar.push([x,y+4.6,z]);silindir('karanlik',x,z,0.015,0.015,y+4.8,y+SP+RS-0.05,4);koy('lamba',new THREE.SphereGeometry(0.32,10,6),mat(x,y+4.6,z));
  // dışarıda: kasnaklı kurşun kubbe
  silindir('tas',x,z,4.6,4.6,y+H-0.2,y+H+0.7,20,true);kubbe('kursun',x,z,4.4,y+H+0.7,22);alem(x,y+H+0.7+4.4,z,0.45);}
 // ---- kolların sırtı: ışıklık duvarı, iki yana eğik kurşun örtü; iki yanda dükkân kubbeleri
 for(const k of KOL){const ang=Math.atan2(k.u[0],k.u[1]);
  for(let s=R+2.5;s<k.gt-1;s+=4){const[x,y]=AW(k,s,0),h=hm(k,s)+H;
   kutu('tas',-4.6,4.6,h-0.3,h+1.4,-2.05,2.05,ang,x,y);
   for(const q of[-1,1])koy('kursun',new THREE.BoxGeometry(5.3,0.22,4.1),mat(x+k.n[0]*q*2.3,h+2.55,y+k.n[1]*q*2.3,ang,0,q*0.5));
   for(const q of[-1,1]){const d=AW(k,s,q*7.6);if(!pip(d[0],d[1],C)||kenarUzak(d[0],d[1],C)<2.1)continue;const hh=yer(...d)+H;silindir('tas',d[0],d[1],1.85,1.85,hh,hh+0.5,12);kubbe('kursun',d[0],d[1],1.75,hh+0.5,14);}
   {const d=AW(k,s,-15.8);if(pip(d[0],d[1],C)&&kenarUzak(d[0],d[1],C)>2.1){const hh=yer(...d)+H;silindir('tas',d[0],d[1],1.85,1.85,hh,hh+0.5,12);kubbe('kursun',d[0],d[1],1.75,hh+0.5,14);}}}
  // ---- kol ucundaki kapı yapısı: taş alt kat, tuğla-taş almaşık üst kat, kırma çatı; ortada sivri kemerli geçit
  const tm=(k.gt+k.E)/2,dt=(k.E-k.gt)/2,[ex,ey]=AW(k,tm,0),h=hm(k,k.E-0.5),[g0,g1]=k.gn,cn=(g0+g1)/2,hw=(g1-g0)/2;
  const blok=(mk,n0,n1,y0,y1,d=0)=>{const[bx,by]=AW(k,tm,(n0+n1)/2);kutu(mk,-(n1-n0)/2-d,(n1-n0)/2+d,y0,y1,-dt-d,dt+d,ang,bx,by);};
  blok('tas',g0,-R,h-1.5,h+H+0.4);blok('tas',R,g1,h-1.5,h+H+0.4);blok('tas',-R,R,h+6.4,h+H+0.4);
  blok('tugla',g0,g1,h+H+0.4,h+H+5.2);blok('tasKoyu',g0,g1,h+H+5.2,h+H+5.6,0.4);
  {const[cx,cy]=AW(k,tm,cn);koy('kursun',new THREE.ConeGeometry(1,1,4,1).rotateY(Math.PI/4).scale(hw*1.5,2.6,dt*1.5),mat(cx,h+H+6.9,cy,ang+Math.PI/2*0));}
  for(const nn of[-R-0.01,R+0.01]){const s=Math.sign(nn),N3=[-s*k.n[0],0,-s*k.n[1]];dortgen('tas',P3(k,k.gt,nn,0),P3(k,k.E,nn,0),P3(k,k.E,nn,6.4),P3(k,k.gt,nn,6.4),N3);}
  // dış yüzde kemer çerçevesi ve alınlık; pencereler
  const[ax,ay]=AW(k,k.E+0.02,0),ry=Math.atan2(k.u[0],k.u[1]);
  const fr=sivri(2*R+0.9,7.6,0.5);fr.holes.push(sivriYol(2*R,7.2,0.5));koy('tasKoyu',new THREE.ExtrudeGeometry(fr,{depth:0.3,bevelEnabled:false,curveSegments:8}),mat(ax,h,ay,ry));
  koy('karanlik',new THREE.ShapeGeometry(sivriUst(2*R,7.2,6.4,0.5),8),mat(ax,h,ay,ry));
  for(const nn of[cn-hw*0.62,cn,cn+hw*0.62]){const[px,py]=AW(k,k.E+0.03,nn);pencere(px,h+H+1.6,py,k.u[0],k.u[1],1.1,1.9,0.18,'cam');}
  for(const nn of[(g0-R)/2,(g1+R)/2]){const[px,py]=AW(k,k.E+0.03,nn);pencere(px,h+3.2,py,k.u[0],k.u[1],1.2,2.4,0.2,'cam');}}
}
const lambalar=[];
// ---------------------------------------------------------------- Turhan Hatice Sultan Türbesi: taş gövde, sekizgen kasnaklı büyük kubbe, ek bölümlerde küçük kubbeler
function turbeKur(){const r=E.turbe;if(!r)return;const p=r.parts.find(p=>p.t==='box'&&p.c&&!p.z0);if(!p)return;const C=p.c,n=C.length;
 let y0=1e9;for(const q of C)y0=Math.min(y0,hAt0(q[0],q[1]));const B=9;
 let alan=0;for(let i=0;i<n;i++){const a=C[i],b=C[(i+1)%n];alan+=a[0]*b[1]-b[0]*a[1];}const yon=alan>0?1:-1;
 for(let k=0;k<n;k++){const a=C[k],b=C[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)continue;const nx=yon*(b[1]-a[1])/L,ny=-yon*(b[0]-a[0])/L,N=[nx,0,ny],ha=hAt0(a[0],a[1]),hb=hAt0(b[0],b[1]);
  for(const mk of['tas','golge'])dortgen(mk,[a[0],Math.min(ha,y0)-0.8,a[1]],[b[0],Math.min(hb,y0)-0.8,b[1]],[b[0],y0+B,b[1]],[a[0],y0+B,a[1]],N);
  koy('tasKoyu',new THREE.BoxGeometry(0.5,0.4,L+0.5),mat((a[0]+b[0])/2+nx*0.15,y0+B+0.1,(a[1]+b[1])/2+ny*0.15,Math.atan2(b[0]-a[0],b[1]-a[1])));
  const m=Math.floor(L/4.2);for(let i=0;i<m;i++){const f=(i+0.5)/m,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;pencere(x+nx*0.02,Math.max(hAt0(x,y),y0)+1.2,y+ny*0.02,nx,ny,1.2,2.4,0.2,'cam');pencere(x+nx*0.02,y0+5.6,y+ny*0.02,nx,ny,0.8,1.5,0.15,'cam');}}
 {const tris=THREE.ShapeUtils.triangulateShape(C.map(q=>new THREE.Vector2(q[0],q[1])),[]);for(const tr of tris){const P=tr.map(i=>[C[i][0],y0+B,C[i][1]]);ucgen('tas',P[0],P[1],P[2],[0,1,0]);ucgen('golge',P[0],P[1],P[2],[0,1,0]);}}
 // ana kubbe bloğu
 const ry=Math.atan2(-TA[1],TA[0]),[mx,mz]=TURBE_K,ma=22.2,mb=10.4;
 kutu('tas',-8,8,y0+B-0.5,y0+B+2.6,-8,8,ry,mx,mz);kutu('tasKoyu',-8.3,8.3,y0+B+2.6,y0+B+2.95,-8.3,8.3,ry,mx,mz);
 for(const[ua,ub]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=TA[0]*ua+TB[0]*ub,ny=TA[1]*ua+TB[1]*ub;for(const k of[-4,0,4]){const ox=mx+nx*8.02+(TA[0]*ub+TB[0]*ua)*k,oy=mz+ny*8.02+(TA[1]*ub+TB[1]*ua)*k;pencere(ox,y0+B+0.3,oy,nx,ny,0.9,1.7,0.16,'cam');}}
 koy('tas',new THREE.CylinderGeometry(7.3,7.5,1.9,8),mat(mx,y0+B+3.9,mz,ry+Math.PI/8));
 for(let i=0;i<8;i++){const a=ry+i/8*TAU_,cx=Math.sin(a),cz=Math.cos(a);pencere(mx+cx*7.05,y0+B+3.1,mz+cz*7.05,cx,cz,0.8,1.4,0.12,'cam');}
 kubbe('kursun',mx,mz,7.0,y0+B+4.85,32,0,false,0.95);alem(mx,y0+B+4.85+6.65,mz,0.8);
 // küçük kubbeler: ana bloğun dışında kalan, tabanın içindeki 6,5 m'lik gözler
 for(let a=3.4;a<43;a+=6.5)for(let b=3.4;b<27;b+=6.5){if(Math.abs(a-ma)<10.5&&Math.abs(b-mb)<10.5)continue;
  if(![[-2.9,-2.9],[2.9,-2.9],[2.9,2.9],[-2.9,2.9]].every(([da,db])=>pip(...TW(a+da,b+db),C)))continue;
  const[x,z]=TW(a,b);silindir('tas',x,z,2.95,2.95,y0+B,y0+B+0.6,12);kubbe('kursun',x,z,2.75,y0+B+0.6,16);alem(x,y0+B+0.6+2.75,z,0.3);}}
const hs_=(x,y)=>{let h=Math.imul((x*73.13|0)^Math.imul(y*91.7|0,0x27d4eb2d),0x85ebca6b);h^=h>>>13;return((h>>>0)%1000)/1000;};

// ---------------------------------------------------------------- tezgâhlar
function tezgahKur(){for(const[s,q,a,tur]of TEZGAH){const[x,y]=W(s,q),h=hAt(x,y),ry=ROT+a;
  if(tur==='simit'){// kırmızı, camlı simit arabası
   kutu('kirmizi',-0.9,0.9,h+0.45,h+1.05,-0.5,0.5,ry,x,y);kutu('cam',-0.85,0.85,h+1.05,h+1.75,-0.45,0.45,ry,x,y);kutu('kirmizi',-0.95,0.95,h+1.75,h+1.85,-0.55,0.55,ry,x,y);
   for(const k of[-0.6,0.6])silindir('karanlik',x+Math.cos(ry)*k,y-Math.sin(ry)*k,0.28,0.28,h,h+0.08,10);
   for(let i=0;i<6;i++){const g=new THREE.TorusGeometry(0.13,0.045,5,10);koy('ahsap',g,mat(x+Math.cos(ry)*(-0.6+i*0.24),h+1.12,y-Math.sin(ry)*(-0.6+i*0.24),ry,Math.PI/2));}continue;}
  // yem tezgâhı: masa, dört direk, kırmızı tepe, yem tabakları
  kutu('ahsap',-0.7,0.7,h+0.78,h+0.86,-0.4,0.4,ry,x,y);
  for(const[i,j]of[[-0.65,-0.35],[0.65,-0.35],[-0.65,0.35],[0.65,0.35]]){const px=x+Math.cos(ry)*i+Math.sin(ry)*j,py=y-Math.sin(ry)*i+Math.cos(ry)*j;silindir('karanlik',px,py,0.03,0.03,h,h+2.1,6);}
  kutu('kirmizi',-0.85,0.85,h+2.1,h+2.22,-0.55,0.55,ry,x,y);koy('kirmizi',new THREE.ConeGeometry(1.0,0.4,4,1).rotateY(Math.PI/4).scale(1,1,0.66),mat(x,h+2.42,y,ry));
  for(let i=0;i<4;i++){const px=x+Math.cos(ry)*(-0.45+i*0.3),py=y-Math.sin(ry)*(-0.45+i*0.3);silindir('boya',px,py,0.12,0.13,h+0.86,h+0.9,10);silindir('altin',px,py,0.1,0.07,h+0.9,h+0.95,10);}}}

// ---------------------------------------------------------------- kur
function kur(sc){hazirla();kancala();const M=malzemeler();
 // merdiven basamak sayıları: alt uçtaki araziye göre
 for(const m of MERD){let s,q;if(m.yon==='q-'){s=(m.s0+m.s1)/2;q=m.ust-3;}else{q=(m.q0+m.q1)/2;s=m.ust+(m.yon==='s+'?3:-3);}
  const ha=hAt0(...W(s,q));m.n=Math.max(0,Math.round((PL-ha)/RISE));}
 let lo=PL;for(const[s,q]of[[AS0,AQ0],[AS1,AQ0],[GS0,GQ1],[GS1,GQ1],[AS0,AQ1],[AS1,AQ1],[EKS,AQ0-4]])lo=Math.min(lo,hAt0(...W(s,q)));
 const Y0=lo-PL-0.8;
 const cami=new THREE.Group();cami.name='YeniCami';cami.position.set(IC[0],PL,IC[1]);cami.rotation.y=ROT;
 camiKur(Y0);bitir(cami,M);sc.add(cami);cami.updateMatrixWorld(true);for(const ch of cami.children)ch.updateMatrix();
 // şerefe kandilleri (gece yanan küçük noktalar)
 {const g=new THREE.BufferGeometry(),v=[];for(const[s,y,q]of kandiller)for(let i=0;i<16;i++){const t=i/16*TAU_;v.push(s+Math.cos(t)*2.4,y,q+Math.sin(t)*2.4);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const pm=new THREE.PointsMaterial({color:0xffd27a,size:0.45,transparent:true,opacity:0});const pt=new THREE.Points(g,pm);cami.add(pt);M.kandilN=pm;}
 const dunya=new THREE.Group();dunya.name='MisirCarsisi';carsiKur();try{turbeKur();}catch(e){console.warn('Eminönü türbe',e);}tezgahKur();bitir(dunya,M);sc.add(dunya);
 E.o=[cami,dunya];kusKur(sc);}

// ---------------------------------------------------------------- güvercinler
// Üç sürü: taç kapı merdiveni önü, çarşı kapısı önü, meydanın kuzey ucu. Yerdeyken yem gagalar, ağır ağır yürür;
// oyuncu koşarak ya da araçla yaklaşınca (veya ateş edilince) havalanır, meydanın üstünde döner, birkaç saniye sonra geri konar.
const SURU=[{m:W(EKS,-25.5),r:7,n:70},{m:[4733,11991.48],r:6,n:45},{m:W(22,-28),r:6,n:40}];
function kusKur(sc){const K=[];for(const S of SURU)for(let i=0;i<S.n;i++){const a=Math.random()*TAU_,d=Math.sqrt(Math.random())*S.r;
  K.push({S,x:S.m[0]+Math.cos(a)*d,y:S.m[1]+Math.sin(a)*d,z:0,a:Math.random()*TAU_,uc:0,vx:0,vy:0,vz:0,t:Math.random()*5,ft:0,gaga:Math.random()*3,tx:0,ty:0});}
 const N=K.length;
 const govde=new THREE.SphereGeometry(0.1,6,4).scale(1.7,0.95,1);govde.translate(0,0.13,0);
 const bas=new THREE.SphereGeometry(0.058,6,4);bas.translate(0.15,0.24,0);
 const kuyruk=new THREE.BoxGeometry(0.14,0.02,0.09);kuyruk.translate(-0.2,0.12,0);
 const gg=[govde,bas,kuyruk].map(g=>g.toNonIndexed());const P=[],Nn=[],C=[];
 const renk=[[0.56,0.58,0.64],[0.42,0.45,0.5],[0.34,0.36,0.4]];
 gg.forEach((g,gi)=>{const pa=g.attributes.position,na=g.attributes.normal;for(let i=0;i<pa.count;i++){P.push(pa.getX(i),pa.getY(i),pa.getZ(i));Nn.push(na.getX(i),na.getY(i),na.getZ(i));C.push(...renk[gi]);}});
 const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
 const gm=new THREE.MeshLambertMaterial({vertexColors:true}),wm=new THREE.MeshLambertMaterial({color:0x7d838d,side:THREE.DoubleSide});
 const govM=new THREE.InstancedMesh(bg,gm,N),kanatG=new THREE.PlaneGeometry(0.1,0.26).rotateX(-Math.PI/2).translate(0,0,0.13),kanM=new THREE.InstancedMesh(kanatG,wm,N*2);
 for(const m of[govM,kanM]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;sc.add(m);}
 E.kus={K,govM,kanM};}
const O3=new THREE.Object3D();O3.rotation.order='YXZ';
function kusTick(dt){const Kd=E.kus;if(!Kd)return;const px=player.x,py=player.y,d0=Math.hypot(px-IC[0],py-IC[1]);
 const gor=d0<260;Kd.govM.visible=Kd.kanM.visible=gor;if(!gor)return;
 const arac=player.car,hiz=arac?Math.hypot(arac.vx||0,arac.vy||0):(keys&&(keys.ShiftLeft||keys.ShiftRight)?5:1.5);
 const urk=arac?(hiz>2?9:4):(hiz>3?3.2:1.6);
 let i=0;for(const b of Kd.K){b.t+=dt;
  const dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy);
  if(!b.uc&&d<urk){// havalan: komşular da kalkar
   for(const c of Kd.K)if(!c.uc&&Math.hypot(c.x-b.x,c.y-b.y)<5){c.uc=1;c.ft=0;const a=Math.atan2(c.y-py,c.x-px)+(Math.random()-0.5)*1.2;c.vx=Math.cos(a)*(4+Math.random()*2);c.vy=Math.sin(a)*(4+Math.random()*2);c.vz=3.5+Math.random()*2;c.don=5+Math.random()*5;}}
  if(b.uc===1){b.ft+=dt;const S=b.S;// dönerek yüksel
   const cx=S.m[0],cy=S.m[1],rx=b.x-cx,ry=b.y-cy,rr=Math.hypot(rx,ry)||1,tan=[-ry/rr,rx/rr];
   const hedefZ=7+((i*37)%5);b.vz+=((hedefZ-b.z)*0.8-b.vz)*Math.min(1,dt*1.5);
   b.vx+=(tan[0]*6+(-rx/rr)*(rr-14)*0.25-b.vx)*Math.min(1,dt*0.9);b.vy+=(tan[1]*6+(-ry/rr)*(rr-14)*0.25-b.vy)*Math.min(1,dt*0.9);
   if(b.ft>b.don){b.uc=2;const a=Math.random()*TAU_,dd=Math.sqrt(Math.random())*S.r;b.tx=S.m[0]+Math.cos(a)*dd;b.ty=S.m[1]+Math.sin(a)*dd;}}
  else if(b.uc===2){// konmak için süzül
   const ex=b.tx-b.x,ey=b.ty-b.y,ed=Math.hypot(ex,ey)||1,sp=Math.min(6,ed*1.2+1);b.vx+=(ex/ed*sp-b.vx)*Math.min(1,dt*2);b.vy+=(ey/ed*sp-b.vy)*Math.min(1,dt*2);
   b.vz+=((-b.z*0.9)-b.vz)*Math.min(1,dt*2);if(ed<0.4&&b.z<0.3){b.uc=0;b.z=0;b.vx=b.vy=b.vz=0;}}
  else{// yerde: gagala, ara sıra birkaç adım
   b.gaga-=dt;if(b.gaga<0){b.gaga=0.6+Math.random()*2.5;if(Math.random()<0.5)b.a+=(Math.random()-0.5)*2;b.yur=Math.random()<0.5?0.5+Math.random():0;}
   if(b.yur>0){b.yur-=dt;const nx=b.x+Math.cos(b.a)*0.35*dt,ny=b.y+Math.sin(b.a)*0.35*dt;if(Math.hypot(nx-b.S.m[0],ny-b.S.m[1])<b.S.r+2){b.x=nx;b.y=ny;}else b.a+=Math.PI;}}
  if(b.uc){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=Math.max(0,b.z+b.vz*dt);if(Math.hypot(b.vx,b.vy)>0.3)b.a=Math.atan2(b.vy,b.vx);}
  const g=hAt(b.x,b.y),pk=!b.uc&&b.yur<=0?Math.max(0,Math.sin(b.t*9+i))*0.35:0;
  O3.position.set(b.x,g+b.z,b.y);O3.rotation.set(0,-b.a,b.uc?Math.max(-0.4,Math.min(0.4,-b.vz*0.06)):-pk);O3.scale.setScalar(1);O3.updateMatrix();Kd.govM.setMatrixAt(i,O3.matrix);
  const ac=b.uc?Math.sin(b.t*(b.uc===2?16:24)+i)*1.0:0;
  for(const k of[-1,1]){O3.position.set(b.x,g+b.z+0.2,b.y);O3.rotation.set(k*(b.uc?ac:0.12),-b.a,0);O3.scale.set(1,1,k);O3.updateMatrix();Kd.kanM.setMatrixAt(i*2+(k>0?1:0),O3.matrix);}
  O3.scale.set(1,1,1);
  i++;}
 Kd.govM.instanceMatrix.needsUpdate=true;Kd.kanM.instanceMatrix.needsUpdate=true;}

// ---------------------------------------------------------------- bağlama
HOOK.sync3.push(sc=>{kancala();if(!E.o){const d=Math.hypot(player.x-IC[0],player.y-IC[1]);if(d<900&&(!E.denT||T>E.denT)){E.denT=T+3;try{kur(sc);}catch(e){console.warn('Eminönü',e);E.o=[];}}return;}
 const k=DARK,M=E.mats;if(!M||E.kSon===k)return;E.kSon=k;
 for(const m of[M.tas,M.tasKoyu,M.mermer,M.tugla])m.emissiveIntensity=k*0.4;M.kursun.emissiveIntensity=k*0.3;M.kafes.emissiveIntensity=k*0.7;M.cam.emissiveIntensity=k*0.8;
 M.dukkan.emissiveIntensity=0.3+k*0.6;M.tabela.emissiveIntensity=k*0.6;M.siva.emissiveIntensity=k*0.25;M.almasik.emissiveIntensity=k*0.25;if(M.kandilN)M.kandilN.opacity=k;});
HOOK.tick.push(dt=>{try{kusTick(Math.min(dt||0.033,0.05));}catch(e){}});
window.EMINONU={E,W,L_,IC,ekH,kancala,sekiIc,MERD};
})();
