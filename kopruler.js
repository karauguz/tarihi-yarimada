'use strict';
/* Köprüler: Galata ve Atatürk (Unkapanı) köprüleri suyun üstünde, gerçekteki gibi yüksekte durur.
   Güverte denizden ≈12 m yüksekte; iki kıyıdan ≈95 m'lik rampayla çıkılır. Vapurlar, tekneler ve yüzen oyuncu altından geçer.
   Yükseklik: adı "Köprüsü" olan yolların suyun üstündeki kısmı, yanlarındaki yaya yolları ve tramvay hattı bir köprü kümesidir.
   Kümenin ekseni boyunca güverte yüksekliği hesaplanır, 1 m'lik ızgaraya yazılır; index.html'deki hAt() bunu araziye ekler
   (araçlar, yayalar, tramvay, helikopter ve paraşüt güverteye basar). Zemin döşemesi hAt0() ile suda kalır, köprünün altındaki yol boyası silinir.
   3D: güverte (üstü yolların kendi dokusu), yan kirişler, korkuluk, fener direkleri ve sudaki ayaklar. Ayaklar vapur rotalarına konmaz;
   tekneler ve yüzen oyuncu ayaklara çarpar (ulasim.js KOPRU.ayaklar'a bakar). */
(function(){
const H_UST=12,RAMPA=95,ADIM=2,KALIN=1.5,PX=4;
// Asma köprüler: Boğaziçi (15 Temmuz Şehitler) Köprüsü. Güverte yalnız denizin üstünde (karada altından sahil yolu geçer, hAt katman bilmez);
// ortada h m, kıyılardan uzun rampa. Denizde ayak yok: iki kıyıda kule (kule m), ana kablolar ve askı halatları.
const OZEL={'15 Temmuz Şehitler Köprüsü':{h:40,rampa:330,ayaksiz:true,asma:true,kule:165}};
const K={kume:[],ayaklar:[],sil:[],hazir:false,ozel:{}};   // ozel[ad]: {H, RAMPA, hazir(c), kur3(sc,c)}: ayrıntılı modeli kendi dosyasında olan köprü (galatakoprusu.js)
const suMu=(x,y)=>x>8&&y>8&&x<WX-8&&y<WY-8&&(mb(x,y)&8)===0;
const ss=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function segUzak(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;const t=clamp(((px-a[0])*dx+(py-a[1])*dy)/l2,0,1);return Math.hypot(px-a[0]-dx*t,py-a[1]-dy*t);}
function cizgiUzak(px,py,pts){let d=1e9;for(let i=1;i<pts.length;i++)d=Math.min(d,segUzak(px,py,pts[i-1],pts[i]));return d;}
// bir yolun suyun üstündeki kısımları (her ucunda bir örnek karada)
function kosular(P_,w,min){const out=[];let run=null,onceki=null;
 for(let s=0;s<=P_.len+1e-6;s+=ADIM){const q=at(P_,Math.min(s,P_.len)),p=[q[0],q[1]];
  if(suMu(p[0],p[1])){if(!run){run={w,pts:onceki?[onceki]:[]};}run.pts.push(p);}
  else if(run){run.pts.push(p);if(run.pts.length*ADIM>=min)out.push(run);run=null;}
  onceki=p;}
 if(run&&run.pts.length*ADIM>=min)out.push(run);return out;}

function kur(){if(K.hazir||typeof ROADS==='undefined'||!ROADS.length||!window.ULASIM||!ULASIM.U.kur)return;K.hazir=true;
 // 1) adı köprü olan yollar
 const ana=[];for(const r of ROADS){const ad=ROADNAMES[r.n]||'';if(!/Köprüsü$/.test(ad))continue;for(const k of kosular(mkPath(r.pts),RW[r.c]+1,60)){k.ad=ad;k.ana=r.c<=6;ana.push(k);}}
 // 2) kümeler: aynı köprünün şeritleri
 for(const k of ana){let c=K.kume.find(c=>c.ad===k.ad);if(!c){c={ad:k.ad,kos:[]};K.kume.push(c);}c.kos.push(k);}
 // 3) yanlarındaki adsız yaya yolları ve tramvay
 const yan=[];for(const r of ROADS){if(/Köprüsü$/.test(ROADNAMES[r.n]||''))continue;for(const k of kosular(mkPath(r.pts),RW[r.c]+1,40))yan.push(k);}
 if(TRAM)for(const k of kosular(TRAM,6.5,40)){k.tram=1;yan.push(k);}
 for(const k of yan){const m=k.pts[(k.pts.length/2)|0];for(const c of K.kume)if(c.kos.some(a=>a.ana&&cizgiUzak(m[0],m[1],a.pts)<28)){c.kos.push(k);break;}}
 const rotalar=ferries.concat(ships).map(f=>{const L=[];for(let s=0;s<=f.P.len;s+=8){const q=at(f.P,s);L.push([q[0],q[1]]);}return L;});
 for(const c of K.kume){
  // eksen: ana şeritlerin uçlarından
  const A=c.kos.filter(k=>k.ana);let ax=0,ay=0;for(const k of A){const a=k.pts[0],b=k.pts[k.pts.length-1];ax+=b[0]-a[0];ay+=b[1]-a[1];}
  const al=Math.hypot(ax,ay)||1;ax/=al;ay/=al;const o0=A[0].pts[0];const pr=p=>(p[0]-o0[0])*ax+(p[1]-o0[1])*ay;
  let sA=1e9,sB=-1e9;for(const k of A){sA=Math.min(sA,pr(k.pts[0]),pr(k.pts[k.pts.length-1]));sB=Math.max(sB,pr(k.pts[0]),pr(k.pts[k.pts.length-1]));}
  const hA=hAt0(o0[0]+ax*(sA-pr(o0)),o0[1]+ay*(sA-pr(o0))),hB=hAt0(o0[0]+ax*(sB-pr(o0)),o0[1]+ay*(sB-pr(o0)));
  const oz=K.ozel[c.ad]||OZEL[c.ad]||{},HU=oz.H||oz.h||H_UST,RA=oz.RAMPA||oz.rampa||RAMPA;Object.assign(c,{oz,sA,sB,o0,pr});
  c.yuk=p=>{const s=pr(p),u=clamp((s-sA)/(sB-sA),0,1),uc=hA+(hB-hA)*u;return uc+(HU-uc)*ss(Math.min(s-sA,sB-s)/RA);};
  c.ax=ax;c.ay=ay;
  // ızgara
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const k of c.kos)for(const p of k.pts){x0=Math.min(x0,p[0]-k.w);y0=Math.min(y0,p[1]-k.w);x1=Math.max(x1,p[0]+k.w);y1=Math.max(y1,p[1]+k.w);}
  x0=Math.floor(x0);y0=Math.floor(y0);const gw=Math.ceil(x1-x0)+1,gh=Math.ceil(y1-y0)+1,g=new Float32Array(gw*gh);
  for(const k of c.kos){const r=k.w/2+2.5;for(let i=1;i<k.pts.length;i++){const a=k.pts[i-1],b=k.pts[i];
   const i0=Math.max(0,Math.floor(Math.min(a[0],b[0])-r-x0)),i1=Math.min(gw-1,Math.ceil(Math.max(a[0],b[0])+r-x0)),j0=Math.max(0,Math.floor(Math.min(a[1],b[1])-r-y0)),j1=Math.min(gh-1,Math.ceil(Math.max(a[1],b[1])+r-y0));
   for(let j=j0;j<=j1;j++)for(let ii=i0;ii<=i1;ii++){const px=x0+ii+0.5,py=y0+j+0.5;if(segUzak(px,py,a,b)>r||!suMu(px,py))continue;const h=c.yuk([px,py]);const q=j*gw+ii;if(h>g[q])g[q]=h;}}}
  Object.assign(c,{x0,y0,gw,gh,g,x1:x0+gw,y1:y0+gh});
  // ayaklar: ana şeritlerin altında 34 m arayla, vapur rotalarından uzak
  if(!c.oz.ayaksiz)for(const k of A){for(let i=0;i<k.pts.length;i++){const p=k.pts[i],s=pr(p);if(((s-sA)%34+34)%34>=ADIM)continue;const h=c.yuk(p);if(h<4||!suMu(p[0],p[1]))continue;
   if(rotalar.some(L=>cizgiUzak(p[0],p[1],L)<20))continue;if(K.ayaklar.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<6))continue;K.ayaklar.push([p[0],p[1],1.2,h]);}}}
 // ayrıntılı köprüler kendi güvertesini, yürünür alanını ve ayaklarını kurar (ayak q[4]=1: genel silindir çizilmez)
 for(const c of K.kume){const oz=K.ozel[c.ad];if(oz&&oz.hazir)try{oz.hazir(c);}catch(e){console.warn(c.ad,e);}}
 // köprülerin 250 m çevresinde suyun üstünde kalan öteki yol parçaları (merdivenler, metro köprüsünün yaya yolu): boyası silinir
 for(const r of ROADS){if(/Köprüsü$/.test(ROADNAMES[r.n]||''))continue;const bb=bbox(r.pts);if(!K.kume.some(c=>bb[2]>c.x0-250&&bb[0]<c.x1+250&&bb[3]>c.y0-250&&bb[1]<c.y1+250))continue;
  for(const k of kosular(mkPath(r.pts),RW[r.c]+1,6))K.sil.push(k);}
 // vapur rotası köprünün altından geçiyorsa açıklık
 K.aciklik=[];for(const L of rotalar)for(const p of L){const h=yuk(p[0],p[1]);if(h>0)K.aciklik.push(Math.round(h*10)/10);}
 KOPRUH=yukH;
 // köprü bölgesindeki zemin döşemeleri yeniden çizilsin (altındaki yol boyası silinir)
 if(typeof R3!=='undefined'&&R3&&R3.ground)for(const c of K.kume)for(let j=Math.floor(c.y0/TS);j<=Math.floor(c.y1/TS);j++)for(let i=Math.floor(c.x0/TS);i<=Math.floor(c.x1/TS);i++){const q=j*TW+i,m=R3.ground[q];
  if(m){R3.scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();delete R3.ground[q];}}}
// güverte yüksekliği (yoksa 0)
function yuk(x,y){for(const c of K.kume){if(x<c.x0||y<c.y0||x>=c.x1||y>=c.y1)continue;const v=c.g[((y-c.y0)|0)*c.gw+((x-c.x0)|0)];if(v>0)return v;}return 0;}
function yukH(x,y,t){const v=yuk(x,y);return v>t?v:t;}

// zemin döşemesi: köprünün altındaki yol boyasını denizle ört (kara ve iskeleler hariç)
let kirp=null;
function suBoya(x){if(!K.kume.length)return;
 if(!kirp){kirp=new Path2D();kirp.rect(-100,-100,WX+200,WY+200);kirp.addPath(LANDPATH);for(const p of MAPDATA.piers)if(p[0]===0){const[pts]=dec(p,1);const q=new Path2D();q.moveTo(pts[0][0],pts[0][1]);for(const r of pts)q.lineTo(r[0],r[1]);q.closePath();kirp.addPath(q);}}
 x.save();x.clip(kirp,'evenodd');x.lineCap='round';x.lineJoin='round';
 const hepsi=K.kume.flatMap(c=>c.kos).concat(K.sil);
 for(const pass of['#2a6584','WAV'])for(const k of hepsi){x.strokeStyle=pass==='WAV'?desen(x,'WAV'):pass;x.lineWidth=k.w+5;x.beginPath();x.moveTo(k.pts[0][0],k.pts[0][1]);for(const p of k.pts)x.lineTo(p[0],p[1]);x.stroke();}
 x.restore();}

// ---------------------------------------------------------------- 3D
function doku(c){let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;for(const k of c.kos)for(const p of k.pts){bx0=Math.min(bx0,p[0]-k.w);by0=Math.min(by0,p[1]-k.w);bx1=Math.max(bx1,p[0]+k.w);by1=Math.max(by1,p[1]+k.w);}
 const px=Math.min(PX,2048/Math.max(bx1-bx0,by1-by0)),cv=document.createElement('canvas');cv.width=Math.ceil((bx1-bx0)*px);cv.height=Math.ceil((by1-by0)*px);
 const x=cv.getContext('2d');if(!DESEN.ASF)desenKur();x.fillStyle='#8f8b83';x.fillRect(0,0,cv.width,cv.height);
 x.setTransform(px,0,0,px,-bx0*px,-by0*px);x.lineCap='round';x.lineJoin='round';
 for(let j=Math.max(0,Math.floor(by0/TS));j<=Math.min(THh-1,Math.floor(by1/TS));j++)for(let i=Math.max(0,Math.floor(bx0/TS));i<=Math.min(TW-1,Math.floor(bx1/TS));i++){const t=TILES[j*TW+i];
  for(const L of LAYERS){const p=t[L.key];if(!p)continue;if(L.kind==='fill'){x.fillStyle=L.col;x.fill(p);}else if(L.kind==='patfill'){x.fillStyle=desen(x,L.col);x.fill(p);}
   else{x.strokeStyle=L.kind==='pat'?desen(x,L.col):L.col;x.lineWidth=L.w;x.setLineDash(L.dash||[]);x.stroke(p);x.setLineDash([]);}}}
 const tex=new THREE.CanvasTexture(cv);tex.anisotropy=R3.maxAniso||4;return{tex,bx0,by0,bw:bx1-bx0,bh:by1-by0};}
// asma köprü: iki kule (kıyıda, güvertenin iki yanında birer ayak + üç kuşak kirişi), kulelerin tepesinden sarkan ana kablolar,
// kulelerden karaya inen geri gergiler ve 18 m arayla düşey askı halatları
function asma(c,sc){const G=R3.G,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),Tv=new THREE.Vector3(),E=new THREE.Euler();
 const ax=c.ax,ay=c.ay,o=c.o0,X=(s,l)=>[o[0]+ax*s-ay*l,o[1]+ay*s+ax*l];
 let lo=1e9,hi=-1e9;for(const k of c.kos)if(k.ana)for(const p of k.pts){const l=-(p[0]-o[0])*ay+(p[1]-o[1])*ax;lo=Math.min(lo,l-k.w/2);hi=Math.max(hi,l+k.w/2);}
 lo-=1.5;hi+=1.5;const sK=[c.sA-14,c.sB+14],tepe=c.oz.kule,orta=(c.sA+c.sB)/2,yar=(sK[1]-sK[0])/2,dip=c.oz.h+3;
 const kab=s=>dip+(tepe-2-dip)*((s-orta)/yar)**2;
 const kutu=[],ince=[];
 const seg=(L,a,b,t)=>{const dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1],l=Math.hypot(dx,dy,dz);E.set(0,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)),'YXZ');Q.setFromEuler(E);
  M.compose(Tv.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),Q,Sv.set(l,t,t));L.push(M.clone());};
 for(const s of sK){let taban=1e9;for(const l of[lo,hi]){const p=X(s,l);taban=Math.min(taban,hAt0(p[0],p[1]));}taban-=2;
  for(const l of[lo,hi]){const p=X(s,l);M.compose(Tv.set(p[0],(tepe+taban)/2,p[1]),Q.setFromEuler(E.set(0,-Math.atan2(ay,ax),0)),Sv.set(4.5,tepe-taban,3.2));kutu.push(M.clone());}
  for(const y of[c.oz.h-4,(c.oz.h+tepe)/2,tepe-3]){const a=X(s,lo),b=X(s,hi);seg(kutu,[a[0],y,a[1]],[b[0],y,b[1]],3);}}
 for(const l of[lo,hi]){let on=null;for(let s=sK[0];s<=sK[1]+0.01;s+=12){const p=X(s,l),q=[p[0],kab(s),p[1]];if(on)seg(ince,on,q,0.7);on=q;
   if(s>sK[0]+4&&s<sK[1]-4&&Math.round((s-sK[0])/12)%1===0){const dk=hAt(p[0],p[1]);if(q[1]-dk>2)seg(ince,[p[0],dk+0.3,p[1]],[p[0],q[1],p[1]],0.12);}}
  for(const[s0,yon]of[[sK[0],-1],[sK[1],1]]){const t=X(s0,l),u=X(s0+yon*260,l);seg(ince,[t[0],tepe-2,t[1]],[u[0],hAt0(u[0],u[1])+0.5,u[1]],0.7);}}
 const mk=(L,mat)=>{const im=new THREE.InstancedMesh(G.box,mat,L.length);L.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;im.castShadow=true;sc.add(im);return im;};
 c.asma3=[mk(kutu,new THREE.MeshLambertMaterial({color:0xc9ced3})),mk(ince,new THREE.MeshLambertMaterial({color:0x9aa3ab}))];
 c.kuleler=sK.map(s=>X(s,(lo+hi)/2));}
function kur3(sc){const G=R3.G,yan=new THREE.MeshLambertMaterial({color:0x7b8794}),alt=new THREE.MeshLambertMaterial({color:0x56606b}),demir=mat3([58,66,72]);
 for(const c of K.kume){const oz=K.ozel[c.ad];if(oz&&oz.kur3){try{oz.kur3(sc,c);}catch(e){console.warn(c.ad,e);}continue;}
  const D=doku(c),ust=new THREE.MeshLambertMaterial({map:D.tex,color:0xd8d8d8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const P=[],UV=[],S=[],kor=[],fen=[];
  const uv=(x,y)=>[(x-D.bx0)/D.bw,(y-D.by0)/D.bh];
  for(const k of c.kos){const n=k.pts.length,hw=k.w/2;let L=null,R_=null,hL=0;
   for(let i=0;i<n;i++){const p=k.pts[i],a=k.pts[Math.max(0,i-1)],b=k.pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    const nx=-dy,ny=dx,h=hAt(p[0],p[1]),l2=[p[0]+nx*hw,p[1]+ny*hw],r2=[p[0]-nx*hw,p[1]-ny*hw];
    if(L){// üst
     const q=[[L[0],hL,L[1]],[R_[0],hL,R_[1]],[r2[0],h,r2[1]],[l2[0],h,l2[1]]];P.push(...q[0],...q[2],...q[1],...q[0],...q[3],...q[2]);for(const v of[q[0],q[2],q[1],q[0],q[3],q[2]])UV.push(...uv(v[0],v[2]));
     // yanlar ve alt
     for(const[e0,e1,dis]of[[L,l2,1],[R_,r2,-1]]){const a0=[e0[0],hL,e0[1]],a1=[e1[0],h,e1[1]],b0=[e0[0],hL-KALIN,e0[1]],b1=[e1[0],h-KALIN,e1[1]];S.push(...a0,...b0,...a1,...a1,...b0,...b1);}
     S.push(L[0],hL-KALIN,L[1],R_[0],hL-KALIN,R_[1],r2[0],h-KALIN,r2[1],L[0],hL-KALIN,L[1],r2[0],h-KALIN,r2[1],l2[0],h-KALIN,l2[1]);}
    // dış kenar: kenarın 1,2 m ötesi yürünemiyorsa korkuluk ve fener
    if(h-hAt0(p[0],p[1])>1.2&&!k.tram)for(const[e,s]of[[l2,1],[r2,-1]]){if(walk(e[0]+nx*s*1.6,e[1]+ny*s*1.6)||walk(e[0]+nx*s*2.6,e[1]+ny*s*2.6))continue;
     // güvertenin gerçek kenarı: yürünebilir alanın bittiği yer
     let d=0;for(let t=0.25;t<=2.5;t+=0.25)if(walk(e[0]+nx*s*t,e[1]+ny*s*t))d=t;kor.push([e[0]+nx*s*(d-0.15),e[1]+ny*s*(d-0.15),h,i,k,s]);}
    L=l2;R_=r2;hL=h;}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,ust);m.receiveShadow=true;sc.add(m);
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(S,3));g2.computeVertexNormals();
  const m2=new THREE.Mesh(g2,new THREE.MeshLambertMaterial({color:0x6f7a86,side:THREE.DoubleSide}));m2.castShadow=true;sc.add(m2);
  // korkuluk: direkler + iki sıra lama (aynı kenarın ardışık noktaları birleşir)
  const dir=[],lama=[],ara=new Map();for(const q of kor)ara.set(q[4].pts.length+'|'+q[3]+'|'+q[5]+'|'+c.kos.indexOf(q[4]),q);
  const bul=(q,d)=>ara.get(q[4].pts.length+'|'+(q[3]+d)+'|'+q[5]+'|'+c.kos.indexOf(q[4]));
  for(let i=0;i<kor.length;i++){const q=kor[i];if(q[3]%2===0)dir.push(q);const nx_=bul(q,1)||bul(q,2);if(nx_)lama.push([q,nx_]);
   if(q[3]%12===0&&!c.oz.asma&&!fen.some(f=>Math.hypot(f[0]-q[0],f[1]-q[1])<14))fen.push(q);}
  const im=new THREE.InstancedMesh(G.box,demir,dir.length+lama.length*2),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),Tv=new THREE.Vector3(),E=new THREE.Euler();let n=0;
  for(const q of dir){M.compose(Tv.set(q[0],q[2]+0.55,q[1]),Q.identity(),Sv.set(0.08,1.1,0.08));im.setMatrixAt(n++,M);}
  for(const[a,b]of lama){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]),pt=Math.atan2(b[2]-a[2],l);
   for(const y of[1.08,0.55]){E.set(0,-an,pt,'YXZ');Q.setFromEuler(E);M.compose(Tv.set((a[0]+b[0])/2,(a[2]+b[2])/2+y,(a[1]+b[1])/2),Q,Sv.set(l+0.05,y>1?0.09:0.05,y>1?0.12:0.04));im.setMatrixAt(n++,M);}}
  im.count=n;im.frustumCulled=false;im.castShadow=true;sc.add(im);
  // fenerler: Galata'nın yeşil-siyah demir direkleri, başında dört fener
  const fd=new THREE.InstancedMesh(G.cyl,mat3([34,52,44]),fen.length),fl=new THREE.InstancedMesh(new THREE.SphereGeometry(0.32,10,8),new THREE.MeshLambertMaterial({color:0xfff2c8,emissive:0xffd890,emissiveIntensity:0}),fen.length*2);
  let nf=0;fen.forEach((q,i)=>{M.compose(Tv.set(q[0],q[2]+3.4,q[1]),Q.identity(),Sv.set(0.13,6.8,0.13));fd.setMatrixAt(i,M);
   const k=q[4],j=Math.min(q[3],k.pts.length-2),dx=k.pts[j+1][0]-k.pts[j][0],dy=k.pts[j+1][1]-k.pts[j][1],l=Math.hypot(dx,dy)||1,nx=-dy/l*q[5],ny=dx/l*q[5];
   for(const s of[-1,1]){M.compose(Tv.set(q[0]+nx*s*0.55,q[2]+6.6,q[1]+ny*s*0.55),Q.identity(),Sv.set(1,1.25,1));fl.setMatrixAt(nf++,M);}});
  fd.frustumCulled=fl.frustumCulled=false;fd.castShadow=true;sc.add(fd,fl);c.fener=fl;
  // kenar kirişleri: güvertenin altında koyu çelik kutu kiriş
  const kir=[];for(const k of c.kos)if(k.ana)for(let i=1;i<k.pts.length;i++){const a=k.pts[i-1],b=k.pts[i],ha=hAt(a[0],a[1]),hb=hAt(b[0],b[1]);if(Math.min(ha,hb)-hAt0(a[0],a[1])<3)continue;kir.push([a,b,ha,hb]);}
  const ki=new THREE.InstancedMesh(G.box,alt,kir.length);kir.forEach(([a,b,ha,hb],i)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]);E.set(0,-an,Math.atan2(hb-ha,l),'YXZ');Q.setFromEuler(E);
   M.compose(Tv.set((a[0]+b[0])/2,(ha+hb)/2-KALIN-0.5,(a[1]+b[1])/2),Q,Sv.set(l+0.1,1.0,6));ki.setMatrixAt(i,M);});ki.frustumCulled=false;ki.castShadow=true;sc.add(ki);
  if(c.oz.asma)asma(c,sc);}
 // ayaklar: denizin dibinden güverteye, başında başlık kirişi
 const AY=K.ayaklar.filter(q=>!q[4]);
 const ay=new THREE.InstancedMesh(R3.G.cyl,new THREE.MeshLambertMaterial({color:0x8a8f94}),Math.max(1,AY.length*2)),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),Tv=new THREE.Vector3();
 ay.count=AY.length*2;AY.forEach((q,i)=>{const ust=q[3]-KALIN-1.0,alt_=-6;M.compose(Tv.set(q[0],(ust+alt_)/2,q[1]),Q.identity(),Sv.set(q[2],ust-alt_,q[2]));ay.setMatrixAt(i*2,M);
  M.compose(Tv.set(q[0],0.05,q[1]),Q.identity(),Sv.set(q[2]*1.35,0.5,q[2]*1.35));ay.setMatrixAt(i*2+1,M);});
 ay.frustumCulled=false;ay.castShadow=true;sc.add(ay);K.kuruldu3=true;}

if(typeof HOOK!=='undefined'){
 HOOK.tick.push(()=>{if(!K.hazir)kur();});
 HOOK.sync3.push(sc=>{if(!K.hazir)return;if(!K.kuruldu3)kur3(sc);for(const c of K.kume)if(c.fener)c.fener.material.emissiveIntensity=DARK>0.3?1.4:0;});}
window.KOPRU={K,yuk,suBoya,uzerinde:(x,y)=>yuk(x,y)>0};
})();
