'use strict';
// =============================================================== Türk sokak arabaları (3D)
// Referans kareler Higgsfield'da (gpt_image_2_6) beyaz boyalı, logosuz, önden, yandan ve arkadan çizildi; Meshy multi-image-to-3D ile mesh'e çevrildi;
// tools/blender/araclar.py tekerlekleri gövdeden ayırıp assets/araclar/<ad>.json (base64 Int16) ve <ad>.jpg (1024 px) olarak yazdı.
// Her model, trafikte ilk kez gerektiğinde yüklenir.
// Boya rengi: dokudaki beyaz gövde boyası tarayıcıda bir maskeye çıkarılır, gölgelendiricide aracın rengiyle çarpılır.
// MODELS[mk].mesh hangi modelin kullanılacağını söyler; model yüklenmemişse index.html'deki kutu araba çizilir.
(()=>{
const U='assets/';
const MOD={},YUK={},GEO={},DOKU={},MAT={};
// model, dokusu ve boya maskesi hazır olunca devreye girer (yoksa ilk karelerde siyah görünür)
function yukle(ad){if(YUK[ad])return;YUK[ad]=1;jantResim(()=>{}); // jant atlası ilk modelle birlikte gelsin: sonradan yüklenirse jantlar ilk karelerde siyah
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
function doku(ad){return new Promise((tamam,hata)=>{
 const map=new THREE.Texture(),maske=new THREE.Texture(),img=new Image();
 // kalite.js doku: düşük profilde doku ve maske yarı boyda kurulur (model başına 11 MB yerine 3 MB ekran belleği, maske hesabı dört kat kısa)
 img.onerror=hata;img.onload=()=>{const ol=Math.min(1,((window.KALITE&&KALITE.p.doku)||1024)/Math.max(img.width,img.height)),W=Math.round(img.width*ol),H=Math.round(img.height*ol),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(img,0,0,W,H);
  const d=x.getImageData(0,0,W,H),a=d.data;
  for(let i=0;i<a.length;i+=4){const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx/255,s=mx?(mx-mn)/mx:0;
   const k=Math.min(1,Math.max(0,(v-0.76)/0.12))*Math.min(1,Math.max(0,(0.16-s)/0.08)),m=(k*255)|0;a[i]=a[i+1]=a[i+2]=m;a[i+3]=255;}
  // maskeyi 2 px genişlet: doku parçalarının kenarı boyasız kalıp gövdede beyaz çizgi olarak görünmesin
  const M=new Uint8Array(W*H);for(let i=0;i<W*H;i++)M[i]=a[i*4];const T2=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let b=0;for(let d=-2;d<=2;d++){const q=x+d;if(q>=0&&q<W){const u=M[y*W+q];if(u>b)b=u;}}T2[y*W+x]=b;}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let b=0;for(let d=-2;d<=2;d++){const q=y+d;if(q>=0&&q<H){const u=T2[q*W+x];if(u>b)b=u;}}a[(y*W+x)*4]=a[(y*W+x)*4+1]=a[(y*W+x)*4+2]=b;}
  const cm=document.createElement('canvas');cm.width=W;cm.height=H;cm.getContext('2d').putImageData(d,0,0);
  map.image=ol<1?cv:img;map.needsUpdate=true;maske.image=cm;maske.needsUpdate=true;map.anisotropy=maske.anisotropy=4;tamam({map,maske});};
 img.src=U+'araclar/'+ad+'.jpg';});}

function malzeme(ad,col){const k=ad+':'+col.join(',');if(MAT[k])return MAT[k];
 const D=DOKU[ad],boya=new THREE.Color(col[0]/255,col[1]/255,col[2]/255);
 const mt=new THREE.MeshLambertMaterial({map:D.map});
 mt.onBeforeCompile=sh=>{sh.uniforms.maskeMap={value:D.maske};sh.uniforms.boya={value:boya};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D maskeMap;\nuniform vec3 boya;')
   .replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 tx=texture2D(map,vUv);float mk=texture2D(maskeMap,vUv).r;\n diffuseColor.rgb*=tx.rgb*mix(vec3(1.0),boya,mk);\n#endif');};
 mt.customProgramCacheKey=()=>'arac-boya';
 return MAT[k]=mt;}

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
 grp.userData.lod={gv:govde,GG,h:0.13/sx,tk,ic:icO,N,li:0};
 if(don.length){let ox=c.x,oy=c.y,aci=0;
  grp.userData.tick=k=>{const dx=k.x-ox,dy=k.y-oy;ox=k.x;oy=k.y;const d=dx*Math.cos(k.a)+dy*Math.sin(k.a);if(Math.abs(d)>4)return;
   aci-=d/R;for(const[w,s]of don)w.rotation.z=aci*s;};}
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
function duzey(o,d){const u=o.userData.lod;if(!u||!window.KARAKTER)return;const E=(window.KALITE&&KALITE.p.aracLod)||70,h=d>E?1:d<E*0.85?0:u.li;if(h===u.li)return;u.li=h;
 u.gv.geometry=h?(u.GG.sade||(u.GG.sade=KARAKTER.sade(u.GG.govde,u.h,6))):u.GG.govde;
 for(const[w,R,W]of u.tk)w.geometry=tekerGeo(R,W,u.ic,h?8:u.N);}
// model yüklenince o modelin kutu arabalarını kaldır; sync3 bir sonraki karede yenilerini kurar
function yenile(ad){if(typeof R3==='undefined'||!R3.dyn)return;for(const[c,o]of[...R3.dyn])if(c&&c.m&&(c.m.mesh===ad||EKLER[c.type]===ad)){R3.scene.remove(o);R3.dyn.delete(c);}}

window.ARAC={kur,yukle,duzey,modeller:MOD,geo};
})();
