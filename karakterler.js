'use strict';
// =============================================================== İskeletli insanlar (3D)
// Türk sokak tipleri Higgsfield'da önden, yandan ve arkadan T duruşunda çizildi, Meshy'de üç kareden modellenip kemik dizildi
// (rig_model: yürüme ve koşu; animate_model: bekleme). tools/blender/karakterler.py hepsini
// assets/karakterler/<ad>.json + <ad>.jpg olarak yazdı: mesh, deri ağırlıkları, kemikler ve kemik başına dönme kareleri.
// index.html pedMesh/poseHuman buraya sorar; model yüklenmemişse eski kutu insan çizilir.
// Animasyon: yürüme ve koşu, insanın aldığı yola göre ilerler (ayak kaymasın diye); hıza göre klip seçilir, geçişler yumuşatılır.
// Boya: bazı tiplerin beyaz giysisi (tişört, eşofman, kapüşonlu, kazak, başörtüsü) insanın rengini alır.
(()=>{
const U='assets/karakterler/';
// boya: beyaz giysinin boyanacağı yükseklik aralığı (m, dinlenme duruşunda; 1,75 m boy)
const TIP={
 oyuncu:{boya:[0.84,1.58]},
 amca:{},
 teyze:{boya:[1.36,1.80]},
 carsafli:{},
 genckadin:{boya:[0.84,1.56]},
 takim:{},
 genc:{boya:[0.80,1.66]},
 polis:{},
 cete:{boya:[0.84,1.60]},
 cocuk:{}};   // suça sürüklenmiş çocuk (silahlar.js); oyunda %90 boyda
// sivillerde tip ağırlıkları
const SIVIL=[['amca',2],['teyze',2],['carsafli',1.2],['genckadin',2],['takim',1.4],['genc',2]];
const SIVIL_T=SIVIL.reduce((s,x)=>s+x[1],0);
const MOD={},YUK={},MAT={};
let surum=0;

function b64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}

function yukle(ad){if(YUK[ad])return;YUK[ad]=1;
 Promise.all([fetch(U+ad+'.json').then(r=>r.json()),doku(ad)]).then(([j,D])=>{MOD[ad]=hazirla(j,D);surum++;yenile();})
  .catch(e=>console.warn('karakter yüklenemedi: '+ad,e));}

function hazirla(j,D){
 const p=b64(j.p,Int16Array),n=b64(j.n,Int8Array),uv=b64(j.uv,Int16Array),ix=b64(j.i,Uint16Array),si=b64(j.si,Uint8Array),sw=b64(j.sw,Uint8Array);
 const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/1000;
 const nf=new Float32Array(n.length);for(let i=0;i<n.length;i++)nf[i]=n[i]/127;
 const uf=new Float32Array(uv.length);for(let i=0;i<uv.length;i++)uf[i]=uv[i]/32767;
 const wf=new Float32Array(sw.length);for(let i=0;i<sw.length;i++)wf[i]=sw[i]/255;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setAttribute('normal',new THREE.BufferAttribute(nf,3));g.setAttribute('uv',new THREE.BufferAttribute(uf,2));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Uint16Array.from(si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(wf,4));
 g.setIndex(new THREE.BufferAttribute(ix,1));g.computeBoundingSphere();g.boundingSphere.radius*=1.1;
 const B=j.kemik.length,klip={};
 for(const k in j.klip){const c=j.klip[k],q=b64(c.q,Int16Array),qf=new Float32Array(q.length);
  // kareler arası işaret dönmesin: her kemiğin dördeyini bir önceki kareyle aynı yarı-uzaya çek
  for(let i=0;i<q.length;i++)qf[i]=q[i]/32767;
  for(let f=1;f<c.n;f++)for(let b=0;b<B;b++){const o=(f*B+b)*4,o0=o-B*4;if(qf[o]*qf[o0]+qf[o+1]*qf[o0+1]+qf[o+2]*qf[o0+2]+qf[o+3]*qf[o0+3]<0)for(let e=0;e<4;e++)qf[o+e]=-qf[o+e];}
  const hy=b64(c.hy,Int16Array),hf=new Float32Array(hy.length);for(let i=0;i<hy.length;i++)hf[i]=hy[i]/1000;
  const sure=c.n/c.fps;klip[k]={n:c.n,q:qf,hy:hf,sure,adim:c.adim>0.2?c.adim:sure*(k==='kos'?3.4:1.3)};}
 return{g,kemik:j.kemik,klip,D};}

// doku + boya maskesi: parlak ve doygunluğu düşük pikseller (beyaz giysi) = 1 (araclar.js ile aynı yol)
function doku(ad){return new Promise((tamam,hata)=>{
 const map=new THREE.Texture(),maske=new THREE.Texture(),img=new Image();
 img.onerror=hata;img.onload=()=>{map.image=img;map.needsUpdate=true;map.anisotropy=4;
  if(!TIP[ad].boya){tamam({map});return;}
  const W=img.width,H=img.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(img,0,0);
  const d=x.getImageData(0,0,W,H),a=d.data;
  for(let i=0;i<a.length;i+=4){const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx/255,s=mx?(mx-mn)/mx:0;
   const k=Math.min(1,Math.max(0,(v-0.62)/0.14))*Math.min(1,Math.max(0,(0.18-s)/0.08)),m=(k*255)|0;a[i]=a[i+1]=a[i+2]=m;a[i+3]=255;}
  x.putImageData(d,0,0);maske.image=cv;maske.needsUpdate=true;tamam({map,maske});};
 img.src=U+ad+'.jpg';});}

function malzeme(ad,col){const T=TIP[ad],k=ad+(T.boya?':'+col.join(','):'');if(MAT[k])return MAT[k];
 const D=MOD[ad].D,mt=new THREE.MeshLambertMaterial({map:D.map});
 if(T.boya){const boya=new THREE.Color(col[0]/255,col[1]/255,col[2]/255),ar=new THREE.Vector2(T.boya[0],T.boya[1]);
  mt.onBeforeCompile=sh=>{sh.uniforms.maskeMap={value:D.maske};sh.uniforms.boya={value:boya};sh.uniforms.aralik={value:ar};
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vBoy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBoy=position.y;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D maskeMap;\nuniform vec3 boya;\nuniform vec2 aralik;\nvarying float vBoy;')
    .replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 tx=texture2D(map,vUv);float mk=texture2D(maskeMap,vUv).r*smoothstep(aralik.x-0.02,aralik.x+0.02,vBoy)*(1.0-smoothstep(aralik.y-0.02,aralik.y+0.02,vBoy));\n diffuseColor.rgb*=tx.rgb*mix(vec3(1.0),boya*1.1,mk);\n#endif');};
  mt.customProgramCacheKey=()=>'karakter-boya';}
 return MAT[k]=mt;}

function tipSec(p,oyuncu){
 if(oyuncu||p.oyuncu)return'oyuncu';if(p.cocuk)return'cocuk';if(p.asker)return'genc';if(p.cop)return'polis';   // asker: haki boyalı giysi + kask (asker.js)
 if(p.gang||p.kaba)return'cete';
 if(!p.kt){let r=Math.random()*SIVIL_T;p.kt=SIVIL[SIVIL.length-1][0];for(const[a,w]of SIVIL){if((r-=w)<0){p.kt=a;break;}}}
 return p.kt;}

// pedMesh bunu çağırır; model hazır değilse null döner ve kutu insan çizilir
function kur(p,oyuncu){const ad=tipSec(p,oyuncu),M=MOD[ad];if(!M){yukle(ad);return null;}
 const grp=new THREE.Group(),ic=new THREE.Group();ic.rotation.y=Math.PI/2;grp.add(ic);   // model +z'ye bakıyor, oyunun önü +x
 const kem=M.kemik.map(k=>{const b=new THREE.Bone();b.name=k.ad;b.position.fromArray(k.p);b.quaternion.fromArray(k.q);return b;});
 M.kemik.forEach((k,i)=>{if(k.ata>=0)kem[k.ata].add(kem[i]);});
 const col=p.col||[200,200,200];   // çete üyelerinde mmo.js çetenin rengini p.col'a yazar
 const me=new THREE.SkinnedMesh(M.g,malzeme(ad,col));me.castShadow=true;me.receiveShadow=false;
 M.kemik.forEach((k,i)=>{if(k.ata<0)me.add(kem[i]);});
 me.updateMatrixWorld(true);me.bind(new THREE.Skeleton(kem));ic.add(me);
 const B=kem.length,kok=M.kemik.findIndex(k=>k.ata<0);
 grp.userData={kr:{ad,M,kem,kok,kp:kem[kok].position.clone(),A:new Float32Array(B*4),Bf:new Float32Array(B*4),klip:'dur',faz:Math.random(),on:null,onFaz:0,kar:1,sonT:-1,sonAdim:0,hiz:0},legs:[],arms:[]};
 poz(grp,p,0);return grp;}

// klipten bir an örnekle (faz 0..1) → dst (kemik başına dördey)
function ornek(c,faz,dst,B){const f=((faz%1)+1)%1*c.n,i0=f|0,i1=(i0+1)%c.n,t=f-i0;
 for(let b=0;b<B;b++)THREE.Quaternion.slerpFlat(dst,b*4,c.q,(i0*B+b)*4,c.q,(i1*B+b)*4,t);
 return c.hy[i0]+(c.hy[i1]-c.hy[i0])*t;}

function poz(o,p,zorla){const K=o.userData.kr,M=K.M,now=typeof T==='number'?T:performance.now()/1000;
 let dt=K.sonT<0?0:now-K.sonT;const ds=(p.step||0)-K.sonAdim;K.sonT=now;K.sonAdim=p.step||0;
 if(dt>0.25||dt<0)dt=0;
 if(dt>0){const v=Math.min(12,Math.max(0,ds/dt));K.hiz+=(v-K.hiz)*Math.min(1,dt*8);}
 else if(!zorla&&!(p.down>0)&&K.sonPoz)return;   // aynı karede ikinci çağrı
 // klip seçimi (biraz gecikmeli, titremesin)
 let ist=p.down>0?'dur':K.hiz<0.35?'dur':K.hiz<(K.klip==='kos'?2.4:2.9)?'yuru':'kos';
 if(!M.klip[ist])ist=M.klip.yuru?'yuru':Object.keys(M.klip)[0];
 if(ist!==K.klip){K.on=K.klip;K.onFaz=K.faz;K.kar=0;K.klip=ist;if(ist!=='dur'&&K.on!=='dur')K.faz=K.onFaz;else K.faz=0;}
 const ilerle=(k,faz)=>{const c=M.klip[k];if(!c)return faz;
  if(k==='dur')return faz+dt/c.sure;
  // yola göre; çok hızlıda adım temposu 1,6 katla sınırlı (biraz kayar ama çırpınmaz)
  return faz+Math.min(Math.max(0,ds)/c.adim,dt*1.6/c.sure);};
 if(!(p.down>0)){K.faz=ilerle(K.klip,K.faz);if(K.on)K.onFaz=ilerle(K.on,K.onFaz);}
 const B=K.kem.length,c=M.klip[K.klip];let hy=c?ornek(c,K.faz,K.A,B):K.kp.y;
 if(K.on&&K.kar<1){K.kar=Math.min(1,K.kar+dt/0.22);const c2=M.klip[K.on];
  if(c2){const h2=ornek(c2,K.onFaz,K.Bf,B),w=K.kar*K.kar*(3-2*K.kar);for(let b=0;b<B;b++)THREE.Quaternion.slerpFlat(K.A,b*4,K.Bf,b*4,K.A,b*4,w);hy=h2+(hy-h2)*w;}}
 else K.on=null;
 // üstüne tek seferlik klip (p.ustKlip={ad, f: kare, w: üst gövde ağırlığı, wa: kalça ve bacak ağırlığı}); örn. oyuncunun yumruğu ve boks duruşu
 const U=p.ustKlip,c3=U&&M.klip[U.ad];
 if(c3&&(U.w>0||U.wa>0)){const h3=ornek(c3,clamp(U.f,0,c3.n-1.001)/c3.n,K.Bf,B),ust=K.ust||(K.ust=M.kemik.map(k=>!/Hips|UpLeg|Leg|Foot|Toe/.test(k.ad)));
  for(let b=0;b<B;b++){const w=ust[b]?U.w:U.wa;if(w>0)THREE.Quaternion.slerpFlat(K.A,b*4,K.A,b*4,K.Bf,b*4,Math.min(1,w));}
  if(U.wa>0)hy+=(h3-hy)*Math.min(1,U.wa);}
 if(c||K.on||c3)for(let b=0;b<B;b++)K.kem[b].quaternion.fromArray(K.A,b*4);
 K.kem[K.kok].position.set(K.kp.x,hy,K.kp.z);K.sonPoz=1;}

// model yüklenince kutu insanları kaldır; sync3 bir sonraki karede yenilerini kurar
function yenile(){if(typeof R3==='undefined'||!R3.scene)return;
 if(R3.peds)for(const[p,o]of[...R3.peds])if(!o.userData.kr){R3.scene.remove(o);R3.peds.delete(p);}
 if(R3.player&&!R3.player.userData.kr){R3.scene.remove(R3.player);R3.player=null;}
 if(typeof OTHERS!=='undefined')for(const o of OTHERS.values())if(!o.car)o.rebuild=1;}

window.KARAKTER={kur,poz,yukle,modeller:MOD,tipler:Object.keys(TIP)};
})();
