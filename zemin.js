'use strict';
// =============================================================== zemin malzemeleri
// Zemin döşemesi (buildGround) 256 m'lik parçayı 1024 piksellik bir tuvale çizer: metre başına 4 piksel, yakından bulanık.
// Bu modül o tuvali renk haritası olarak bırakır, üstüne gerçek malzeme dokuları bindirir:
//  · her döşeme için iki küçük ağırlık haritası (metre başına 2 piksel) çizilir: hangi noktada hangi malzeme var
//    A: r asfalt, g kilit taşı (kaldırım), b Arnavut kaldırımı · B: r çim, g meydan taşı, b su; kalan pay beton
//  · shader dokuları dünya koordinatıyla örnekler (tekrarlanır), rengi tuvalden alır, dokunun ışık-gölgesini ve
//    kısmen kendi rengini katar; uzakta doku söner (hem tekrar izini hem GPU yükünü azaltır, mobilde daha yakında)
// Dokular Higgsfield'da üretilip (GPT Image 2.6) tools/zemin/dikissiz.ps1 ile dikişsiz hale getirildi: assets/zemin/*.jpg
(()=>{
const ADLAR=['asfalt','kilit','arnavut','cim','tas','beton'];
// her doku kaç metrede bir tekrarlanır, dokunun kendi rengi ne kadar katılır, ışık-gölge gücü
const OLCU=[5,2.6,2.4,3,5.5,7],RENK=[0.25,0.55,0.8,0.6,0.5,0.35],GUC=[1,1,1,0.9,0.9,0.7];
const mob=typeof isTouch!=='undefined'&&isTouch;
const bos=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);bos.needsUpdate=true;
const ORT={zHazir:{value:0},zUzak:{value:mob?75:150},zOlcu:{value:OLCU.map(s=>1/s)},zRenk:{value:RENK},zGuc:{value:GUC},
 zOrt:{value:ADLAR.map(()=>new THREE.Vector3(0.5,0.5,0.5))}};
ADLAR.forEach((a,k)=>ORT['zT'+k]={value:bos});
let yuklenen=0;
ADLAR.forEach((a,k)=>{const img=new Image();img.onload=()=>{
  // ortalama renk: doku bu renge bölünerek "ışık-gölge" katsayısına çevrilir
  const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(img,0,0,32,32);const d=x.getImageData(0,0,32,32).data;let r=0,g=0,b=0;
  for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];}const n=d.length/4*255;ORT.zOrt.value[k].set(r/n,g/n,b/n);
  const t=new THREE.Texture(img);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(mob?4:8,(typeof R3!=='undefined'&&R3&&R3.maxAniso)||4);t.needsUpdate=true;
  ORT['zT'+k].value=t;if(++yuklenen===ADLAR.length)ORT.zHazir.value=1;};
 img.src='assets/zemin/'+a+'.jpg';});

// ---------------------------------------------------------------- katman → malzeme
// -1: dokunma (yol çizgisi, ray, ok); 0..4: A/B kanalı; 5: beton (iki haritayı da sil)
function malzeme(L){const k=L.key;
 if(k.startsWith('road')||k.startsWith('bus'))return 0;
 if(k.startsWith('curb'))return L.col==='#e2ddd0'?4:1;
 if(k==='foot3')return 1;
 if(k==='closedline')return -1;
 if(k.startsWith('closed'))return 2;
 if(k.startsWith('green'))return 3;
 if(k==='plaza'||k==='steps3'||k.startsWith('meydan'))return 4;   // meydan*: taş döşeli caddeler (kulecaddeleri.js zemin:'tas')
 if(k==='pier'||k==='pierl')return 5;
 return -1;}
const KANAL=[['A','#f00'],['A','#0f0'],['A','#00f'],['B','#f00'],['B','#0f0']];
// eski desen katmanlarına artık gerek yok (doku shader'dan gelir): döşeme çizimi de hızlanır
for(let k=LAYERS.length-1;k>=0;k--)if(LAYERS[k].kind==='pat'||LAYERS[k].kind==='patfill')LAYERS.splice(k,1);

const GW=2,SW=TS*GW;   // ağırlık haritası: metre başına 2 piksel (512²)
let kirp=null;
function suYolu(){if(kirp)return kirp;kirp=new Path2D();kirp.rect(-100,-100,WX+200,WY+200);kirp.addPath(LANDPATH);
 for(const p of MAPDATA.piers||[])if(p[0]===0){const[pts]=dec(p,1);const q=new Path2D();q.moveTo(pts[0][0],pts[0][1]);for(const r of pts)q.lineTo(r[0],r[1]);q.closePath();kirp.addPath(q);}return kirp;}
function agirlik(i,j){const mk=()=>{const c=document.createElement('canvas');c.width=c.height=SW;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,SW,SW);
  x.setTransform(GW,0,0,GW,-i*TS*GW,-j*TS*GW);x.lineCap='round';x.lineJoin='round';return x;};
 const C={A:mk(),B:mk()};
 // su her yer, kara siyah (beton)
 C.B.fillStyle='#00f';C.B.fillRect(i*TS,j*TS,TS,TS);C.B.fillStyle='#000';C.B.fill(LANDPATH);
 const t=TILES[j*TW+i];
 const ciz=(x,L,p,renk)=>{if(L.kind==='fill'){x.fillStyle=renk;x.fill(p);}else{x.strokeStyle=renk;x.lineWidth=L.w;x.stroke(p);}};
 for(const L of LAYERS){const p=t[L.key];if(!p)continue;const m=malzeme(L);if(m<0)continue;
  if(m===5){ciz(C.A,L,p,'#000');ciz(C.B,L,p,'#000');continue;}
  const[h,renk]=KANAL[m];ciz(C[h],L,p,renk);ciz(C[h==='A'?'B':'A'],L,p,'#000');}
 // köprü güvertesinin altı su (kopruler.js'teki boyamanın aynısı)
 const K=window.KOPRU&&KOPRU.K;if(K&&K.kume.length){const hepsi=K.kume.flatMap(c=>c.kos).concat(K.sil);
  for(const[h,renk]of[['A','#000'],['B','#00f']]){const x=C[h];x.save();x.clip(suYolu(),'evenodd');x.strokeStyle=renk;
   for(const k of hepsi){x.lineWidth=k.w+5;x.beginPath();x.moveTo(k.pts[0][0],k.pts[0][1]);for(const q of k.pts)x.lineTo(q[0],q[1]);x.stroke();}x.restore();}}
 return[new THREE.CanvasTexture(C.A.canvas),new THREE.CanvasTexture(C.B.canvas)];}

// ---------------------------------------------------------------- shader
const VB=`varying vec3 vZW;`,VK=`vZW=vec3((modelMatrix*vec4(transformed,1.0)).xz,-mvPosition.z);`;
const FB=`varying vec3 vZW;uniform sampler2D zA,zB,zT0,zT1,zT2,zT3,zT4,zT5;uniform float zHazir,zUzak,zOlcu[6],zRenk[6],zGuc[6];uniform vec3 zOrt[6];
float zLum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
vec3 zKat(sampler2D t,int k,vec3 baz,vec2 p){vec3 d=texture2D(t,p*zOlcu[k]).rgb;vec3 o=zOrt[k];
 vec3 isik=baz*mix(vec3(1.0),d/max(o,vec3(0.02)),zGuc[k]);vec3 kendi=d*sqrt(zLum(baz)/max(zLum(o),0.02));return mix(isik,kendi,zRenk[k]);}`;
const FK=`
 {vec3 wa=texture2D(zA,vUv).rgb,wb=texture2D(zB,vUv).rgb;
  float sol=zHazir*(1.0-smoothstep(zUzak*0.55,zUzak,vZW.z));
  if(sol>0.0){vec3 baz=diffuseColor.rgb;vec2 p=vZW.xy;float w5=max(0.0,1.0-wa.r-wa.g-wa.b-wb.r-wb.g-wb.b);
   vec3 c=baz*wb.b;
   if(wa.r>0.01)c+=wa.r*zKat(zT0,0,baz,p);else c+=wa.r*baz;
   if(wa.g>0.01)c+=wa.g*zKat(zT1,1,baz,p);else c+=wa.g*baz;
   if(wa.b>0.01)c+=wa.b*zKat(zT2,2,baz,p);else c+=wa.b*baz;
   if(wb.r>0.01)c+=wb.r*zKat(zT3,3,baz,p);else c+=wb.r*baz;
   if(wb.g>0.01)c+=wb.g*zKat(zT4,4,baz,p);else c+=wb.g*baz;
   if(w5>0.01)c+=w5*zKat(zT5,5,baz,p);else c+=w5*baz;
   // tekrar izini kırmak için iri ölçekte hafif ton dalgası
   float mak=zLum(texture2D(zT5,p*0.0137).rgb)/max(zLum(zOrt[5]),0.02);c*=mix(1.0,mak,0.35*(1.0-wb.b));
   diffuseColor.rgb=mix(baz,c,sol);}}
`;
function onDerle(sh){Object.assign(sh.uniforms,ORT,this.userData.zU);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VB).replace('#include <project_vertex>','#include <project_vertex>\n'+VK);
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+FB).replace('#include <map_fragment>','#include <map_fragment>\n'+FK);}

const eski=window.buildGround;
window.buildGround=function(i,j){const m=eski(i,j);if(!m)return m;
 try{const[tA,tB]=agirlik(i,j);const mat=m.material;mat.userData.zU={zA:{value:tA},zB:{value:tB}};
  mat.onBeforeCompile=onDerle;mat.customProgramCacheKey=()=>'zemin1';
  mat.addEventListener('dispose',()=>{tA.dispose();tB.dispose();});mat.needsUpdate=true;}
 catch(e){console.warn('zemin dokusu',e);}
 return m;};
window.ZEMIN={ORT,agirlik,malzeme};
})();
