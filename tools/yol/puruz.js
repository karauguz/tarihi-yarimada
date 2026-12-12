// Yol pürüzü ölçümü (salt okunur): oyunun yükseklik işlevi hAt'i araç yolları boyunca örnekler.
// Tarayıcıda oyun açıkken çalışır (sayfaya eklenir, window.YOLPURUZ olur); tools/yol/olc.js onu Playwright'la çağırır.
//
// Yokuş pürüz sayılmaz: her yolun yükseklik profili kendi Gauss ortalamasından çıkarılır, kalan "pürüz"dür.
//  · boyuna pürüz  : |h − 15 m'lik (σ) ortalama| (cm) · yolun ~60 m'den kısa tümsek ve çukurları (300 m'lik yokuştan %2 kalır)
//  · kırık        : 2 m tabanlı ikinci fark |h(s+2) − 2h(s) + h(s−2)| / 4 (1/m); 54 km/s'te (15 m/s) v²·kırık düşey ivme verir
//  · enine        : sol ve sağ kenar (yarı genişlik − 0,5 m) arasındaki eğim (%), ve onun yol boyunca 25 m'lik ortalamadan sapması (yalpa)
// f: yükseklik işlevi (varsayılan hAt; önceki hali ölçmek için YOLYUZEY.arazi)
// Araç sürüşü (sur): oyuncunun arabası yolun ekseninde sabit hızla götürülür, her karede sync3 çalışır (süspansiyon ve
// eğime oturma oradadır); gövdenin düşey ivmesi (yine 25 m'lik ortalama yokuşun ivmesi çıkarılarak) ve yalpa hızı ölçülür.
(function(){
const SIG=25,KISA=15;
function gauss(a,sig){const R=Math.ceil(sig*2.5),w=[];let t=0;for(let k=-R;k<=R;k++){const v=Math.exp(-k*k/(2*sig*sig));w.push(v);t+=v;}
 const o=new Float64Array(a.length);for(let i=0;i<a.length;i++){let s=0,n=0;for(let k=-R;k<=R;k++){const j=i+k;if(j<0||j>=a.length)continue;s+=a[j]*w[k+R];n+=w[k+R];}o[i]=s/n;}return o;}
// yolu 1 m aralıkla örnekle: [x,y,yön x,yön y]
function ornek(r,ds=1){const o=[];let acc=0;for(let k=1;k<r.pts.length;k++){const a=r.pts[k-1],b=r.pts[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!L)continue;
 const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;let t=acc;for(;t<L;t+=ds)o.push([a[0]+ux*t,a[1]+uy*t,ux,uy]);acc=t-L;}return o;}
function yollar(enAz){const L=r=>{let s=0;for(let k=1;k<r.pts.length;k++)s+=Math.hypot(r.pts[k][0]-r.pts[k-1][0],r.pts[k][1]-r.pts[k-1][1]);return s;};
 return ROADS.filter(r=>!r.x&&!r.b&&r.c<9).map(r=>({r,L:L(r)})).filter(o=>o.L>=enAz);}
const yuzde=(a,p)=>{if(!a.length)return 0;const s=Float64Array.from(a).sort();return s[Math.min(s.length-1,(s.length*p)|0)];};
const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/Math.max(1,a.length));
const yuvar=(v,n=3)=>+v.toFixed(n);

function yol({enAz=150,f=hAt}={}){const k0=KAT;KAT=0;const B=[],K=[],E=[],EY=[];let m=0,ny=0;
 for(const{r}of yollar(enAz)){const P=ornek(r);if(P.length<60)continue;ny++;const hw=Math.max(0.6,RW[r.c]/2-0.5);
  const h=P.map(p=>f(p[0],p[1])),e=P.map(p=>(f(p[0]-p[3]*hw,p[1]+p[2]*hw)-f(p[0]+p[3]*hw,p[1]-p[2]*hw))/(2*hw)*100);
  const g=gauss(h,KISA),ge=gauss(e,SIG);
  // ilk ve son 2σ'yı sayma (ortalama orada tek yanlı)
  const a=Math.min(P.length>>1,SIG*2),b=P.length-a;
  for(let i=Math.max(2,a);i<Math.min(P.length-2,b);i++){B.push(Math.abs(h[i]-g[i])*100);K.push(Math.abs(h[i+2]-2*h[i]+h[i-2])/4);E.push(Math.abs(e[i]));EY.push(Math.abs(e[i]-ge[i]));m++;}}
 KAT=k0;
 return{yol:ny,ornek:m,
  boyunaPuruz_cm:{rms:yuvar(rms(B),1),p95:yuvar(yuzde(B,0.95),1),p99:yuvar(yuzde(B,0.99),1),max:yuvar(yuzde(B,1),1)},
  kirik_54kmh_ms2:{rms:yuvar(rms(K)*225,2),p95:yuvar(yuzde(K,0.95)*225,2),p99:yuvar(yuzde(K,0.99)*225,2),max:yuvar(yuzde(K,1)*225,2)},
  enineEgim_yuzde:{ort:yuvar(E.reduce((s,v)=>s+v,0)/Math.max(1,E.length),2),p95:yuvar(yuzde(E,0.95),2),p99:yuvar(yuzde(E,0.99),2)},
  enineYalpa_yuzde:{rms:yuvar(rms(EY),2),p95:yuvar(yuzde(EY,0.95),2),p99:yuvar(yuzde(EY,0.99),2)}};}

// yokuşlar korunuyor mu: 100 m'lik yolun iki ucu arasındaki eğim (%) dağılımı
function yokus({enAz=150,f=hAt}={}){const k0=KAT;KAT=0;const G=[];
 for(const{r}of yollar(enAz)){const P=ornek(r,4);for(let i=25;i<P.length;i+=25)G.push(Math.abs(f(P[i][0],P[i][1])-f(P[i-25][0],P[i-25][1])));}
 KAT=k0;return{p50:yuvar(yuzde(G,0.5),2),p90:yuvar(yuzde(G,0.9),2),p99:yuvar(yuzde(G,0.99),2),max:yuvar(yuzde(G,1),2)};}

// araç sürüşü: en uzun n yolun her birinde en çok `uzun` metre, v m/s ile
async function sur({n=12,v=15,uzun=600,dt=1/60}={}){
 const c=player.car;if(!c)return{hata:'oyuncu araçta değil'};
 const liste=yollar(400).sort((a,b)=>b.L-a.L).filter((o,i,A)=>i===A.findIndex(p=>p.r.n===o.r.n&&p.r.n>0)||o.r.n<=0).slice(0,n);
 const AZ=[],YR=[];let kare=0;
 for(const{r}of liste){const P=ornek(r,v*dt);if(P.length<120)continue;const top=Math.min(P.length,Math.round(uzun/(v*dt)));
  const Y=[],RL=[],Z=[];
  for(let i=0;i<top;i++){const p=P[i];c.x=p[0];c.y=p[1];c.a=Math.atan2(p[3],p[2]);c.vx=p[2]*v;c.vy=p[3]*v;c.fw=v;c.yr=0;c.steer=0;
   T+=dt;sync3();const o=R3.dyn.get(c);if(!o)continue;Y.push(o.position.y);Z.push(hAt(p[0],p[1]));
   const ux=new THREE.Vector3(0,1,0).applyQuaternion(o.quaternion);RL.push(ux);kare++;}
  // ilk 1,5 sn yerleşme
  const bas=Math.round(1.5/dt);
  const gy=gauss(Z,Math.round(SIG/(v*dt)));
  for(let i=bas+1;i<Y.length-1;i++){const ay=(Y[i+1]-2*Y[i]+Y[i-1])/(dt*dt),ag=(gy[i+1]-2*gy[i]+gy[i-1])/(dt*dt);AZ.push(Math.abs(ay-ag));
   // yalpa hızı: gövde yukarı ekseninin yanal bileşeninin değişimi (rad/s)
   const sag=[-P[i][3],P[i][2]],r0=RL[i-1].x*sag[0]+RL[i-1].z*sag[1],r1=RL[i+1].x*sag[0]+RL[i+1].z*sag[1];YR.push(Math.abs(r1-r0)/(2*dt));}}
 return{kare,susp:window.SUSP&&SUSP.durum,
  duseyIvme_ms2:{rms:yuvar(rms(AZ),2),p95:yuvar(yuzde(AZ,0.95),2),p99:yuvar(yuzde(AZ,0.99),2),max:yuvar(yuzde(AZ,1),2)},
  yalpaHizi_derece_s:{rms:yuvar(rms(YR)*57.3,2),p95:yuvar(yuzde(YR,0.95)*57.3,2),p99:yuvar(yuzde(YR,0.99)*57.3,2)}};}

window.YOLPURUZ={yol,yokus,sur,ornek,gauss};
})();
