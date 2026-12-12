'use strict';
// =============================================================== bordür: araç yolunun kenarında 3D taş
// Zemin tuvalinde bordür 40 cm'lik açık renkli bir şeritti, asfaltla kaldırım aynı düzlemde duruyordu. Bu modül araç
// yollarının (trafiğe açık, köprü değil) iki kenarına alçak bir granit bordür koyar: yola bakan 13 cm'lik dik yüz, 20 cm'lik
// üst, kaldırıma inen pah. Kaldırım yükseltilmez (fizik ve yayalar zemin yüksekliğinde kalır); bordür görünüştür, çarpışmaz.
// Kavşakta ve başka bir yolun asfaltına girdiği yerde kesilir (bordürün ortası herhangi bir araç yolunun asfaltındaysa).
// Yükseklik hAt0'dan (yolyuzey.js'in düzlediği yüzey), köşeler yol ekseninin kırıklarında gönyeli. Her zemin döşemesi
// kendi bordürünü tek mesh olarak alır; döşeme kalkınca o da gider. Kalite: DÜŞÜK'te yok, ORTA'da 170 m, YÜKSEK'te 280 m'ye
// kadar çizilir (bordür uzakta bir pikselden ince; kare başına döşeme merkezinin kameraya uzaklığına bakılır).
(()=>{
const YUK=0.13,UST=0.2,PAH=0.14,GOM=0.06,ADIM=4;   // yükseklik, üst genişlik, arka pah, zemine gömülme, en uzun parça (m)
const UZAK={'DÜŞÜK':0,'ORTA':170,'YÜKSEK':280};
// kesit (yol kenarından dışarı m, zeminden yukarı m), yüz normali (dışarı, yukarı), doku v'si
const KS=[[0,-GOM],[0,YUK],[0,YUK],[UST,YUK],[UST,YUK],[UST+PAH,-GOM*0.3]],NR=[[-1,0],[-1,0],[0,1],[0,1],[0.68,0.73],[0.68,0.73]],VV=[0,0.45,0.47,0.85,0.87,1];
const uzak=()=>{const p=window.KALITE&&KALITE.p;return p?(UZAK[p.ad]??280):280;};
let mat=null;
// granit: açık gri, benekli, metrede bir derz; ön yüzün dibi (oluk) kirli
function malzeme(){if(mat)return mat;const W=256,H=64,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 let sd=7;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
 x.fillStyle='#b4b0a6';x.fillRect(0,0,W,H);
 for(let i=0;i<2600;i++){const v=r()<0.5?40:230;x.fillStyle=`rgba(${v},${v},${v-6},${0.05+r()*0.12})`;x.fillRect(r()*W,r()*H,1+r()*1.5,1+r()*1.5);}
 // taşlar arası hafif ton farkı (iki taş: doku 2 m)
 x.fillStyle='rgba(90,84,74,0.07)';x.fillRect(W/2,0,W/2,H);
 // ön yüz (v 0-0,45 → tuvalin alt kısmı; doku ters çevrilir): dipte kir, üst kenarda aşınma parlaklığı
 const g=x.createLinearGradient(0,H,0,H*0.55);g.addColorStop(0,'rgba(40,36,30,0.55)');g.addColorStop(0.45,'rgba(40,36,30,0.12)');g.addColorStop(1,'rgba(40,36,30,0)');
 x.fillStyle=g;x.fillRect(0,H*0.55,W,H*0.45);
 x.fillStyle='rgba(255,255,255,0.10)';x.fillRect(0,H*0.53,W,2);
 // derzler
 x.fillStyle='rgba(50,46,40,0.75)';for(const u of[0,W/2])x.fillRect(u,0,2,H);
 const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=Math.min((R3&&R3.maxAniso)||4,8);
 mat=new THREE.MeshLambertMaterial({map:t,color:0xe6e6e6});return mat;}

// ---------------------------------------------------------------- araç yolu parçalarının ızgarası (kesme için)
const IZ=32;let G=null,YT=null;
const aracYolu=r=>!r.x&&!r.b&&r.c<9;
function izgara(){if(G)return;G=new Map();YT=new Map();
 ROADS.forEach((r,id)=>{if(!aracYolu(r))return;const hw=RW[r.c]/2;
  for(let k=1;k<r.pts.length;k++){const a=r.pts[k-1],b=r.pts[k],R=hw+1;
   const s=[a[0],a[1],b[0],b[1],hw];
   for(let j=Math.floor((Math.min(a[1],b[1])-R)/IZ);j<=Math.floor((Math.max(a[1],b[1])+R)/IZ);j++)
    for(let i=Math.floor((Math.min(a[0],b[0])-R)/IZ);i<=Math.floor((Math.max(a[0],b[0])+R)/IZ);i++){const key=j*4096+i;(G.get(key)||G.set(key,[]).get(key)).push(s);}
   // döşeme dizini (bordür hangi döşemelerde kurulacak)
   for(let j=Math.floor((Math.min(a[1],b[1])-R)/TS);j<=Math.floor((Math.max(a[1],b[1])+R)/TS);j++)
    for(let i=Math.floor((Math.min(a[0],b[0])-R)/TS);i<=Math.floor((Math.max(a[0],b[0])+R)/TS);i++){const key=j*4096+i,L=YT.get(key)||YT.set(key,new Set()).get(key);L.add(id);}}});}
function asfaltta(x,y){const L=G.get(Math.floor(y/IZ)*4096+Math.floor(x/IZ));if(!L)return false;
 for(const s of L){const dx=s[2]-s[0],dy=s[3]-s[1],L2=dx*dx+dy*dy;let t=L2?((x-s[0])*dx+(y-s[1])*dy)/L2:0;t=t<0?0:t>1?1:t;
  const ex=s[0]+dx*t-x,ey=s[1]+dy*t-y;if(ex*ex+ey*ey<s[4]*s[4])return true;}return false;}

// yol ekseni örnekleri: köşelerde gönyeli normal, uzun parçalar ADIM'da bölünür. [x,y,nx,ny,gönye katsayısı,u]
function ornekler(pts){const o=[];let u=0;
 for(let k=0;k<pts.length;k++){const p=pts[k],a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)];
  let tx=b[0]-a[0],ty=b[1]-a[1];const tl=Math.hypot(tx,ty)||1;tx/=tl;ty/=tl;
  // gönye: kırıktaki normal, iki parçanın normallerinin ortası; kenar kayması 1/cos(yarım açı) kadar uzar (en çok 2)
  let m=1;if(k>0&&k<pts.length-1){const ax=p[0]-a[0],ay=p[1]-a[1],al=Math.hypot(ax,ay)||1;m=Math.min(2,1/Math.max(0.5,(ax*tx+ay*ty)/al));}
  if(k>0){const q=pts[k-1],L=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.ceil(L/ADIM),sx=(p[0]-q[0])/(L||1),sy=(p[1]-q[1])/(L||1);
   for(let s=1;s<n;s++){u+=L/n;o.push([q[0]+sx*L*s/n,q[1]+sy*L*s/n,-sy,sx,1,u]);}u+=L/n;}
  o.push([p[0],p[1],-ty,tx,m,u]);}
 return o;}

function kur(zemin,i,j){const R=uzak();if(!R||typeof ROADS==='undefined')return;izgara();const L=YT.get(j*4096+i);if(!L)return;
 const t0=performance.now(),x0=i*TS,y0=j*TS,ox=x0+TS/2,oz=y0+TS/2,P=[],N=[],U=[],I=[];let n=0;
 const ic=(x,y)=>x>=x0&&x<x0+TS&&y>=y0&&y<y0+TS;
 for(const id of L){const r=ROADS[id],hw=RW[r.c]/2,S=ornekler(r.pts);
  for(const sg of[1,-1]){let onceki=null,oncekiIc=false;   // önceki örneğin köşe sırası ve bu döşemede mi
   for(let k=0;k<S.length;k++){const[x,y,nx0,ny0,m,u]=S[k],nx=nx0*sg,ny=ny0*sg,d=hw*m;
    // bordürün ortası başka bir yolun (ya da bu yolun iç virajının) asfaltındaysa bordür yok
    const cx=x+nx*(d+UST/2),cy=y+ny*(d+UST/2);if(asfaltta(cx,cy)){onceki=null;continue;}
    // parça (k−1 → k) yalnız başlangıcı bu döşemedeyse kurulur: döşeme sınırında boşluk da çift de olmaz
    const icK=ic(cx,cy),bag=onceki!==null&&oncekiIc;
    if(!icK&&!bag){onceki=null;continue;}
    const ilk=n;
    // kesit: ön alt, ön üst | üst ön, üst arka | arka üst, arka alt (yüz başına ayrı normal)
    for(let q=0;q<6;q++){const X=x+nx*(d+KS[q][0]),Z=y+ny*(d+KS[q][0]);P.push(X-ox,hAt0(X,Z)+KS[q][1],Z-oz);N.push(nx*NR[q][0],NR[q][1],ny*NR[q][0]);U.push(u/2,VV[q]);}
    n+=6;
    // yüzler yoldan dışarı (ön yüz yola) bakar: sıra kenarın yanına (sg) göre döner
    if(bag){const a=onceki;for(const q of[0,2,4]){const A=a+q,B=a+q+1,C=ilk+q,D=ilk+q+1;
      if(sg>0)I.push(A,B,C,B,D,C);else I.push(A,C,B,B,C,D);}}
    onceki=ilk;oncekiIc=icK;}}}
 if(!I.length)return;
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(n>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));
 geo.computeBoundingSphere();
 const me=new THREE.Mesh(geo,malzeme());me.name='bordur';me.receiveShadow=true;me.userData.merkez=[ox,oz];
 zemin.add(me);B.mesh.add(me);zemin.addEventListener('removed',()=>{geo.dispose();B.mesh.delete(me);});
 B.ucgen+=I.length/3;B.sure=Math.max(B.sure,performance.now()-t0);}

// görünürlük: döşeme merkezi kameradan R + yarım köşegenden uzaksa çizilmez
HOOK.sync3.push(()=>{if(!B.mesh.size)return;const R=uzak()+TS*0.71,cp=R3.camera.position;
 for(const me of B.mesh){const[mx,mz]=me.userData.merkez,dx=mx-cp.x,dz=mz-cp.z;me.visible=dx*dx+dz*dz<R*R;}});

const eski=window.buildGround;
window.buildGround=function(i,j){const m=eski(i,j);if(m)try{kur(m,i,j);}catch(e){console.warn('bordür',e);}return m;};
const B=window.BORDUR={kur,mesh:new Set(),ucgen:0,sure:0};
})();
