'use strict';
// =============================================================== keskin nişancı tüfeği: dürbün ve 3B isabet
// Silah silahlar.js'te (TUR.sniper, 5 tuşu, "ŞAHİN .338", sürgülü, marka yok). Bu dosya:
//  · Dürbün: fare sağ tuşu basılıyken 8× yakınlaştırır. Kamera oyuncunun gözüne geçer, görüş açısı daralır,
//    ekrana dürbün katmanı (siyah gövde, artı, mil noktaları, 8× ve mesafe okuması) gelir, fare hassasiyeti düşer.
//    Sağ tuş bırakılınca kamera, açı ve hassasiyet anında normale döner.
//  · İsabet: atış kameradan nişangâha giden 3B ışınla hesaplanır. Bina ve araç silahlar.js'in ışınından, insan dikey eksenine
//    en yakın geçişten bulunur; geçiş yüksekliği 1,5 m üstündeyse kafadan. Dürbünsüz atış savruktur.
//  · İnsana isabette mermi kamerası agircekim.js'te (AGIR.mermi).
// Dokunmatikte dürbün yok: tüfek öteki silahlar gibi önündeki hedefe kilitlenir.
(()=>{
const K={durbun:0,on:0,mesafe:0};
const BAZ=55,ZUM=8,FOVZ=2*Math.atan(Math.tan(BAZ/2*Math.PI/180)/ZUM)*180/Math.PI;   // 8×: 55° → ≈7,5°
const azHareket=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const elde=()=>!!(window.SILAH&&SILAH.aktif()&&SILAH.S.elde==='sniper');
const sahnede=()=>!!(window.AGIR&&AGIR.sahnede&&AGIR.sahnede());
const durbunde=()=>!!(K.durbun&&elde()&&!isTouch&&typeof V3==='function'&&V3()&&!sahnede());

// ------------------------------------------------------------ katman
const kok=document.createElement('div');kok.id='durbun';kok.setAttribute('aria-hidden','true');
kok.innerHTML='<div class="db-lens"><i class="db-y"></i><i class="db-d"></i><i class="db-kal db-s"></i><i class="db-kal db-sg"></i><i class="db-kal db-a"></i>'+
 '<b class="db-mil"></b><span class="db-zum">8×</span><span class="db-m"><em>—</em> m</span></div>';
document.body.appendChild(kok);
const mEl=kok.querySelector('.db-m em');
const st=document.createElement('style');st.textContent=`
#durbun{--r:min(45vw,45vh);--gov:#030304;--cizgi:#060607;--isik:#ffc61a;position:fixed;inset:0;pointer-events:none;z-index:60;opacity:0;visibility:hidden;transition:opacity 80ms ease-in,visibility 0s 80ms;
 background:radial-gradient(circle at 50% 50%,transparent calc(var(--r) - 1px),var(--gov) var(--r))}
body.durbunde #durbun{opacity:1;visibility:visible;transition:opacity 120ms ease-out}
/* dürbündeyken lensin içine düşen arayüz kartları gizlenir; gerisini siyah gövde örter */
body.durbunde #obj,body.durbunde #card,body.durbunde #help,body.durbunde #silahHud{visibility:hidden}
body.durbunde.sinema #durbun,body.kafasahne #durbun,body.mermisahne #durbun{opacity:0;visibility:hidden}
#durbun .db-lens{position:absolute;left:50%;top:50%;width:calc(var(--r)*2);height:calc(var(--r)*2);transform:translate(-50%,-50%);border-radius:50%;
 box-shadow:inset 0 0 calc(var(--r)*.16) calc(var(--r)*.05) rgba(0,0,0,.9),inset 0 0 0 2px #000;
 background:radial-gradient(circle at 34% 28%,rgba(170,220,255,.07),transparent 38%),radial-gradient(circle at 50% 50%,transparent 62%,rgba(6,22,34,.35) 100%)}
#durbun .db-lens i{position:absolute;background:var(--cizgi);display:block}
#durbun .db-y{left:0;right:0;top:50%;height:1.5px;margin-top:-.75px}
#durbun .db-d{top:0;bottom:0;left:50%;width:1.5px;margin-left:-.75px}
/* çift kalınlıklı artı: dış kollar kalın, merkeze yaklaşınca incelir */
#durbun .db-kal.db-s,#durbun .db-kal.db-sg{top:50%;width:calc(var(--r)*.6);height:5px;margin-top:-2.5px}
#durbun .db-kal.db-s{left:0}#durbun .db-kal.db-sg{right:0}
#durbun .db-kal.db-a{left:50%;bottom:0;height:calc(var(--r)*.6);width:5px;margin-left:-2.5px}
/* mil noktaları: yatay ve dikey çizgide merkezden eşit aralıklı */
#durbun .db-mil{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:var(--cizgi);
 box-shadow:calc(var(--r)*.08) 0 var(--cizgi),calc(var(--r)*.16) 0 var(--cizgi),calc(var(--r)*.24) 0 var(--cizgi),calc(var(--r)*-.08) 0 var(--cizgi),calc(var(--r)*-.16) 0 var(--cizgi),calc(var(--r)*-.24) 0 var(--cizgi),
  0 calc(var(--r)*.08) var(--cizgi),0 calc(var(--r)*.16) var(--cizgi),0 calc(var(--r)*.24) var(--cizgi),0 calc(var(--r)*-.08) var(--cizgi),0 calc(var(--r)*-.16) var(--cizgi)}
/* camın içine kazınmış okumalar: taksi sarısı, ince siyah kenar */
#durbun .db-zum,#durbun .db-m{position:absolute;color:var(--isik);text-shadow:0 0 2px #000,1px 1px 0 #000;letter-spacing:.06em}
#durbun .db-zum{left:calc(var(--r)*1.12);top:calc(var(--r)*.56);font:400 clamp(13px,1.5vw,17px)/1 var(--fd,Impact),Impact,sans-serif}
#durbun .db-m{left:calc(var(--r)*1.12);top:calc(var(--r)*1.1);font:700 clamp(14px,1.6vw,19px)/1 var(--fb,'Barlow Condensed'),'Arial Narrow',sans-serif;font-variant-numeric:tabular-nums}
#durbun .db-m em{font-style:normal}
@media (prefers-reduced-motion:reduce){#durbun,body.durbunde #durbun{transition:none}}`;
document.head.appendChild(st);

// ------------------------------------------------------------ girdi: sağ tuş basılıyken dürbün
// pointerdown yalnız ilk basılan tuşta gelir; dürbün açıkken sol tık ateşi de mousedown'dan alınır
addEventListener('mousedown',e=>{
 if(e.button===2&&elde()&&!isTouch&&V3()){K.durbun=1;tone([1400,900],0.05,'sine',0.025);}
 else if(e.button===0&&K.durbun&&elde()&&(e.buttons&2)){SILAH.S.ates=true;SILAH.S.tetik=true;}},true);
addEventListener('mouseup',e=>{if(e.button===2)K.durbun=0;else if(e.button===0&&K.durbun)SILAH.S.ates=false;});
addEventListener('blur',()=>{K.durbun=0;});

HOOK.tick.push(()=>{
 if(K.durbun&&!elde())K.durbun=0;   // silah değişti, araca binildi…
 const d=durbunde();if(window.FARE)FARE.hassas=d?0.16:1;
 if(d!==!!K.on){K.on=d;document.body.classList.toggle('durbunde',d);}
 if(d){const S=SILAH.S,gz=hAt(player.x,player.y)+1.62,m=Math.hypot(S.ax-player.x,S.ay-player.y,S.az!=null?S.az-gz:0);
  const r=Math.round(m);if(r!==K.mesafe){K.mesafe=r;mEl.textContent=r>=149?'—':String(r);   /* nişan ışını 150 m'de biter: bir şeye değmediyse mesafe yok */}}});

// ------------------------------------------------------------ kamera: gözden, dar açı, hafif nefes salınımı
const eskiKam=window.camera3;
window.camera3=function(dt){const r=eskiKam(dt),cam=R3&&R3.camera;if(!cam)return r;
 if(!durbunde()){if(K.kamOn){K.kamOn=0;cam.fov=62-cam3.aK*7;cam.updateProjectionMatrix();}return r;}
 K.kamOn=1;const t=performance.now()/1000,sal=azHareket?0:1;
 const yaw=cam3.yaw+cam3.uYaw+Math.sin(t*0.9)*0.0011*sal,ap=clamp(0.03+cam3.mP*0.8,-0.5,0.62)+Math.sin(t*1.3)*0.0008*sal,ca=Math.cos(ap),sa=Math.sin(ap),fx=Math.cos(yaw),fy=Math.sin(yaw);
 const gz=hAt(player.x,player.y)+Math.max(0,player.jz||0)+1.62,ex=player.x+fx*0.32,ey=player.y+fy*0.32;   // gözün biraz önü: kafa ve kollar görünmesin
 cam.position.set(ex,gz,ey);cam.lookAt(ex+fx*ca*60,gz-sa*60,ey+fy*ca*60);
 if(cam.fov!==FOVZ){cam.fov=FOVZ;cam.updateProjectionMatrix();}
 return r;};
// dürbündeyken oyuncunun kendi modeli çizilmesin (sync3 görünürlüğü her karede yeniden yazar; çizimin hemen önünde gizle)
let sarildi=false;
HOOK.sync3.push(()=>{if(sarildi||!R3||!R3.renderer)return;sarildi=true;const ren=R3.renderer,eski=ren.render.bind(ren);
 ren.render=function(sc,cam){const p=R3.player,gizle=p&&cam===R3.camera&&K.kamOn&&p.visible;if(gizle)p.visible=false;const r=eski(sc,cam);if(gizle)p.visible=true;return r;};});

// ------------------------------------------------------------ 3B ışın
const RC=new THREE.Raycaster(),V2=new THREE.Vector2(),_d=new THREE.Vector3();
// dönüş: silahlar.js isin() gibi {t,ped,car,x,y} ve ek olarak z (isabet yüksekliği), boy (yerden), kafa; imleç yoksa null
function isin(menzil,yuruyor){if(isTouch||!V3()||!R3||!R3.camera)return null;const S=SILAH.S,mx=S.mx>=0?S.mx:W/2,my=S.my>=0?S.my:H/2;
 V2.set(mx/W*2-1,-(my/H)*2+1);RC.setFromCamera(V2,R3.camera);const o=RC.ray.origin,d=_d.copy(RC.ray.direction);
 const sap=durbunde()?(yuruyor?0.006:0.0004):(yuruyor?0.1:0.06);   // dürbünsüz atış savruk
 if(sap){d.x+=(rnd()*2-1)*sap;d.y+=(rnd()*2-1)*sap*0.7;d.z+=(rnd()*2-1)*sap;d.normalize();}
 const hl=Math.hypot(d.x,d.z)||1e-6;
 // bina ve araç (yatay); yer
 const b=SILAH.isin(o.x,o.z,Math.atan2(d.z,d.x),menzil*hl,'oyuncu',true);let u=b.t/hl,car=b.car;
 for(let s=0.5;s<u;s+=s<30?0.5:1.5){if(o.y+d.y*s<=hAt(o.x+d.x*s,o.z+d.z*s)){u=s;car=null;break;}}
 // insanlar: ışının dikey eksene en yakın geçtiği yer; oyuncunun arkasındakiler sayılmaz (omuz kamerası arkada)
 const fx=Math.cos(player.a),fy=Math.sin(player.a);let ped=null,boy=0;
 for(const p of peds){if(p.olu||p.cocuk||p.oyuncu)continue;if((p.x-player.x)*fx+(p.y-player.y)*fy<0.3)continue;
  const dx=p.x-o.x,dz=p.y-o.z,t=(dx*d.x+dz*d.z)/(hl*hl);if(t<0.3||t>=u)continue;
  const yan=Math.hypot(o.x+d.x*t-p.x,o.z+d.z*t-p.y),h=o.y+d.y*t-hAt(p.x,p.y);
  if(p.down>0?(yan<0.75&&h>-0.2&&h<0.55):(h>0&&h<1.82&&yan<(h>1.5?0.17:0.3))){u=t;ped=p;boy=h;car=null;}}
 return{t:u*hl,ped,car,x:o.x+d.x*u,y:o.z+d.z*u,z:o.y+d.y*u,boy,kafa:!!ped&&!(ped.down>0)&&boy>1.5};}

// atış sonrası: dürbün geri teper, sürgü sesi
function atildi(){if(durbunde())cam3.mP=clamp(cam3.mP-0.035,-0.45,0.75);
 setTimeout(()=>{tone([1300,720],0.05,'square',0.03);noise(0.03,0.05);},380);setTimeout(()=>{tone([680,1150],0.05,'square',0.03);noise(0.03,0.05);},640);}

window.KESKIN={K,durbunde,isin,atildi,FOVZ};
})();
