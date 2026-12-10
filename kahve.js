'use strict';
// =============================================================== kahvehane: tavla, batak, 101 okey (gerçek oyuncularla)
// Haritada üç kahvehane var (☕). Halkaya girip T'ye (dokunmatikte GÖREV) basınca salon açılır. Salonda masalar
// kart olarak durur; boş sandalyeye oturunca masa ekranı açılır. Masa dolunca oyun kendiliğinden başlar:
// tavla masası 2, batak ve okey masası 4 kişiliktir. Beklemek istemeyen "MÜDAVİMLERLE BAŞLA" der, boş sandalyelere
// kahvenin müdavimleri (botlar) oturur. Oyunda kalkan ya da süresinde oynamayan oyuncunun yerine çırak oynar.
//
// Çevrimiçi (Google ile girişte): masalar sunucudadır (supabase/functions/kahve + migration 20261210120000_kahvehane.sql);
// hamleyi sunucu kahve-kural.js ile doğrular, gizli eller yalnız sahibine gider. Misafirken ya da ?kahve=deneme ile
// aynı kurallar tarayıcıda çalışır ve masalara müdavimler oturur.
// Kurallar kahve-kural.js'te, 2D çizim kahve-masa.js'te. Bu dosya ikisinden sonra, pazar.js'ten sonra yüklenir.
(()=>{
const K=window.KAHVE_KURAL,CIZ=window.KAHVE_CIZ;if(!K||!CIZ){console.warn('kahve: kurallar ya da çizim yüklenmedi');return;}
const DENEME=/[?&]kahve=deneme/.test(location.search);
const KAHVELER=[
 {id:'tahtakale',n:'Tahtakale Kıraathanesi',semt:'Eminönü',la:41.01600,lo:28.96720},
 {id:'balat',n:'Balat Kahvesi',semt:'Balat',la:41.02990,lo:28.94690},
 {id:'kuledibi',n:'Kuledibi Kahvesi',semt:'Galata',la:41.02470,lo:28.97330}];
const PLAN=[['tavla',1],['tavla',2],['tavla',3],['batak',1],['okey',1],['okey',2]];
const OYUN_AD={tavla:'Tavla',batak:'Batak',okey:'101 Okey'},OYUN_SIM={tavla:0,batak:1,okey:2},OYUN_RESIM={tavla:'tavla.jpg',batak:'batak.jpg',okey:'okey.jpg'};
const OYUN_KURAL={tavla:'2 kişi · 3 sayıya · mars 2',batak:'4 kişi · ihaleli · 5 el',okey:'4 kişi · 101 · 3 el'};
const ODUL={tavla:[90],batak:[140,50],okey:[160,60]},XP={tavla:30,batak:45,okey:55},CAY_PARA=8,CAYCI=5;
for(const kh of KAHVELER)PLACES['kahve_'+kh.id]={la:kh.la,lo:kh.lo,n:kh.n+' · tavla, batak, 101 okey',short:'KAHVE',col:'#c2410c',ic:'☕',r:6};

const C={acik:false,kh:null,ekran:'salon',masa:null,gor:new Map(),el:null,elK:-1,S:null,arka:null,sonOlay:0,oyunNo:null,
 odul:new Set(),rovans:false,katmanAnahtar:'',bekleT:0,dongu:0,giris:0,yakin:null};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const benAd=()=>(typeof NET!=='undefined'&&NET.prof&&NET.prof.name)||'Sen';

// =============================================================== arka uçlar
// Yerel: masalar tarayıcıda, diğer sandalyelerde müdavimler. Misafir oyuncu ve testler için.
const YEREL={ad:'yerel',masalar:new Map(),
 ben:()=>'ben',simdi:()=>Date.now(),tohum:()=>(Math.random()*4294967296)>>>0,
 mudavim(m){const[,o,i]=m.id.split('-');const y={'tavla-1':[[1,0]],'tavla-3':[[0,4]],'batak-1':[[0,1],[2,5]],'okey-1':[[1,3],[3,2]],'okey-2':[[0,0]]}[o+'-'+i]||[];
  for(const[k,x]of y)if(!m.koltuk[k])m.koltuk[k]={id:'bot:'+x,ad:K.MUDAVIM[x].ad,y:x,bot:true};},
 async ac(kh){for(const[o,i]of PLAN){const id=kh+'-'+o+'-'+i;if(!this.masalar.has(id)){const m=K.masaYeni(id,o);this.mudavim(m);this.masalar.set(id,m);}}this.yay();},
 kapat(){},
 yay(){for(const m of this.masalar.values()){if(!C.kh||!m.id.startsWith(C.kh.id+'-'))continue;masaGeldi(K.kopya(K.masaGorunum(m)));
  const k=K.masaKoltuk(m,'ben');if(k>=0)elGeldi(m.id,m.st?K.kopya(K.masaEl(m,k)):null,k);}},
 baslat(m){setTimeout(()=>{if(K.masaKoltuk(m,'ben')>=0&&!m.st){K.masaCirak(m,'ben',Date.now(),this.tohum());this.yay();}},650);},
 async otur(id,k){const m=this.masalar.get(id);if(!m)return{ok:false,hata:'Masa yok.'};for(const x of this.masalar.values())if(x!==m&&K.masaKoltuk(x,'ben')>=0)K.masaKalk(x,'ben',Date.now());
  const r=K.masaOtur(m,{id:'ben',ad:benAd()},k,Date.now(),this.tohum());if(r.ok&&!m.st)this.baslat(m);this.yay();return r;},
 async kalk(id){const m=this.masalar.get(id);if(!m)return{ok:true};const r=K.masaKalk(m,'ben',Date.now());if(!m.st&&!m.koltuk.some(o=>o&&!o.bot)){m.koltuk=m.koltuk.map(()=>null);this.mudavim(m);}
  this.yay();elGeldi(id,null,-1);return r;},
 async cirak(id){const m=this.masalar.get(id);const r=K.masaCirak(m,'ben',Date.now(),this.tohum());this.yay();return r;},
 async hamle(id,h){const m=this.masalar.get(id);const r=K.masaHamle(m,'ben',h,Date.now());this.yay();return r;},
 tik(){const now=Date.now();let deg=false;for(const m of this.masalar.values()){if(!m.st)continue;
   if(K.masaKoltuk(m,'ben')>=0&&now-(m._nabiz||0)>20000){m._nabiz=now;K.masaNabiz(m,'ben',now);}
   if(now>=m.bitis){K.masaZaman(m,now);deg=true;if(!m.st){if(!m.koltuk.some(o=>o&&!o.bot))this.mudavim(m);else if(K.masaKoltuk(m,'ben')>=0)this.baslat(m);}}}
  if(deg)this.yay();}};

// Çevrimiçi: Supabase. Masa görünümleri kahve_masa tablosundan, kendi elin kahve_el tablosundan (satır güvenliğiyle) gelir.
const ONL={ad:'cevrimici',ch:null,fark:0,sonZaman:0,sonNabiz:0,
 ben:()=>NET.user&&NET.user.id,simdi(){return Date.now()+this.fark;},
 async cagir(islem,ek){let data,error;try{({data,error}=await NET.sb.functions.invoke('kahve',{body:Object.assign({islem},ek||{})}));}catch(e){error=e;}
  if(error){let m=error.message||String(error);try{const j=await error.context.json();if(j&&j.hata)m=j.hata;}catch(e){}
   return{ok:false,hata:/fetch|network|Failed to send/i.test(m)?'Kahvehane sunucusuna ulaşılamadı. Bağlantını kontrol et.':m};}
  if(!data)return{ok:false,hata:'Sunucudan yanıt gelmedi.'};
  if(data.simdi){const f=data.simdi-Date.now();this.fark=this.fark?this.fark*0.7+f*0.3:f;}
  if(data.masa){masaGeldi(data.masa);if('el'in data)elGeldi(data.masa.id,data.el,data.koltuk==null?-1:data.koltuk);}
  return data;},
 async ac(kh){const{data,error}=await NET.sb.from('kahve_masa').select('id,gorunum').eq('kahve',kh);
  if(error){uyari('Masalar okunamadı: '+error.message);return;}for(const r of data||[])masaGeldi(r.gorunum);
  const e2=await NET.sb.from('kahve_el').select('masa_id,koltuk,el').eq('user_id',this.ben());
  for(const r of(e2.data||[]))if(r.masa_id.startsWith(kh+'-')&&r.koltuk>=0)elGeldi(r.masa_id,r.el,r.koltuk);
  if(typeof rtAuth==='function')await rtAuth();
  this.ch=NET.sb.channel('kahve:'+kh,{config:{private:true}})
   .on('postgres_changes',{event:'*',schema:'public',table:'kahve_masa',filter:'kahve=eq.'+kh},p=>{if(p.new&&p.new.gorunum)masaGeldi(p.new.gorunum);})
   .on('postgres_changes',{event:'*',schema:'public',table:'kahve_el',filter:'user_id=eq.'+this.ben()},p=>{const r=p.new;if(r&&r.masa_id&&r.masa_id.startsWith(kh+'-'))elGeldi(r.masa_id,r.el,r.koltuk);})
   .subscribe();},
 kapat(){if(this.ch){try{NET.sb.removeChannel(this.ch);}catch(e){}this.ch=null;}},
 otur:(id,k)=>ONL.cagir('otur',{masa:id,koltuk:k}),kalk:id=>ONL.cagir('kalk',{masa:id}),cirak:id=>ONL.cagir('cirak',{masa:id}),hamle:(id,h)=>ONL.cagir('hamle',{masa:id,h}),
 tik(){const m=C.masa&&C.gor.get(C.masa);if(!m||C.elK<0)return;const now=this.simdi();
  if(m.durum!=='bekliyor'&&m.bitis){const kim=m.oyunu&&!m.oyunu.bitti?m.oyunu.sira:-1,o=m.koltuk[kim],insan=m.koltuk.map((x,k)=>x&&!x.bot&&!x.yok?k:-1).filter(k=>k>=0),sira=Math.max(0,insan.indexOf(C.elK)),gec=kim===C.elK?0:(o&&!o.bot&&!o.yok?700:0)+sira*450;   // sıra kimdeyse o, bottaysa masadaki ilk insan önce dener
   if(now>=m.bitis+gec&&now-this.sonZaman>1500){this.sonZaman=now;this.cagir('zaman',{masa:m.id});}}
  if(now-this.sonNabiz>25000){this.sonNabiz=now;this.cagir('nabiz',{masa:m.id});}}};

// =============================================================== gelen veriler
function masaGeldi(v){if(!v||!v.id||!C.kh||!v.id.startsWith(C.kh.id+'-'))return;const eski=C.gor.get(v.id);if(eski&&eski.surum>v.surum&&C.arka===ONL)return;C.gor.set(v.id,v);
 const ben=C.arka&&C.arka.ben();const k=v.koltuk.findIndex(o=>o&&!o.bot&&o.id===ben);
 if(k>=0&&C.masa!==v.id&&C.ekran==='salon'&&C.acik&&!C.ayrildi)masayaGir(v.id);
 if(C.masa===v.id){if(k<0&&C.elK>=0&&C.arka===ONL){C.elK=-1;C.el=null;}if(C.elK<0&&v.oyunu)olaylar(v.oyunu);guncelle();}
 else if(C.ekran==='salon')salonCizErtele();}
function elGeldi(id,el,k){if(id!==C.masa){if(k>=0&&C.ekran==='salon'&&C.acik&&!C.ayrildi&&el)masayaGir(id);if(id!==C.masa)return;}
 C.elK=k;C.el=el;if(C.S)C.S.ben=k;if(el)olaylar(el);guncelle();}
const gorunum=()=>C.el||(C.gor.get(C.masa)||{}).oyunu||null;

// olaylar: yeni gelenler için animasyon, ses, el sonu afişi, ödül
function olaylar(v){const ol=v.olay||[],S=C.S;if(!S)return;const son=ol.length?ol[ol.length-1].n:0,anahtar=v.tur+':'+(ol[0]?ol[0].n:0);
 if(son<C.sonOlay||C.oyunNo===null){C.sonOlay=son;C.oyunNo=anahtar;return;}   // yeni giriş: eski olayları canlandırma
 const t=performance.now(),cv=C.tuval,w=cv?cv.clientWidth:800,h=cv?cv.clientHeight:600,R=CIZ[v.tur];
 for(const o of ol){if(o.n<=C.sonOlay)continue;
  try{R.olay(o,v,S,t,w,h);}catch(e){console.error(e);}
  if(o.t==='el_bitti')elSonu(o,v);
  if(o.t==='oyun_bitti')oyunSonu(o,v);}
 const oncekiSira=S.sira;C.sonOlay=son;S.sira=v.bitti?-1:v.sira;if(S.sira===C.elK&&oncekiSira!==C.elK&&C.elK>=0)CIZ.ses('sira');}
function ad(k){const m=C.gor.get(C.masa);const o=m&&m.koltuk[k];return o?o.ad:'?';}
function elSonu(o,v){let ust='',alt='';CIZ.ses('el');if(v.bitti)return;   // oyun bittiyse sonuç paneli gösterir
 if(v.tur==='tavla'){ust=(o.kazanan===C.elK?'ELİ ALDIN':ad(o.kazanan).toLocaleUpperCase('tr')+' ALDI')+(o.mars?' · MARS':'');alt='+'+o.puan+' sayı · durum '+o.toplam.join(' – ');}
 else if(v.tur==='batak'){ust=(o.kim===C.elK?'İHALEN ':ad(o.kim).toLocaleUpperCase('tr')+' ')+(o.tuttu?'TUTTU':'BATTI');alt='İhale '+o.ihale+' · aldı '+o.alinan[o.kim]+' · '+o.sat.map((s,k)=>ad(k)+' '+(s>0?'+':'')+s).join(' · ');}
 else{ust=o.biten<0?'DESTE BİTTİ':(o.biten===C.elK?'BİTTİN':ad(o.biten).toLocaleUpperCase('tr')+' BİTTİ')+(o.okeyle?' · OKEYLE':'');alt=o.sat.map((s,k)=>ad(k)+' '+(s>0?'+':'')+s).join(' · ');}
 afis(ust,alt);}
function oyunSonu(o,v){const m=C.gor.get(C.masa),anahtar=C.masa+':'+o.n+':'+(v.puan||[]).join();if(C.elK<0||C.odul.has(anahtar))return;C.odul.add(anahtar);
 const sira=o.sira.indexOf(C.elK),oy=v.tur,od=ODUL[oy][sira];
 if(od){money(od,'Kahvehane · '+OYUN_AD[oy]+' '+(sira+1)+'.');if(typeof gainXp==='function')gainXp(XP[oy]*(sira?0.5:1),OYUN_AD[oy]);}
 else if(sira===o.sira.length-1&&state.money>=CAY_PARA*(m?m.koltuk.length:2))money(-CAY_PARA*(m?m.koltuk.length:2),'Çaylar senden');}

// =============================================================== kabuk: açılış, kapanış
let kok=null;
function stil(){if(document.getElementById('khStil'))return;const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap';document.head.appendChild(f);
 const s=document.createElement('style');s.id='khStil';s.textContent=`
#screen.kahve-gizli{display:none!important}
#kahve{position:fixed;inset:0;z-index:40;background:#07080c;color:#f5f1e8;font-family:"Barlow Condensed","Trebuchet MS",sans-serif;display:flex;flex-direction:column;overflow:hidden;user-select:none;-webkit-user-select:none;
 --taksi:#ffc61a;--nazar:#1f4fe0;--nazar2:#7cc8ff;--neon:#ff3b3b;--para:#6fdc8c;--ak:#f5f1e8;--soluk:#a9adb8;--cay:#b8320f;--cam:rgba(13,14,18,.86)}
#kahve button{font-family:inherit;cursor:pointer;touch-action:manipulation}
#kahve :focus-visible{outline:3px solid var(--nazar2);outline-offset:2px}
.kh-btn{font:400 14px Bungee,sans-serif;background:var(--taksi);color:#0d0e12;border:0;padding:11px 16px 9px;min-height:44px;border-radius:4px;box-shadow:0 3px 0 #9c7400;transition:transform .12s,filter .15s;white-space:nowrap}
.kh-btn:hover{filter:brightness(1.1)}.kh-btn:active{transform:translateY(2px);box-shadow:0 1px 0 #9c7400}
.kh-btn.ikincil{background:rgba(245,241,232,.13);color:var(--ak);box-shadow:inset 0 0 0 1.5px rgba(245,241,232,.32)}
.kh-btn.kirmizi{background:var(--neon);color:#fff;box-shadow:0 3px 0 #8a1414}
.kh-btn:disabled{opacity:.42;cursor:not-allowed;filter:none;transform:none}
.kh-salon{position:relative;flex:1;display:flex;flex-direction:column;min-height:0}
.kh-bg{position:absolute;inset:0;background:#0b0d14 url(assets/kahve/salon.jpg) center 32%/cover}
.kh-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,8,12,.82) 0%,rgba(7,8,12,.08) 24%,rgba(7,8,12,.12) 42%,rgba(7,8,12,.94) 76%)}
.kh-ust{position:relative;display:flex;align-items:center;gap:14px;padding:12px 18px;flex-wrap:wrap}
.kh-logo{height:clamp(34px,8vh,70px);width:auto;filter:drop-shadow(0 6px 14px rgba(0,0,0,.7))}
.kh-yer{display:flex;flex-direction:column;line-height:1.05;min-width:0}.kh-yer b{font:400 clamp(15px,2vw,22px) Bungee,sans-serif;color:var(--ak);text-shadow:2px 2px 0 #0d0e12}
.kh-yer span{color:var(--soluk);font-size:15px}.kh-yer span i{font-style:normal;color:var(--para)}
.kh-bosluk{flex:1}
.kh-masalar{position:relative;margin-top:auto;display:grid;grid-auto-flow:column;grid-template-columns:repeat(3,minmax(132px,.75fr)) repeat(3,minmax(240px,1.25fr));gap:12px;padding:0 18px 18px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin}
.kh-kart{scroll-snap-align:start;position:relative;background:#11131a;border-radius:6px;overflow:hidden;min-height:224px;display:flex;flex-direction:column;box-shadow:0 14px 30px rgba(0,0,0,.55),inset 0 3px 0 var(--taksi)}
.kh-kart.benim{box-shadow:0 0 0 3px var(--taksi),0 14px 30px rgba(0,0,0,.55)}
.kh-kart::before{content:'';position:absolute;inset:0;background:var(--resim) 78% 40%/cover;opacity:.6}
.kh-kart::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(13,14,18,.15) 0%,rgba(13,14,18,.92) 58%)}
.kh-kart>*{position:relative;z-index:1}
.kh-kart header{display:flex;align-items:center;gap:8px;padding:12px 12px 0}.kh-kart h3{font:400 19px Bungee,sans-serif;margin:0;text-shadow:2px 2px 0 #0d0e12}
.kh-kart header small{margin-left:auto;white-space:nowrap;color:var(--ak);font-size:14px;background:rgba(13,14,18,.6);padding:1px 8px;border-radius:10px}
.kh-kural{padding:2px 12px 0;color:var(--soluk);font-size:14px}
.kh-sim{flex:none;width:26px;height:26px;background:var(--taksi);-webkit-mask:url(assets/kahve/simgeler.png) 0 0/400% 200% no-repeat;mask:url(assets/kahve/simgeler.png) 0 0/400% 200% no-repeat}
.kh-sandalyeler{display:flex;gap:6px;padding:10px 12px 4px;margin-top:auto}
.kh-sandalye{display:flex;flex-direction:column;align-items:center;gap:4px;width:62px;background:none;border:0;color:var(--ak);padding:2px 0;font-size:13px;line-height:1.1}
.kh-kart[data-n="4"] .kh-sandalyeler{gap:4px}.kh-kart[data-n="4"] .kh-sandalye{width:50px}.kh-kart[data-n="4"] .kh-sandalye .kh-yuz{width:44px;height:44px}
.kh-sandalye span{max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kh-yuz{flex:none;width:50px;height:50px;border-radius:50%;background:#252a38 center/cover;box-shadow:0 0 0 2px #0d0e12,0 0 0 4px rgba(245,241,232,.28);display:grid;place-items:center;font:400 17px Bungee,sans-serif;color:#0d0e12}
.kh-yuz.bot{background-image:url(assets/kahve/mudavimler.jpg);background-size:600% 100%}
.kh-sandalye.bos .kh-yuz{background:rgba(13,14,18,.55);box-shadow:0 0 0 2px rgba(245,241,232,.45);}
.kh-sandalye.bos .kh-yuz::after{content:'';width:24px;height:24px;background:var(--ak);-webkit-mask:url(assets/kahve/simgeler.png) 100% 100%/400% 200% no-repeat;mask:url(assets/kahve/simgeler.png) 100% 100%/400% 200% no-repeat;opacity:.8}
.kh-sandalye.bos:hover .kh-yuz,.kh-sandalye.bos:focus-visible .kh-yuz{box-shadow:0 0 0 3px var(--taksi);background:rgba(255,198,26,.18)}
.kh-sandalye.bos span{color:var(--taksi);font-weight:700}
.kh-durum{display:flex;align-items:center;gap:6px;padding:4px 12px 12px;font-size:15px;color:var(--soluk)}
.kh-durum::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--d,#a9adb8)}
.kh-not{position:relative;margin:0 18px 10px;color:var(--soluk);font-size:15px;text-shadow:1px 1px 2px #000}
.kh-not b{color:var(--ak)}
.kh-masa{position:relative;flex:1;min-height:0}
.kh-tuval{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.kh-masa-ust{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;gap:10px;padding:8px 10px;z-index:4;pointer-events:none}
.kh-masa-ust>*{pointer-events:auto}.kh-masa-ust .kh-btn{min-height:40px;padding:9px 12px 7px;font-size:13px}
.kh-baslik{font:400 clamp(12px,1.5vw,17px) Bungee,sans-serif;text-shadow:2px 2px 0 #0d0e12,0 0 10px rgba(0,0,0,.9);pointer-events:none!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.kh-oturak{position:absolute;z-index:3;display:flex;align-items:center;gap:8px;background:var(--cam);padding:5px 10px 5px 5px;border-radius:30px;box-shadow:0 6px 18px rgba(0,0,0,.55);max-width:min(250px,44vw);transition:box-shadow .2s}
.kh-oturak .kh-yuz{width:42px;height:42px;font-size:15px}
.kh-oturak div{min-width:0}.kh-oturak b{display:block;font-size:16px;line-height:1.05;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kh-oturak span{display:block;font-size:13px;color:var(--soluk);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kh-oturak.sira{box-shadow:0 0 0 3px var(--taksi),0 6px 18px rgba(0,0,0,.55)}
.kh-oturak.yok b::after{content:' · çırak oynuyor';font-weight:400;color:var(--soluk);font-size:13px}
.kh-bardak{flex:none;width:18px;height:27px;opacity:0;transition:opacity .2s}.kh-oturak.sira .kh-bardak{opacity:1}
.kh-oturak[data-yer=ust]{top:52px;left:50%;transform:translateX(-50%)}
.kh-oturak[data-yer=sag]{right:8px;top:46%;transform:translateY(-50%)}
.kh-oturak[data-yer=sol]{left:8px;top:46%;transform:translateY(-50%)}
.kh-oturak[data-yer=alt]{left:8px;bottom:var(--alt,12px)}
.kh-masa[data-oyun=tavla] .kh-oturak[data-yer=ust]{left:auto;right:10px;top:auto;bottom:8px;transform:none}
.kh-masa[data-oyun=tavla] .kh-oturak[data-yer=alt]{left:10px;bottom:8px}
.kh-alt{position:absolute;left:50%;transform:translateX(-50%);bottom:var(--dugme,12px);display:flex;gap:8px;z-index:4;flex-wrap:wrap;justify-content:center;width:max-content;max-width:96vw}
.kh-masa[data-oyun=tavla] .kh-alt{bottom:auto;top:50%;transform:translate(-50%,-50%)}
.kh-ipucu{position:absolute;left:50%;transform:translateX(-50%);bottom:var(--ipucu,70px);z-index:3;font-size:16px;color:var(--ak);text-shadow:1px 1px 2px #000,0 0 8px #000;pointer-events:none;text-align:center;max-width:90vw}
.kh-masa[data-oyun=tavla] .kh-ipucu{bottom:10px}
.kh-katman{position:absolute;inset:0;display:none;place-items:center;z-index:6;background:rgba(7,8,12,.5);padding:12px}
.kh-katman.on{display:grid}.kh-katman.hafif{background:none;pointer-events:none}.kh-katman.hafif .kh-panel{pointer-events:auto}
.kh-panel{background:var(--cam);padding:18px 22px 20px;border-radius:6px;box-shadow:inset 0 3px 0 var(--taksi),0 18px 40px rgba(0,0,0,.6);max-width:min(540px,94vw);text-align:center;animation:khGir .22s ease-out}
.kh-panel h3{font:400 22px Bungee,sans-serif;margin:0 0 6px;color:var(--taksi)}.kh-panel p{margin:4px 0 10px;font-size:17px;color:var(--ak)}
.kh-panel .kh-satir{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.kh-sayilar{display:grid;grid-template-columns:repeat(5,minmax(48px,1fr));gap:8px;margin:12px 0}
.kh-sayi{font:400 20px Bungee,sans-serif;min-height:50px;background:rgba(245,241,232,.1);color:var(--ak);border:0;border-radius:4px;transition:background .15s}
.kh-sayi:hover{background:var(--taksi);color:#0d0e12}
.kh-kozlar{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}
.kh-koz{background:#f7f1e3;color:#14161c;border:0;border-radius:6px;padding:8px 4px;font:700 16px "Barlow Condensed",sans-serif;display:flex;flex-direction:column;align-items:center;min-height:86px;box-shadow:0 3px 0 #b8ab8a}
.kh-koz span{font:40px/1.1 "Segoe UI Symbol",serif}.kh-koz.kirmizi{color:#c8102e}.kh-koz:hover{box-shadow:0 0 0 3px var(--taksi)}
.kh-sonuc{list-style:none;margin:10px 0 0;padding:0;text-align:left}
.kh-sonuc li{display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid rgba(245,241,232,.12);font-size:18px}
.kh-sonuc li i{font:400 16px Bungee,sans-serif;width:28px;color:var(--soluk);font-style:normal}.kh-sonuc li:first-child i{color:var(--taksi)}
.kh-sonuc li b{flex:1}.kh-sonuc li.ben{background:rgba(255,198,26,.1)}
.kh-afis{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:7;text-align:center;pointer-events:none;animation:khAfis 3.4s ease-out forwards;width:max-content;max-width:94vw}
.kh-afis b{display:block;font:400 clamp(28px,5.5vw,64px) Bungee,sans-serif;color:var(--taksi);-webkit-text-stroke:2px #0d0e12;text-shadow:4px 4px 0 var(--nazar),0 0 30px rgba(0,0,0,.6);transform:skewX(-6deg)}
.kh-afis span{display:inline-block;margin-top:8px;background:var(--cam);padding:5px 14px;font-size:17px;border-radius:4px}
.kh-uyari{position:absolute;left:50%;top:58px;transform:translateX(-50%);z-index:8;background:rgba(120,16,16,.94);color:#fff;padding:9px 16px;border-radius:4px;font-size:16px;box-shadow:0 8px 20px rgba(0,0,0,.5);animation:khGir .18s ease-out;max-width:90vw;text-align:center}
.kh-cetele{position:absolute;right:12px;top:56px;z-index:5;width:min(300px,80vw);background:#f4ecd8 repeating-linear-gradient(180deg,transparent 0 29px,rgba(31,79,224,.25) 29px 30px);color:#1d2a6b;
 font-family:Caveat,cursive;font-size:22px;padding:10px 14px 14px;transform:rotate(-1.2deg);box-shadow:0 12px 26px rgba(0,0,0,.55);display:none}
.kh-cetele.on{display:block}.kh-cetele table{width:100%;border-collapse:collapse}.kh-cetele th{font-weight:700;font-size:19px;text-align:center;border-bottom:2px solid #1d2a6b;max-width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.kh-cetele td{text-align:center;line-height:30px}.kh-cetele tr.top td{border-top:2px solid #1d2a6b;font-weight:700}.kh-cetele td.eksi{color:#b3261e}
.kh-cetele h4{margin:0 0 2px;font:700 26px Caveat,cursive;text-align:center}
.kh-bekle .kh-sandalyeler{justify-content:center;margin:10px 0}
@keyframes khGir{from{opacity:0;transform:translateY(8px)}to{opacity:1}}
@keyframes khAfis{0%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}10%{opacity:1;transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-56%)}}
@media (prefers-reduced-motion:reduce){.kh-afis,.kh-panel,.kh-uyari{animation-duration:.01s}}
@media (max-width:640px){.kh-baslik{visibility:hidden}.kh-masa[data-oyun=batak] .kh-oturak[data-yer=sag],.kh-masa[data-oyun=batak] .kh-oturak[data-yer=sol]{top:24%}.kh-ust{padding:8px 10px;gap:8px}.kh-logo{height:42px}.kh-masalar{padding:4px 10px 12px;margin-top:0;flex:1;min-height:0;grid-auto-flow:row;grid-template-columns:1fr;grid-auto-columns:auto;align-content:start;overflow-x:hidden;overflow-y:auto;scroll-snap-type:none}.kh-kart{min-height:172px}.kh-bg{background-position:center 20%}.kh-not{margin:0 10px 8px;font-size:14px}.kh-oturak{max-width:46vw}.kh-oturak .kh-yuz{width:34px;height:34px}}
@media (max-width:640px) and (orientation:portrait){.kh-masa[data-oyun=tavla] .kh-ipucu{bottom:66px;white-space:pre-line}.kh-masa[data-oyun=tavla] .kh-ipucu::after{content:'\\A Telefonu yan çevirirsen tahta büyür.';color:var(--soluk);font-size:14px}}
@media (max-height:520px){.kh-kart{min-height:176px}.kh-kural{display:none}.kh-yuz{width:40px;height:40px}.kh-sandalye{width:52px}}
`;document.head.appendChild(s);}

function ac(kh){if(C.acik)return;stil();C.acik=true;C.kh=kh;C.ekran='salon';C.masa=null;C.gor.clear();C.el=null;C.elK=-1;C.ayrildi=false;C.giris=Date.now();
 C.arka=(DENEME||!(typeof netOn==='function'&&netOn()))?YEREL:ONL;
 showScreen('',kapanis);scrEl.classList.add('kahve-gizli');
 kok=document.createElement('div');kok.id='kahve';kok.setAttribute('role','dialog');kok.setAttribute('aria-label',kh.n);document.body.appendChild(kok);
 kok.addEventListener('click',tikla);salonCiz();
 C.arka.ac(kh.id).then(salonCiz).catch(e=>{console.error(e);uyari('Kahvehane açılamadı.');});
 C.dongu=requestAnimationFrame(dongu);}
function kapat(){if(MODE==='screen')closeScreen();else kapanis();}
function kapanis(){if(!C.acik)return;const m=C.masa,ben=C.elK;C.acik=false;cancelAnimationFrame(C.dongu);
 if(m&&ben>=0)C.arka.kalk(m);C.arka.kapat();scrEl.classList.remove('kahve-gizli');if(kok){kok.remove();kok=null;}C.masa=null;C.S=null;C.el=null;C.elK=-1;C.tuval=null;
 if(typeof FARE!=='undefined'&&MODE==='world')FARE.iste();}

// =============================================================== salon
let salonZ=0;function salonCizErtele(){if(salonZ)return;salonZ=requestAnimationFrame(()=>{salonZ=0;if(C.ekran==='salon')salonCiz();});}
function yuz(o,cls=''){if(!o)return`<div class="kh-yuz ${cls}"></div>`;
 if(o.bot&&o.y!=null)return`<div class="kh-yuz bot ${cls}" style="background-position:${o.y*20}% 0" aria-hidden="true"></div>`;
 const ren=['#ffc61a','#7cc8ff','#6fdc8c','#ff8a6a','#c8a2ff','#f5f1e8'][typeof hashId==='function'?hashId(o.id||o.ad)%6:0];
 return`<div class="kh-yuz ${cls}" style="background:${ren}" aria-hidden="true">${esc(String(o.ad||'?').trim().charAt(0).toLocaleUpperCase('tr'))}</div>`;}
function durumYazi(v){const n=v.koltuk.length,dolu=v.koltuk.filter(Boolean).length,ins=v.koltuk.filter(o=>o&&!o.bot).length;
 if(v.durum==='oyun'){const g=v.oyunu;return['#ffc61a','Oyunda · '+(g?g.el+'. el':'')];}
 if(v.durum==='bitti')return['#6fdc8c','Oyun bitti · masa boşalıyor'];
 if(!dolu)return['#a9adb8','Boş · '+n+' kişi gerekli'];
 return['#7cc8ff',dolu+'/'+n+' · '+(ins?'oyuncu bekliyor':'müdavimler bekliyor')];}
function salonCiz(){if(!kok||C.ekran!=='salon')return;const kh=C.kh,ben=C.arka.ben(),cevrim=C.arka===ONL;
 const kartlar=PLAN.map(([o,i])=>{const id=kh.id+'-'+o+'-'+i,v=C.gor.get(id);if(!v)return`<article class="kh-kart" style="--resim:url(assets/kahve/${OYUN_RESIM[o]})"><header><i class="kh-sim" style="-webkit-mask-position:${OYUN_SIM[o]*33.333}% 0;mask-position:${OYUN_SIM[o]*33.333}% 0"></i><h3>${OYUN_AD[o]}</h3><small>Masa ${i}</small></header><div class="kh-durum">yükleniyor…</div></article>`;
  const benim=v.koltuk.some(x=>x&&!x.bot&&x.id===ben),[dr,dy]=durumYazi(v),oyunda=v.durum!=='bekliyor'&&v.durum!=='bos';
  const sand=v.koltuk.map((x,k)=>x?`<div class="kh-sandalye" title="${esc(x.ad)}">${yuz(x)}<span>${esc(x.ad)}</span></div>`
   :`<button class="kh-sandalye bos" data-otur="${id}" data-k="${k}" ${oyunda?'disabled':''} aria-label="${OYUN_AD[o]} masa ${i}, ${k+1}. sandalyeye otur">${yuz(null)}<span>OTUR</span></button>`).join('');
  const sim=OYUN_SIM[o]*33.333;
  return`<article class="kh-kart ${benim?'benim':''}" data-n="${v.koltuk.length}" style="--resim:url(assets/kahve/${OYUN_RESIM[o]})"><header><i class="kh-sim" style="-webkit-mask-position:${sim}% 0;mask-position:${sim}% 0"></i><h3>${OYUN_AD[o]}</h3><small>Masa ${i}</small></header>
   <div class="kh-kural">${OYUN_KURAL[o]}</div><div class="kh-sandalyeler">${sand}</div><div class="kh-durum" style="--d:${dr}">${esc(dy)}</div>
   ${benim?`<div style="padding:0 12px 12px"><button class="kh-btn" data-gir="${id}">MASAYA DÖN</button></div>`:''}</article>`;}).join('');
 const insan=[...C.gor.values()].reduce((s,v)=>s+v.koltuk.filter(o=>o&&!o.bot).length,0);
 kok.innerHTML=`<section class="kh-salon"><div class="kh-bg"></div>
  <header class="kh-ust"><img class="kh-logo" src="assets/kahve/logo.png" alt="Kahvehane" width="720" height="186">
   <div class="kh-yer"><b>${esc(kh.n)}</b><span>${esc(kh.semt)} · ${cevrim?`<i>● çevrimiçi</i> · masalarda ${insan} oyuncu`:'misafir: müdavimlerle oynarsın'}</span></div>
   <div class="kh-bosluk"></div>
   <button class="kh-btn ikincil" data-cayci="1">ÇAYCI! · ₺${CAYCI}</button><button class="kh-btn ikincil" data-cik="1" aria-label="Kahvehaneden çık">ÇIK</button></header>
  <p class="kh-not">${cevrim?'Boş sandalyeye otur. <b>Masa dolunca oyun kendiliğinden başlar.</b> Beklemek istemezsen müdavimleri çağır.':'Boş sandalyeye otur, <b>müdavimler oturur ve oyun hemen başlar.</b> Gerçek oyuncularla oynamak için başlık ekranından Google ile gir.'}</p>
  <div class="kh-masalar">${kartlar}</div></section>`;}

// =============================================================== masa ekranı
function masayaGir(id){const v=C.gor.get(id);if(!v)return;C.ekran='masa';C.masa=id;C.sonOlay=0;C.oyunNo=null;C.rovans=false;C.katmanAnahtar='';C.bekleT=Date.now();
 C.S={ben:C.elK,n:v.koltuk.length,adlar:[],sec:null,sira:-1};C.ayrildi=false;
 kok.innerHTML=`<section class="kh-masa" data-oyun="${v.oyun}"><canvas class="kh-tuval" aria-label="${OYUN_AD[v.oyun]} masası"></canvas>
  <div class="kh-masa-ust"><button class="kh-btn ikincil" data-salon="1" aria-label="Salona dön">← SALON</button><div class="kh-baslik"></div><div class="kh-bosluk"></div>
   <button class="kh-btn ikincil" data-cetele="1">ÇETELE</button><button class="kh-btn ikincil" data-kalk="1">KALK</button></div>
  <div class="kh-oturaklar"></div><div class="kh-ipucu" aria-live="polite"></div><div class="kh-alt"></div><div class="kh-cetele" aria-label="Çetele"></div><div class="kh-katman"></div></section>`;
 C.tuval=kok.querySelector('.kh-tuval');tuvalOlaylari(C.tuval);guncelle();}
function salonaDon(){C.ekran='salon';C.masa=null;C.S=null;C.tuval=null;C.el=null;salonCiz();}
const YER={2:['alt','ust'],4:['alt','sag','ust','sol']};
const BARDAK='M5 3h14c-1 6-4 9-4 15 0 5 4 8 3 14H6c-1-6 3-9 3-14 0-6-3-9-4-15z';
function guncelle(){if(!kok||C.ekran!=='masa')return;const v0=C.gor.get(C.masa);if(!v0)return;const S=C.S,v=gorunum(),R=CIZ[v0.oyun],ben=C.arka.ben();
 C.elK=v0.koltuk.findIndex(o=>o&&!o.bot&&o.id===ben);S.ben=C.elK;S.adlar=v0.koltuk.map(o=>o?o.ad:'—');
 kok.querySelector('.kh-baslik').textContent=v?R.baslik(v):OYUN_AD[v0.oyun].toLocaleUpperCase('tr')+' · masa '+v0.id.split('-')[2];
 // oturaklar
 const ot=kok.querySelector('.kh-oturaklar'),n=v0.koltuk.length,taban=C.elK>=0?C.elK:0;let h='';
 for(let k=0;k<n;k++){const o=v0.koltuk[k],r=(k-taban+n)%n,sira=v&&!v.bitti&&v.sira===k;
  h+=`<div class="kh-oturak ${sira?'sira':''} ${o&&o.yok?'yok':''}" data-yer="${YER[n][r]}" data-k="${k}">${yuz(o)}<div><b>${esc(o?o.ad:'boş sandalye')}${k===C.elK&&o&&o.ad!=='Sen'?' (sen)':''}</b><span>${v?esc(R.oturak(v,k)):o?(o.bot?'müdavim':'oyuncu'):'bekleniyor'}</span></div>
   <svg class="kh-bardak" viewBox="0 0 24 36" aria-hidden="true"><defs><clipPath id="khb${k}"><path d="${BARDAK}"/></clipPath></defs><rect class="cay" x="0" y="3" width="24" height="30" clip-path="url(#khb${k})" fill="#b8320f"/><path d="${BARDAK}" fill="rgba(245,241,232,.12)" stroke="#f5f1e8" stroke-width="1.6"/><path d="M2 34h20" stroke="#f5f1e8" stroke-width="2.2" stroke-linecap="round"/></svg></div>`;}
 if(ot.dataset.h!==h){ot.innerHTML=h;ot.dataset.h=h;}
 // düğmeler ve ipucu
 const alt=kok.querySelector('.kh-alt'),dg=v&&C.elK>=0?R.butonlar(v,S):[];C.dugmeler=dg;
 const dh=dg.map((b,i)=>`<button class="kh-btn ${b.birincil?'':'ikincil'}" data-dugme="${i}" ${b.devre?'disabled':''} ${b.bilgi?`title="${esc(b.bilgi)}"`:''}>${esc(b.ad)}</button>`).join('');
 if(alt.dataset.h!==dh){alt.innerHTML=dh;alt.dataset.h=dh;}
 kok.querySelector('.kh-ipucu').textContent=v?R.ipucu(v,S)||'':'';
 // katman: bekleme, ihale/koz, sonuç
 katmanGuncelle(v0,v,R);cetele(v0,v);}
function katmanGuncelle(v0,v,R){const kat=kok.querySelector('.kh-katman');let k=null,hafif=false;
 if(!v&&C.elK>=0){const cevrim=C.arka===ONL,bos=v0.koltuk.filter(o=>!o).length;
  k={anahtar:'bekle'+bos+v0.koltuk.map(o=>o?o.ad:'').join(),html:`<div class="kh-bekle"><h3>${C.arka===YEREL?'Müdavimler geliyor':'Masaya oturdun'}</h3>
   <p>${cevrim?(bos?`${bos} kişi daha oturunca oyun kendiliğinden başlar.`:'Masa doldu, oyun başlıyor…'):'Oyun birazdan başlıyor.'}</p>
   <div class="kh-sandalyeler">${v0.koltuk.map(o=>`<div class="kh-sandalye ${o?'':'bos'}">${yuz(o)}<span>${esc(o?o.ad:'boş')}</span></div>`).join('')}</div>
   <p class="kh-sure" style="color:var(--soluk);font-size:15px"></p>
   <div class="kh-satir">${cevrim&&bos?'<button class="kh-btn" data-cirak="1">MÜDAVİMLERLE BAŞLA</button>':''}<button class="kh-btn ikincil" data-kalk="1">KALK</button></div></div>`};}
 else if(v&&v.bitti){k=sonucPanel(v0,v);}
 else if(v&&C.elK>=0&&R.katman){k=R.katman(v,C.S);hafif=true;}
 if(C.onay){k={anahtar:'onay'+C.onay.metin,html:`<h3>Emin misin?</h3><p>${esc(C.onay.metin)}</p><div class="kh-satir"><button class="kh-btn kirmizi" data-onay="1">${esc(C.onay.evet)}</button><button class="kh-btn ikincil" data-onay="0">VAZGEÇ</button></div>`};hafif=false;}
 if(k&&k.anahtar.startsWith('bekle')&&!C.katmanAnahtar.startsWith('bekle'))C.bekleT=Date.now();
 if(!k){if(C.katmanAnahtar){kat.classList.remove('on');kat.innerHTML='';C.katmanAnahtar='';}return;}
 kat.classList.toggle('hafif',hafif);if(C.katmanAnahtar!==k.anahtar){kat.innerHTML=`<div class="kh-panel">${k.html}</div>`;C.katmanAnahtar=k.anahtar;kat.classList.add('on');
  const b=kat.querySelector('button:not([disabled])');if(b&&!matchMedia('(pointer:coarse)').matches)b.focus({preventScroll:true});}}
function sonucPanel(v0,v){const s=v.sonuc,ben=C.elK,sira=ben>=0?s.sira.indexOf(ben):-1,oy=v.tur,tek=oy==='tavla';
 const baslik=ben<0?'OYUN BİTTİ':sira===0?'KAZANDIN!':sira===s.sira.length-1?'ÇAYLAR SENDEN':(sira+1)+'. OLDUN';
 const od=ben>=0?ODUL[oy][sira]:0,alt=od?`+₺${od} · +${Math.round(XP[oy]*(sira?0.5:1))} XP`:sira===s.sira.length-1&&ben>=0?`Masanın çayları senden (₺${CAY_PARA*v0.koltuk.length})`:'';
 const satir=s.sira.map((k,i)=>`<li class="${k===ben?'ben':''}"><i>${i+1}.</i>${yuz(v0.koltuk[k])}<b>${esc(v0.koltuk[k]?v0.koltuk[k].ad:'?')}</b><span>${s.puan[k]}${tek?' sayı':' puan'}</span></li>`).join('');
 return{anahtar:'sonuc'+s.puan.join(),html:`<h3>${baslik}</h3>${alt?`<p>${alt}</p>`:''}<ul class="kh-sonuc">${satir}</ul>
  <p style="color:var(--soluk);font-size:15px">${oy==='okey'?'101 Okey’de en az puan kazanır.':''} Masada kalırsan ${C.arka===ONL?'masa dolunca':'birazdan'} yeni oyun başlar.</p>
  <div class="kh-satir">${ben>=0?'<button class="kh-btn" data-rovans="1">RÖVANŞ</button><button class="kh-btn ikincil" data-kalk="1">KALK</button>':'<button class="kh-btn ikincil" data-salon="1">SALONA DÖN</button>'}</div>`};}
function cetele(v0,v){const el=kok.querySelector('.kh-cetele');if(!el.classList.contains('on')||!v)return;const ad=v0.koltuk.map(o=>o?o.ad.split(' ')[0]:'—');let h;
 if(v.tur==='tavla')h=`<h4>Tavla · ${v.hedef} sayıya</h4><table><tr>${ad.map(a=>`<th>${esc(a)}</th>`).join('')}</tr><tr class="top">${v.puan.map(p=>`<td>${p}</td>`).join('')}</tr></table>`;
 else h=`<h4>${v.tur==='batak'?'Batak':'101'} çetelesi</h4><table><tr>${ad.map(a=>`<th>${esc(a)}</th>`).join('')}</tr>${(v.cetele||[]).map(r=>`<tr>${r.map(x=>`<td class="${x<0?'eksi':''}">${x}</td>`).join('')}</tr>`).join('')}
  <tr class="top">${v.puan.map(p=>`<td class="${p<0?'eksi':''}">${p}</td>`).join('')}</tr></table>`;
 if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h;}}
function afis(ust,alt){if(!kok)return;const a=document.createElement('div');a.className='kh-afis';a.innerHTML=`<b>${esc(ust)}</b>${alt?`<span>${esc(alt)}</span>`:''}`;(kok.querySelector('.kh-masa')||kok).appendChild(a);setTimeout(()=>a.remove(),3500);}
let uyariT=0;function uyari(m){if(!kok){toast(m,'bad');return;}let u=kok.querySelector('.kh-uyari');if(!u){u=document.createElement('div');u.className='kh-uyari';u.setAttribute('role','alert');(kok.querySelector('.kh-masa')||kok.querySelector('.kh-salon')||kok).appendChild(u);}
 u.textContent=m;clearTimeout(uyariT);uyariT=setTimeout(()=>u.remove(),3200);}

// =============================================================== girdiler
let bekliyor=false;
async function gonder(h){if(!h||bekliyor||!C.masa)return;bekliyor=true;try{const r=await C.arka.hamle(C.masa,h);if(r&&!r.ok){uyari(r.hata||'Olmadı.');CIZ.ses('hata');}}finally{bekliyor=false;}}
async function islem(f,...a){if(bekliyor)return;bekliyor=true;try{const r=await f(...a);if(r&&!r.ok){uyari(r.hata||'Olmadı.');return false;}return true;}finally{bekliyor=false;}}
function tikla(e){const b=e.target.closest('button');if(!b||b.disabled)return;if(typeof audio==='function')audio();const d=b.dataset;
 if(d.cik)return kapat();
 if(d.cayci){if(state.money<CAYCI){uyari('Çaya bile paran yok. Sokakta biraz kazan da gel.');return;}money(-CAYCI,'Çay (kahvehane)');if(typeof player!=='undefined'&&typeof PERK!=='undefined')player.hp=Math.min(PERK.hp,player.hp+25);toast('☕ Tavşan kanı bir çay geldi. +25 can','good');return;}
 if(d.otur){const id=d.otur,k=+d.k;islem(()=>C.arka.otur(id,k)).then(ok=>{if(ok&&C.ekran==='salon')masayaGir(id);});return;}
 if(d.gir)return masayaGir(d.gir);
 if(d.salon){if(C.elK>=0&&gorunum()&&!gorunum().bitti){C.onay={metin:'Masadan kalkarsan yerine çırak oynar. Oyun senin için biter.',evet:'KALK',f:kalkSalon};guncelle();return;}return kalkSalon();}
 if(d.kalk){if(C.elK>=0&&gorunum()&&!gorunum().bitti){C.onay={metin:'Masadan kalkarsan yerine çırak oynar. Oyun senin için biter.',evet:'KALK',f:kalkSalon};guncelle();return;}return kalkSalon();}
 if(d.onay!=null){const o=C.onay;C.onay=null;C.katmanAnahtar='';if(d.onay==='1'&&o)o.f();else guncelle();return;}
 if(d.cirak){islem(()=>C.arka.cirak(C.masa));return;}
 if(d.rovans){C.rovans=true;C.katmanAnahtar='rovans';const kat=kok.querySelector('.kh-katman');kat.innerHTML='<div class="kh-panel"><h3>Rövanş</h3><p>Masa toplanınca yeni oyun başlıyor…</p></div>';return;}
 if(d.cetele){const c=kok.querySelector('.kh-cetele');c.classList.toggle('on');c.dataset.h='';guncelle();return;}
 if(d.h){try{gonder(JSON.parse(d.h));}catch(err){console.error(err);}return;}
 if(d.dugme!=null){const x=(C.dugmeler||[])[+d.dugme];if(!x)return;if(x.yerel){CIZ[gorunum().tur].diz(gorunum(),C.S,x.yerel);return;}if(x.h)gonder(x.h);return;}}
async function kalkSalon(){const id=C.masa;C.ayrildi=true;if(id&&C.elK>=0)await islem(()=>C.arka.kalk(id));C.elK=-1;salonaDon();}
function tuvalOlaylari(cv){let bas=null;
 const nokta=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
 cv.addEventListener('pointerdown',e=>{const v=gorunum();if(!v||!C.S)return;const[x,y]=nokta(e),R=CIZ[v.tur];bas={x,y,t:e.pointerType};if(typeof audio==='function')audio();
  if(R.bas&&C.elK>=0&&R.bas(x,y,v,C.S)){cv.setPointerCapture(e.pointerId);bas.surukle=true;}});
 cv.addEventListener('pointermove',e=>{const v=gorunum();if(!v||!C.S)return;const[x,y]=nokta(e),R=CIZ[v.tur];
  if(bas&&bas.surukle&&R.surukle){R.surukle(x,y,v,C.S);return;}if(e.pointerType==='mouse'&&R.hover)R.hover(x,y,v,C.S);});
 cv.addEventListener('pointerup',e=>{const v=gorunum(),b=bas;bas=null;if(!v||!C.S||!b)return;const[x,y]=nokta(e),R=CIZ[v.tur];let r;
  if(b.surukle&&R.birak)r=R.birak(x,y,v,C.S);else if(C.elK>=0)r=R.tik(x,y,v,C.S,b.t==='touch'?'dokun':'tik');sonuc(r);guncelle();});
 cv.addEventListener('pointercancel',()=>{bas=null;if(C.S)C.S.surukle=null;});
 cv.addEventListener('dblclick',e=>{const v=gorunum();if(!v||v.tur!=='tavla'||C.elK<0)return;const[x,y]=nokta(e);sonuc(CIZ.tavla.tik(x,y,v,C.S,'cift'));});}
function sonuc(r){if(!r||r==='ciz')return;if(r.uyari){uyari(r.uyari);return;}if(r.t)gonder(r);}
addEventListener('keydown',e=>{if(!C.acik)return;
 if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(C.onay){C.onay=null;C.katmanAnahtar='';guncelle();return;}
  if(C.ekran==='masa')kok.querySelector('[data-salon]').click();else kapat();return;}
 if(C.ekran==='masa'&&!e.repeat){const x=(C.dugmeler||[]).find(b=>b.tus===e.code&&!b.devre);if(x){e.preventDefault();e.stopImmediatePropagation();if(x.h)gonder(x.h);}}},true);

// =============================================================== döngü: çizim, sayaç, sunucu zamanı
function dongu(){if(!C.acik)return;C.dongu=requestAnimationFrame(dongu);const t=performance.now();
 try{C.arka.tik();}catch(e){console.error(e);}
 if(C.ekran!=='masa'||!C.tuval)return;const v0=C.gor.get(C.masa),v=gorunum(),cv=C.tuval;
 const w=cv.clientWidth,h=cv.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);if(!w||!h)return;
 if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 if(v&&v0){try{CIZ[v.tur].ciz(g,w,h,v,C.S,t);}catch(e){console.error(e);}yerlesim(v,w,h);}
 else{g.fillStyle='#0b0d14';g.fillRect(0,0,w,h);const im=CIZ.resim(OYUN_RESIM[v0?v0.oyun:'tavla']);if(im){const s=Math.max(w/im.width,h/im.height);g.globalAlpha=0.35;g.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s);g.globalAlpha=1;}}
 // çay bardağı: sıradakinin süresi
 if(v0&&v&&!v.bitti&&v0.bitis){const kal=Math.max(0,v0.bitis-C.arka.simdi()),top=CIZ[v.tur]&&K.OYUN[v.tur].sure?Math.max(1000,v0.bitis-(C.siraBas||v0.bitis)):30000;
  const key=v.sira+':'+v0.bitis;if(C.siraKey!==key){C.siraKey=key;C.siraBas=C.arka.simdi();C.siraTop=Math.max(1000,kal);}
  const oran=Math.max(0,Math.min(1,kal/C.siraTop)),rect=kok.querySelector(`.kh-oturak[data-k="${v.sira}"] .cay`);if(rect){rect.setAttribute('y',(3+30*(1-oran)).toFixed(1));rect.setAttribute('fill',oran<0.25?'#ff3b3b':'#b8320f');}}
 if(!v&&C.elK>=0){const s=kok.querySelector('.kh-sure');if(s){const sn=Math.floor((Date.now()-C.bekleT)/1000);s.textContent='Bekliyorsun: '+Math.floor(sn/60)+':'+String(sn%60).padStart(2,'0');}}
 if(C.rovans&&v0&&!v0.oyunu&&C.elK>=0&&!bekliyor){C.rovans=false;C.oyunNo=null;if(v0.koltuk.some(o=>!o))islem(()=>C.arka.cirak(C.masa));}}
// alt düğmelerin ve kendi oturağının yeri: elin ya da ıstakanın üstü
function yerlesim(v,w,h){const m=kok.querySelector('.kh-masa');if(!m)return;let alt=12,dug=12,ip=70;
 if(v.tur==='batak'&&C.S.kh){const ust=C.S.elUst||(C.S.kh+Math.max(10,h*0.025)+C.S.kh*0.16);dug=ust+8;ip=ust+60;alt=ust+8;}
 if(v.tur==='okey'&&C.S.G){const G=C.S.G,ust=h-G.ry;dug=ust+8;ip=ust+62;alt=ust+8;}
 if(v.tur==='batak'||v.tur==='okey'){const kat=kok.querySelector('.kh-alt');if(kat&&kat.children.length&&w<760){ip+=50;}}
 const s=`--alt:${Math.round(alt)}px;--dugme:${Math.round(dug)}px;--ipucu:${Math.round(ip)}px`;if(m.dataset.s!==s){m.dataset.s=s;m.style.cssText=s;}}

// =============================================================== dünyaya bağlama: T tuşu, halka, etiket
function yakinKahve(){if(typeof player==='undefined'||player.car)return null;for(const kh of KAHVELER){const p=PLACES['kahve_'+kh.id];if(p.x!=null&&Math.hypot(p.x-player.x,p.y-player.y)<p.r+2.5)return kh;}return null;}
const eskiT=window.tKey;
window.tKey=function(){if(MODE==='world'&&!(typeof mission!=='undefined'&&mission.stage)){const kh=yakinKahve();if(kh){ac(kh);return;}}return eskiT.apply(this,arguments);};
// init() 40 ms'lik zamanlayıcıyla koşar; bu betik ondan sonra inerse yerlerin koordinatı boş kalır: ilk karede tamamla
let yerHazir=false;
HOOK.tick.push(()=>{if(!yerHazir){yerHazir=true;for(const kh of KAHVELER){const p=PLACES['kahve_'+kh.id];if(p.x==null)[p.x,p.y]=freeSpot(...P(p.la,p.lo),1.0);}}
 if(MODE!=='world')return;const kh=yakinKahve();if(kh&&C.yakin!==kh.id){C.yakin=kh.id;toast('☕ '+kh.n+': '+(typeof isTouch!=='undefined'&&isTouch?'GÖREV':'T')+' ile içeri gir. Tavla, batak, 101 okey; masa dolunca oyun başlar.','good');}
 else if(!kh)C.yakin=null;});
HOOK.overlay.push(is3d=>{if(MODE!=='world'||typeof g==='undefined')return;for(const kh of KAHVELER){const p=PLACES['kahve_'+kh.id];if(p.x==null||Math.hypot(p.x-player.x,p.y-player.y)>40)continue;let sx,sy;
  if(is3d){if(typeof R3==='undefined'||!R3||!R3.camera)continue;const v=new THREE.Vector3(p.x,(typeof hAt==='function'?hAt(p.x,p.y):0)+3.4,p.y).project(R3.camera);if(v.z>1)continue;sx=(v.x+1)/2*W;sy=(1-v.y)/2*H;}
  else{[sx,sy]=w2s(p.x,p.y);sy-=22;}
  g.save();g.font='400 13px Bungee,"Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';const yazi='☕ '+kh.n.toLocaleUpperCase('tr'),wd=g.measureText(yazi).width+18;
  g.fillStyle='rgba(13,14,18,.85)';g.fillRect(sx-wd/2,sy-12,wd,24);g.fillStyle='#ffc61a';g.fillRect(sx-wd/2,sy-12,wd,3);g.fillStyle='#f5f1e8';g.fillText(yazi,sx,sy+1);g.restore();}});

window.KAHVE={C,ac,kapat,KAHVELER,PLAN,YEREL,ONL,ac_id:id=>{const kh=KAHVELER.find(k=>k.id===id);if(kh)ac(kh);},gorunum,masayaGir,kare:dongu};
})();
