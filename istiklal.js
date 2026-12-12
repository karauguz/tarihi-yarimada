'use strict';
// =============================================================== İstiklal Caddesi ve Taksim Meydanı
// Street View'daki görünüme bakılarak kuruldu (Ekim 2025 kareleri):
//  · cadde: Taksim'den Tünel'e 1,3 km yaya caddesi; duvardan duvara açık ve koyu gri granit taş, bordür yok.
//    Cepheler Galip Dede ile aynı yapıyla (kulecaddeleri.js cadde()) kurulur: 5-7 katlı krem, bej ve taş renkli
//    19. yüzyıl Pera apartmanları; zemin katta İstiklal'e özgü vitrinler (Higgsfield atlası assets/istiklal/vitrin.jpg:
//    butik, kitapçı, lokumcu, muhallebici, dönerci, ayakkabıcı, dondurmacı, kafe; tabela adları uydurma).
//  · nostaljik tramvay: caddenin ortasında metre açıklıklı ray, üstte tek kontak teli ve cepheden cepheye gergi telleri.
//    Kırmızı-krem tek vagon Tünel ile Taksim arasında gidip gelir; duraklarda (Tünel, Odakule, Galatasaray, Hüseyin Ağa
//    Camii, Taksim) bekler, önüne çıkanda durup zil çalar, yolundaki yayaları kenara iter.
//  · caddeye gerili ışıklı süsler, iki yanda dökme demir fenerler (donati.js modeli).
//  · seyyar tezgâhlar: simitçi, kestane-mısırcı, Maraş dondurmacısı, midyeci, çiçekçi, sokak müzisyeni, sahaf tezgâhı;
//    satıcılar tezgâhın başında durur.
//  · kalabalık: caddenin her yerinde fazladan yaya.
// Koordinatlar enlem/boylamla verilir (P): harita sınırı değişince kaymaz.
(()=>{
const D=window.MAPDATA;if(!D||!window.CADDE)return;
const hs=(a,b,k)=>{let h=Math.imul((a*73.13|0)^Math.imul(b*91.7|0,0x27d4eb2d)^(k*0x9e3779b1|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;};
const doluMu=(x,y)=>{try{if(TK&&TK.lise&&TK.lise.kx!=null&&Math.hypot(x-TK.lise.kx,y-TK.lise.ky)<6.5)return true;const p=pushCircle(x,y,0.3);return !!(p[0]||p[1]);}catch(e){return false;}};

// ---------------------------------------------------------------- 1. cadde (cepheler, zemin, kalabalık)
// gerçek cephe renkleri: kesme taş, krem, bej, açık oker; arada pembe ve kurşuni
const RENK=[[226,214,190],[214,196,164],[236,226,206],[198,184,160],[222,200,170],[184,174,160],[232,220,202],[212,188,152],[204,202,196],[226,206,182],[214,176,158],[190,196,198]];
// vitrin atlası hücreleri: 0 butik, 1 kitapçı, 2 lokumcu, 3 muhallebici, 4 dönerci, 5 ayakkabıcı, 6 dondurmacı, 7 kafe
const DUKKAN=[['PERA MODA','1925 · TERZİ VE BUTİK'],['BEYOĞLU SAHAF','KİTAP · DERGİ · PLAK'],['HACI ŞEKER','LOKUM · AKİDE · 1777'],['SARAYLI MUHALLEBİ','PROFİTEROL · BAKLAVA'],
 ['TÜNEL DÖNER','İSKENDER · DÜRÜM'],['KUNDURACI NİKO','AYAKKABI · ÇANTA'],['KAHRAMAN DONDURMA','MARAŞ USULÜ'],['KUBBE KAFE','KAHVE · PASTA']];
// tabela bandı (hücre içinde x0,y0,x1,y1): atlasın sekiz hücresi aynı düzende
const BANT=Array.from({length:8},()=>[0.08,0.055,0.93,0.19]);
// simge yapılar kendi cepheleriyle çizilir (aşağıda, IKON); cadde cephe kaplaması onlara dokunmaz
const IKON={
 cicek:{ll:[41.03410,28.97792],h:19,ad:'CITÉ DE PERA',renk:'#e3d2b0',acik:'#f1e6cf',kat:4,pen:'kemer',pasaj:'ÇİÇEK PASAJI',bay:3.3},
 narmanli:{ll:[41.02925,28.97473],ad:'NARMANLI HAN',renk:'#d9b46c',acik:'#ecd7a4',kat:3,pen:'alinlik',kemerZemin:true,bay:3.6},
 botter:{ll:[41.02927,28.97528],ad:'BOTTER APARTMANI',renk:'#ece7dc',acik:'#fbf8f1',kat:5,pen:'nuvo',bay:2.7,vitrin:true}};
function kayitBul(la,lo){const[x,y]=P(la,lo);let iyi=null;for(const r of STATIC){if(x<r.x0||x>r.x1||y<r.y0||y>r.y1)continue;const p=r.parts.find(q=>q.t==='box'&&q.c&&!q.z0);if(!p)continue;if(pip(x,y,p.c))return r;if(!iyi)iyi=r;}return iyi;}
const ikonKaydi=o=>o.r===undefined?(o.r=kayitBul(o.ll[0],o.ll[1])):o.r;
const IST=CADDE({ad:'İstiklal Caddesi',k:'IS',gw:13,yaya:true,zemin:'tas',zrenk:'#8a8b8d',cephe:11.5,kath:3.7,kat:[5,0.3,0.72],renk:RENK,
 vitrin:{src:'assets/istiklal/vitrin.jpg',bant:BANT},dukkan:DUKKAN,hucre:[0,1,2,3,4,5,6,7,0,4,7],tente:0.12,teller:'sus',telAra:24,duvarFeneri:false,
 kalabalik:true,kalabalikN:46,yayilma:11,
 atla:r=>Object.values(IKON).some(o=>ikonKaydi(o)===r)});
if(!IST)return;
window.ISTIKLAL=IST;
const YOL=IST.YOL;

// ---------------------------------------------------------------- 2. tramvay hattı
// ray şeridi: koyu granit bant (zemin döşemesine çizilir); raylar 3B'de ince çelik şeritler
{const ix=LAYERS.findIndex(L=>L.key==='meydanIS');const yeni=[{key:'istray',col:'#6c6a67',kind:'stroke',w:2.2},{key:'istray',col:'#7a7874',kind:'stroke',w:1.3}];
 LAYERS.splice(ix<0?LAYERS.length:ix+1,0,...yeni);const C=IST.CIZ;tileAdd(bbox(C),'istray',p=>toPath2D(C,false,p));}
// duraklar (OSM tram_stop): cadde başından metre
const DURAK=[['Taksim',null],['Hüseyin Ağa Camii',[41.03487,28.98065]],['Galatasaray',[41.03365,28.97760]],['Odakule',[41.03164,28.97604]],['Tünel',null]]
 .map(([ad,ll])=>({ad,s:ll?IST.yakinNokta(...P(ll[0],ll[1])).s:null}));
DURAK[0].s=9;DURAK[DURAK.length-1].s=YOL.len-9;
const HAT0=DURAK[0].s,HAT1=DURAK[DURAK.length-1].s;
// tramvay: tek vagon, 10,4 m × 2,2 m
const TL=10.4,TW=2.2,VMAX=4.2;
const TR={s:HAT0+0.5,dir:1,v:0,bekle:6,x:0,y:0,a:0,zil:0,col:{k:1,cx:0,cy:0,ux:1,uy:0,hl:TL/2,hw:TW/2,st:0}};
DYNCOL.push(TR.col);
function sonrakiDurak(){if(TR.dir>0){for(const d of DURAK)if(d.s>TR.s+0.3)return d;return DURAK[DURAK.length-1];}
 for(let k=DURAK.length-1;k>=0;k--)if(DURAK[k].s<TR.s-0.3)return DURAK[k];return DURAK[0];}
function tramvay(dt){
 if(TR.bekle>0){TR.bekle-=dt;TR.v=0;}
 else{const d=sonrakiDurak(),kalan=Math.abs(d.s-TR.s);let hedef=Math.min(VMAX,Math.sqrt(2*0.9*kalan)+0.15);
  const fx=Math.cos(TR.a)*TR.dir,fy=Math.sin(TR.a)*TR.dir;
  // önündeki oyuncu ya da araç: dur ve zil çal
  const onde=(x,y,gen)=>{const dx=x-TR.x,dy=y-TR.y,ah=dx*fx+dy*fy;return ah>0&&ah<TL/2+7&&Math.abs(-dx*fy+dy*fx)<gen;};
  let engel=false;if(!player.hidden&&!player.car&&onde(player.x,player.y,TW/2+0.5))engel=true;if(player.car&&onde(player.car.x,player.car.y,TW/2+1.2))engel=true;
  if(engel){hedef=0;if(TR.zil<=0&&Math.hypot(player.x-TR.x,player.y-TR.y)<40){TR.zil=2.6;try{const zil=()=>{if(!(typeof konumluSes==='function'&&konumluSes(TR.x,TR.y,2.5,h=>tone([1568,1175],0.22,'triangle',0.05,h),{ref:12,sure:0.3})))tone([1568,1175],0.22,'triangle',0.05);};zil();setTimeout(()=>{try{zil();}catch(e){}},260);}catch(e){}}}
  TR.zil-=dt;
  TR.v+=clamp(hedef-TR.v,-1.6*dt,0.7*dt);TR.s+=TR.v*TR.dir*dt;
  if(kalan<0.35||(TR.dir>0&&TR.s>=d.s)||(TR.dir<0&&TR.s<=d.s)){TR.s=d.s;TR.v=0;TR.bekle=d===DURAK[0]||d===DURAK[DURAK.length-1]?14:8;if(d.s>=HAT1)TR.dir=-1;else if(d.s<=HAT0)TR.dir=1;}}
 TR.s=clamp(TR.s,HAT0,HAT1);
 const q=at(YOL,TR.s);TR.x=q[0];TR.y=q[1];TR.a=Math.atan2(q[3],q[2]);
 Object.assign(TR.col,{cx:TR.x,cy:TR.y,ux:Math.cos(TR.a),uy:Math.sin(TR.a)});
 // yoldaki yayaları kenara it (tramvay onları çiğnemez, kalabalık da tramvayı kilitlemez)
 if(typeof peds!=='undefined'){const ux=Math.cos(TR.a),uy=Math.sin(TR.a);
  for(const p of peds){const dx=p.x-TR.x,dy=p.y-TR.y;if(Math.abs(dx)>14||Math.abs(dy)>14||p.down)continue;const ah=dx*ux+dy*uy,yan=-dx*uy+dy*ux;
   if(Math.abs(ah)<TL/2+(TR.v>0.2?3:0.6)&&Math.abs(yan)<TW/2+0.5){const it=(TW/2+0.55-Math.abs(yan))*Math.min(1,dt*6)*(yan<0?-1:1);p.x+=-uy*it;p.y+=ux*it;}}}}
HOOK.tick.push(dt=>{try{tramvay(Math.min(0.1,dt||0.033));}catch(e){}});
// 2D haritada (3B kapalıyken) tramvay kutusu
HOOK.dyn.push(dyn=>dyn(TR.x,TR.y,7,t=>drawBox(mkBox(rectC(t.x,t.y,TL,TW,t.a),3.1,[238,226,196],[168,30,38],{win:1})),TR));

// ---------------------------------------------------------------- 3B yardımcı: renkli parçalardan tek geometri
function Yapi(){const P=[],N=[],C=[];
 const ekle=(g,m,col)=>{const q=g.toNonIndexed();q.applyMatrix4(m);const p=q.attributes.position.array,n=q.attributes.normal.array;
  for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i]);}for(let i=0;i<p.length/3;i++)C.push(col[0],col[1],col[2]);q.dispose();g.dispose();};
 const M=(x,y,z,ry=0,sx=1,sy=1,sz=1,rx=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
 const c3=c=>c.map(v=>v>1?v/255:v);
 return{
  kutu(x,y,z,w,h,d,col,ry=0,rx=0,rz=0){ekle(new THREE.BoxGeometry(w,h,d),M(x,y,z,ry,1,1,1,rx,rz),c3(col));},
  sil(x,y,z,r0,r1,h,col,n=10,ry=0,rx=0,rz=0){ekle(new THREE.CylinderGeometry(r1,r0,h,n),M(x,y,z,ry,1,1,1,rx,rz),c3(col));},
  kure(x,y,z,r,col,sy=1,n=8){ekle(new THREE.SphereGeometry(r,n,Math.max(4,n*0.6|0)),M(x,y,z,0,1,sy,1),c3(col));},
  koni(x,y,z,r,h,col,n=10){ekle(new THREE.ConeGeometry(r,h,n),M(x,y,z),c3(col));},
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;},
  get bos(){return !P.length;}};}
const LAM=()=>new THREE.MeshLambertMaterial({vertexColors:true});
function yazi(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;}

// ---------------------------------------------------------------- 3B: tramvay aracı
// gövde: altta bordo-kırmızı, pencere kuşağı krem doğramalı, üstte krem bant, koyu gri çatı ve fener (lanterno),
// iki uçta açık sahanlık, tavanda pantograf; iki uçta "TÜNEL - TAKSİM" tabelası; gece farlar ve pencereler yanar
let TRM=null;
function tramvayKur(){const Y=Yapi(),K=[168,30,38],KR=[238,226,196],KOYU=[52,52,56],DEMIR=[30,30,32],L=TL,W=TW,h0=0.42;
 // alt şasi ve bojiler
 Y.kutu(0,0.3,0,L-1.6,0.3,W-0.3,DEMIR);
 for(const k of[-1,1]){Y.kutu(k*(L/2-2.2),0.32,0,2.0,0.36,W-0.5,DEMIR);for(const j of[-1,1])for(const t of[-0.55,0.55])Y.sil(k*(L/2-2.2)+t,0.34,j*(W/2-0.32),0.34,0.34,0.12,[40,40,44],12,0,Math.PI/2);}
 // alt gövde
 Y.kutu(0,h0+0.55,0,L-1.8,1.1,W,K);Y.kutu(0,h0+1.12,0,L-1.75,0.08,W+0.04,KR);
 // sahanlıklar: daha dar, yuvarlak burunlu
 for(const k of[-1,1]){Y.kutu(k*(L/2-0.55),h0+0.55,0,1.1,1.1,W-0.25,K);Y.sil(k*(L/2-0.1),h0+0.55,0,0.5,0.5,1.1,K,14);}
 // pencere kuşağı: krem dikmeler, arada koyu cam (cam ayrı malzemede)
 const pz0=h0+1.16,pz1=h0+2.12,np=7,pw=(L-2.4)/np;
 for(let k=0;k<=np;k++)for(const j of[-1,1])Y.kutu(-L/2+1.2+k*pw,(pz0+pz1)/2,j*(W/2-0.02),0.14,pz1-pz0,0.08,KR);
 for(const k of[-1,1]){Y.kutu(k*(L/2-0.5),(pz0+pz1)/2,0,0.12,pz1-pz0,W-0.3,KR);}
 // üst bant ve çatı
 Y.kutu(0,h0+2.28,0,L-0.4,0.32,W+0.02,KR);Y.kutu(0,h0+2.5,0,L-0.2,0.14,W+0.12,KOYU);Y.kutu(0,h0+2.68,0,L-2.6,0.22,1.1,KOYU);
 for(const k of[-1,1])Y.sil(k*(L/2-0.1),h0+2.5,0,0.62,0.62,0.14,KOYU,14);
 // pantograf: çatıdan tele
 Y.kutu(0,h0+2.86,0,0.8,0.1,0.8,DEMIR);Y.kutu(-0.35,h0+3.45,0,0.06,1.25,0.06,DEMIR,0,0,0.5);Y.kutu(0.3,h0+3.45,0,0.06,1.25,0.06,DEMIR,0,0,-0.5);Y.kutu(0,h0+4.08,0,0.1,0.05,1.3,[70,70,74]);
 // tampon, basamak, zil
 for(const k of[-1,1]){Y.kutu(k*(L/2+0.16),h0+0.15,0,0.14,0.16,W-0.6,DEMIR);Y.kutu(k*(L/2-0.5),h0-0.04,0,0.9,0.06,W+0.2,DEMIR);}
 const grup=new THREE.Group();grup.name='nostaljikTramvay';
 const govde=new THREE.Mesh(Y.geo(),LAM());govde.castShadow=true;govde.receiveShadow=true;grup.add(govde);
 // camlar (gece yanar)
 const cam=new THREE.MeshLambertMaterial({color:0x2a3440,emissive:0xffd9a0,emissiveIntensity:0});
 const CG=new THREE.BoxGeometry(1,1,1);
 for(const j of[-1,1]){const m=new THREE.Mesh(CG,cam);m.scale.set(L-2.4,pz1-pz0-0.04,0.04);m.position.set(0,(pz0+pz1)/2,j*(W/2-0.04));grup.add(m);}
 for(const k of[-1,1]){const m=new THREE.Mesh(CG,cam);m.scale.set(0.04,pz1-pz0-0.04,W-0.5);m.position.set(k*(L/2+0.12),(pz0+pz1)/2,0);grup.add(m);}
 // farlar
 const far=new THREE.MeshBasicMaterial({color:0xfff2c8});
 for(const k of[-1,1]){const m=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.13,0.08,12),far);m.rotation.z=Math.PI/2;m.position.set(k*(L/2+0.42),h0+0.7,0);grup.add(m);}
 // güzergâh tabelası
 const tx=yazi(512,96,(x,w,h)=>{x.fillStyle='#14161a';x.fillRect(0,0,w,h);x.fillStyle='#ffd25e';x.font='bold 58px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TÜNEL — TAKSİM',w/2,h/2+3);});
 const tm=new THREE.MeshBasicMaterial({map:tx});
 for(const k of[-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,0.28),tm);m.position.set(k*(L/2+0.33),h0+2.28,0);m.rotation.y=k>0?Math.PI/2:-Math.PI/2;grup.add(m);}
 // yan numara ve şerit
 const nx=yazi(256,128,(x,w,h)=>{x.fillStyle='#a81e26';x.fillRect(0,0,w,h);x.fillStyle='#f2e6c8';x.font='bold 84px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('214',w/2,h/2+4);});
 const nm=new THREE.MeshLambertMaterial({map:nx});
 for(const j of[-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(0.7,0.35),nm);m.position.set(0,h0+0.62,j*(W/2+0.01));m.rotation.y=j>0?0:Math.PI;grup.add(m);}
 R3.scene.add(grup);TRM={grup,cam,far};}

// ---------------------------------------------------------------- 3B: ray, kontak teli, gergi telleri
// cepheye uzaklık: eksenden dışa doğru dolu yere rastlayana kadar
function duvar(x,y,nx,ny,maks=13){for(let o=2;o<=maks;o+=0.5)if(doluMu(x+nx*o,y+ny*o))return o-0.3;return null;}
let HAT=null;
function hatKur(){const Y=Yapi(),RAY=[150,150,154],ICI=[88,86,84],tel=[],L=YOL.len;
 // raylar: metre açıklık (±0,5 m), 2 m'lik parçalar
 for(let s=0;s<L-0.5;s+=2){const s1=Math.min(L,s+2),a=at(YOL,s),b=at(YOL,s1);
  for(const o of[-0.5,0.5]){const ax=a[0]-a[3]*o,ay=a[1]+a[2]*o,bx=b[0]-b[3]*o,by=b[1]+b[2]*o,mx=(ax+bx)/2,my=(ay+by)/2,ln=Math.hypot(bx-ax,by-ay),ha=hAt(ax,ay),hb=hAt(bx,by);
   const ry=-Math.atan2(by-ay,bx-ax),rz=Math.atan2(hb-ha,ln);
   Y.kutu(mx,(ha+hb)/2+0.012,my,ln+0.02,0.025,0.075,RAY,ry,0,rz);Y.kutu(mx-(-a[3])*0.07*Math.sign(o),(ha+hb)/2+0.006,my-a[2]*0.07*Math.sign(o),ln+0.02,0.014,0.05,ICI,ry,0,rz);}}
 // kontak teli: eksenin üstünde 5,6 m
 const kt=[];for(let s=0;s<=L;s+=4){const q=at(YOL,Math.min(L,s));kt.push([q[0],hAt(q[0],q[1])+5.6,q[1]]);}
 for(let k=1;k<kt.length;k++)tel.push(kt[k-1],kt[k]);
 // gergi telleri: 26 m'de bir, iki cepheye
 const gergi=[];
 for(let s=12;s<L-6;s+=26){const q=at(YOL,s),nx=-q[3],ny=q[2],g=hAt(q[0],q[1]);const sol=duvar(q[0],q[1],nx,ny),sag=duvar(q[0],q[1],-nx,-ny);if(sol==null||sag==null)continue;
  const A=[q[0]+nx*sol,g+6.6,q[1]+ny*sol],B=[q[0]-nx*sag,g+6.6,q[1]-ny*sag],O=[q[0],g+5.75,q[1]];tel.push(A,O,O,B);
  gergi.push(A,B);for(const E of[A,B])Y.kutu(E[0],E[1],E[2],0.16,0.16,0.16,[40,40,42]);}
 const grup=new THREE.Group();grup.name='istiklalHat';
 const m=new THREE.Mesh(Y.geo(),LAM());m.receiveShadow=true;grup.add(m);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(tel.flat(),3));grup.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x1e1e20})));
 R3.scene.add(grup);HAT={grup};}

// ---------------------------------------------------------------- seyyar tezgâhlar
// yerel eksen: +x caddeye (öne) bakar, +z tezgâhın solu; boyutlar metre
const TEZ={
 // kestane-mısır arabası: bordo gövde, pirinç kenar, kızgın saç üstünde kestane ve mısır, kırmızı şemsiye
 kestane(Y){const B=[128,26,26],PR=[196,160,72];Y.kutu(0,0.8,0,0.8,0.8,1.4,B);Y.kutu(0,1.22,0,0.86,0.05,1.46,PR);Y.kutu(0,1.27,0,0.74,0.04,1.3,[30,28,26]);
  for(const j of[-1,1])Y.sil(0,0.32,j*0.74,0.32,0.32,0.08,[30,30,30],14,0,Math.PI/2);Y.kutu(-0.5,0.9,0,0.06,0.06,1.0,PR);
  for(let k=0;k<14;k++)Y.kure(-0.2+(k%4)*0.12,1.33,-0.55+((k/4)|0)*0.13,0.05,[92,52,30],0.8,6);
  for(let k=0;k<6;k++)Y.sil(0.18,1.33,0.08+k*0.1,0.04,0.04,0.32,[236,196,60],8,0,Math.PI/2);
  Y.sil(0.25,1.7,0.6,0.04,0.04,0.8,[40,40,40],6,0,0.0,0);Y.sil(0,1.7,0,0.02,0.02,1.4,[80,80,80],6);Y.koni(0,2.55,0,1.1,0.45,[196,40,40],12);},
 // Maraş dondurmacısı: çinili tezgâh, metal kazanlar, uzun maşa, pirinç çan
 dondurma(Y){const T=[38,92,160],BY=[236,236,240],GU=[200,200,206];Y.kutu(0,0.55,0,0.9,1.1,1.6,BY);Y.kutu(0.46,0.55,0,0.03,0.8,1.4,T);Y.kutu(0,1.12,0,1.0,0.05,1.7,[90,60,40]);
  for(const z of[-0.5,0,0.5]){Y.sil(0,1.24,z,0.2,0.2,0.2,GU,12);Y.sil(0,1.35,z,0.21,0.21,0.03,[220,220,226],12);}
  Y.sil(-0.1,1.7,-0.3,0.02,0.02,1.4,[180,180,186],6,0,0,0.35);Y.sil(-0.35,1.2,0.75,0.025,0.025,2.2,[120,90,50],6);Y.koni(-0.35,2.15,0.75,0.11,0.2,[200,160,60],10);
  Y.kutu(-0.35,2.5,0.75,0.4,0.36,0.04,[180,30,36]);},
 // midyeci: ayaklı yuvarlak tepsi, midye ve limon
 midye(Y){Y.sil(0,0.4,0,0.05,0.05,0.8,[70,70,74],8);Y.sil(0,0.04,0,0.25,0.25,0.06,[70,70,74],10);Y.sil(0,0.82,0,0.5,0.5,0.05,[200,200,206],18);
  for(let k=0;k<22;k++){const a=k*2.4,r=0.12+((k*37)%9)/30;Y.kure(Math.cos(a)*r,0.88,Math.sin(a)*r,0.045,[24,24,30],0.6,6);}
  for(let k=0;k<5;k++){const a=k*1.25;Y.kure(Math.cos(a)*0.08,0.9,Math.sin(a)*0.08,0.04,[236,212,60],1,6);}
  Y.kutu(-0.6,0.3,0.5,0.4,0.6,0.4,[200,200,210]);},
 // çiçekçi: iki basamaklı sehpa, kovalarda renk renk çiçek
 cicek(Y){Y.kutu(0,0.3,0,0.7,0.6,1.6,[110,84,60]);Y.kutu(-0.2,0.75,0,0.4,0.3,1.6,[110,84,60]);
  const R=[[214,40,60],[240,200,60],[240,240,236],[200,90,160],[240,120,40],[150,60,170]];
  for(let k=0;k<8;k++){const x=k<4?0.15:-0.2,z=-0.6+(k%4)*0.4,y=k<4?0.6:0.9;Y.sil(x,y+0.15,z,0.13,0.11,0.3,[70,96,80],10);
   for(let j=0;j<7;j++){const a=j*0.9+k;Y.kure(x+Math.cos(a)*0.07,y+0.42+(j%3)*0.05,z+Math.sin(a)*0.07,0.06,R[(k+j)%R.length],1,6);}
   for(let j=0;j<4;j++)Y.sil(x+(j-1.5)*0.03,y+0.3,z,0.008,0.008,0.25,[60,120,50],4);}},
 // sokak müzisyeni: açık gitar kutusu, küçük amfi, mikrofon ayağı
 muzik(Y){Y.kutu(0.5,0.06,0,0.42,0.1,1.05,[30,30,32]);Y.kutu(0.5,0.08,0,0.36,0.08,0.95,[150,30,40]);Y.kutu(-0.1,0.25,0.6,0.35,0.5,0.3,[34,34,36]);Y.kutu(0.08,0.25,0.6,0.02,0.36,0.24,[70,70,74]);
  Y.sil(0.2,0.8,-0.4,0.012,0.012,1.6,[30,30,30],6);Y.sil(0.2,0.02,-0.4,0.18,0.18,0.03,[30,30,30],10);Y.kure(0.2,1.62,-0.4,0.05,[60,60,64],1,8);},
 // sahaf tezgâhı: masa üstünde dizili kitaplar
 sahaf(Y){Y.kutu(0,0.4,0,0.8,0.05,1.8,[120,90,60]);for(const z of[-0.8,0.8])for(const x of[-0.35,0.35])Y.kutu(x,0.2,z,0.05,0.4,0.05,[90,66,44]);
  const R=[[150,40,40],[40,70,130],[200,180,120],[40,100,70],[120,70,40],[230,220,200],[90,40,90]];
  for(let k=0;k<26;k++){const x=-0.3+(k%4)*0.2,z=-0.8+((k/4)|0)*0.27;Y.kutu(x,0.45+((k*7)%3)*0.025,z,0.16,0.04+((k*7)%3)*0.03,0.22,R[k%R.length]);}},
 // durak tabelası: direk, üstte durak adı (ayrı doku)
 durak(Y){Y.sil(0,1.4,0,0.05,0.05,2.8,[40,40,44],8);Y.kutu(0,2.75,0,0.06,0.5,1.0,[24,64,120]);}};

let TEZG=null;const SATICI=[];
const OLCU={kestane:0.8,dondurma:0.85,midye:0.6,cicek:0.95,muzik:0.6,sahaf:1.0,durak:0.2};
function tezgahlar(){const yer=[],L=YOL.len,tur=['kestane','dondurma','midye','cicek','muzik','sahaf','kestane','dondurma','cicek','midye','muzik'],DN=window.DONATI;let k=0;
 const koy=(t,x,y,a,ek)=>{const p=Object.assign({t,x,y,a},ek);yer.push(p);if(DN&&OLCU[t])DN.cember(x,y,OLCU[t]);return p;};
 // tezgâhlar cepheye 2,4 m kala, ray eksenine en az 3,2 m; caddenin iki yanında sırayla
 for(let s=40;s<L-30;s+=58+((hs(s|0,3,5)*30)|0),k++){const q=at(YOL,s),yon=k%2?1:-1,nx=-q[3]*yon,ny=q[2]*yon,dv=duvar(q[0],q[1],nx,ny);if(dv==null)continue;
  const o=Math.max(3.2,dv-2.4),x=q[0]+nx*o,y=q[1]+ny*o;if(doluMu(x,y))continue;koy(tur[k%tur.length],x,y,Math.atan2(-ny,-nx));}
 if(DN&&DN.ekle){
  // simitçiler donatı modelini kullanır (meydanlardaki simit arabası)
  for(let s=95,i=0;s<L-20;s+=150,i++){const q=at(YOL,s),yon=i%2?-1:1,nx=-q[3]*yon,ny=q[2]*yon,dv=duvar(q[0],q[1],nx,ny);if(dv==null)continue;
   const o=Math.max(3.2,dv-2.2),x=q[0]+nx*o,y=q[1]+ny*o;if(doluMu(x,y))continue;DN.ekle('simit',x,y,Math.atan2(-nx,-ny));DN.cember(x,y,0.75);yer.push({t:'simitci',x,y,a:Math.atan2(-ny,-nx)});}
  // fenerler: iki yanda 21 m'de bir, cepheye 1,6 m kala (donati.js aynı yere ikinciyi koymasın diye yakin() ile işaretlenir)
  for(let s=6;s<L-4;s+=21)for(const yon of[1,-1]){const q=at(YOL,s+(yon>0?0:10.5)),nx=-q[3]*yon,ny=q[2]*yon,dv=duvar(q[0],q[1],nx,ny);if(dv==null||dv<4)continue;
   const x=q[0]+nx*(dv-1.6),y=q[1]+ny*(dv-1.6);if(doluMu(x,y)||DN.yakin('fener',x,y,13))continue;DN.ekle('fener',x,y,Math.atan2(-nx,-ny));DN.cember(x,y,0.16);}
  DN.yeniden();}
 // durak tabelaları: raya 3,2 m
 for(const d of DURAK){const q=at(YOL,d.s),nx=-q[3],ny=q[2],dv=duvar(q[0],q[1],nx,ny)||5,o=Math.min(3.2,dv-1);koy('durak',q[0]+nx*o,q[1]+ny*o,Math.atan2(-ny,-nx),{ad:d.ad});}
 return yer;}
function tezgahKur(){if(!TEZG)TEZG={yer:tezgahlar()};const grup=new THREE.Group();grup.name='istiklalTezgah';const mat=LAM(),eks=new THREE.Vector3(0,1,0);
 for(const p of TEZG.yer){if(!TEZ[p.t])continue;const Y=Yapi();TEZ[p.t](Y);const g=Y.geo();
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x,hAt(p.x,p.y),p.y),new THREE.Quaternion().setFromAxisAngle(eks,-p.a),new THREE.Vector3(1,1,1)));
  const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;grup.add(m);
  if(p.t==='durak'){const t=yazi(256,128,(x,w,h)=>{x.fillStyle='#1a4a8a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';x.font='bold 26px sans-serif';x.fillText('NOSTALJİK TRAMVAY',w/2,36);x.font='bold 38px sans-serif';x.fillText(p.ad.toLocaleUpperCase('tr'),w/2,94);});
   // levha yüzü tezgâhın yerel z ekseninde, iki yana bakar
   const mm=new THREE.MeshBasicMaterial({map:t}),ux=Math.cos(p.a),uy=Math.sin(p.a);
   for(const s of[1,-1]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.98,0.48),mm);pl.position.set(p.x+ux*0.035*s,hAt(p.x,p.y)+2.75,p.y+uy*0.035*s);pl.rotation.y=-p.a+(s>0?Math.PI/2:-Math.PI/2);grup.add(pl);}}}
 R3.scene.add(grup);TEZG.grup=grup;}
// satıcılar: tezgâhın arkasında duran yayalar (kaybolmasın diye keep)
function saticilar(){if(SATICI.length||!TEZG||typeof mkPed!=='function')return;
 for(const p of TEZG.yer){if(p.t==='durak'||p.t==='sahaf')continue;const ux=Math.cos(p.a),uy=Math.sin(p.a),b=p.t==='muzik'?-0.1:-0.95,x=p.x+ux*b,y=p.y+uy*b;if(doluMu(x,y))continue;
  try{const q=mkPed(x,y);q.keep=true;q.v=0;q.t=1e9;q.a=p.a;q.satici=1;SATICI.push(q);}catch(e){}}}
HOOK.tick.push(()=>{for(const q of SATICI){if(q.down||q.dead)continue;q.v=0;q.t=1e9;}});


// ================================================================ Taksim Meydanı
// Street View'daki meydan: duvardan duvara gri granit, ortada Cumhuriyet Anıtı (taş kemerli kütle, iki yüzünde bronz
// heykel grupları, yuvarlak basamaklı kaide), çevresinde beyaz direklerde Türk bayrakları ve aralarında bayrak dizileri,
// cam korkuluklu metro girişleri ve "M" totemi. Doğuda yeni AKM (alüminyum kafes cephe, camın ardında kırmızı opera küresi),
// İstiklal ağzında Aya Triada (kurşun kubbe ve iki çan kulesi).
const TK={anit:P(41.03700,28.98512),metro:[[41.03694,28.98580,0],[41.03760,28.98570,1]].map(([la,lo,k])=>{const[x,y]=P(la,lo);return{x,y,k};}),
 akm:P(41.03657,28.98825),aya:P(41.03558,28.98422)};
// zemin: meydanın kum rengi döşemesi yerine gri granit (yeşil alanlar ve yollar üstte kalsın diye yeşillerden önce çizilir)
{const ZK=[[41.037771,28.983912],[41.038086,28.985221],[41.038086,28.987602],[41.036873,28.987602],[41.036738,28.986293],[41.036720,28.985400],[41.036262,28.984674],[41.036262,28.983912]].map(([la,lo])=>P(la,lo));
 const ix=LAYERS.findIndex(L=>L.key==='green0');LAYERS.splice(ix<0?0:ix,0,{key:'meydanTK',col:'#9b9b98',kind:'fill'});tileAdd(bbox(ZK),'meydanTK',p=>toPath2D(ZK,true,p));}

function bayrakDokusu(){return yazi(240,160,(x,w,h)=>{x.fillStyle='#e30a17';x.fillRect(0,0,w,h);const G=h;
 x.fillStyle='#fff';x.beginPath();x.arc(G*0.5,G*0.5,G*0.25,0,TAU);x.fill();x.fillStyle='#e30a17';x.beginPath();x.arc(G*0.5625,G*0.5,G*0.2,0,TAU);x.fill();
 x.fillStyle='#fff';x.beginPath();const sx=G*0.5625+G*0.2+G*0.1,sy=G*0.5,R=G*0.125;for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5+Math.PI/2,r=k%2?R*0.38:R;x.lineTo(sx+Math.cos(a)*r,sy+Math.sin(a)*r);}x.closePath();x.fill();});}

// anıt: yerel +x İstiklal'e bakar; ölçüler metre
function anitKur(Y){const GR=[150,150,148],TS=[214,204,184],TS2=[196,186,166],NIS=[150,140,124],BR=[52,62,50],BR2=[118,112,78];
 Y.sil(0,0.15,0,8.6,8.6,0.3,GR,36);Y.sil(0,0.45,0,7.8,7.8,0.3,GR,36);Y.sil(0,0.75,0,7.0,7.0,0.3,[164,164,160],36);
 Y.kutu(0,1.5,0,6.4,1.5,10.2,TS2);Y.kutu(0,2.28,0,6.7,0.08,10.5,TS);
 Y.kutu(0,7.4,0,4.2,10.2,9.0,TS);Y.kutu(0,12.62,0,4.6,0.26,9.4,TS2);Y.kutu(0,12.95,0,3.8,0.4,8.2,TS);
 for(const s of[1,-1]){Y.kutu(s*2.11,5.0,0,0.04,5.4,5.4,NIS);Y.sil(s*2.11,7.7,0,2.7,2.7,0.04,NIS,24,0,0,Math.PI/2);
  // kemer çerçevesi ve kabartma kuşak
  Y.kutu(s*2.13,10.85,0,0.05,0.25,6.2,TS2);Y.kutu(0,9.6,s*4.53,3.2,1.5,0.06,BR);Y.kutu(0,9.6,s*4.55,3.4,0.08,0.04,BR2);
  // bronz heykel grubu: ortada daha uzun figür, iki yanında ikişer figür
  const fig=(x,z,h)=>{const k=h/1.8,y0=2.32;Y.sil(x,y0+0.5*k,z,0.27*k,0.2*k,1.0*k,BR,10);Y.sil(x,y0+1.25*k,z,0.2*k,0.23*k,0.5*k,BR,10);Y.kure(x,y0+1.6*k,z,0.12*k,BR2,1.1,8);
   for(const t of[-1,1])Y.sil(x,y0+1.15*k,z+t*0.27*k,0.065*k,0.07*k,0.62*k,BR,6);Y.kutu(x,y0+0.04,z,0.7*k,0.08,0.7*k,BR2);};
  const x=s*2.75;fig(x,0,2.9);fig(x,-1.35,2.4);fig(x,1.35,2.4);fig(x+s*0.5,-2.5,2.3);fig(x+s*0.5,2.5,2.3);}}

// metro girişi: aşağı inen merdiven ağzı, taş bordür ve cam korkuluk; yanında kırmızı "M" totemi
function metroKur(Y){const W=3.4,L=8.5,GR=[120,120,122],KOYU=[40,40,44];
 Y.kutu(0,0.03,0,L,0.06,W,KOYU);
 for(let k=0;k<12;k++)Y.kutu(-L/2+0.4+k*0.66,0.07,0,0.08,0.02,W-0.3,[90,90,94]);
 for(const z of[-1,1])Y.kutu(0,0.15,z*(W/2+0.12),L+0.24,0.3,0.24,GR);Y.kutu(L/2+0.12,0.15,0,0.24,0.3,W+0.48,GR);
 for(const z of[-1,1])Y.kutu(0,1.15,z*(W/2+0.12),L+0.24,0.06,0.1,[190,190,196]);Y.kutu(L/2+0.12,1.15,0,0.1,0.06,W+0.48,[190,190,196]);
 Y.sil(L/2+1.2,1.8,W/2+0.8,0.08,0.08,3.6,[60,60,66],8);Y.kutu(L/2+1.2,3.4,W/2+0.8,0.1,0.9,0.9,[200,20,30]);}
function metroCam(){const g=new THREE.BufferGeometry(),W=3.4,L=8.5,P0=[];
 const q=(a,b,h0,h1)=>{P0.push(a[0],h0,a[1],b[0],h0,b[1],b[0],h1,b[1],a[0],h0,a[1],b[0],h1,b[1],a[0],h1,a[1]);};
 for(const z of[-1,1])q([-L/2,z*(W/2+0.12)],[L/2,z*(W/2+0.12)],0.3,1.12);q([L/2+0.12,-(W/2+0.12)],[L/2+0.12,W/2+0.12],0.3,1.12);
 g.setAttribute('position',new THREE.Float32BufferAttribute(P0,3));g.computeVertexNormals();return g;}

// AKM: OSM kütlesi gizlenir, yerine kafes cepheli yeni bina (aynı taban, aynı yükseklik; çarpışma eski kayıttan)
let TKG=null,TKH=false;
function akmKaydi(){const[x,y]=TK.akm;return STATIC.find(r=>x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1&&r.parts.some(p=>p.t==='box'&&p.c&&p.h>20));}
function ayaKaydi(){const[x,y]=TK.aya;return STATIC.find(r=>x>=r.x0-3&&x<=r.x1+3&&y>=r.y0-3&&y<=r.y1+3&&r.parts.some(p=>p.t==='box'&&p.c&&p.h>8));}
function taksimHazir(){if(TKH)return;TKH=true;
 const r=akmKaydi();if(r){r.gizli=1;TK.akmR=r;}
 const ra=ayaKaydi();if(ra){ra.gizli=1;TK.ayaR=ra;}
 // anıt ve metro çarpışması
 const[ax,ay]=TK.anit,q0=at(YOL,0),yon=Math.atan2(q0[1]-ay,q0[0]-ax);TK.yon=yon;
 addCol({k:0,x:ax,y:ay,r:7.2,st:0});
 // anıtın çevresindeki ağaçlar anıtı kapatıyor (gerçekte çevresi açık çim): 18 m içindekileri ve çarpışmalarını kaldır
 for(const r of STATIC){if(r.x1<ax-20||r.x0>ax+20||r.y1<ay-20||r.y0>ay+20)continue;const sil=r.parts.filter(p=>p.t==='tree'&&Math.hypot(p.x-ax,p.y-ay)<18);if(!sil.length)continue;
  r.parts=r.parts.filter(p=>!sil.includes(p));
  for(const p of sil){const i=clamp((p.x/CGC)|0,0,CGW-1),j=clamp((p.y/CGC)|0,0,CGH-1);for(let jj=j-1;jj<=j+1;jj++)for(let ii=i-1;ii<=i+1;ii++){const h=CGRID[clamp(jj,0,CGH-1)*CGW+clamp(ii,0,CGW-1)];
   for(let k=h.length-1;k>=0;k--)if(h[k].k===0&&h[k].x===p.x&&h[k].y===p.y)h.splice(k,1);}}}
 for(const m of TK.metro){const a=Math.atan2(ay-m.y,ax-m.x);m.a=a;addCol({k:1,cx:m.x+Math.cos(a)*0.3,cy:m.y+Math.sin(a)*0.3,ux:Math.cos(a),uy:Math.sin(a),hl:4.6,hw:2.0,st:0});}
 // bayrak direkleri: anıtın çevresinde 22 m'de, boş yerlere
 TK.direk=[];const DN=window.DONATI;
 for(let k=0;k<10;k++){const a=yon+k*TAU/10+0.31,x=ax+Math.cos(a)*22,y=ay+Math.sin(a)*22;if(doluMu(x,y)||(DN&&DN.bosYer&&!DN.bosYer(x,y,0.6)))continue;TK.direk.push([x,y]);addCol({k:0,x,y,r:0.2,st:0});}}

function taksimKur(){const grup=new THREE.Group();grup.name='taksimMeydani';const[ax,ay]=TK.anit,g0=hAt(ax,ay);
 const ekle=(Y,x,y,a,z)=>{const g=Y.geo();g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,z==null?hAt(x,y):z,y),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-a),new THREE.Vector3(1,1,1)));
  const m=new THREE.Mesh(g,LAM());m.castShadow=true;m.receiveShadow=true;grup.add(m);return m;};
 {const Y=Yapi();anitKur(Y);ekle(Y,ax,ay,TK.yon,g0-0.05);}
 // metro girişleri
 const cam=new THREE.MeshLambertMaterial({color:0x9fc4cf,transparent:true,opacity:0.32,side:THREE.DoubleSide,depthWrite:false});
 const mT=yazi(128,128,(x,w,h)=>{x.fillStyle='#c8141e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 104px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('M',w/2,h/2+6);});
 const mM=new THREE.MeshBasicMaterial({map:mT});
 for(const m of TK.metro){const Y=Yapi();metroKur(Y);const z=hAt(m.x,m.y);ekle(Y,m.x,m.y,m.a,z);
  const cg=metroCam();cg.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(m.x,z,m.y),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-m.a),new THREE.Vector3(1,1,1)));grup.add(new THREE.Mesh(cg,cam));
  const ux=Math.cos(m.a),uy=Math.sin(m.a),tx=m.x+ux*(4.25+1.2)-uy*(1.7+0.8),ty=m.y+uy*(4.25+1.2)+ux*(1.7+0.8);
  for(const s of[1,-1]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.84,0.84),mM);pl.position.set(tx+ux*0.055*s,z+3.4,ty+uy*0.055*s);pl.rotation.y=-m.a+(s>0?Math.PI/2:-Math.PI/2);grup.add(pl);}}
 // bayrak direkleri, bayraklar ve aralarındaki bayrak dizileri
 const bt=bayrakDokusu(),bm=new THREE.MeshLambertMaterial({map:bt,side:THREE.DoubleSide});
 const D2=TK.direk,BY=[];
 for(const[x,y]of D2){const Y=Yapi();Y.sil(0,5.5,0,0.13,0.08,11,[236,236,236],10);Y.sil(0,0.15,0,0.3,0.3,0.3,[200,200,200],10);Y.kure(0,11.1,0,0.14,[220,180,60],1,8);ekle(Y,x,y,0);
  const g=new THREE.PlaneGeometry(2.4,1.6,8,1);g.translate(1.2,0,0);const m=new THREE.Mesh(g,bm);m.position.set(x,hAt(x,y)+10.1,y);m.userData.p0=g.attributes.position.array.slice();m.userData.f=Math.random()*TAU;grup.add(m);BY.push(m);}
 // dizi: komşu direkler arasında sarkan ip, üstünde 0,55 m'lik küçük bayraklar
 const ip=[],ins=[];
 for(let k=0;k<D2.length;k++){const A=D2[k],B=D2[(k+1)%D2.length];const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L>30||D2.length<3)continue;const n=Math.max(4,Math.round(L/0.9)),ha=hAt(A[0],A[1])+8.6,hb=hAt(B[0],B[1])+8.6;let on=null;
  for(let i=0;i<=n;i++){const t=i/n,x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t,z=ha+(hb-ha)*t-Math.sin(Math.PI*t)*1.4,P1=[x,z,y];if(on)ip.push(...on,...P1);on=P1;if(i>0&&i<n)ins.push([x,z,y,Math.atan2(B[1]-A[1],B[0]-A[0])]);}}
 if(ip.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ip,3));grup.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x2a2a2a})));}
 if(ins.length){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55,0.37).translate(0,-0.2,0),bm,ins.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler();
  ins.forEach(([x,z,y,a],i)=>{Q.setFromEuler(E.set(0,-a,(i%2?0.06:-0.06)));M.compose(new THREE.Vector3(x,z,y),Q,new THREE.Vector3(1,1,1));im.setMatrixAt(i,M);});grup.add(im);}
 TK.bayrak=BY;
 akmKur(grup);ayaKur(grup,ekle);
 R3.scene.add(grup);TKG={grup};}

// kafes cephe dokusu: 2,4 m × 2,4 m; koyu cam üstünde beyaz alüminyum ızgara
function kafesDokusu(){const t=yazi(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#41535e');g.addColorStop(1,'#2c3b45');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.fillStyle='#eef0f2';for(let k=0;k<4;k++){x.fillRect(k*64,0,13,h);x.fillRect(0,k*64,w,13);}x.fillStyle='rgba(120,128,136,0.6)';for(let k=0;k<4;k++){x.fillRect(k*64+13,0,3,h);x.fillRect(0,k*64+13,w,3);}});
 t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function akmKur(grup){const r=TK.akmR;if(!r)return;const p=r.parts.find(q=>q.t==='box'&&q.c&&q.h>20),c=p.c,n=c.length,H=p.h;let b0=1e9;for(const q of c)b0=Math.min(b0,hAt(q[0],q[1]));
 const kaf=[],cam=[],ust=[],uvK=[];const push=(A,a,b,z0,z1,uv)=>{A.push(a[0],z0,a[1],b[0],z0,b[1],b[0],z1,b[1],a[0],z0,a[1],b[0],z1,b[1],a[0],z1,a[1]);if(uv){const L=Math.hypot(b[0]-a[0],b[1]-a[1])/2.4,v0=z0/2.4,v1=z1/2.4;uv.push(0,v0,L,v0,L,v1,0,v0,L,v1,0,v1);}};
 // meydana bakan en uzun kenar: ortası camlı, ardında opera küresi
 const[ax,ay]=TK.anit;let cami=-1,cb=0;for(let k=0;k<n;k++){const a=c[k],b=c[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=p.nr[k*2],ny=p.nr[k*2+1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dd=Math.hypot(ax-mx,ay-my),bk=((ax-mx)*nx+(ay-my)*ny)/dd;if(bk>0.6&&L>cb){cb=L;cami=k;}}
 const Z0=b0,Zz=b0+6,Zu=b0+H-1.6,Zt=b0+H;
 for(let k=0;k<n;k++){const a=c[k],b=c[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  push(cam,a,b,Z0,Zz);push(ust,a,b,Zu,Zt);
  if(k===cami){const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],m1=[a[0]+u[0]*L*0.28,a[1]+u[1]*L*0.28],m2=[a[0]+u[0]*L*0.72,a[1]+u[1]*L*0.72];
   push(kaf,a,m1,Zz,Zu,uvK);push(cam,m1,m2,Zz,Zu);push(kaf,m2,b,Zz,Zu,uvK);
   const nx=p.nr[k*2],ny=p.nr[k*2+1],kx=(m1[0]+m2[0])/2-nx*11,ky=(m1[1]+m2[1])/2-ny*11;TK.kure=[kx,ky,b0+14];}
  else push(kaf,a,b,Zz,Zu,uvK);}
 const geo=(A,uv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;};
 const kt=kafesDokusu();const mk=new THREE.MeshLambertMaterial({map:kt,side:THREE.DoubleSide,emissive:0xffe2b0,emissiveMap:kt,emissiveIntensity:0});
 const mCam=new THREE.MeshLambertMaterial({color:0x34505e,transparent:true,opacity:0.5,side:THREE.DoubleSide,emissive:0xffd9a0,emissiveIntensity:0,depthWrite:false});
 const mUst=new THREE.MeshLambertMaterial({color:0xe9ebed,side:THREE.DoubleSide});
 const K=new THREE.Mesh(geo(kaf,uvK),mk);K.castShadow=true;K.receiveShadow=true;grup.add(K);grup.add(new THREE.Mesh(geo(ust),mUst));
 // çatı ve iç döşemeler (camın ardı boş görünmesin)
 const idx=THREE.ShapeUtils.triangulateShape(c.map(q=>new THREE.Vector2(q[0],q[1])),[]),R=[],F=[];for(const t of idx)for(const z of[Zt])for(const i of t)R.push(c[i][0],z,c[i][1]);
 for(const t of idx)for(const i of t)F.push(c[i][0],Z0+0.05,c[i][1]);
 grup.add(new THREE.Mesh(geo(R),new THREE.MeshLambertMaterial({color:0x8d9196,side:THREE.DoubleSide})));grup.add(new THREE.Mesh(geo(F),new THREE.MeshLambertMaterial({color:0x3a3633,side:THREE.DoubleSide})));
 if(TK.kure){const[kx,ky,kz]=TK.kure,ks=new THREE.Mesh(new THREE.SphereGeometry(10,40,26),new THREE.MeshLambertMaterial({color:0xb0141e,emissive:0x5a0008,emissiveIntensity:0.15}));ks.position.set(kx,kz,ky);grup.add(ks);TK.kureM=ks;}
 const Cm=new THREE.Mesh(geo(cam),mCam);Cm.renderOrder=2;grup.add(Cm);TK.akmM={mk,mCam};}

// Aya Triada: OSM kütlesi gizlenir; yerine kesme taş cepheli gövde (yüksek kemerli pencereler, rustik taban, korniş),
// üstünde kasnaklı kurşun kubbe, batı cephesinde iki çan kulesi
function kiliseDokusu(){const t=yazi(256,512,(x,w,h)=>{x.fillStyle='#ddd3bf';x.fillRect(0,0,w,h);
 x.strokeStyle='rgba(120,104,80,0.25)';x.lineWidth=2;for(let y=0;y<h;y+=22){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
 x.fillStyle='#c9bea6';x.fillRect(0,h-70,w,70);x.strokeStyle='rgba(90,76,56,0.4)';for(let y=h-70;y<h;y+=17){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
 x.fillStyle='#cfc4ad';x.fillRect(0,0,w,26);x.fillRect(0,h-78,w,8);
 // pilastrlar
 x.fillStyle='#e8e0cf';x.fillRect(0,26,18,h-104);x.fillRect(w-18,26,18,h-104);
 // yüksek kemerli pencere: taş çerçeve, koyu cam, kayıtlar
 const wx=78,ww=100,y0=92,y1=372;x.fillStyle='#efe8d8';x.beginPath();x.moveTo(wx-10,y1+10);x.lineTo(wx-10,y0);x.arc(wx+ww/2,y0,ww/2+10,Math.PI,0);x.lineTo(wx+ww+10,y1+10);x.closePath();x.fill();
 x.fillStyle='#2e3d4c';x.beginPath();x.moveTo(wx,y1);x.lineTo(wx,y0);x.arc(wx+ww/2,y0,ww/2,Math.PI,0);x.lineTo(wx+ww,y1);x.closePath();x.fill();
 x.strokeStyle='#8c8170';x.lineWidth=4;x.beginPath();x.moveTo(wx+ww/2,y0-ww/2);x.lineTo(wx+ww/2,y1);x.moveTo(wx,y0+90);x.lineTo(wx+ww,y0+90);x.moveTo(wx,y0+180);x.lineTo(wx+ww,y0+180);x.stroke();
 x.fillStyle='#d0c5ae';x.fillRect(wx-16,y1+10,ww+32,12);});return t;}
function kabuk(grup,c,b0,H,mat,bw){const A=[],U=[];for(let k=0;k<c.length;k++){const a=c[k],b=c[(k+1)%c.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/bw));
  A.push(a[0],b0,a[1],b[0],b0,b[1],b[0],b0+H,b[1],a[0],b0,a[1],b[0],b0+H,b[1],a[0],b0+H,a[1]);U.push(0,0,n,0,n,1,0,0,n,1,0,1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;grup.add(m);
 const idx=THREE.ShapeUtils.triangulateShape(c.map(q=>new THREE.Vector2(q[0],q[1])),[]),R=[];for(const t of idx)for(const i of t)R.push(c[i][0],b0+H,c[i][1]);
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(R,3));rg.computeVertexNormals();
 const rm=new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0x9a958c,side:THREE.DoubleSide}));rm.receiveShadow=true;grup.add(rm);}
function ayaKur(grup,ekle){const r=TK.ayaR;if(!r)return;const p=r.parts.find(q=>q.t==='box'&&q.c&&q.h>8),c=p.c;let b0=1e9;for(const q of c)b0=Math.min(b0,hAt(q[0],q[1]));
 // kilisenin ekseni: doğu-batıya yakın kenarların en uzunu
 let en=0,ux=1,uy=0;for(let k=0;k<c.length;k++){const a=c[k],b=c[(k+1)%c.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dy=(b[1]-a[1])/L;if(Math.abs(dx)>0.7&&L>en){en=L;ux=dx;uy=dy;}}
 if(ux<0){ux=-ux;uy=-uy;}const vx=-uy,vy=ux;   // u: doğuya, v: ona dik
 let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of c){const u=q[0]*ux+q[1]*uy,v=q[0]*vx+q[1]*vy;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
 const at2=(u,v)=>[u*ux+v*vx,u*uy+v*vy],H=p.h,a=Math.atan2(uy,ux),KR=[112,124,134],TS=[226,218,200],ALT=[206,196,176];
 const kt=kiliseDokusu();kt.wrapS=THREE.RepeatWrapping;kabuk(grup,c,b0,H,new THREE.MeshLambertMaterial({map:kt}),4.2);
 {const Y=Yapi();
  // korniş
  for(let k=0;k<c.length;k++){const A=c[k],B=c[(k+1)%c.length],L=Math.hypot(B[0]-A[0],B[1]-A[1]),mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2;Y.kutu(mx,b0+H+0.2,my,L+0.6,0.4,0.6,ALT,-Math.atan2(B[1]-A[1],B[0]-A[0]));}
  grup.add(Object.assign(new THREE.Mesh(Y.geo(),LAM()),{castShadow:true}));}
 const[mx,my]=at2((u0+u1)/2+1.5,(v0+v1)/2);
 {const Y=Yapi();Y.sil(0,H+1.8,0,6.4,6.4,3.6,TS,24);Y.sil(0,H+3.7,0,6.8,6.8,0.3,ALT,24);Y.kure(0,H+3.7,0,6.2,KR,0.62,24);Y.sil(0,H+8.0,0,0.25,0.25,1.4,[226,190,80],8);
  Y.kutu(0,H+9.0,0,0.12,1.3,0.12,[226,190,80]);Y.kutu(0,H+9.15,0,0.12,0.12,0.7,[226,190,80]);
  for(let k=0;k<16;k++){const t=k*TAU/16;Y.kutu(Math.cos(t)*6.42,H+1.9,Math.sin(t)*6.42,0.12,2.0,0.8,[46,60,76],-t+Math.PI/2);}ekle(Y,mx,my,a,b0);}
 for(const s of[v0+2.4,v1-2.4]){const[tx,ty]=at2(u0+2.4,s),Y=Yapi(),T=H+9;Y.kutu(0,T/2,0,4.6,T,4.6,TS);Y.kutu(0,H+0.2,0,5.0,0.4,5.0,ALT);Y.kutu(0,T+0.15,0,5.1,0.3,5.1,ALT);
  // çan katı: dört yüzde kemerli açıklık
  for(const t of[-1,1]){Y.kutu(t*2.31,T-2.6,0,0.06,2.8,1.5,[52,52,58]);Y.kutu(0,T-2.6,t*2.31,1.5,2.8,0.06,[52,52,58]);Y.sil(t*2.31,T-1.2,0,0.75,0.75,0.06,[52,52,58],12,0,0,Math.PI/2);Y.sil(0,T-1.2,t*2.31,0.75,0.75,0.06,[52,52,58],12,0,Math.PI/2,0);}
  Y.sil(0,T+1.1,0,1.9,1.9,1.6,TS,12);Y.kure(0,T+1.9,0,1.9,KR,0.9,12);Y.kutu(0,T+4.4,0,0.1,1.1,0.1,[226,190,80]);Y.kutu(0,T+4.55,0,0.1,0.1,0.6,[226,190,80]);ekle(Y,tx,ty,a,b0);}}

// ================================================================ İstiklal'in simge yapıları
// Çiçek Pasajı (Cité de Pera), Narmanlı Han ve Botter Apartmanı: OSM kütlesinin caddeye bakan yüzüne elle çizilmiş
// tarihi cephe (pilastrlar, kat silmeleri, pencere tipi, zemin katta pasaj kemeri ya da kemerli açıklıklar, ad bandı).
// Atlas Sineması: cepheden taşan ışıklı dikey tabela. Galatasaray Lisesi: caddeye bakan bahçe cephesinde taş babalı
// demir kapı ve parmaklıklı duvar. Sent Antuan: kırmızı tuğla.
function tarihiCephe(L,H,o){const PX=Math.min(36,2000/L),W=Math.max(64,Math.round(L*PX)),HH=Math.round(H*PX);
 return yazi(W,HH,(x,w,h)=>{const m=v=>v*PX,zk=4.8,ust=1.3,katH=(H-zk-ust)/o.kat,nb=Math.max(1,Math.round(L/o.bay)),bw=w/nb;
  x.fillStyle=o.renk;x.fillRect(0,0,w,h);
  x.strokeStyle='rgba(60,40,20,0.08)';x.lineWidth=1;for(let y=0;y<h;y+=m(0.42)){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
  // zemin kat: rustik taş, koyu
  x.fillStyle='rgba(90,70,50,0.18)';x.fillRect(0,h-m(zk),w,m(zk));x.strokeStyle='rgba(60,40,20,0.25)';for(let y=h-m(zk);y<h;y+=m(0.6)){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
  // pilastrlar ve kat silmeleri
  x.fillStyle=o.acik;for(let i=0;i<=nb;i++)x.fillRect(i*bw-m(0.24),m(ust),m(0.48),h-m(ust)-m(zk));
  for(let k=0;k<=o.kat;k++){const y=h-m(zk)-k*m(katH);x.fillRect(0,y-m(0.2),w,m(0.26));}
  // pencereler
  for(let k=0;k<o.kat;k++)for(let i=0;i<nb;i++){const cx=i*bw+bw/2,y1=h-m(zk)-k*m(katH)-m(0.75),wh=m(katH*0.6),ww=Math.min(bw*0.44,m(1.5)),y0=y1-wh;
   x.fillStyle=o.acik;x.fillRect(cx-ww/2-m(0.16),y0-m(0.16),ww+m(0.32),wh+m(0.32));
   if(o.pen==='alinlik'){x.beginPath();x.moveTo(cx-ww/2-m(0.3),y0-m(0.2));x.lineTo(cx,y0-m(0.75));x.lineTo(cx+ww/2+m(0.3),y0-m(0.2));x.closePath();x.fill();}
   x.fillStyle='#2b3744';x.beginPath();
   if(o.pen==='kemer'||o.pen==='nuvo'){x.moveTo(cx-ww/2,y1);x.lineTo(cx-ww/2,y0+ww/2);x.arc(cx,y0+ww/2,ww/2,Math.PI,0);x.lineTo(cx+ww/2,y1);}
   else x.rect(cx-ww/2,y0,ww,wh);x.closePath();x.fill();
   x.strokeStyle=o.acik;x.lineWidth=m(0.07);x.beginPath();x.moveTo(cx,y0+m(0.2));x.lineTo(cx,y1);x.moveTo(cx-ww/2,y0+wh*0.45);x.lineTo(cx+ww/2,y0+wh*0.45);x.stroke();
   // Art Nouveau: pencere üstünde kıvrık çiçek kabartması, balkon demiri
   if(o.pen==='nuvo'){x.strokeStyle='rgba(150,140,120,0.9)';x.lineWidth=m(0.06);for(const s of[-1,1]){x.beginPath();x.moveTo(cx,y0-m(0.25));x.bezierCurveTo(cx+s*m(0.6),y0-m(0.9),cx+s*m(1.0),y0-m(0.1),cx+s*m(0.55),y0+m(0.25));x.stroke();}
    x.fillStyle='rgba(150,140,120,0.9)';x.beginPath();x.arc(cx,y0-m(0.35),m(0.14),0,TAU);x.fill();}
   if(k===0||(o.pen==='nuvo'&&k%2===0)){x.strokeStyle='#1d1d1f';x.lineWidth=m(0.05);const by=y1+m(0.05),bh=m(0.95);x.strokeRect(cx-ww/2-m(0.3),by-bh,ww+m(0.6),bh);
    for(let t=cx-ww/2-m(0.3);t<=cx+ww/2+m(0.3);t+=m(0.14)){x.beginPath();x.moveTo(t,by-bh);x.lineTo(t,by);x.stroke();}}}
  // korniş: dişli saçak
  x.fillStyle=o.acik;x.fillRect(0,0,w,m(ust));x.fillStyle='rgba(60,40,20,0.25)';x.fillRect(0,m(ust)-m(0.12),w,m(0.12));for(let t=0;t<w;t+=m(0.34))x.fillRect(t,m(ust),m(0.17),m(0.2));
  // zemin kat açıklıkları
  for(let i=0;i<nb;i++){const cx=i*bw+bw/2,ww=bw*0.78,y1=h,y0=h-m(zk)+m(0.7),orta=o.pasaj&&i===((nb/2)|0);
   if(orta){const pw=Math.min(bw*0.92,m(3.6));x.fillStyle=o.acik;x.beginPath();x.moveTo(cx-pw/2-m(0.3),y1);x.lineTo(cx-pw/2-m(0.3),y0+pw/2-m(0.3));x.arc(cx,y0+pw/2-m(0.3),pw/2+m(0.3),Math.PI,0);x.lineTo(cx+pw/2+m(0.3),y1);x.closePath();x.fill();
    const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#5a3a1e');g.addColorStop(1,'#e9b866');x.fillStyle=g;x.beginPath();x.moveTo(cx-pw/2,y1);x.lineTo(cx-pw/2,y0+pw/2);x.arc(cx,y0+pw/2,pw/2,Math.PI,0);x.lineTo(cx+pw/2,y1);x.closePath();x.fill();
    x.fillStyle='rgba(255,230,170,0.9)';for(let k=0;k<4;k++){x.beginPath();x.arc(cx,y0+pw/2+k*m(0.9),m(0.12),0,TAU);x.fill();}
    x.fillStyle='#1b2a3a';x.fillRect(cx-m(2.2),y0-m(0.95),m(4.4),m(0.6));x.fillStyle='#f0c860';x.font=`bold ${m(0.42)|0}px Georgia,serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(o.pasaj,cx,y0-m(0.64));continue;}
   const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#3a2c22');g.addColorStop(1,'#7a5a3a');x.fillStyle='#2a1e18';
   if(o.kemerZemin){x.beginPath();x.moveTo(cx-ww/2,y1);x.lineTo(cx-ww/2,y0+ww/2);x.arc(cx,y0+ww/2,ww/2,Math.PI,0);x.lineTo(cx+ww/2,y1);x.closePath();x.fill();x.fillStyle=g;x.beginPath();x.moveTo(cx-ww/2+m(0.12),y1);x.lineTo(cx-ww/2+m(0.12),y0+ww/2);x.arc(cx,y0+ww/2,ww/2-m(0.12),Math.PI,0);x.lineTo(cx+ww/2-m(0.12),y1);x.closePath();x.fill();}
   else{x.fillRect(cx-ww/2,y0,ww,y1-y0);x.fillStyle=g;x.fillRect(cx-ww/2+m(0.1),y0+m(0.1),ww-m(0.2),y1-y0-m(0.1));x.fillStyle='rgba(255,220,150,0.5)';x.fillRect(cx-ww/2+m(0.1),y0+m(0.1),ww-m(0.2),m(0.12));}}
  // ad bandı
  if(o.ad){const fs=m(0.62),bwid=Math.min(w*0.86,x.measureText?fs*o.ad.length*0.78+m(1.2):w*0.6),by=h-m(zk)-m(katH*0.5)+m(0.1);
   x.font=`bold ${fs|0}px Georgia,'Times New Roman',serif`;const tw=Math.min(w*0.9,x.measureText(o.ad).width+m(1.2));
   if(o.pasaj){x.font=`bold ${m(1.0)|0}px Georgia,'Times New Roman',serif`;const tw2=Math.min(w*0.9,x.measureText(o.ad).width+m(1.6));x.fillStyle=o.acik;x.fillRect(w/2-tw2/2,h-m(zk)-m(1.45),tw2,m(1.3));x.strokeStyle='#8a6a3a';x.lineWidth=m(0.06);x.strokeRect(w/2-tw2/2,h-m(zk)-m(1.45),tw2,m(1.3));x.fillStyle='#6a4a22';x.textAlign='center';x.textBaseline='middle';x.fillText(o.ad,w/2,h-m(zk)-m(0.78));}
   else{x.fillStyle='rgba(40,30,20,0.85)';x.fillRect(w/2-tw/2,h-m(zk)+m(0.05),tw,m(0.7));x.fillStyle='#f0d080';x.textAlign='center';x.textBaseline='middle';x.fillText(o.ad,w/2,h-m(zk)+m(0.4));}}});}

// kaydın caddeye bakan en yakın yüzü
function caddeYuzu(r){const p=r.parts.find(q=>q.t==='box'&&q.c&&!q.z0);if(!p)return null;const c=p.c;let best=null;
 for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<4)continue;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,q=IST.yakinNokta(mx,my),nx=p.nr[i*2],ny=p.nr[i*2+1];
  if(((q.x-mx)*nx+(q.y-my)*ny)/(q.d||1)<0.6)continue;if(!best||q.d<best.d)best={a,b,L,nx,ny,d:q.d,p};}return best;}
let IKG=null,IKH=false;
function ikonHazir(){if(IKH)return;IKH=true;
 for(const o of Object.values(IKON)){const r=ikonKaydi(o);if(!r)continue;for(const p of r.parts)p.gd=1;   // donatı (klima, tente) koymasın
  const p=r.parts.find(q=>q.t==='box'&&q.c&&!q.z0);if(p){p.shop=false;p.korn=false;if(o.h&&p.h<o.h){p.h=o.h;p.top=o.h+(p.pitch||0);}}}
 // Sent Antuan: kırmızı tuğla neo-gotik
 const sa=kayitBul(41.03227,28.97712);if(sa)for(const p of sa.parts)if(p.t==='box'){p.wall=[158,72,52];if(p.roof)p.roof=[92,70,60];}
 // Galatasaray Lisesi: caddeye bakan açık bahçe cephesi (eksenden 16 m içinde dolu yer olmayan en uzun parça)
 const[lx,ly]=P(41.03280,28.97867),q0=IST.yakinNokta(lx,ly);let bas=null,en=null,cur=null;
 for(let s=Math.max(0,q0.s-140);s<=Math.min(YOL.len,q0.s+140);s+=2){const q=at(YOL,s);let nx=-q[3],ny=q[2];if((lx-q[0])*nx+(ly-q[1])*ny<0){nx=-nx;ny=-ny;}
  const acik=duvar(q[0],q[1],nx,ny,16)==null;if(acik){if(cur==null)cur=s;if(en==null||s-cur>en[1]-en[0])en=[cur,s];}else cur=null;}
 if(en&&en[1]-en[0]>20){const kol=[];TK.lise={s0:en[0]+1,s1:en[1]-1,kapi:en[0]+16,yon:Math.sign(((lx-at(YOL,en[0])[0])*-at(YOL,en[0])[3]+(ly-at(YOL,en[0])[1])*at(YOL,en[0])[2]))||1};
  const L=TK.lise,o=6.9;
  for(let s=L.s0;s<L.s1;s+=3){const s1=Math.min(L.s1,s+3);if(Math.abs((s+s1)/2-L.kapi)<4.2)continue;const a=at(YOL,s),b=at(YOL,s1),ox=-a[3]*L.yon*o,oy=a[2]*L.yon*o,ax=a[0]+ox,ay=a[1]+oy,bx=b[0]-b[3]*L.yon*o,by=b[1]+b[2]*L.yon*o;
   addCol({k:1,cx:(ax+bx)/2,cy:(ay+by)/2,ux:(bx-ax)/(Math.hypot(bx-ax,by-ay)||1),uy:(by-ay)/(Math.hypot(bx-ax,by-ay)||1),hl:Math.hypot(bx-ax,by-ay)/2+0.05,hw:0.3,st:0});}
  // kapı kapalı: kanatlar da engel
  const k=at(YOL,L.kapi),kx=k[0]-k[3]*L.yon*o,ky=k[1]+k[2]*L.yon*o;L.kx=kx;L.ky=ky;addCol({k:1,cx:kx,cy:ky,ux:k[2],uy:k[3],hl:4.4,hw:0.35,st:0});}}

function ikonKur(){const grup=new THREE.Group();grup.name='istiklalSimge';
 for(const o of Object.values(IKON)){const r=ikonKaydi(o);if(!r)continue;const y=caddeYuzu(r);if(!y)continue;const p=y.p,top=binaH(r)+p.h,za=Math.min(hAt(y.a[0],y.a[1]),hAt(y.b[0],y.b[1]))-0.4,H=top-za;
  const t=tarihiCephe(y.L,H,o),ox=y.nx*0.07,oy=y.ny*0.07,A=y.a,B=y.b;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([A[0]+ox,za,A[1]+oy,B[0]+ox,za,B[1]+oy,B[0]+ox,top,B[1]+oy,A[0]+ox,za,A[1]+oy,B[0]+ox,top,B[1]+oy,A[0]+ox,top,A[1]+oy],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();
  // OSM sırası yüzü ters çevirmiş olabilir: normal dışa baksın
  const nn=g.attributes.normal;if(nn.getX(0)*y.nx+nn.getZ(0)*y.ny<0){const P_=g.attributes.position.array,U_=g.attributes.uv.array;for(let i=0;i<P_.length;i+=9)for(let j=0;j<3;j++){const t_=P_[i+3+j];P_[i+3+j]=P_[i+6+j];P_[i+6+j]=t_;}
   for(let i=0;i<U_.length;i+=6)for(let j=0;j<2;j++){const t_=U_[i+2+j];U_[i+2+j]=U_[i+4+j];U_[i+4+j]=t_;}g.computeVertexNormals();}
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:t}));m.receiveShadow=true;grup.add(m);
  // korniş çıkıntısı
  const Y=Yapi();Y.kutu((A[0]+B[0])/2+y.nx*0.35,top-0.3,(A[1]+B[1])/2+y.ny*0.35,y.L,0.4,0.7,o.acik.match(/\w\w/g).map(h=>parseInt(h,16)),-Math.atan2(B[1]-A[1],B[0]-A[0]));grup.add(new THREE.Mesh(Y.geo(),LAM()));}
 // Atlas Sineması: dikey ışıklı tabela
 {const r=kayitBul(41.03418,28.97917),y=r&&caddeYuzu(r);if(y){const mx=y.a[0]+(y.b[0]-y.a[0])*0.3,my=y.a[1]+(y.b[1]-y.a[1])*0.3,z=hAt(mx,my);
  const t=yazi(128,512,(x,w,h)=>{x.fillStyle='#7a1218';x.fillRect(0,0,w,h);x.strokeStyle='#f3c34a';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#ffe9a8';x.font='bold 84px Georgia,serif';x.textAlign='center';x.textBaseline='middle';
   'ATLAS'.split('').forEach((c,i)=>x.fillText(c,w/2,62+i*92));});
  const mm=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.15});TK.atlasM=mm;
  const bx=new THREE.Mesh(new THREE.BoxGeometry(0.35,6,1.5),[0,1,2,3,4,5].map(i=>i===4||i===5?mm:new THREE.MeshLambertMaterial({color:0x5a0e12})));
  bx.position.set(mx+y.nx*0.95,z+9,my+y.ny*0.95);bx.rotation.y=-Math.atan2(y.ny,y.nx);grup.add(bx);
  // giriş saçağı
  const Y=Yapi();Y.kutu(mx+y.nx*1.1,z+4.4,my+y.ny*1.1,1.6,0.35,6,[150,24,30],-Math.atan2(y.ny,y.nx));grup.add(new THREE.Mesh(Y.geo(),LAM()));}}
 // Galatasaray Lisesi kapısı ve parmaklık
 if(TK.lise){const L=TK.lise,o=6.9,Y=Yapi(),TAS=[214,204,186],DEM=[24,26,30],ALT=[200,160,60];
  const nokta=s=>{const a=at(YOL,s);return[a[0]-a[3]*L.yon*o,a[1]+a[2]*L.yon*o,a];};
  for(let s=L.s0;s<L.s1;s+=3){const s1=Math.min(L.s1,s+3);if(Math.abs((s+s1)/2-L.kapi)<4.2)continue;const[ax,ay]=nokta(s),[bx,by]=nokta(s1),ln=Math.hypot(bx-ax,by-ay),ry=-Math.atan2(by-ay,bx-ax),mx=(ax+bx)/2,my=(ay+by)/2,z=Math.min(hAt(ax,ay),hAt(bx,by));
   Y.kutu(mx,z+0.45,my,ln+0.02,0.9,0.55,TAS,ry);Y.kutu(mx,z+0.95,my,ln+0.02,0.1,0.62,[190,180,160],ry);
   for(let t=0.15;t<ln;t+=0.18){const px=ax+(bx-ax)*t/ln,py=ay+(by-ay)*t/ln;Y.kutu(px,z+1.75,py,0.035,1.5,0.035,DEM);Y.koni(px,z+2.56,py,0.04,0.12,ALT,4);}
   Y.kutu(mx,z+1.2,my,ln,0.05,0.05,DEM,ry);Y.kutu(mx,z+2.35,my,ln,0.05,0.05,DEM,ry);
   Y.kutu(ax,z+1.3,ay,0.6,2.6,0.7,TAS,ry);Y.kutu(ax,z+2.65,ay,0.75,0.12,0.85,[190,180,160],ry);}
  // kapı: iki büyük taş baba, üstte fener, arada iki kanatlı demir kapı ve kemerli taç, ad levhası
  const[kx,ky,k]=nokta(L.kapi),z=hAt(kx,ky),ux=k[2],uy=k[3],ry=-Math.atan2(uy,ux);
  for(const t of[-1,1]){const px=kx+ux*t*4.6,py=ky+uy*t*4.6;Y.kutu(px,z+2.6,py,1.4,5.2,1.4,TAS,ry);Y.kutu(px,z+5.3,py,1.7,0.3,1.7,[196,186,166],ry);Y.kutu(px,z+0.4,py,1.7,0.8,1.7,[190,180,160],ry);
   Y.sil(px,z+5.8,py,0.12,0.12,0.7,DEM,8);Y.kure(px,z+6.35,py,0.32,[240,220,150],1.2,10);Y.koni(px,z+6.8,py,0.3,0.3,DEM,8);}
  for(let t=-3.8;t<=3.8;t+=0.2){const px=kx+ux*t,py=ky+uy*t,hh=3.5+Math.cos(t/3.8*Math.PI/2)*0.8;Y.kutu(px,z+hh/2,py,0.04,hh,0.04,DEM);Y.koni(px,z+hh+0.08,py,0.05,0.16,ALT,4);}
  for(const hh of[0.4,1.6,3.2])Y.kutu(kx,z+hh,ky,7.6,0.07,0.07,DEM,ry);Y.kutu(kx,z+2.0,ky,0.08,4.0,0.12,DEM,ry);
  for(const t of[-1,1])Y.kure(kx+ux*t*1.9,z+2.4,ky+uy*t*1.9,0.32,ALT,1,10);
  Y.kutu(kx,z+5.15,ky,7.9,1.0,0.1,[30,40,60],ry);
  const gm=new THREE.Mesh(Y.geo(),LAM());gm.castShadow=true;grup.add(gm);
  // ad levhası: iki baba arasında, iki yüzlü (caddeye ve bahçeye)
  const lt=yazi(1024,118,(x,w,h)=>{x.fillStyle='#14284a';x.fillRect(0,0,w,h);x.strokeStyle='#d8b452';x.lineWidth=6;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#e8c860';x.font='bold 64px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GALATASARAY LİSESİ · 1481',w/2,h/2+4);});
  const lm=new THREE.MeshLambertMaterial({map:lt}),sx=k[3]*L.yon,sy=-k[2]*L.yon;   // s: caddeye doğru
  for(const s of[1,-1]){const pl=new THREE.Mesh(new THREE.PlaneGeometry(7.9,0.92),lm);pl.position.set(kx+sx*0.07*s,z+5.15,ky+sy*0.07*s);pl.lookAt(kx+sx*10*s,z+5.15,ky+sy*10*s);grup.add(pl);}}
 R3.scene.add(grup);IKG={grup};}

// ---------------------------------------------------------------- bağla
const MERKEZ=at(YOL,YOL.len/2),TKM=TK.anit;let saat=0;
HOOK.sync3.push(()=>{
 if(!TKH)try{taksimHazir();}catch(e){console.warn('Taksim',e);}
 if(!IKH)try{ikonHazir();}catch(e){console.warn('İstiklal simgeleri',e);}
 if(typeof V3==='function'&&!V3()){if(TRM)TRM.grup.visible=false;if(HAT)HAT.grup.visible=false;if(TEZG&&TEZG.grup)TEZG.grup.visible=false;if(IKG)IKG.grup.visible=false;if(TKG)TKG.grup.visible=false;return;}
 const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y,d=Math.hypot(px-MERKEZ[0],py-MERKEZ[1]);
 const yakin=d<900;
 if(yakin&&!HAT){try{hatKur();}catch(e){console.warn('İstiklal hattı',e);HAT={grup:new THREE.Group()};}}
 if(yakin&&!TRM){try{tramvayKur();}catch(e){console.warn('nostaljik tramvay',e);}}
 if(yakin&&!IKG){try{ikonKur();}catch(e){console.warn('İstiklal simgeleri',e);IKG={grup:new THREE.Group()};}}
 if(yakin&&(!TEZG||!TEZG.grup)){try{tezgahKur();}catch(e){console.warn('İstiklal tezgâhları',e);TEZG=TEZG||{yer:[]};TEZG.grup=new THREE.Group();}}
 if(d<700)saticilar();
 for(const o of[TRM,HAT,TEZG,IKG])if(o&&o.grup)o.grup.visible=yakin;
 const dk=typeof DARK==='number'?DARK:0;
 if(TRM){slopeSet(TRM.grup,TR.x,TR.y,TR.a,TL);TRM.cam.emissiveIntensity=dk*0.8;}
 // Taksim: AKM gizlendiği için uzaktan da görünmeli (sis 1 km'de kapanır)
 const dt=Math.hypot(px-TKM[0],py-TKM[1]);
 if(!TKG&&dt<1300){try{taksimKur();}catch(e){console.warn('Taksim',e);TKG={grup:new THREE.Group()};}}
 if(TKG){TKG.grup.visible=dt<1600;if(TKG.grup.visible){saat+=0.033;
  if(TK.akmM){TK.akmM.mk.emissiveIntensity=dk*0.45;TK.akmM.mCam.emissiveIntensity=dk*0.2;}if(TK.kureM)TK.kureM.material.emissiveIntensity=0.15+dk*0.35;if(TK.atlasM)TK.atlasM.emissiveIntensity=0.15+dk*0.85;
  // bayraklar dalgalanır: direkten uzaklaştıkça artan dalga
  if(dt<300&&TK.bayrak)for(const m of TK.bayrak){const p=m.geometry.attributes.position,a=p.array,b=m.userData.p0;for(let i=0;i<a.length;i+=3){const x=b[i];a[i+2]=Math.sin(saat*4+m.userData.f+x*1.9)*0.16*x;a[i+1]=b[i+1]-x*x*0.03;}p.needsUpdate=true;}}}});
window.ISTIKLAL_TRAMVAY=TR;
})();
