'use strict';
// =============================================================== dokunmatik düzen (telefon, tablet)
// PUBG Mobile'daki gibi: solda serbest joystick, sağ altta başparmak yayında duruma göre beliren düğmeler,
// üstte küçük simge çubuğu. Doğuşta yazı yağmuru yerine sırayla tek bildirim.
// Masaüstü düzenine yalnız bildirim sırası ve doğuşta yer kartının gecikmesi dokunur.
// index.html, mmo.js ve online.js'den sonra yüklenir; onların öğelerini yeniden yerleştirir.
(()=>{
const B=document.body;
const css=`
:root{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
 --glass:rgba(10,14,18,.62);--glass2:rgba(10,14,18,.82);--edge:rgba(255,255,255,.38);--gold:#ffd84a}
body.touch .tb{transition:transform .12s ease-out,background-color .12s,opacity .2s;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
body.touch .tb:active{transform:scale(.92)}
body.touch .tb svg{display:block;pointer-events:none}

/* başparmak yayı: ana düğme sağ altta, diğerleri çevresinde */
body.touch #tbE{right:calc(20px + var(--sr));bottom:calc(24px + var(--sb));width:76px;height:76px;font-size:16px;border:3px solid var(--gold);background:var(--glass2)}
body.touch.bos:not(.fight) #tbE{opacity:.55;border-color:var(--edge)}
body.touch.firsat #tbE{background:rgba(255,216,74,.9);color:#111}
body.touch #tbHB{right:calc(116px + var(--sr));bottom:calc(14px + var(--sb));width:64px;height:64px;font-size:14px}
body.touch #tbQ,body.touch #tbF{right:calc(96px + var(--sr));bottom:calc(100px + var(--sb));width:54px;height:54px;font-size:12px}
body.touch #tbF{border-color:#e64a3c;background:rgba(80,16,12,.72)}
body.touch #tbT{right:calc(34px + var(--sr));bottom:calc(127px + var(--sb));width:54px;height:54px;font-size:12px;top:auto}
body.touch:not(.incar):not(.fight) #tbHB,body.touch:not(.incar):not(.fight) #tbQ{display:none}
body.touch:not(.yakin) #tbF,body.touch.incar #tbF{display:none}
@media (prefers-reduced-motion:no-preference){body.touch.firsat:not(.fight) #tbE{animation:tbNabiz 1.6s ease-in-out infinite}}
@keyframes tbNabiz{50%{box-shadow:0 0 0 8px rgba(255,216,74,.25)}}
/* araçta: başparmağın altında FREN; İN yukarıda küçük (yanlışlıkla inilmesin), KORNA ve GÖREV yanlarda */
body.touch.incar #tbHB{right:calc(20px + var(--sr));bottom:calc(24px + var(--sb));width:76px;height:76px;font-size:16px;border:3px solid var(--gold);background:var(--glass2)}
body.touch.incar #tbHB.on{background:rgba(255,216,74,.9);color:#111}
body.touch.incar #tbE{right:calc(34px + var(--sr));bottom:calc(127px + var(--sb));width:54px;height:54px;font-size:13px;border:2px solid var(--edge);background:var(--glass);color:#fff;animation:none}
body.touch.incar #tbT{right:calc(96px + var(--sr));bottom:calc(100px + var(--sb))}
body.touch.incar #tbQ{right:calc(116px + var(--sr));bottom:calc(18px + var(--sb));width:56px;height:56px}

/* üst: mini harita, simge çubuğu, yakınlaştırma */
body.touch #mini{width:112px;height:112px;top:calc(8px + var(--st));right:calc(8px + var(--sr))}
#tbar,#ttray,#tzoom{position:fixed;z-index:5;display:flex;gap:8px}
body.touch #tbar .tb,body.touch #ttray .tb,body.touch #tzoom .tb{position:relative;left:auto;right:auto;top:auto;bottom:auto;width:44px;height:44px;font-size:10px;flex:none}
body.touch #tzoom .tb{width:40px;height:40px;font-size:22px}
body.touch #tzoom #tbC{width:auto;min-width:64px;padding:0 10px 0 8px;border-radius:20px;gap:5px;font:900 12px Impact,"Arial Black",sans-serif;letter-spacing:1px}
body.touch #tbC svg{width:18px;height:18px}
#tbar{top:calc(8px + var(--st));right:calc(128px + var(--sr));flex-direction:row-reverse}
#ttray{top:calc(60px + var(--st));right:calc(128px + var(--sr));flex-direction:row-reverse;display:none;z-index:7}
body.tray #ttray{display:flex}
body.tray #tbMore{background:rgba(255,216,74,.85);color:#111}
#tzoom{top:calc(126px + var(--st));right:calc(8px + var(--sr));justify-content:flex-end}
@media (orientation:portrait){
 #tzoom{top:calc(388px + var(--st));flex-direction:column}
 body.touch #tzoom .tb{width:44px;height:44px}
 body.touch #tzoom #tbC{min-width:0;width:44px;padding:0;border-radius:50%;font-size:10px;letter-spacing:0}body.touch #tzoom #tbC svg{display:none}
 #tbar{top:calc(176px + var(--st));right:calc(8px + var(--sr));flex-direction:column}
 #ttray{top:calc(176px + var(--st));right:calc(60px + var(--sr));flex-direction:column}}
body.fight #tbar .tb:not(#tbP),body.fight #ttray,body.fight #tzoom{display:none}
body.touch.fight #tbar{top:calc(56px + var(--st));right:calc(8px + var(--sr))}

/* sol üst: durum, görev, boss tek sütunda */
#tleft{position:fixed;z-index:3;top:calc(8px + var(--st));left:calc(8px + var(--sl));display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none;max-width:calc(100% - 352px)}
@media (orientation:portrait){#tleft{max-width:calc(100% - 140px)}}
#tleft>*{pointer-events:auto}
body.touch #tleft #hud{position:static;max-width:none;gap:6px}
body.touch #hDisc{display:none!important}
body.touch .chip{font-size:13px;padding:4px 7px}
body.touch #tleft #obj{position:static;transform:none;max-width:100%;font-size:12px;text-align:left;padding:4px 9px;border-width:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
body.touch #tleft #boss{position:static;transform:none;width:230px;min-width:0;max-width:100%;padding:3px 8px 5px;box-sizing:border-box}
body.touch #tleft #boss>small{display:none}body.touch #tleft #boss .bh small{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
#screen.on~#tleft #boss{display:none!important}
body.touch #tleft #boss b{font-size:13px;white-space:nowrap;flex:none}

/* bildirimler: üst ortada tek satır, sırayla */
body.touch #toasts{top:calc(104px + var(--st));left:calc(254px + var(--sl));right:calc(136px + var(--sr));transform:none;width:auto}
body.touch .toast{font-size:13px;padding:5px 12px;max-width:100%}
@media (orientation:portrait){body.touch #toasts{top:calc(176px + var(--st));left:calc(8px + var(--sl));right:calc(64px + var(--sr));max-width:none;transform:none;align-items:flex-start}}
body.touch #zone{top:34%;bottom:auto;font-size:26px}

/* yer kartı: kısa, kendiliğinden kapanır; doğuşta gecikir */
body.touch #card{left:50%;right:auto;transform:translateX(-50%);top:auto;bottom:calc(64px + var(--sb));max-width:min(420px,46vw);padding:6px 12px;text-align:center}
body.touch #card b{font-size:15px;margin:0}
body.touch #card span{font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media (orientation:portrait){body.touch #card{left:calc(8px + var(--sl));transform:none;bottom:auto;top:calc(232px + var(--st));max-width:calc(100% - 80px);text-align:left}}
body.taze #card,body.touch.kartbitti #card{opacity:0!important}

/* sokak adı sol üst sütunda; araçta hız alt ortada (dikeyde sol altta); harita lisansı en altta */
body.touch #tleft #street{position:static;max-width:100%;padding:2px 8px 3px;box-sizing:border-box}
body.touch #street b{font-size:13px}body.touch #street span{display:none}
body.touch #status{top:auto;right:auto;left:50%;transform:translateX(-50%);bottom:calc(26px + var(--sb));font-size:16px;text-align:center;white-space:nowrap}
#thasar{position:fixed;z-index:2;left:50%;transform:translateX(-50%);bottom:calc(16px + var(--sb));width:120px;height:5px;border-radius:3px;background:rgba(0,0,0,.6);overflow:hidden;display:none;pointer-events:none}
#thasar i{display:block;height:100%;width:100%;background:var(--gold);transition:width .3s}#thasar.az i{background:#e64a3c}
body.touch.incar:not(.fight) #thasar{display:block}
body.touch:not(.incar) #status{display:none}
body.touch #osm{right:auto;left:50%;transform:translateX(-50%);bottom:calc(1px + var(--sb));font-size:9px}
@media (orientation:portrait){body.touch #status{left:calc(12px + var(--sl));transform:none;text-align:left}#thasar{left:calc(12px + var(--sl));transform:none}}

/* uzun yardım kutusu yerine ilk seferde tek ipucu */
body.touch #help{display:none!important}
#tcoach{position:fixed;z-index:4;left:calc(14% + var(--sl));bottom:calc(22% + var(--sb));display:none;flex-direction:column;align-items:center;gap:10px;pointer-events:none;
 font:700 14px "Trebuchet MS",sans-serif;color:#fff;text-shadow:1px 1px 0 #000;text-align:center}
#tcoach i{width:84px;height:84px;border-radius:50%;border:2px dashed rgba(255,255,255,.7);background:rgba(255,255,255,.08)}
#tcoach span{background:var(--glass2);border-radius:4px;padding:5px 10px;line-height:1.35}
body.touch.coach #tcoach{display:flex}
@media (prefers-reduced-motion:no-preference){#tcoach i{animation:tcKay 1.8s ease-in-out infinite}}
@keyframes tcKay{0%,100%{transform:translate(0,0)}35%{transform:translate(18px,-14px)}70%{transform:translate(-10px,-20px)}}
body.cine #tcoach,body.fight #tcoach,#screen.on~#tcoach{display:none!important}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

// ---- simgeler (2 px çizgi, 24'lük ızgara)
const IC={
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
 chat:'<path d="M20 12a8 8 0 0 1-11.5 7.2L4 20l1-4.2A8 8 0 1 1 20 12z"/>',
 radio:'<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
 cam:'<path d="M12 3 3.5 7.5 12 12l8.5-4.5z"/><path d="M3.5 7.5v9L12 21l8.5-4.5v-9M12 12v9"/>',
 saat:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
 more:'<circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const el=(tag,id,cls)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;return e;};
function icon(id,k,ad){const b=$(id);if(!b)return null;b.innerHTML=svg(k);b.setAttribute('role','button');b.setAttribute('aria-label',ad);b.title=ad;return b;}
for(const[id,ad]of[['tbE','Bin / in'],['tbHB','El freni'],['tbQ','Korna'],['tbF','Kavga et'],['tbT','Görev']]){const b=$(id);if(b){b.setAttribute('role','button');b.setAttribute('aria-label',ad);}}

// ---- yerleşim: öğeler kapsayıcılara taşınır (yalnız dokunmatikte)
let kuruldu=false;
function kur(){if(kuruldu||!B.classList.contains('touch'))return;kuruldu=true;
 const T=$('touch'),bar=el('div','tbar'),tray=el('div','ttray'),zoom=el('div','tzoom'),more=el('div','tbMore','tb');
 bar.setAttribute('aria-label','Oyun menüsü');tray.setAttribute('aria-label','Diğer');
 icon('tbP','menu','Menü');icon('tbM','map','Harita');icon('tbO','chat','Sohbet');
 more.innerHTML=svg('more');more.setAttribute('role','button');more.setAttribute('aria-label','Diğer: radyo, saat');more.title='Diğer';
 icon('tbC','cam','Kamera görünümü');kameraEtiket();icon('tbR','radio','Radyo');icon('tbN','saat','Saati 1 saat ileri al');
 icon('tbZi','plus','Yakınlaştır');icon('tbZo','minus','Uzaklaştır');
 for(const id of['tbP','tbM','tbO'])if($(id))bar.appendChild($(id));bar.appendChild(more);
 for(const id of['tbR','tbN'])if($(id))tray.appendChild($(id));
 for(const id of['tbC','tbZo','tbZi'])if($(id))zoom.appendChild($(id));
 zoom.setAttribute('aria-label','Görünüm');
 const H=el('div','thasar');H.setAttribute('role','meter');H.setAttribute('aria-label','Araç sağlamlığı');H.setAttribute('aria-valuemin','0');H.setAttribute('aria-valuemax','100');H.innerHTML='<i></i>';document.body.appendChild(H);
 T.append(bar,tray,zoom);
 more.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();trayAc(!B.classList.contains('tray'));});
 tray.addEventListener('pointerdown',()=>setTimeout(()=>trayAc(false),150)); // seçimden sonra kapanır
 const L=el('div','tleft');document.body.appendChild(L);
 for(const id of['hud','street','obj','boss'])if($(id))L.appendChild($(id));
 const C=el('div','tcoach');C.setAttribute('aria-hidden','true');C.innerHTML='<i></i><span>Sürükle: yürü / sür<br><small>sonuna kadar it: koş</small></span>';document.body.appendChild(C);
 $('joyzone').addEventListener('pointerdown',ipucuBitti);}
// kamera düğmesi o anki görünümü yazar: 3D / TAKİP (2D arkadan) / ÜSTTEN (2D kuzey yukarı)
const KAMAD={'3d':'3D','2dc':'TAKİP','2d':'ÜSTTEN'};
function kameraEtiket(){const b=$('tbC');if(!b||typeof state==='undefined')return;const t=KAMAD[state.view]||'2D';if(b.dataset.v===t)return;b.dataset.v=t;
 b.innerHTML=svg('cam')+'<span>'+t+'</span>';b.setAttribute('aria-label','Kamera görünümü: '+t+'. Değiştirmek için dokun.');}
let trayT=0;function trayAc(on){B.classList.toggle('tray',on);clearTimeout(trayT);if(on)trayT=setTimeout(()=>trayAc(false),5000);}
new MutationObserver(kur).observe(B,{attributes:true,attributeFilter:['class']});kur();

// ---- ilk seferlik ipucu
const IPK='ty_mobil_ipucu';
function ipucuBitti(){if(!B.classList.contains('coach'))return;B.classList.remove('coach');try{localStorage.setItem(IPK,'1');}catch(e){}}
function ipucuGoster(){let gordu=false;try{gordu=!!localStorage.getItem(IPK);}catch(e){}if(gordu||!B.classList.contains('touch'))return;
 B.classList.add('coach');setTimeout(ipucuBitti,12000);}

// ---- bildirimler: sırayla, aynı anda en çok 1 (dokunmatik) / 2 (masaüstü), aynısı kuyrukta tekrar etmez
const _toast=toast,KUYRUK=[];let gosterilen=0;
window.toast=function(msg,cls=''){msg=String(msg);if(KUYRUK.some(q=>q.msg===msg))return;
 KUYRUK.push({msg,cls});if(KUYRUK.length>4){const i=KUYRUK.findIndex(q=>q.cls!=='bad');KUYRUK.splice(i<0?0:i,1);}bildirimSur();};
function bildirimSur(){const sinir=B.classList.contains('touch')?1:2;
 while(gosterilen<sinir&&KUYRUK.length){const q=KUYRUK.shift();gosterilen++;_toast(q.msg,q.cls);const d=toastsEl.lastElementChild;
  const sure=Math.min(4200,1800+q.msg.length*28);setTimeout(()=>{if(d)d.remove();gosterilen--;bildirimSur();},sure);}}

// ---- doğuş: ilk saniyelerde yer kartı beklesin, bildirimler sıraya girsin, telefonda tam ekran + yatay
const _cam=toggleCam;window.toggleCam=function(...a){const r=_cam.apply(this,a);kameraEtiket();return r;};
const _start=startGame;
window.startGame=function(...a){const r=_start.apply(this,a);
 B.classList.add('taze');setTimeout(()=>B.classList.remove('taze'),6000);
 if(B.classList.contains('touch')){tamEkran();setTimeout(ipucuGoster,900);}
 return r;};
function tamEkran(){const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen)return;
 d.requestFullscreen({navigationUI:'hide'}).then(()=>{try{const p=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(p&&p.catch)p.catch(()=>{});}catch(e){}}).catch(()=>{});}

// ---- duruma göre düğmeler: araçta mı, yakında araç / konuşulacak kişi / kavga edilecek biri var mı
let kartMetin='',kartT=0;
setInterval(()=>{if(!B.classList.contains('touch')||MODE!=='world')return;
 const car=!!player.car;let arac=false,konus=false,yakin=false;
 try{arac=!car&&!!nearestCar();konus=!car&&!!(nearQuestNpc()||stTalkable());
  yakin=!car&&peds.some(p=>!p.down&&!p.quest&&Math.hypot(p.x-player.x,p.y-player.y)<2.6);}catch(e){}
 B.classList.toggle('incar',car);kameraEtiket();
 if(car){const h=$('thasar'),v=Math.max(0,Math.min(100,Math.round(player.car.hp)));if(h&&h.dataset.v!=v){h.dataset.v=v;h.firstChild.style.width=v+'%';h.classList.toggle('az',v<35);h.setAttribute('aria-valuenow',v);}}B.classList.toggle('yakin',yakin);
 B.classList.toggle('firsat',arac||konus);B.classList.toggle('bos',!car&&!arac&&!konus);
 // yer kartı 7 saniye görünür, sonra yeni bir yere gelene dek kapanır
 const c=$('card'),t=c&&c.style.opacity!=='0'?c.textContent:'';if(t!==kartMetin){kartMetin=t;kartT=performance.now();B.classList.remove('kartbitti');}
 else if(t&&performance.now()-kartT>7000)B.classList.add('kartbitti');},200);
})();
