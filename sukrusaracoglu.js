'use strict';
/* Şükrü Saraçoğlu Stadyumu (Kadıköy): uydu görüntüsü (Esri World Imagery, z19) ve OSM tabanına (yapı 202×165 m, saha 108×69 m)
   bakılarak yerinde ve gerçek ölçüsünde kuruldu. Uyduda çatı ≈40 m yüksekte olduğu için kuzeydoğuya ≈15 m yatık görünür; yerleşim
   OSM tabanına göre (yollar uyduyla örtüşüyor). Saha ekseni kuzey-kuzeybatıdan güney-güneydoğuya.
   · Dört tribün kapalı, köşeler dolu: alt kat 26 sıra, loca katı (cam cephe ve LED şerit), üst kat 22 sıra, sarı-lacivert koltuk blokları.
     Sıralar yuvarlatılmış dikdörtgenin dışa doğru ötelemeleri; köşe yarıçapı 6 m'den dış cephede 42 m'ye büyür (uydudaki pahlı köşeler).
   · Çatı bütün tribünleri örter: beyaz membran, iç kenarı 35 m, dışı 39,6 m; üstünde her yanda kafes kiriş, köşelerde çapraz
     kirişler; batı çatıda "ATATÜRK", doğu çatıda "MUSTAFA KEMAL" yazısı (uydudaki gibi). İç kenarın altında projektör sırası.
   · Dış cephe: Higgsfield dokusu (assets/stad/cephe.webp: beton kolonlar, turnike kapıları, delikli metal kaplama, lacivert-sarı bant).
   · Saha: 105×68 çizgiler, biçme şeritleri, kaleler ve ağlar, köşe bayrakları, yedek kulübeleri.
   · Stada girilmez: dış cephe kapalı bir çarpışma halkası, taban da tek çokgen; yaya ve araçlar içinden geçemez.
   · Taban zemini düzlenir (yükseklik ızgarası), OSM'deki stat yapısı ve içine düşen çalı/donatı gizlenir. */
(function(){
if(typeof THREE==='undefined'||typeof HOOK==='undefined'||typeof P!=='function')return;
// ---------------------------------------------------------------- yerel çerçeve
// s: saha boyunca (güney kalesine +), d: enine (batı, Maraton tribünü +). Köken saha ortası.
const MERKEZ=[40.987627,29.036939],AX=0.43015,AY=0.90275;
const O=P(MERKEZ[0],MERKEZ[1]);
const w=(s,d)=>[O[0]+AX*s-AY*d,O[1]+AY*s+AX*d];
const yerel=(x,y)=>{const dx=x-O[0],dy=y-O[1];return[dx*AX+dy*AY,-dx*AY+dy*AX];};
const SA=52.5,SB=34,KY=3.66,KZ=2.44;                         // saha yarı boyları (105×68), kale yarı genişliği, yüksekliği
const A0=59,B0=40,RC0=6,KR=0.85;                             // t=0 iç sınır (yarı boylar), köşe yarıçapı; yarıçap t ile KR oranında büyür
const TD=42,TDIS=42.8;                                       // dış cephe, çatının dış kenarı (t)
const ALT={t0:2.24,n:26,der:0.76,z0:1.2,dz:0.4},UST={t0:25,n:22,der:0.76,z0:16.9,dz:0.56},KOLTUK=0.48;   // sıra derinliği, koltuk aralığı
const LT=22,LZ=11.6,LCAM=23,LUST=16.4;                       // loca yolu, cam cephe, üst kat önü
const CT0=1,CZ0=35,CZ1=39.6,catiZ=t=>CZ0+(t-CT0)/(TDIS-CT0)*(CZ1-CZ0);
const KIR_S=[-48,-42,-36,-32,-28,-24,-18,-12,-6,0,6,12,18,24,28,32,36,42,48],KIR_D=[-30,-24,-18,-12,-6,-2,2,6,12,18,24,30],NC=8;
const KORI_S=new Set([-48,-36,-24,-12,0,12,24,36,48]),KORI_D=new Set([-30,-18,-6,6,18,30]);
const G={h0:0,h0ok:false,hazir:false,grup:null,ic:null,kayit:null,gizlenen:0,koltuk:0};

// ---------------------------------------------------------------- yuvarlatılmış dikdörtgen halkaları
// halka(t): t ötelemesindeki noktalar. Kenarlarda ara noktalar sabit konumlarda (her halkada aynı sayı, tüneller ışınsal şerit olur).
function halka(t){const A=A0+t,B=B0+t,r=RC0+KR*t,a=A-r,b=B-r,o=[],NR=[[1,0],[0,1],[-1,0],[0,-1]];
 const yan=(k,L)=>{for(const v of L){const p=k===0?[A,v]:k===1?[v,B]:k===2?[-A,v]:[v,-B];
   o.push({s:p[0],d:p[1],ns:NR[k][0],nd:NR[k][1],k,v,kori:(k===0||k===2)?KORI_D.has(v):KORI_S.has(v)});}};
 const kose=(cs,cd,a0,ki)=>{for(let i=0;i<NC;i++){const an=a0+i/NC*Math.PI/2,c=Math.cos(an),sn=Math.sin(an);o.push({s:cs+c*r,d:cd+sn*r,ns:c,nd:sn,k:-1,ki,v:an,kori:i>0&&i%2===0});}};
 yan(0,[-b,...KIR_D]);kose(a,b,0,0);
 yan(1,[a,...KIR_S.slice().reverse()]);kose(-a,b,Math.PI/2,1);
 yan(2,[b,...KIR_D.slice().reverse()]);kose(-a,-b,Math.PI,2);
 yan(3,[-a,...KIR_S]);kose(a,-b,1.5*Math.PI,3);
 return o;}
const H0=halka(0),N=H0.length;
// yuvarlatılmış dikdörtgen işaretli uzaklığı; tBul: noktanın halka ötelemesi (saha içi −1)
const sdf=(s,d,t)=>{const r=RC0+KR*t,qx=Math.abs(s)-(A0+t-r),qy=Math.abs(d)-(B0+t-r);return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;};
function tBul(s,d){if(sdf(s,d,0)<=0)return -1;if(sdf(s,d,70)>0)return 99;let a=0,b=70;for(let i=0;i<16;i++){const m=(a+b)/2;if(sdf(s,d,m)>0)a=m;else b=m;}return(a+b)/2;}

const taban=()=>R3&&TOPO3?G.h0:0;

// ---------------------------------------------------------------- harita: eski yapıyı gizle, zemini düzle, maske ve çarpışmalar
function kolSil(r,ps=r.parts){const ait=c=>ps.some(p=>{if(p.nc)return false;
  if(c.k===0)return(p.t==='cyl'||p.t==='cone'||p.t==='tree')&&p.x===c.x&&p.y===c.y;
  if(c.k===1)return!!p.ob&&p.ob.cx===c.cx&&p.ob.cy===c.cy&&p.ob.hl===c.hl;
  return p.t==='box'&&!!p.c&&p.c.length===c.n&&p.c[0][0]===c.f[0]&&p.c[0][1]===c.f[1];});
 const i0=clamp((r.x0/CGC)|0,0,CGW-1),i1=clamp((r.x1/CGC)|0,0,CGW-1),j0=clamp((r.y0/CGC)|0,0,CGH-1),j1=clamp((r.y1/CGC)|0,0,CGH-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*CGW+i;CGRID[k]=CGRID[k].filter(c=>!ait(c));}}
const icinde=(x,y,m)=>{const[s,d]=yerel(x,y);return tBul(s,d)<m;};
// çokgen saha ortasını içine alıyor mu (OSM'deki stat halkası; köşeleri yeni cepheden taşabilir)
const pipO=c=>{let r=false;for(let i=0,j=c.length-1;i<c.length;j=i++){const[xi,yi]=c[i],[xj,yj]=c[j];if((yi>O[1])!==(yj>O[1])&&O[0]<(xj-xi)*(O[1]-yi)/(yj-yi)+xi)r=!r;}return r;};
function kutuKol(s0,d0,s1,d1,kal){const[x0,y0]=w(s0,d0),[x1,y1]=w(s1,d1),L=Math.hypot(x1-x0,y1-y0);if(L<0.05)return;
 addCol({k:1,cx:(x0+x1)/2,cy:(y0+y1)/2,ux:(x1-x0)/L,uy:(y1-y0)/L,hl:L/2+0.05,hw:kal/2});}
function hazirla(){if(G.hazir)return;G.hazir=true;
 // OSM'deki stat yapısı ve içine düşen her şey (saha çokgenine dağılan çalılar) gizlenir
 for(const r of STATIC){if(r.gizli||r.x1<O[0]-140||r.x0>O[0]+140||r.y1<O[1]-140||r.y0>O[1]+140)continue;
  const ic_=p=>(p.c||[[p.x,p.y]]).every(([x,y])=>icinde(x,y,45))||(!!p.c&&p.c.length>12&&pipO(p.c)),ip=r.parts.filter(ic_);if(!ip.length)continue;
  // kaydın bir kısmı içerideyse (stat halkası + dışarıdaki kulüp binası gibi) yalnız içerideki parçalar atılır
  if(ip.length<r.parts.length){kolSil(r,ip);r.parts=r.parts.filter(p=>!ic_(p));r.bhT=null;G.gizlenen++;continue;}
  kolSil(r);r.gizli=1;for(const p of r.parts)p.gd=1;G.gizlenen++;if(r.parts.every(p=>p.t==='tree'||p.t==='bush'))r.parts.length=0;if(r.parts.some(p=>p.t==='box'&&p.c&&p.c.length>12))G.kayit=r;}
 // maske: taban yol değil (araç yolu stadın içinden geçmesin)
 const R_=Math.ceil(110*MR),ci=(O[0]*MR)|0,cj=(O[1]*MR)|0;
 for(let j=Math.max(0,cj-R_);j<=Math.min(MH-1,cj+R_);j++)for(let i=Math.max(0,ci-R_);i<=Math.min(MW-1,ci+R_);i++){const x=(i+0.5)/MR,y=(j+0.5)/MR;
  if(!icinde(x,y,TDIS))continue;MASK[j*MW+i]&=~2;}
 // çarpışmalar: dış cephe boyunca kapalı duvar halkası ve bütün taban tek dışbükey çokgen (yaya ve araç içeri giremez, içeride doğan dışarı itilir)
 const hD=halka(TD+0.4);for(let i=0;i<N;i++){const j=(i+1)%N;kutuKol(hD[i].s,hD[i].d,hD[j].s,hD[j].d,0.8);}
 addCol(polyCol(halka(TD).map(p=>w(p.s,p.d))));
 // zemin: yükseklik ızgarası tabanda düz (ortalama kot), 46–62 m arası yumuşak geçiş
 try{if(typeof HG!=='undefined'&&typeof buildHG==='function'&&TOPO3){if(!HG.a)buildHG();const S=HG.S,a=HG.a;let top=0,n=0;const liste=[];
  const i0=Math.max(0,Math.floor((O[0]-170)/S)),i1=Math.min(HG.w-1,Math.ceil((O[0]+170)/S)),j0=Math.max(0,Math.floor((O[1]-170)/S)),j1=Math.min(HG.h-1,Math.ceil((O[1]+170)/S));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const[s,d]=yerel(i*S,j*S),t=tBul(s,d);if(t<62)liste.push([j*HG.w+i,t]);if(t<TD){top+=a[j*HG.w+i];n++;}}
  G.h0=n?top/n:0;for(const[k,t]of liste){if(t<46)a[k]=G.h0;else{const u=(t-46)/16,ss=u*u*(3-2*u);a[k]=G.h0+(a[k]-G.h0)*ss;}}
  for(const r of STATIC)if(r.x1>O[0]-200&&r.x0<O[0]+200&&r.y1>O[1]-200&&r.y0<O[1]+200)r.bhT=null;}}catch(e){console.warn('Şükrü Saraçoğlu zemin',e);}
 G.h0ok=true;}
if(typeof buildMap==='function'){const bm=buildMap;window.buildMap=function(){try{hazirla();}catch(e){console.warn('Şükrü Saraçoğlu',e);}return bm.apply(this,arguments);};}
// init() 40 ms'lik zamanlayıcıyla başlar; bu dosya ondan sonra yüklendiyse (STATIC dolu) sarmal hiç çağrılmaz: hemen hazırla
if(typeof STATIC!=='undefined'&&STATIC.length){try{hazirla();}catch(e){console.warn('Şükrü Saraçoğlu',e);}}

// ---------------------------------------------------------------- yapı kurucuları
function Yapi(){const P_=[],N_=[],C=[];
 const ekle=(g,m,col)=>{const q=g.index?g.toNonIndexed():g;if(m)q.applyMatrix4(m);if(!q.attributes.normal)q.computeVertexNormals();const p=q.attributes.position.array,n=q.attributes.normal.array;
  for(let i=0;i<p.length;i++){P_.push(p[i]);N_.push(n[i]);}for(let i=0;i<p.length/3;i++)C.push(col[0],col[1],col[2]);if(q!==g)q.dispose();g.dispose();};
 const M=(x,y,z,ry=0,rx=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(1,1,1));
 const c3=c=>c.map(v=>v>1?v/255:v),A=new THREE.Vector3(),B=new THREE.Vector3(),Y_=new THREE.Vector3(0,1,0);
 const tri=(a,b,c,col)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  for(const p of[a,b,c]){P_.push(p[0],p[1],p[2]);N_.push(nx,ny,nz);C.push(col[0],col[1],col[2]);}};
 return{
  kutu(x,y,z,w_,h,d,col,ry=0){ekle(new THREE.BoxGeometry(w_,h,d),M(x,y,z,ry),c3(col));},
  sil(x,y,z,r0,r1,h,col,n=8){ekle(new THREE.CylinderGeometry(r1,r0,h,n),M(x,y,z),c3(col));},
  cubuk(a,b,r,col,n=5){A.set(a[0],a[1],a[2]);B.set(b[0],b[1],b[2]);const L=A.distanceTo(B);if(L<1e-3)return;const g=new THREE.CylinderGeometry(r,r,L,n,1,true);
   const m=new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5),new THREE.Quaternion().setFromUnitVectors(Y_,B.clone().sub(A).normalize()),new THREE.Vector3(1,1,1));ekle(g,m,c3(col));},
  dort(a,b,c,d,col){const k=c3(col);tri(a,b,c,k);tri(a,c,d,k);},
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N_,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;},
  get say(){return P_.length/9;}};}
// dokulu dörtgenler (uv'li)
function Doku(){const P_=[],U=[];return{
 dort(a,b,c,d,ua,ub,uc,ud){P_.push(...a,...b,...c,...a,...c,...d);U.push(...ua,...ub,...uc,...ua,...uc,...ud);},
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();g.computeBoundingSphere();return g;},
 get say(){return P_.length/9;}};}
const LAM=(o={})=>new THREE.MeshLambertMaterial(Object.assign({vertexColors:true},o));
function tuval(w_,h,f){const c=document.createElement('canvas');c.width=w_;c.height=h;const x=c.getContext('2d');f(x,w_,h);const t=new THREE.CanvasTexture(c);t.anisotropy=R3.maxAniso||4;return t;}
function resim(src,f){const t=new THREE.Texture();t.anisotropy=R3.maxAniso||4;const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;if(f)f(t);};im.src=src;return t;}
const p3=(o,z)=>[o.s,z,o.d];      // halka noktası → yerel 3B (x=s, y=z, z=d)

// ---------------------------------------------------------------- dokular
// saha: s −59…59, d −40…40 (biçme şeritleri, çizgiler)
function sahaDokusu(){const PX=17.36;return tuval(2048,1388,(x,W,H)=>{const X=s=>(s+59)*PX,Y=d=>(d+40)*PX;
 x.fillStyle='#3f8f3c';x.fillRect(0,0,W,H);
 for(let i=0;i<22;i++){const s0=-59+i*118/22;x.fillStyle=i%2?'#4a9c45':'#3a8737';x.fillRect(X(s0),0,118/22*PX+1,H);}
 for(let i=0;i<26000;i++){const v=Math.random();x.fillStyle=v<0.5?'rgba(20,60,20,0.10)':'rgba(140,200,110,0.08)';x.fillRect(Math.random()*W,Math.random()*H,2,2);}
 x.strokeStyle='#f4f6f0';x.lineWidth=0.12*PX;x.fillStyle='#f4f6f0';
 const dik=(s0,d0,s1,d1)=>x.strokeRect(X(Math.min(s0,s1)),Y(Math.min(d0,d1)),Math.abs(s1-s0)*PX,Math.abs(d1-d0)*PX);
 dik(-SA,-SB,SA,SB);x.beginPath();x.moveTo(X(0),Y(-SB));x.lineTo(X(0),Y(SB));x.stroke();
 x.beginPath();x.arc(X(0),Y(0),9.15*PX,0,Math.PI*2);x.stroke();x.beginPath();x.arc(X(0),Y(0),0.2*PX,0,Math.PI*2);x.fill();
 for(const sg of[-1,1]){dik(sg*SA,-20.16,sg*(SA-16.5),20.16);dik(sg*SA,-9.16,sg*(SA-5.5),9.16);
  x.beginPath();x.arc(X(sg*(SA-11)),Y(0),0.2*PX,0,Math.PI*2);x.fill();
  const a=Math.acos(5.5/9.15);x.beginPath();sg>0?x.arc(X(SA-11),Y(0),9.15*PX,Math.PI-a,Math.PI+a):x.arc(X(-SA+11),Y(0),9.15*PX,-a,a);x.stroke();
  for(const dg of[-1,1]){x.beginPath();x.arc(X(sg*SA),Y(dg*SB),1*PX,0,Math.PI*2);x.stroke();}}});}
// çatı üstü: s −104…104, d −85…85; membran panel dikişleri ve yazılar (okuma yönü +s, harf üstü −d)
const CS0=-104,CD0=-85,CW_=208,CH_=170;
function catiDokusu(){const PX=2048/CW_;return tuval(2048,Math.round(CH_*PX),(x,W,H)=>{const X=s=>(s-CS0)*PX,Y=d=>(d-CD0)*PX;
 x.fillStyle='#ecece6';x.fillRect(0,0,W,H);
 const iç=halka(CT0),dış=halka(TDIS+0.2);x.strokeStyle='rgba(150,152,150,0.7)';x.lineWidth=3;
 for(let i=0;i<N;i++){x.beginPath();x.moveTo(X(iç[i].s),Y(iç[i].d));x.lineTo(X(dış[i].s),Y(dış[i].d));x.stroke();
  const j=(i+1)%N;for(const f of[0.25,0.5,0.75]){x.beginPath();x.moveTo(X(iç[i].s+(iç[j].s-iç[i].s)*f),Y(iç[i].d+(iç[j].d-iç[i].d)*f));x.lineTo(X(dış[i].s+(dış[j].s-dış[i].s)*f),Y(dış[i].d+(dış[j].d-dış[i].d)*f));x.lineWidth=1.2;x.stroke();x.lineWidth=3;}}
 for(const t of[9,17,25,33]){const h=halka(t);x.beginPath();h.forEach((p,i)=>i?x.lineTo(X(p.s),Y(p.d)):x.moveTo(X(p.s),Y(p.d)));x.closePath();x.lineWidth=1.5;x.stroke();}
 for(let i=0;i<9000;i++){x.fillStyle=`rgba(120,120,110,${Math.random()*0.05})`;x.fillRect(Math.random()*W,Math.random()*H,3,3);}
 const yaz=(m,s0,s1,d,boy)=>{x.save();x.fillStyle='#2a2b2d';x.font=`700 ${boy*PX}px Arial, Helvetica, sans-serif`;x.textAlign='center';x.textBaseline='middle';
  const n=m.length;for(let i=0;i<n;i++){if(m[i]===' ')continue;const s=s0+(s1-s0)*(i+0.5)/n;x.fillText(m[i],X(s),Y(d));}x.restore();};
 yaz('MUSTAFA KEMAL',-44,48,-(B0+22),9);yaz('ATATÜRK',-30,26,B0+22,10);});}
// ---------------------------------------------------------------- 3D: yapı
function kur3(sc){
 const grup=new THREE.Group();grup.name='sukruSaracoglu';grup.position.set(O[0],taban(),O[1]);grup.rotation.y=-Math.atan2(AY,AX);G.grup=grup;
 const ic=new THREE.Group();ic.name='sukruIc';grup.add(ic);G.ic=ic;
 const Y=Yapi(),ISIK=Yapi(),CAM=Yapi();
 const BETON=[178,176,170],BETON2=[150,148,142],LAC=[22,36,84],SARI=[242,196,0],GRI=[120,124,128],BEYAZ=[236,236,232],ALTI=[206,208,206];
 const R=t=>halka(t),seg=(h,i)=>[h[i],h[(i+1)%N]];
 // 1) saha ve ön yol
 {const D_=Doku();D_.dort([-59,0.1,40],[59,0.1,40],[59,0.1,-40],[-59,0.1,-40],[0,0],[1,0],[1,1],[0,1]);
  const t=sahaDokusu();G.sahaM=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});const m=new THREE.Mesh(D_.geo(),G.sahaM);m.receiveShadow=true;grup.add(m);
  const h0=R(0),h1=R(ALT.t0);for(let i=0;i<N;i++){const[a,b]=seg(h0,i),[c,d]=seg(h1,i);Y.dort(p3(a,0.14),p3(c,0.14),p3(d,0.14),p3(b,0.14),[64,112,62]);}}
 // 2) alt ve üst kat basamakları, koltuk şeritleri (sarı-lacivert bloklar)
 const koltukRenk=(i,kat)=>((Math.floor(i/3)+kat)%2?SARI:LAC);
 const basamaklar=(T,kat)=>{let onceZ=kat?LUST:0.14;for(let k=0;k<T.n;k++){const t=T.t0+k*T.der,z=T.z0+k*T.dz,ha=R(t),hb=R(t+T.der),hk0=R(t+T.der*0.42),hk1=R(t+T.der*0.92);
  for(let i=0;i<N;i++){const[a,b]=seg(ha,i),[c,d]=seg(hb,i);
   Y.dort(p3(a,onceZ),p3(b,onceZ),p3(b,z),p3(a,z),k===0&&!kat?LAC:BETON2);Y.dort(p3(a,z),p3(b,z),p3(d,z),p3(c,z),BETON);
   // koltuk sırası: merdiven noktalarında boşluk
   const[e,f]=seg(hk0,i),[g,h]=seg(hk1,i),L=Math.hypot(f.s-e.s,f.d-e.d),m0=e.kori?0.65/L:0,m1=f.kori?1-0.65/L:1;if(m1-m0<0.05)continue;
   const ara=(P,Q,u)=>({s:P.s+(Q.s-P.s)*u,d:P.d+(Q.d-P.d)*u});const e2=ara(e,f,m0),f2=ara(e,f,m1),g2=ara(g,h,m0),h2=ara(g,h,m1),col=koltukRenk(i,kat),zk=z+0.44;G.koltuk+=Math.floor(L*(m1-m0)/KOLTUK);
   Y.dort(p3(e2,z),p3(f2,z),p3(f2,zk),p3(e2,zk),col.map(v=>v*0.8));Y.dort(p3(e2,zk),p3(f2,zk),p3(h2,zk),p3(g2,zk),col);Y.dort(p3(g2,zk),p3(h2,zk),p3(h2,zk+0.4),p3(g2,zk+0.4),col);}
  onceZ=z;}return onceZ;};
 const altUst=basamaklar(ALT,0);
 // 3) loca katı: yol, cam cephe, LED şerit, üst kat ön yüzü
 {const ha=R(LT),hb=R(LCAM),hc=R(UST.t0);for(let i=0;i<N;i++){const[a,b]=seg(ha,i),[c,d]=seg(hb,i),[e,f]=seg(hc,i);
   Y.dort(p3(a,altUst),p3(b,altUst),p3(b,LZ),p3(a,LZ),BETON2);Y.dort(p3(a,LZ),p3(b,LZ),p3(d,LZ),p3(c,LZ),BETON);
   Y.dort(p3(a,LZ),p3(b,LZ),p3(b,LZ+1.0),p3(a,LZ+1.0),[60,70,90]);
   CAM.dort(p3(c,LZ),p3(d,LZ),p3(d,15.4),p3(c,15.4),[40,58,74]);
   Y.dort(p3(c,LUST),p3(d,LUST),p3(f,LUST),p3(e,LUST),BETON);Y.dort(p3(e,LUST),p3(f,LUST),p3(f,LUST+1.0),p3(e,LUST+1.0),LAC);}}
 const ustUst=basamaklar(UST,1);
 // arka duvar, çatı altı, çatı kirişleri
 {const ha=R(UST.t0+UST.n*UST.der);for(let i=0;i<N;i++){const[a,b]=seg(ha,i);Y.dort(p3(a,ustUst),p3(b,ustUst),p3(b,catiZ(41)),p3(a,catiZ(41)),BETON2);}
  const ts=[CT0,9,17,25,33,TDIS];for(let r=0;r<ts.length-1;r++){const h1=R(ts[r]),h2=R(ts[r+1]),z1=catiZ(ts[r])-0.05,z2=catiZ(ts[r+1])-0.05;
   for(let i=0;i<N;i++){const[a,b]=seg(h1,i),[c,d]=seg(h2,i);Y.dort(p3(a,z1),p3(c,z2),p3(d,z2),p3(b,z1),ALTI);}}
  const hi=R(CT0),ho=R(TDIS);for(let i=0;i<N;i++){const a=hi[i],b=ho[i];Y.cubuk([a.s,catiZ(CT0)-0.7,a.d],[b.s,catiZ(TDIS)-0.7,b.d],0.22,[214,216,214],4);
   const j=(i+1)%N;Y.dort(p3(hi[i],catiZ(CT0)-1.1),p3(hi[j],catiZ(CT0)-1.1),p3(hi[j],catiZ(CT0)+0.15),p3(hi[i],catiZ(CT0)+0.15),BEYAZ);
   // projektörler: iç kenarın altında sürekli sıra
   for(const f of[0.25,0.75]){const s=hi[i].s+(hi[j].s-hi[i].s)*f,d=hi[i].d+(hi[j].d-hi[i].d)*f;ISIK.kutu(s,catiZ(CT0)-1.35,d,1.1,0.35,1.1,[250,250,240]);}}
  // çatı üstü kafes kirişler: her yanda iki düzlemsel kiriş (t=17 ve 23), köşelerde çapraz kiriş
  const KIRIS=[222,224,224];
  for(const tt of[17,23]){const h=R(tt),z0=catiZ(tt)+0.2,z1=z0+3.6;for(let i=0;i<N;i++){const[a,b]=seg(h,i);if(a.k<0)continue;
    Y.cubuk([a.s,z0,a.d],[b.s,z0,b.d],0.18,KIRIS);Y.cubuk([a.s,z1,a.d],[b.s,z1,b.d],0.2,KIRIS);Y.cubuk([a.s,z0,a.d],[a.s,z1,a.d],0.12,KIRIS);Y.cubuk([a.s,z0,a.d],[b.s,z1,b.d],0.12,KIRIS);
    if(tt===23){const h2=R(17)[i];Y.cubuk([a.s,z1,a.d],[h2.s,catiZ(17)+3.8,h2.d],0.1,KIRIS);}}}
  for(let ki=0;ki<4;ki++){const i=H0.findIndex(p=>p.k===-1&&p.ki===ki)+NC/2,a=R(CT0)[i],b=R(TDIS)[i];
   for(const e of[-1,1]){const j=i+e,a2=R(CT0)[j],b2=R(TDIS)[j];Y.cubuk([a2.s,catiZ(CT0)+0.3,a2.d],[b2.s,catiZ(TDIS)+0.3,b2.d],0.25,KIRIS);}
   for(let u=0;u<=10;u++){const f=u/10,s=a.s+(b.s-a.s)*f,d=a.d+(b.d-a.d)*f,t=CT0+(TDIS-CT0)*f,z=catiZ(t);Y.cubuk([s,z+0.3,d],[s,z+3.2,d],0.14,KIRIS);
    if(u<10){const g=(u+1)/10;Y.cubuk([s,z+3.2,d],[a.s+(b.s-a.s)*g,catiZ(CT0+(TDIS-CT0)*g)+0.3,a.d+(b.d-a.d)*g],0.12,KIRIS);}}
   Y.cubuk([a.s,catiZ(CT0)+3.2,a.d],[b.s,catiZ(TDIS)+3.2,b.d],0.22,KIRIS);}}
 // 4) çatı üstü (dokulu)
 {const D_=Doku(),ts=[CT0,9,17,25,33,TDIS],uv=p=>[(p.s-CS0)/CW_,1-(p.d-CD0)/CH_];
  for(let r=0;r<ts.length-1;r++){const h1=R(ts[r]),h2=R(ts[r+1]),z1=catiZ(ts[r]),z2=catiZ(ts[r+1]);
   for(let i=0;i<N;i++){const[a,b]=seg(h1,i),[c,d]=seg(h2,i);D_.dort(p3(a,z1),p3(b,z1),p3(d,z2),p3(c,z2),uv(a),uv(b),uv(d),uv(c));}}
  const ho=R(TDIS);for(let i=0;i<N;i++){const[a,b]=seg(ho,i);Y.dort(p3(a,CZ1),p3(b,CZ1),p3(b,CZ1-1.4),p3(a,CZ1-1.4),BEYAZ);}
  G.catiM=new THREE.MeshLambertMaterial({map:catiDokusu(),side:THREE.DoubleSide});const m=new THREE.Mesh(D_.geo(),G.catiM);m.castShadow=true;m.receiveShadow=true;grup.add(m);}
 // 5) dış cephe (Higgsfield dokusu)
 {const D_=Doku(),h=R(TD),BAY=17.5,ZT=38.2;let L=0;
  for(let i=0;i<N;i++){const[a,b]=seg(h,i),len=Math.hypot(b.s-a.s,b.d-a.d),u0=-L/BAY,u1=-(L+len)/BAY;L+=len;   // dışarıdan bakana aynalanmasın
   const z0=-6,v=z=>Math.max(0,Math.min(1,z/ZT));D_.dort(p3(a,z0),p3(b,z0),p3(b,ZT),p3(a,ZT),[u0,v(z0)],[u1,v(z0)],[u1,1],[u0,1]);
   Y.dort(p3(a,ZT),p3(b,ZT),p3(b,CZ1),p3(a,CZ1),[200,202,204]);}
  G.cepheT=resim('assets/stad/cephe.webp',t=>{t.wrapS=THREE.RepeatWrapping;});G.cepheT.wrapS=THREE.RepeatWrapping;
  G.cepheM=new THREE.MeshLambertMaterial({map:G.cepheT,emissive:0xffffff,emissiveMap:G.cepheT,emissiveIntensity:0,side:THREE.DoubleSide});
  const m=new THREE.Mesh(D_.geo(),G.cepheM);m.castShadow=true;m.receiveShadow=true;grup.add(m);
 }
 // 6) kaleler, köşe bayrakları, yedek kulübeleri, loca önü LED şeridi
 {for(const sg of[-1,1]){const s=sg*SA;for(const e of[-1,1]){Y.sil(s+sg*0.06,KZ/2,e*KY,0.06,0.06,KZ,BEYAZ,8);Y.cubuk([s+sg*0.06,KZ,e*KY],[s+sg*1.0,KZ-0.2,e*KY],0.03,[200,200,200],4);
    Y.cubuk([s+sg*1.0,KZ-0.2,e*KY],[s+sg*2.0,0,e*KY],0.03,[200,200,200],4);Y.cubuk([s+sg*2.0,0,e*KY],[s+sg*0.06,0,e*KY],0.03,[200,200,200],4);}
   Y.kutu(s+sg*0.06,KZ,0,0.12,0.12,2*KY+0.12,BEYAZ);Y.cubuk([s+sg*1.0,KZ-0.2,-KY],[s+sg*1.0,KZ-0.2,KY],0.03,[200,200,200],4);Y.cubuk([s+sg*2.0,0.02,-KY],[s+sg*2.0,0.02,KY],0.03,[200,200,200],4);
   for(const e of[-1,1]){Y.sil(sg*SA,0.75,e*SB,0.025,0.025,1.5,BEYAZ,5);Y.dort([sg*SA,1.5,e*SB],[sg*SA+sg*0.45,1.32,e*SB],[sg*SA,1.15,e*SB],[sg*SA,1.15,e*SB],SARI);}
   // yedek kulübeleri (batı yanı): şeffaf tavanlı, lacivert koltuklu
   const s0=sg*4,s1=sg*14;Y.kutu((s0+s1)/2,0.05+0.4,SB+5.6,10,0.8,1.2,LAC);Y.kutu((s0+s1)/2,1.0,SB+6.15,10,2.0,0.1,[200,204,210]);
   CAM.kutu((s0+s1)/2,2.05,SB+5.3,10.2,0.06,2.0,[150,170,190]);for(const s of[s0,s1])Y.kutu(s,1.0,SB+5.3,0.1,2.0,2.0,[200,204,210]);}
  // ağlar: saydam ızgara
  const ag=tuval(128,128,(x,W,H)=>{x.clearRect(0,0,W,H);x.strokeStyle='rgba(255,255,255,0.9)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16,H);x.stroke();x.beginPath();x.moveTo(0,i*16);x.lineTo(W,i*16);x.stroke();}});
  ag.wrapS=ag.wrapT=THREE.RepeatWrapping;const AG=Doku(),r=(a,b)=>[a/0.9,b/0.9];
  for(const sg of[-1,1]){const s=sg*SA,u=2*KY;AG.dort([s+sg*2,0,-KY],[s+sg*2,0,KY],[s+sg*1,KZ-0.2,KY],[s+sg*1,KZ-0.2,-KY],r(0,0),r(u,0),r(u,2.6),r(0,2.6));
   AG.dort([s,KZ,-KY],[s,KZ,KY],[s+sg*1,KZ-0.2,KY],[s+sg*1,KZ-0.2,-KY],r(0,0),r(u,0),r(u,1),r(0,1));
   for(const e of[-1,1])AG.dort([s,0,e*KY],[s+sg*2,0,e*KY],[s+sg*1,KZ-0.2,e*KY],[s,KZ,e*KY],r(0,0),r(2,0),r(1,KZ),r(0,KZ));}
  ic.add(new THREE.Mesh(AG.geo(),new THREE.MeshLambertMaterial({map:ag,transparent:true,alphaTest:0.3,side:THREE.DoubleSide,depthWrite:false})));
  {const h=R(LCAM-0.02);for(let i=0;i<N;i++){const[a,b]=seg(h,i);ISIK.dort(p3(a,15.4),p3(b,15.4),p3(b,16.4),p3(a,16.4),i%2?[255,206,0]:[30,60,170]);}}}
 // ana gövde, ışıklar, camlar
 const ana=new THREE.Mesh(Y.geo(),LAM({side:THREE.DoubleSide,emissive:0xffffff,emissiveIntensity:0}));ana.castShadow=true;ana.receiveShadow=true;grup.add(ana);G.anaM=ana.material;
 G.isikM=LAM({emissive:0xfff4dc,emissiveIntensity:0.4});grup.add(new THREE.Mesh(ISIK.geo(),G.isikM));
 G.camM=LAM({emissive:0xffd9a0,emissiveIntensity:0,side:THREE.DoubleSide});grup.add(new THREE.Mesh(CAM.geo(),G.camM));
 G.ucgen=Y.say+ISIK.say+CAM.say;
 sc.add(grup);}

// ---------------------------------------------------------------- genel donatı ve yayalar
let temiz=false;
function donatiTemizle(){if(temiz||!window.DONATI||!DONATI.IZG)return;temiz=true;const sil=[];
 for(const c of DONATI.IZG.values())for(let i=c.length-1;i>=0;i--){const p=c[i];if(Math.abs(p.x-O[0])>130||Math.abs(p.y-O[1])>130)continue;if(icinde(p.x,p.y,TDIS+1)){sil.push(p);c.splice(i,1);}}
 for(const p of sil){const i0=clamp((p.x/CGC)|0,0,CGW-1),j0=clamp((p.y/CGC)|0,0,CGH-1);for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){const L=CGRID[j*CGW+i];if(!L)continue;
  for(let k=L.length-1;k>=0;k--){const q=L[k];if((q.k===0&&Math.abs(q.x-p.x)<1e-6&&Math.abs(q.y-p.y)<1e-6)||(q.k===1&&Math.abs(q.cx-p.x)<1e-6&&Math.abs(q.cy-p.y)<1e-6))L.splice(k,1);}}}
 if(sil.length&&DONATI.yeniden)DONATI.yeniden();G.donatiSil=sil.length;}
// rastgele yayalar statta dolaşmasın: içeri düşen dışarı, cephenin önüne alınır
function yayaDisari(){if(typeof peds==='undefined')return;for(const p of peds){if(p.keep||Math.abs(p.x-O[0])>110||Math.abs(p.y-O[1])>110)continue;const[s,d]=yerel(p.x,p.y),t=tBul(s,d);if(t>TDIS+0.5)continue;
 const L=Math.hypot(s,d)||1,k=(TDIS+3-Math.max(t,0))*1.15;const[x,y]=w(s+s/L*k,d+d/L*k);p.x=x;p.y=y;}}

// ---------------------------------------------------------------- kancalar
let kurT=0;
HOOK.tick.push(()=>{try{const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y,uz=Math.hypot(px-O[0],py-O[1]);G.uz=uz;if(uz<600)yayaDisari();}catch(e){console.warn('Şükrü Saraçoğlu',e);}});
HOOK.sync3.push(sc=>{if(!R3)return;const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y,uz=Math.hypot(px-O[0],py-O[1]);
 if(!G.grup){if(uz>1500||T<kurT)return;kurT=T+5;try{if(!G.hazir)hazirla();kur3(sc||R3.scene);}catch(e){console.warn('Şükrü Saraçoğlu',e);G.grup=G.grup||new THREE.Group();}return;}
 const cam=R3.camera.position,cu=Math.hypot(cam.x-O[0],cam.z-O[1]);G.grup.visible=!(typeof V3==='function'&&!V3())&&cu<1700;if(!G.grup.visible)return;
 donatiTemizle();G.ic.visible=cu<520;
 const dk=typeof DARK==='number'?DARK:0;G.sahaM.emissiveIntensity=dk*0.5;G.anaM.emissiveIntensity=dk*0.07;G.isikM.emissiveIntensity=0.5+dk*1.4;G.camM.emissiveIntensity=0.1+dk*0.7;G.cepheM.emissiveIntensity=dk*0.32;});
window.SUKRU={G,w,yerel,tBul,halka,O,SA,SB,TD,TDIS};
})();
