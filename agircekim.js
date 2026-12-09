// Ağır çekim. Elinde tabanca ya da M16 varken zıplarsan oyun havadayken yavaşlar (zaman ≈0,3), yere inince toparlanır.
// Bu sırada senin atış hızın görece hızlı kalır. Görüntü soğuk, renkleri çekik ve köşeleri karanlık olur.
// Düşüş: yere yığılan her insan (vurulan, yumruklanan, ezilen) birden yatmaz. İskeletli insanlar yığılma klibi oynar (karakterler.js),
// kutu insanlar ayaklarının üstünden devrilir. Ağır çekimde bu düşüş de yavaştır. Vurduğun kişi senden uzağa, sırtüstü düşer.
// Kafadan vuruş: fareyle nişan alıyorsan mermi başı bulduğunda (dokunmatikte ağır çekimdeyken şans eseri) kısa bir sahne girer:
// zaman neredeyse durur, kamera kurbanın başının yanına keser ve döner, kan havada asılı kalır, sinema bantları iner (≈1,6 sn).
// Mermi kamerası: keskin nişancı tüfeğiyle (5) bir insana isabette zaman neredeyse durur, kamera namludan çıkan mermiyi arkasından izler,
// hedefe 1,6 m kala durup çarpışı gösterir (kafa ya da gövde, kan), sonra kurbanın yanına geçip yere yığılışını ağır çekimde gösterir (≈3,3 sn).
// Vuruş mermi varınca işler (silahlar.js atesEt, AGIR.mermi). 6 m'den yakın atışta sahne yok.
// Sahneler arasında birkaç saniye beklenir. 3D görünümde çalışır.
(()=>{
const A={zk:1,hava:0,havaT:0,kafa:null,kafaCool:0,olu:new WeakSet(),mermi:null,mermiCool:0};
const KAN=[],SURE=1.6;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const silahta=()=>!!(window.SILAH&&SILAH.aktif()&&(SILAH.S.elde==='tabanca'||SILAH.S.elde==='m16'));
const sinemada=()=>!!document.body.classList.contains('sinema');

// ------------------------------------------------------------ arayüz: vinyet, bantlar
const kok=document.createElement('div');kok.id='agir';kok.setAttribute('aria-hidden','true');
kok.innerHTML='<div class="ag-vin"></div><div class="ag-bant ag-ust"></div><div class="ag-bant ag-alt"><span>KAFADAN</span></div>';
const bantYazi=kok.querySelector('.ag-alt span');
document.body.appendChild(kok);
const st=document.createElement('style');st.textContent=`
#agir{position:fixed;inset:0;pointer-events:none;z-index:45}
#agir .ag-vin{position:absolute;inset:0;opacity:0;transition:opacity .25s ease-out;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 52%,rgba(6,14,30,.62) 100%)}
body.agir #agir .ag-vin{opacity:1}
body.kafasahne #agir .ag-vin{background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 45%,rgba(40,0,0,.6) 100%)}
#agir .ag-bant{position:absolute;left:0;right:0;height:max(44px,10vh);background:#030304;transition:transform .22s cubic-bezier(.2,.8,.2,1)}
#agir .ag-ust{top:0;transform:translateY(-101%)}#agir .ag-alt{bottom:0;transform:translateY(101%);display:flex;align-items:center;justify-content:center}
#agir .ag-alt span{font:800 clamp(13px,1.6vw,18px)/1 "Trebuchet MS",sans-serif;letter-spacing:.55em;color:#e8e2d4;opacity:.85;padding-left:.55em}
body.kafasahne #agir .ag-bant,body.mermisahne #agir .ag-bant{transform:none}
body.mermisahne #help,body.mermisahne #obj,body.mermisahne #card,body.mermisahne #silahHud,body.mermisahne #toasts{visibility:hidden}
body.mermisahne #agir .ag-vin{background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 50%,rgba(4,10,22,.7) 100%)}
@media (prefers-reduced-motion:reduce){#agir .ag-vin,#agir .ag-bant{transition:none}}`;
document.head.appendChild(st);
function gorunum(){const c=R3&&R3.renderer&&R3.renderer.domElement;if(!c)return;
 const M=A.mermi,f=A.kafa||(M&&M.faz===1&&M.kafa)?'saturate(.35) contrast(1.18) brightness(.95)':M?'saturate(.5) contrast(1.15) brightness(1.02)':A.zk<0.95?'saturate(.55) contrast(1.1) hue-rotate(-8deg)':'';
 if(c.style.filter!==f){c.style.transition='filter .25s ease-out';c.style.filter=f;}
 if(M&&bantYazi.textContent!==(M.kafa?'KAFADAN':'TEK ATIŞ'))bantYazi.textContent=M.kafa?'KAFADAN':'TEK ATIŞ';else if(A.kafa&&bantYazi.textContent!=='KAFADAN')bantYazi.textContent='KAFADAN';
 document.body.classList.toggle('agir',A.zk<0.95||!!A.kafa||!!M);document.body.classList.toggle('kafasahne',!!A.kafa);document.body.classList.toggle('mermisahne',!!M);}

// ------------------------------------------------------------ zaman: update'e giden adım ölçeklenir
const eskiUpdate=window.update;
window.update=function(dt){const g=dt;
 if(A.kafa){A.kafa.t+=g;if(A.kafa.t>=SURE||MODE!=='world'||!A.kafa.p||!peds.includes(A.kafa.p)){A.kafa=null;tone([300,620],0.25,'sine',0.04);}}
 A.kafaCool-=g;A.mermiCool-=g;
 if(A.mermi)mermiAdim(g);
 if(A.hava){A.havaT+=g;const U=window.ULASIM&&ULASIM.U;const indi=!U||(U.jv===0&&!(player.jz>0.3));if(indi||A.havaT>5||player.car||MODE!=='world'||!silahta()){A.hava=0;if(indi)tone([160,320],0.22,'sine',0.05);}}
 const M=A.mermi,hedef=M?(M.faz===0?0.03:0.38+0.62*ease((M.t-0.9)/1.1)):A.kafa?0.1:A.hava?0.3:1;A.zk+=(hedef-A.zk)*Math.min(1,g*(hedef<A.zk?12:6));if(Math.abs(A.zk-1)<0.01)A.zk=1;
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
window.poseHuman=function(o,p){eskiPoz(o,p);if(p===player||!(p.down>0)||p.dus==null||p.dus>=1||o.userData.kr)return;
 const k=Math.pow(p.dus,1.8);o.rotation.set(0,-p.a,Math.PI/2*k);o.position.y=hAt(p.x,p.y)+0.25*k;};

// ------------------------------------------------------------ kafadan vuruş kamerası
const eskiKam=window.camera3;
window.camera3=function(dt){if(A.mermi&&R3)return mermiKam(A.mermi);
 const K=A.kafa;if(!K||!R3)return eskiKam(dt);
 const p=K.p,cam=R3.camera,gy=hAt(p.x,p.y),k=ease(K.t/SURE);
 // devrilen başı izle: ayakların üstünden dönen gövdede baş vuruş yönünde iner
 const f=Math.pow(Math.min(1,p.dus??1),1.8),th=Math.PI/2*f;let bx=p.x+Math.cos(K.a)*1.5*Math.sin(th)*0.8,by=p.y+Math.sin(K.a)*1.5*Math.sin(th)*0.8,bz=gy+0.25*f+1.5*Math.cos(th)*0.85+0.05;
 {const o=R3.peds&&R3.peds.get(p);if(o&&o.userData.kr)[bx,by,bz]=basNoktasi(p);}   // iskeletli: baş kemiği
 const ang=K.a+K.taraf*(Math.PI/2+0.4-0.5*k),r=1.9+0.5*f;
 cam.position.set(bx+Math.cos(ang)*r,bz+0.18+0.25*f,by+Math.sin(ang)*r);cam.lookAt(bx,bz-0.05,by);
 if(Math.abs(cam.fov-34)>0.1){cam.fov=34;cam.updateProjectionMatrix();}
 return[p.x,p.y];};
// mermi kamerası: uçuşta merminin arkası ve hafif yanı; hedefe UC_KAM kala durur, çarpışı izler; sonra kurbanın yanında yavaş döner
function mermiKam(M){const cam=R3.camera,p=M.p;
 if(M.faz===0){const[hx,hy,hz]=hedefNoktasi(M),dx=hx-M.bas[0],dy=hy-M.bas[2],dz=hz-M.bas[1],L=Math.hypot(dx,dy,dz)||1,ux=dx/L,uy=dy/L,uz=dz/L;
  const k=Math.min(M.t/M.ucus,1-UC_KAM/L),bx=M.bas[0]+dx*k,by=M.bas[2]+dy*k,bz=M.bas[1]+dz*k,sx=-uy*M.taraf,sy=ux*M.taraf;
  cam.position.set(bx-ux*0.42+sx*0.07,bz-uz*0.42+0.045,by-uy*0.42+sy*0.07);
  const dur=clamp((M.t/M.ucus-(1-UC_KAM/L))*6,0,1);   // kamera durunca bakış hedefe kayar
  cam.lookAt(bx+ux*8+(hx-bx-ux*8)*dur,bz+uz*8+(hz-bz-uz*8)*dur,by+uy*8+(hy-by-uy*8)*dur);
  if(Math.abs(cam.fov-48)>0.1){cam.fov=48;cam.updateProjectionMatrix();}return[bx,by];}
 const k=ease(M.t/DUS_SURE),[ax,ay,az]=basNoktasi(p),gy=hAt(p.x,p.y),mx=(ax+p.x)/2,my=(ay+p.y)/2,mz=Math.max(gy+0.35,(az+gy+0.9)/2);
 const ang=M.b+M.taraf*(Math.PI/2+0.35-0.45*k),r=2.7-0.4*k;
 cam.position.set(mx+Math.cos(ang)*r,Math.max(mz+0.55-0.25*k,gy+0.6),my+Math.sin(ang)*r);cam.lookAt(mx,mz,my);
 if(Math.abs(cam.fov-40)>0.1){cam.fov=40;cam.updateProjectionMatrix();}return[p.x,p.y];}

// ------------------------------------------------------------ mermi kamerası (keskin nişancı)
const UC_KAM=1.6,DUS_SURE=3;   // kamera hedefe kaç metre kala durur; vuruştan sonra yığılma sahnesi (gerçek sn)
let mermi3=null;
function mermiMesh(){if(mermi3)return mermi3;const g=new THREE.Group();
 const gov=new THREE.Mesh(new THREE.CylinderGeometry(0.0085,0.0085,0.05,10).rotateZ(-Math.PI/2),new THREE.MeshLambertMaterial({color:0xb08a3a,emissive:0x2a1c06}));g.add(gov);
 const uc=new THREE.Mesh(new THREE.ConeGeometry(0.0085,0.03,10).rotateZ(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x8a5a2a,emissive:0x1a0e04}));uc.position.x=0.04;g.add(uc);
 // arkasında hava izi: uzun, saydam, sona doğru incelen koni
 const iz=new THREE.Mesh(new THREE.ConeGeometry(0.02,2.2,10,1,true).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:0xdfe8f0,transparent:true,opacity:0.22,depthWrite:false}));iz.position.x=-1.12;g.add(iz);
 g.scale.setScalar(1.25);g.visible=false;g.frustumCulled=false;return mermi3=g;}
const _bv=typeof THREE!=='undefined'?new THREE.Vector3():null;
// kurbanın başı: iskelette Head kemiği varsa ondan, yoksa yaklaşık
function basNoktasi(p){const o=R3&&R3.peds&&R3.peds.get(p),K=o&&o.userData.kr;
 if(K){const i=K.basI??(K.basI=K.M.kemik.findIndex(k=>/Head$/.test(k.ad)));if(i>=0){K.kem[i].getWorldPosition(_bv);return[_bv.x,_bv.z,_bv.y];}}
 return[p.x,p.y,hAt(p.x,p.y)+(p.down>0?0.3:1.6)];}
function hedefNoktasi(M){const p=M.p;return[p.x+M.ox,p.y+M.oy,hAt(p.x,p.y)+M.h];}
// silahlar.js atesEt çağırır: sahne başladıysa true (vuruş mermi varınca işler)
function mermi(h,n,a){const p=h.ped;if(!p||!V3()||!R3||!R3.scene||isTouch||sinemada()||A.kafa||A.mermi||A.mermiCool>0||MODE!=='world')return false;
 const d=Math.hypot(h.x-n[0],h.y-n[2],(h.z!=null?h.z:n[1])-n[1]);if(!(d>=6))return false;
 let taraf=Math.random()<0.5?1:-1;const b=Math.atan2(p.y-player.y,p.x-player.x);
 for(const s of[taraf,-taraf]){const ang=b+s*(Math.PI/2+0.35);if(walk(p.x+Math.cos(ang)*2.4,p.y+Math.sin(ang)*2.4)){taraf=s;break;}}
 A.zk=Math.min(A.zk,0.08);A.mermi={p,a,ox:h.x-p.x,oy:h.y-p.y,h:h.boy,kafa:!!h.kafa,bas:n.slice(),d,ucus:clamp(0.75+d/110,0.8,1.7),faz:0,t:0,taraf,b};
 const m=mermiMesh();if(m.parent!==R3.scene)R3.scene.add(m);m.visible=true;
 tone([95,55],0.9,'sine',0.1);noise(0.5,0.05);return true;}
function mermiBitir(){const M=A.mermi;A.mermi=null;A.mermiCool=4;if(mermi3)mermi3.visible=false;
 if(M&&M.faz===0&&M.p&&!M.p.olu&&peds.includes(M.p))SILAH.vur(M.p,SILAH.TUR.sniper.hasar,'oyuncu',M.a);   // sahne yarıda kaldıysa vuruş yine işler
 tone([300,620],0.25,'sine',0.04);}
function mermiAdim(g){const M=A.mermi,p=M.p;M.t+=g;
 if(MODE!=='world'||!peds.includes(p)){mermiBitir();return;}
 if(M.faz===0){const[hx,hy,hz]=hedefNoktasi(M),k=Math.min(1,M.t/M.ucus);
  mermi3.position.set(M.bas[0]+(hx-M.bas[0])*k,M.bas[1]+(hz-M.bas[1])*k,M.bas[2]+(hy-M.bas[2])*k);mermi3.lookAt(hx,hz,hy);mermi3.rotateY(-Math.PI/2);
  if(k>=1){// çarpış: vuruş, kan, ses; kurban senden uzağa sırtüstü
   M.faz=1;M.t=0;mermi3.visible=false;
   if(!p.olu){if(M.kafa)p.kafa=1;SILAH.vur(p,SILAH.TUR.sniper.hasar,'oyuncu',M.a);A.olu.add(p);p.a=M.b+Math.PI;}
   kanSac(hx,hy,hz,M.b,M.kafa?60:40);noise(0.16,0.45);tone([62,34],0.7,'sine',0.17);if(M.kafa)tone([1760],1.2,'sine',0.012);}
  return;}
 if(M.t>=DUS_SURE)mermiBitir();}

window.AGIR={A,kafadan,mermi,sahnede:()=>!!(A.kafa||A.mermi)};
})();
