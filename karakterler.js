'use strict';
// =============================================================== İskeletli insanlar (3D)
// Türk sokak tipleri Higgsfield'da önden, yandan ve arkadan T duruşunda çizildi, Meshy'de üç kareden modellenip kemik dizildi
// (rig_model: yürüme ve koşu; animate_model: bekleme). tools/blender/karakterler.py hepsini
// assets/karakterler/<ad>.json + <ad>.jpg olarak yazdı: mesh, deri ağırlıkları, kemikler ve kemik başına dönme kareleri.
// index.html pedMesh/poseHuman buraya sorar; model yüklenmemişse eski kutu insan çizilir.
// Animasyon: yürüme ve koşu, insanın aldığı yola göre ilerler (ayak kaymasın diye); hıza göre klip seçilir, geçişler yumuşatılır.
// Boya: bazı tiplerin beyaz giysisi (tişört, eşofman, kapüşonlu, kazak, başörtüsü) insanın rengini alır.
// Yere düşüş: vurulan ya da ezilen insan tek seferlik bir klip oynar ve son karede kalır ('olum' vurulup ölenlerde, 'dusme' araç
// çarpanlarda ve sersemleyip kalkanlarda; kalkarken klip geri oynar). Klip assets/karakterler/klipler.json'da varsa (Meshy, tek rig'den bütün tiplere
// dinlenme duruşuna göre aktarılır) o, yoksa bekleme duruşundan kemiklere model uzayında dönme uygulanarak kurulan prosedürel klip.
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
// ortak tek seferlik klipler (tools/blender/ortak_klip.py yazar); dosya eklenince true yapılır (yoksa 404 istemesin)
const ORTAK_VAR=false;let ORTAK=null;
const ortakYukle=()=>ORTAK||(ORTAK=ORTAK_VAR?fetch(U+'klipler.json').then(r=>r.ok?r.json():null).catch(()=>null):Promise.resolve(null));

function b64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}

function yukle(ad){if(YUK[ad])return;YUK[ad]=1;
 Promise.all([fetch(U+ad+'.json').then(r=>r.json()),doku(ad),ortakYukle()]).then(([j,D,O])=>{MOD[ad]=hazirla(j,D,O);surum++;yenile();})
  .catch(e=>console.warn('karakter yüklenemedi: '+ad,e));}

function hazirla(j,D,O){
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
 for(const k of['olum','dusme'])if(!klip[k])klip[k]=(O&&aktar(O,k,j.kemik))||yigilma(j.kemik,klip.dur,k);
 return{g,kemik:j.kemik,klip,D};}

// ------------------------------------------------------------ tek seferlik yere düşme klipleri
// ortak klibi bu iskelete aktar: yerel = dinlenme_hedef · dinlenme_kaynak⁻¹ · yerel_kaynak (kemikler adla eşlenir); kalça yüksekliği boy oranıyla
function aktar(O,k,kemik){const c=O.klip&&O.klip[k];if(!c)return null;const B=kemik.length,SB=O.kemik.length,ix={};O.kemik.forEach((b,i)=>ix[b.ad]=i);
 const q=new Float32Array(c.n*B*4),hy=new Float32Array(c.n),src=b64(c.q,Int16Array),hs=b64(c.hy,Int16Array),a=new THREE.Quaternion(),b=new THREE.Quaternion(),e=new THREE.Quaternion();
 const oran=kemik[0].p[1]/(O.kemik[0].p[1]||1);
 for(let f=0;f<c.n;f++){hy[f]=hs[f]/1000*oran;
  for(let i=0;i<B;i++){const s=ix[kemik[i].ad],o=(f*B+i)*4;e.fromArray(kemik[i].q);
   if(s!=null){const so=(f*SB+s)*4;a.set(src[so]/32767,src[so+1]/32767,src[so+2]/32767,src[so+3]/32767).normalize();b.fromArray(O.kemik[s].q).invert();e.multiply(b.multiply(a));}
   e.toArray(q,o);}}
 for(let f=1;f<c.n;f++)for(let i=0;i<B;i++){const o=(f*B+i)*4,o0=o-B*4;if(q[o]*q[o0]+q[o+1]*q[o0+1]+q[o+2]*q[o0+2]+q[o+3]*q[o0+3]<0)for(let x=0;x<4;x++)q[o+x]=-q[o+x];}
 return{n:c.n,q,hy,sure:c.n/c.fps,adim:1,tek:1};}

// prosedürel yığılma: bekleme duruşunun ilk karesinden. Model uzayı: y yukarı, model +z'ye bakar, +x modelin solu.
// Bir kemiğe model uzayında R uygulamak: yerel' = A⁻¹·R·A·yerel (A: atanın model uzayındaki dönmesi). Önce uzuvlar (dik gövdede),
// en son kalça döner ve bütün gövdeyi sırtüstü yatırır. olum: dizler çözülür, gövde öne çöker, sonra hızlanarak sırtüstü düşer,
// kollar savrulur, baş yana düşer (1,25 sn). dusme: çarpmayla sertçe geriye, kollar başın üstüne savrulur (0,8 sn).
function yigilma(kemik,dur,tur){const B=kemik.length,ad={};kemik.forEach((k,i)=>ad[k.ad.replace(/^.*:/,'')]=i);
 const sure=tur==='olum'?1.25:0.8,n=Math.round(sure*30)+1,q=new Float32Array(n*B*4),hy=new Float32Array(n);
 const q0=dur?dur.q.subarray(0,B*4):Float32Array.from(kemik.flatMap(k=>k.q)),hy0=dur?dur.hy[0]:kemik[0].p[1];
 const L=kemik.map(()=>new THREE.Quaternion()),Wq=kemik.map(()=>new THREE.Quaternion()),R_=new THREE.Quaternion(),A_=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
 const dunya=()=>{for(let i=0;i<B;i++){const a=kemik[i].ata;if(a>=0)Wq[i].multiplyQuaternions(Wq[a],L[i]);else Wq[i].copy(L[i]);}};
 const don=(nm,eks,aci)=>{const i=ad[nm];if(i==null||!aci)return;const a=kemik[i].ata;R_.setFromAxisAngle(eks,aci);
  if(a<0){L[i].premultiply(R_);}else{A_.copy(Wq[a]);L[i].premultiply(A_.clone().invert().multiply(R_).multiply(A_));}dunya();};
 const ez=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 for(let f=0;f<n;f++){const t=f/(n-1)*sure;for(let i=0;i<B;i++)L[i].fromArray(q0,i*4);dunya();let h;
  if(tur==='olum'){const k1=ez(t/0.35),k2=Math.pow(ez((t-0.22)/0.78),1.5),y1=k1*(1-k2);
   don('LeftUpLeg',X,-0.62*y1-0.22*k2);don('RightUpLeg',X,-0.5*y1-0.3*k2);don('LeftLeg',X,1.05*y1+0.3*k2);don('RightLeg',X,0.9*y1+0.45*k2);
   don('RightUpLeg',Z,-0.12*k2);don('LeftUpLeg',Z,0.08*k2);
   don('Spine',X,0.22*y1-0.08*k2);don('Spine1',X,0.15*y1);don('Neck',X,0.25*y1);don('Head',X,0.2*y1);don('Head',Y,0.55*k2);don('Head',Z,0.3*k2);
   don('LeftArm',Z,0.25*y1+1.25*k2);don('LeftArm',X,-0.25*k2);don('RightArm',Z,-0.2*y1-0.95*k2);don('RightArm',X,0.2*k2);
   don('LeftForeArm',Z,0.35*k2);don('RightForeArm',Z,-0.55*k2);
   don('Hips',Z,0.1*k2);don('Hips',X,-1.5*k2);
   h=(hy0*(1-0.27*k1))*(1-k2)+0.13*k2;}
  else{const k1=ez(t/0.12),k2=Math.pow(ez((t-0.06)/0.62),1.3),y1=k1*(1-k2);
   don('LeftUpLeg',X,-0.75*k1*(1-0.6*k2));don('RightUpLeg',X,-0.35*k1-0.15*k2);don('LeftLeg',X,0.5*k1*(1-0.4*k2));don('RightLeg',X,0.25*k1+0.2*k2);
   don('Spine',X,-0.15*k1);don('Neck',X,-0.3*y1+0.1*k2);don('Head',Y,-0.4*k2);
   don('LeftArm',Z,0.6*k1+1.55*k2);don('RightArm',Z,-0.6*k1-1.35*k2);don('LeftArm',X,-0.4*k2);don('RightArm',X,-0.25*k2);
   don('LeftForeArm',Z,0.5*k2);don('RightForeArm',Z,-0.4*k2);
   don('Hips',Z,-0.18*k2);don('Hips',X,-1.52*k2);
   h=hy0*(1-0.1*k1)*(1-k2)+0.13*k2;}
  for(let i=0;i<B;i++)L[i].toArray(q,(f*B+i)*4);hy[f]=h;}
 return{n,q,hy,sure,adim:1,tek:1};}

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
 grp.userData={kr:{ad,M,kem,kok,kp:kem[kok].position.clone(),A:new Float32Array(B*4),Bf:new Float32Array(B*4),klip:'dur',faz:Math.random(),on:null,onFaz:0,kar:1,sonT:-1,sonAdim:0,hiz:0,
  yer:p.down>0?{ad:yerKlip(p),t:99,w:1}:null},legs:[],arms:[]};   // model zaten yerdeyken kurulduysa düşüşü yeniden oynatma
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
 if(yerde(K,p,dt))return;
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

// yere düşen: tek seferlik klip (son karede kalır); sersemleyip kalkan son 0,9 sn'de klibi geri oynar. Klip yoksa false.
const yerKlip=p=>p.ezik||!p.olu?'dusme':'olum';   // p.ezik: araç çarptı (index.html arabaCarp)
function yerde(K,p,dt){if(!(p.down>0)){K.yer=null;if(p.ezik)p.ezik=0;return false;}
 const ad=yerKlip(p),c=K.M.klip[ad];if(!c)return false;
 if(!K.yer||K.yer.ad!==ad)K.yer={ad,t:0,w:0};const Y=K.yer;Y.t+=dt;Y.w=Math.min(1,Y.w+dt/0.1);
 let t=Y.t;if(!p.olu&&p.down<0.9)t=Math.min(t,c.sure*p.down/0.9);
 const B=K.kem.length,f=clamp(t/c.sure,0,1)*(c.n-1),h=ornek(c,f/c.n,K.Bf,B),kp=K.kem[K.kok].position;
 if(Y.w<1){for(let b=0;b<B;b++)THREE.Quaternion.slerpFlat(K.A,b*4,K.A,b*4,K.Bf,b*4,Y.w);kp.set(K.kp.x,kp.y+(h-kp.y)*Y.w,K.kp.z);}
 else{K.A.set(K.Bf);kp.set(K.kp.x,h,K.kp.z);}
 for(let b=0;b<B;b++)K.kem[b].quaternion.fromArray(K.A,b*4);
 K.on=null;K.kar=1;K.klip='dur';K.sonPoz=1;return true;}

// model yüklenince kutu insanları kaldır; sync3 bir sonraki karede yenilerini kurar
function yenile(){if(typeof R3==='undefined'||!R3.scene)return;
 if(R3.peds)for(const[p,o]of[...R3.peds])if(!o.userData.kr){R3.scene.remove(o);R3.peds.delete(p);}
 if(R3.player&&!R3.player.userData.kr){R3.scene.remove(R3.player);R3.player=null;}
 if(typeof OTHERS!=='undefined')for(const o of OTHERS.values())if(!o.car)o.rebuild=1;}

window.KARAKTER={kur,poz,yukle,modeller:MOD,tipler:Object.keys(TIP),yigilma,aktar};
})();
