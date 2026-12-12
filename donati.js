'use strict';
// =============================================================== sokak donatısı ve cephe ayrıntıları
// Modeller Blender'da kurulur (tools/blender/donati.py → assets/donati.json); hepsi tek doku atlasını
// (assets/donati.jpg, Higgsfield) paylaşır. Her model türü tek bir InstancedMesh'tir: sahneye tür başına
// bir çizim çağrısı eklenir ve yalnız oyuncunun çevresindeki örnekler doldurulur (mobilde daha dar).
// Yerleşim kurallarla, yol grafiğinden, meydanlardan ve bina cephelerinden çıkarılır:
//  · yol lambaları: ana caddede (sınıf ≤2) çift kollu gri lamba, diğer yollarda ve yaya yollarında fenerli dökme lamba
//  · yaya yolu ve meydanlarda bank + çöp kutusu, meydan kenarında baba sırası, meydanda simit arabası
//  · ana caddede büfe ve otobüs durağı, mahalle sokağında çöp konteyneri, cami ve meydan yakınında çeşme
//  · cephede klima (pencere araları), dükkân katında tente, eski semtlerde ahşap cumba, düz çatıda uydu çanağı
// Gece lambaların camı yanar, çevresine ışık halesi ve yere ışık havuzu düşer (gerçek ışık yok: ucuz).
(()=>{
const U='assets/';
// Model setleri: her setin kendi JSON'u ve atlası var. İkinci set İstanbul proplarıdır (tools/blender/istanbul.py; köşe renkli,
// tabela gruplu, sayıları tam sayıya yuvarlanmış: q). Yerleşimini semtler.js yapar. Setler birleşik tek tabloda (MOD) durur.
const SET=[{json:'donati.json',atlas:'donati.jpg'},{json:'istanbul.json',atlas:'istanbul.jpg',renkli:true}];
let MOD=null,KURULDU=false;
Promise.all(SET.map((S,si)=>fetch(U+S.json).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{S.q=j.q||null;for(const t in j.modeller)j.modeller[t].s=si;return j.modeller;})
  .catch(e=>{console.warn('donatı modelleri yüklenemedi',S.json,e);return{};})))
 .then(L=>{MOD=Object.assign({},...L);});

// ---------------------------------------------------------------- yardımcılar
const hs=(x,y,k)=>{let h=Math.imul((x*73.13|0)^Math.imul(y*91.7|0,0x27d4eb2d)^(k*0x9e3779b1|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;};
function bosYer(x,y,r=0.4){try{const m=mb(x,y);if(!(m&1)||(m&2))return false;const p=pushCircle(x,y,r);return !(p[0]||p[1]);}catch(e){return false;}}
const G=64,IZG=new Map();   // yerleşim ızgarası: hücre → örnekler
const TUR={};               // tür → {L:[örnekler], ...}
const UZAK=[];              // görünme yarıçapı ızgara taramasından büyük olanlar (anıtlar, bayrak direkleri): her doldurmada tek tek bakılır
const ekle=(t,x,y,a,o={})=>{const p=Object.assign({t,x,y,a},o),j=MOD&&MOD[t];if(p.u===undefined&&j&&j.uzak)p.u=j.uzak;
 if(p.u>230){UZAK.push(p);return p;}
 const k=((x/G)|0)+':'+((y/G)|0);let c=IZG.get(k);if(!c)IZG.set(k,c=[]);c.push(p);return p;};
// aynı türden iki örnek r metreden yakın düşmesin
const IZ=new Map();function yakin(t,x,y,r){const k=t+':'+((x/r)|0)+':'+((y/r)|0);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const q=IZ.get(t+':'+(((x/r)|0)+i)+':'+(((y/r)|0)+j));if(q&&Math.hypot(q[0]-x,q[1]-y)<r)return true;}
 IZ.set(k,[x,y]);return false;}
const cember=(x,y,r)=>addCol({k:0,x,y,r,st:0});
const kutuC=(x,y,a,hl,hw)=>addCol({k:1,cx:x,cy:y,ux:Math.cos(a),uy:Math.sin(a),hl,hw,st:0});
// yol kenarında, yolun sağında ya da solunda kaldırım noktası; yön: modelin önü yola baksın
function kenar(P,s,taraf,w,ek){const q=at(P,s),rx=-q[3]*taraf,ry=q[2]*taraf;
 for(const o of[w+ek,w+ek+0.6,w+ek-0.3,w+ek+1.2]){const x=q[0]+rx*o,y=q[1]+ry*o;if(bosYer(x,y))return{x,y,a:Math.atan2(-rx,-ry),dx:q[2],dy:q[3]};}return null;}

// ---------------------------------------------------------------- yerleşim (bir kez, harita kurulunca)
function kur(){
 const D=window.MAPDATA;
 // yol lambaları, büfe, durak, konteyner (yalnız araç yolları)
 EDGES.forEach((e,ei)=>{const P=e.P,L=P.len,w=RW[e.c]/2,c=e.c;if(L<8)return;
  if(window.KULECADDELERI&&KULECADDELERI.some(C=>C.yakinNokta(EMID[ei][0],EMID[ei][1]).d<4))return;   // kuleye bakan caddelerde duvar fenerleri var (kulecaddeleri.js)
  const ana=c<=2,ara=c>=4;
  const ad=ana?31:c===3?27:30,tur=ana?'cadde':'fener';
  for(let s=ad*0.5,i=0;s<L-3;s+=ad,i++){
   const taraf=ana||hs(ei,i,1)<0.5?(i%2?1:-1):(ei%2?1:-1);
   const p=kenar(P,s,taraf,w,ana?0.7:0.45);if(!p||yakin(tur,p.x,p.y,ana?16:13))continue;
   ekle(tur,p.x,p.y,p.a);cember(p.x,p.y,0.16);
   if(ana&&e.o===0&&w>=6){const q=kenar(P,s,-taraf,w,0.7);if(q&&!yakin(tur,q.x,q.y,16)){ekle(tur,q.x,q.y,q.a);cember(q.x,q.y,0.16);}}}
  if(ana&&L>60)for(let s=40,i=0;s<L-20;s+=130,i++){const r=hs(ei,i,2);
   if(r<0.35){const p=kenar(P,s,i%2?1:-1,w,1.4);if(p&&!yakin('durak',p.x,p.y,180)&&bosYer(p.x,p.y,1.5)){ekle('durak',p.x,p.y,p.a);kutuC(p.x-Math.sin(p.a)*0.6,p.y-Math.cos(p.a)*0.6,-p.a,1.5,0.12);}}
   else if(r<0.6){const p=kenar(P,s,i%2?-1:1,w,1.5);if(p&&!yakin('bufe',p.x,p.y,160)&&bosYer(p.x,p.y,1.4)){ekle('bufe',p.x,p.y,p.a);kutuC(p.x,p.y,-p.a,1.15,0.85);}}}
  if(ara&&L>30)for(let s=18,i=0;s<L-10;s+=55,i++){if(hs(ei,i,3)>0.55)continue;const p=kenar(P,s,i%2?1:-1,w,0.55);
   if(p&&!yakin('konteyner',p.x,p.y,45)&&bosYer(p.x,p.y,0.8)){ekle('konteyner',p.x,p.y,Math.atan2(-p.dy,p.dx));kutuC(p.x,p.y,Math.atan2(p.dy,p.dx),0.68,0.55);}}
  // ana caddede belli aralıkla çöp kutusu
  if(c<=3&&L>40)for(let s=25,i=0;s<L-10;s+=85,i++){const p=kenar(P,s,i%2?-1:1,w,0.5);if(p&&!yakin('cop',p.x,p.y,50))ekle('cop',p.x,p.y,p.a);}});
 // yaya yolları: fener, bank, çöp kutusu
 for(const r of ROADS){if(r.c!==8||r.gd||!r.pts||r.pts.length<2)continue;const P=mkPath(r.pts),L=P.len,w=RW[r.c]/2;if(L<10)continue;   // r.gd: kuleye bakan caddeler kendi fenerlerini koyar (kulecaddeleri.js)
  for(let s=8,i=0;s<L-4;s+=22,i++){const p=kenar(P,s,i%2?1:-1,w,-0.6);if(p&&!yakin('fener',p.x,p.y,13)){ekle('fener',p.x,p.y,p.a);cember(p.x,p.y,0.16);}}
  for(let s=18,i=0;s<L-8;s+=48,i++){const p=kenar(P,s,i%2?-1:1,w,-0.4);if(!p||yakin('bank',p.x,p.y,24))continue;ekle('bank',p.x,p.y,p.a);
   const ox=Math.cos(p.a)*1.4,oy=-Math.sin(p.a)*1.4;if(bosYer(p.x+ox,p.y+oy))ekle('cop',p.x+ox,p.y+oy,p.a);}}
 // meydanlar: kenarda bank ve baba, içeride simit arabası ve çeşme
 if(D&&D.plaza)D.plaza.forEach((pz,pi)=>{const[pts]=dec(pz,0),n=pts.length;if(n<3)return;let cx=0,cy=0;for(const q of pts){cx+=q[0];cy+=q[1];}cx/=n;cy/=n;
  for(let k=0;k<n;k++){const a=pts[k],b=pts[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3)continue;const ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;
   // içe dönük normal: merkeze bakan taraf
   let nx=-uy,ny=ux;if((cx-a[0])*nx+(cy-a[1])*ny<0){nx=-nx;ny=-ny;}
   const dis=(x,y)=>mb(x-nx*1.6,y-ny*1.6)&2;   // dış tarafta araç yolu var mı
   for(let s=1.2;s<L-1;s+=2.4){const x=a[0]+ux*s+nx*0.6,y=a[1]+uy*s+ny*0.6;if(dis(x,y)&&bosYer(x,y,0.15)&&!yakin('baba',x,y,2)){ekle('baba',x,y,0);cember(x,y,0.12);}}
   for(let s=6;s<L-4;s+=16){if(hs(pi,k*31+s,4)<0.45)continue;const x=a[0]+ux*s+nx*2.2,y=a[1]+uy*s+ny*2.2;
    if(bosYer(x,y,0.6)&&!yakin('bank',x,y,9))ekle('bank',x,y,Math.atan2(nx,ny));}}
  if(hs(pi,0,5)<0.8){const q=bosNokta(cx,cy,3,18,1.0,pi);if(q){ekle('simit',q[0],q[1],hs(pi,1,6)*TAU);cember(q[0],q[1],0.75);}}
  if(hs(pi,0,7)<0.35){const q=bosNokta(cx,cy,4,22,1.3,pi+9);if(q){const a=hs(pi,2,8)*TAU;ekle('cesme',q[0],q[1],a);kutuC(q[0],q[1],-a,1.0,0.5);}}});
 // simge yerler: camilerin önüne çeşme, kalabalık yerlere simitçi
 for(const l of (typeof LANDMARKS!=='undefined'?LANDMARKS:[])){const cami=/Cami|Camii/.test(l.n),k=(l.x*7+l.y)|0;
  if(cami){const q=bosNokta(l.x,l.y,18,45,1.3,k);if(q&&!yakin('cesme',q[0],q[1],40)){const a=Math.atan2(l.x-q[0],l.y-q[1]);ekle('cesme',q[0],q[1],a+Math.PI);kutuC(q[0],q[1],-a,1.0,0.5);}}
  const q=bosNokta(l.x,l.y,14,40,1.0,k+3);if(q&&!yakin('simit',q[0],q[1],30)){ekle('simit',q[0],q[1],hs(k,0,9)*TAU);cember(q[0],q[1],0.75);}}
 // İstanbul propları (semtler.js) ve başka modüllerin yerleşim kuralları
 for(const f of KURUCU)try{f();}catch(e){console.warn('donatı kurucusu',e);}
 let say=UZAK.length;for(const c of IZG.values())say+=c.length;
 window.DONATI.say=say;}
const KURUCU=[],CEPHEK=[];
function bosNokta(cx,cy,r0,r1,r,tohum){for(let k=0;k<24;k++){const a=hs(tohum,k,11)*TAU,d=r0+hs(tohum,k,12)*(r1-r0),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;if(bosYer(x,y,r))return[x,y];}return null;}

// ---------------------------------------------------------------- cephe ayrıntıları (döşeme başına, ilk ihtiyaçta)
const CEP=new Map();
const ESKI=(x,y)=>x<4300&&y<2600;   // Fatih, Zeyrek, Fener, Balat, Ayvansaray: cumbalı eski mahalleler
const PASTEL=[[0.98,0.86,0.55],[0.96,0.72,0.66],[0.7,0.88,0.78],[0.93,0.78,0.52],[0.72,0.82,0.95],[1,1,1]];
function cephe(k){if(CEP.has(k))return CEP.get(k);const list=R3.bt[k],out=[];CEP.set(k,out);if(!list)return out;
 for(const r of list){if(r.gizli||(window.GALATA&&GALATA.gizle&&GALATA.gizle(r))||(window.SIMGE&&SIMGE.gizle(r)))continue;
  const bx=(r.x0+r.x1)/2,by=(r.y0+r.y1)/2,bh=binaH(r);
  for(const p of r.parts){if(p.t!=='box'||p.z0||p.gd)continue;const c=p.c,n=c.length,H=p.h;if(n>40||H<5||H>34)continue;
   const zs=p.shop&&H>6?3.6:0;let run=0;
   // bina tipi (index.html BTIP): pencere aralığı ve kat yüksekliği cephe dokusuyla aynı; cumba yalnız cumbalı tiplerde, klima tipin sıklığıyla
   const T=typeof BTIP!=="undefined"&&p.tip!=null?BTIP[p.tip]:null,BAY=p.bay||3.2,KAT=p.kat||3.1,eski=T?!!T.cumba&&!T.erker:ESKI(bx,by),klimaK=T?T.klima??1:1;
   for(let i=0;i<n;i++){const a=c[i],b=c[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const r0=run;run+=L;if(L<2.4||i===p.sagir)continue;   // sağır kenar (Kadıköy mural binası): donatı yok
    const nx=p.nr[i*2],ny=p.nr[i*2+1],ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,yaw=Math.atan2(nx,ny),hh=hs(a[0],a[1],i);
    const nokta=(s,z)=>({x:a[0]+ux*s+nx*0.02,y:a[1]+uy*s+ny*0.02,z:bh+z,a:yaw});
    // dış kurallar (semtler.js): cepheye asılan bayrak, saksı, nazar boncuğu
    for(const f of CEPHEK)f({out,nokta,p,r,i,a,b,L,nx,ny,hh,zs,H,KAT,BAY,bx,by,T});
    // tente: dükkân katının üstünde, cephe boyunca
    if(zs&&L>=2.6&&hh<0.7){const q=nokta(L/2,zs-0.12);q.sx=L-0.5;q.t=hs(a[1],a[0],3)<0.5?'tente_k':'tente_m';out.push(q);}
    if(!p.win)continue;
    const katlar=Math.floor((H-(p.par||0))/KAT);
    // pencere sütunları: binaları kuran buildBld ile aynı kural (kenara tam sayıda aralık; kısa kenarda kesintisiz akış)
    const tam=L>=BAY*0.55,nb=tam?Math.max(1,Math.round(L/BAY)):0,ar=tam?L/nb:BAY,s0=tam?0:Math.ceil(r0/BAY)*BAY-r0;
    // cumba: cumbalı tiplerde (tipsiz binada eski mahallelerde) birinci katta, bir pencere sütununu örter
    if(eski&&!zs&&katlar>=2&&L>=4.5&&hh>0.55){const m=tam?nb:Math.floor((L-2.4)/BAY),j=Math.floor(hs(b[0],b[1],5)*Math.max(1,m)),s=s0+j*ar+ar/2;
     if(s>1.2&&s<L-1.2){const q=nokta(s,KAT+0.1);q.t='cumba';q.renk=PASTEL[(hs(a[0],b[1],6)*PASTEL.length)|0];out.push(q);}}
    // klima: pencere aralarında, rastgele katlarda (tipin klima sıklığıyla)
    for(let s=s0;s<L-0.5;s+=ar){if(s<0.5)continue;for(let f=zs?1:0;f<katlar;f++){if(f===0&&!zs&&hs(s,f,7)<0.7)continue;
     if(hs(a[0]+s,a[1]+f,8)<1-0.12*klimaK)continue;const q=nokta(s,zs?zs+(f-1)*KAT+0.85:f*KAT+0.9);q.t='klima';out.push(q);}}}
   // uydu çanağı: düz çatıda
   if(p.rs!=='hip'&&hs(bx,by,9)<0.55){let cx=0,cy=0;for(const q of c){cx+=q[0];cy+=q[1];}cx/=n;cy/=n;
    const q0=c[(hs(by,bx,10)*n)|0],t=0.25+hs(bx,by,11)*0.4;out.push({t:'canak',x:cx+(q0[0]-cx)*t,y:cy+(q0[1]-cy)*t,z:bh+H,a:hs(bx,by,12)*TAU});}}}
 return out;}

// ---------------------------------------------------------------- 3D
const KAP={fener:1400,cadde:900,bank:700,cop:600,konteyner:500,baba:1500,simit:120,bufe:120,durak:120,cesme:120,klima:5000,canak:900,tente_k:900,tente_m:900,cumba:900};
const GOLGE={bufe:1,durak:1,simit:1,cesme:1,konteyner:1,cadde:1,fener:1};
let M=null;
// İstanbul seti (istanbul.json): köşeler indisli, diziler base64 ikili: p Int16 (÷pq: model başına mm ya da cm), n Int8 (÷127),
// uv Uint16 (÷8192), c Uint8 köşe rengi (÷100), i Uint16/Uint32. Eski set (donati.json) düz sayı dizisidir.
function b64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
function geo(j,q,pq){const g=new THREE.BufferGeometry(),A=(a,n)=>g.setAttribute(a[0],new THREE.BufferAttribute(a[1],n));
 if(typeof j.p==='string'){const f=(a,k)=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=a[i]/k;return o;};
  A(['position',f(b64(j.p,Int16Array),pq||1000)],3);A(['normal',f(b64(j.n,Int8Array),q.n)],3);A(['uv',f(b64(j.uv,Uint16Array),q.uv)],2);if(j.c)A(['color',f(b64(j.c,Uint8Array),q.c)],3);
  g.setIndex(new THREE.BufferAttribute(b64(j.i,j.nv<65536?Uint16Array:Uint32Array),1));}
 else{A(['position',new Float32Array(j.p)],3);A(['normal',new Float32Array(j.n)],3);A(['uv',new Float32Array(j.uv)],2);}
 g.computeBoundingSphere();return g;}
function hale(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'rgba(255,236,190,1)');r.addColorStop(0.25,'rgba(255,214,140,0.55)');r.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=r;x.fillRect(0,0,64,64);
 const t=new THREE.CanvasTexture(c);return t;}
function kur3(){if(M||!MOD||typeof R3==='undefined'||!R3)return;
 const an=Math.min(4,R3.renderer.capabilities.getMaxAnisotropy()),tl=new THREE.TextureLoader();
 // set başına iki malzeme: gövde (ışık alır) ve gece yanan cam; köşe renkli sette renk dokuyla çarpılır
 for(const S of SET){const at=tl.load(U+S.atlas);at.encoding=R3.renderer.outputEncoding;at.anisotropy=an;
  S.govde=new THREE.MeshLambertMaterial({map:at,vertexColors:!!S.renkli});S.cam=new THREE.MeshBasicMaterial({map:at,color:0x9a9488,vertexColors:!!S.renkli});}
 const grup=new THREE.Group();grup.name='donati';M={grup,govde:SET[0].govde,cam:SET[0].cam,ag:{},isik:{},tab:{}};
 // tabela yüzleri: yazılar tuvale çizilir (semtler.js), bütün tabelalar tek dokuyu paylaşır
 const tt=window.SEMTLER&&SEMTLER.tabelaDoku?SEMTLER.tabelaDoku(R3.renderer):null;
 if(tt){M.tabM=new THREE.MeshLambertMaterial({map:tt,emissive:0xffffff,emissiveMap:tt,emissiveIntensity:0});}
 const mob=isTouch;
 for(const t in MOD){const j=MOD[t];if(!j.g)continue;const S=SET[j.s||0],k0=j.kap||KAP[t]||100,kap=mob?Math.ceil(k0*0.5):k0;
  const m=new THREE.InstancedMesh(geo(j.g,S.q,j.pq),S.govde,kap);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=!mob&&!!(j.golge||GOLGE[t]);m.receiveShadow=false;
  if(t==='cumba'||S.renkli){m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(kap*3).fill(1),3);}
  grup.add(m);M.ag[t]=m;
  if(j.isik){const mi=new THREE.InstancedMesh(geo(j.isik,S.q,j.pq),S.cam,kap);mi.count=0;mi.visible=false;mi.frustumCulled=false;grup.add(mi);M.isik[t]=mi;}
  if(j.tab&&M.tabM){const mt=new THREE.InstancedMesh(geo(j.tab,S.q,j.pq),M.tabM,kap);mt.count=0;mt.visible=false;mt.frustumCulled=false;grup.add(mt);M.tab[t]=mt;}}
 // gece: lambaların halesi (nokta bulutu) ve yerdeki ışık havuzu
 const NH=mob?500:1400;
 M.haleG=new THREE.BufferGeometry();M.haleG.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(NH*3),3));M.haleG.setDrawRange(0,0);
 M.haleM=new THREE.PointsMaterial({map:hale(),size:2.6,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0});
 M.hale=new THREE.Points(M.haleG,M.haleM);M.hale.frustumCulled=false;grup.add(M.hale);
 const hv=new THREE.CircleGeometry(1,20);hv.rotateX(-Math.PI/2);
 M.havuzM=new THREE.MeshBasicMaterial({map:hale(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,polygonOffset:true,polygonOffsetFactor:-2});
 M.havuz=new THREE.InstancedMesh(hv,M.havuzM,NH);M.havuz.count=0;M.havuz.frustumCulled=false;M.havuz.renderOrder=2;grup.add(M.havuz);
 M.NH=NH;R3.scene.add(grup);}

// her örneğin dünya matrisi (ilk görünüşte hesaplanır)
const O=new THREE.Object3D(),V=new THREE.Vector3();
// p.z: mutlak yükseklik (cephe ayrıntıları) · p.dz: zeminden yükseklik · p.s: ölçek · p.sx: yalnız eninde ölçek (tente, sokağa gerilen ip)
function matris(p){if(p.m)return p.m;let z=p.z;if(z===undefined){z=hAt(p.x,p.y);if(p.t==='baba'||p.t==='cop'||p.t==='bank')z=Math.max(z,hAt(p.x+0.3,p.y+0.3));if(p.dz)z+=p.dz;}
 const s=p.s||1;O.position.set(p.x,z,p.y);O.rotation.set(0,p.a,0);O.scale.set((p.sx||1)*s,s,s);O.updateMatrix();p.m=O.matrix.clone();return p.m;}

let sonX=1e9,sonY=1e9;
function doldur(cx,cy){const mob=isTouch,Rs=mob?90:150,Rl=mob?150:240,Rc=mob?70:115,sayac={};const kap=t=>M.ag[t].instanceMatrix.count;
 for(const t in M.ag)sayac[t]=0;const isikS={};for(const t in M.isik)isikS[t]=0;const tabS={};for(const t in M.tab)tabS[t]=0;let nh=0,nv=0;
 const hp=M.haleG.attributes.position.array,koy=(t,p)=>{const m=M.ag[t];if(!m||sayac[t]>=kap(t))return;const mx=matris(p);m.setMatrixAt(sayac[t],mx);
   if(m.instanceColor){const c=p.renk;if(c)m.instanceColor.setXYZ(sayac[t],c[0],c[1],c[2]);else m.instanceColor.setXYZ(sayac[t],1,1,1);}sayac[t]++;
   const mt=M.tab[t];if(mt)mt.setMatrixAt(tabS[t]++,mx);
   const mi=M.isik[t];if(mi){mi.setMatrixAt(isikS[t]++,mx);const j=MOD[t];
    if(j.nokta)for(const q of j.nokta){if(nh>=M.NH)break;V.set(q[0],q[1],q[2]).applyMatrix4(mx);hp[nh*3]=V.x;hp[nh*3+1]=V.y;hp[nh*3+2]=V.z;nh++;
     if(nv<M.NH&&(t==='fener'||t==='cadde')){const r=t==='cadde'?7:4.2;O.position.set(V.x,mx.elements[13]+0.06,V.z);O.rotation.set(0,0,0);O.scale.set(r,1,r);O.updateMatrix();M.havuz.setMatrixAt(nv++,O.matrix);}}}};
 const i0=((cx-Rl)/G)|0,i1=((cx+Rl)/G)|0,j0=((cy-Rl)/G)|0,j1=((cy+Rl)/G)|0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=IZG.get(i+':'+j);if(!c)continue;
  for(const p of c){const d=Math.hypot(p.x-cx,p.y-cy),lamba=p.t==='fener'||p.t==='cadde';if(d>(lamba?Rl:p.u?Math.min(p.u,Rl):Rs))continue;koy(p.t,p);}}
 // uzaktan görünenler: anıtlar, bayrak direkleri, totemler
 const uk=mob?0.6:1;for(const p of UZAK)if(Math.hypot(p.x-cx,p.y-cy)<p.u*uk)koy(p.t,p);
 // cephe: yakındaki bina döşemeleri
 const ti0=Math.max(0,Math.floor((cx-Rc)/TS)),ti1=Math.min(TW-1,Math.floor((cx+Rc)/TS)),tj0=Math.max(0,Math.floor((cy-Rc)/TS)),tj1=Math.min(THh-1,Math.floor((cy+Rc)/TS));
 for(let j=tj0;j<=tj1;j++)for(let i=ti0;i<=ti1;i++)for(const p of cephe(j*TW+i)){if(Math.abs(p.x-cx)>Rc||Math.abs(p.y-cy)>Rc)continue;koy(p.t,p);}
 // yalnız dolu kısım GPU'ya gönderilsin (tampon kapasitesi binlerce örnek)
 const yukle=(a,n,k)=>{a.updateRange.offset=0;a.updateRange.count=n*k;a.needsUpdate=true;};
 for(const t in M.ag){const m=M.ag[t];m.count=sayac[t];m.visible=sayac[t]>0;yukle(m.instanceMatrix,sayac[t],16);if(m.instanceColor)yukle(m.instanceColor,sayac[t],3);}
 for(const t in M.isik){const m=M.isik[t];m.count=isikS[t];m.visible=isikS[t]>0;yukle(m.instanceMatrix,isikS[t],16);}
 for(const t in M.tab){const m=M.tab[t];m.count=tabS[t];m.visible=tabS[t]>0;yukle(m.instanceMatrix,tabS[t],16);}
 M.haleG.setDrawRange(0,nh);yukle(M.haleG.attributes.position,nh,3);M.havuz.count=nv;yukle(M.havuz.instanceMatrix,nv,16);
 window.DONATI.gorunur=sayac;}

function gece(){const k=typeof DARK==='number'?DARK:0;
 for(const S of SET)S.cam.color.setRGB(0.6+k*0.4,0.58+k*0.4,0.53+k*0.37);if(M.tabM)M.tabM.emissiveIntensity=k*0.55;M.haleM.opacity=k*0.95;M.havuzM.opacity=k*0.42;M.hale.visible=k>0.02&&M.haleG.drawRange.count>0;M.havuz.visible=k>0.02&&M.havuz.count>0;}

HOOK.sync3.push(()=>{if(!MOD||!(typeof EDGES!=='undefined'&&EDGES.length))return;
 if(!KURULDU){KURULDU=true;try{kur();}catch(e){console.warn('donatı yerleşimi',e);}}
 if(!M)kur3();if(!M)return;
 const v=V3();M.grup.visible=v;if(!v)return;
 const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y;
 if(Math.hypot(px-sonX,py-sonY)>15){sonX=px;sonY=py;doldur(px,py);}
 gece();});

// başka modüller de buraya donatı koyabilir (istiklal.js): ekle(tür,x,y,a), çarpışma için cember/kutuC
// kurucu(f): yerleşim kuralı (harita hazır olunca, donatının kendi kurallarından sonra bir kez çağrılır) · cepheKural(f): cephe kenarı başına kural
window.DONATI={yeniden:()=>{sonX=1e9;},cephe,get M(){return M;},get MOD(){return MOD;},IZG,UZAK,say:0,gorunur:null,ekle,cember,kutuC,yakin,bosYer,kenar,bosNokta,hs,
 kurucu:f=>KURUCU.push(f),cepheKural:f=>CEPHEK.push(f)};
})();
