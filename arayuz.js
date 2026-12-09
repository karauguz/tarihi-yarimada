'use strict';
// =============================================================== arayüz kiti: "gece dolmuşu"
// Suç-macera oyunlarının yüzen HUD'u ve çizgi roman yükleme sahneleri, İstanbul sokak kültürüyle:
// kamyon/dolmuş arkası krom yazı, taksi sarısı, nazar mavisi, büfe neonu, Yeşilçam afişi dramı.
// Görseller assets/ui/ altında (Higgsfield ile üretildi, bkz. docs/arayuz-kiti.md).
// index.html, mmo.js, online.js ve mobil.js'den sonra yüklenir; yalnız görünüşe dokunur
// (money / endMission / busted yalnız sarmalanır, davranışları değişmez).
(()=>{
const B=document.body,U='assets/ui/';
// yazı: Bungee (sokak tabelası harfi, Türkçe karakterli) + Barlow Condensed (dar, okunaklı HUD ve gövde)
const f=document.createElement('link');f.rel='stylesheet';
f.href='https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;1,700;1,800&family=Bungee&display=swap';
document.head.appendChild(f);
// simge sayfası: 4×4, sıra soldan sağa (bkz. assets/ui/simgeler.png)
const SIM={menu:0,map:1,chat:2,radio:3,cam:4,saat:5,car:6,fist:7,run:8,wheel:9,lira:10,heart:11,star:12,bag:13,garage:14,gorev:15};
const sim=(sel,k,px=20)=>{const i=SIM[k];return `${sel}::before{content:'';flex:none;width:${px}px;height:${px}px;background:currentColor;
 -webkit-mask:url(${U}simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100/3}%/400% 400% no-repeat;mask:url(${U}simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100/3}%/400% 400% no-repeat}`;};
const YUK=[1,2,3,4,5,6].map(i=>`${U}yukleme${i}.jpg`),SAHNE=[`${U}kapak.jpg`,...YUK];
const css=`
:root{--asfalt:#0d0e12;--cam:rgba(13,14,18,.86);--taksi:#ffc61a;--turuncu:#ff8a00;--nazar:#1f4fe0;--nazar2:#7cc8ff;--neon:#ff3b3b;--para:#6fdc8c;--ak:#f5f1e8;--soluk:#a9adb8;
 --fd:'Bungee',Impact,'Arial Black',sans-serif;--fb:'Barlow Condensed','Arial Narrow',Arial,sans-serif;
 --kontur:0 0 3px #000,1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000,2px 3px 0 rgba(0,0,0,.6)}
html,body{font-family:var(--fb);color:var(--ak)}

/* --- yüzen HUD: kutusuz, konturlu yazı (sağ üst sütun) */
.chip{background:none;box-shadow:none;border-radius:0;padding:0;font:800 italic 22px var(--fb);letter-spacing:.02em;color:var(--ak);text-shadow:var(--kontur);
 display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;line-height:1.05}
.chip:empty{display:none}
.chip b{font-weight:800}
#hMoney{font-size:34px;color:var(--para)}#hMoney i{font-style:italic;margin-right:-2px}
#hClock{font-size:20px}#hDisc{font-size:17px;color:var(--soluk)}#hDisc b{color:var(--ak)}
#hHp{color:var(--neon)}${sim('#hHp','heart',17)}#hHp::before{filter:drop-shadow(1px 1px 0 #000)}
#hStars{font-size:30px;letter-spacing:.04em;color:rgba(245,241,232,.28);background:none!important}#hStars b{color:var(--taksi)}
#hStars[style*="rgba(140"] b{animation:yanip .5s steps(2) infinite}
@keyframes yanip{50%{color:var(--ak);text-shadow:var(--kontur),0 0 14px var(--neon)}}
body:not(.touch) #hud{top:18px;right:24px;left:auto;max-width:none;flex-direction:column;align-items:flex-end;gap:2px}
body:not(.touch) #hClock{order:0}body:not(.touch) #hMoney{order:1}body:not(.touch) #hHp{order:2}body:not(.touch) #hStars{order:3}body:not(.touch) #hDisc{order:4}

/* --- mini harita: nazar boncuğu halkası (masaüstünde sol altta) */
#mini{border:0;box-shadow:none}
#halka{position:fixed;z-index:3;pointer-events:none;border-radius:50%;will-change:transform;
 background:radial-gradient(circle closest-side,transparent calc(100% - 12px),var(--ak) calc(100% - 12px) calc(100% - 9px),var(--nazar2) calc(100% - 9px) calc(100% - 7px),var(--nazar) calc(100% - 7px));
 box-shadow:0 6px 16px rgba(0,0,0,.55),inset 0 0 0 1px rgba(0,0,0,.35)}
#halka::after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 32% 22%,rgba(255,255,255,.55),transparent 22%)}
#halka i{position:absolute;left:50%;top:-7px;transform:translateX(-50%);width:20px;height:20px;border-radius:50%;background:var(--taksi);color:var(--asfalt);
 font:400 11px/20px var(--fd);text-align:center;font-style:normal;box-shadow:0 0 0 2px var(--asfalt)}
body:not(.touch) #mini{top:auto;right:auto;left:38px;bottom:38px;width:176px;height:176px}
body:not(.touch) #halka{left:26px;bottom:26px;width:200px;height:200px}
body.touch #mini{width:126px;height:126px;top:calc(19px + var(--st,0px));right:calc(19px + var(--sr,0px))}
body.touch #halka{width:150px;height:150px;top:calc(7px + var(--st,0px));right:calc(7px + var(--sr,0px))}
body.touch #tbar,body.touch #ttray{right:calc(164px + var(--sr,0px))}
body.touch #tzoom{top:calc(164px + var(--st,0px))}
body.touch #toasts{right:calc(172px + var(--sr,0px))}
@media (orientation:portrait){body.touch #tbar{top:calc(176px + var(--st,0px));right:calc(8px + var(--sr,0px))}body.touch #ttray{right:calc(60px + var(--sr,0px))}
 body.touch #tzoom{top:calc(388px + var(--st,0px))}body.touch #toasts{right:calc(64px + var(--sr,0px))}}
body.fight #halka,body.cine #halka{display:none}

/* --- sokak ve semt: haritanın yanında; semt adı girişte sağ altta kamyon harfiyle */
#street{background:none;border:0;border-radius:0;box-shadow:none;padding:0}
#street b{font:800 italic 24px var(--fb);letter-spacing:.01em;color:var(--ak);text-shadow:var(--kontur)}
#street span{font:700 13px var(--fb);letter-spacing:.16em;color:var(--taksi);text-shadow:var(--kontur)}
body:not(.touch) #street{top:auto;left:244px;bottom:40px;max-width:calc(100vw - 560px)}
#zone{font:400 44px var(--fd);letter-spacing:.02em;color:var(--taksi);-webkit-text-stroke:2px var(--asfalt);paint-order:stroke fill;
 text-shadow:4px 4px 0 var(--nazar),5px 5px 0 var(--asfalt);transform-origin:right bottom}
body:not(.touch) #zone{top:auto;bottom:62px;right:30px;left:auto;transform:rotate(-3deg)}
body.touch #zone{font-size:28px;-webkit-text-stroke:1.5px var(--asfalt);text-shadow:3px 3px 0 var(--nazar)}
#status{font:800 italic 22px var(--fb);letter-spacing:.03em;text-shadow:var(--kontur)}
#status span{text-shadow:var(--kontur)}
#status small{font:600 14px var(--fb)}
body:not(.touch) #status{right:30px;bottom:24px}

/* --- yer kartı (haritanın yanında), bildirimler ve görev yazısı (üst ortada), kontroller (sol üstte) */
#card{background:var(--cam);border-left:0;border-radius:3px;box-shadow:inset 4px 0 0 var(--taksi),0 6px 18px rgba(0,0,0,.45);padding:9px 14px 10px 18px}
#card b{font:400 19px var(--fd);letter-spacing:.01em;color:var(--taksi)}
#card span{font:500 16px/1.35 var(--fb);color:var(--ak)}
body:not(.touch) #card{left:244px;bottom:96px;max-width:min(400px,calc(100vw - 560px))}
.toast{background:var(--cam);color:var(--ak);border-left:0;border-radius:3px;box-shadow:inset 4px 0 0 var(--taksi),0 6px 18px rgba(0,0,0,.45);
 font:600 18px/1.3 var(--fb);padding:8px 14px 9px 18px;text-align:left}
.toast.bad{box-shadow:inset 4px 0 0 var(--neon),0 6px 18px rgba(0,0,0,.45)}.toast.good{box-shadow:inset 4px 0 0 var(--para),0 6px 18px rgba(0,0,0,.45)}
.toast.moto{box-shadow:inset 4px 0 0 var(--nazar2),0 6px 18px rgba(0,0,0,.45)}
body:not(.touch) #toasts{top:136px;width:min(520px,calc(100vw - 560px))}
#obj{background:rgba(13,14,18,.62);border:0;border-radius:3px;box-shadow:none;font:700 20px/1.3 var(--fb);color:var(--ak);text-shadow:1px 1px 0 #000}
body:not(.touch) #obj{top:86px;max-width:min(720px,calc(100vw - 600px))}
#radio{background:var(--cam);border-radius:3px;box-shadow:inset 4px 0 0 var(--nazar2);padding:6px 14px 7px 18px}
#radio b{font:400 14px var(--fd);color:var(--ak)}#radio small{font:600 13px var(--fb);color:var(--soluk);margin-left:10px}
#help{background:var(--cam);border-radius:3px;box-shadow:inset 4px 0 0 var(--taksi);font:500 16px/1.55 var(--fb)}
#help h3{font:400 20px var(--fd);color:var(--taksi)}
body:not(.touch) #help{left:24px;top:18px;bottom:auto;max-height:calc(100vh - 290px);overflow:auto}
body:not(.touch) #ytchase{left:auto;right:24px;bottom:auto;top:210px;width:300px}
#osm{font-family:var(--fb)}

/* --- paneller: koyu cam, başlık sarı yapıştırma etiket, düğmeler eğik tabela */
#screen{background:rgba(6,7,10,.7)}
.panel{background:var(--cam);border:0;border-radius:0;box-shadow:0 18px 50px rgba(0,0,0,.65),inset 0 3px 0 var(--taksi);padding:20px 24px 22px;
 scrollbar-color:rgba(245,241,232,.3) transparent;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.panel h2{display:inline-block;font:400 28px/1.1 var(--fd);letter-spacing:.01em;color:var(--asfalt);background:var(--taksi);padding:6px 14px 4px;margin:-4px 0 14px;
 transform:rotate(-1.5deg);box-shadow:5px 5px 0 var(--nazar)}
.panel p{font:500 18px/1.5 var(--fb)}
.sub{color:var(--soluk);font:500 16px/1.45 var(--fb)}
.btn{background:var(--taksi);color:var(--asfalt);font:400 15px var(--fd);letter-spacing:.02em;padding:10px 22px 9px;border-radius:0;
 clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);box-shadow:none;transition:transform .12s ease-out,filter .12s,background-color .12s;touch-action:manipulation}
.btn:hover{filter:brightness(1.08)}.btn:active{transform:translateY(1px) scale(.98)}
.btn.dark{background:rgba(245,241,232,.1);color:var(--ak)}
.btn.dark:hover{background:rgba(245,241,232,.2)}
.btn:focus-visible{outline:3px solid var(--nazar2);outline-offset:3px}
.tabs .btn{font-size:13px;padding:8px 16px 7px}
.card{background:rgba(245,241,232,.05);border:0;border-radius:0;box-shadow:inset 0 -2px 0 rgba(245,241,232,.1)}
.card h4{font:400 16px var(--fd)}
.row{border-bottom-color:rgba(245,241,232,.1);font:500 17px var(--fb)}

/* --- başlık ekranı: sahneler yavaşça geçer, menü solda */
#vitrin{position:fixed;inset:0;z-index:8;display:none;overflow:hidden;background:var(--asfalt)}
#vitrin.on{display:block}
#vitrin div{position:absolute;inset:-3%;background:center/cover no-repeat;opacity:0;transition:opacity 1.6s ease}
#vitrin div.on{opacity:1;animation:yakin 14s linear forwards}
@keyframes yakin{from{transform:scale(1) translateX(0)}to{transform:scale(1.07) translateX(-1.5%)}}
#screen.kapak{background:linear-gradient(90deg,rgba(8,9,12,.92) 0%,rgba(8,9,12,.7) 32%,rgba(8,9,12,0) 62%),linear-gradient(0deg,rgba(8,9,12,.6),rgba(8,9,12,0) 40%);
 justify-content:flex-start;align-items:center;z-index:9}
#screen.kapak .panel{background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;text-align:left!important;max-width:min(520px,92vw)!important;
 margin-left:max(5vw,20px);max-height:96vh;overflow:auto;scrollbar-width:none;padding:6px 0;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
#screen.kapak .panel>br{display:none}
#screen.kapak .logo{width:min(540px,86vw,140vh);height:auto;display:block;filter:drop-shadow(0 12px 24px rgba(0,0,0,.6));margin:0 0 4px}
#screen.kapak .sub{color:var(--ak);text-shadow:1px 1px 2px #000;font-size:18px;margin:2px 0 10px!important}
#screen.kapak .btn{margin:0;min-width:250px;text-align:left;font-size:17px!important;padding:12px 24px 11px!important}
#screen.kapak .btn.dark{background:rgba(245,241,232,.16);color:var(--ak);font-size:15px!important}
#screen.kapak .btn.dark:hover{background:var(--ak);color:var(--asfalt)}
#screen.kapak .sub:last-child{font-size:13px;color:var(--soluk);margin-top:10px!important}
@media (orientation:portrait){#screen.kapak{background:linear-gradient(0deg,rgba(8,9,12,.96) 0%,rgba(8,9,12,.86) 48%,rgba(8,9,12,0) 78%);align-items:flex-end}
 #screen.kapak .panel{margin:0 0 4vh 20px;max-width:calc(100vw - 40px)!important}#vitrin div{background-position:68% center}}
@media (max-height:520px){#screen.kapak .logo{width:min(380px,100vh)}#screen.kapak .sub{font-size:15px;margin:0 0 4px!important}
 #screen.kapak .panel{gap:5px}#screen.kapak .btn{padding:8px 20px 7px!important;font-size:14px!important;min-width:200px}#screen.kapak .btn.dark{font-size:13px!important}}
#loading{background:linear-gradient(90deg,rgba(8,9,12,.85),rgba(8,9,12,0) 60%),var(--yuk,none) center/cover var(--asfalt);
 align-items:flex-start;justify-content:flex-end;padding:0 0 9vh 6vw;font:400 34px var(--fd);letter-spacing:.01em;color:var(--taksi);
 -webkit-text-stroke:1.5px var(--asfalt);paint-order:stroke fill;text-shadow:4px 4px 0 var(--nazar);text-align:left}
#loading small{font:600 18px var(--fb);color:var(--ak);-webkit-text-stroke:0;text-shadow:1px 1px 2px #000;letter-spacing:.02em}

/* --- hikâye: diyalog koyu camda, isim sarı etiket, bölüm kartı kamyon harfi */
#dlg{background:var(--cam);border:0;border-radius:0;box-shadow:0 14px 44px rgba(0,0,0,.7),inset 0 3px 0 var(--taksi)}
.dl-face{border-color:var(--taksi);background:var(--asfalt)}
.dl-name{font:400 16px var(--fd);color:var(--asfalt);background:var(--taksi);border:0;box-shadow:4px 4px 0 var(--nazar)}
.dl-name.me{background:var(--nazar);color:var(--ak);box-shadow:4px 4px 0 var(--asfalt)}
.dl-chap{background:var(--asfalt)}
.dl-text{font:500 21px/1.45 var(--fb);color:var(--ak)}
#chap b{font:400 clamp(44px,9vw,104px)/1 var(--fd);letter-spacing:.01em;color:var(--taksi);-webkit-text-stroke:3px var(--asfalt);paint-order:stroke fill;
 text-shadow:6px 6px 0 var(--nazar),8px 8px 0 var(--asfalt)}
#chap span{font:700 16px var(--fb);letter-spacing:.24em;border-top:3px solid var(--taksi)}

/* --- büyük afiş: İŞ TAMAM / İŞ YATTI / ENSELENDİN */
#afis{position:fixed;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;opacity:0;text-align:center}
#afis::before{content:'';position:absolute;left:0;right:0;top:50%;height:min(240px,40vh);transform:translateY(-50%);background:linear-gradient(90deg,transparent,rgba(8,9,12,.82) 18%,rgba(8,9,12,.82) 82%,transparent)}
#afis b{position:relative;font:400 clamp(46px,10vw,124px)/1 var(--fd);letter-spacing:.01em;
 background:linear-gradient(180deg,#fffbe6 0%,#fffbe6 30%,var(--taksi) 52%,var(--turuncu) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
 -webkit-text-stroke:3px var(--asfalt);paint-order:stroke fill;filter:drop-shadow(5px 5px 0 var(--nazar)) drop-shadow(3px 3px 0 var(--asfalt));transform:rotate(-2deg)}
#afis span{position:relative;margin-top:14px;font:800 italic clamp(22px,3vw,34px) var(--fb);color:var(--para);text-shadow:var(--kontur)}
#afis small{position:relative;font:600 18px var(--fb);color:var(--ak);text-shadow:var(--kontur)}
#afis.yatti b,#afis.ense b{background-image:linear-gradient(180deg,#fff0ec 0%,#fff0ec 28%,var(--neon) 55%,#9a0d18 100%)}
#afis.ense b{animation:cakar .45s steps(2) infinite}
@keyframes cakar{50%{filter:drop-shadow(5px 5px 0 var(--neon)) drop-shadow(3px 3px 0 var(--asfalt))}}
#afis.on{animation:afis 2.8s ease-out forwards}
@keyframes afis{0%{opacity:0;transform:scale(1.25)}9%{opacity:1;transform:scale(1)}82%{opacity:1}100%{opacity:0}}
body.solgun canvas{filter:grayscale(.85) contrast(1.05);transition:filter .4s}

/* --- dokunmatik düğmeler: koyu cam daire, sarı birincil */
body.touch .tb{background:rgba(13,14,18,.72);border:0;box-shadow:inset 0 0 0 2px rgba(245,241,232,.35),0 2px 8px rgba(0,0,0,.4);
 color:var(--ak);font:400 11px var(--fd);letter-spacing:0}
body.touch #tbE,body.touch.incar #tbHB{box-shadow:inset 0 0 0 3px var(--taksi),0 3px 10px rgba(0,0,0,.45);font-size:14px}
body.touch.firsat #tbE,body.touch.incar #tbHB.on,body.touch .tb.on,body.tray #tbMore{background:var(--taksi);color:var(--asfalt)}
body.touch #tbF{background:rgba(120,14,20,.85);box-shadow:inset 0 0 0 3px var(--neon)}
body.touch #tbar .tb:not(#tbMore) svg,body.touch #ttray .tb svg,body.touch #tzoom #tbC svg{display:none}
${sim('body.touch #tbP','menu',22)}${sim('body.touch #tbM','map',22)}${sim('body.touch #tbO','chat',22)}
${sim('body.touch #tbR','radio',22)}${sim('body.touch #tbN','saat',22)}${sim('body.touch #tzoom #tbC','cam',18)}
body.touch #tzoom #tbC{font:400 11px var(--fd)}
body.touch .chip{font-size:17px}body.touch #hMoney{font-size:22px}body.touch #hStars{font-size:20px}
body.touch #street b{font-size:16px}
#joyknob{background:rgba(255,198,26,.9);box-shadow:inset 0 0 0 3px rgba(13,14,18,.5),0 2px 8px rgba(0,0,0,.5)}
#joybase{border-color:rgba(245,241,232,.4);background:rgba(13,14,18,.25)}
@media (prefers-reduced-motion:reduce){.btn{transition:none}#vitrin div.on{animation:none}#afis.ense b,#hStars b{animation:none!important}
 #afis.on{animation:afisSakin 2.8s linear forwards}@keyframes afisSakin{0%,85%{opacity:1}100%{opacity:0}}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const $=id=>document.getElementById(id),el=(t,id,html='')=>{const e=document.createElement(t);if(id)e.id=id;e.innerHTML=html;return e;};

// yükleme ekranı: rastgele bir sahne
const ld=$('loading');if(ld)ld.style.setProperty('--yuk',`url(${YUK[(Math.random()*YUK.length)|0]})`);

// nazar halkası mini haritayla aynı açıda döner (drawMini: -π/2 - VROT); K kuzeyi gösterir
const H=el('div','halka','<i>K</i>');H.setAttribute('aria-hidden','true');$('mini').after(H);
let son=NaN;(function don(){const a=-Math.PI/2-(typeof VROT==='number'?VROT:-Math.PI/2);
 if(Math.abs(a-son)>0.002){son=a;H.style.transform=`rotate(${a}rad)`;}
 requestAnimationFrame(don);})();

// başlık ekranı: sahneler 7 saniyede bir yavaşça değişir
const scr=$('screen'),V=el('div','vitrin');V.setAttribute('aria-hidden','true');scr.before(V);
const kat=SAHNE.map(u=>{const d=document.createElement('div');d.dataset.u=u;V.appendChild(d);return d;});
let sira=0,zaman=null,ilk=true;
function sahne(i){kat.forEach((d,j)=>{if(j===i){if(!d.style.backgroundImage)d.style.backgroundImage=`url(${d.dataset.u})`;d.classList.remove('on');
  if(ilk){d.style.transition='none';ilk=false;requestAnimationFrame(()=>requestAnimationFrame(()=>{d.style.transition='';}));} // ilk sahne siyahtan belirmesin
  void d.offsetWidth;d.classList.add('on');}else d.classList.remove('on');});
 const n=kat[(i+1)%kat.length];if(!n.style.backgroundImage)n.style.backgroundImage=`url(${n.dataset.u})`;}
const kapakMi=()=>{const on=typeof MODE!=='undefined'&&MODE==='title'&&scr.classList.contains('on');scr.classList.toggle('kapak',on);V.classList.toggle('on',on);
 if(on&&!zaman){sahne(sira);zaman=setInterval(()=>{sira=(sira+1)%kat.length;sahne(sira);},7000);}
 else if(!on&&zaman){clearInterval(zaman);zaman=null;}};
new MutationObserver(kapakMi).observe(scr,{attributes:true,attributeFilter:['class'],childList:true});kapakMi();

// büyük afiş
const A=el('div','afis');A.setAttribute('role','status');A.setAttribute('aria-live','polite');B.appendChild(A);
let afisT=0;
function afis(baslik,alt,not,tur){clearTimeout(afisT);A.className='';A.innerHTML='';
 A.appendChild(el('b','',baslik));if(alt)A.appendChild(el('span','',alt));if(not)A.appendChild(el('small','',not));
 void A.offsetWidth;A.className='on'+(tur?' '+tur:'');if(tur==='ense')B.classList.add('solgun');
 afisT=setTimeout(()=>{A.className='';B.classList.remove('solgun');},2900);}
const yazi=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// görev sonu: endMission(null) aynı anda gelen bir ödemeyle birlikteyse iş tamamdır
let odeme=null;
if(typeof window.money==='function'){const m0=window.money;window.money=function(v,why){odeme={v,why,t:performance.now()};return m0.apply(this,arguments);};}
if(typeof window.endMission==='function'){const e0=window.endMission;window.endMission=function(msg,cls){const aktif=typeof mission!=='undefined'&&mission&&mission.stage;const r=e0.apply(this,arguments);
 try{if(!msg&&odeme&&odeme.v>0&&performance.now()-odeme.t<600)afis('İŞ TAMAM','+₺'+Math.round(odeme.v).toLocaleString('tr-TR'),odeme.why?yazi(odeme.why):'');
  else if(msg&&cls==='bad'&&aktif&&!/iptal edildi/i.test(msg))afis('İŞ YATTI','',yazi(msg.replace(/^[^\wÇĞİÖŞÜçğıöşü]+/,'')),'yatti');}catch(e){}
 odeme=null;return r;};}
if(typeof window.busted==='function'){const b0=window.busted;window.busted=function(){const r=b0.apply(this,arguments);afis('ENSELENDİN','','','ense');return r;};}
window.AFIS=afis;
})();
