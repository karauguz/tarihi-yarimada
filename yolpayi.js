'use strict';
/* Yol payı: hiçbir bina ve ağaç yola taşmaz.
   Haritadaki bina çokgenleri (OSM) gerçek yerinde durur ama oyunda yollar sınıfına göre sabit genişlikte çizilir (RW);
   dar sokaklarda bu şerit binaların içine girer. Bina kurulmadan önce çokgeninin yola giren kısmı geri çekilir:
   kenarlar 0,75 m'de bir örneklenir, şeridin içinde kalan her nokta en yakın yol ekseninden dışarı, şeridin kenarına itilir,
   sonra çokgen sadeleştirilir. Pay: araç yollarında asfalt + bordür taşı (RW/2 + 0,4 m), trafiğe kapalı yollarda döşeme (RW/2),
   patika ve merdivenlerde 1,5 m. Kaldırım binanın altında kalabilir (dar sokakta kaldırım daralır), asfalt kalmaz.
   Ekseni binanın içinden geçen yol (pasaj, kemer altı) o binayı kırpmaz. Kırpınca çok küçülen ya da şeride düşen bina kaldırılır.
   Ağaçlar: gövde asfalt, döşeme ya da patika şeridindeyse en yakın boş kenara (kaldırıma) itilir; yer yoksa ağaç konmaz.
   Cami ve kiliselerin ana gövdesi de kırpılır (kubbe ve minareler yerinde kalır); Galata Kulesi ve surlar kırpılmaz. */
(function(){
const G=16,ORN=0.75;
let SEG=null,GW_=0,GH_=0,GRD=null;
const Y={istat:{neden:{},izgara:0,bolunen:0,bina:0,kirpilan:0,kaldirilan:0,pasaj:0,agac:0,itilen:0,silinen:0}};
// yol şeridinin yarı genişliği (bina payı)
// kuleye bakan caddeler (kulecaddeleri.js) kendi payını verebilir: gerçek sokak genişliği
function pay(r){const oz=window.KULECADDELERI&&KULECADDELERI.find(C=>C.NI===r.n&&C.pay);if(oz)return oz.pay;return r.c>=9?1.5:r.x?RW[r.c]/2:RW[r.c]/2+0.4;}
function kur(){if(SEG)return;SEG=[];
 for(const r of ROADS){if(r.b)continue;const h=pay(r);   // köprü güverteleri suyun üstünde: bina yok
  for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i];if(a[0]===b[0]&&a[1]===b[1])continue;SEG.push({ax:a[0],ay:a[1],bx:b[0],by:b[1],h,r});}}
 GW_=Math.ceil(WX/G)+1;GH_=Math.ceil(WY/G)+1;GRD=Array.from({length:GW_*GH_},()=>[]);
 SEG.forEach((s,k)=>{const m=s.h+0.5,i0=Math.max(0,Math.floor((Math.min(s.ax,s.bx)-m)/G)),i1=Math.min(GW_-1,Math.floor((Math.max(s.ax,s.bx)+m)/G)),
  j0=Math.max(0,Math.floor((Math.min(s.ay,s.by)-m)/G)),j1=Math.min(GH_-1,Math.floor((Math.max(s.ay,s.by)+m)/G));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)GRD[j*GW_+i].push(k);});}
function hucre(x,y){const i=Math.min(GW_-1,Math.max(0,Math.floor(x/G))),j=Math.min(GH_-1,Math.max(0,Math.floor(y/G)));return GRD[j*GW_+i];}
// (x,y) için en derin şerit ihlali: {d: derinlik (>0 içeride), nx,ny: dışarı yön}. ek: şeride eklenecek pay
function ihlal(x,y,haric,ek=0,liste){const c=liste||hucre(x,y);let en=null,ed=0;
 for(const k of c){const s=SEG[k];if(haric&&haric.has(s.r))continue;const dx=s.bx-s.ax,dy=s.by-s.ay,L2=dx*dx+dy*dy,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(y-s.ay)*dy)/L2));
  const px=s.ax+dx*t,py=s.ay+dy*t,d=Math.hypot(x-px,y-py),dd=s.h+ek-d;if(dd<=ed)continue;ed=dd;
  let nx,ny;if(d>1e-4){nx=(x-px)/d;ny=(y-py)/d;}else{const L=Math.sqrt(L2);nx=-dy/L;ny=dx/L;}
  en={d:dd,nx,ny,s};}
 return en;}
function noktaSeg(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-9,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L2));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
// iki doğru parçası arasındaki en kısa uzaklık
function segSeg(ax,ay,bx,by,cx,cy,dx,dy){const o=(px,py,qx,qy,rx,ry)=>(qx-px)*(ry-py)-(qy-py)*(rx-px);
 const d1=o(ax,ay,bx,by,cx,cy),d2=o(ax,ay,bx,by,dx,dy),d3=o(cx,cy,dx,dy,ax,ay),d4=o(cx,cy,dx,dy,bx,by);
 if(d1*d2<0&&d3*d4<0)return 0;
 return Math.min(noktaSeg(ax,ay,cx,cy,dx,dy),noktaSeg(bx,by,cx,cy,dx,dy),noktaSeg(cx,cy,ax,ay,bx,by),noktaSeg(dx,dy,ax,ay,bx,by));}
function alan(p){let a=0;for(let i=0,n=p.length;i<n;i++){const q=p[i],r=p[(i+1)%n];a+=q[0]*r[1]-r[0]*q[1];}return a/2;}
function cevre(p){let c=0;for(let i=0,n=p.length;i<n;i++){const q=p[i],r=p[(i+1)%n];c+=Math.hypot(r[0]-q[0],r[1]-q[1]);}return c;}
function kesisir(a,b,c,d){const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);return((d1>0)!==(d2>0))&&((d3>0)!==(d4>0))&&d1*d2<0&&d3*d4<0;}
function basit(p){const n=p.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(kesisir(p[i],p[(i+1)%n],p[j],p[(j+1)%n]))return false;}return true;}
function sadelestir(p,tol){let q=p.slice(),deg=true;
 while(deg&&q.length>3){deg=false;
  for(let i=0;i<q.length&&q.length>3;i++){const a=q[(i-1+q.length)%q.length],b=q[i],c=q[(i+1)%q.length];
   const dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy);const e=L<1e-6?Math.hypot(b[0]-a[0],b[1]-a[1]):Math.abs((b[0]-a[0])*dy-(b[1]-a[1])*dx)/L;
   if(e<tol||Math.hypot(b[0]-a[0],b[1]-a[1])<0.05){q.splice(i,1);i--;deg=true;}}}
 return q;}
// çokgenin çevresindeki (bbox + pay) yol parçaları: bir binanın bütün denetimleri bu kısa listeyle yapılır
function adaylar(b,ek=0){const set=new Set(),out=[];
 for(let j=Math.max(0,Math.floor(b[1]/G));j<=Math.min(GH_-1,Math.floor(b[3]/G));j++)for(let i=Math.max(0,Math.floor(b[0]/G));i<=Math.min(GW_-1,Math.floor(b[2]/G));i++)
  for(const k of GRD[j*GW_+i]){if(set.has(k))continue;set.add(k);const s=SEG[k],m=s.h+ek;
   if(Math.max(s.ax,s.bx)+m<b[0]||Math.min(s.ax,s.bx)-m>b[2]||Math.max(s.ay,s.by)+m<b[1]||Math.min(s.ay,s.by)-m>b[3])continue;out.push(k);}
 return out;}
// ekseni çokgenin içinden geçen yollar (pasaj): bunlar bu binayı kırpmaz
function pasajlar(pts,b,A){const set=new Set();
 for(const k of A){const s=SEG[k];if(set.has(s.r))continue;
   if(Math.max(s.ax,s.bx)<b[0]||Math.min(s.ax,s.bx)>b[2]||Math.max(s.ay,s.by)<b[1]||Math.min(s.ay,s.by)>b[3])continue;const L=Math.hypot(s.bx-s.ax,s.by-s.ay),n=Math.max(1,Math.ceil(L/1.5));let ic=0;
   for(let q=0;q<=n;q++){const t=q/n;if(pip(s.ax+(s.bx-s.ax)*t,s.ay+(s.by-s.ay)*t,pts))ic++;}
   if(ic*L/n>=3)set.add(s.r);}
 return set;}
// İkinci yol: ızgara. Çokgen 0,25 m'lik hücrelere dökülür, şeritteki hücreler silinir, kalan her parçanın (4-komşu)
// dış sınırı hücre kenarlarından çıkarılıp sadeleştirilir. Kavşak köşelerinde ve yolun binayı ikiye böldüğü yerde kullanılır.
function izgaraKirp(pts,haric,sg,A){const b=bbox(pts),Rz=(b[2]-b[0])*(b[3]-b[1])>150?0.5:0.25,x0=b[0]-Rz,y0=b[1]-Rz,w=Math.ceil((b[2]-b[0])/Rz)+3,h=Math.ceil((b[3]-b[1])/Rz)+3;
 if(w*h>360000)return null;
 const M=new Uint8Array(w*h);
 for(let j=0;j<h;j++){const cy=y0+(j+0.5)*Rz;
  // satır taraması: çokgen kenarlarının bu satırı kestiği x'ler
  const xs=[];for(let i=0,n=pts.length;i<n;i++){const a=pts[i],c=pts[(i+1)%n];if((a[1]>cy)!==(c[1]>cy))xs.push(a[0]+(cy-a[1])*(c[0]-a[0])/(c[1]-a[1]));}
  xs.sort((p,q)=>p-q);
  for(let k=0;k+1<xs.length;k+=2){const i0=Math.max(0,Math.ceil((xs[k]-x0)/Rz-0.5)),i1=Math.min(w-1,Math.floor((xs[k+1]-x0)/Rz-0.5));
   for(let i=i0;i<=i1;i++)M[j*w+i]=1;}}
 // şerit hücrelerini sil: her yol parçası yalnız kendi kapsülünün kutusundaki hücrelere bakar
 for(const k of A){const s=SEG[k];if(haric&&haric.has(s.r))continue;const m=s.h+0.05,dx=s.bx-s.ax,dy=s.by-s.ay,L2=dx*dx+dy*dy;
  const i0=Math.max(0,Math.floor((Math.min(s.ax,s.bx)-m-x0)/Rz)),i1=Math.min(w-1,Math.ceil((Math.max(s.ax,s.bx)+m-x0)/Rz));
  const j0=Math.max(0,Math.floor((Math.min(s.ay,s.by)-m-y0)/Rz)),j1=Math.min(h-1,Math.ceil((Math.max(s.ay,s.by)+m-y0)/Rz));
  for(let j=j0;j<=j1;j++){const cy=y0+(j+0.5)*Rz;for(let i=i0;i<=i1;i++){const c=j*w+i;if(!M[c])continue;const cx=x0+(i+0.5)*Rz,
   t=Math.max(0,Math.min(1,((cx-s.ax)*dx+(cy-s.ay)*dy)/L2)),ex=cx-s.ax-dx*t,ey=cy-s.ay-dy*t;if(ex*ex+ey*ey<m*m)M[c]=0;}}}
 const L=new Int32Array(w*h),out=[];let et=0;
 for(let s=0;s<w*h;s++){if(!M[s]||L[s])continue;et++;const yig=[s],hc=[];L[s]=et;
  while(yig.length){const c=yig.pop();hc.push(c);const i=c%w,j=(c/w)|0;
   for(const d of[i>0?c-1:-1,i<w-1?c+1:-1,j>0?c-w:-1,j<h-1?c+w:-1])if(d>=0&&M[d]&&!L[d]){L[d]=et;yig.push(d);}}
  if(hc.length*Rz*Rz<12)continue;
  // sınır kenarları (köşe ızgarası), içerisi solda
  const K=(i,j)=>j*(w+1)+i,E=new Map();const ekle=(a,b)=>{(E.get(a)||E.set(a,[]).get(a)).push(b);};
  for(const c of hc){const i=c%w,j=(c/w)|0,ic=d=>d>=0&&L[d]===et;
   if(!(j>0&&ic(c-w)))ekle(K(i+1,j),K(i,j));
   if(!(j<h-1&&ic(c+w)))ekle(K(i,j+1),K(i+1,j+1));
   if(!(i>0&&ic(c-1)))ekle(K(i,j),K(i,j+1));
   if(!(i<w-1&&ic(c+1)))ekle(K(i+1,j+1),K(i+1,j));}
  let en=null,ea=0;
  for(const[bas]of E){while(E.get(bas)&&E.get(bas).length){const hal=[];let k=bas,g=0;
    do{const l=E.get(k);if(!l||!l.length)break;const nx=l.pop();hal.push([x0+(k%(w+1))*Rz,y0+((k/(w+1))|0)*Rz]);k=nx;}while(k!==bas&&++g<100000);
    if(hal.length>=3){const Ah=Math.abs(alan(hal));if(Ah>ea){ea=Ah;en=hal;}}}}
  if(!en)continue;// önce düz koşulardaki ara köşeleri at (O(n)), sonra merdiveni sadeleştir
  const dz=[];for(let i=0,n=en.length;i<n;i++){const a=en[(i-1+n)%n],b=en[i],c=en[(i+1)%n];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])!==0)dz.push(b);}
  let p=sadelestir(dz,Rz*0.8);if(Math.sign(alan(p))!==sg)p.reverse();
  const Ap=Math.abs(alan(p));if(p.length<3||Ap<12||Ap/cevre(p)<0.6||!basit(p))continue;
  let kalan=false;for(let i=0;i<p.length&&!kalan;i++){const a=p[i],c=p[(i+1)%p.length];for(let q=0;q<4;q++){const v=ihlal(a[0]+(c[0]-a[0])*q/4,a[1]+(c[1]-a[1])*q/4,haric,0,A);if(v&&v.d>0.3){kalan=true;break;}}}
  if(!kalan)out.push(p);}
 return out;}
// bina çokgeni: dokunulmadıysa aynı dizi, kırpıldıysa yeni dizi, kaldırılacaksa null
Y.bina=function(pts){const r=Y.parcalar(pts);return r.length?r[0]:null;};
// bina çokgeninin yoldan arta kalan parçaları: [pts] dokunulmadı, [p] kırpıldı, [p1,p2] yol binayı böldü, [] kaldırılacak
Y.parcalar=function(pts){kur();Y.istat.bina++;const n=pts.length,b=bbox(pts);
 // hızlı ret: hiçbir kenar örneği şeritte değil
 const A=adaylar(b,1);if(!A.length)return[pts];
 let var_=false;
 for(let i=0;i<n&&!var_;i++){const a=pts[i],c=pts[(i+1)%n];for(const k of A){const s=SEG[k];if(segSeg(a[0],a[1],c[0],c[1],s.ax,s.ay,s.bx,s.by)<s.h-0.05){var_=true;break;}}}
 if(!var_)return[pts];
 const haric=pasajlar(pts,b,A);if(haric.size)Y.istat.pasaj++;
 const a0=alan(pts),sg=Math.sign(a0);
 // kenarı örnekle; ilk tur her kenarın yalnız kendi yakınındaki yol parçalarıyla denenir
 let p=[],akt=[];for(let i=0;i<n;i++){const a=pts[i],c=pts[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]),m=Math.max(1,Math.ceil(L/ORN));
  const Ak=A.filter(k=>{const s=SEG[k];return segSeg(a[0],a[1],c[0],c[1],s.ax,s.ay,s.bx,s.by)<s.h;});
  for(let q=0;q<m;q++){const t=q/m,u=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];p.push(u);
   if(Ak.length){const v=ihlal(u[0],u[1],haric,0,Ak);if(v&&v.d>0.01){u[0]+=v.nx*(v.d+0.03);u[1]+=v.ny*(v.d+0.03);akt.push(u);}}}}
 for(let it=0;it<9&&akt.length;it++){const sonra=[];
  for(const q of akt){const v=ihlal(q[0],q[1],haric,0,A);if(v&&v.d>0.01){q[0]+=v.nx*(v.d+0.03);q[1]+=v.ny*(v.d+0.03);sonra.push(q);}}
  akt=sonra;}
 // düz kalan örnekleri tek geçişte at
 {const q=[];for(let i=0;i<p.length;i++){const a=q.length?q[q.length-1]:p[p.length-1],b=p[i],c=p[(i+1)%p.length];
   const dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy);if(L>1e-6&&Math.abs((b[0]-a[0])*dy-(b[1]-a[1])*dx)/L<0.01)continue;q.push(b);}
  if(q.length>=3)p=q;}
 p=sadelestir(p,0.08);
 const a1=alan(p),N=Y.istat.neden;let kotu=p.length<3||Math.sign(a1)!==sg?'yon':Math.abs(a1)<12?'kucuk':Math.abs(a1)<Math.abs(a0)*0.3?'oran':Math.abs(a1)/cevre(p)<0.6?'ince':!basit(p)?'kesisim':'';
 // son denetim: köşeler ve kenar örnekleri şeritte kalmasın (kavşak köşesinde iki yol arasında gidip gelen nokta)
 if(!kotu)for(let i=0;i<p.length&&!kotu;i++){const a=p[i],c=p[(i+1)%p.length];for(let q=0;q<4;q++){const v=ihlal(a[0]+(c[0]-a[0])*q/4,a[1]+(c[1]-a[1])*q/4,haric,0,A);if(v&&v.d>0.15){kotu='kalan';break;}}}
 if(kotu){const z=izgaraKirp(pts,haric,sg,A);
  if(z&&z.length){Y.istat.izgara++;if(z.length>1)Y.istat.bolunen++;Y.istat.kirpilan++;return z;}
  Y.istat.kaldirilan++;N[kotu]=(N[kotu]||0)+1;return[];}
 Y.istat.kirpilan++;return[p];};
// ağaç gövdesi: şeritteyse dışarı it (r: gövde payı). Konamazsa null.
Y.agac=function(x,y,r=0.6){kur();Y.istat.agac++;let px=x,py=y;
 for(let it=0;it<4;it++){const v=ihlal(px,py,null,r);if(!v)break;px+=v.nx*(v.d+0.02);py+=v.ny*(v.d+0.02);}
 if(ihlal(px,py,null,r-0.05)){Y.istat.silinen++;return null;}
 if(px!==x||py!==y){if(!walk(px,py)){Y.istat.silinen++;return null;}Y.istat.itilen++;}
 return[px,py];};
// nokta herhangi bir yol şeridinde mi (r: ek pay)
Y.yolda=(x,y,r=0)=>{kur();return!!ihlal(x,y,null,r);};
window.YOLPAYI=Y;
})();
