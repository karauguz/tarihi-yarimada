'use strict';
/* Avrasya Tüneli: Boğaz'ın altından Avrupa (Kumkapı–Çatladıkapı, Kennedy Cd.) ile Asya (Haydarpaşa–Söğütlüçeşme) arası, 5,4 km.
   Haritada yeraltı yolu yok (build_map.py tünel yollarını almaz): araçla bir ağza doğru girince gişeden ₺40 düşer,
   kısa bir tünel sahnesi oynar ve araç karşı ağzın çıkış yolunda aynı hızla belirir. Parası yetmeyen gişeden kaçak geçer (1 yıldız).
   Motosiklet giremez (gerçekte de yasak). Ağızların yeri ve yönü OSM'deki "Avrasya Tüneli" yollarının uçlarından alındı.
   Süspansiyon (suspansiyon.js) 12 m'den uzun sıçramayı ışınlanma sayıp gövdeyi kendisi yeniden kurar. */
(function(){
const UCRET=40,SURE=6.5,R_GIR=10,HIZ_MIN=2.5;
// giriş: ağız noktası ve tünelin içine doğru ikinci nokta; çıkış: karşı ağız ve çıkış yolunda bir sonraki nokta
const AGIZ=[
 {id:'avrupa',ad:'Kumkapı',gir:[[41.00217,28.97001],[41.00207,28.97036]],cik:[[41.00514,29.02730],[41.00496,29.02833]],hedef:'Kadıköy · Söğütlüçeşme'},
 {id:'asya',ad:'Söğütlüçeşme',gir:[[41.00565,29.02736],[41.00587,29.02608]],cik:[[41.00248,28.96930],[41.00255,28.96892]],hedef:'Kumkapı · Kennedy Caddesi'}];   // ağzın hemen önü gişe alanı (trafiğe kapalı sayılır): çıkış yolun açık kısmına
Object.assign(PLACES,{
 avrasya_av:{la:41.00235,lo:28.96965,n:'Avrasya Tüneli · Asya yakasına (araçla gir, ₺40)',short:'AVRASYA',col:'#ff9f1a',ic:'🚇',r:8},
 avrasya_as:{la:41.00540,lo:29.02735,n:'Avrasya Tüneli · Avrupa yakasına (araçla gir, ₺40)',short:'AVRASYA',col:'#ff9f1a',ic:'🚇',r:8}});
const T={gec:null,cd:0,sayac:0};
let hazir=false;
function kur(){if(hazir)return;hazir=true;
 for(const a of AGIZ){const g0=P(...a.gir[0]),g1=P(...a.gir[1]),c0=P(...a.cik[0]),c1=P(...a.cik[1]);
  a.gx=g0[0];a.gy=g0[1];a.ga=Math.atan2(g1[1]-g0[1],g1[0]-g0[0]);
  const ca=Math.atan2(c1[1]-c0[1],c1[0]-c0[0]);a.ca=ca;a.cx=c0[0]+Math.cos(ca)*10;a.cy=c0[1]+Math.sin(ca)*10;}
 const st=document.createElement('style');st.textContent=`
#tunel{position:fixed;inset:0;z-index:60;display:none;overflow:hidden;background:radial-gradient(circle at 50% 52%,#3a2a10 0,#120d07 38%,#050403 70%);font-family:Impact,sans-serif;color:#ffd27a;pointer-events:none}
#tunel.on{display:block}
#tunel .h{position:absolute;left:50%;top:52%;width:120vmax;height:120vmax;margin:-60vmax 0 0 -60vmax;border-radius:50%;border:2.2vmax solid rgba(255,190,90,.0);
 box-shadow:inset 0 0 0 .5vmax rgba(255,196,110,.55);animation:tunelH 1.1s linear infinite;opacity:0}
@keyframes tunelH{0%{transform:scale(.04);opacity:0}25%{opacity:.9}100%{transform:scale(1.1);opacity:0}}
#tunel .y{position:absolute;left:0;right:0;bottom:16%;text-align:center;text-shadow:0 2px 10px #000}
#tunel .y b{display:block;font-size:44px;letter-spacing:2px;color:#ffb43a}
#tunel .y span{display:block;margin-top:6px;font:600 15px system-ui,sans-serif;color:#f4e6c8}
#tunel .bar{width:min(420px,70vw);height:6px;margin:14px auto 0;background:rgba(255,255,255,.12);border-radius:3px;overflow:hidden}
#tunel .bar i{display:block;height:100%;width:0;background:#ffb43a}`;
 document.head.appendChild(st);
 const d=document.createElement('div');d.id='tunel';
 d.innerHTML=Array.from({length:9},(_,i)=>`<div class="h" style="animation-delay:${(-i*1.1/9).toFixed(3)}s"></div>`).join('')+
  '<div class="y"><b>AVRASYA TÜNELİ</b><span class="t"></span><div class="bar"><i></i></div></div>';
 document.body.appendChild(d);T.el=d;}

function gir(a){const pc=player.car;
 if(pc.type==='moto'){if(T.cd<=0){toast('Avrasya Tüneli\'ne motosiklet giremez.','bad');T.cd=3;}return;}
 const sp=Math.hypot(pc.vx,pc.vy);
 if(state.money>=UCRET)money(-UCRET,'Avrasya Tüneli geçiş ücreti');
 else crime(1,'Avrasya Tüneli: gişeden kaçak geçiş');
 T.gec={a,t:0,hiz:Math.max(8,Math.min(sp,22))};T.sayac++;
 T.el.querySelector('.t').textContent=`Boğaz'ın altından 5,4 km · ${a.hedef} yönüne`;
 T.el.classList.add('on');try{tone([55,62],SURE*0.8,'sawtooth',0.025);}catch(e){}
 tut();}
// geçiş boyunca araç çıkış ağzında bekletilir; kamera ve fizik oraya yerleşir
function tut(){const g=T.gec,pc=player.car;if(!pc)return;pc.x=g.a.cx;pc.y=g.a.cy;pc.a=g.a.ca;pc.vx=pc.vy=0;if('fw'in pc)pc.fw=0;}
function bitir(){const g=T.gec,pc=player.car;tut();T.gec=null;T.el.classList.remove('on');T.cd=4;
 if(pc){pc.vx=Math.cos(g.a.ca)*g.hiz;pc.vy=Math.sin(g.a.ca)*g.hiz;}
 toast('Avrasya Tüneli · '+g.a.hedef);}

HOOK.tick.push(dt=>{kur();T.cd=Math.max(0,T.cd-dt);
 if(T.gec){if(!player.car){T.gec=null;T.el.classList.remove('on');return;}
  T.gec.t+=dt;T.el.querySelector('.bar i').style.width=Math.min(100,T.gec.t/SURE*100)+'%';tut();if(T.gec.t>=SURE)bitir();return;}
 const pc=player.car;if(!pc||T.cd>0||MODE!=='world')return;
 const sp=Math.hypot(pc.vx,pc.vy);if(sp<HIZ_MIN)return;
 const ya=Math.atan2(pc.vy,pc.vx);
 for(const a of AGIZ){if(Math.hypot(pc.x-a.gx,pc.y-a.gy)>R_GIR)continue;
  if(Math.cos(ya-a.ga)<0.5)continue;gir(a);break;}});

window.TUNEL={AGIZ,T,gir:i=>{kur();if(player.car)gir(AGIZ[i]);},gecis:()=>!!T.gec};
})();
