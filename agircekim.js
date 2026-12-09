// Ağır çekim. Elinde tabanca ya da M16 varken zıplarsan oyun havadayken yavaşlar (zaman ≈0,3), yere inince toparlanır.
// Bu sırada senin atış hızın görece hızlı kalır. Görüntü soğuk, renkleri çekik ve köşeleri karanlık olur.
// Düşüş: yere yığılan her insan (vurulan, yumruklanan, ezilen) birden yatmaz, ayaklarının üstünden devrilir. Ağır çekimde bu devrilme
// de yavaştır. Vurduğun kişi senden uzağa, sırtüstü düşer.
// Kafadan vuruş: fareyle nişan alıyorsan mermi başı bulduğunda (dokunmatikte ağır çekimdeyken şans eseri) kısa bir sahne girer:
// zaman neredeyse durur, kamera kurbanın başının yanına keser ve döner, kan havada asılı kalır, sinema bantları iner (≈1,6 sn).
// Sahneler arasında birkaç saniye beklenir. 3D görünümde çalışır.
(()=>{
const A={zk:1,hava:0,havaT:0,kafa:null,kafaCool:0,olu:new WeakSet()};
const KAN=[],SURE=1.6;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const silahta=()=>!!(window.SILAH&&SILAH.aktif()&&(SILAH.S.elde==='tabanca'||SILAH.S.elde==='m16'));
const sinemada=()=>!!document.body.classList.contains('sinema');

// ------------------------------------------------------------ arayüz: vinyet, bantlar
const kok=document.createElement('div');kok.id='agir';kok.setAttribute('aria-hidden','true');
kok.innerHTML='<div class="ag-vin"></div><div class="ag-bant ag-ust"></div><div class="ag-bant ag-alt"><span>KAFADAN</span></div>';
document.body.appendChild(kok);
const st=document.createElement('style');st.textContent=`
#agir{position:fixed;inset:0;pointer-events:none;z-index:45}
#agir .ag-vin{position:absolute;inset:0;opacity:0;transition:opacity .25s ease-out;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 52%,rgba(6,14,30,.62) 100%)}
body.agir #agir .ag-vin{opacity:1}
body.kafasahne #agir .ag-vin{background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 45%,rgba(40,0,0,.6) 100%)}
#agir .ag-bant{position:absolute;left:0;right:0;height:max(44px,10vh);background:#030304;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
#agir .ag-ust{top:0;transform:translateY(-101%)}#agir .ag-alt{bottom:0;transform:translateY(101%);display:flex;align-items:center;justify-content:center}
#agir .ag-alt span{font:800 clamp(13px,1.6vw,18px)/1 "Trebuchet MS",sans-serif;letter-spacing:.55em;color:#e8e2d4;opacity:.85;padding-left:.55em}
body.kafasahne #agir .ag-bant{transform:none}
@media (prefers-reduced-motion:reduce){#agir .ag-vin,#agir .ag-bant{transition:none}}`;
document.head.appendChild(st);
function gorunum(){const c=R3&&R3.renderer&&R3.renderer.domElement;if(!c)return;
 const f=A.kafa?'saturate(.35) contrast(1.18) brightness(.95)':A.zk<0.95?'saturate(.55) contrast(1.1) hue-rotate(-8deg)':'';
 if(c.style.filter!==f){c.style.transition='filter .25s ease-out';c.style.filter=f;}
 document.body.classList.toggle('agir',A.zk<0.95||!!A.kafa);document.body.classList.toggle('kafasahne',!!A.kafa);}

// ------------------------------------------------------------ zaman: update'e giden adım ölçeklenir
const eskiUpdate=window.update;
window.update=function(dt){const g=dt;
 if(A.kafa){A.kafa.t+=g;if(A.kafa.t>=SURE||MODE!=='world'||!A.kafa.p||!peds.includes(A.kafa.p)){A.kafa=null;tone([300,620],0.25,'sine',0.04);}}
 A.kafaCool-=g;
 if(A.hava){A.havaT+=g;const U=window.ULASIM&&ULASIM.U;const indi=!U||(U.jv===0&&!(player.jz>0.3));if(indi||A.havaT>5||player.car||MODE!=='world'||!silahta()){A.hava=0;if(indi)tone([160,320],0.22,'sine',0.05);}}
 const hedef=A.kafa?0.1:A.hava?0.3:1;A.zk+=(hedef-A.zk)*Math.min(1,g*(hedef<A.zk?12:6));if(Math.abs(A.zk-1)<0.01)A.zk=1;
 // ağır çekimde senin silahın görece hızlı kalır
 if(A.zk<0.99&&window.SILAH){const S=SILAH.S;S.cool=Math.max(0,S.cool-g*0.7);if(S.dol>0)S.dol=Math.max(0,S.dol-g*0.5);}
 const r=eskiUpdate(dt*A.zk);
 // zıplama başladı mı
 const U=window.ULASIM&&ULASIM.U;
 if(!A.hava&&U&&U.jv>2&&silahta()&&!sinemada()&&V3()){A.hava=1;A.havaT=0;tone([200,95],0.45,'sine',0.09);noise(0.35,0.04);}
 gorunum();return r;};

// ------------------------------------------------------------ düşüş ve kafadan vuruş (oyun zamanında)
const _r=typeof THREE!=='undefined'?new THREE.Raycaster():null,_v2=typeof THREE!=='undefined'?new THREE.Vector2():null;
// fare ışını kurbanın dikey ekseninden hangi yükseklikte geçiyor (yerden metre); ıska ise null
function isabetBoyu(p){if(!V3()||!R3||!R3.camera||isTouch)return null;const S=SILAH.S;if(!(S.mx>=0))return null;
 _v2.set(S.mx/W*2-1,-(S.my/H)*2+1);_r.setFromCamera(_v2,R3.camera);const o=_r.ray.origin,d=_r.ray.direction,h2=d.x*d.x+d.z*d.z;if(h2<1e-6)return null;
 const t=((p.x-o.x)*d.x+(p.y-o.z)*d.z)/h2;if(t<0)return null;const yx=o.x+d.x*t-p.x,yz=o.z+d.z*t-p.y;if(Math.hypot(yx,yz)>0.6)return null;
 return o.y+d.y*t-hAt(p.x,p.y);}
function kanSac(x,y,z,a,n){if(!R3||!R3.scene)return;
 for(let i=0;i<n;i++){let m=KAN.find(k=>!k.on);if(!m){if(KAN.length>90)break;const me=new THREE.Mesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0x4a0204}));R3.scene.add(me);m={me};KAN.push(m);}
  const s=Math.random()<0.15?0.022:0.006+Math.random()*0.011,sp=1.5+Math.random()*5,b=a+(Math.random()-0.5)*0.9;
  Object.assign(m,{on:1,t:0.9+Math.random()*0.6,x,y,z,vx:Math.cos(b)*sp,vy:Math.sin(b)*sp,vz:Math.random()*2.2-0.3});
  if(m.me.parent!==R3.scene)R3.scene.add(m.me);m.me.scale.setScalar(s);m.me.visible=true;m.me.position.set(x,z,y);}}
function kafadan(p){const a=Math.atan2(p.y-player.y,p.x-player.x),gy=hAt(p.x,p.y);
 p.kafa=1;kanSac(p.x,p.y,gy+1.6,a,40);noise(0.14,0.4);tone([70,38],0.6,'sine',0.16);tone([1760],1.2,'sine',0.012);
 if(A.kafaCool>0||sinemada()||!V3())return;A.kafaCool=6;
 // kamera kurbanın hangi yanına geçecek: duvarın içine düşmesin
 let taraf=Math.random()<0.5?1:-1;for(const s of[taraf,-taraf]){const ang=a+s*(Math.PI/2+0.4);if(walk(p.x+Math.cos(ang)*2,p.y+Math.sin(ang)*2)){taraf=s;break;}}
 A.kafa={p,t:0,a,taraf};}

HOOK.tick.push(dt=>{
 for(const p of peds){const d=p.down>0;
  if(d&&!p._dw){p.dus=0;
   // senin kurşununla mı öldü
   if(p.olu&&!A.olu.has(p)&&window.SILAH&&SILAH.S.olum>0.3&&!player.car&&(SILAH.S.elde==='tabanca'||SILAH.S.elde==='m16')){
    A.olu.add(p);p.a=Math.atan2(p.y-player.y,p.x-player.x)+Math.PI;   // sırtüstü, senden uzağa
    const h=isabetBoyu(p);if(h!=null?h>1.42&&h<2.05:(isTouch||!(SILAH.S.mx>=0))&&A.hava&&Math.random()<0.35)kafadan(p);}}
  p._dw=d;
  if(d&&p.dus!=null&&p.dus<1)p.dus=Math.min(1,p.dus+dt/(p.kafa?0.5:0.7));}
 for(const m of KAN){if(!m.on)continue;m.t-=dt;m.vz-=9.8*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;const g=hAt(m.x,m.y);
  if(m.z<g+0.02){m.z=g+0.02;m.vx*=0.2;m.vy*=0.2;m.vz=0;}if(m.t<=0){m.on=0;m.me.visible=false;continue;}m.me.position.set(m.x,m.z,m.y);}});

// devrilme: ayakların üstünden, gittikçe hızlanarak (yerçekimi gibi)
const eskiPoz=window.poseHuman;
window.poseHuman=function(o,p){eskiPoz(o,p);if(p===player||!(p.down>0)||p.dus==null||p.dus>=1)return;
 const k=Math.pow(p.dus,1.8);o.rotation.set(0,-p.a,Math.PI/2*k);o.position.y=hAt(p.x,p.y)+0.25*k;};

// ------------------------------------------------------------ kafadan vuruş kamerası
const eskiKam=window.camera3;
window.camera3=function(dt){const K=A.kafa;if(!K||!R3)return eskiKam(dt);
 const p=K.p,cam=R3.camera,gy=hAt(p.x,p.y),k=ease(K.t/SURE);
 // devrilen başı izle: ayakların üstünden dönen gövdede baş vuruş yönünde iner
 const f=Math.pow(Math.min(1,p.dus??1),1.8),th=Math.PI/2*f,bx=p.x+Math.cos(K.a)*1.5*Math.sin(th)*0.8,by=p.y+Math.sin(K.a)*1.5*Math.sin(th)*0.8,bz=gy+0.25*f+1.5*Math.cos(th)*0.85+0.05;
 const ang=K.a+K.taraf*(Math.PI/2+0.4-0.5*k),r=1.9+0.5*f;
 cam.position.set(bx+Math.cos(ang)*r,bz+0.18+0.25*f,by+Math.sin(ang)*r);cam.lookAt(bx,bz-0.05,by);
 if(Math.abs(cam.fov-34)>0.1){cam.fov=34;cam.updateProjectionMatrix();}
 return[p.x,p.y];};

window.AGIR={A,kafadan};
})();
