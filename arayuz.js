'use strict';
// =============================================================== arayüz kiti: "emaye plaka"
// İstanbul'un lacivert emaye sokak tabelaları: koyu lacivert zemin, içte ince kemik beyazı çizgi, köşede perçin.
// Paneller, HUD çipleri, sokak adı ve diyalog bu dili konuşur; haritadaki levhalar da (levhalar.js) aynı aileden.
// Görseller assets/ui/ altında (Higgsfield · GPT Image 2.6 ile üretildi, bkz. docs/arayuz-kiti.md).
// index.html, mmo.js, online.js ve mobil.js'den sonra yüklenir; yalnız görünüşe dokunur.
(()=>{
const B=document.body,U='assets/ui/';
// yazı: Big Shoulders Display (tabela grotesk'i, dar ve ağır) + Barlow (okunaklı gövde); ikisi de Türkçe karakterli
const f=document.createElement('link');f.rel='stylesheet';
f.href='https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=Big+Shoulders+Display:wght@700;800;900&display=swap';
document.head.appendChild(f);
// simge sayfası: 4×4, sıra soldan sağa (bkz. assets/ui/simgeler.png)
const SIM={menu:0,map:1,chat:2,radio:3,cam:4,saat:5,car:6,fist:7,run:8,wheel:9,lira:10,heart:11,star:12,bag:13,garage:14,gorev:15};
const sim=(sel,k,px=20)=>{const i=SIM[k];return `${sel}::before{content:'';flex:none;width:${px}px;height:${px}px;background:currentColor;
 -webkit-mask:url(${U}simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100/3}%/400% 400% no-repeat;mask:url(${U}simgeler.png) ${(i%4)*100/3}% ${((i/4)|0)*100/3}%/400% 400% no-repeat}`;};
const css=`
:root{--lac:#142a4c;--lac2:#0e1f3a;--gece:#0c1319;--sari:#ffd84a;--kemik:#f2ecdf;--turkuaz:#22a39b;--nar:#d2402f;--pirinc:#c9a24a;
 --fd:'Big Shoulders Display',Impact,'Arial Black',sans-serif;--fb:'Barlow','Trebuchet MS',Verdana,sans-serif;
 --plaka:inset 0 0 0 2px var(--lac),inset 0 0 0 3.5px rgba(242,236,223,.78);--golge:0 3px 10px rgba(0,0,0,.45)}
html,body{font-family:var(--fb);color:var(--kemik)}

/* --- emaye çipler (saat, para, can, aranma) */
.chip{background:var(--lac);box-shadow:var(--plaka),var(--golge);border-radius:6px;padding:5px 11px 5px 9px;font:800 17px var(--fd);letter-spacing:.06em;text-shadow:none;
 display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
.chip:empty{display:none}
.chip b{color:var(--sari);font-weight:800}
#hStars{color:rgba(242,236,223,.35)}#hStars b{color:var(--sari)}
${sim('#hClock','saat',15)}${sim('#hMoney','lira',15)}${sim('#hHp','heart',15)}${sim('#hDisc','map',15)}
#hMoney::before{background:var(--sari)}#hHp::before{background:#ff6b5a}

/* --- sokak adı: gerçek İstanbul sokak tabelası */
#street{background:var(--lac);border:0;border-radius:6px;box-shadow:var(--plaka),var(--golge);padding:5px 12px 6px}
#street b{font:800 21px var(--fd);letter-spacing:.04em;color:var(--kemik);text-shadow:none}
#street span{font:700 11px var(--fb);letter-spacing:.14em;color:var(--sari)}

/* --- bildirimler, görev şeridi, yer kartı */
.toast{background:rgba(20,42,76,.95);color:var(--kemik);border-left:5px solid var(--sari);border-radius:6px;box-shadow:var(--golge);font:600 15px var(--fb)}
.toast.bad{border-color:var(--nar)}.toast.good{border-color:var(--turkuaz)}.toast.moto{border-color:#41d0e8}
#obj{background:rgba(20,42,76,.94);border:0;box-shadow:inset 0 0 0 2px var(--sari),var(--golge);border-radius:6px;font:600 15px var(--fb)}
#card{background:rgba(20,42,76,.92);border-left:5px solid var(--sari);border-radius:6px;box-shadow:var(--golge)}
#card b{font:800 22px var(--fd);letter-spacing:.04em;color:var(--sari)}
#card span{font:500 14px/1.45 var(--fb);color:var(--kemik)}
#zone{font:900 40px var(--fd);letter-spacing:.06em;color:var(--kemik);text-shadow:0 2px 0 var(--lac),0 0 18px rgba(12,19,25,.85)}
#status{font:800 22px var(--fd);letter-spacing:.05em;text-shadow:0 2px 0 rgba(0,0,0,.7)}
#status small{font:600 13px var(--fb)}
#radio{background:var(--lac);box-shadow:var(--plaka);color:var(--sari);font:700 13px var(--fb)}
#help{background:rgba(20,42,76,.93);border-radius:8px;box-shadow:var(--plaka),var(--golge);font-family:var(--fb)}
#help h3{font:900 22px var(--fd);letter-spacing:.06em;color:var(--sari)}
#osm{font-family:var(--fb)}

/* --- paneller: emaye plaka, 9 dilim */
#screen{background:rgba(8,14,26,.74)}
.panel{background:none;border:22px solid transparent;border-image:url(${U}plaka.png) 30 fill / 22px stretch;border-radius:0;padding:6px 12px;box-shadow:none;
 filter:drop-shadow(0 12px 28px rgba(0,0,0,.6));scrollbar-color:rgba(242,236,223,.35) transparent}
.panel h2{font:900 34px var(--fd);letter-spacing:.06em;color:var(--kemik);padding-bottom:12px;margin-bottom:12px;
 background:url(${U}cini_serit.jpg) left bottom/auto 7px repeat-x}
.panel p{font-family:var(--fb)}
.sub{color:#b6c2d4;font-family:var(--fb)}
.btn{background:var(--sari);color:var(--lac);font:800 17px var(--fd);letter-spacing:.07em;padding:9px 18px 8px;border-radius:6px;
 box-shadow:inset 0 -3px 0 rgba(0,0,0,.2);transition:transform .12s ease-out,filter .12s;touch-action:manipulation}
.btn:hover{filter:brightness(1.06)}.btn:active{transform:translateY(1px) scale(.98)}
.btn.dark{background:transparent;color:var(--kemik);box-shadow:inset 0 0 0 2px rgba(242,236,223,.4)}
.btn.dark:hover{box-shadow:inset 0 0 0 2px var(--kemik)}
.btn:focus-visible{outline:3px solid var(--turkuaz);outline-offset:2px}
.card{background:rgba(8,18,36,.5);border:1px solid rgba(242,236,223,.14);border-radius:6px}
.card h4{font:800 19px var(--fd);letter-spacing:.04em}
.row{border-bottom-color:rgba(242,236,223,.12);font-family:var(--fb)}
.tabs .btn{font-size:15px}

/* --- başlık ekranı: kapak resmi üstünde emaye logo */
#screen.kapak{background:linear-gradient(180deg,rgba(12,19,25,0) 40%,rgba(12,19,25,.78) 100%),url(${U}kapak.jpg) center 70%/cover}
#screen.kapak .panel{border:0;border-image:none;filter:none;background:none;overflow:visible;padding:0;display:flex;flex-direction:column;align-items:center;margin-top:-6vh}
#screen.kapak .logo{width:min(440px,62vw,52vh);height:auto;display:block;filter:drop-shadow(0 14px 30px rgba(10,16,32,.55));margin-bottom:6px}
#screen.kapak .sub{color:var(--kemik);text-shadow:0 1px 3px rgba(0,0,0,.8);max-width:520px;font-size:15px}
#screen.kapak .btn{box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),0 6px 18px rgba(0,0,0,.35)}
#screen.kapak .btn.dark{background:rgba(20,42,76,.82);box-shadow:var(--plaka)}
#loading{background:linear-gradient(180deg,rgba(12,19,25,.25),rgba(12,19,25,.85)),url(${U}kapak.jpg) center 70%/cover var(--gece);
 font:900 32px var(--fd);letter-spacing:.08em;color:var(--kemik);text-shadow:0 2px 8px rgba(0,0,0,.7)}
#loading small{font:600 14px var(--fb);color:var(--kemik);letter-spacing:.02em}

/* --- hikâye: diyalog emaye plakada, bölüm kartı tabela harfiyle */
#dlg{background:var(--lac);border:0;box-shadow:var(--plaka),0 12px 44px rgba(0,0,0,.75)}
.dl-face{border-color:var(--sari);background:var(--lac2)}
.dl-name{font:800 19px var(--fd);letter-spacing:.06em;color:var(--lac);border-color:var(--lac)}
.dl-name.me{background:var(--lac);color:var(--sari);border-color:var(--sari)}
.dl-chap{background:var(--lac)}
.dl-text{font:500 18px/1.55 var(--fb);color:var(--kemik)}
#chap b{font:900 clamp(48px,10vw,108px) var(--fd);letter-spacing:.05em;color:var(--kemik);text-shadow:0 4px 0 var(--lac),0 0 30px rgba(0,0,0,.6)}
#chap span{font:700 14px var(--fb);border-top:0;padding-top:12px;background:url(${U}cini_serit.jpg) center top/auto 6px repeat-x}

/* --- mini harita: pirinç pusula halkası (harita ile birlikte döner) */
#mini{border:0;box-shadow:none;width:150px;height:150px;top:38px;right:38px}
#pusula{position:fixed;z-index:3;top:12px;right:12px;width:202px;height:202px;pointer-events:none;background:url(${U}pusula.png) center/contain no-repeat;
 filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));will-change:transform}
body.touch #mini{width:112px;height:112px;top:calc(26px + var(--st,0px));right:calc(26px + var(--sr,0px))}
body.touch #pusula{width:150px;height:150px;top:calc(7px + var(--st,0px));right:calc(7px + var(--sr,0px))}
body.touch #tbar,body.touch #ttray{right:calc(164px + var(--sr,0px))}
body.touch #tzoom{top:calc(164px + var(--st,0px))}
body.touch #toasts{right:calc(172px + var(--sr,0px))}
@media (orientation:portrait){body.touch #tbar{top:calc(176px + var(--st,0px));right:calc(8px + var(--sr,0px))}body.touch #ttray{right:calc(60px + var(--sr,0px))}
 body.touch #tzoom{top:calc(388px + var(--st,0px))}body.touch #toasts{right:calc(64px + var(--sr,0px))}}
body.fight #pusula,body.cine #pusula{display:none}

/* --- dokunmatik düğmeler: emaye daire, kit simgeleri */
body.touch .tb{background:rgba(20,42,76,.78);border:0;box-shadow:inset 0 0 0 2px rgba(20,42,76,.9),inset 0 0 0 3.5px rgba(242,236,223,.55),0 2px 8px rgba(0,0,0,.4);
 color:var(--kemik);font:800 14px var(--fd);letter-spacing:.06em}
body.touch #tbE,body.touch.incar #tbHB{box-shadow:inset 0 0 0 3px var(--sari),0 3px 10px rgba(0,0,0,.45);font-size:18px}
body.touch.firsat #tbE,body.touch.incar #tbHB.on,body.touch .tb.on,body.tray #tbMore{background:var(--sari);color:var(--lac)}
body.touch #tbF{background:rgba(110,24,16,.85);box-shadow:inset 0 0 0 3px var(--nar)}
body.touch #tbar .tb svg,body.touch #ttray .tb svg,body.touch #tzoom #tbC svg{display:none}
${sim('body.touch #tbP','menu',22)}${sim('body.touch #tbM','map',22)}${sim('body.touch #tbO','chat',22)}
${sim('body.touch #tbR','radio',22)}${sim('body.touch #tbN','saat',22)}${sim('body.touch #tzoom #tbC','cam',18)}
body.touch #tzoom #tbC{font:800 13px var(--fd)}
#joyknob{background:rgba(255,216,74,.85);box-shadow:inset 0 0 0 3px rgba(20,42,76,.6),0 2px 8px rgba(0,0,0,.5)}
#joybase{border-color:rgba(242,236,223,.45);background:rgba(20,42,76,.25)}
@media (prefers-reduced-motion:reduce){.btn{transition:none}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

// pusula halkası mini haritayla aynı açıda döner (drawMini: -π/2 - VROT)
const P=document.createElement('div');P.id='pusula';P.setAttribute('aria-hidden','true');
const mini=document.getElementById('mini');mini.after(P);
let son=NaN;(function don(){const a=-Math.PI/2-(typeof VROT==='number'?VROT:-Math.PI/2);
 if(Math.abs(a-son)>0.002){son=a;P.style.transform=`rotate(${a}rad)`;}
 requestAnimationFrame(don);})();

// başlık ekranı: kapak resmi
const scr=document.getElementById('screen');
const kapakMi=()=>scr.classList.toggle('kapak',typeof MODE!=='undefined'&&MODE==='title'&&scr.classList.contains('on'));
new MutationObserver(kapakMi).observe(scr,{attributes:true,attributeFilter:['class'],childList:true});kapakMi();
})();
