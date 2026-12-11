'use strict';
// =============================================================== yol boyası: kenar ve orta çizgi, yaya geçidi, dur çizgisi
// Zemin döşemesi (buildGround) 256 m'yi 1024 piksele çiziyor: metre başına 4 piksel. 24 cm'lik orta çizgi tek piksel,
// zebra şeritleri iki piksel kalıyordu; yakından bulanık ve çift çizgi gibi görünüyordu. Bu modül çizgileri o tuvalden
// alıp (katmanlarında boya3 işareti var; 2D harita onları yine tuvalde çizer) zeminin hemen üstüne ince şeritler
// olarak koyar. Doku assets/zemin/cizgi.png: Higgsfield'da üretilen asfalt üstü beyaz çizgi kareleri, saydam ve
// uzunlamasına dikişsiz (tools/zemin/cizgi.ps1). Üst yarı hafif aşınmış çizgi, alt yarı tekerlek izli zebra boyası.
// Her zemin döşemesi kendi çizgilerini tek mesh olarak alır (tek çizim çağrısı), döşeme kalkınca o da gider.
(()=>{
const ARA=1.0;        // çizgi boyunca örnek aralığı (m)
const UL=3.2;         // doku u'su kaç metrede bir tekrarlanır (doku boyuna sıkışık: lekeler çizgi boyunca uzar)
const KENAR_G=0.16,ORTA_G=0.2,ZEB_G=0.45,DUR_G=0.4; // genişlikler (m)
const YUK=0.035;      // zeminden yükseklik (m); ayrıca polygonOffset
const V=[[0.52,0.98],[0.02,0.48]]; // atlas satırları (v aralığı, doku ters çevrilir: üst yarı v 0,5-1): 0 çizgi, 1 zebra
// atlasta çizgi bandı hücre yüksekliğinin ~%62'si (cizgi.ps1: bandın üstüne ve altına %30 pay); şerit genişliği
// o banda denk gelsin diye quad biraz geniş kurulur
const GENIS=0.92/0.625;
let tex=null,mat=null;
function malzeme(){if(mat)return mat;
 tex=new THREE.TextureLoader().load('assets/zemin/cizgi.png');tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.ClampToEdgeWrapping;
 tex.anisotropy=Math.min((R3&&R3.maxAniso)||4,8);
 mat=new THREE.MeshLambertMaterial({map:tex,color:0xd0d0d0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
 return mat;}

// ---------------------------------------------------------------- yolların ızgarası (kesişimde çizgi kesmek için)
// Tuvalde kenar çizgisinin üstüne geniş yolların iç asfaltı (w-1,25) ve otobüs şeridi çizilir: kavşakta kenar çizgisi
// orada kesilir. Aynısı burada: bir örnek noktası bir yolun iç asfaltının içindeyse çizilmez.
const IZ=32;let G=null;
function izgara(){if(G)return G;G=new Map();
 ROADS.forEach((r,id)=>{const w=RW[r.c];let rad;
  if(r.c===7)rad=4;else if(!r.x&&r.c<=3)rad=(w-1.25)/2;else if(!r.x&&r.c<9)rad=-w/2;else return; // eksi: yalnız orta çizgiyi keser
  for(let k=1;k<r.pts.length;k++){const a=r.pts[k-1],b=r.pts[k],R=Math.abs(rad)+1;
   const i0=Math.floor((Math.min(a[0],b[0])-R)/IZ),i1=Math.floor((Math.max(a[0],b[0])+R)/IZ),j0=Math.floor((Math.min(a[1],b[1])-R)/IZ),j1=Math.floor((Math.max(a[1],b[1])+R)/IZ);
   const s=[a[0],a[1],b[0],b[1],rad,id];for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const key=j*4096+i;(G.get(key)||G.set(key,[]).get(key)).push(s);}}});
 return G;}
function uzak2(x,y,s){const dx=s[2]-s[0],dy=s[3]-s[1],L=dx*dx+dy*dy;let t=L?((x-s[0])*dx+(y-s[1])*dy)/L:0;t=t<0?0:t>1?1:t;const ex=s[0]+dx*t-x,ey=s[1]+dy*t-y;return ex*ex+ey*ey;}
// kenar: herhangi bir yolun iç asfaltı; orta: kendi yolu dışında bir yolun asfaltı
function ortulu(x,y,id,orta){const L=izgara().get(Math.floor(y/IZ)*4096+Math.floor(x/IZ));if(!L)return false;
 for(const s of L){if(orta){if(s[5]===id)continue;const r=Math.abs(s[4]);if(uzak2(x,y,s)<r*r)return true;}
  else if(s[4]>0&&uzak2(x,y,s)<s[4]*s[4])return true;}
 return false;}

// ---------------------------------------------------------------- çizgi parçaları, döşemelere dağıtılmış
// parça: {p:[[x,y,nx,ny,u],...], g:genişlik, v:atlas satırı}; döşemeye ilk noktasının döşemesine göre girer
let PARCA=null;
function dosemeAnah(x,y){return clamp(Math.floor(y/TS),0,THh-1)*TW+clamp(Math.floor(x/TS),0,TW-1);}
function koy1(pr){const q=pr.p[0],k=dosemeAnah(q[0],q[1]);(PARCA.get(k)||PARCA.set(k,[]).get(k)).push(pr);}
// uzun çizgi döşeme sınırında bölünür (sınırdaki nokta iki yanda da var): her döşeme yalnız kendi parçasını taşır,
// uzaktaki döşeme kalkınca çizginin yakın kısmı da gitmesin
function koy(pr){const P=pr.p;let bas=0,k0=dosemeAnah(P[0][0],P[0][1]);
 for(let n=1;n<P.length;n++){const k=dosemeAnah(P[n][0],P[n][1]);if(k!==k0){koy1({p:P.slice(bas,n+1),g:pr.g,v:pr.v});bas=n;k0=k;}}
 if(P.length-bas>=2)koy1({p:P.slice(bas),g:pr.g,v:pr.v});}
// bir yol çizgisini (merkezden d kadar kaydırılmış) örnekleyip görünür parçalara böler; kesik çizgi için on/off
function serit(P,d,g,id,orta,kesik){
 // örnek konumları: düz çizgide baştan sona, kesik çizgide her çizgi parçasının içinde (uçlar tam yerinde)
 const araliklar=[];if(kesik){for(let a=0;a<P.len;a+=kesik[0]+kesik[1])araliklar.push([a,Math.min(P.len,a+kesik[0])]);}else araliklar.push([0,P.len]);
 for(const[a,b]of araliklar){let cur=null;const S=[];for(let s=a;s<b-1e-6;s+=ARA)S.push(s);S.push(b);
  for(const s of S){const q=at(P,s),nx=-q[3],ny=q[2],x=q[0]+nx*d,y=q[1]+ny*d;
   if(ortulu(x,y,id,orta)){if(cur&&cur.p.length>=2)koy(cur);cur=null;continue;}
   if(!cur)cur={p:[],g,v:0};cur.p.push([x,y,nx,ny,s/UL]);}
  if(cur&&cur.p.length>=2)koy(cur);}}
// Bütün şehri bir kerede hesaplamak ilk döşemede ~0,3 s takılma yapıyordu: yollar, değdikleri ilk döşeme kurulurken
// işlenir. Parça ilk noktasının döşemesine gider; o döşeme yolun sınır kutusuna değdiği için onu da işletir, sıra fark etmez.
let YT=null;const ISLENDI=new Set();
function hazirla(i,j){if(!PARCA){PARCA=new Map();YT=new Map();
  ROADS.forEach((r,id)=>{if(r.x||r.c>3)return;const b=bbox(r.pts),m=RW[r.c]/2+1;
   for(let jj=Math.floor((b[1]-m)/TS);jj<=Math.floor((b[3]+m)/TS);jj++)for(let ii=Math.floor((b[0]-m)/TS);ii<=Math.floor((b[2]+m)/TS);ii++){
    const k=clamp(jj,0,THh-1)*TW+clamp(ii,0,TW-1);(YT.get(k)||YT.set(k,[]).get(k)).push(id);}});}
 const L=YT.get(j*TW+i);if(!L)return;
 for(const id of L){if(ISLENDI.has(id))continue;ISLENDI.add(id);const r=ROADS[id],w=RW[r.c],P=mkPath(r.pts);if(P.len<2)continue;
  const d=(w-1.075)/2;serit(P,d,KENAR_G,id,false);serit(P,-d,KENAR_G,id,false);
  // şerit ayırıcı (kesik): şeritler kenar çizgileri arasına eşit bölünür, şerit ~3,2-3,4 m.
  // Trafik çift yönlüde eksenden 1,9 m'de, tek yönlüde eksende gider (index.html EDGES lane): tek yönlüde şerit sayısı tektir,
  // araç orta şeridin ortasında kalır, çizginin üstünde değil. 20 m'de 5, 12-14 m'de 3, 10 m'de 3 şerit; çift yönlüde yön başına.
  const ic=w-1.075;
  if(r.o===0){serit(P,0,ORTA_G,id,true,[3,4]);
   const nl=Math.round(ic/2/3.2),lw=ic/2/nl;
   for(let k=1;k<nl;k++){serit(P,k*lw,KENAR_G,id,true,[3,5]);serit(P,-k*lw,KENAR_G,id,true,[3,5]);}}
  else{let nl=Math.round(ic/3.4);if(nl%2===0)nl--;const lw=ic/nl;
   for(let k=1;k<nl;k++)serit(P,-ic/2+k*lw,KENAR_G,id,true,[3,5]);}}}
// zebra ve dur çizgileri window.YOLBOYA'ya sonradan eklenir (levhalar.js, isiklar.js; ikisi de etkilenen zemin
// döşemelerini yeniden kurdurur): her döşeme kurulurken yeni gelenler işlenir
const ISLENEN={zebra:0,dur:0};
// kavşağa iki yol parçasından (ör. çatallanan yol) yaklaşılınca levhalar.js aynı yere iki zebra koyuyor (2160'tan 135'i);
// tuvalde bulanıkken fark edilmiyordu, keskin şeritte zikzak gibi görünüyor: 6 m içinde ikincisi atlanır
const ZK=new Map(),zAnah=(x,y)=>Math.floor(y/8)*8192+Math.floor(x/8);
function zebraVar(x,y){for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=ZK.get(zAnah(x+a*8,y+b*8));if(L)for(const q of L)if(Math.hypot(q[0]-x,q[1]-y)<6)return true;}
 const k=zAnah(x,y);(ZK.get(k)||ZK.set(k,[]).get(k)).push([x,y]);return false;}
// iki uç arası düz parça, zemine otursun diye metrede bir ara noktayla
function duz(x0,y0,x1,y1,nx,ny,u0,u1,g){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0))),p=[];
 for(let k=0;k<=n;k++){const t=k/n;p.push([x0+(x1-x0)*t,y0+(y1-y0)*t,nx,ny,u0+(u1-u0)*t]);}koy({p,g,v:1});}
function ekler(){const B=window.YOLBOYA;if(!B)return;
 // zebra: yol yönünde 2,5 m'lik şeritler, yol boyunca değil enine dizilir (levhalar.js'in tuvaldeki düzeni)
 for(;ISLENEN.zebra<B.zebra.length;ISLENEN.zebra++){const[x,y,dx,dy,w]=B.zebra[ISLENEN.zebra],nx=-dy,ny=dx,h=w/2-0.5;if(zebraVar(x,y))continue;
  for(let t=-h;t<=h+0.01;t+=0.85){const cx=x+nx*t,cy=y+ny*t,u0=Math.abs(cx*0.37+cy*0.61)%1;
   duz(cx-dx*1.25,cy-dy*1.25,cx+dx*1.25,cy+dy*1.25,nx,ny,u0,u0+2.5/UL*1.6,ZEB_G);}}
 for(;ISLENEN.dur<B.dur.length;ISLENEN.dur++){const[x0,y0,x1,y1]=B.dur[ISLENEN.dur],L=Math.hypot(x1-x0,y1-y0)||1,dx=(x1-x0)/L,dy=(y1-y0)/L,u0=Math.abs(x0*0.29)%1;
  duz(x0,y0,x1,y1,-dy,dx,u0,u0+L/UL,DUR_G);}}

// ---------------------------------------------------------------- döşeme meshi
function kur(zemin,i,j){if(typeof ROADS==='undefined')return;const t0=performance.now();hazirla(i,j);ekler();Y.sure=Math.max(Y.sure,performance.now()-t0);const L=PARCA.get(j*TW+i);if(!L||!L.length)return;
 const P=[],U=[],I=[],ox=i*TS+TS/2,oz=j*TS+TS/2;let n=0;
 for(const pr of L){const hw=pr.g*GENIS/2,[v0,v1]=V[pr.v];
  for(let k=0;k<pr.p.length;k++){const[x,y,nx,ny,u]=pr.p[k];
   for(const[sg,v]of[[-1,v0],[1,v1]]){const X=x+nx*hw*sg,Z=y+ny*hw*sg;P.push(X-ox,hAt0(X,Z)+YUK,Z-oz);U.push(u,v);}
   if(k>0){const a=n-2,b=n-1,c=n,d=n+1;I.push(a,b,c,b,d,c);}n+=2;}} // yukarı bakan yüzler
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 geo.setIndex(n>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));
 geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,malzeme());m.renderOrder=1;m.receiveShadow=true;m.name='yolcizgi';
 // zemin döşemesine bağlı: döşeme sahneden kalkınca şerit de gider, geometrisi bırakılır
 zemin.add(m);zemin.addEventListener('removed',()=>geo.dispose());}
// sure: en uzun döşeme hazırlığı (ms)
const Y=window.YOLCIZGI={kur,sure:0,parca:()=>{let s=0;if(PARCA)for(const L of PARCA.values())s+=L.length;return s;}};
})();
