'use strict';
// =============================================================== kalite profili ve dinamik çözünürlük (3D)
// Telefon masaüstüyle aynı sahneyi çizmesin diye üç kademe: DÜŞÜK, ORTA, YÜKSEK. YÜKSEK eski ayarların aynısıdır.
// Profil çözünürlüğü, kenar yumuşatmayı, gölge haritasını, anizotropiyi, döşeme yarıçapını, sisi, kameranın uzak
// düzlemini ve insanla aracın çizildiği uzaklığı belirler. Seçim OTOMATİK'te cihazdan tahmin edilir
// (dokunmatik + ≤4 GB bellek ya da ≤4 çekirdek → DÜŞÜK, öteki dokunmatikler → ORTA, masaüstü → YÜKSEK).
// Ayar: menü → GÖRÜNTÜ (bloom.js sekmesi), bu cihaza kaydedilir.
// Dinamik çözünürlük: kare süresi uzun kalırsa çözünürlük bir kademe düşer, toparlanınca geri çıkar. Düşürmek
// işe yaramadıysa (darboğaz piksel değil, ya da ekran 30 Hz) geri alınır ve bir süre denenmez.
// index.html'deki ana betikten ÖNCE yüklenir (init3d renderer'ı bu profile göre kurar); oyun değişkenlerine
// yalnız çağrıldığı anda dokunur. Dosya yoksa oyun eski sabitlerle çalışır.
(()=>{
const KEY='istanbulmaca_kalite';
const dok=matchMedia('(pointer:coarse)').matches;

// ---- doku pişiren tuvaller işlemcide çizilir (dokunmatik cihaz)
// Sayfaya eklenmemiş 2D tuvaller (büyük harita, zemin döşemesi, levha ve cephe dokuları, maskeler) hızlandırılmaz.
// Chrome hızlandırılmış tuvalin çizimini grafik sürecinin ana iş parçacığında yapar: telefonda (Adreno 618) büyük
// haritanın ve açılıştaki 15 zemin döşemesinin on binlerce yolu o iş parçacığını dakikalarca meşgul ediyor, GPU 2 sn'den
// uzun yanıt vermeyince Android bağlamı öldürüyor, WebGL de onunla düşüyor ve oyun 2D'de kalıyordu.
// Ekrandaki tuvaller (oyun katmanı, mini harita) hızlandırılmış kalır; seçenek verilen çağrıya dokunulmaz.
if(dok){const gc=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(tip,sec){
  return tip==='2d'&&sec===undefined&&!this.isConnected?gc.call(this,tip,{willReadFrequently:true}):gc.apply(this,arguments);};}
// dpr: en çok kaç cihaz pikseli/CSS pikseli · aa: kenar yumuşatma (yalnız açılışta) · golge: gölge haritası kenarı
// golgeYumusak: PCFSoft (yalnız açılışta) · golgeAlan: gölgenin kapsadığı yarı kenar (m) · rad: döşeme yarıçapı (m)
// bosalt: yarıçapın ne kadar ötesinde döşeme bellekten atılır · sis: [başlangıç, bitiş] · uzak: kamera uzak düzlemi
// insan / arac: oyuncudan bu kadar uzaktakiler çizilir · insanGolge: iskeletli insan gölge haritasına girer mi
// (girmezse ayağının altına leke gölge konur) · katman: 3D'nin üstündeki 2B arayüz tuvalinin çözünürlük tavanı
// golgeDuragan: gölge haritası her karede değil, gerekince yenilenir; kıpırdayan nesne haritaya girmez, araçların altına leke konur (index.html golge3)
// lod: iskeletli insan kameradan [1., 2.] sade örgüye bu uzaklıklarda geçer (m) · anim: bu uzaklıklardan sonra poz 2 ve 3 karede bir yenilenir
// zeminPx: zemin dokusunda metre başına piksel · doku: araç ve insan dokularının en büyük kenarı (px; büyük gelen yüklenirken küçültülür)
// derin: bina cephesinde pencere girintisi ve cam ardında oda (index.html cepheMalzeme; parça başına ~10 doku örneği, yalnız WebGL2)
// teker: tekerlek çevresindeki dilim sayısı · aracLod: araç bu uzaklıktan sonra sade gövde ve 8 dilimli tekerlekle çizilir (m)
const PROF=[
 {ad:'DÜŞÜK', dpr:1,   aa:false,golge:1024,golgeYumusak:false,golgeAlan:60, aniso:2, rad:420,bosalt:160,sis:[140,440], uzak:640, insan:80, arac:170,insanGolge:false,katman:1.25,golgeDuragan:true, lod:[11,32],anim:[24,48],teker:16,aracLod:20,zeminPx:2,doku:512,derin:0},
 {ad:'ORTA',  dpr:1.25,aa:true, golge:1024,golgeYumusak:false,golgeAlan:85, aniso:4, rad:540,bosalt:220,sis:[190,600], uzak:860, insan:115,arac:230,insanGolge:false,katman:1.5, golgeDuragan:true, lod:[15,42],anim:[30,60],teker:24,aracLod:30,zeminPx:3,doku:1024,derin:0},
 {ad:'YÜKSEK',dpr:1.5, aa:true, golge:2048,golgeYumusak:true, golgeAlan:110,aniso:16,rad:760,bosalt:300,sis:[260,1000],uzak:1400,insan:150,arac:320,insanGolge:true, katman:2,   golgeDuragan:false,lod:[30,80],anim:[45,90],teker:48,aracLod:70,zeminPx:4,doku:1024,derin:1}];
function oto(){if(!dok)return 2;const m=navigator.deviceMemory,c=navigator.hardwareConcurrency||4;return(m&&m<=4)||c<=4?0:1;}
let sec=-1;try{const a=JSON.parse(localStorage.getItem(KEY)||'null');if(a&&a.sec>=-1&&a.sec<PROF.length)sec=a.sec|0;}catch(e){}
const etkin=()=>sec<0?oto():sec;
const acilis=etkin();   // kenar yumuşatma ve gölge türü bu profille kuruldu
const dinleyen=[];

// ---- dinamik çözünürlük
// Ölçü: son 45 karenin medyanı (tek tük takılmalar sayılmaz). Kareler düzensizse (%90'lık dilim medyanın 2,2 katını
// aşıyorsa: yükleme, arka plandaki sekme) karar verilmez. Düşürme bir denemedir: medyan %10 iyileşmediyse geri alınır.
const N=45,buf=new Float32Array(N),sirali=new Float32Array(N);let bi=0,bn=0,say=0;
const D={olcek:1,ms:0,son:0,ilk:0,yavas:0,hizli:0,bekle:0,deneme:null,kilit:0,kilitSure:45,yukariKilit:0,yukariSure:30,sonYukari:-1e9};
const YAVAS=24,HIZLI=18.5,ADIM=0.85;   // ms: medyan 24'ün üstü "kasıyor"; 18,5'in altı 60 Hz'i tutuyor demek
const taban=()=>Math.min(window.devicePixelRatio||1,K.p.dpr);
const enAz=()=>Math.max(0.75,taban()*0.7)/taban();
function oran(now){if(typeof R3!=='undefined'&&R3)R3.renderer.setPixelRatio(taban()*D.olcek);bn=0;D.yavas=D.hizli=0;if(now)D.bekle=now+700;}
function kare(now){
 if(!D.son){D.son=D.ilk=now;return;}const d=now-D.son;D.son=now;
 if(d>250||document.hidden){bn=0;return;}                // sekme arkadaydı ya da yükleme takılması: pencere baştan
 if(now<D.bekle||now-D.ilk<5000){bn=0;return;}           // açılış ve yeniden boyutlandırma sonrası kareler sayılmaz
 buf[bi]=d;bi=(bi+1)%N;if(bn<N){bn++;return;}if(++say%15)return;
 sirali.set(buf);sirali.sort();const med=sirali[N>>1],p90=sirali[(N*0.9)|0];D.ms=med;
 if(p90>med*2.2){D.yavas=D.hizli=0;return;}
 if(D.deneme){const dn=D.deneme;D.deneme=null;
  if(med>dn.once*0.9){D.olcek=dn.olcek;D.kilit=now+D.kilitSure*1000;D.kilitSure=Math.min(600,D.kilitSure*3);oran(now);return;}
  D.kilitSure=45;}
 if(med>YAVAS){D.hizli=0;
  if(++D.yavas>=3&&now>D.kilit&&D.olcek>enAz()+0.01){
   if(now-D.sonYukari<15000)D.yukariSure=Math.min(600,D.yukariSure*2.5);   // az önce yükseltmiştik, kaldıramadı: bir dahaki yükseltme gecikir
   D.deneme={once:med,olcek:D.olcek};D.olcek=Math.max(enAz(),D.olcek*ADIM);D.yukariKilit=now+D.yukariSure*1000;oran(now);}}
 else if(med<HIZLI){D.yavas=0;
  if(++D.hizli>=12&&D.olcek<1&&now>D.yukariKilit){D.olcek=Math.min(1,D.olcek/ADIM);D.sonYukari=now;D.yukariKilit=now+D.yukariSure*1000;oran(now);}}
 else D.yavas=D.hizli=0;}

// ---- profili çalışan sahneye uygula (init3d ilk kurulumu kendi yapar; burası menüden değişince çağrılır)
function uygula(){const p=K.p;D.olcek=1;D.ms=0;D.son=0;D.deneme=null;D.kilit=0;D.kilitSure=45;D.yukariSure=30;D.yavas=D.hizli=0;bn=0;
 if(typeof R3==='undefined'||!R3)return;const r=R3.renderer,sun=R3.sun,sc=sun.shadow.camera;
 oran();R3.maxAniso=Math.min(r.capabilities.getMaxAnisotropy(),p.aniso);
 if(sun.shadow.mapSize.x!==p.golge){sun.shadow.mapSize.set(p.golge,p.golge);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
 sc.left=sc.bottom=-p.golgeAlan;sc.right=sc.top=p.golgeAlan;sc.updateProjectionMatrix();
 R3.scene.fog.near=p.sis[0];R3.scene.fog.far=p.sis[1];R3.camera.far=p.uzak;R3.camera.updateProjectionMatrix();
 const g=o=>o.traverse(m=>{if(m.isSkinnedMesh)m.castShadow=p.insanGolge;});for(const o of R3.peds.values())g(o);if(R3.player)g(R3.player);
 // cephe derinliği: shader tanımı değişince malzeme yeniden derlenir
 const bm=R3.bmat;if(bm&&bm.defines&&r.capabilities.isWebGL2){const ac=p.derin!==0,var_=bm.defines.CEPHE_DERIN!==undefined;
  if(ac!==var_){if(ac)bm.defines.CEPHE_DERIN='';else delete bm.defines.CEPHE_DERIN;bm.needsUpdate=true;}}
 if(typeof resize==='function')resize();
 for(const f of dinleyen)try{f(p);}catch(e){console.warn(e);}}

const K=window.KALITE={PROF,p:PROF[acilis],dok,
 ayar:()=>sec,etkin,
 // kenar yumuşatma ve gölge türü WebGL bağlamı kurulurken belirlenir: profil değişince yeniden açılışı bekler
 yenidenAcilis:()=>{const a=PROF[acilis],b=PROF[etkin()];return a.aa!==b.aa||a.golgeYumusak!==b.golgeYumusak;},
 sec(i){sec=Math.max(-1,Math.min(PROF.length-1,i|0));try{localStorage.setItem(KEY,JSON.stringify({sec}));}catch(e){}K.p=PROF[etkin()];uygula();},
 dinle(f){dinleyen.push(f);},
 kare,olcek:()=>D.olcek,taban,
 // testler ve hata ayıklama için: ölçüm durumu
 durum:()=>({profil:K.p.ad,olcek:+D.olcek.toFixed(2),ms:+D.ms.toFixed(1),kilit:Math.max(0,Math.round((D.kilit-performance.now())/1000))})};
})();
