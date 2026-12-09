// 5 yıldız: askerî helikopterler. Aranma 5 yıldıza çıkınca ≈20 sn'de bir (aynı anda en çok iki) haki bir helikopter gelir,
// oyuncunun 18-48 m yakınındaki açık bir yere alçalır, yerden 1 m yükseklikte asılı kalıp dört asker indirir (M16'lı,
// kasklı, 150 can), sonra yükselip uzaklaşır. Askerler polis gibi peşine düşer ve ateş eder.
// Helikopterler vurulabilir: tabanca / M16 mermisi, el bombası ve RPG. RPG roketi yakındaki helikoptere kilitlenir.
// Canı biten helikopter dönerek düşer, karada parçalanıp patlar, denizde patlayıp batar (ulasim.js).
// Helikopter ulasim.js'in listesine katılır (model, düşüş, batma, binme ortak); uçuşunu buradaki otomatik pilot sürer.
(()=>{
const A={liste:[],spawnT:6,uyar:false,sonCool:0,patlama:new WeakSet(),kask:new Map()};
const MAX=2,HAKI=[96,106,70],KOYU=[40,46,32],ASKER=[82,92,60];
const U=()=>ULASIM.U;

function konum(){return player.car?[player.car.x,player.car.y]:[player.x,player.y];}
// 8 m çevresi açık, düz, yürünebilir bir iniş yeri (binaya, ağaca, denize değil)
function inisYeriBul(){const[px,py]=konum();
 for(let k=0;k<80;k++){const an=Math.random()*TAU,r=18+Math.random()*30,x=px+Math.cos(an)*r,y=py+Math.sin(an)*r;
  if(!walk(x,y))continue;const g=hAt(x,y);if(ULASIM.zemin(x,y)>g+0.3)continue;let ok=true;
  for(let j=0;j<12&&ok;j++){const b=j/12*TAU;for(const rr of[3,5.5,8]){const qx=x+Math.cos(b)*rr,qy=y+Math.sin(b)*rr;if(ULASIM.zemin(qx,qy)>g+1||(ULASIM.su(qx,qy)&&!walk(qx,qy))){ok=false;break;}}}
  if(ok)return[x,y];}
 return null;}
function yarat(){const L=inisYeriBul();if(!L)return false;const an=Math.random()*TAU,x=clamp(L[0]+Math.cos(an)*330,20,WX-20),y=clamp(L[1]+Math.sin(an)*330,20,WY-20);
 const h={tur:'heli',ad:'Askerî helikopter',asker:1,ai:true,x,y,z:Math.max(hAt(x,y),ULASIM.zemin(x,y))+70,a:Math.atan2(L[1]-y,L[0]-x),vx:0,vy:0,vz:0,wy:0,rot:1,egim:0,yat:0,
  hp:110,renk:HAKI,serit:KOYU,faz:0,kfaz:0,durum:'gel',L,t:0,indi:0,ev:[x,y,0],pist:[x,y]};
 U().heli.push(h);A.liste.push(h);
 if(!A.uyar){A.uyar=true;toast(isTouch?'🚁 5 yıldız! Askerî helikopter geliyor, asker indirecek.':'🚁 5 yıldız! Askerî helikopter geliyor, asker indirecek. RPG roketi helikoptere kilitlenir.','bad');}
 else toast('🚁 Bir askerî helikopter daha geliyor!','bad');
 return true;}
function kaldir(h){const L=U();L.heli=L.heli.filter(q=>q!==h);if(h.o&&h.o.parent)h.o.parent.remove(h.o);A.liste=A.liste.filter(q=>q!==h);}
function askerIndir(h,i){const yan=i%2?1:-1,c=Math.cos(h.a),s=Math.sin(h.a);let x=h.x-s*1.7*yan+c*(0.4-i*0.3),y=h.y+c*1.7*yan+s*(0.4-i*0.3);
 if(!walk(x,y)){x=h.x;y=h.y;}const[px,py]=konum();
 const p=mkPed(x,y,ASKER.slice());Object.assign(p,{cop:1,keep:1,asker:1,silah:'m16',hp:150,hair:[30,30,26],kt:'genc',a:Math.atan2(py-y,px-x)});
 noise(0.08,0.12);if(i===0)toast('🪖 Askerler indi!','bad');}

// otomatik pilot: hedefe doğru hızlanır, yaklaşınca yavaşlayıp alçalır; dönerken yatar, hızlanırken burnunu indirir
function pilot(h,dt){const g=hAt(h.L[0],h.L[1]);let hx=h.L[0],hy=h.L[1],hz,hiz;
 const d=Math.hypot(hx-h.x,hy-h.y);
 if(h.durum==='gel'){hz=g+(d>110?62:1+59*Math.max(0,(d-12)/98));hiz=d>110?36:Math.max(2.5,d*0.33);
  if(d<1.6&&h.z-g<1.5){h.durum='indir';h.t=0;}}
 else if(h.durum==='indir'){hz=g+1;hiz=1;
  if(h.indi<4&&h.t>0.8+h.indi*1.1){askerIndir(h,h.indi);h.indi++;}
  if(h.t>6.6){h.durum='kalk';h.t=0;const[px,py]=konum(),b=Math.atan2(h.y-py,h.x-px)+(Math.random()-0.5);h.cik=[h.x+Math.cos(b)*600,h.y+Math.sin(b)*600];}}
 else{hx=h.cik[0];hy=h.cik[1];hz=g+(h.t<2.5?1+h.t*12:60);hiz=h.t<2.5?3:34;if(h.t>25||Math.hypot(h.x-konum()[0],h.y-konum()[1])>520){kaldir(h);return;}}
 const dd=Math.max(0.01,Math.hypot(hx-h.x,hy-h.y)),hv=Math.min(hiz,dd*0.7),tvx=(hx-h.x)/dd*hv,tvy=(hy-h.y)/dd*hv;
 h.vx+=(tvx-h.vx)*Math.min(1,dt*1.1);h.vy+=(tvy-h.vy)*Math.min(1,dt*1.1);
 // binalara çarpmasın: altındaki çatının 6 m üstünde kalır (inerken açık alan seçildi)
 const alt=ULASIM.zemin(h.x+h.vx*0.8,h.y+h.vy*0.8);if(h.durum!=='indir'&&hz<alt+6&&d>14)hz=alt+6;
 h.vz=clamp((hz-h.z)*1.3,-9,10);h.x+=h.vx*dt;h.y+=h.vy*dt;h.z+=h.vz*dt;
 const sp=Math.hypot(h.vx,h.vy),[px,py]=konum(),ta=sp>4?Math.atan2(h.vy,h.vx):Math.atan2(py-h.y,px-h.x),da=angDiff(ta,h.a);
 h.wy=clamp(da*1.6,-1.2,1.2);h.a+=h.wy*dt;
 const ca=Math.cos(h.a),sa=Math.sin(h.a),vf=h.vx*ca+h.vy*sa;h.egim+=(clamp(-vf*0.012-(hv-sp)*0.01,-0.35,0.2)-h.egim)*Math.min(1,dt*2);h.yat+=(clamp(h.wy*0.25,-0.35,0.35)-h.yat)*Math.min(1,dt*2);
 h.rot=1;}

// ---------------------------------------------------------------- isabet: mermi, patlama, roket kilidi
function heliHasar(h,v,kim){if(h.olu||h.dusuyor||h.batiyor)return;h.hp-=v;const ben=U().arac===h;
 if(h.hp<=0){h.hp=0;const g=ULASIM.zemin(h.x,h.y);
  if(h.z-g>1.6){h.dusuyor=1;h.terk=ben?0:1;h.ai=false;h.vz=Math.min(h.vz,-2);}else{h.ai=false;h.dusuyor=1;h.terk=1;h.z=g+0.4;h.vz=-3;}   // alçaktaysa hemen çakılır
  if(ben)toast(isTouch?'🔥 Helikopterin vuruldu, düşüyorsun! ATLA ile at kendini.':'🔥 Helikopterin vuruldu, düşüyorsun! E ile atla, paraşütü aç.','bad');
  if(h.asker){A.liste=A.liste.filter(q=>q!==h);if(kim==='oyuncu')toast('🔥 Askerî helikopteri düşürdün!','good');}}}
function mermi(D){const pa=player.a,c=Math.cos(pa),s=Math.sin(pa);
 for(const h of U().heli){if(h.olu||h.dusuyor||h.batiyor||U().arac===h)continue;const dx=h.x-player.x,dy=h.y-player.y,u=dx*c+dy*s;if(u<1||u>D.menzil+25)continue;
  const yan=Math.abs(-dx*s+dy*c);if(yan<2.8+u*0.02&&Math.random()<0.8){heliHasar(h,D.hasar*0.12,'oyuncu');tone([1400,900],0.04,'square',0.02);break;}}}
const _r=new THREE.Vector3();
HOOK.tick.push(dt=>{if(!window.ULASIM||!ULASIM.U||!window.SILAH||MODE!=='world')return;const L=U();
 // yeni helikopter
 if(Math.floor(wanted)>=5&&(player.car||!player.hidden)){A.spawnT-=dt;if(A.spawnT<=0&&A.liste.length<MAX){A.spawnT=yarat()?20:3;}}
 else A.spawnT=Math.min(A.spawnT,6);
 for(const h of A.liste.slice()){if(L.arac===h){h.ai=false;A.liste=A.liste.filter(q=>q!==h);continue;}if(!h.ai||h.olu||h.dusuyor||h.batiyor)continue;h.t+=dt;pilot(h,dt);}
 // oyuncunun mermisi: ateş anında silahın soğuması zıplar
 const SS=SILAH.S;if(SS.elde&&SS.cool>A.sonCool+0.01){const D=SILAH.TUR[SS.elde];if(D&&!D.firlat&&!D.roket)mermi(D);}A.sonCool=SS.cool;
 // RPG roketi önündeki helikoptere kilitlenir
 for(const u of SILAH.UCAN){if(u.tur!=='roket'||u.sahip!=='oyuncu')continue;
  if(u.hedef===undefined){u.hedef=null;const v=Math.hypot(u.vx,u.vy)||1;let en=0.35;
   for(const h of L.heli){if(h.olu||h.dusuyor||h.batiyor||L.arac===h)continue;const dx=h.x-u.x,dy=h.y-u.y,d=Math.hypot(dx,dy);if(d>200||d<2)continue;
    const ac=Math.acos(clamp((dx*u.vx+dy*u.vy)/(d*v),-1,1));if(ac<en){en=ac;u.hedef=h;}}}
  const h=u.hedef;if(!h||h.olu||h.batiyor)continue;const tx=h.x-u.x,ty=h.y-u.y,tz=h.z+1.3-u.z,d=Math.hypot(tx,ty,tz);
  if(d<3.2){u.t=0;continue;}const sp=Math.hypot(u.vx,u.vy,u.vz),k=Math.min(1,dt*4);u.vx+=(tx/d*sp-u.vx)*k;u.vy+=(ty/d*sp-u.vy)*k;u.vz+=(tz/d*sp-u.vz)*k;}
 // patlamalar (RPG, el bombası, düşen araç) yakındaki helikopteri vurur
 for(const P of SILAH.PATLA){if(A.patlama.has(P))continue;A.patlama.add(P);
  for(const h of L.heli){const d=Math.hypot(h.x-P.x,h.y-P.y,h.z+1.2-P.z);if(d<8)heliHasar(h,40+140*(1-d/8),'oyuncu');}}});

// ---------------------------------------------------------------- 3D: askerlerin kaskı
const kemikIx=new WeakMap();
function bas(o){const K=o.userData.kr;if(!K)return null;let ix=kemikIx.get(K.M);if(ix===undefined){ix=K.M.kemik.findIndex(k=>k.ad.replace('mixamorig:','')==='Head');kemikIx.set(K.M,ix);}return ix>=0?K.kem[ix]:null;}
let kaskGeo=null,kaskMat=null;const _q=new THREE.Quaternion(),_v=new THREE.Vector3();
HOOK.sync3.push(sc=>{if(!R3||!R3.peds)return;
 if(!kaskGeo){kaskGeo=new THREE.SphereGeometry(0.135,14,8,0,TAU,0,Math.PI*0.55);kaskGeo.scale(1,0.85,1.08);kaskMat=new THREE.MeshLambertMaterial({color:0x4a5636});}
 const kul=new Set();
 for(const p of peds){if(!p.asker)continue;const o=R3.peds.get(p);if(!o)continue;const b=bas(o);if(!b)continue;kul.add(p);
  let k=A.kask.get(p);if(!k){k=new THREE.Mesh(kaskGeo,kaskMat);k.castShadow=true;sc.add(k);A.kask.set(p,k);}
  b.getWorldPosition(_v);o.getWorldQuaternion(_q);k.quaternion.copy(_q);   // kemik eksenleri modele göre dönük; kask gövdenin yönünü alır
  k.position.copy(_v).add(_r.set(0.03,0.085,0).applyQuaternion(_q));k.visible=o.visible!==false;}
 for(const[p,k]of A.kask)if(!kul.has(p)){sc.remove(k);A.kask.delete(p);}});

// ---------------------------------------------------------------- harita: askerî helikopter kırmızı
HOOK.mini.push((P2,s)=>{const m=mg2;for(const h of A.liste){const[x,y]=P2(h.x,h.y);if(x<-8||y<-8||x>s+8||y>s+8)continue;
 m.fillStyle='#c8302a';m.strokeStyle='#fff';m.lineWidth=1.2;m.beginPath();m.arc(x,y,7,0,TAU);m.fill();m.stroke();m.fillStyle='#fff';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText('H',x,y+3.5);}});
HOOK.big.push(tp=>{for(const h of A.liste){const[x,y]=tp(h.x,h.y);g.fillStyle='#c8302a';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,8,0,TAU);g.fill();g.stroke();
 g.fillStyle='#fff';g.font='bold 11px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',x,y+0.5);g.textBaseline='alphabetic';}});

// ---------------------------------------------------------------- askerlerin savaşı
// Polis yayası oyuncu arabaya ya da helikoptere binince savaşı bırakır; asker bırakmaz: yayayı, arabayı, helikopteri, tekneyi kovalar ve vurur.
// 9 m'den fazla sokulmaz, uzaktan koşar (5,8 m/sn), atışlar arasında yana kayar. Aranma biterse geri çekilir ve gözden çıkınca kaybolur.
function askerAI(p,dt,i){if(p.down>0){p.down-=dt;return;}p.nisan=1;
 const H=SILAH.hedefNokta()||{x:player.x,y:player.y},dx=H.x-p.x,dy=H.y-p.y,d=Math.hypot(dx,dy);
 if(d>520||(wanted<1&&d>70)){peds.splice(i,1);return;}
 if(wanted<1){const nx=p.x-dx/d*3*dt,ny=p.y-dy/d*3*dt;if(walk(nx,ny)){p.x=nx;p.y=ny;p.step+=3*dt;}p.a=Math.atan2(-dy,-dx);return;}
 p.a=Math.atan2(dy,dx);
 if(SILAH.dusmanAtes(p,dt,d)){
  // atışlar arası yana kay (siper değiştirir gibi)
  p.yanT=(p.yanT||0)-dt;if(p.yanT<=0){p.yanT=R(1.6,3.4);p.yan=Math.random()<0.5?-1:1;if(Math.random()<0.35)p.yan=0;}
  if(p.yan&&p.atesT>0.3){const sx=-dy/d*p.yan*2.2*dt,sy=dx/d*p.yan*2.2*dt;if(walk(p.x+sx,p.y+sy)){p.x+=sx;p.y+=sy;p.step+=2.2*dt;const q=pushCircle(p.x,p.y,0.38);p.x+=q[0];p.y+=q[1];}else p.yan=-p.yan;}
  return;}
 const sp=d>30?5.8:3.8;
 if(d>9){const nx=p.x+dx/d*sp*dt,ny=p.y+dy/d*sp*dt;if(walk(nx,ny)){p.x=nx;p.y=ny;}else if(walk(nx,p.y))p.x=nx;else if(walk(p.x,ny))p.y=ny;
  const q=pushCircle(p.x,p.y,0.38);p.x+=q[0];p.y+=q[1];p.step+=sp*dt;}}
const eskiCopPed=window.updateCopPed;
window.updateCopPed=function(p,dt,i){return p.asker?askerAI(p,dt,i):eskiCopPed(p,dt,i);};

window.ASKER={A,yarat,heliHasar};
})();
