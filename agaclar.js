'use strict';
// =============================================================== İstanbul ağaçları
// Eskiden ağaçlar düz renkli ikosahedron toplarıydı ve bina döşemesine gömülüydü. Artık:
//  · türler: çınar, ıhlamur, at kestanesi, erguvan, fıstık çamı, servi; çalılar şimşir
//  · modeller tools/blender/agaclar.py ile kurulur (yakın ve uzak iki ayrıntı düzeyi), hepsi tek
//    Higgsfield atlasını paylaşır (assets/agaclar.jpg): yaprak, kabuk, ağaç dibi ızgarası
//  · tür bağlamdan seçilir: mezarlıkta servi; cami çevresinde çınar ve servi; sokakta çınar,
//    ıhlamur, kestane (dibinde dökme demir ızgara); parkta hepsi, kıyıya yakın parkta fıstık çamı ağırlıklı
//  · her tür ve ayrıntı düzeyi tek InstancedMesh; oyuncu çevresi doldurulur (mobilde daha dar)
//  · rüzgâr: taç, köşe shader'ında yükseklikle artan hafif salınım
(()=>{
let MOD=null;
fetch('assets/agaclar.json').then(r=>r.json()).then(j=>{MOD=j.modeller;}).catch(e=>console.warn('ağaç modelleri yüklenemedi',e));
const hs=(a,b,k)=>{let h=Math.imul((a*73.13|0)^Math.imul(b*91.7|0,0x27d4eb2d)^(k*0x9e3779b1|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;};
const sec=(r,T)=>{let s=0;for(const[k,w]of T){s+=w;if(r<s)return k;}return T[T.length-1][0];};
// hedef boy aralığı (m) ve renk oynaması
const BOY={cinar:[10,16],ihlamur:[8,12],kestane:[7.5,11],erguvan:[4.5,6.5],fistik:[9,14],servi:[10,15],cali:[0.8,1.4]};
const SOKAK=[['cinar',0.45],['ihlamur',0.35],['kestane',0.2]];
const PARK=[['cinar',0.25],['ihlamur',0.17],['kestane',0.14],['erguvan',0.12],['fistik',0.22],['servi',0.1]];
const KIYI=[['fistik',0.45],['cinar',0.2],['ihlamur',0.12],['erguvan',0.13],['servi',0.1]];
const CAMI=[['cinar',0.55],['servi',0.32],['ihlamur',0.13]];
const TURLER=['cinar','ihlamur','kestane','erguvan','fistik','servi','cali','izgara'];
const mob=typeof isTouch!=='undefined'&&isTouch;
const RY=mob?60:110,RU=mob?320:560;   // yakın model ve uzak model yarıçapı

// ---------------------------------------------------------------- toplama: bina döşemesi kurulmadan önce
const G=64,IZG=new Map(),SAY={};let TOP=false;
function topla(){if(TOP)return;TOP=true;
 const camiler=(typeof LANDMARKS!=='undefined'?LANDMARKS:[]).filter(l=>/Cami/.test(l.n));
 const camiYakin=(x,y)=>camiler.some(l=>Math.abs(l.x-x)<75&&Math.abs(l.y-y)<75&&Math.hypot(l.x-x,l.y-y)<75);
 // çimenlikteki ağacın dibine ızgara konmaz (zemin döşemesinin çim yolları)
 const cx=document.createElement('canvas').getContext('2d');
 const cimde=(x,y)=>{const t=tileOf(x,y);for(const k of['green0','green1','green2'])if(t[k]&&cx.isPointInPath(t[k],x,y))return true;return false;};
 const ekle=p=>{const k=((p.x/G)|0)+':'+((p.y/G)|0);let c=IZG.get(k);if(!c)IZG.set(k,c=[]);c.push(p);SAY[p.t]=(SAY[p.t]||0)+1;};
 for(const r of STATIC)for(const p of r.parts){if(p.t!=='tree'&&p.t!=='bush')continue;p.ag3=1;
  const x=p.x,y=p.y,q=hs(x,y,1);let t;
  if(p.t==='bush')t='cali';else if(p.cyp)t='servi';else if(camiYakin(x,y))t=sec(q,CAMI);else if(p.sokak)t=sec(q,SOKAK);
  else t=sec(q,hAt0(x,y)<2.5?KIYI:PARK);
  const b=BOY[t],h=b[0]+(b[1]-b[0])*hs(x,y,2);
  ekle({t,x,y,h,a:hs(x,y,3)*TAU,sx:0.88+hs(x,y,4)*0.24,v:hs(x,y,5)});
  if(p.sokak&&!(mb(x,y)&2)&&!cimde(x,y))ekle({t:'izgara',x,y,h:1,a:Math.round(hs(x,y,6)*4)*Math.PI/2,sx:1,v:0.5});}}
const eskiBld=window.buildBld;
window.buildBld=function(i,j){topla();return eskiBld(i,j);};

// ---------------------------------------------------------------- 3D
let M=null;const RUZ={value:0};
function geo(j){const g=new THREE.BufferGeometry(),n=j.c.length,c=new Float32Array(n*3);for(let i=0;i<n;i++)c[i*3]=c[i*3+1]=c[i*3+2]=j.c[i];
 g.setAttribute('position',new THREE.Float32BufferAttribute(j.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(j.n,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(j.uv,2));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeBoundingSphere();return g;}
// atlas hücresi içinde tekrar: yaprak 5, kabuk 2, şimşir 2,5 kez (hücreler dikişsiz; mip için uv türevi korunur)
const HUCRE=`#ifdef USE_MAP
 {vec2 c=floor(vUv*4.0);float s=0.225;vec2 o=c*0.25+0.0125;vec2 l=(vUv-o)/s;
  float rep=c.y>1.5?5.0:(c.y>0.5?2.0:(c.x>2.5?2.5:1.0));vec2 g=vUv*rep;
  diffuseColor*=textureGrad(map,o+fract(l*rep)*s,dFdx(g),dFdy(g));}
#endif`;
function malzeme(atlas,salla){const m=new THREE.MeshLambertMaterial({map:atlas,vertexColors:true});const gl2=R3.renderer.capabilities.isWebGL2;
 m.onBeforeCompile=sh=>{if(gl2)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',HUCRE);
 if(salla){sh.uniforms.uRuz=RUZ;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uRuz;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
   {float ph=instanceMatrix[3].x*0.11+instanceMatrix[3].z*0.07;float k=max(0.0,transformed.y-2.0)*0.012;
    transformed.x+=sin(uRuz*1.3+ph)*k+sin(uRuz*3.1+ph*2.0)*k*0.3;transformed.z+=cos(uRuz*1.1+ph)*k*0.7;}
  #endif`);}};m.customProgramCacheKey=()=>'agac-'+(salla?1:0);
 return m;}
function kur3(){if(M||!MOD||typeof R3==='undefined'||!R3||!TOP)return;
 const atlas=new THREE.TextureLoader().load('assets/agaclar.jpg');atlas.anisotropy=Math.min(4,R3.maxAniso||4);
 const govde=malzeme(atlas,true),duz=malzeme(atlas,false);duz.polygonOffset=true;duz.polygonOffsetFactor=-2;
 const grup=new THREE.Group();grup.name='agaclar';M={grup,ag:{}};
 for(const t of TURLER){const j=MOD[t],n=SAY[t]||0;if(!j||!n)continue;
  for(const d of['yakin','uzak']){if(t==='izgara'&&d==='uzak')continue;
   const m=new THREE.InstancedMesh(geo(j[d]),t==='izgara'?duz:govde,n);m.count=0;m.frustumCulled=false;
   m.castShadow=!mob&&d==='yakin'&&t!=='izgara'&&t!=='cali';m.receiveShadow=false;
   m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);
   grup.add(m);M.ag[t+'_'+d]=m;}}
 R3.scene.add(grup);}

const O=new THREE.Object3D(),RENK=new THREE.Color();
function matris(p){if(p.m)return p.m;const z=p.t==='izgara'?hAt(p.x,p.y):Math.min(hAt(p.x,p.y),hAt(p.x+0.6,p.y),hAt(p.x,p.y+0.6))-0.15;
 const j=MOD[p.t],s=p.t==='izgara'?1:p.h/j.boy;O.position.set(p.x,z,p.y);O.rotation.set(0,p.a,0);O.scale.set(s*p.sx,s,s*(2-p.sx));O.updateMatrix();p.m=O.matrix.clone();return p.m;}
let sonX=1e9,sonY=1e9;
function doldur(cx,cy){const say={};for(const k in M.ag)say[k]=0;
 const i0=((cx-RU)/G)|0,i1=((cx+RU)/G)|0,j0=((cy-RU)/G)|0,j1=((cy+RU)/G)|0,RY2=RY*RY,RU2=RU*RU;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=IZG.get(i+':'+j);if(!c)continue;
  for(const p of c){const dx=p.x-cx,dy=p.y-cy,d2=dx*dx+dy*dy;if(d2>RU2)continue;
   const yak=d2<RY2;if(p.t==='izgara'&&!yak)continue;if(p.t==='cali'&&d2>RU2*0.25)continue;
   const k=p.t+(yak?'_yakin':'_uzak'),m=M.ag[k];if(!m)continue;const n=say[k]++;m.setMatrixAt(n,matris(p));
   // renk oynaması: türün içinde biraz açık/koyu, sarımsı/mavimsi
   const v=p.v;RENK.setRGB(0.86+v*0.22,0.88+((v*7.3)%1)*0.2,0.86+((v*3.1)%1)*0.16);m.setColorAt(n,RENK);}}
 for(const k in M.ag){const m=M.ag[k],n=say[k];m.count=n;m.visible=n>0;
  m.instanceMatrix.updateRange.count=n*16;m.instanceMatrix.needsUpdate=true;m.instanceColor.updateRange.count=n*3;m.instanceColor.needsUpdate=true;}
 window.AGAC.gorunur=say;}

HOOK.sync3.push(()=>{if(!MOD||!TOP)return;if(!M)kur3();if(!M)return;
 const v=V3();M.grup.visible=v;if(!v)return;RUZ.value=performance.now()/1000;
 const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y;
 if(Math.hypot(px-sonX,py-sonY)>15){sonX=px;sonY=py;doldur(px,py);}});

window.AGAC={IZG,SAY,get M(){return M;},yeniden:()=>{sonX=1e9;},gorunur:null};
})();
