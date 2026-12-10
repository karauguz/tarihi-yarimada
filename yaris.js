'use strict';
// =============================================================== çevrimiçi sokak yarışı
// İki parkur: Sahil Yolu (Kennedy Caddesi, Ahırkapı → Yenikapı girişi) ve Haliç (Eminönü → Unkapanı → Balat).
// Parkur yol ağı üzerinde, tek yönlü yollara uyan en kısa rotayla kurulur; başlangıç çizgisi rotanın 60. metresinde,
// bitiş sondan 30 m öncedir. Başlangıç çizgisinin arkasında 8 araçlık ızgara vardır.
//  · Google ile giriş yapmış oyuncu ızgarada arabayla durunca (1,2 sn) yarışa yazılır. İkinci kişi gelince sunucu
//    kalkışı 12 sn sonraya kurar; son 9 sn'de herkes ızgara yerine dizilir ve yeşile kadar kıpırdayamaz.
//  · Kalkış kurulduğu andan yarış bitene kadar parkur kapanır, yarışmayan herkeste: trafik parkura girmez (girenler
//    kaldırılır, kavşağa yaklaşan geri döner), yayalar yola inmez, yan sokak ağızlarına bariyer dizilir. Kalkışa 3 sn
//    kala yarışmayan oyuncu da parkurdaki yoldan dışarı itilir.
//  · Kronometre ve sıralama sunucudadır (supabase/migrations/*_sokak_yarisi.sql); istemci yalnız kontrol noktası
//    ve bitiş bildirir. Rakiplerin yeri online.js'teki konum yayınından okunur.
//  · Başlangıç ve bitiş kapısının yanında skorbord durur: parkurun en iyi 10 süresi ve son yarışın sonucu.
// Deneme: adres çubuğuna ?yaris=deneme yazınca sunucu yerine yerel bir taklit ve bir rakip bot kullanılır (testler için).
(()=>{
if(typeof HOOK==='undefined')return;
const U='assets/ui/';
// uzunluk ve cp, migration'daki parkurlar tablosuyla aynı olmalı
const PARKURLAR=[
 {id:'sahil',ad:'Sahil Yolu',alt:'Ahırkapı → Yenikapı',bas:[5554,13595.48],son:[3303,13524.48],uzunluk:2210,cp:12},
 {id:'halic',ad:'Haliç',alt:'Eminönü → Unkapanı → Balat',bas:[4572.8,11888.18],son:[3095.6,10585.88],uzunluk:2000,cp:10}];
const PK={};for(const p of PARKURLAR)PK[p.id]=p;
const ON=60,ARKA=30,IZ_ARA=8,HG=40;        // başlangıç çizgisi, bitişten sonraki pay, ızgara sıra aralığı, ızgara hücresi (m)
const DIZ=9000,KILIT=3000;                  // kalkıştan kaç ms önce dizilir; yarışmayana kalkıştan kaç ms önce parkur kapanır
const ODUL=n=>[1000+250*Math.max(0,n-2),400,150];
const DENEME=/[?&]yaris=deneme/.test(location.search)||!!window.YARIS_DENEME;

const Y={hazir:false,acik:{},yaris:null,fark:0,s:0,gecilen:0,gonderilen:0,mesgul:false,bitir:null,dur:0,bekle:{},
 disari:0,uzak:0,dizildi:false,rak:{},yer:null,gec:{},fark2:null,tablo:{},sonuc:null,kapaliTost:{},ipucu:{},isik:-1,ch:null,ozelT:0,sonTablo:0};
const sureYaz=ms=>{if(ms==null||!isFinite(ms))return'—';const t=Math.max(0,ms),m=Math.floor(t/60000),s=Math.floor(t/1000)%60,c=Math.floor(t/10)%100;
 return m+':'+String(s).padStart(2,'0')+','+String(c).padStart(2,'0');};
const farkYaz=ms=>(ms<0?'−':'+')+(Math.abs(ms)/1000).toFixed(1).replace('.',',')+' sn';
const kmYaz=m=>(m/1000).toFixed(1).replace('.',',')+' km';
const aracAd=mk=>(MODELS[mk]&&MODELS[mk].n)||'';
const hx=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sunucu=()=>Date.now()+Y.fark;

// ---------------------------------------------------------------- parkur kurulumu
// Yönlü Dijkstra (ADJ tek yönlü yollara uyar). Ana yollar yeğlenir; parkur ara sokağa sapmasın.
function rota(a,b){const s=nearNode(a[0],a[1]),t=nearNode(b[0],b[1]);if(s<0||t<0)return null;
 const N=NODES.length,gs=new Float64Array(N).fill(1e18),fr=new Int32Array(N).fill(-1),fe=new Int32Array(N),fd=new Int8Array(N),kap=new Uint8Array(N);
 const W=[1,1.05,2.5,4,8,20,20,20,50,50,50],h=[];
 const it=(f,i)=>{h.push([f,i]);let k=h.length-1;while(k>0){const q=(k-1)>>1;if(h[q][0]<=h[k][0])break;[h[q],h[k]]=[h[k],h[q]];k=q;}};
 const al=()=>{const u=h[0],son=h.pop();if(h.length){h[0]=son;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===k)break;[h[m],h[k]]=[h[k],h[m]];k=m;}}return u;};
 gs[s]=0;it(0,s);
 while(h.length){const u=al()[1];if(kap[u])continue;kap[u]=1;if(u===t)break;
  for(const o of ADJ[u]){const e=EDGES[o.e],v=o.dir>0?e.b:e.a,ng=gs[u]+e.P.len*W[e.c];if(ng<gs[v]){gs[v]=ng;fr[v]=u;fe[v]=o.e;fd[v]=o.dir;it(ng,v);}}}
 if(fr[t]<0)return null;const seg=[];let v=t;while(v!==s){seg.push([fe[v],fd[v]]);v=fr[v];}return seg.reverse();}

function kur(){
 for(const p of PARKURLAR){const seg=rota(p.bas,p.son);if(!seg){console.warn('yarış parkuru kurulamadı:',p.id);continue;}
  const pts=[],hw=[];p.kenar=new Set();p.dugum=new Set();
  for(const[ei,dir]of seg){const E=EDGES[ei];p.kenar.add(ei);p.dugum.add(E.a);p.dugum.add(E.b);
   for(const q of dir>0?E.P.p:E.P.p.slice().reverse()){const L=pts[pts.length-1];if(L&&Math.hypot(q[0]-L[0],q[1]-L[1])<0.3)continue;pts.push(q);hw.push(RW[E.c]/2);}}
  p.P=mkPath(pts);p.s0=ON;p.s1=p.P.len-ARKA;p.cpS=[];for(let k=1;k<=p.cp;k++)p.cpS.push(p.s0+(p.s1-p.s0)*k/p.cp);
  // çizgi parçaları ve 40 m'lik ızgara: bir noktanın parkura uzaklığı hızlı bulunsun
  p.seg=[];p.izg=new Map();
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.01)continue;
   const S={ax:a[0],ay:a[1],ux:(b[0]-a[0])/L,uy:(b[1]-a[1])/L,L,s:p.P.cum[i-1],hw:Math.max(hw[i-1],hw[i])};p.seg.push(S);
   const r=S.hw+4,x0=Math.floor((Math.min(a[0],b[0])-r)/HG),x1=Math.floor((Math.max(a[0],b[0])+r)/HG),y0=Math.floor((Math.min(a[1],b[1])-r)/HG),y1=Math.floor((Math.max(a[1],b[1])+r)/HG);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const k=x+','+y;(p.izg.get(k)||p.izg.set(k,[]).get(k)).push(S);}}
  p.yer=s=>{const q=at(p.P,s);return{x:q[0],y:q[1],ux:q[2],uy:q[3],hw:hwAt(p,s)};};
  // ızgara: 2 sütun, 8 m arayla; 0. yer başlangıç çizgisinin 6 m gerisinde
  p.izgara=[...Array(8).keys()].map(i=>{const q=p.yer(p.s0-6-(i>>1)*IZ_ARA),o=Math.min(2.6,q.hw*0.45)*(i&1?1:-1);
   return{x:q.x-q.uy*o,y:q.y+q.ux*o,a:Math.atan2(q.uy,q.ux)};});
  p.bariyer=bariyerYerleri(p);
  p.hazir=true;}
 Y.hazir=true;console.info('yarış parkurları',PARKURLAR.map(p=>p.id+' '+Math.round(p.P?p.P.len:0)+' m').join(', '));}
function hwAt(p,s){let b=p.seg[0];for(const S of p.seg){if(S.s>s)break;b=S;}return b?b.hw:5;}
// Parkur kavşaklarındaki yan yolların ağzı: kapanınca buraya bariyer dizilir
function bariyerYerleri(p){const L=[],bas=nearNode(p.bas[0],p.bas[1]);
 for(const n of p.dugum)for(const[v,len,ei,dir]of NADJ[n]){if(p.kenar.has(ei))continue;const E=EDGES[ei];if(E.c>6)continue;
  const N=NODES[n],q0=yakin(p,N[0],N[1]);const d=(q0?q0.hw:6)+2.5;if(len<d+1.5)continue;
  if(n===bas&&q0&&q0.s<p.s0-50)continue;   // ızgaranın gerisinden gelen yol açık kalır: yarışa katılmak isteyen gelebilsin
  const q=at(E.P,dir>0?d:len-d),ya=Math.atan2(q[3],q[2]),w=RW[E.c]/2-0.3;
  for(let o=-w;o<=w+0.01;o+=1.6)L.push({x:q[0]-q[3]*o,y:q[1]+q[2]*o,a:ya+Math.PI/2});}
 return L;}

// (x,y)'ye parkurun en yakın noktası. ipucu verilirse yalnız [ipucu-geri, ipucu+ileri] aralığına bakılır.
function yakin(p,x,y,ipucu,geri=80,ileri=220){if(!p.izg)return null;let en=null,ed=1e9;
 const cx=Math.floor(x/HG),cy=Math.floor(y/HG),gor=new Set();
 for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){const L=p.izg.get(i+','+j);if(!L)continue;
  for(const S of L){if(gor.has(S))continue;gor.add(S);if(ipucu!=null&&(S.s+S.L<ipucu-geri||S.s>ipucu+ileri))continue;
   const t=clamp((x-S.ax)*S.ux+(y-S.ay)*S.uy,0,S.L),qx=S.ax+S.ux*t,qy=S.ay+S.uy*t,d=Math.hypot(x-qx,y-qy);
   if(d<ed){ed=d;en={s:S.s+t,d,qx,qy,ux:S.ux,uy:S.uy,hw:S.hw,yan:(x-qx)*(-S.uy)+(y-qy)*S.ux};}}}
 return en;}
const izgaraBolge=(p,x,y)=>{const q=yakin(p,x,y);return!!q&&q.s>p.s0-44&&q.s<p.s0+3&&q.d<q.hw+0.5;};

// ---------------------------------------------------------------- sunucu (Supabase) ve yerel deneme arka ucu
const rpc=async(f,a)=>{const{data,error}=await NET.sb.rpc(f,a);if(error)throw new Error(error.message);return data;};
const ONL={
 hazir:()=>typeof netOn==='function'&&netOn(),
 okunur:()=>typeof NET!=='undefined'&&NET.ready&&!!NET.sb,
 ben:()=>NET.user&&NET.user.id,
 katil:(pid,mk)=>rpc('yaris_katil',{p_parkur:pid,p_arac:mk||''}),
 ayril:id=>rpc('yaris_ayril',{p_yaris:id}),
 cp:(id,k)=>rpc('yaris_cp',{p_yaris:id,p_cp:k}),
 bitir:id=>rpc('yaris_bitir',{p_yaris:id}),
 kontrol:()=>rpc('yaris_kontrol'),
 tablo:pid=>rpc('yaris_tablo',{p_parkur:pid}),
 son:pid=>rpc('yaris_son',{p_parkur:pid}),
 async saat(){const t0=Date.now(),ms=await rpc('yaris_saat');return ms-(t0+Date.now())/2;},
 async acik(id){let q=NET.sb.from('yarislar').select('id,parkur,kalkis,bitti,yaris_oyuncu(user_id,ad,arac,izgara,cp,sure_ms,sira,dnf)');
  q=id?q.eq('id',id):q.eq('bitti',false);const{data,error}=await q;if(error)throw new Error(error.message);
  return(data||[]).map(r=>({id:r.id,parkur:r.parkur,bitti:r.bitti,kalkis_ms:r.kalkis?Date.parse(r.kalkis):null,
   oyuncular:(r.yaris_oyuncu||[]).map(o=>({id:o.user_id,ad:o.ad,arac:o.arac,izgara:o.izgara,cp:o.cp,sure_ms:o.sure_ms,sira:o.sira,dnf:o.dnf})).sort((a,b)=>a.izgara-b.izgara)}));},
 konum(id){const o=typeof OTHERS!=='undefined'&&OTHERS.get(id);return o&&o.vis?{x:o.x,y:o.y}:null;},
 async abone(cb){if(Y.ch){try{await NET.sb.removeChannel(Y.ch);}catch(e){}Y.ch=null;}if(!netOn())return;await rtAuth();
  Y.ch=NET.sb.channel('yaris',priv()).on('postgres_changes',{event:'*',schema:'public',table:'yarislar'},cb)
   .on('postgres_changes',{event:'*',schema:'public',table:'yaris_oyuncu'},cb).subscribe();}};

// Deneme: sunucunun kurallarını taklit eder; katılınca 2 sn sonra "Kartal Cemil" adlı bot ızgaraya gelir.
const DEN={yr:[],rekor:{},id:1,cb:null,bot:null,
 hazir:()=>true,okunur:()=>true,ben:()=>'ben',
 _acik(pid){return DEN.yr.find(r=>r.parkur===pid&&!r.bitti);},
 _kopya:r=>JSON.parse(JSON.stringify(r)),
 _bildir(){if(DEN.cb)setTimeout(DEN.cb,0);},
 async katil(pid,mk){let r=DEN._acik(pid);const now=Date.now();
  if(!r){r={id:DEN.id++,parkur:pid,kalkis_ms:null,bitti:false,oyuncular:[]};DEN.yr.push(r);}
  if(r.oyuncular.some(o=>o.id==='ben'))return{ok:true,yaris:DEN._kopya(r)};
  if(r.kalkis_ms&&now>r.kalkis_ms-3000)return{ok:false,hata:'Bu yarış başladı. Bitince yenisi açılır.'};
  r.oyuncular.push({id:'ben',ad:(NET.prof&&NET.prof.name)||'Yolcu',arac:mk||'',izgara:r.oyuncular.length,cp:0,sure_ms:null,sira:null,dnf:false});
  setTimeout(()=>{if(r.bitti||r.kalkis_ms||!r.oyuncular.some(o=>o.id==='ben'))return;
   r.oyuncular.push({id:'bot',ad:'Kartal Cemil',arac:'m3',izgara:r.oyuncular.length,cp:0,sure_ms:null,sira:null,dnf:false});
   r.kalkis_ms=Date.now()+12000;DEN.bot={r,s:0,v:0,k:0,hiz:30+Math.random()*4};DEN._bildir();},2000);
  return{ok:true,yaris:DEN._kopya(r)};},
 async ayril(id){const r=DEN.yr.find(q=>q.id===id);if(!r||r.bitti)return{ok:true};
  if(!r.kalkis_ms||r.kalkis_ms>Date.now()){r.oyuncular=r.oyuncular.filter(o=>o.id!=='ben');if(r.oyuncular.length<2)r.kalkis_ms=null;if(!r.oyuncular.some(o=>o.id==='ben'))r.bitti=true;}
  else{const o=r.oyuncular.find(o=>o.id==='ben');if(o&&o.sure_ms==null)o.dnf=true;}
  DEN.kontrol();DEN._bildir();return{ok:true};},
 async cp(id,k){const r=DEN.yr.find(q=>q.id===id),o=r&&r.oyuncular.find(o=>o.id==='ben');if(!o||k!==o.cp+1)return{ok:false,hata:'Kontrol noktası atlandı.',cp:o?o.cp:0};o.cp=k;return{ok:true,cp:k};},
 _bitir(r,o){const now=Date.now(),sure=now-r.kalkis_ms,L=DEN.rekor[r.parkur]||(DEN.rekor[r.parkur]=[]);
  const kendi=Math.min(...L.filter(q=>q.ad===o.ad).map(q=>q.sure_ms)),en=Math.min(...L.map(q=>q.sure_ms));
  o.sure_ms=sure;o.sira=r.oyuncular.filter(q=>q.sure_ms!=null).length;o.cp=PK[r.parkur].cp;r.ilk=r.ilk||now;
  L.push({ad:o.ad,arac:o.arac,sure_ms:sure,tarih:new Date().toISOString()});r.sonT=now;DEN.kontrol();DEN._bildir();
  return{ok:true,sira:o.sira,kisi:r.oyuncular.length,sure_ms:sure,kisisel:!(kendi<=sure),parkur_rekoru:!(en<=sure)};},
 async bitir(id){const r=DEN.yr.find(q=>q.id===id),o=r&&r.oyuncular.find(o=>o.id==='ben');if(!o||o.sure_ms!=null||o.dnf)return{ok:false,hata:'Bu yarışta değilsin.'};
  if(o.cp!==PK[r.parkur].cp-1)return{ok:false,hata:'Kontrol noktaları eksik.',cp:o.cp};return DEN._bitir(r,o);},
 async kontrol(){const now=Date.now();for(const r of DEN.yr){if(r.bitti||!r.kalkis_ms||r.kalkis_ms>now)continue;
  if(r.oyuncular.every(o=>o.sure_ms!=null||o.dnf)||(r.ilk&&now-r.ilk>60000)||now-r.kalkis_ms>600000){for(const o of r.oyuncular)if(o.sure_ms==null)o.dnf=true;r.bitti=true;r.son={tarih:new Date().toISOString(),oyuncular:r.oyuncular.map(o=>({ad:o.ad,sure_ms:o.sure_ms,sira:o.sira,dnf:o.dnf}))};DEN._bildir();}}},
 async tablo(pid){const L=(DEN.rekor[pid]||[]).slice().sort((a,b)=>a.sure_ms-b.sure_ms),gor=new Set();return L.filter(q=>!gor.has(q.ad)&&gor.add(q.ad)).slice(0,10);},
 async son(pid){const r=DEN.yr.filter(q=>q.parkur===pid&&q.son).pop();return r?r.son:null;},
 async saat(){return 0;},
 async acik(id){return DEN.yr.filter(r=>id?r.id===id:!r.bitti).map(DEN._kopya);},
 konum(id){const b=DEN.bot;return id==='bot'&&b&&b.car?{x:b.car.x,y:b.car.y}:null;},
 async abone(cb){DEN.cb=cb;}};
const ARKA_UC=DENEME?DEN:ONL;

// deneme botu: ızgarada bekler, yeşilde parkur boyunca sürer
function botTick(dt){const b=DEN.bot;if(!b||!b.r)return;const r=b.r,p=PK[r.parkur],o=r.oyuncular.find(o=>o.id==='bot');if(!p||!p.P||!o)return;
 if(!b.car){const g=p.izgara[o.izgara];b.car=mkCar(g.x,g.y,g.a,'m3');b.car.keep=true;b.car.bot=1;cars.push(b.car);b.s=p.s0-6-(o.izgara>>1)*IZ_ARA;b.yan=(o.izgara&1?1:-1)*2.2;}
 const c=b.car;if(r.bitti&&Date.now()-(r.sonT||0)>20000){const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);DEN.bot=null;return;}
 if(Date.now()>=r.kalkis_ms&&o.sure_ms==null&&!o.dnf){b.v=Math.min(b.hiz,b.v+7*dt);b.s+=b.v*dt;
  while(b.k<p.cp-1&&b.s>=p.cpS[b.k]){b.k++;o.cp=b.k;}
  if(b.s>=p.s1){DEN._bitir(r,o);}}
 else if(o.sure_ms!=null){b.v=Math.max(0,b.v-6*dt);b.s+=b.v*dt;}
 const q=p.yer(Math.min(b.s,p.P.len-1));c.x=q.x-q.uy*b.yan;c.y=q.y+q.ux*b.yan;c.a=Math.atan2(q.uy,q.ux);c.vx=q.ux*b.v;c.vy=q.uy*b.v;c.thr=b.v>1?1:0;}

// ---------------------------------------------------------------- eşitleme
let yenileT=0,yenileniyor=false;
function yenileSoon(){clearTimeout(yenileT);yenileT=setTimeout(yenile,200);}
async function yenile(){if(!Y.hazir||!ARKA_UC.hazir()||yenileniyor)return;yenileniyor=true;
 try{const L=await ARKA_UC.acik(),me=ARKA_UC.ben(),yeni={};for(const r of L)yeni[r.parkur]=r;Y.acik=yeni;
  if(Y.yaris){const r=L.find(q=>q.id===Y.yaris.id);
   if(r)Y.yaris=r;
   else{const[s]=await ARKA_UC.acik(Y.yaris.id);if(s&&s.oyuncular.some(o=>o.id===me))Y.yaris=s;else Y.yaris=null;}
   if(Y.yaris&&Y.yaris.bitti){Y.durum='bitti';tabloYenile(Y.yaris.parkur);}}
  else{const r=L.find(q=>q.oyuncular.some(o=>o.id===me));if(r&&!(r.kalkis_ms&&sunucu()>r.kalkis_ms)){Y.yaris=r;Y.durum='lobi';}}
  kapanisGuncelle();sonucCiz();}
 catch(e){console.warn('yarış durumu',e.message);}
 yenileniyor=false;}
async function tabloYenile(pid){if(!ARKA_UC.okunur())return;
 for(const p of pid?[PK[pid]]:PARKURLAR){try{const[liste,son]=await Promise.all([ARKA_UC.tablo(p.id),ARKA_UC.son(p.id)]);Y.tablo[p.id]={liste:liste||[],son,t:Date.now()};panoCiz(p);}
  catch(e){console.warn('skorbord',p.id,e.message);}}}
async function saatAyarla(){try{Y.fark=await ARKA_UC.saat();}catch(e){}}
let abonelik=null;
function baglan(){const u=ARKA_UC.hazir()?ARKA_UC.ben():null;if(u===abonelik)return;abonelik=u;
 if(u){ARKA_UC.abone(yenileSoon).catch(e=>console.warn(e));saatAyarla();yenile();}else{Y.acik={};Y.yaris=null;kapanisGuncelle();}}
if(typeof NET!=='undefined')NET.hooks.push(()=>setTimeout(baglan,500));
setInterval(()=>{if(!Y.hazir)return;baglan();
 const acik=Object.values(Y.acik).length>0;if(ARKA_UC.hazir()&&(acik||Y.yaris||Date.now()-Y.ozelT>15000)){Y.ozelT=Date.now();yenile();}
 if(ARKA_UC.hazir()&&Object.values(Y.acik).some(r=>r.kalkis_ms&&sunucu()>r.kalkis_ms))ARKA_UC.kontrol().catch(()=>{});
 if(Date.now()-Y.sonTablo>60000){Y.sonTablo=Date.now();tabloYenile();}},4000);
setInterval(()=>{if(ARKA_UC.hazir())saatAyarla();},120000);

// ---------------------------------------------------------------- yarış akışı (oyuncu)
const benimle=r=>r&&r.oyuncular.find(o=>o.id===ARKA_UC.ben());
async function katil(p){if(Y.istek)return;Y.istek=1;
 try{const d=await ARKA_UC.katil(p.id,player.car?player.car.mk:'');
  if(!d||!d.ok){toast(d&&d.hata||'Yarışa katılınamadı.','bad');Y.bekle[p.id]=1;}
  else{Y.yaris=d.yaris;if(d.yaris.sunucu_ms)Y.fark=d.yaris.sunucu_ms-Date.now();Y.durum='lobi';Y.dizildi=false;Y.gec={};Y.sonuc=null;sonucKapat();
   toast('🏁 '+p.ad+' ızgarasındasın. Rakip gelince geri sayım başlar.','good');tone([660,990],0.12,'triangle',0.05);yenileSoon();}}
 catch(e){toast('Yarışa katılınamadı: '+e.message,'bad');Y.bekle[p.id]=1;}
 Y.istek=0;}
async function ayril(neden){const r=Y.yaris;if(!r)return;const kalkti=r.kalkis_ms&&sunucu()>=r.kalkis_ms;
 Y.yaris=kalkti?r:null;if(kalkti){const o=benimle(r);if(o)o.dnf=true;Y.durum='bitti';}else Y.durum=null;
 if(neden)toast(neden,kalkti?'bad':'');Y.bekle[r.parkur]=1;
 try{await ARKA_UC.ayril(r.id);}catch(e){console.warn(e);}yenileSoon();if(kalkti)sonucAc();}
// kontrol noktalarını ve bitişi sırayla gönderir; reddedilirse sunucunun bildiği noktadan sürdürür
async function gonder(){if(Y.mesgul||!Y.yaris)return;Y.mesgul=true;const r=Y.yaris,p=PK[r.parkur];
 try{while(Y.yaris===r&&Y.gonderilen<Y.gecilen){const k=Y.gonderilen+1;
   if(k<p.cp){const d=await ARKA_UC.cp(r.id,k);if(d&&d.ok)Y.gonderilen=k;else{if(d&&d.cp!=null&&d.cp>=k)Y.gonderilen=d.cp;else{await bekle(1200);}}}
   else{const d=await ARKA_UC.bitir(r.id);if(d&&d.ok){Y.gonderilen=k;bitti(d);}else if(d&&d.cp!=null){Y.gonderilen=d.cp;}else{if(d&&d.hata)console.warn('bitiş:',d.hata);await bekle(1200);}}}}
 catch(e){console.warn('yarış bildirimi',e.message);setTimeout(gonder,1500);}
 Y.mesgul=false;}
const bekle=ms=>new Promise(r=>setTimeout(r,ms));
function bitti(d){const r=Y.yaris,p=PK[r.parkur],o=benimle(r);if(o){o.sure_ms=d.sure_ms;o.sira=d.sira;}Y.durum='bitti';Y.sonuc=d;
 const od=d.kisi>=2?(ODUL(d.kisi)[d.sira-1]||0):0;if(od)money(od,'Sokak yarışı · '+p.ad+' · '+d.sira+'.');
 const bas=d.sira===1?'BİRİNCİ!':d.sira+'. OLDUN',alt=sureYaz(d.sure_ms)+(d.parkur_rekoru?' · PARKUR REKORU':d.kisisel?' · KİŞİSEL REKOR':'');
 if(window.AFIS)AFIS(bas,alt,p.ad.toLocaleUpperCase('tr-TR'));else toast('🏁 '+bas+' '+alt,'good');
 tone(d.sira===1?[784,988,1175,1568]:[660,880],0.5,'triangle',0.07);
 setTimeout(sonucAc,2600);yenileSoon();tabloYenile(p.id);}

function benimArac(){const c=player.car;return c&&!c.wreck?c:null;}
HOOK.tick.push(dt=>{if(!Y.hazir||MODE!=='world')return;
 if(DENEME)botTick(dt);
 const now=sunucu(),c=benimArac(),px=c?c.x:player.x,py=c?c.y:player.y;
 // katılma: ızgarada arabayla dur
 if(!Y.yaris){for(const p of PARKURLAR){if(!p.hazir)continue;const ic=izgaraBolge(p,px,py);
   if(!ic){Y.bekle[p.id]=0;Y.ipucu[p.id]=0;continue;}
   if(!c||Y.bekle[p.id]){Y.dur=0;continue;}
   const sp=Math.hypot(c.vx,c.vy);Y.dur=sp<1?Y.dur+dt:0;if(Y.dur<1.2)continue;Y.dur=0;
   if(!ARKA_UC.hazir()){if(!Y.ipucu[p.id]){Y.ipucu[p.id]=1;toast('🏁 Sokak yarışı için başlık ekranından Google ile giriş yap.');}continue;}
   const r=Y.acik[p.id];if(r&&r.kalkis_ms&&now>r.kalkis_ms-KILIT){if(!Y.ipucu[p.id]){Y.ipucu[p.id]=1;toast('🏁 '+p.ad+' parkurunda yarış sürüyor. Bitince yenisi açılır.');}continue;}
   katil(p);break;}}
 else yarisTick(dt,now,c,px,py);
 kapatTick(dt,now);
 hudCiz(now);});

function yarisTick(dt,now,c,px,py){const r=Y.yaris,p=PK[r.parkur],me=benimle(r);if(!p||!p.hazir)return;
 if(!me){Y.yaris=null;Y.durum=null;return;}
 if(Y.durum==='bitti'||me.sure_ms!=null||me.dnf)return;
 if(!r.kalkis_ms||now<r.kalkis_ms-DIZ){                       // lobi: ızgaradan çıkan ayrılır
  const ic=c&&izgaraBolge(p,px,py);Y.disari=ic?0:Y.disari+dt;
  if(Y.disari>1.5)ayril('Izgaradan çıktın; yarıştan ayrıldın.');return;}
 if(now<r.kalkis_ms){                                          // diziliş ve geri sayım
  if(!c){ayril('Arabadan indin; yarıştan ayrıldın.');return;}
  const g=p.izgara[me.izgara];if(!g)return;
  if(!Y.dizildi){Y.dizildi=true;Y.gecilen=Y.gonderilen=me.cp||0;Y.s=p.s0-6-(me.izgara>>1)*IZ_ARA;Y.gec={};Y.rak={};Y.disari=Y.uzak=0;Y.fark2=null;}
  c.x=g.x;c.y=g.y;c.a=g.a;c.vx=c.vy=0;c.steer=0;player.x=c.x;player.y=c.y;player.a=c.a;return;}
 // yarış
 Y.durum='yaris';
 if(!c){Y.disari+=dt;if(Y.disari>8){ayril('Arabadan indin; yarış senin için bitti (DNF).');return;}}else Y.disari=0;
 const q=yakin(p,px,py,Y.s,60,160);
 if(!q||q.d>q.hw+40){Y.uzak+=dt;if(Y.uzak>12){ayril('Parkurdan çok uzaklaştın; yarış senin için bitti (DNF).');return;}}
 else{Y.uzak=0;if(q.s>Y.s)Y.s=q.s;}
 // geçilen kontrol noktaları (sonuncusu bitiş)
 while(Y.gecilen<p.cp&&Y.s>=p.cpS[Y.gecilen]){Y.gecilen++;cpGecti(Y.gecilen,ARKA_UC.ben(),now);gonder();
  if(Y.gecilen<p.cp)tone([1040],0.07,'square',0.04);}
 // rakipler: her birinin parkurdaki yeri ve kontrol noktası geçiş anları
 for(const o of r.oyuncular){if(o.id===ARKA_UC.ben())continue;const k=ARKA_UC.konum(o.id);if(!k)continue;
  const R_=Y.rak[o.id]||(Y.rak[o.id]={s:null,k:0}),z=yakin(p,k.x,k.y,R_.s!=null?R_.s:p.s0-20,60,200);if(!z)continue;if(R_.s==null||z.s>R_.s)R_.s=z.s;
  while(R_.k<p.cp&&R_.s>=p.cpS[R_.k]){R_.k++;cpGecti(R_.k,o.id,now);}}}
// fark: kontrol noktasını önce geçenle aradaki süre
function cpGecti(k,id,now){(Y.gec[k]||(Y.gec[k]={}))[id]=now;const r=Y.yaris;if(!r)return;const me=ARKA_UC.ben(),G=Y.gec[k];
 if(id===me){let on=null;for(const[o,t]of Object.entries(G))if(o!==me&&(!on||t>on.t))on={id:o,t};
  if(on){const o=r.oyuncular.find(q=>q.id===on.id);Y.fark2={ms:now-on.t,ad:o?o.ad:'',t:performance.now()};}}
 else if(G[me]&&Object.keys(G).length===2){const o=r.oyuncular.find(q=>q.id===id);Y.fark2={ms:G[me]-now,ad:o?o.ad:'',t:performance.now()};}}

// sıralama: bitirenler sırasıyla, sonra parkurda en ilerideki, en sonda DNF
function siralama(){const r=Y.yaris;if(!r)return[];const p=PK[r.parkur],me=ARKA_UC.ben();
 return r.oyuncular.map(o=>{const R_=Y.rak[o.id],s=o.id===me?Y.s:(R_&&R_.s!=null?R_.s:(o.cp?p.cpS[o.cp-1]:p.s0-10));return{o,s,ben:o.id===me};})
  .sort((a,b)=>(a.o.dnf-b.o.dnf)||((a.o.sure_ms==null)-(b.o.sure_ms==null))||(a.o.sure_ms!=null?a.o.sira-b.o.sira:b.s-a.s));}

// ---------------------------------------------------------------- parkuru kapatma
const KAPALI=new Set(),KAPALI_N=new Set();let kapaliP=[];
function kapanisGuncelle(){KAPALI.clear();KAPALI_N.clear();const now=sunucu();
 kapaliP=PARKURLAR.filter(p=>{const r=Y.acik[p.id];return p.hazir&&r&&!r.bitti&&r.kalkis_ms&&now<r.kalkis_ms+660000;});
 for(const p of kapaliP){for(const e of p.kenar)KAPALI.add(e);for(const n of p.dugum)KAPALI_N.add(n);}}
const yaristaMi=p=>{const r=Y.yaris;return!!r&&r.parkur===p.id&&!!benimle(r)&&Y.durum!=='bitti';};
function icerde(x,y,pay){for(const p of kapaliP){const q=yakin(p,x,y);if(q&&q.d<q.hw+pay)return{p,q};}return null;}
function kapatTick(dt,now){if(!kapaliP.length)return;
 // trafik: parkurdakiler kalkar, parkura bağlanan kavşağa yaklaşan geri döner
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(c===player.car||c.bot||c.keep||c.cop)continue;
  if(c.ai){if(KAPALI.has(c.ai.e)){cars.splice(i,1);continue;}const e=EDGES[c.ai.e],n=c.ai.dir>0?e.b:e.a;
   if(KAPALI_N.has(n)){const kalan=c.ai.dir>0?e.P.len-c.ai.s:c.ai.s;if(kalan<24){if(e.o===0){c.ai.dir=-c.ai.dir;c.ai.v=Math.min(c.ai.v,3);}
     else if(Math.hypot(c.x-player.x,c.y-player.y)>70)cars.splice(i,1);else c.ai.v=0;}}}
  else if(icerde(c.x,c.y,0.5))cars.splice(i,1);}
 // yayalar kaldırıma itilir
 for(const pd of peds){if(pd.olu||pd.keep)continue;const z=icerde(pd.x,pd.y,0.2);if(!z)continue;const{q}=z,d=q.d||0.01,nx=(pd.x-q.qx)/d,ny=(pd.y-q.qy)/d;
  pd.x=q.qx+nx*(q.hw+0.9);pd.y=q.qy+ny*(q.hw+0.9);}
 // yarışmayan oyuncu kalkışa 3 sn kala parkurdan dışarı itilir
 const c=benimArac();for(const p of kapaliP){const r=Y.acik[p.id];if(yaristaMi(p)||now<r.kalkis_ms-KILIT)continue;
  const x=c?c.x:player.x,y=c?c.y:player.y,pay=c?c.Wd/2:0.3,q=yakin(p,x,y);if(!q||q.d>=q.hw+pay)continue;
  let nx,ny;if(q.d>0.05){nx=(x-q.qx)/q.d;ny=(y-q.qy)/q.d;}else{nx=-q.uy;ny=q.ux;}
  const k=q.hw+pay+0.4;if(c){c.x=q.qx+nx*k;c.y=q.qy+ny*k;const vn=c.vx*nx+c.vy*ny;if(vn<0){c.vx-=nx*vn;c.vy-=ny*vn;}player.x=c.x;player.y=c.y;}else{player.x=q.qx+nx*k;player.y=q.qy+ny*k;}
  if(!Y.kapaliTost[r.id]){Y.kapaliTost[r.id]=1;toast('🚧 '+p.ad+' yarış için kapalı. Yarış bitince açılır.','bad');}}}
// trafik kapalı yola girmesin, kapalı yolda doğmasın
const _nextEdge=nextEdge,_spawnAI=spawnAI;
window.nextEdge=function(ai){if(!KAPALI.size)return _nextEdge(ai);const e=EDGES[ai.e],node=ai.dir>0?e.b:e.a,opts=ADJ[node].filter(o=>o.e!==ai.e&&!KAPALI.has(o.e));
 if(!opts.length){ai.dir=-ai.dir;return false;}let tot=0;for(const o of opts)tot+=EW[EDGES[o.e].c];let r=rnd()*tot,ch=opts[0];for(const o of opts){r-=EW[EDGES[o.e].c];if(r<=0){ch=o;break;}}
 ai.e=ch.e;ai.dir=ch.dir;ai.max=AISPD[EDGES[ch.e].c]*R(0.8,1.05);return true;};
window.spawnAI=function(...a){const c=_spawnAI(...a);if(c&&KAPALI.size&&(KAPALI.has(c.ai.e)||icerde(c.x,c.y,2))){const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);return null;}return c;};
// yarışçı kırmızı ışıkta geçince ceza yemesin (yol kapalı)
const _crime=crime;window.crime=function(lvl,msg,...a){if(Y.durum==='yaris'&&/Kırmızı/.test(String(msg||'')))return;return _crime(lvl,msg,...a);};

// ---------------------------------------------------------------- HUD
const SIMG={bayrak:0,isik:1,krono:2,kupa:3,kapi:4,kursu:5,bariyer:6,araba:7};
const sim=(k,px)=>{const i=SIMG[k];return `width:${px}px;height:${px}px;background:currentColor;-webkit-mask:url(${U}yaris-simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100}%/400% 200% no-repeat;mask:url(${U}yaris-simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100}%/400% 200% no-repeat`;};
(function(){const st=document.createElement('style');st.textContent=`
#yrs{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:4;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;
 font-family:var(--fb,'Barlow Condensed',sans-serif);color:var(--ak,#f5f1e8);text-shadow:var(--kontur,0 0 3px #000);text-align:center;width:min(560px,calc(100vw - 24px))}
#yrs[hidden],#yrs [hidden]{display:none!important}
body.yarista #boss,body.yarista #obj{display:none!important}
body.yarista:not(.touch) #toasts{top:clamp(250px,40vh,330px)}
.ys-i{display:inline-block;flex:none;filter:drop-shadow(1px 1px 0 #000)}
.ys-lobi{display:flex;flex-direction:column;align-items:center;gap:2px}
.ys-lobi img{width:min(300px,60vw);height:auto;filter:drop-shadow(0 4px 0 rgba(0,0,0,.45))}
.ys-pk{font:400 20px var(--fd,'Bungee',sans-serif);letter-spacing:.04em;color:var(--taksi,#ffc61a)}
.ys-alt{font:600 16px var(--fb);color:var(--soluk,#a9adb8)}
.ys-izg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 10px;margin:4px 0 0;padding:0;list-style:none;font:700 italic 19px var(--fb)}
.ys-izg li{display:inline-flex;align-items:center;gap:5px}.ys-izg li i{font:400 13px var(--fd);color:var(--asfalt,#0d0e12);background:var(--taksi);text-shadow:none;padding:1px 5px 0;border-radius:2px}
.ys-izg li.ben{color:var(--taksi)}
.ys-not{font:700 20px var(--fb);margin:2px 0 0}.ys-not b{font:400 30px var(--fd);color:var(--taksi);vertical-align:-3px;margin-left:6px;font-variant-numeric:tabular-nums}
.ys-isik{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:8vh}
.ys-isik div{display:flex;gap:18px}
.ys-isik i{--r:clamp(44px,8vw,74px);width:var(--r);height:var(--r);border-radius:50%;box-shadow:0 0 0 3px #000,0 6px 0 rgba(0,0,0,.5);
 background:radial-gradient(circle,#000 0 14%,#1b2a6b 15% 33%,#d9dde6 34% 52%,#13204a 53% 100%);transition:background .12s,box-shadow .12s}
.ys-isik i.k{background:radial-gradient(circle,#000 0 14%,#ff3b3b 15% 33%,#ffd6d6 34% 52%,#a1101a 53% 100%);box-shadow:0 0 0 3px #000,0 0 28px 6px rgba(255,59,59,.65)}
.ys-isik i.y{background:radial-gradient(circle,#000 0 14%,#6fdc8c 15% 33%,#eafff0 34% 52%,#13803a 53% 100%);box-shadow:0 0 0 3px #000,0 0 34px 8px rgba(111,220,140,.75)}
.ys-isik b{font:400 clamp(34px,7vw,64px) var(--fd);letter-spacing:.02em;color:var(--taksi);transform:skewX(-8deg);
 text-shadow:0 2px 0 #fff3,3px 4px 0 var(--nazar,#1f4fe0),0 0 3px #000,2px 2px 0 #000,-2px 2px 0 #000;animation:ys-bas .5s ease-out}
@keyframes ys-bas{from{transform:skewX(-8deg) scale(1.35);opacity:0}to{transform:skewX(-8deg) scale(1);opacity:1}}
.ys-ust{display:flex;align-items:flex-end;justify-content:center;gap:18px}
.ys-sira{display:flex;align-items:baseline;gap:2px;font:400 52px/0.9 var(--fd);color:var(--taksi)}.ys-sira small{font-size:22px;color:var(--ak)}
.ys-sira em{display:block;font:700 13px var(--fb);letter-spacing:.14em;color:var(--soluk);font-style:normal;margin-left:6px}
.ys-sure{display:flex;flex-direction:column;align-items:center}
.ys-sure b{display:inline-flex;align-items:center;gap:6px;font:800 italic 40px/1 var(--fb);font-variant-numeric:tabular-nums;letter-spacing:.01em}
.ys-fark{font:700 italic 18px var(--fb);min-height:22px;font-variant-numeric:tabular-nums}.ys-fark.on{color:var(--para,#6fdc8c)}.ys-fark.arka{color:var(--neon,#ff3b3b)}
.ys-kn{display:flex;flex-direction:column;align-items:center;font:800 italic 20px/1.05 var(--fb);font-variant-numeric:tabular-nums}
.ys-kn .ok{width:34px;height:34px;display:block;transition:transform .15s linear;color:var(--taksi)}
.ys-kn small{font:600 14px var(--fb);color:var(--soluk)}
#yrsListe{position:fixed;left:18px;top:42%;z-index:4;pointer-events:none;margin:0;padding:0;list-style:none;font:700 italic 19px/1.25 var(--fb);color:var(--ak);text-shadow:var(--kontur,0 0 3px #000);font-variant-numeric:tabular-nums}
#yrsListe li{display:flex;gap:8px;align-items:baseline}#yrsListe li i{font:400 15px var(--fd);color:var(--taksi);font-style:normal;width:18px;text-align:right}
#yrsListe li.ben{color:var(--taksi)}#yrsListe li small{font:600 15px var(--fb);color:var(--soluk)}#yrsListe li.dnf{opacity:.55}
#yrsSonuc{position:fixed;inset:0;z-index:13;display:flex;align-items:center;justify-content:center;background:rgba(5,6,9,.55);padding:12px;box-sizing:border-box}
#yrsSonuc[hidden]{display:none}
#yrsSonuc .kart{width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:var(--cam,rgba(13,14,18,.86));border-top:4px solid var(--taksi);
 box-shadow:0 18px 40px rgba(0,0,0,.6);padding:16px 20px 18px;box-sizing:border-box;text-align:center;font-family:var(--fb);color:var(--ak);
 background-image:linear-gradient(rgba(13,14,18,.9),rgba(13,14,18,.94)),url(${U}yukleme6.jpg);background-size:cover;background-position:70% 40%;animation:ys-gel .22s ease-out}
@keyframes ys-gel{from{transform:translateY(14px);opacity:0}to{transform:none;opacity:1}}
#yrsSonuc img{width:min(280px,70%);height:auto}
#yrsSonuc h2{margin:4px 0 2px;font:400 22px var(--fd);color:var(--taksi);letter-spacing:.04em}
#yrsSonuc .alt{margin:0 0 10px;font:600 16px var(--fb);color:var(--soluk)}
#yrsSonuc .rozet{display:inline-block;margin:0 4px 10px;padding:3px 10px 2px;font:400 14px var(--fd);letter-spacing:.04em;color:var(--asfalt);background:var(--taksi)}
#yrsSonuc .rozet.mavi{background:var(--nazar2,#7cc8ff)}
#yrsSonuc table{width:100%;border-collapse:collapse;font:600 18px var(--fb);font-variant-numeric:tabular-nums;text-align:left}
#yrsSonuc th{font:700 13px var(--fb);letter-spacing:.12em;color:var(--soluk);padding:4px 6px;border-bottom:1px solid #ffffff22}
#yrsSonuc td{padding:6px;border-bottom:1px solid #ffffff12}#yrsSonuc td.n{font:400 18px var(--fd);color:var(--taksi);width:28px}
#yrsSonuc td.s{text-align:right;font-weight:800;font-style:italic}#yrsSonuc th.s{text-align:right}
#yrsSonuc tr.ben td{color:var(--taksi)}#yrsSonuc tr.dnf td{color:var(--soluk)}
#yrsSonuc td small{display:block;font:500 14px var(--fb);color:var(--soluk)}
#yrsSonuc .bekle{margin:10px 0 0;font:600 16px var(--fb);color:var(--soluk)}
#yrsSonuc button{margin-top:14px;min-height:44px;min-width:160px;padding:0 22px;border:0;background:var(--taksi);color:var(--asfalt);font:400 17px var(--fd);letter-spacing:.04em;cursor:pointer}
#yrsSonuc button:hover{filter:brightness(1.08)}#yrsSonuc button:focus-visible{outline:3px solid var(--nazar2,#7cc8ff);outline-offset:3px}
body.touch #yrs{top:calc(58px + var(--st,0px));width:min(420px,calc(100vw - 440px))}
body.touch .ys-lobi img{width:min(200px,40vw)}body.touch .ys-sira{font-size:38px}body.touch .ys-sure b{font-size:30px}
body.touch #yrsListe{left:calc(10px + var(--sl,0px));top:auto;bottom:calc(46% + 10px);font-size:16px}
@media (max-height:430px){#yrs{gap:2px}.ys-lobi img{display:none}.ys-isik{margin-top:2vh}.ys-sira{font-size:34px}.ys-sure b{font-size:28px}.ys-kn .ok{width:26px;height:26px}#yrsListe{font-size:15px}}
@media (max-width:600px){#yrs{width:calc(100vw - 16px)}body.touch #yrs{width:calc(100vw - 80px);left:8px;transform:none;top:calc(var(--st,0px) + min(46vw,210px))}#yrsListe li:nth-child(n+4){display:none}}
@media (prefers-reduced-motion:reduce){.ys-isik b,#yrsSonuc .kart{animation:none}.ys-kn .ok{transition:none}}
`;document.head.appendChild(st);})();
const D=document.createElement('div');D.id='yrs';D.hidden=true;D.setAttribute('aria-live','polite');
D.innerHTML=`<div class="ys-lobi"><img src="${U}yaris-logo.png" alt="Sokak Yarışı"><span class="ys-pk"></span><span class="ys-alt"></span><ul class="ys-izg"></ul><p class="ys-not"></p></div>
<div class="ys-isik" hidden><div><i></i><i></i><i></i></div><b hidden>BAS GAZA!</b></div>
<div class="ys-ust" hidden><div class="ys-sira"><b>1</b><small>/2</small><em>SIRA</em></div>
 <div class="ys-sure"><b><span class="ys-i" style="${sim('krono',26)}"></span><span class="t">0:00,00</span></b><span class="ys-fark"></span></div>
 <div class="ys-kn"><span class="ok ys-i" style="${sim('araba',34)}"></span><span class="k">KN 0/0</span><small class="m"></small></div></div>`;
document.body.appendChild(D);
const LST=document.createElement('ol');LST.id='yrsListe';LST.hidden=true;document.body.appendChild(LST);
const SON=document.createElement('div');SON.id='yrsSonuc';SON.hidden=true;SON.setAttribute('role','dialog');SON.setAttribute('aria-modal','true');SON.setAttribute('aria-labelledby','yrsBaslik');
document.body.appendChild(SON);
const $y=s=>D.querySelector(s);
let hudT=0,hudSon='';
function hudCiz(now){const r=Y.yaris,goster=!!r&&MODE==='world';document.body.classList.toggle('yarista',goster);
 if(!goster){if(!D.hidden){D.hidden=true;LST.hidden=true;}Y.isik=-1;return;}
 if(performance.now()-hudT<90)return;hudT=performance.now();D.hidden=false;
 const p=PK[r.parkur],me=ARKA_UC.ben(),kalan=r.kalkis_ms?r.kalkis_ms-now:null;
 const lobi=!r.kalkis_ms||kalan>4000,isik=r.kalkis_ms&&kalan<=4000&&kalan>-1400,yaris=r.kalkis_ms&&kalan<=0;
 $y('.ys-lobi').hidden=!lobi;$y('.ys-isik').hidden=!isik;$y('.ys-ust').hidden=!yaris;
 if(lobi){$y('.ys-pk').textContent=p.ad.toLocaleUpperCase('tr-TR');$y('.ys-alt').textContent=p.alt+' · '+kmYaz(p.uzunluk);
  const h=r.oyuncular.map(o=>`<li class="${o.id===me?'ben':''}"><i>${o.izgara+1}</i>${hx(o.ad)}</li>`).join('');if(h!==hudSon){hudSon=h;$y('.ys-izg').innerHTML=h;}
  $y('.ys-not').innerHTML=r.kalkis_ms?`Izgaraya diziliyorsunuz. Kalkışa <b>${Math.ceil(kalan/1000)}</b>`:`Rakip bekleniyor. Izgarada dur · ${r.oyuncular.length}/8`;}
 if(isik){const L=D.querySelectorAll('.ys-isik i'),yan=kalan<=0?3:kalan<=1000?3:kalan<=2000?2:kalan<=3000?1:0;
  if(yan!==Y.isik){Y.isik=yan;if(kalan<=0)tone([880,1320],0.45,'square',0.07);else if(yan>0)tone([440],0.16,'square',0.05);}
  L.forEach((el,i)=>el.className=kalan<=0?'y':i<yan?'k':'');$y('.ys-isik b').hidden=kalan>0;}
 if(yaris){const o=benimle(r),bitmis=o&&o.sure_ms!=null,sure=bitmis?o.sure_ms:now-r.kalkis_ms;
  $y('.ys-sure .t').textContent=o&&o.dnf?'DNF':sureYaz(sure);
  const S=siralama(),i=S.findIndex(q=>q.ben);$y('.ys-sira b').textContent=i+1;$y('.ys-sira small').textContent='/'+S.length;
  const kn=Math.min(Y.gecilen+1,p.cp);$y('.ys-kn .k').textContent=bitmis?'BİTTİ':kn===p.cp?'BİTİŞ':'KN '+kn+'/'+(p.cp-1);
  const hedef=p.yer(p.cpS[Math.min(Y.gecilen,p.cp-1)]),c=benimArac(),px=c?c.x:player.x,py=c?c.y:player.y,dx=hedef.x-px,dy=hedef.y-py;
  $y('.ys-kn .m').textContent=bitmis?'':Math.round(Math.hypot(dx,dy))+' m';
  const a=-Math.PI/2-VROT,sx=dx*Math.cos(a)-dy*Math.sin(a),sy=dx*Math.sin(a)+dy*Math.cos(a);$y('.ys-kn .ok').style.transform=`rotate(${Math.atan2(sx,-sy)}rad)`;
  const F=$y('.ys-fark'),f=Y.fark2;if(f&&performance.now()-f.t<4500){F.textContent=farkYaz(f.ms)+' · '+(f.ms>0?'önde '+f.ad:'arkada '+f.ad);F.className='ys-fark '+(f.ms>0?'arka':'on');}else{F.textContent='';F.className='ys-fark';}
  LST.hidden=false;const lh=S.map((q,k)=>`<li class="${q.ben?'ben':''}${q.o.dnf?' dnf':''}"><i>${k+1}</i>${hx(q.o.ad)}${q.o.sure_ms!=null?` <small>${sureYaz(q.o.sure_ms)}</small>`:q.o.dnf?' <small>DNF</small>':''}</li>`).join('');
  if(LST.dataset.h!==lh){LST.dataset.h=lh;LST.innerHTML=lh;}}
 else LST.hidden=true;}

// sonuç kartı: ilk kendi bitişinde açılır, diğerleri bitirdikçe güncellenir
function sonucAc(){if(!Y.yaris)return;SON.hidden=false;sonucCiz();const b=SON.querySelector('button');if(b)b.focus();}
function sonucKapat(){if(SON.hidden)return;SON.hidden=true;const r=Y.yaris;if(r&&(r.bitti||Y.durum==='bitti')){Y.yaris=null;Y.durum=null;}}
function sonucCiz(){if(SON.hidden||!Y.yaris)return;const r=Y.yaris,p=PK[r.parkur],me=ARKA_UC.ben(),d=Y.sonuc;
 const S=siralama(),kazanan=S.find(q=>q.o.sira===1),en=kazanan?kazanan.o.sure_ms:null,devam=S.some(q=>q.o.sure_ms==null&&!q.o.dnf)&&!r.bitti;
 const satir=S.map((q,k)=>{const o=q.o,s=o.sure_ms!=null?sureYaz(o.sure_ms):o.dnf?'DNF':'yarışıyor';
  const f=o.sure_ms!=null&&en!=null&&o.sure_ms!==en?`<small>${farkYaz(o.sure_ms-en)}</small>`:'';
  return `<tr class="${q.ben?'ben':''}${o.dnf?' dnf':''}"><td class="n">${o.sure_ms!=null?o.sira:k+1}</td><td>${hx(o.ad)}${q.ben?' (sen)':''}<small>${hx(aracAd(o.arac))}</small></td><td class="s">${s}${f}</td></tr>`;}).join('');
 const roz=d?(d.parkur_rekoru?'<span class="rozet">PARKUR REKORU</span>':'')+(d.kisisel&&!d.parkur_rekoru?'<span class="rozet mavi">KİŞİSEL REKOR</span>':''):'';
 const h=`<div class="kart"><img src="${U}yaris-logo.png" alt="Sokak Yarışı"><h2 id="yrsBaslik">${hx(p.ad.toLocaleUpperCase('tr-TR'))} · SONUÇ</h2>
  <p class="alt">${hx(p.alt)} · ${kmYaz(p.uzunluk)}</p>${roz}
  <table><thead><tr><th>#</th><th>OYUNCU</th><th class="s">SÜRE</th></tr></thead><tbody>${satir}</tbody></table>
  ${devam?'<p class="bekle">Diğer yarışçılar bekleniyor. Yarış, ilk bitirenden 60 sn sonra kapanır.</p>':''}
  <button type="button" data-yrs="kapat">Kapat</button></div>`;
 if(SON.dataset.h===h)return;SON.dataset.h=h;const odak=document.activeElement&&SON.contains(document.activeElement);SON.innerHTML=h;if(odak)SON.querySelector('button').focus();}
SON.addEventListener('click',e=>{if(e.target.closest('[data-yrs="kapat"]')||e.target===SON)sonucKapat();});
document.addEventListener('keydown',e=>{if(SON.hidden)return;if(e.code==='Escape'||e.code==='Enter'){e.preventDefault();e.stopPropagation();sonucKapat();}},true);

// ---------------------------------------------------------------- 3D: başlangıç/bitiş kapısı, zemin çizgisi, skorbord, bariyer, kontrol kapısı
const PANO_IC=[121,131,907,650];   // assets/ui/skorbord.jpg içindeki boş koyu alan (1024×768'de)
const panoImg=new Image();panoImg.src=U+'skorbord.jpg';panoImg.onload=()=>PARKURLAR.forEach(panoCiz);
let fontHazir=false;if(document.fonts)Promise.all([document.fonts.load('40px Bungee'),document.fonts.load('700 30px "Barlow Condensed"'),document.fonts.load('italic 800 30px "Barlow Condensed"')]).then(()=>{fontHazir=true;PARKURLAR.forEach(panoCiz);bantlar();}).catch(()=>{});
const FD='Bungee, Impact, sans-serif',FB='"Barlow Condensed", "Arial Narrow", sans-serif';
function panoCiz(p){if(!p.pano)return;const cv=p.pano.cv,x=cv.getContext('2d'),[l,t,r,b]=PANO_IC,T=Y.tablo[p.id];
 if(panoImg.complete&&panoImg.naturalWidth)x.drawImage(panoImg,0,0,1024,768);else{x.fillStyle='#0b0f1c';x.fillRect(0,0,1024,768);}
 x.save();x.beginPath();x.rect(l,t,r-l,b-t);x.clip();x.textBaseline='middle';
 x.fillStyle='#ffc61a';x.font=`44px ${FD}`;x.textAlign='left';x.fillText(p.ad.toLocaleUpperCase('tr-TR'),l+26,t+46);
 x.fillStyle='#7cc8ff';x.font=`700 26px ${FB}`;x.textAlign='right';x.fillText('EN İYİ 10 · '+kmYaz(p.uzunluk),r-26,t+50);
 x.fillStyle='#ffffff22';x.fillRect(l+24,t+82,r-l-48,2);
 const L=T?T.liste:null,y0=t+112,rh=34;
 if(!L||!L.length){x.fillStyle='#f5f1e8';x.textAlign='center';x.font=`700 34px ${FB}`;
  x.fillText(ARKA_UC.okunur()?(T?'Henüz süre yok. İlk rekoru sen kır.':'Süreler yükleniyor…'):'Skorbord için internet gerekir.',(l+r)/2,(t+b)/2-10);}
 else L.forEach((q,i)=>{const y=y0+i*rh;x.textAlign='right';x.fillStyle=i<3?'#ffc61a':'#a9adb8';x.font=`26px ${FD}`;x.fillText(String(i+1),l+70,y);
  x.textAlign='left';x.fillStyle='#f5f1e8';x.font=`700 30px ${FB}`;const ad=String(q.ad).slice(0,16);x.fillText(ad,l+88,y);
  const w=x.measureText(ad).width;x.fillStyle='#a9adb8';x.font=`600 22px ${FB}`;x.fillText(aracAd(q.arac),l+100+w,y+2);
  x.textAlign='right';x.fillStyle=i===0?'#ffc61a':'#f5f1e8';x.font=`italic 800 32px ${FB}`;x.fillText(sureYaz(q.sure_ms),r-26,y);});
 const S=T&&T.son;x.fillStyle='#ffffff22';x.fillRect(l+24,b-74,r-l-48,2);x.textAlign='left';
 x.fillStyle='#7cc8ff';x.font=`700 22px ${FB}`;x.fillText('SON YARIŞ',l+26,b-44);x.fillStyle='#f5f1e8';x.font=`600 24px ${FB}`;
 const son=S&&S.oyuncular&&S.oyuncular.length?S.oyuncular.slice(0,4).map(o=>(o.sira?o.sira+'. ':'')+o.ad+' '+(o.dnf?'DNF':sureYaz(o.sure_ms))).join('  ·  '):'Henüz yarış yapılmadı.';
 let s=son;while(x.measureText(s).width>r-l-150&&s.length>4)s=s.slice(0,-2);x.fillText(s===son?s:s+'…',l+130,b-44);
 x.restore();p.pano.tx.needsUpdate=true;}
function bantCiz(cv,yazi,alt){const x=cv.getContext('2d'),W=cv.width,H=cv.height,k=H/12;x.fillStyle='#0d0e12';x.fillRect(0,0,W,H);
 for(let i=0;i<W/k;i++){x.fillStyle=i%2?'#f5f1e8':'#0d0e12';x.fillRect(i*k,0,k,k);x.fillStyle=i%2?'#0d0e12':'#f5f1e8';x.fillRect(i*k,H-k,k,k);}
 x.fillStyle='#ffc61a';x.fillRect(0,k,W,H-2*k);x.textAlign='center';x.textBaseline='middle';
 let f=Math.round(H*0.46);x.font=`${f}px ${FD}`;while(x.measureText(yazi).width>W*0.9&&f>10){f-=2;x.font=`${f}px ${FD}`;}
 x.fillStyle='#1f4fe0';x.fillText(yazi,W/2+3,H*0.44+3);x.fillStyle='#0d0e12';x.fillText(yazi,W/2,H*0.44);
 x.font=`700 ${Math.round(H*0.15)}px ${FB}`;x.fillText(alt,W/2,H*0.76);}
function bantlar(){for(const p of PARKURLAR)for(const k of p.kapilar||[]){bantCiz(k.cv,k.yazi,k.alt);k.tx.needsUpdate=true;}}
const M3={kur:false};
function yanYer(p,s,uzak){const q=p.yer(s);for(const sg of[1,-1]){const o=q.hw+uzak,x=q.x-q.uy*o*sg,y=q.y+q.ux*o*sg;if(walk(x,y)&&!(mb(x,y)&2))return{x,y,q,sg};}
 return{x:q.x-q.uy*(q.hw+uzak),y:q.y+q.ux*(q.hw+uzak),q,sg:1};}
function kur3(sc){if(M3.kur||!Y.hazir)return;M3.kur=true;
 const metal=new THREE.MeshLambertMaterial({color:0x3b4148}),koyu=new THREE.MeshLambertMaterial({color:0x15171b});
 const direk=new THREE.CylinderGeometry(0.16,0.2,1,10);direk.translate(0,0.5,0);
 const dama=document.createElement('canvas');dama.width=256;dama.height=32;{const x=dama.getContext('2d');for(let j=0;j<2;j++)for(let i=0;i<16;i++){x.fillStyle=(i+j)%2?'#f5f1e8':'#111';x.fillRect(i*16,j*16,16,16);}}
 const damaTx=new THREE.CanvasTexture(dama);damaTx.wrapS=THREE.RepeatWrapping;
 for(const p of PARKURLAR){if(!p.hazir)continue;const G=new THREE.Group();p.kapilar=[];
  for(const[s,yazi,alt]of[[p.s0,'BAŞLANGIÇ',p.ad.toLocaleUpperCase('tr-TR')+' · SOKAK YARIŞI'],[p.s1,'BİTİŞ',p.ad.toLocaleUpperCase('tr-TR')]]){
   const q=p.yer(s),ya=Math.atan2(q.uy,q.ux),w=q.hw*2+1.6,z=hAt(q.x,q.y);
   // zemin: dama çizgi
   const tx=damaTx.clone();tx.needsUpdate=true;tx.rotation=Math.PI/2;tx.center.set(0.5,0.5);tx.repeat.set(Math.max(1,Math.round((w-1.6)/0.6))/16,1);
   const zm=new THREE.Mesh(new THREE.PlaneGeometry(1.2,w-1.6),new THREE.MeshLambertMaterial({map:tx,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
   zm.rotation.x=-Math.PI/2;const zg=new THREE.Group();zg.add(zm);zg.position.set(q.x,z+0.05,q.y);zg.rotation.y=-ya;G.add(zg);
   // kapı: iki direk ve bant
   const kap=new THREE.Group();kap.position.set(q.x,z,q.y);kap.rotation.y=-ya;
   for(const sg of[-1,1]){const d=new THREE.Mesh(direk,metal);d.scale.set(1,7.2,1);d.position.set(0,0,sg*w/2);d.castShadow=true;kap.add(d);}
   const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.max(128,Math.round(1024*2.2/w));bantCiz(cv,yazi,alt);
   const btx=new THREE.CanvasTexture(cv);btx.anisotropy=4;const bm=new THREE.MeshBasicMaterial({map:btx});
   const bant=new THREE.Mesh(new THREE.BoxGeometry(0.25,2.2,w),[bm,bm,koyu,koyu,koyu,koyu]);bant.position.y=6.1;bant.castShadow=true;kap.add(bant);
   G.add(kap);p.kapilar.push({cv,tx:btx,yazi,alt});}
  // skorbord: başlangıç çizgisinin 10 m ilerisinde ve bitişin 6 m ilerisinde, yol kenarında, gelen yarışçıya dönük
  p.pano={cv:document.createElement('canvas')};p.pano.cv.width=1024;p.pano.cv.height=768;p.pano.tx=new THREE.CanvasTexture(p.pano.cv);p.pano.tx.anisotropy=4;
  const pm=new THREE.MeshBasicMaterial({map:p.pano.tx});
  for(const s of[p.s0+10,p.s1+6]){const Y_=yanYer(p,s,2.6),z=hAt(Y_.x,Y_.y),gr=new THREE.Group();gr.position.set(Y_.x,z,Y_.y);
   const fx=-Y_.q.ux+(-Y_.q.uy*-Y_.sg)*0.35,fy=-Y_.q.uy+(Y_.q.ux*-Y_.sg)*0.35;gr.rotation.y=Math.atan2(fx,fy);
   for(const sg of[-1,1]){const d=new THREE.Mesh(direk,metal);d.scale.set(0.8,3.2,0.8);d.position.set(sg*2.2,0,-0.15);d.castShadow=true;gr.add(d);}
   const pano=new THREE.Mesh(new THREE.BoxGeometry(5.6,4.2,0.22),[koyu,koyu,koyu,koyu,pm,koyu]);pano.position.y=2.2+2.1;pano.castShadow=true;gr.add(pano);G.add(gr);}
  panoCiz(p);
  // bariyerler (parkur kapanınca görünür)
  if(p.bariyer.length){const cvb=document.createElement('canvas');cvb.width=128;cvb.height=64;const x=cvb.getContext('2d');x.fillStyle='#f4f1ea';x.fillRect(0,0,128,64);x.fillStyle='#e8521c';
   for(let i=-2;i<8;i++){x.beginPath();x.moveTo(i*24,64);x.lineTo(i*24+16,64);x.lineTo(i*24+48,0);x.lineTo(i*24+32,0);x.fill();}
   const bg=new THREE.BoxGeometry(1.5,0.9,0.18);bg.translate(0,0.6,0);const im=new THREE.InstancedMesh(bg,new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(cvb)}),p.bariyer.length);
   const o=new THREE.Object3D();p.bariyer.forEach((b,i)=>{o.position.set(b.x,hAt(b.x,b.y),b.y);o.rotation.set(0,-b.a,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});
   im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.castShadow=true;im.visible=false;sc.add(im);p.bar3=im;}
  sc.add(G);p.g3=G;}
 // kontrol noktası kapısı: iki ışıklı direk ve aralarında yarı saydam şerit (yalnız yarışçı görür)
 const kg=new THREE.Group(),neon=new THREE.MeshBasicMaterial({color:0xffc61a}),serit=new THREE.MeshBasicMaterial({color:0xffc61a,transparent:true,opacity:0.22,side:THREE.DoubleSide,depthWrite:false});
 for(const sg of[-1,1]){const d=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,7,10),neon);d.position.set(0,3.5,sg);d.name='d'+sg;kg.add(d);}
 const sr=new THREE.Mesh(new THREE.PlaneGeometry(1,2.2),serit);sr.position.y=4.6;sr.rotation.y=Math.PI/2;sr.name='s';kg.add(sr);
 kg.visible=false;sc.add(kg);M3.kn=kg;}
HOOK.sync3.push(sc=>{if(!Y.hazir)return;kur3(sc);
 for(const p of PARKURLAR)if(p.bar3)p.bar3.visible=kapaliP.includes(p);
 const r=Y.yaris,kg=M3.kn;if(!kg)return;
 if(r&&Y.durum==='yaris'&&Y.gecilen<PK[r.parkur].cp-1){const p=PK[r.parkur],q=p.yer(p.cpS[Y.gecilen]),w=q.hw+0.4;
  kg.visible=true;kg.position.set(q.x,hAt(q.x,q.y),q.y);kg.rotation.y=-Math.atan2(q.uy,q.ux);
  kg.getObjectByName('d-1').position.z=-w;kg.getObjectByName('d1').position.z=w;const s=kg.getObjectByName('s');s.scale.x=w*2;
  s.material.opacity=0.16+0.1*Math.sin(performance.now()/180);}
 else kg.visible=false;});

// ---------------------------------------------------------------- 2D çizim, mini harita, büyük harita
function cizgi2(o){const{q,w}=o;g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.uy,q.ux));const k=0.6;
 for(let i=0;i*k<w;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#f5f1e8':'#111';g.fillRect(-0.6+j*k,-w/2+i*k,k,k);}g.restore();}
HOOK.dyn.push(dyn=>{if(!Y.hazir)return;for(const p of PARKURLAR){if(!p.hazir)continue;
 if(!p.c2)p.c2=[p.s0,p.s1].map(s=>{const q=p.yer(s);return{q,w:q.hw*2};});for(const o of p.c2)dyn(o.q.x,o.q.y,o.w,cizgi2,o);}});
function rotaCiz(ctx,P2,p,renk,gen,kesik){const pts=p.P.p;ctx.save();ctx.strokeStyle=renk;ctx.lineWidth=gen;ctx.lineCap='round';ctx.lineJoin='round';if(kesik)ctx.setLineDash(kesik);
 ctx.beginPath();pts.forEach((q,i)=>{const[x,y]=P2(q[0],q[1]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.restore();}
function bayrakCiz(ctx,x,y,r){ctx.save();ctx.fillStyle='#0d0e12';ctx.strokeStyle='#ffc61a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();
 const k=r*0.5;for(let j=0;j<2;j++)for(let i=0;i<2;i++){ctx.fillStyle=(i+j)%2?'#0d0e12':'#f5f1e8';ctx.fillRect(x-k+i*k,y-k+j*k,k,k);}ctx.restore();}
HOOK.mini.push((P2,s)=>{if(!Y.hazir)return;const r=Y.yaris;
 for(const p of PARKURLAR){if(!p.hazir)continue;const ben=r&&r.parkur===p.id,kap=kapaliP.includes(p);
  if(ben)rotaCiz(mg2,P2,p,'#ffc61a',4);else if(kap)rotaCiz(mg2,P2,p,'rgba(255,59,59,.85)',3,[5,4]);
  const[x,y]=P2(p.izgara[0].x,p.izgara[0].y);if(x>-10&&y>-10&&x<s+10&&y<s+10)bayrakCiz(mg2,x,y,6);}});
HOOK.big.push(tp=>{if(!Y.hazir)return;g.save();g.font='700 13px "Barlow Condensed","Trebuchet MS",sans-serif';g.textAlign='center';
 for(const p of PARKURLAR){if(!p.hazir)continue;rotaCiz(g,tp,p,kapaliP.includes(p)?'rgba(255,59,59,.9)':'rgba(255,198,26,.85)',3,[7,5]);
  const[x,y]=tp(p.izgara[0].x,p.izgara[0].y);bayrakCiz(g,x,y,8);const t='🏁 '+p.ad,w=g.measureText(t).width+12;
  g.fillStyle='rgba(13,14,18,.86)';g.fillRect(x-w/2,y-30,w,18);g.fillStyle='#ffc61a';g.fillText(t,x,y-17);}
 g.restore();});

// ---------------------------------------------------------------- menü sekmesi
HOOK.tabs.push(['yaris','YARIŞ']);
HOOK.tab.yaris=()=>{const now=sunucu();let h=`<div style="text-align:center;margin:4px 0 8px"><img src="${U}yaris-logo.png" alt="Sokak Yarışı" style="width:min(300px,70%);height:auto"></div>
 <p style="margin:0 0 10px;color:#aab;line-height:1.45">Google ile giriş yap, arabayla bir parkurun başlangıç ızgarasına gel ve dur. Bir rakip daha gelince 12 sn sonra kalkış. Yarış süresince parkur trafiğe kapanır. Süreler sunucuda tutulur ve kapıdaki skorbordlara yazılır.</p>`;
 for(const p of PARKURLAR){const r=Y.acik[p.id],T=Y.tablo[p.id],L=T&&T.liste||[];
  const dur=!r?'Boş':!r.kalkis_ms?`Lobide ${r.oyuncular.length} kişi`:now<r.kalkis_ms?'Kalkış birazdan':'Yarış sürüyor (yol kapalı)';
  h+=`<div class="row"><span><b>🏁 ${hx(p.ad)}</b> · ${hx(p.alt)} · ${kmYaz(p.uzunluk)}<br><small style="color:#aab">${dur}${L[0]?' · Rekor: '+hx(L[0].ad)+' '+sureYaz(L[0].sure_ms):''}</small></span>
   <button class="btn dark" data-act="wp" data-x="${p.izgara?Math.round(p.izgara[0].x):0}" data-y="${p.izgara?Math.round(p.izgara[0].y):0}">📍 IZGARAYI İŞARETLE</button></div>`;
  if(L.length)h+=`<div style="margin:0 0 10px 18px;font-size:14px;color:#ccd">`+L.slice(0,5).map((q,i)=>`${i+1}. ${hx(q.ad)} · ${sureYaz(q.sure_ms)} <span style="color:#889">${hx(aracAd(q.arac))}</span>`).join('<br>')+`</div>`;}
 return h;};

window.YARIS={Y,PK,PARKURLAR,yakin,sunucu,DENEME,arka:ARKA_UC,yenile,tabloYenile,siralama,sonucKapat,kapanis:()=>kapaliP.map(p=>p.id)};
// dünya hazır olunca kur
const bekleT=setInterval(()=>{if(typeof EDGES==='undefined'||!EDGES.length||!NADJ.length||!NGRID)return;clearInterval(bekleT);
 const t=performance.now();try{kur();}catch(e){console.error('yarış parkurları kurulamadı',e);}console.info('yarış kurulumu',Math.round(performance.now()-t),'ms');
 tabloYenile();baglan();},300);
})();
