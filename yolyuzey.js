'use strict';
// =============================================================== yol yüzeyi: yokuş kalır, tümsek ve yan yatıklık gider
// Arazi yüksekliği (hAt0) 16 m'lik ızgaradan doğrusal ara değerlemeyle gelir; ızgara GEDTM30 arazi modelinden (≈30 m).
// Yola iki kusur taşınıyordu (ölçüm: tools/yol/puruz.js, tools/yol/olc.js):
//  · boyuna: arazi modelinin 30-60 m'lik dalgaları ve hücre sınırındaki eğim kırıkları yolda tümsek, çukur ve basamak gibi
//    hissediliyordu; kıyıya bitişik hücreler 0'a çekildiği için sahil yolu 0 ile 3-5 m arasında inip çıkıyordu
//  · enine: yol yamaçta araziyle birlikte yan yatıyordu (ortalama %9, yolların %5'inde %27'den dik)
// Gerçek yol yamaca oyulur, enine düzdür ve boyunca yumuşak kıvrılır. Burada da öyle: yol şeridi (asfalt + kaldırım)
// 4 m'lik bir ağda maske olur. Her maske düğümü en yakın yol ekseninin altındaki araziden başlar (enine düz), sonra yükseklik
// yalnız maskenin içinde yayılır (ısı denklemi, maskenin kenarında akış yok): şerit boyunca ~20-25 m'lik (σ) bir ortalama.
// 50 m'lik tümsek silinir, yüzlerce metrelik yokuş kalır (100 m'lik yol parçalarının yükselme farkı %97'si kadar).
// Kavşaklarda şeritler birleştiği için yollar kendiliğinden birbirine bağlanır. Maskenin dışında yükseklik 12 m'de araziye
// döner (binalar, parklar ve kıyı eskisi gibi).
// Hesap 128 m'lik bloklar halinde, blok ilk sorulduğunda yapılır (64 m pay ile 256 m'lik pencere, ~0,3 ms); sonuç
// 33×33'lük düğüm tablosu olarak saklanır. hAt0 bu tablodan doğrusal ara değerlemeyle okur; yol yoksa eski işleve düşer.
// Komşu iki bloğun ortak sınırındaki fark 1,3 mm'yi geçmez (ölçüldü). Zemin döşemesi (buildGround) 4 m'de bir köşe alır:
// görünen zemin bu tablonun düğümlerinden geçer, süspansiyonun zemin ağı (suspansiyon.js, hAt) da aynı yüzeyden kurulur.
(()=>{
const C=4,BS=32,MG=16,N=BS+2*MG+1,BM=BS*C;   // düğüm aralığı (m), blok (düğüm), pay (düğüm), pencere kenarı (düğüm), blok (m)
const ADIM=49,LAM=0.8;                         // yayılma: şeritte her adım ~λ·C²/2…λ·C² varyans ekler → σ ≈ 18-25 m
const RB=3;                                    // maskenin dışında araziye dönüş (düğüm: 12 m)
const SAP=2.5;                                 // yolun eksen arazisinden en çok sapması (m, yumuşak)
const KALDIRIM=4.4;                            // araç yolunda asfaltın iki yanındaki kaldırım + bordür (m, katmanlardaki curb genişliği)
const eski=window.hAt0;
if(typeof eski!=='function')return;
const BOS=new Float32Array(0);                 // bu blokta yol yok
let NBX=0,NBY=0,BL=null,IDX=null,sayi=0;
const enCok=()=>(window.KALITE&&KALITE.p&&KALITE.p.ad==='DÜŞÜK')?1500:3000;   // bellekte en çok blok (≈4,4 KB)
const sira=[];
const Y={blok:0,yolsuz:0,ms:0,enUzun:0,atilan:0};   // Y.iz=[] verilirse her blok hesabının çağıranı kaydedilir

// yol → genişlik (m) ve hangi bloklara değdiği
function genislik(r){if(r.b||r.c>=9)return 0;return r.x?RW[r.c]+1:RW[r.c]+KALDIRIM;}
function dizin(){if(IDX)return IDX;NBX=Math.ceil(WX/BM)+1;NBY=Math.ceil(WY/BM)+1;BL=new Array(NBX*NBY).fill(null);IDX=new Map();
 ROADS.forEach((r,id)=>{const w=genislik(r);if(!w)return;const m=w/2+MG*C+C;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const p of r.pts){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}
  for(let j=Math.max(0,Math.floor((y0-m)/BM));j<=Math.min(NBY-1,Math.floor((y1+m)/BM));j++)
   for(let i=Math.max(0,Math.floor((x0-m)/BM));i<=Math.min(NBX-1,Math.floor((x1+m)/BM));i++){const k=j*NBX+i;(IDX.get(k)||IDX.set(k,[]).get(k)).push(id);}});
 return IDX;}

// Yolun başlangıç yüksekliği: arazi ızgarasının kıyı hücreleri sıfırlanmadan önceki hali (HG.ham, buildHG). Kıyıya bitişik
// hücreler 0'a çekilmiş (tekneler zeminin altında kalmasın diye); sahil yolu onlardan geçerken 0 ile 3 m arasında inip çıkıyordu.
function hamH(x,y){const A=HG.ham||HG.a,S=HG.S,fx=clamp(x/S,0,HG.w-1.001),fy=clamp(y/S,0,HG.h-1.001),i=fx|0,j=fy|0,u=fx-i,v=fy-j,w=HG.w,k=j*w+i;
 return (A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+w]*(1-u)+A[k+w+1]*u)*v;}

const NN=N*N,a=new Float32Array(NN),EN=new Float32Array(NN),EX=new Float32Array(NN),EY=new Float32Array(NN),M=new Uint8Array(NN),D=new Uint8Array(NN),MI=new Int32Array(NN),IX=new Int32Array(NN),NB=new Int32Array(NN*4),
 K0=new Float32Array(NN),KW=new Float32Array(NN),V0=new Float32Array(NN),VA=new Float32Array(NN+1),VB=new Float32Array(NN+1);
function hesapla(bi,bj){const t0=performance.now();const L=dizin().get(bj*NBX+bi);
 if(!L){Y.yolsuz++;return BOS;}
 const x0=bi*BM-MG*C,y0=bj*BM-MG*C;
 // maske: düğüm bir yol şeridinin (kaldırımıyla) içindeyse. Mesafeyle hesaplanır, tuvale çizilmez: kenar yumuşatması
 // komşu iki blokta aynı düğümü farklı kesebiliyordu (blok sınırında 30 cm'ye varan basamak).
 // Her maskeli düğüm en yakın yol eksenini (yarı genişliğe oranla) sahiplenir ve başlangıç yüksekliğini eksenin altındaki
 // araziden alır: yol, ekseninin yüksekliğinde enine düz başlar (yamaçta üst yan kazılır, alt yan doldurulur). Düğümün kendi
 // arazisinden başlasaydı geniş şerit yamacın ortalamasını alır, dik yamacın dibindeki sahil yolu metrelerce yükselirdi.
 M.fill(0);EN.fill(2);let say=0;
 for(const id of L){const r=ROADS[id],h=genislik(r)/2,h2=h*h;
  for(let s=1;s<r.pts.length;s++){const ax=r.pts[s-1][0],ay=r.pts[s-1][1],bx=r.pts[s][0],by=r.pts[s][1],dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
   const k0=Math.max(0,Math.ceil((Math.min(ax,bx)-h-x0)/C)),k1=Math.min(N-1,Math.floor((Math.max(ax,bx)+h-x0)/C)),
         l0=Math.max(0,Math.ceil((Math.min(ay,by)-h-y0)/C)),l1=Math.min(N-1,Math.floor((Math.max(ay,by)+h-y0)/C));
   for(let l=l0;l<=l1;l++)for(let k=k0;k<=k1;k++){const q=l*N+k,px=x0+k*C-ax,py=y0+l*C-ay;
    let t=L2?(px*dx+py*dy)/L2:0;t=t<0?0:t>1?1:t;const ex=px-dx*t,ey=py-dy*t,e=(ex*ex+ey*ey)/h2;
    if(e<=1&&e<EN[q]){if(!M[q]){M[q]=1;say++;}EN[q]=e;EX[q]=ax+dx*t;EY[q]=ay+dy*t;}}}}
 if(!say){Y.yolsuz++;return BOS;}
 if(!HG.a)eski(0,0);   // buildHG
 // yayılma: maskeli düğüm, maskeli komşularının ortalamasına λ kadar yaklaşır (maske kenarında akış yok). Yalnız maskeli düğümler
 // sıkıştırılmış dizide döner; eksik komşu, değeri hep 0 olan son hücreyi gösterir (ağırlığı payda saymaz).
 let m=0;for(let q=0;q<NN;q++)if(M[q]){MI[q]=m;IX[m]=q;m++;}
 for(let i=0;i<m;i++){const q=IX[i],k=q%N,l=(q/N)|0;let n=0;const o=i*4;
  NB[o]=k>0&&M[q-1]?(n++,MI[q-1]):m;NB[o+1]=k<N-1&&M[q+1]?(n++,MI[q+1]):m;NB[o+2]=l>0&&M[q-N]?(n++,MI[q-N]):m;NB[o+3]=l<N-1&&M[q+N]?(n++,MI[q+N]):m;
  K0[i]=n?1-LAM:1;KW[i]=n?LAM/n:0;VA[i]=V0[i]=hamH(EX[q],EY[q]);}
 VA[m]=VB[m]=0;let va=VA,vb=VB;
 for(let it=0;it<ADIM;it++){for(let i=0;i<m;i++){const o=i*4;vb[i]=va[i]*K0[i]+KW[i]*(va[NB[o]]+va[NB[o+1]]+va[NB[o+2]]+va[NB[o+3]]);}const t=va;va=vb;vb=t;}
 // sapma sınırı: çıkmaz sokağın ucunu yayılmada tutan bir şey yok, dik çıkmazın ucu metrelerce gömülürdü (6 m'lik hendek).
 // Eksen arazisinden sapma yumuşakça ±SAP'ta tutulur (tanh: 1 m'lik düzleme %95'iyle kalır).
 for(let i=0;i<m;i++){const d=va[i]-V0[i];a[IX[i]]=V0[i]+SAP*Math.tanh(d/SAP);}
 // maskenin dışı: halka halka uzat, araziye karıştır
 for(let q=0;q<N*N;q++)D[q]=M[q]?0:255;
 // (a: uzatılmış yol yüksekliği; bir halka yalnız içerideki halkaları okur, o yüzden yerinde yazılabilir)
 for(let r=1;r<=RB;r++)
  for(let l=0;l<N;l++)for(let k=0;k<N;k++){const q=l*N+k;if(D[q]!==255)continue;let s=0,n=0;
   if(k>0&&D[q-1]<r){s+=a[q-1];n++;}if(k<N-1&&D[q+1]<r){s+=a[q+1];n++;}if(l>0&&D[q-N]<r){s+=a[q-N];n++;}if(l<N-1&&D[q+N]<r){s+=a[q+N];n++;}
   if(n){D[q]=r;a[q]=s/n;}}
 // son değer: maske içi yayılmış, halkalarda karışım, ötesi arazi
 const out=new Float32Array((BS+1)*(BS+1));
 for(let l=0;l<=BS;l++)for(let k=0;k<=BS;k++){const q=(l+MG)*N+(k+MG),d=D[q];
  if(d===0){out[l*(BS+1)+k]=a[q];continue;}const T=eski(bi*BM+k*C,bj*BM+l*C);
  out[l*(BS+1)+k]=d===255?T:T+(a[q]-T)*(0.5+0.5*Math.cos(Math.PI*d/(RB+1)));}
 const ms=performance.now()-t0;Y.blok++;Y.ms+=ms;if(ms>Y.enUzun)Y.enUzun=ms;
 return out;}

function blok(bi,bj){const k=bj*NBX+bi;let b=BL[k];if(b)return b;
 b=BL[k]=hesapla(bi,bj);if(Y.iz)Y.iz.push([bi,bj,new Error().stack.split('\n').slice(3,6).join(' | ')]);
 if(b!==BOS){sira.push(k);sayi++;if(sayi>enCok()){const e=sira.shift();BL[e]=null;sayi--;Y.atilan++;}}
 return b;}

window.hAt0=function(x,y){if(!R3||!TOPO3)return 0;if(!IDX)dizin();
 // dünyanın dışı (batı ucundaki yollar x<0'a taşar): eski işlev gibi kenardaki değeri ver, yoksa kenarda basamak olur
 if(x<0)x=0;else if(x>=NBX*BM)x=NBX*BM-0.01;if(y<0)y=0;else if(y>=NBY*BM)y=NBY*BM-0.01;
 const bi=Math.floor(x/BM),bj=Math.floor(y/BM);
 const b=blok(bi,bj);if(b===BOS)return eski(x,y);
 const fx=(x-bi*BM)/C,fy=(y-bj*BM)/C;let i=fx|0,j=fy|0;if(i>=BS)i=BS-1;if(j>=BS)j=BS-1;const u=fx-i,v=fy-j,W=BS+1,q=j*W+i;
 return (b[q]*(1-u)+b[q+1]*u)*(1-v)+(b[q+W]*(1-u)+b[q+W+1]*u)*v;};
// arazi (yol düzlemesi olmadan) ve istatistik: ölçüm ve testler için
window.YOLYUZEY={arazi:eski,Y,C,temizle(){if(BL)BL.fill(null);sira.length=0;sayi=0;}};
})();
