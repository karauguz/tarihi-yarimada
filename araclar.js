'use strict';
// =============================================================== Türk sokak arabaları (3D)
// Referans kareler Higgsfield'da (gpt_image_2_6) beyaz boyalı, logosuz, önden, yandan ve arkadan çizildi; Meshy multi-image-to-3D ile mesh'e çevrildi;
// tools/blender/araclar.py tekerlekleri gövdeden ayırıp assets/araclar/<ad>.json (base64 Int16) ve <ad>.jpg (1024 px) olarak yazdı.
// Her model, trafikte ilk kez gerektiğinde yüklenir.
// Boya rengi: dokudaki beyaz gövde boyası tarayıcıda bir maskeye çıkarılır, gölgelendiricide aracın rengiyle çarpılır.
// MODELS[mk].mesh hangi modelin kullanılacağını söyler; model yüklenmemişse index.html'deki kutu araba çizilir.
// Yakındaki araçlarda camlar yarı saydam; içeride koddan kurulan low poly iç mekân, sürücü ve yolcular görünür (kabin(), icKur(), LOD).
(()=>{
const U='assets/';
const MOD={},YUK={},GEO={},DOKU={},MAT={};
// model, dokusu ve boya maskesi hazır olunca devreye girer (yoksa ilk karelerde siyah görünür)
function yukle(ad){if(YUK[ad])return;YUK[ad]=1;jantResim(()=>{});icMat(); // jant atlası ilk modelle birlikte gelsin: sonradan yüklenirse jantlar ilk karelerde siyah
 Promise.all([fetch(U+'araclar/'+ad+'.json').then(r=>r.json()),doku(ad)]).then(([j,D])=>{MOD[ad]=j;DOKU[ad]=D;yenile(ad);})
  .catch(e=>console.warn('araç modeli yüklenemedi: '+ad,e));}

function b64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}

// Meshy'nin tekerlek mesh'i oyunda kullanılmaz: gövdeden silindirle kesildiği için yuvarlak değil (dış halkasında boşluklar,
// merkezi 1-5 cm kaçık) ve dokusu onlarca küçük UV parçasından oluşuyor; dönerken yalpalıyordu. Ondan yalnız yeri (x,y,z),
// yarıçapı (r) ve dış yüzünün ne kadar dışarıda olduğu (dis: merkezden en dıştaki köşeye, model biriminde) alınır.
// Blender'daki yarıçaplar (YARICAP) gerçek lastikten küçük kalmış: lastiğin dış halkası gövdede durup yeni tekerleğin
// arkasında ikinci bir lastik gibi görünüyordu. TEKER_K gerçek lastiğe oranı (yandan halkalarla bakılıp seçildi);
// tekerleğin alt noktası yerde kalır, merkezi yükselir. O silindirin içindeki eski lastik üçgenleri gövdeden silinir.
const TEKER_K={murat:1.26,sahin:1.15,kartal:1.15,anadol:1.15,toros:1.15,stc:1.12,egea:1.12,polis:1.05,tokk:1.12,doblu:1.15,tranzit:1.15,otobus:1.15,merso:0.97,bemve:0.88,avdi:1.08,porsa:0.93};
function geo(ad){if(GEO[ad])return GEO[ad];const m=MOD[ad];if(!m.teker&&!m.on)return GEO[ad]={govde:parca(m),teker:[]};
 const k=TEKER_K[ad]||1.12;
 const teker=(m.teker||[]).map(t=>{const p=b64(t.p,Int16Array),s=Math.sign(t.z)||1;let dis=0;
  for(let i=2;i<p.length;i+=3)dis=Math.max(dis,p[i]*s/1000);const r=t.r*k;return{x:t.x,y:t.y-t.r+r,z:t.z,r,s,dis};});
 const govde=parca(m),P=govde.attributes.position.array,I=govde.index.array,kal=[];
 const ic=v=>{const x=P[v*3],y=P[v*3+1],z=P[v*3+2];for(const t of teker)if(z*t.s>Math.abs(t.z)+t.dis-0.34&&Math.hypot(x-t.x,y-t.y)<t.r*1.03)return true;return false;};
 for(let i=0;i<I.length;i+=3)if(!(ic(I[i])&&ic(I[i+1])&&ic(I[i+2])))kal.push(I[i],I[i+1],I[i+2]);
 govde.setIndex(new THREE.BufferAttribute(new Uint16Array(kal),1));
 return GEO[ad]={govde,teker};}
function parca(m){
 const p=b64(m.p,Int16Array),uv=b64(m.uv,Int16Array),ix=b64(m.i,Uint16Array);
 const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/1000;
 const uf=new Float32Array(uv.length);for(let i=0;i<uv.length;i++)uf[i]=uv[i]/32767;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setAttribute('uv',new THREE.BufferAttribute(uf,2));
 g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}

// doku + boya maskesi: parlak ve doygunluğu düşük pikseller (beyaz gövde boyası) = 1
// cam adayının parlaklık eşiği; Anadol'un camlarında açık gri yansımalar çok (boya ~0,94)
const CAM_ESIK={anadol:0.86};
function doku(ad){return new Promise((tamam,hata)=>{
 const map=new THREE.Texture(),maske=new THREE.Texture(),img=new Image();
 // kalite.js doku: düşük profilde doku ve maske yarı boyda kurulur (model başına 11 MB yerine 3 MB ekran belleği, maske hesabı dört kat kısa)
 img.onerror=hata;img.onload=()=>{const ol=Math.min(1,((window.KALITE&&KALITE.p.doku)||1024)/Math.max(img.width,img.height)),W=Math.round(img.width*ol),H=Math.round(img.height*ol),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(img,0,0,W,H);
  maskeIste(x.getImageData(0,0,W,H).data,W,H,CAM_ESIK[ad]??0.7).then(([a,Cg])=>{
   const cm=document.createElement('canvas');cm.width=W;cm.height=H;cm.getContext('2d').putImageData(new ImageData(a,W,H),0,0);
   map.image=ol<1?cv:img;map.needsUpdate=true;maske.image=cm;maske.needsUpdate=true;map.anisotropy=maske.anisotropy=4;tamam({map,maske,cam:Cg,cw:W,ch:H});},hata);};
 img.src=U+'araclar/'+ad+'.jpg';});}

// Boya ve cam maskesi. a: dokunun RGBA pikselleri, yerinde maskeye çevrilir (R: boya, G: cam adayı); cam adayı dizisi döner.
// Kendi başına durmalı, dışarıdaki hiçbir şeye başvurmamalı: kaynağı işçiye de verilir (maskeIste).
function maskeHesap(a,W,H,es){
 // ayrılabilir en büyük (enb) / en küçük süzgeç (r px)
 function suz(A,r,enb){const T=new Uint8Array(W*H),O=new Uint8Array(W*H);
  for(let y=0;y<H;y++){const s=y*W;for(let x=0;x<W;x++){const i=x>r?x-r:0,e=x+r<W?x+r:W-1;let b=A[s+i];
   if(enb){for(let q=i+1;q<=e;q++){const v=A[s+q];if(v>b)b=v;}}else{for(let q=i+1;q<=e;q++){const v=A[s+q];if(v<b)b=v;}}T[s+x]=b;}}
  for(let y=0;y<H;y++){const i=y>r?y-r:0,e=y+r<H?y+r:H-1,s=y*W;for(let x=0;x<W;x++){let b=T[i*W+x];
   if(enb){for(let q=i+1;q<=e;q++){const v=T[q*W+x];if(v>b)b=v;}}else{for(let q=i+1;q<=e;q++){const v=T[q*W+x];if(v<b)b=v;}}O[s+x]=b;}}return O;}
 const M=new Uint8Array(W*H),C=new Uint8Array(W*H);
 for(let i=0,j=0;i<a.length;i+=4,j++){const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx/255,s=mx?(mx-mn)/mx:0;
  const k=Math.min(1,Math.max(0,(v-0.76)/0.12))*Math.min(1,Math.max(0,(0.16-s)/0.08));M[j]=(k*255)|0;
  // cam adayı: koyu ve doygunluğu düşük (gri-mavi cam, siyah conta). Tampon ve ızgara da koyu; onları kabin bandı ayırır (kabin()).
  C[j]=v<es&&s<0.4?255:0;}
 // boya maskesini 2 px genişlet: doku parçalarının kenarı boyasız kalıp gövdede beyaz çizgi olarak görünmesin
 const Mg=suz(M,2,true);
 // cam adayında kapanış (genişlet + daralt): camın içine çizilmiş açık renkli koltuk ve yansıma lekeleri delik kalmasın
 const Cg=suz(suz(C,3,true),3,false);
 // R: boya, G: cam adayı
 for(let j=0;j<W*H;j++){a[j*4]=Mg[j];a[j*4+1]=Cg[j];a[j*4+2]=0;a[j*4+3]=255;}
 return Cg;}
// Maske işçide hesaplanır: 1024 px dokuda telefonda model başına yaklaşık 1 sn sürüyor, ana iş parçacığında oyunu o kadar donduruyordu.
// İşçi kurulamaz ya da hata verirse aynı işlev yerinde çalışır (pikseller işçiye kopyalanır, asılları burada kalır).
let ISCI,isNo=0;const isBek=new Map();
function maskeIste(a,W,H,es){
 if(ISCI===undefined){try{
   ISCI=new Worker(URL.createObjectURL(new Blob(['const hesap='+maskeHesap+';onmessage=e=>{const [no,buf,W,H,es]=e.data,a=new Uint8ClampedArray(buf),c=hesap(a,W,H,es);postMessage([no,buf,c.buffer],[buf,c.buffer]);};'],{type:'text/javascript'})));
   ISCI.onmessage=e=>{const [no,buf,c]=e.data,b=isBek.get(no);isBek.delete(no);if(b)b.coz([new Uint8ClampedArray(buf),new Uint8Array(c)]);};
   ISCI.onerror=()=>{ISCI=null;const b=[...isBek.values()];isBek.clear();for(const k of b)k.yerinde();};}catch(e){ISCI=null;}}
 return new Promise(coz=>{const yerinde=()=>coz([a,maskeHesap(a,W,H,es)]);if(!ISCI)return yerinde();
  const no=++isNo;isBek.set(no,{coz,yerinde});ISCI.postMessage([no,a.buffer,W,H,es]);});}

// gövde malzemesi. ic=1: yakın araç sürümü. Cam bandındaki (kemer çizgisi ile tavan arası) koyu pikseller atılır, onları
// ayrı cam mesh'i (camMat) yarı saydam çizer; gövde iki yüzlü çizilir, iç yüzü koyu döşeme rengindedir (camdan bakınca kabuğun içi).
// ic=0: uzak araç; eski opak gövde, camlar dokudaki gibi.
const BANT_VS=['#include <common>','#include <common>\nvarying float vYm;\nvarying vec2 vUvA;','#include <begin_vertex>','#include <begin_vertex>\nvYm=position.y;vUvA=uv;'];
function malzeme(ad,col,ic,hs){const k=ad+':'+col.join(',')+(ic?':ic':'')+(hs?':hs':'');if(MAT[k])return MAT[k];
 const D=DOKU[ad],boya=new THREE.Color(col[0]/255,col[1]/255,col[2]/255),kb=ic&&kabin(ad);
 const mt=new THREE.MeshLambertMaterial({map:D.map,side:ic?THREE.DoubleSide:THREE.FrontSide});
 mt.onBeforeCompile=sh=>{sh.uniforms.maskeMap={value:D.maske};sh.uniforms.boya={value:boya};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D maskeMap;\nuniform vec3 boya;'+(ic?'\nuniform vec2 camBant;\nvarying float vYm;\nvarying vec2 vUvA;':''))
   .replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 tx=texture2D(map,vUv);vec4 mm=texture2D(maskeMap,vUv);\n'+
    (ic?' if(mm.g>0.5&&vYm>camBant.x&&vYm<camBant.y)discard;\n':'')+
    ' diffuseColor.rgb*=tx.rgb*mix(vec3(1.0),boya,mm.r);\n'+(ic?' if(!gl_FrontFacing)diffuseColor.rgb=vec3(0.2,0.2,0.21);\n':'')+'#endif');
  if(ic){sh.uniforms.camBant={value:new THREE.Vector2(kb.belt,kb.ust)};sh.vertexShader=sh.vertexShader.replace(BANT_VS[0],BANT_VS[1]).replace(BANT_VS[2],BANT_VS[3]);}
  // hasarlı gövde (hasarGoster): ezilen yerde boya kalkar, altından gri metal ve ince çizikler çıkar
  if(hs){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float hasar;\nvarying float vHasar;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHasar=hasar;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHasar;').replace('#include <alphamap_fragment>','{float h=smoothstep(0.12,0.85,vHasar);float cz=fract(sin(floor(vUv.y*420.0)*12.9898+floor(vUv.x*60.0)*4.1)*43758.5);\n vec3 metal=vec3(0.34,0.33,0.32)*(0.75+0.45*step(0.72,cz));diffuseColor.rgb=mix(diffuseColor.rgb,metal,h*0.85);}\n#include <alphamap_fragment>');}};   // map_fragment yukarıda değiştirildi: boya ondan sonra, alphamap'ten önce
 mt.customProgramCacheKey=()=>(ic?'arac-boya-ic':'arac-boya')+(hs?'-hasar':'');
 return MAT[k]=mt;}
// cam: gövdeyle aynı geometri; yalnız cam bandındaki koyu pikseller çizilir, hafif füme ve yarı saydam, Phong parlaması yansıma gibi durur.
// kirik (bit maskesi, hasarGoster): 1 ön cam, 2 arka cam, 4 +z yanı, 8 −z yanı. Ön ve arka cam lamine: örümcek ağı gibi çatlar,
// darbe noktası buzlanır, cam yerinde kalır. Yan camlar temperli: dökülür, kemer dibinde kırıntı kalır. Bölge model normalinden
// (yana bakan yüz yan cam) ve tavan ortasından (önü ön cam) seçilir.
const CAM_KIRIK_FS=`
float camBit(float m,float b){return mod(floor(m/b+0.5),2.0);}
float camHash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
float camKirik(vec3 p,vec3 n){
 float yan=abs(n.z)>0.55?sign(p.z):0.0,b=yan>0.0?4.0:yan<0.0?8.0:(p.x>camOrta?1.0:2.0);
 if(camBit(kirik,b)<0.5)return 0.0;
 if(yan!=0.0){float alt=1.0-smoothstep(camBant.x+0.012,camBant.x+0.075,p.y),h=camHash(floor(vec2(p.x,p.y)*70.0));
  if(h>alt*0.85)discard;return 1.0;}
 vec2 q=vec2(p.z-(b<1.5?0.32:-0.2),p.y-(camBant.x+camBant.y)*0.5);float r=length(q),a=atan(q.y,q.x);
 float t=a*9.0/6.2832+0.09*sin(r*17.0+a*3.0),dr=abs(fract(t)-0.5),fiz=(0.5-dr)*6.2832*r/9.0;
 float ray=(1.0-smoothstep(0.002,0.006,fiz))*(1.0-smoothstep(0.35,1.1,r));
 float t2=r/0.075+0.25*sin(a*5.0),fz=(0.5-abs(fract(t2)-0.5))*0.075,parca=step(0.35,camHash(vec2(floor(a*4.0),floor(t2))));
 float hal=(1.0-smoothstep(0.0015,0.0045,fz))*parca*(1.0-smoothstep(0.25,0.55,r));
 return max(max(ray,hal),1.0-smoothstep(0.02,0.11,r));}
`;
function camMat(ad,kirik){kirik=kirik|0;const k='cam:'+ad+':'+kirik;if(MAT[k])return MAT[k];const D=DOKU[ad],kb=kabin(ad);
 const mt=new THREE.MeshPhongMaterial({color:0x2a3a46,specular:0x9fb4c4,shininess:70,transparent:true,opacity:0.34,depthWrite:false,side:THREE.DoubleSide});
 mt.onBeforeCompile=sh=>{sh.uniforms.maskeMap={value:D.maske};sh.uniforms.camBant={value:new THREE.Vector2(kb.belt,kb.ust)};
  sh.vertexShader=sh.vertexShader.replace(BANT_VS[0],BANT_VS[1]).replace(BANT_VS[2],BANT_VS[3]);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D maskeMap;\nuniform vec2 camBant;\nvarying float vYm;\nvarying vec2 vUvA;')
   .replace('#include <clipping_planes_fragment>','if(!(texture2D(maskeMap,vUvA).g>0.5&&vYm>camBant.x&&vYm<camBant.y))discard;\n#include <clipping_planes_fragment>');
  if(kirik){sh.uniforms.kirik={value:kirik};sh.uniforms.camOrta={value:kb.cx};
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPm;\nvarying vec3 vNm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPm=position;vNm=normal;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float kirik;\nuniform float camOrta;\nvarying vec3 vPm;\nvarying vec3 vNm;')
    .replace('void main() {',CAM_KIRIK_FS+'\nvoid main() {')
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat crk=camKirik(vPm,vNm);')
    .replace('#include <output_fragment>','#include <output_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.82,0.87,0.9),crk*0.85);gl_FragColor.a=max(gl_FragColor.a,crk*0.8);');}};
 mt.customProgramCacheKey=()=>'arac-cam'+(kirik?'-k'+kirik:'');
 return MAT[k]=mt;}

// ---- kabin ölçüleri (model biriminde), geometri ve dokudan:
//  belt: kemer çizgisi (yan camın alt kenarı). Kabin ortasında (catiX ± 0,5; aynalar dışarıda kalır) 2 cm'lik yükseklik
//        dilimlerinde gövdenin yarı genişliği ölçülür: cam içe yatık olduğu için kemer çizgisinde genişlik birden düşer.
//        Kemerin altındaki koyu tampon ve ızgara bu yüzden cam sayılmaz. Yanları dik otobüste düşüş yok: KEMER tablosu.
//  sw: kapıların yarı genişliği (kapı içi panelleri bunun içine oturur), roof: tavan (tavan()),
//  xf / xr: cam bandındaki koyu köşelerin en önü (ön cam dibi) ve en arkası, rf / rr: tavanın düz kısmı, rz: tavanın yarı genişliği.
const KEMER={otobus:1.45};
// camın üst sınırı (model biriminde); verilmezse tavan. Otobüste camların üstündeki koyu hat tabelası şeridi cam sayılmasın.
const CAM_UST={otobus:3.55};
function kabin(ad){const GG=geo(ad);if(GG.kb)return GG.kb;
 const g=GG.govde,P=g.attributes.position.array,UV=g.attributes.uv.array,D=DOKU[ad],C=D.cam,W=D.cw,H=D.ch;
 const koyu=i=>{const x=Math.min(W-1,Math.max(0,(UV[i*2]*W)|0)),y=Math.min(H-1,Math.max(0,((1-UV[i*2+1])*H)|0));return C[y*W+x]>127;};
 const cx=catiX(g),roof=tavan(g,cx),n=P.length/3,B=0.02,gen=[];
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1];if(Math.abs(x-cx)>0.5)continue;const b=Math.floor(y/B);gen[b]=Math.max(gen[b]||0,Math.abs(P[i*3+2]));}
 let sw=0;for(let b=Math.floor(roof*0.3/B);b<=roof*0.62/B;b++)sw=Math.max(sw,gen[b]||0);
 let belt=roof*0.62;for(let b=Math.ceil(roof*0.45/B);b<roof/B;b++)if(gen[b]!=null&&gen[b]<sw-0.035){belt=b*B;break;}
 if(KEMER[ad]!=null)belt=KEMER[ad];
 let rz=0,rf=-1e9,rr=1e9,L2=0;
 for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];L2=Math.max(L2,Math.abs(x));
  if(y>roof-0.05&&Math.abs(x-cx)<0.4&&Math.abs(z)>rz)rz=Math.abs(z);}
 for(let x=-L2;x<=L2;x+=0.05)if(tavan(g,x)>roof-0.06){if(x>rf)rf=x;if(x<rr)rr=x;}
 // ön cam dibi (xf) ve arka cam dibi / arka uç (xr): tavanın düz kısmından öne ve arkaya, üst yüzey kemerin 12 cm üstüne inene dek
 let xf=rf,xr=rr;while(xf<L2-0.05&&tavan(g,xf+0.05)>belt+0.12)xf+=0.05;while(xr>-L2+0.05&&tavan(g,xr-0.05)>belt+0.12)xr-=0.05;
 const ust=CAM_UST[ad]??roof-0.07; // tavanın kendisi (Tokk ve Bemve'de koyu) cam sayılmasın
 xf=Math.min(xf,rf+1.15); // kaputu yüksek araçlarda (Doblu, STC) yüzey kemerin üstünde kalıyor
 return GG.kb={belt,roof,ust,xf,xr,rf,rr,rz,cx,sw};}

// ---- tekerlek: koddan, tam yuvarlak. Lastik yuvarlatılmış omuzlu bir halka (Lathe), jant içine tam oturan bir disk.
// Jant yüzü assets/araclar/jant.jpg'den (Higgsfield, 3×3 jant sayfası; her hücrede hücreyi tam dolduran daire) dairesel
// UV ile kaplanır: CircleGeometry'nin UV'si zaten dairenin kendisi, yalnız hücreye kaydırılır.
// JANT: model → hücre (soldan sağa, yukarıdan aşağı 0-8).
const JANT={murat:0,sahin:1,kartal:1,anadol:2,toros:3,stc:4,egea:5,polis:5,tokk:6,doblu:7,tranzit:8,otobus:8,merso:1,bemve:6,avdi:5,porsa:5};
const LASTIK_IC=0.66; // jantın lastiğe oranı (yarıçap)
// alçak profilli lastikli modern arabalarda jant büyük: model başına oran
const JANT_IC={bemve:0.74,avdi:0.72,porsa:0.74};
let JIMG=null;const JBEK=[];
// jant sayfası (3×3) bir kez yüklenir; hazır olunca bekleyen atlaslar kendi hücrelerini çizer
function jantResim(f){if(!JIMG){JIMG=new Image();JIMG.onload=()=>{JIMG.hazir=1;for(const g of JBEK)g();JBEK.length=0;};JIMG.src=U+'araclar/jant.jpg';}
 if(JIMG.hazir)f();else JBEK.push(f);}
// lastik şeridi (512×128, y'den başlar): u çevre boyunca (40 diş), v profil boyunca (yanak → sırt → yanak). Dişler dönüşü gösterir.
function lastikCiz(x,y){x.fillStyle='#232325';x.fillRect(0,y,512,128);
 x.fillStyle='#2c2c2f';x.fillRect(0,y,512,22);x.fillRect(0,y+106,512,22); // yanaklar hafif açık
 x.fillStyle='#161617';for(let i=0;i<40;i++){const u=i*512/40;x.fillRect(u,y+40,5,48);x.fillRect(u+6,y+52,7,6);x.fillRect(u+6,y+70,7,6);}
 x.fillStyle='#121213';x.fillRect(0,y+61,512,6);} // orta oluk
// Tekerlek tek örgü, tek malzeme, tek çizimdir (eskiden lastik, jant yüzü, çanak ve arka kapak dört ayrı örgüydü: araç başına 16 çizim).
// Dokular 512×512'lik tek atlasta: sol üstte 384 px jant hücresi, sağında çanak rengi, altta 128 px lastik şeridi.
const TG={},TAT={};
const uvKoy=(g,f)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)f(a,i,a.getX(i),a.getY(i));return g;};
function birlestir(gs){let nv=0,ni=0;for(const g of gs){nv+=g.attributes.position.count;ni+=g.index.count;}
 const P=new Float32Array(nv*3),Nr=new Float32Array(nv*3),Uv=new Float32Array(nv*2),I=new Uint16Array(ni);let v=0,i=0;
 for(const g of gs){P.set(g.attributes.position.array,v*3);Nr.set(g.attributes.normal.array,v*3);Uv.set(g.attributes.uv.array,v*2);
  const a=g.index.array;for(let k=0;k<a.length;k++)I[i++]=a[k]+v;v+=g.attributes.position.count;g.dispose();}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(Nr,3));
 o.setAttribute('uv',new THREE.BufferAttribute(Uv,2));o.setIndex(new THREE.BufferAttribute(I,1));o.computeBoundingSphere();return o;}
// R yarıçap, W genişlik (metre), ic jantın lastiğe oranı, N çevredeki dilim sayısı (kalite.js teker; uzak örgüde 8).
// Ekseni z, merkezi orijinde; dış yüz +z (sol tekerlek y'de 180° döndürülür).
function tekerGeo(R,W,ic,N){const k=(R*100|0)+':'+(W*100|0)+':'+ic+':'+N;if(TG[k])return TG[k];
 const ri=R*ic,o=Math.min(R*0.16,W*0.32),P=[],V=THREE.Vector2,om=N>=32?6:N>=16?3:1;
 P.push(new V(ri,-W/2+0.004));
 for(let i=0;i<=om;i++){const a=-Math.PI/2+Math.PI/2*i/om;P.push(new V(R-o+o*Math.cos(a),-W/2+o+o*Math.sin(a)));}
 for(let i=0;i<=om;i++){const a=Math.PI/2*i/om;P.push(new V(R-o+o*Math.cos(a),W/2-o+o*Math.sin(a)));}
 P.push(new V(ri,W/2-0.004));
 const lastik=uvKoy(new THREE.LatheGeometry(P,N).rotateX(Math.PI/2),(a,i,u,v)=>a.setXY(i,u,0.006+v*0.238));
 // jant: lastiğin iç çapına tam oturan disk, yanağın 1,5 cm içinde; arkasında içi kapatan koyu bir disk ve jant çanağı
 const yuz=uvKoy(new THREE.CircleGeometry(ri,N).translate(0,0,W/2-0.015),(a,i,u,v)=>a.setXY(i,u*0.75,0.25+v*0.75)),koyu=(a,i)=>a.setXY(i,0.875,0.6);
 const canak=uvKoy(new THREE.CylinderGeometry(ri,ri,W-0.03,N,1,true).rotateX(Math.PI/2),koyu),arka=uvKoy(new THREE.CircleGeometry(ri,Math.max(8,N>>1)).rotateY(Math.PI).translate(0,0,-W/2+0.015),koyu);
 return TG[k]=birlestir([lastik,yuz,canak,arka]);}
// hucre: jant sayfasındaki hücre (JANT). Jant resmi gelene kadar disk çanak rengindedir.
function tekerMat(hucre){if(TAT[hucre])return TAT[hucre];const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 x.fillStyle='#2a2b2e';x.fillRect(0,0,512,512);lastikCiz(x,384);const t=new THREE.CanvasTexture(c);t.anisotropy=4;
 jantResim(()=>{const w=JIMG.width/3,h=JIMG.height/3;x.drawImage(JIMG,(hucre%3)*w,((hucre/3)|0)*h,w,h,0,0,384,384);t.needsUpdate=true;});
 return TAT[hucre]=new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide});}

// ---- iç mekân: koltuklar, torpido ve gösterge, direksiyon, vites, kapı içleri, tavan döşemesi, taban halısı.
// Low poly kutulardan koddan kurulur; yerleri kabin() ölçülerinden çıkar. Hepsi tek geometride, tek malzemede:
// assets/araclar/ic.jpg, Higgsfield'da üretilmiş 3×3 doku atlası (tools/araclar/ic_kes.ps1 ile kesildi). Hücreler (IC_HUCRE):
// 0 kumaş koltuk, 1 delikli deri, 2 70'ler vinil, 3 torpido plastiği, 4 gösterge, 5 tavan döşemesi, 6 halı, 7 kapı içi, 8 otobüs kumaşı.
// Koltuk kaplaması model başına (KOLTUK), varsayılan kumaş.
const KOLTUK={murat:2,sahin:2,kartal:2,anadol:2,toros:2,stc:2,tokk:1,merso:1,bemve:1,avdi:1,porsa:1,tranzit:8,otobus:8};
let ICMAT=null,INSMAT=null;
function icMat(){if(!ICMAT){const t=new THREE.TextureLoader().load(U+'araclar/ic.jpg');t.anisotropy=4;ICMAT=new THREE.MeshLambertMaterial({map:t});}return ICMAT;}
function insMat(){return INSMAT||(INSMAT=new THREE.MeshLambertMaterial({vertexColors:true}));}
const _e=new THREE.Euler(),_q=new THREE.Quaternion(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
// parça: {g geometri, m matris, h atlas hücresi | c köşe rengi}
function kutu(par,h,x,y,z,a,b,d,rz=0,c){_e.set(0,0,rz);par.push({g:new THREE.BoxGeometry(a,b,d),m:new THREE.Matrix4().compose(_v.set(x,y,z),_q.setFromEuler(_e),_s),h,c});}
// parçaları tek geometride birleştir; UV hücreye sıkıştırılır (kenarda 1% pay: komşu hücre sızmasın)
function birles(par,renkli){let n=0;const gs=par.map(p=>{const g=(p.g.index?p.g.toNonIndexed():p.g).applyMatrix4(p.m);n+=g.attributes.position.count;return g;});
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=renkli?new Float32Array(n*3):null;let o=0;
 gs.forEach((g,k)=>{const p=par[k],c=g.attributes.position.count,u=g.attributes.uv.array;pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);
  if(p.h!=null){const hc=p.h%3,hr=(p.h/3)|0,cl=v=>Math.min(1,Math.max(0,v))*0.98+0.01;for(let i=0;i<c;i++){uv[(o+i)*2]=(hc+cl(u[i*2]))/3;uv[(o+i)*2+1]=(2-hr+cl(u[i*2+1]))/3;}}
  if(col)for(let i=0;i<c;i++)col.set(p.c,(o+i)*3);o+=c;g.dispose();p.g.dispose();});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeBoundingSphere();return g;}
// koltuk: x oturağın ortası, ot oturak üstü, fl taban; arkalık hafif yatık, başlık tavana değmeyecek kadar
function koltuk(par,h,x,ot,fl,z,gen,tv){const ust=Math.min(ot+0.78,tv-0.07),ar=Math.max(0.3,ust-ot-0.17),t=0.16,bx=x-0.27;
 kutu(par,h,x,ot-0.07,z,0.5,0.14,gen);
 kutu(par,h,bx,ot+ar/2,z,0.12,ar,gen,t);
 kutu(par,h,bx-Math.sin(t)*(ar/2+0.09),ot+ar/2+Math.cos(t)*(ar/2+0.09),z,0.1,0.15,Math.min(gen*0.55,0.3),t);
 if(ot-0.14-fl>0.02)kutu(par,3,x,(fl+ot-0.14)/2,z,0.42,ot-0.14-fl,gen*0.8);}
// oturan insan (köşe renkli): sürücü elleri direksiyonda, yolcu elleri kucağında. k dikey ölçek (alçak tavanlı arabada başı tavana değmesin)
const TEN=[[0.88,0.7,0.55],[0.78,0.58,0.42],[0.62,0.44,0.3],[0.93,0.78,0.64]],GOMLEK=[[0.82,0.82,0.8],[0.2,0.22,0.28],[0.55,0.14,0.13],[0.26,0.38,0.58],[0.34,0.42,0.28],[0.62,0.5,0.34],[0.12,0.12,0.13]],
 PANT=[[0.18,0.2,0.26],[0.28,0.26,0.24],[0.12,0.12,0.13]],SAC=[[0.1,0.08,0.06],[0.24,0.17,0.1],[0.5,0.5,0.5],[0.05,0.05,0.05]];
const sec=(A,r)=>A[(r*A.length)|0];
function insan(par,x,ot,fl,z,tv,el,r){const k=Math.min(1,(tv-0.07-ot-0.14)/0.85),S=sec(TEN,r()),G=sec(GOMLEK,r()),P=sec(PANT,r()),H=sec(SAC,r());
 kutu(par,null,x+0.1,ot+0.07,z,0.46,0.14,0.36,0,P);                       // uyluklar
 kutu(par,null,x+0.36,(fl+ot+0.1)/2,z,0.12,Math.max(0.05,ot+0.1-fl),0.3,0,P); // baldırlar
 kutu(par,null,x-0.13,ot+0.14+0.27*k,z,0.22,0.54*k,0.4,0.12,G);           // gövde, hafif arkaya yaslı
 kutu(par,null,x-0.15,ot+0.14+0.56*k,z,0.1,0.06*k,0.1,0,S);               // boyun
 const by=ot+0.14+0.68*k;kutu(par,null,x-0.16,by,z,0.2,0.22*k,0.17,0,S);  // baş
 kutu(par,null,x-0.18,by+0.1*k,z,0.22,0.06*k,0.19,0,H);                   // saç
 const oy=ot+0.14+0.47*k;
 for(const s of[1,-1]){const ax=x-0.1,az=z+s*0.23,hx=el?el.x:x+0.2,hy=el?el.y:ot+0.18,hz=z+s*(el?0.15:0.16),L=Math.hypot(hx-ax,hy-oy);
  kutu(par,null,(ax+hx)/2,(oy+hy)/2,(az+hz)/2,L,0.085,0.085,Math.atan2(hy-oy,hx-ax),G);kutu(par,null,hx,hy,hz,0.07,0.07,0.07,0,S);}}

// iç mekân geometrisi (metre, aracın grubunda). tur: 'bus', 'dolmus' ya da öteki. Koltuk yerleri (yer) yolcular için döner.
const IC={};
function icKur(ad,tur,sx,sy,sz,Wd){const key=ad+':'+tur+':'+sx.toFixed(3)+':'+sy.toFixed(3)+':'+sz.toFixed(3);if(IC[key])return IC[key];
 const kb=kabin(ad),g=geo(ad).govde,belt=kb.belt*sy,xf=kb.xf*sx,xr=kb.xr*sx,sw=kb.sw*sz,yi=sw-0.08,h=KOLTUK[ad]??0,par=[],yer=[];
 const tv=x=>tavan(g,x/sx)*sy; // o noktada tavan (dış yüzey)
 const bus=tur==='bus',dol=tur==='dolmus',fl=Math.max(0.3,belt-(bus?0.92:0.69)),ot=fl+(bus?0.42:0.27);
 // sürücü koltuğu ön cam dibinden geride; sürücü solda (-z)
 const xs1=xf-(bus?1.0:dol?1.1:1.25),zd=-yi*(bus?0.62:0.52),gen=Math.min(0.52,yi*0.82);
 koltuk(par,bus?0:h,xs1,ot,fl,zd,gen,tv(xs1-0.3));yer.push({x:xs1,z:zd});
 if(!bus){koltuk(par,h,xs1,ot,fl,-zd,gen,tv(xs1-0.3));yer.push({x:xs1,z:-zd});}
 // torpido ve gösterge: sürücünün önünde, kemer çizgisinin hemen altında
 const xd=xs1+(bus?0.62:0.6),xdf=Math.max(xd+0.1,xf-0.08);
 kutu(par,3,(xd+xdf)/2,belt-0.19,0,xdf-xd,0.34,yi*2);
 kutu(par,4,xd-0.006,belt-0.08,zd,0.012,0.15,0.34);
 // direksiyon: halka + iki kol + kolon; yüzü sürücüye bakar (otobüste daha yatık)
 const wx=xd-0.17,wy=belt-0.15,ti=bus?1.0:0.45,R=bus?0.22:0.17,rot=new THREE.Matrix4().makeRotationZ(ti).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2)),T=new THREE.Matrix4().makeTranslation(wx,wy,zd);
 par.push({g:new THREE.TorusGeometry(R,0.022,6,18),m:T.clone().multiply(rot),h:1});
 par.push({g:new THREE.BoxGeometry(R*1.9,0.035,0.02),m:T.clone().multiply(rot),h:3});
 par.push({g:new THREE.BoxGeometry(0.035,R,0.02).translate(0,-R/2,0),m:T.clone().multiply(rot),h:3});
 par.push({g:new THREE.CylinderGeometry(0.03,0.04,0.36,8),m:new THREE.Matrix4().makeTranslation(wx+Math.cos(ti)*0.19,wy+Math.sin(ti)*0.19,zd).multiply(new THREE.Matrix4().makeRotationZ(ti-Math.PI/2)),h:3});
 const el={x:wx-Math.cos(ti)*0.02,y:wy+0.04};
 // orta konsol ve vites
 if(!bus){const kt=ot-0.04;kutu(par,3,(xs1-0.2+xd)/2,(fl+kt)/2,0,xd-xs1+0.2,kt-fl,0.2);
  kutu(par,3,xs1+0.3,kt+0.09,0,0.022,0.18,0.022,-0.25);
  par.push({g:new THREE.SphereGeometry(0.03,8,6),m:new THREE.Matrix4().makeTranslation(xs1+0.3+Math.sin(0.25)*0.09,kt+0.18,0),h:1});}
 // arka sıralar
 let xa=xs1;
 if(bus){for(let x=xf-2.6;x>xr+0.45;x-=0.8){koltuk(par,8,x,ot,fl,-(yi-0.47),0.88,tv(x-0.3));yer.push({x,z:-(yi-0.25)},{x,z:-(yi-0.68)});
   if(x>0.4||x<-1.3){koltuk(par,8,x,ot,fl,yi-0.47,0.88,tv(x-0.3));yer.push({x,z:yi-0.25},{x,z:yi-0.68});}xa=x;}}
 else if(dol){for(let x=xs1-0.95,i=0;x>xr+0.4;x-=0.82,i++){koltuk(par,h,x,ot,fl,-(yi-0.43),0.84,tv(x-0.3));yer.push({x,z:-(yi-0.22)},{x,z:-(yi-0.63)});
   if(i>0){koltuk(par,h,x,ot,fl,yi-0.24,0.44,tv(x-0.3));yer.push({x,z:yi-0.24});}xa=x;}}
 else{const x=xs1-0.85;if(x-0.3>=xr-0.2){koltuk(par,h,x,ot,fl,0,yi*2-0.1,tv(x-0.3));for(const z of[-yi*0.55,0,yi*0.55])yer.push({x,z});xa=x;}}
 // kapı içleri (yanlarda ince paneller), tavan döşemesi, taban halısı
 const kp=(x0,x1)=>{if(x1-x0<0.2)return;const y0=Math.max(fl+0.1,belt-0.5);for(const s of[1,-1])kutu(par,7,(x0+x1)/2,(y0+belt-0.02)/2,s*(sw-0.09),x1-x0,belt-0.02-y0,0.04);};
 if(bus||dol)kp(xs1-0.3,xf-0.35);else{kp(xs1-0.35,xf-0.3);if(xa<xs1)kp(xa-0.45,xs1-0.35);}
 kutu(par,5,(kb.rr+kb.rf)/2*sx,kb.roof*sy-0.1,0,Math.max(0.3,(kb.rf-kb.rr)*sx-0.3),0.02,Math.max(0.4,2*(kb.rz*sz-0.1)));
 {const h0=bus||dol?xr+0.2:Math.max(xr,xa-0.6),h1=xs1+1.0;kutu(par,6,(h0+h1)/2,fl-0.015,0,Math.max(0.3,h1-h0),0.03,yi*2);}
 return IC[key]={g:birles(par),yer,ot,fl,tv,el};}
// aracın içindekiler: sürücü + rastgele yolcular, köşe renkli iki geometri. Araç silinince geometri GPU'da kalmasın diye
// model başına 8 hazır değişken önbelleğe alınır; her araç tohumuna göre birini kullanır.
const ICD={};
function icindekiler(I,yolcu,v){const k=I.g.uuid+':'+yolcu+':'+v;if(ICD[k])return ICD[k];
 let sd=(v*0.1234+0.0567)%1;const r=()=>(sd=(sd*9301+0.4929)%1+1e-6)%1;
 const par=[],y0=I.yer[0];insan(par,y0.x,I.ot,I.fl,y0.z,I.tv(y0.x-0.15),I.el,r);const sur=birles(par,1);
 const yp=[];for(let i=1;i<I.yer.length;i++)if(r()<yolcu){const y=I.yer[i];insan(yp,y.x,I.ot,I.fl,y.z,I.tv(y.x-0.15),null,r);}
 return ICD[k]={sur,yol:yp.length?birles(yp,1):null};}
// LOD: iç mekân, cam ve içindekiler yalnız yakın araçlarda (kameradan IC_YAR m; dokunmatikte daha dar). Uzaktaki araç eski opak gövdeyle çizilir.
const IC_YAR=()=>typeof isTouch!=='undefined'&&isTouch?14:30;
// aracın sürüldüğünü gösteren durum: trafikteki araçlar, oyuncunun arabası, hareket edenler (park etmiş boş araçta sürücü yok)
const surulen=c=>!c.wreck&&(!!c.ai||(typeof player!=='undefined'&&player.car===c)||Math.hypot(c.vx||0,c.vy||0)>0.5);

// tavan ekipmanları da Meshy modeli (assets/araclar/siren|taksi|dolmus): araçla birlikte hazır olunca kurulur
const EKLER={police:'siren',taxi:'taksi',dolmus:'dolmus'};
// index.html carMesh bunu çağırır; model hazır değilse null döner ve kutu araba çizilir
function kur(c){const m=c.m;if(!m.mesh)return null;const A=MOD[m.mesh],ek=EKLER[c.type];
 if(ek&&!MOD[ek])yukle(ek);if(!A){yukle(m.mesh);return null;}if(ek&&!MOD[ek])return null;
 // yükseklik uzunlukla orantılı; MODELS'te H verilmişse ona basılır (Meshy otobüsün kesitini büyük çıkardı)
 const grp=new THREE.Group(),G=R3.G,L=c.L,Wd=c.Wd,sx=L/A.boy[0],sz=Wd/A.boy[2],sy=m.H?m.H/A.boy[1]:sx;
 const tail=new THREE.MeshLambertMaterial({color:0x7a1010,emissive:0xff2010,emissiveIntensity:0.2}),head=new THREE.MeshLambertMaterial({color:0xfff6d8,emissive:0xfff2c0,emissiveIntensity:0.3});
 grp.userData={tail,head,wheels:[],tekerler:[]}; // tekerler: süspansiyon için dört tekerleğin pivotu ve dinlenme konumu
 const add=(geo,mat,x,y,z,a,b,d,shadow=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(a,b,d);o.castShadow=shadow;grp.add(o);return o;};
 const GG=geo(m.mesh);
 // boya:0 → renkler dokuda (İETT otobüsü); yalnız yanmış enkaz koyulaşır
 const renk=m.boya===0&&!c.wreck?[255,255,255]:c.col;
 const govde=new THREE.Mesh(GG.govde,malzeme(m.mesh,renk));govde.scale.set(sx,sy,sz);govde.castShadow=true;govde.receiveShadow=true;grp.add(govde);
 // tekerlekler (yukarıdaki tekerGeo): ölçeksiz, metre cinsinden kurulur; yarıçap yüksekliğe göre (alt noktası yere değsin).
 // Öndekiler direksiyonla kırılır (sync3 ud.wheels'in rotation.y'sini yazar), hepsi yol aldıkça kendi ekseninde döner (ud.tick).
 const don=[],N=(window.KALITE&&KALITE.p.teker)||48,TMt=tekerMat(JANT[m.mesh]??5),icO=JANT_IC[m.mesh]??LASTIK_IC,tk=[];let R=0.33;
 for(const t of GG.teker){R=t.r*sy;const W=Math.max(0.17,Math.min(R*0.62,0.3)),dis=(Math.abs(t.z)+t.dis)*sz-0.01;
  const pv=new THREE.Group();pv.position.set(t.x*sx,t.y*sy,t.s*(dis-W/2));
  const w=new THREE.Mesh(tekerGeo(R,W,icO,N),TMt);w.castShadow=true;tk.push([w,R,W]);
  if(t.s<0){const yon=new THREE.Group();yon.rotation.y=Math.PI;yon.add(w);pv.add(yon);}else pv.add(w); // dış yüz dışarı baksın
  grp.add(pv);don.push([w,t.s]);if(t.x>0)grp.userData.wheels.push(pv);
  grp.userData.tekerler.push({pv,x:pv.position.x,y:pv.position.y,z:pv.position.z,R});}
 // uzak örgü (duzey): gövde, GG ve tekerlekler burada tutulur
 grp.userData.lod={gv:govde,GG,h:0.13/sx,tk,ic:icO,N,li:0,mad:m.mesh,renk};
 // iç mekân ve şeffaf cam: ilk kez yakına gelince kurulur (LOD). yakin(true/false) elle de çağrılabilir (vitrin karesi).
 const uzakM=govde.material,tur=c.type==='bus'||c.type==='dolmus'?c.type:'araba';let yakinMi=false,ic=null,cam=null,sur=null,yol=null;
 const yakin=y=>{if(y===yakinMi)return;yakinMi=y;grp.userData.icAcik=y;
  if(y&&!ic){const I=icKur(m.mesh,tur,sx,sy,sz,Wd);ic=new THREE.Mesh(I.g,icMat());ic.receiveShadow=true;grp.add(ic);grp.userData.ic=ic;
   cam=new THREE.Mesh(grp.userData.lod.hasar||GG.govde,camMat(m.mesh,grp.userData.lod.camKirik));cam.scale.copy(govde.scale);grp.add(cam);grp.userData.cam=cam;
   const v=Math.abs((c.x*7.31+c.y*1.97)|0)%8; // araca bağlı değişken: aynı araba hep aynı yolcuları taşır
   const yo=icindekiler(I,tur==='araba'?(c.type==='taxi'?0.35:0.2):0.45,v);
   sur=new THREE.Mesh(yo.sur,insMat());grp.add(sur);if(yo.yol){yol=new THREE.Mesh(yo.yol,insMat());grp.add(yol);}grp.userData.sur=sur;grp.userData.yol=yol;}
  if(ic){ic.visible=cam.visible=y;if(!y){sur.visible=false;if(yol)yol.visible=false;}}
  govde.material=malzeme(m.mesh,renk,y?1:0,!!grp.userData.lod.hasar);};
 grp.userData.yakin=yakin;
 const lod=k=>{const cp=R3.camera.position,d=Math.hypot(cp.x-k.x,cp.z-k.y),r=IC_YAR(),pc=typeof player!=='undefined'&&player.car===k;
  yakin(pc||d<(yakinMi?r+4:r));
  if(yakinMi){const s=surulen(k);sur.visible=s;if(yol)yol.visible=s&&!pc;}};
 let ox=c.x,oy=c.y,aci=0;
 grp.userData.tick=k=>{if(R3&&R3.camera)lod(k);if(!don.length)return;
  const dx=k.x-ox,dy=k.y-oy;ox=k.x;oy=k.y;const d=dx*Math.cos(k.a)+dy*Math.sin(k.a);if(Math.abs(d)>4)return;
  aci-=d/R;for(const[w,s]of don)w.rotation.z=aci*s;};
 // farlar ve stoplar: Blender'ın ışınla bulduğu gövde yüzeyine ince parlak plakalar. Gündüz dokudaki lambalar yeter;
 // plakalar yalnız yanınca görünür. sync3 her karede emissiveIntensity yazar, burada o değere göre gizlenip açılırlar.
 const on=A.on,ar=A.arka,hl=[],tl=[];
 for(const s of[1,-1]){hl.push(add(G.box,head,on[0]*sx-0.03,on[1]*sy,s*on[2]*sz,0.05,0.1,0.22,false));tl.push(add(G.box,tail,ar[0]*sx+0.03,ar[1]*sy,s*ar[2]*sz,0.05,0.1,0.22,false));}
 const yak=(mt,ls,esik)=>{let v=mt.emissiveIntensity;Object.defineProperty(mt,'emissiveIntensity',{get:()=>v,set:x=>{v=x;for(const l of ls)l.visible=x>esik;}});mt.emissiveIntensity=v;};
 yak(head,hl,0.5);yak(tail,tl,0.3);
 // tavan ekipmanı: uzun kenarı aracın enine yatar, tavanın o noktadaki gerçek yüksekliğine oturur
 if(ek){const x=c.type==='dolmus'?L/2-1.3:catiX(GG.govde)*sx,o=new THREE.Mesh(geo(ek).govde,c.type==='police'?siren(grp):lamba(ek));
  o.position.set(x,tavan(GG.govde,x/sx)*sy-0.01,0);o.rotation.y=Math.PI/2;o.castShadow=true;grp.add(o);}
 return grp;}

// taksi ve dolmuş lambası: dokusu kendi ışığıyla hafifçe parlar
function lamba(ad){const k='ek:'+ad;if(MAT[k])return MAT[k];const D=DOKU[ad];
 return MAT[k]=new THREE.MeshLambertMaterial({map:D.map,emissiveMap:D.map,emissive:0xffffff,emissiveIntensity:0.35});}
// polis sireni: dokudaki kırmızı ve mavi camlar ayrı ayrı yanar. sync3 ud.lb[0|1].material.emissiveIntensity yazar
// (eski kutu lambaların arayüzü); burada iki sahte malzeme o değeri gölgelendiriciye taşır. Her aracın kendi malzemesi var.
function siren(grp){const D=DOKU.siren,U={kir:{value:0},mav:{value:0}};
 const mt=new THREE.MeshLambertMaterial({map:D.map,emissiveMap:D.map,emissive:0xffffff});
 mt.onBeforeCompile=sh=>{sh.uniforms.kir=U.kir;sh.uniforms.mav=U.mav;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float kir;\nuniform float mav;')
   .replace('#include <emissivemap_fragment>','#ifdef USE_EMISSIVEMAP\n vec4 em=texture2D(emissiveMap,vUv);float rr=smoothstep(0.12,0.35,em.r-max(em.g,em.b));float bb=smoothstep(0.12,0.35,em.b-max(em.r,em.g));\n totalEmissiveRadiance=vec3(1.0,0.12,0.08)*rr*kir+vec3(0.15,0.45,1.0)*bb*mav;\n#endif');};
 mt.customProgramCacheKey=()=>'arac-siren';
 const isik=u=>({material:{get emissiveIntensity(){return u.value;},set emissiveIntensity(v){u.value=v*1.4;}}});
 grp.userData.lb=[isik(U.kir),isik(U.mav)];return mt;}

// Tavan, ortasından değil iki yanındaki şeritten ölçülür (|z| 0,12–0,42): tavandaki anten
// en yüksek nokta sayılınca lamba antenin ucuna çıkıyordu.
const seritte=z=>{z=Math.abs(z);return z>0.12&&z<0.42;};
// tavanın x noktasındaki yüksekliği (model biriminde): tabela havada kalmasın
function tavan(g,x){if(!g.userData.tv)g.userData.tv={};const k=x.toFixed(2);if(g.userData.tv[k]!=null)return g.userData.tv[k];
 const p=g.attributes.position.array;let y=0;for(let i=0;i<p.length;i+=3)if(Math.abs(p[i]-x)<0.15&&seritte(p[i+2])&&p[i+1]>y)y=p[i+1];return g.userData.tv[k]=y;}
// tavanın ortası (x, model biriminde): tavanın en yüksek 5 cm'lik kısmının ortalaması
function catiX(g){if(g.userData.cx!=null)return g.userData.cx;const p=g.attributes.position.array;let m=0,t=0,n=0;
 for(let i=0;i<p.length;i+=3)if(seritte(p[i+2])&&p[i+1]>m)m=p[i+1];
 for(let i=0;i<p.length;i+=3)if(seritte(p[i+2])&&p[i+1]>m-0.05){t+=p[i];n++;}return g.userData.cx=n?t/n:0;}

// Uzak örgü: kameradan kalite.js aracLod metreden uzaktaki araç sade gövdeyle (karakterler.js sade, 13 cm'lik hücre: 13 bin üçgenlik gövde ~3 bine iner) ve 8 dilimli
// tekerlekle çizilir. index.html sync3 her karede çağırır (d: kameraya uzaklık, dürbün yakınlaştırır). Yakına dönerken %15 pay var.
function duzey(o,d){const u=o.userData.lod;if(!u||!window.KARAKTER)return;const E=(window.KALITE&&KALITE.p.aracLod)||70,h=o.userData.icAcik?0:d>E?1:d<E*0.85?0:u.li;if(h===u.li)return;u.li=h;
 u.gv.geometry=h?sadeGeo(u):(u.hasar||u.GG.govde);   // sarkan parçalar ve motor bölmesi uzakta da görünür (sade gövdede yerleri boş)
 for(const[w,R,W]of u.tk)w.geometry=tekerGeo(R,W,u.ic,h?8:u.N);}
// uzak örgü: hasarlı araçta göçüklü ve parçaları kopmuş gövdeden (u.hasar) sadeleştirilir, göçük sayısı değişince yeniden; yoksa
// kopan kaput ve tampon uzaktan bakınca yerinde görünüyordu. Hasarsız araçlar modelin ortak sade örgüsünü paylaşır.
function sadeGeo(u){if(!u.hasar)return u.GG.sade||(u.GG.sade=KARAKTER.sade(u.GG.govde,u.h,6));
 if(u.sadeH&&u.sadeHn===u.gocuk)return u.sadeH;if(u.sadeH)u.sadeH.dispose();u.sadeHn=u.gocuk;return u.sadeH=KARAKTER.sade(u.hasar,u.h,6);}
// model yüklenince o modelin kutu arabalarını kaldır; sync3 bir sonraki karede yenilerini kurar
function yenile(ad){if(typeof R3==='undefined'||!R3.dyn)return;for(const[c,o]of[...R3.dyn])if(c&&c.m&&(c.m.mesh===ad||EKLER[c.type]===ad)){R3.scene.remove(o);R3.dyn.delete(c);}}

// Görünen hasar (yeni sürüş modeli): araç ilk göçükte gövde örgüsünün kendi kopyasını alır (model paylaşılır), her göçük
// (c.dents: [boyuna m, yanal m, şiddet 0–1, tavan]) çarpma noktasının çevresindeki köşeleri içeri iter (en çok 15 cm). Buruşma
// konuma bağlı yumuşak bir dalgadan: yan yana köşeler birlikte hareket eder, üçgen ters dönmez. Tavan göçüğü (devrilme) tavanı aşağı ezer. Göçükler
// azalırsa (tamirhane) gövde baştan kurulur. Cam da aynı örgüyü kullanır, birlikte ezilir.
function gocukUygula(P,sx,sy,sz,D_,k0,yMax,hy,H,L2){
 for(let k=k0;k<D_.length;k++){const d=D_[k],s=Math.max(0.15,Math.min(1,d[2]||0.5)),tavan=!!d[3];
  let px=d[0]||0,pz=d[1]||0,py=hy,nx=-px,ny=0,nz=-pz;
  if(tavan){px=0;pz=0;py=yMax;nx=0;ny=-1;nz=0;}
  const nl=Math.hypot(nx,ny,nz);if(nl<1e-6)continue;nx/=nl;ny/=nl;nz/=nl;
  const uc=!tavan&&Math.abs(px)>L2*0.6,Rr=(tavan?0.9:0.5)+0.4*s,D=(tavan?0.1:uc?0.07:0.04)+(uc?0.18:0.11)*s,fq=7+k*1.3,fa=k*2.1;   // ön ve arka (ezilme bölgesi) 25 cm'e, yan 15 cm'e kadar
  for(let i=0;i<P.length;i+=3){const x=P[i]*sx,y=P[i+1]*sy,z=P[i+2]*sz,dx=x-px,dy=(y-py)*(tavan?1:0.8),dz=z-pz,q=(dx*dx+dy*dy+dz*dz)/(Rr*Rr);if(q>=1)continue;
   const f=(1-q)*(1-q),gr=0.75+0.25*Math.sin(x*fq+fa)*Math.sin(y*fq*0.8+z*fq+fa),m=D*f*gr;   // buruşma: konuma bağlı yumuşak dalga (köşe başına gürültü üçgenleri ters çeviriyordu)
   P[i]+=nx*m/sx;P[i+1]+=ny*m/sy;P[i+2]+=nz*m/sz;if(H){const h=f*(0.4+0.6*s);if(h>H[i/3])H[i/3]=h;}}}}
// ---- kopan parçalar ve kırık cam: c.dents'ten türetilir (görsel; fizik ve can değişmez). Bölgelerin göçük şiddetleri toplanır:
// ön (boyuna > L·0,3), arka, yan (yanal > W·0,3; çamurluk için yalnız ön yarı), tavan (devrilme). Eşikler PARCA_ESIK'te:
// [sarkar / açılır, kopar]. Sarkan parça gövdeden ayrılıp menteşesi çevresinde döner; kopan parça yere düşen enkaz olur (enkaz()).
const PARCA_ESIK={onTampon:[0.6,1.3],arkaTampon:[0.6,1.3],kaput:[0.9,1.8],camurluk:[0.7,1.4]};
const CAM_ESIK_H={on:0.7,arka:0.9,yan:0.6,tavan:0.5};
function hasarOzet(c){const L=c.L,W=c.Wd,o={on:0,arka:0,yanP:0,yanN:0,camP:0,camN:0,tavan:0,onYon:0};
 for(const d of c.dents){const x=d[0]||0,z=d[1]||0,s=d[2]||0;if(d[3]){o.tavan+=s;continue;}
  if(x>L*0.3){o.on+=s;o.onYon+=z*s;}else if(x<-L*0.3)o.arka+=s;
  if(Math.abs(z)>W*0.3){if(z>0)o.camP+=s;else o.camN+=s;if(x>-L*0.1){if(z>0)o.yanP+=s;else o.yanN+=s;}}}
 return o;}
function hasarDurum(c){const o=hasarOzet(c),E=PARCA_ESIK,K=CAM_ESIK_H,a=(v,e)=>v>=e[1]?2:v>=e[0]?1:0;
 const p={onTampon:a(o.on,E.onTampon),kaput:a(o.on,E.kaput),arkaTampon:a(o.arka,E.arkaTampon),camurlukP:a(o.yanP,E.camurluk),camurlukN:a(o.yanN,E.camurluk)};
 const cam=(o.on>=K.on||o.tavan>=K.tavan?1:0)|(o.arka>=K.arka||o.tavan>=K.tavan?2:0)|(o.camP>=K.yan||o.tavan>=K.tavan*1.6?4:0)|(o.camN>=K.yan||o.tavan>=K.tavan*1.6?8:0);
 return{p,cam,taraf:o.onYon>0?1:-1};}
// Parça bölgeleri (model biriminde, model başına bir kez): üçgenin ağırlık merkezi ve normaline göre. Sıra: tampon → kaput → çamurluk.
// Parçaların kenarı üçgen sınırından değil düz bir çizgiden geçsin diye gövde, hasar ilk görüldüğünde parça sınırlarındaki düzlemlerden
// kesilir (GG.kes: aynı yüzey, kesim çizgisinde yeni köşeler). Yoksa kaputun cama bağlandığı yer testere dişi gibi kopuyordu.
// Kesim tüm örgüde yapılır (ok koşulu yalnız düzlemin geçtiği bölgeyi daraltır), komşu üçgenler aynı kenar köşesini paylaşır.
function kesGeo(g,kesler){let P=Array.from(g.attributes.position.array),N=Array.from(g.attributes.normal.array),U=Array.from(g.attributes.uv.array),I=Array.from(g.index.array);
 for(const k of kesler){const ax=k.ax,v=k.v,kenar=new Map(),yeni=[];
  const nokta=(a,b)=>{const key=a<b?a+'_'+b:b+'_'+a;let j=kenar.get(key);if(j!==undefined)return j;
   const da=P[a*3+ax]-v,db=P[b*3+ax]-v,t=da/(da-db);j=P.length/3;
   for(let q=0;q<3;q++){P.push(P[a*3+q]+(P[b*3+q]-P[a*3+q])*t);N.push(N[a*3+q]+(N[b*3+q]-N[a*3+q])*t);}
   for(let q=0;q<2;q++)U.push(U[a*2+q]+(U[b*2+q]-U[a*2+q])*t);kenar.set(key,j);return j;};
  for(let t=0;t<I.length;t+=3){const T=[I[t],I[t+1],I[t+2]],d=T.map(i=>P[i*3+ax]-v),art=d.map(x=>x>=0);
   if(art[0]===art[1]&&art[1]===art[2]||!k.ok((P[T[0]*3]+P[T[1]*3]+P[T[2]*3])/3,(P[T[0]*3+1]+P[T[1]*3+1]+P[T[2]*3+1])/3,(P[T[0]*3+2]+P[T[1]*3+2]+P[T[2]*3+2])/3)){yeni.push(...T);continue;}
   const y=art[0]===art[1]?2:art[0]===art[2]?1:0,a=T[y],b=T[(y+1)%3],c=T[(y+2)%3],ab=nokta(a,b),ca=nokta(c,a);   // a yalnız tarafta; dönüş yönü korunur
   yeni.push(a,ab,ca,ab,b,c,ab,c,ca);}
  I=yeni;}
 const o=new THREE.BufferGeometry(),n=P.length/3;o.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));
 const Nf=new Float32Array(N);for(let i=0;i<n;i++){const l=Math.hypot(Nf[i*3],Nf[i*3+1],Nf[i*3+2])||1;Nf[i*3]/=l;Nf[i*3+1]/=l;Nf[i*3+2]/=l;}
 o.setAttribute('normal',new THREE.BufferAttribute(Nf,3));o.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));
 o.setIndex(new THREE.BufferAttribute(n<65536?new Uint16Array(I):new Uint32Array(I),1));o.boundingBox=g.boundingBox;o.computeBoundingSphere();return o;}
function parcaBolge(ad){const GG=geo(ad);if(GG.pb)return GG.pb;const g0=GG.govde,kb=kabin(ad);
 const bb=g0.boundingBox||(g0.computeBoundingBox(),g0.boundingBox),x0=bb.min.x,x1=bb.max.x,L=x1-x0,zw=bb.max.z,tk=GG.teker.filter(t=>t.x>0);
 const onT=tk.length?tk[0]:{x:x1-L*0.2,r:L*0.07},otobus=ad==='otobus',kisaBurun=x1-kb.xf<L*0.12;
 const xOn=x1-L*0.09,xAr=x0+L*0.07,xK=kb.xf+0.03,xC=onT.x-onT.r*1.25,yT=kb.belt*0.5,her=()=>true;
 const g=GG.kes=kesGeo(g0,[{ax:0,v:xOn,ok:her},{ax:0,v:xAr,ok:her},{ax:1,v:yT,ok:x=>x>xOn||x<xAr},
  ...(otobus||kisaBurun?[]:[{ax:0,v:xK,ok:(x,y)=>y>kb.belt*0.6},{ax:2,v:kb.sw*0.9,ok:(x,y)=>x>xK&&y>kb.belt*0.6},{ax:2,v:-kb.sw*0.9,ok:(x,y)=>x>xK&&y>kb.belt*0.6}]),
  ...(otobus?[]:[{ax:0,v:xC,ok:(x,y,z)=>Math.abs(z)>kb.sw*0.7&&y>kb.belt*0.25&&y<kb.belt*0.97}])]);
 const P=g.attributes.position.array,I=g.index.array;
 const pb={onTampon:[],arkaTampon:[],kaput:[],camurlukP:[],camurlukN:[]};const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
 for(let t=0;t<I.length;t+=3){const i0=I[t]*3,i1=I[t+1]*3,i2=I[t+2]*3;
  const cx=(P[i0]+P[i1]+P[i2])/3,cy=(P[i0+1]+P[i1+1]+P[i2+1])/3,cz=(P[i0+2]+P[i1+2]+P[i2+2])/3;
  a.set(P[i1]-P[i0],P[i1+1]-P[i0+1],P[i1+2]-P[i0+2]);b.set(P[i2]-P[i0],P[i2+1]-P[i0+1],P[i2+2]-P[i0+2]);v.crossVectors(a,b).normalize();
  if(cy<yT&&cx>xOn)pb.onTampon.push(t);
  else if(cy<yT&&cx<xAr)pb.arkaTampon.push(t);
  else if(!otobus&&!kisaBurun&&v.y>0.55&&cx>xK&&cy>kb.belt*0.6&&Math.abs(cz)<kb.sw*0.9)pb.kaput.push(t);
  else if(!otobus&&Math.abs(v.z)>0.45&&Math.abs(cz)>kb.sw*0.7&&cx>xC&&cx<xOn&&cy>kb.belt*0.25&&cy<kb.belt*0.97)(cz>0?pb.camurlukP:pb.camurlukN).push(t);}
 // menteşe / pivot (model biriminde) ve kopunca yerde yatış (yerel dönüş)
 const kutu=ts=>{const m=new THREE.Box3();for(const t of ts)for(let k=0;k<3;k++){const i=I[t+k]*3;m.expandByPoint(v.set(P[i],P[i+1],P[i+2]));}return m;};
 for(const ad_ in pb){const ts=pb[ad_];if(ts.length<6){pb[ad_]=null;continue;}pb[ad_]={tri:ts,kutu:kutu(ts)};}
 return GG.pb=pb;}
// alt geometri: seçilen üçgenlerin (deforme) köşeleri, kendi kopyası (gövde yeniden kurulsa da enkaz bozulmasın)
function altGeo(g,tri,I){const n=tri.length*3,A={};for(const ad of['position','normal','uv','hasar']){const at=g.attributes[ad];if(at)A[ad]=[at,new Float32Array(n*at.itemSize)];}
 let j=0;for(const t of tri)for(let k=0;k<3;k++,j++){const vi=I[t+k];for(const ad in A){const[at,arr]=A[ad],s=at.itemSize;for(let q=0;q<s;q++)arr[j*s+q]=at.array[vi*s+q];}}
 const out=new THREE.BufferGeometry();for(const ad in A)out.setAttribute(ad,new THREE.BufferAttribute(A[ad][1],A[ad][0].itemSize));out.computeBoundingSphere();return out;}
// sarkan / açılan parçanın menteşesi: [pivot (model), eksen dönüşü]
function mentese(ad_,k,taraf){const mn=k.min,mx=k.max;
 if(ad_==='kaput')return{p:[mn.x,mx.y,0],r:[0,0,0.42]};                                      // arka kenarından kalkar
 if(ad_==='onTampon'||ad_==='arkaTampon'){const z=taraf>0?mn.z:mx.z;return{p:[(mn.x+mx.x)/2,mx.y,z],r:[-Math.sign(z||1)*0.3,0,0]};}   // darbe alan uç düşer, öbür ucundan asılı kalır
 const s=ad_==='camurlukP'?1:-1;return{p:[mn.x,(mn.y+mx.y)/2,s>0?mx.z:mn.z],r:[0,-s*0.32,0]};}   // arka kenarından dışa açılır
const REST={kaput:[0,0,0],onTampon:[0,0,Math.PI/2],arkaTampon:[0,0,-Math.PI/2],camurlukP:[-Math.PI/2,0,0],camurlukN:[Math.PI/2,0,0]};
function hasarGoster(o,c){const ud=o.userData,u=ud.lod;if(!u||!c.dents)return;const n=c.dents.length,ic=ud.ic;
 if((u.gocuk|0)===n&&(!ic||ud.icGocuk===n)&&(!ud.cam||ud.camK===(u.camKirik|0)))return;
 const gv=u.gv,sx=gv.scale.x,sy=gv.scale.y,sz=gv.scale.z,bb=u.GG.govde.boundingBox||(u.GG.govde.computeBoundingBox(),u.GG.govde.boundingBox);
 const yMin=bb.min.y*sy,yMax=bb.max.y*sy,hy=yMin+(yMax-yMin)*0.42;
 const bitir=g=>{g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();};
 // gövde (ve cam): yeni göçükler eklenir; göçük azaldıysa (tamir) baştan
 if((u.gocuk|0)!==n){
  if(n<(u.gocuk|0)||!u.hasar){if(u.hasar)u.hasar.dispose();u.hasar=n?(parcaBolge(u.mad),u.GG.kes).clone():null;u.gocuk=0;
   if(u.hasar)u.hasar.setAttribute('hasar',new THREE.BufferAttribute(new Float32Array(u.hasar.attributes.position.count),1));}
  if(u.hasar){const H=u.hasar.attributes.hasar;gocukUygula(u.hasar.attributes.position.array,sx,sy,sz,c.dents,u.gocuk|0,yMax,hy,H.array,(bb.max.x-bb.min.x)*sx/2);H.needsUpdate=true;bitir(u.hasar);}
  u.gocuk=n;parcalar(o,c);const g=u.hasar||u.GG.govde;if(u.sadeH&&!u.hasar){u.sadeH.dispose();u.sadeH=null;}gv.geometry=u.li?sadeGeo(u):g;if(ud.cam)ud.cam.geometry=g;
  gv.material=malzeme(u.mad,u.renk,ud.icAcik?1:0,!!u.hasar);}
 if(ud.cam&&ud.camK!==(u.camKirik|0)){ud.camK=u.camKirik|0;ud.cam.material=camMat(u.mad,ud.camK);}
 // iç mekân alçak çözünürlüklü kutulardan (köşeleri göçüğün dışında kalır, ezilmez): yandan göçük varken iç mekân ve içindekiler
 // enine %20 daralır, kapı en derin göçükte (15 cm) bile iç panelin önünde kalır; yoksa panel kapıyı geçip dışarıdan görünür
 if(ic&&ud.icGocuk!==n){const yan=c.dents.some(d=>Math.abs(d[1]||0)>c.Wd*0.3&&!d[3]);for(const k of[ic,ud.sur,ud.yol])if(k)k.scale.z=yan?0.8:1;ud.icGocuk=n;}}
// Parça durumu: sarkan / açılan parça gövdeden silinip menteşeli ayrı örgü olur, kopan parça enkaz olarak yere düşer (araç başına bir
// kez: c.kopan). Kaput gidince altında koyu motor bloğu görünür. Göçükler azalınca (tamir) parçalar yerine döner.
function parcalar(o,c){const ud=o.userData,u=ud.lod,ad=u.mad,gv=u.gv;if(!u.hasar){temizle(u);u.camKirik=0;c.kopan=null;c.camKirildi=0;return;}
 const pb=parcaBolge(ad),D=hasarDurum(c),I0=u.GG.kes.index.array,gizle=new Set();u.camKirik=D.cam;
 if(!c.kopan)c.kopan={};temizle(u);
 const G=u.parcaG=new THREE.Group();o.add(G);
 for(const p in pb){const B=pb[p],st=D.p[p];if(!B||!st)continue;for(const t of B.tri)gizle.add(t);
  const geoP=altGeo(u.hasar,B.tri,I0),M=mentese(p,B.kutu,D.taraf),mat=malzeme(ad,u.renk,1,true);
  if(st===1){const pv=new THREE.Group();pv.position.set(M.p[0]*gv.scale.x,M.p[1]*gv.scale.y,M.p[2]*gv.scale.z);pv.rotation.set(...M.r);
   const me=new THREE.Mesh(geoP,mat);me.scale.copy(gv.scale);me.position.set(-pv.position.x,-pv.position.y,-pv.position.z);me.castShadow=true;pv.add(me);G.add(pv);}
  else{if(!c.kopan[p]){c.kopan[p]=1;enkazAt(o,c,geoP,mat,B.kutu,p);}else geoP.dispose();}}
 // motor bölmesi: kaput açılınca ya da kopunca boşlukta motor bloğu (koyu), üstünde kapak (gri) ve önde radyatör; tampon gidince radyatör görünür.
 // Altta koyu bölme kutusu ve arkada torpido duvarı boşluğu kapatır: yoksa iç mekânı kurulmamış araçta kaput deliğinden yer görünüyordu
 if(D.p.kaput&&pb.kaput){const k=pb.kaput.kutu,B=bb0(u),s=gv.scale,x0=k.min.x+0.08,x1=B.max.x-(B.max.x-B.min.x)*0.11,ust=Math.min(k.max.y-0.12,kabin(ad).belt*0.82),alt=B.min.y+(ust-B.min.y)*0.35,zw=(k.max.z-k.min.z)*0.36;
  const M=MOTOR||(MOTOR={bolme:new THREE.MeshLambertMaterial({color:0x161617}),blok:new THREE.MeshLambertMaterial({color:0x2a2a2c}),kapak:new THREE.MeshLambertMaterial({color:0x6d6f72}),rad:new THREE.MeshLambertMaterial({color:0x3b4146})});
  const kut=(mt,ax,bx,ay,by,z)=>{const m=new THREE.Mesh(R3.G.box,mt);m.scale.set((bx-ax)*s.x,(by-ay)*s.y,2*z*s.z);m.position.set((ax+bx)/2*s.x,(ay+by)/2*s.y,0);G.add(m);};
  kut(M.bolme,kabin(ad).xf-0.3,Math.max(x1,k.min.x+0.2)+0.02,alt,ust-0.12,zw*1.3);kut(M.bolme,k.min.x-0.1,k.min.x-0.02,alt,k.max.y-0.1,zw*1.3);   // kısa burunda (Doblu) blok sığmasa da
  if(x1>x0+0.2){kut(M.blok,x0,x1-0.12,alt,ust-0.08,zw);kut(M.kapak,x0+0.08,x1-0.25,ust-0.08,ust,zw*0.55);kut(M.rad,x1-0.08,x1-0.02,alt,ust-0.02,zw*1.15);}}
 // yeni kırılan cam: kırıntı serpilir (araç başına cam başına bir kez)
 const yk=D.cam&~(c.camKirildi|0);if(yk){const kb=kabin(ad),s=gv.scale,y=(kb.belt+kb.ust)/2*s.y,on=(kb.xf+kb.rf)/2*s.x,ar=(kb.xr+kb.rr)/2*s.x,z=kb.sw*s.z;
  if(yk&1)kirinti(o,c,[on,y,0]);if(yk&2)kirinti(o,c,[ar,y,0]);if(yk&4)kirinti(o,c,[kb.cx*s.x,y,z]);if(yk&8)kirinti(o,c,[kb.cx*s.x,y,-z]);c.camKirildi=(c.camKirildi|0)|D.cam;}
 // gövdeden silinen üçgenler: indeks yeniden (yalnız u.hasar'ın kendi kopyası)
 const kal=[];for(let t=0;t<I0.length;t+=3)if(!gizle.has(t))kal.push(I0[t],I0[t+1],I0[t+2]);u.hasar.setIndex(new THREE.BufferAttribute(new I0.constructor(kal),1));
}
let MOTOR=null;
const bb0=u=>u.GG.govde.boundingBox||(u.GG.govde.computeBoundingBox(),u.GG.govde.boundingBox);
function temizle(u){if(!u.parcaG)return;u.parcaG.traverse(m=>{if(m.isMesh&&m.geometry!==R3.G.box)m.geometry.dispose();});u.parcaG.parent&&u.parcaG.parent.remove(u.parcaG);u.parcaG=null;}
// ---- enkaz: kopan parça yere düşer, seker, yatar; cam kırıntısı serpilir. En çok ENKAZ_EN parça, ENKAZ_OMUR sn ya da uzaklaşınca silinir.
const ENKAZ=[],ENKAZ_EN=24,ENKAZ_OMUR=150;let enkazT=null;
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_qq=new THREE.Quaternion(),_sc=new THREE.Vector3(),_e2=new THREE.Euler();
function enkazAt(o,c,g,mat,kutu,ad_){if(typeof R3==='undefined'||!R3.scene)return;o.updateMatrixWorld(true);
 const gv=o.userData.lod.gv,s=gv.scale,mer=new THREE.Vector3((kutu.min.x+kutu.max.x)/2*s.x,(kutu.min.y+kutu.max.y)/2*s.y,(kutu.min.z+kutu.max.z)/2*s.z);
 const kok=new THREE.Group(),me=new THREE.Mesh(g,mat);me.scale.copy(s);me.position.copy(mer).multiplyScalar(-1);me.castShadow=true;kok.add(me);
 o.matrixWorld.decompose(_p,_qq,_sc);kok.quaternion.copy(_qq);kok.position.copy(mer).applyQuaternion(_qq).add(_p);
 const dis=mer.clone().normalize().applyQuaternion(_qq),hz=2+Math.random()*2.5;
 const e={kok,v:new THREE.Vector3((c.vx||0)*0.6+dis.x*hz,2+Math.random()*2.5,(c.vy||0)*0.6+dis.z*hz),w:new THREE.Vector3(R(6),R(6),R(6)),t:0,kat:c.kat|0,
  rest:new THREE.Quaternion().setFromEuler(_e2.set(...REST[ad_])),yat:false,alt:new THREE.Box3(new THREE.Vector3(kutu.min.x*s.x-mer.x,kutu.min.y*s.y-mer.y,kutu.min.z*s.z-mer.z),new THREE.Vector3(kutu.max.x*s.x-mer.x,kutu.max.y*s.y-mer.y,kutu.max.z*s.z-mer.z))};
 R3.scene.add(kok);ENKAZ.push(e);while(ENKAZ.length>ENKAZ_EN)enkazSil(0);}
function kirinti(o,c,yer){if(typeof R3==='undefined'||!R3.scene)return;o.updateMatrixWorld(true);const N=36,P=new Float32Array(N*3),V=[];
 const w=new THREE.Vector3(...yer).applyMatrix4(o.matrixWorld);
 for(let i=0;i<N;i++){P[i*3]=w.x+R(0.3);P[i*3+1]=w.y+R(0.15);P[i*3+2]=w.z+R(0.3);V.push((c.vx||0)*0.5+R(2.5),1+Math.random()*2.5,(c.vy||0)*0.5+R(2.5));}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 const pt=new THREE.Points(g,new THREE.PointsMaterial({color:0xcfe0e6,size:0.05,transparent:true,opacity:0.9}));R3.scene.add(pt);ENKAZ.push({nokta:pt,V,t:0,kat:c.kat|0});}
const R=a=>(Math.random()*2-1)*a;
function enkazSil(i){const e=ENKAZ[i];ENKAZ.splice(i,1);const k=e.kok||e.nokta;k.parent&&k.parent.remove(k);
 k.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.isPoints)m.material.dispose();});}
// her kare (index.html sync3): T sn. Uçuşta yerçekimi ve dönme; yere değince seker; yavaşlayınca yatış konumuna (yalnız yön açısı
// korunur) döner ve yere oturur.
function enkaz(T){const dt=enkazT==null?0:Math.min(0.05,Math.max(0,T-enkazT));enkazT=T;if(!ENKAZ.length||!dt)return;
 const cp=R3.camera.position,kat0=typeof KAT!=='undefined'?KAT:0,yer=(x,z,k)=>{if(typeof KAT!=='undefined')KAT=k;return typeof hAt==='function'?hAt(x,z):0;};
 for(let i=ENKAZ.length-1;i>=0;i--){const e=ENKAZ[i];e.t+=dt;
  if(e.nokta){const P=e.nokta.geometry.attributes.position;for(let j=0;j<e.V.length/3;j++){const y0=yer(P.array[j*3],P.array[j*3+2],e.kat)+0.02;
    if(P.array[j*3+1]>y0){e.V[j*3+1]-=9.8*dt;P.array[j*3]+=e.V[j*3]*dt;P.array[j*3+1]+=e.V[j*3+1]*dt;P.array[j*3+2]+=e.V[j*3+2]*dt;}else P.array[j*3+1]=y0;}
   P.needsUpdate=true;if(e.t>25)enkazSil(i);continue;}
  const k=e.kok,p=k.position;if(e.t>ENKAZ_OMUR||Math.hypot(p.x-cp.x,p.z-cp.z)>300){enkazSil(i);continue;}
  const g0=yer(p.x,p.z,e.kat);
  if(!e.yat){e.v.y-=9.8*dt;p.addScaledVector(e.v,dt);const wl=e.w.length();if(wl>1e-4){_qq.setFromAxisAngle(_p.copy(e.w).divideScalar(wl),wl*dt);k.quaternion.premultiply(_qq);}
   // en alt köşe: yerel kutunun 8 köşesi
   let mn=1e9;const b=e.alt;for(let q=0;q<8;q++){_p.set(q&1?b.max.x:b.min.x,q&2?b.max.y:b.min.y,q&4?b.max.z:b.min.z).applyQuaternion(k.quaternion);if(_p.y<mn)mn=_p.y;}
   if(p.y+mn<g0){p.y=g0-mn;if(e.v.y<0)e.v.y=-e.v.y*0.3;e.v.x*=0.6;e.v.z*=0.6;e.w.multiplyScalar(0.5);
    if(Math.hypot(e.v.x,e.v.y,e.v.z)<1.6){e.yat=true;const f=_p.set(1,0,0).applyQuaternion(k.quaternion),yaw=Math.atan2(-f.z,f.x);
     e.hedef=new THREE.Quaternion().setFromAxisAngle(_sc.set(0,1,0),yaw).multiply(e.rest);}}}
  else{const sp=Math.hypot(e.v.x,e.v.z),dv=Math.min(sp,6*dt);if(sp>0){e.v.x-=e.v.x/sp*dv;e.v.z-=e.v.z/sp*dv;}p.x+=e.v.x*dt;p.z+=e.v.z*dt;
   k.quaternion.slerp(e.hedef,Math.min(1,dt*6));let mn=1e9;const b=e.alt;for(let q=0;q<8;q++){_p.set(q&1?b.max.x:b.min.x,q&2?b.max.y:b.min.y,q&4?b.max.z:b.min.z).applyQuaternion(k.quaternion);if(_p.y<mn)mn=_p.y;}
   p.y+=(g0-mn+0.01-p.y)*Math.min(1,dt*10);}}
 if(typeof KAT!=='undefined')KAT=kat0;}
window.ARAC={kur,yukle,duzey,modeller:MOD,geo,kabin,KEMER,hasarGoster,hasarDurum,parcaBolge,enkaz,enkazlar:ENKAZ};
})();
