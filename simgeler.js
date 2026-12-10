'use strict';
// =============================================================== Simge yapılar: hazır modeller (Sketchfab, CC BY 4.0)
// Ayasofya ve Kız Kulesi, tools/blender/simgeler.py ile assets/simgeler/<ad>.json'a çevrilmiş hazır modellerdir
// (kaynak, yazar ve lisans: assets/simgeler/KAYNAK.md; oyunda "Katkıda bulunanlar" ekranında da yazılı).
// Biçim: p Int16 (cm), n Int8, c Uint8 rgb köşe rengi, i indis; gruplar: [başlangıç, sayı, sınıf] (0 gövde, 1 cam).
//
// Ayasofya: OSM'den kurulan cami kütlesinin yerine çizilir (Galata Kulesi gibi). Kaydın parçaları modelin ölçülerine
// çekilir: çatıya çıkma, tırmanma ve harita bu parçaları kullanır. Minarelerin çarpışması modeldeki yerlerine taşınır.
// Kız Kulesi: gerçek yeri haritanın doğu sınırının ≈1,2 km dışında, denizde; tekne ve helikopter oraya gidemez, sis de
// 1 km'de kapanır. Bu yüzden uzak manzara olarak çizilir: model kameradan bakış doğrultusunda 900 m'ye çekilip aynı oranda
// küçültülür (ekranda gerçek yerinde, gerçek boyunda görünür), sis yerine elle pus verilir.
(()=>{
const U='assets/simgeler/';
const S={aya:{r:null,ara:false,o:null},kiz:{o:null},mats:[]};

function b64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
function geo(j){const p=b64(j.p,Int16Array),n=b64(j.n,Int8Array),c=b64(j.c,Uint8Array),ix=b64(j.i,j.i32?Uint32Array:Uint16Array);
 const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/100;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));
 g.setAttribute('normal',new THREE.BufferAttribute(n,3,true));g.setAttribute('color',new THREE.BufferAttribute(c,3,true));
 g.setIndex(new THREE.BufferAttribute(ix,1));for(const[b,say,s]of j.gruplar)g.addGroup(b,say,s);g.computeBoundingSphere();return g;}
const yukle=ad=>fetch(U+ad+'.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});

// ---------------------------------------------------------------- Ayasofya
const AYA=[41.00858,28.98003];
// OSM kaydı: Ayasofya'nın büyük kubbesini (r≥14) taşıyan kayıt
function bul(){const A=S.aya;if(A.ara)return A.r;if(!STATIC.length||typeof P!=='function')return null;A.ara=true;const[gx,gy]=P(AYA[0],AYA[1]);let en=null,ed=30;
 for(const r of STATIC){if(gx<r.x0-40||gx>r.x1+40||gy<r.y0-40||gy>r.y1+40)continue;for(const p of r.parts){if(p.t!=='dome'||p.r<14)continue;const d=Math.hypot(p.x-gx,p.y-gy);if(d<ed){ed=d;en=r;}}}
 if(!en)return null;A.r=en;const k=en.parts.find(p=>p.t==='dome'&&p.r>=14);A.cx=k.x;A.cy=k.y;
 // OSM ekseni: kubbenin altındaki döndürülmüş kutu (Box: ob.ux/uy)
 const kutu=en.parts.find(p=>p.t==='box'&&p.ob&&p.ob.hl>20);A.osmA=kutu?Math.atan2(kutu.ob.uy,kutu.ob.ux):0.59;
 A.taban=en.parts.filter(p=>p.t==='box'&&!p.ob).sort((a,b)=>b.c.length-a.c.length)[0]||null;
 // oyunun kendi koyduğu minare kaideleri (3,4 m kutu): çarpışmaları model yüklenince kaldırılır
 A.eskiMin=en.parts.filter(p=>p.t==='box'&&p.ob&&Math.abs(p.ob.hl-1.7)<0.01&&p.h<4).map(p=>[p.ob.cx,p.ob.cy]);
 return en;}

// model yüklenince: dönüş açısı, minare yerleri ve oyun mantığının kullandığı parçalar
function ayaKur(sc,j){const A=S.aya,r=bul();if(!r)return;const E=j.ek;
 // modelin ekseni (oyun çerçevesinde, 90° belirsiz) OSM eksenine en yakın 90° katına oturur
 const am=E.eksen*Math.PI/180;let at=A.osmA,en=1e9;for(let k=-4;k<=4;k++){const a=A.osmA+k*Math.PI/2,d=Math.abs(Math.atan2(Math.sin(a-am),Math.cos(a-am)));if(d<en){en=d;at=a;}}
 const th=Math.atan2(Math.sin(am-at),Math.cos(am-at)),co=Math.cos(th),si=Math.sin(th),dun=(x,z)=>[A.cx+x*co+z*si,A.cy-x*si+z*co];
 // zemin: modelin oturduğu alanın en alçak noktası (yokuşta havada kalmasın; yukarı yanı biraz gömülür)
 let lo=1e9;for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){const[x,y]=dun(i*22,k*22);lo=Math.min(lo,hAt(x,y));}A.lo=lo;
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x6a4a26,emissiveIntensity:0});S.mats.push({m:mat,k:0.4});
 const me=new THREE.Mesh(geo(j),[mat,mat]);me.castShadow=true;me.receiveShadow=true;
 const gr=new THREE.Group();gr.name='Ayasofya';gr.position.set(A.cx,lo-0.15,A.cy);gr.rotation.y=th;gr.add(me);sc.add(gr);A.o=gr;
 // parçalar: taban (OSM çokgeni) alt dam yüksekliğinde, ortada kubbeyi taşıyan kare, kasnak, kubbe ve dört minare
 const DUV=[206,150,118],KUR=[118,132,142],DAM=[150,156,158],TAS=[230,224,210];
 const ps=[];if(A.taban)ps.push(mkBox(A.taban.c,E.alt_dam,DUV,DAM));
 ps.push(Object.assign(Box(A.cx,A.cy,56,56,E.ust_dam,DUV,DAM,at),{nc:1}));
 ps.push(Object.assign(Cyl(A.cx,A.cy,E.kubbe_r,E.ust_dam,E.kubbe_z,DUV,KUR),{nc:1}),Object.assign(Dome(A.cx,A.cy,E.kubbe_r,E.kubbe_z,KUR),{nc:1}));
 const min=E.minare.map(([x,z])=>dun(x,z));for(const[x,y]of min)ps.push(Cyl(x,y,1.7,0,E.minare_h,TAS,KUR));
 ps.sort((a,b)=>a.top-b.top);r.parts.length=0;r.parts.push(...ps);r.bhT=null;
 // çarpışma: eski minare kaideleri çıkar, yenileri girer
 const ayni=(c,[x,y])=>c.k===1&&Math.abs(c.cx-x)<0.05&&Math.abs(c.cy-y)<0.05;
 for(const q of A.eskiMin){const i=clamp((q[0]/CGC)|0,0,CGW-1),k=clamp((q[1]/CGC)|0,0,CGH-1);
  for(let jj=Math.max(0,k-1);jj<=Math.min(CGH-1,k+1);jj++)for(let ii=Math.max(0,i-1);ii<=Math.min(CGW-1,i+1);ii++){const cell=CGRID[jj*CGW+ii];for(let n=cell.length-1;n>=0;n--)if(ayni(cell[n],q))cell.splice(n,1);}}
 for(const[x,y]of min)addCol({k:0,x,y,r:1.7});}

// ---------------------------------------------------------------- Kız Kulesi (uzak manzara)
const KIZ=[41.021111,29.004056],UZAK=900;
function kizKur(sc,j){const K=S.kiz;[K.x,K.y]=P(KIZ[0],KIZ[1]);
 const govde=new THREE.MeshLambertMaterial({vertexColors:true,fog:false,emissive:0x000000});
 const cam=new THREE.MeshLambertMaterial({vertexColors:true,fog:false,emissive:0x000000});
 K.govde=govde;K.cam=cam;const me=new THREE.Mesh(geo(j),[govde,cam]);me.frustumCulled=false;
 // su halkası: oyunun sisi 1 km'den ötesini gök rengine boyar; ada boşlukta yüzmesin diye çevresine kenara doğru
 // saydamlaşan puslu deniz rengi
 const cv=document.createElement('canvas');cv.width=cv.height=128;const g2=cv.getContext('2d'),rg=g2.createRadialGradient(64,64,0,64,64,64);
 rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(0.35,'rgba(255,255,255,0.9)');rg.addColorStop(1,'rgba(255,255,255,0)');g2.fillStyle=rg;g2.fillRect(0,0,128,128);
 K.su=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,fog:false});
 const su=new THREE.Mesh(new THREE.CircleGeometry(95,40).rotateX(-Math.PI/2),K.su);su.position.y=0.05;su.renderOrder=-1;su.frustumCulled=false;
 const gr=new THREE.Group();gr.name='KizKulesi';gr.rotation.y=0.35;gr.add(su,me);sc.add(gr);K.o=gr;}
const PUS=new THREE.Color(),SICAK=new THREE.Color(0xffb766),GECECAM=new THREE.Color(0xffd28a),DENIZ=new THREE.Color(0x3d8fbf);
function kizGuncel(){const K=S.kiz;if(!K.o||!R3||!R3.camera)return;const c=R3.camera.position;
 const dx=K.x-c.x,dy=-0.25-c.y,dz=K.y-c.z,d=Math.hypot(dx,dy,dz);const uz=Math.min(UZAK,R3.camera.far*0.85),s=d>uz?uz/d:1;   // kalite profili uzak düzlemi kısaltabilir
 K.o.position.set(c.x+dx*s,c.y+dy*s,c.z+dz*s);K.o.scale.setScalar(s);
 // pus: gerçek uzaklıkla artar, rengi göğün (sisin) rengi; gövde rengi o oranda söner
 const k=clamp((d-500)/3200,0.15,0.62),sky=R3.scene.fog?R3.scene.fog.color:PUS;
 K.govde.color.setScalar(1-k);K.govde.emissive.copy(sky).multiplyScalar(k).lerp(SICAK,DARK*0.22);
 K.cam.color.setScalar(1-k);K.cam.emissive.copy(sky).multiplyScalar(k).lerp(GECECAM,DARK*0.9);
 K.su.color.copy(DENIZ).multiplyScalar(1-DARK*0.8).lerp(sky,0.25+k*0.6);}

// ---------------------------------------------------------------- kurulum ve gece
HOOK.sync3.push(sc=>{
 if(!S.yuk){S.yuk=1;
  yukle('ayasofya').then(j=>{S.ayaJ=j;}).catch(e=>console.warn('Ayasofya modeli yüklenemedi',e));
  yukle('kizkulesi').then(j=>{S.kizJ=j;}).catch(e=>console.warn('Kız Kulesi modeli yüklenemedi',e));}
 if(S.ayaJ&&!S.aya.o){ayaKur(sc,S.ayaJ);S.ayaJ=null;}
 if(S.kizJ&&!S.kiz.o){kizKur(sc,S.kizJ);S.kizJ=null;}
 kizGuncel();
 // gece: Ayasofya aşağıdan sıcak ışıkla aydınlatılmış gibi
 const k=DARK;if(S.kSon===k)return;S.kSon=k;for(const q of S.mats)q.m.emissiveIntensity=k*q.k;});

// index.html ve donati.js: Ayasofya'nın OSM kütlesi 3B'de çizilmez (model yerine geçer)
window.SIMGE={S,gizle:r=>r!==null&&bul()===r};
})();
