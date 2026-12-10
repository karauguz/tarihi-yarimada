'use strict';
// =============================================================== Galata Kulesi'ne bakan caddeler: Galip Dede ve Büyük Hendek
// Kuleye bakan iki meşhur cadde gerçek sokak fotoğraflarına bakılarak kurulur. Ortak yapı (cadde()), her caddenin ayarı en altta.
// Galip Dede Caddesi: Tünel Meydanı'ndan Galata Kulesi'ne inen dar, taş döşeli yaya caddesi:
//  · zemin: bina dibinden bina dibine küp taş, iki yanda dar kaldırım ve bordür; cadde araç trafiğine kapalı (yol grafiğinden çıkar)
//  · binalar: caddeye bakan her bina 4-6 katlı 19. yüzyıl apartmanı olur; pembe, hardal, açık yeşil, krem, kurşuni cepheler
//  · cephe: zemin katta müzik aleti dükkânı vitrinleri (gitar, ud-saz, darbuka, keman, plak, hediyelik; Higgsfield atlası
//    assets/galipdede/vitrin.jpg) ve uydurma tabela adları; üst katlarda silmeli uzun pencereler, kat silmeleri, saçak
//    kornişi, cumbalar, demir balkonlar, tenteler
//  · donatı: duvara asılı siyah fenerler, caddenin üstüne gerili ışıklı tel yıldızlar ve kırmızı bayrak dizileri; bank yok
//  · kalabalık: cadde boyunca fazladan yaya
// Büyük Hendek Caddesi: Şişhane'den kuleye dümdüz uzanan dar, arnavut kaldırımlı sokak; ucunda kule bütün boyuyla görünür.
//  · araç trafiğine açık kalır (tek yön kısmı OSM'deki gibi) ama yaşam sokağı genişliğinde; kafe, plakçı, hediyelikçi vitrinleri;
//    duvar fenerleri, tel yıldız yok
// Arazi yüksekliği gerçek veriden (assets/topo/yukseklik.js): iki cadde de kuleye doğru iner.
(()=>{
const D=window.MAPDATA;if(!D)return;
// bu noktada bina ya da başka bir engel var mı (çarpışma ızgarası)
const doluMu=(x,y)=>{try{const p=pushCircle(x,y,0.3);return !!(p[0]||p[1]);}catch(e){return false;}};
const hs=(a,b,k)=>{let h=Math.imul((a*73.13|0)^Math.imul(b*91.7|0,0x27d4eb2d)^(k*0x9e3779b1|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;};
// gerçek fotoğraflardaki cephe renkleri
const RENK=[[198,112,116],[214,158,148],[224,182,98],[234,212,146],[164,186,146],[182,204,184],[232,222,198],[154,166,178],[194,186,172],[188,116,86],[238,232,222],[206,140,96]];
const KULE=P(41.0256344,28.9742133);   // Galata Kulesi ekseni (galata.js); enlem/boylamla: harita sınırı değişince kaymaz

// ---------------------------------------------------------------- 3. dokular (tuvalde)
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
// cephe dokusu: 2 pencere aralığı × 2 kat. Duvar 0,8 gri, silmeler beyaz: köşe rengi duvar/0,8 verilince silmeler duvardan açık çıkar.
// tip 0: düz silmeli, alınlıklı; 1: kemerli, kilit taşlı; 2: boydan pencere, demir korkuluklu (Fransız balkonu)
const DUVAR=204;
function camBoya(x,x0,y0,w,h,kemer,r){const g=x.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,'#2a3644');g.addColorStop(1,'#4d6072');x.fillStyle=g;
 x.beginPath();if(kemer){x.moveTo(x0,y0+h);x.lineTo(x0,y0+w/2);x.arc(x0+w/2,y0+w/2,w/2,Math.PI,0);x.lineTo(x0+w,y0+h);}else x.rect(x0,y0,w,h);x.closePath();x.fill();
 // perde ya da yansıma
 if(r<0.45){x.fillStyle='rgba(236,230,214,0.55)';x.fillRect(x0+3,y0+(kemer?w/2:4),w*0.3,h-(kemer?w/2:4)-4);x.fillRect(x0+w*0.7-3,y0+(kemer?w/2:4),w*0.3,h-(kemer?w/2:4)-4);}
 x.fillStyle='rgba(255,255,255,0.12)';x.beginPath();x.moveTo(x0+w*0.15,y0+h);x.lineTo(x0+w*0.6,y0+h*0.1);x.lineTo(x0+w*0.78,y0+h*0.1);x.lineTo(x0+w*0.33,y0+h);x.closePath();x.fill();
 // kayıt (doğrama): ortada dikey, üstte vasistas
 x.fillStyle='#ece8de';x.fillRect(x0+w/2-2,y0+(kemer?w/2:0),4,h-(kemer?w/2:0));x.fillRect(x0,y0+(kemer?w/2:h*0.24),w,4);
 x.strokeStyle='#ece8de';x.lineWidth=5;x.beginPath();if(kemer){x.moveTo(x0,y0+h);x.lineTo(x0,y0+w/2);x.arc(x0+w/2,y0+w/2,w/2,Math.PI,0);x.lineTo(x0+w,y0+h);}else x.rect(x0,y0,w,h);x.closePath();x.stroke();}
function cepheDokusu(tip){const S=512,[c,x]=cv(S,S),[e,ex]=cv(S,S);x.fillStyle=`rgb(${DUVAR},${DUVAR},${DUVAR})`;x.fillRect(0,0,S,S);
 // sıva dokusu
 const d=x.getImageData(0,0,S,S),a=d.data;let sd=tip*977+5;const rn=()=>{sd=(sd*1664525+1013904223)|0;return((sd>>>8)&0xffffff)/0x1000000;};
 for(let i=0;i<a.length;i+=4){const v=(rn()-0.5)*12;a[i]+=v;a[i+1]+=v;a[i+2]+=v;}x.putImageData(d,0,0);
 for(let i=0;i<40;i++){const px=rn()*S,py=rn()*S,l=30+rn()*120,gg=x.createLinearGradient(0,py,0,py+l);gg.addColorStop(0,'rgba(60,50,40,0.07)');gg.addColorStop(1,'rgba(60,50,40,0)');x.fillStyle=gg;x.fillRect(px,py,3+rn()*8,l);}
 ex.fillStyle='#000';ex.fillRect(0,0,S,S);
 const KH=256,BW=256;   // bir kat 256 px (3,4 m), bir aralık 256 px
 for(let f=0;f<2;f++)for(let b=0;b<2;b++){const X=b*BW,Y=f*KH,r=rn();
  const w=tip===2?92:86,h=tip===2?196:150,x0=X+(BW-w)/2,y0=Y+(tip===2?44:58);
  // silme çerçevesi
  x.fillStyle='#ffffff';x.fillRect(x0-14,y0-14,w+28,h+24);x.fillStyle='rgba(0,0,0,0.10)';x.fillRect(x0-14,y0+h+6,w+28,4);
  x.fillStyle=`rgb(${DUVAR+18},${DUVAR+18},${DUVAR+16})`;x.fillRect(x0-6,y0-6,w+12,h+10);
  if(tip===1){x.fillStyle='#ffffff';x.beginPath();x.arc(x0+w/2,y0+w/2,w/2+16,Math.PI,0);x.fill();x.fillRect(x0+w/2-9,y0-24,18,26);}  // kemer ve kilit taşı
  else{ // alınlık: düz saçaklı ya da üçgen
   x.fillStyle='#ffffff';x.fillRect(x0-22,y0-30,w+44,12);x.fillStyle='rgba(0,0,0,0.13)';x.fillRect(x0-22,y0-18,w+44,4);
   if(tip===0&&b===f%2){x.fillStyle='#ffffff';x.beginPath();x.moveTo(x0-20,y0-30);x.lineTo(x0+w/2,y0-56);x.lineTo(x0+w+20,y0-30);x.closePath();x.fill();}}
  camBoya(x,x0,y0,w,h,tip===1,r);
  // denizlik ve konsollar
  if(tip!==2){x.fillStyle='#ffffff';x.fillRect(x0-18,y0+h+8,w+36,10);x.fillStyle='rgba(0,0,0,0.18)';x.fillRect(x0-18,y0+h+18,w+36,4);x.fillStyle='#f4f2ec';x.fillRect(x0-8,y0+h+22,12,14);x.fillRect(x0+w-4,y0+h+22,12,14);}
  else{ // Fransız balkonu: alt yarıda dökme demir korkuluk
   const ky=y0+h-70;x.strokeStyle='#26262a';x.lineWidth=4;x.strokeRect(x0-4,ky,w+8,70);x.lineWidth=2.5;
   for(let k=1;k<9;k++){const px=x0-4+k*(w+8)/9;x.beginPath();x.moveTo(px,ky);x.lineTo(px,ky+70);x.stroke();}
   x.beginPath();for(let k=0;k<4;k++){const cx_=x0+w*(k+0.5)/4;x.moveTo(cx_+10,ky+35);x.arc(cx_,ky+35,10,0,Math.PI*2);}x.stroke();
   x.fillStyle='#ffffff';x.fillRect(x0-16,y0+h+4,w+32,10);}
  // ahşap panjur (bazı pencerelerde, açık): koyu yeşil-kahve
  if(r>0.62&&tip!==1){x.fillStyle='#3d4a3a';x.fillRect(x0-w*0.48-14,y0,w*0.45,h);x.fillRect(x0+w+14,y0,w*0.45,h);x.fillStyle='rgba(0,0,0,0.25)';
   for(let k=0;k<h;k+=9){x.fillRect(x0-w*0.48-14,y0+k,w*0.45,2);x.fillRect(x0+w+14,y0+k,w*0.45,2);}}
  // gece ışığı: pencerelerin yarısı
  if(r<0.55){const g=ex.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,'#ffc56e');g.addColorStop(1,'#ffdf9c');ex.fillStyle=g;
   ex.beginPath();if(tip===1){ex.moveTo(x0,y0+h);ex.lineTo(x0,y0+w/2);ex.arc(x0+w/2,y0+w/2,w/2,Math.PI,0);ex.lineTo(x0+w,y0+h);}else ex.rect(x0,y0,w,h);ex.fill();
   ex.fillStyle='#000';ex.fillRect(x0+w/2-2,y0,4,h);}}
 return[c,e];}
// demir korkuluk (saydam)
function korkulukDokusu(){const[c,x]=cv(256,128);x.clearRect(0,0,256,128);x.strokeStyle='#1e1e22';x.lineWidth=6;x.strokeRect(3,6,250,119);x.lineWidth=3;
 for(let k=1;k<16;k++){const px=k*16;x.beginPath();x.moveTo(px,6);x.lineTo(px,125);x.stroke();}
 x.lineWidth=2.5;x.beginPath();for(let k=0;k<8;k++){const cx_=16+k*32;x.moveTo(cx_+9,64);x.arc(cx_,64,9,0,Math.PI*2);}x.stroke();x.fillStyle='#1e1e22';x.fillRect(0,0,256,10);return c;}
// vitrin atlası: 4×2 hücre, her hücrenin tabela bandına uydurma dükkân adı yazılır
const DUKKAN_GD=[['TELLİ DÜNYA','GİTAR · MÜZİK'],['MIZRAP SAZ EVİ','UD · BAĞLAMA · KANUN'],['RİTİM ATÖLYE','DARBUKA · DEF · ZİL'],['KULEDİBİ PASTANESİ','1928'],
 ['YAYLI & NEFESLİ','KEMAN · KLARNET · NEY'],['ŞAHKULU PLAK','45\'LİK · LONGÇALAR'],['NAZAR HEDİYELİK','ÇİNİ · FENER'],['AMFİ USTA','ELEKTRO · TAMİR']];
const BANT=[[0.015,0.015,0.985,0.15],[0.015,0.015,0.985,0.15],[0.015,0.015,0.985,0.15],[0.015,0.015,0.985,0.15],[0.04,0.06,0.96,0.21],[0.03,0.05,0.97,0.2],[0.04,0.06,0.96,0.21],[0.03,0.05,0.97,0.2]];
function vitrinDokusu(img,adlar,bant){const W=img.width,H=img.height,CW=W/4,CH=H/2,[c,x]=cv(W,H);x.drawImage(img,0,0);
 adlar.forEach(([ad,alt],k)=>{if(!ad)return;const b=(bant||BANT)[k],X=(k%4)*CW,Y=((k/4)|0)*CH,x0=X+b[0]*CW,y0=Y+b[1]*CH,w=(b[2]-b[0])*CW,h=(b[3]-b[1])*CH;
  x.save();x.textAlign='center';x.textBaseline='middle';const fs=Math.min(h*0.5,w/ad.length*1.45);
  x.font=`bold ${fs|0}px Georgia,'Times New Roman',serif`;x.fillStyle=bant?'#e9c46a':k===3?'#f2e4c0':'#e9c46a';x.shadowColor='rgba(0,0,0,0.6)';x.shadowBlur=3;
  x.fillText(ad,x0+w/2,y0+h*0.42);x.font=`${(fs*0.42)|0}px Georgia,serif`;x.fillStyle='#d8d0bc';x.fillText(alt,x0+w/2,y0+h*0.8);x.restore();});
 return c;}
// fener halesi ve tel yıldız
function haleDokusu(){const[c,x]=cv(64,64),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,236,190,1)');g.addColorStop(0.3,'rgba(255,210,140,0.5)');g.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c;}
function yildizDokusu(){const[c,x]=cv(128,128);x.clearRect(0,0,128,128);x.strokeStyle='#ffffff';x.lineWidth=5;x.lineJoin='round';x.beginPath();
 for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?24:58;const px=64+Math.cos(a)*r,py=64+Math.sin(a)*r;k?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.stroke();
 x.fillStyle='#fff6d8';for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?24:58;x.beginPath();x.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,4,0,7);x.fill();}return c;}

// ---------------------------------------------------------------- 4. 3D katman: caddeye bakan cepheler
let MAT=null;
function malzemeler(){if(MAT)return MAT;const tx=(c,rep=true)=>{const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,R3.maxAniso||4);return t;};
 const cephe=[0,1,2].map(k=>{const[c,e]=cepheDokusu(k);return new THREE.MeshLambertMaterial({vertexColors:true,map:tx(c),emissive:0x000000,emissiveMap:tx(e)});});
 const duz=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const kork=new THREE.MeshLambertMaterial({map:tx(korkulukDokusu()),transparent:true,alphaTest:0.4,side:THREE.DoubleSide});
 const cam=new THREE.MeshBasicMaterial({color:0xd9cfb4});
 MAT={cephe,duz,kork,cam,hale:tx(haleDokusu(),false),yildiz:tx(yildizDokusu(),false)};return MAT;}
// vitrin malzemesi caddeye özel: aynı atlas, tabelalarda o caddenin dükkân adları
// atlas yolu caddeye göre (cfg.vitrin: {src, bant}); aynı atlası kullanan caddeler resmi paylaşır
const VITIMG={};
function vitrinMalzeme(adlar,vit){const src=(vit&&vit.src)||'assets/galipdede/vitrin.jpg',bant=vit&&vit.bant;
 let V=VITIMG[src];if(!V){V=VITIMG[src]={img:new Image(),yuk:false,bekle:[]};V.img.onload=()=>{V.yuk=true;for(const f of V.bekle)f();};}
 const vt=new THREE.Texture();vt.anisotropy=Math.min(8,R3.maxAniso||4);
 const yap=()=>{vt.image=vitrinDokusu(V.img,adlar,bant);vt.needsUpdate=true;};if(V.yuk)yap();else{V.bekle.push(yap);if(!V.img.src)V.img.src=src;}
 return new THREE.MeshLambertMaterial({map:vt,emissive:0x000000,emissiveMap:vt});}



// ================================================================ bir cadde
function cadde(cfg){
const AD=cfg.ad,NI=D.names.indexOf(AD);if(NI<0)return null;

// ---------------------------------------------------------------- 1. harita verisi (init'ten önce)
// caddenin parçalarını bul ve tek bir çizgide birleştir (kuzeyden güneye). cfg.duz: ana eksenden 15 m'den fazla sapan kol (yan sokak ağzı) alınmaz.
// cfg.yaya: yaya yolu yap (sınıf 8, araca kapalı, çift yön); değilse cfg.sinif sınıfına çevir (genişlik RW'den), yönü OSM'deki gibi kalır.
let kay=[];{let i=0;const R=D.R;while(i<R.length){const s=i;const n=R[i+4];let p;[p,i]=dec(R,i+5);if(n===NI&&p.length>1)kay.push({s,p});}}
if(cfg.duz&&kay.length>1){const uc=kay.flatMap(k=>[k.p[0],k.p[k.p.length-1]]);let A=uc[0],B=uc[1],en=0;
 for(const a of uc)for(const b of uc){const d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d>en){en=d;A=a;B=b;}}
 const ux=(B[0]-A[0])/en,uy=(B[1]-A[1])/en;kay=kay.filter(k=>k.p.every(q=>Math.abs((q[0]-A[0])*uy-(q[1]-A[1])*ux)<15));}
if(!kay.length)return null;
for(const{s}of kay){const R=D.R;if(cfg.yaya){R[s]=8;R[s+1]=1;R[s+2]=1;}else{R[s]=cfg.sinif;R[s+1]=0;}}
const parca=kay.map(k=>k.p);
const es=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.6;
let CIZ=parca.shift().slice();
for(let tur=0;tur<20&&parca.length;tur++)for(let k=parca.length-1;k>=0;k--){const p=parca[k];
 if(es(CIZ[CIZ.length-1],p[0])){CIZ=CIZ.concat(p.slice(1));parca.splice(k,1);}
 else if(es(CIZ[CIZ.length-1],p[p.length-1])){CIZ=CIZ.concat(p.slice(0,-1).reverse());parca.splice(k,1);}
 else if(es(CIZ[0],p[p.length-1])){CIZ=p.slice(0,-1).concat(CIZ);parca.splice(k,1);}
 else if(es(CIZ[0],p[0])){CIZ=p.slice(1).reverse().concat(CIZ);parca.splice(k,1);}}
if(CIZ[0][1]>CIZ[CIZ.length-1][1])CIZ.reverse();   // Tünel başta
const YOL=mkPath(CIZ);
function yakinNokta(x,y){let b=1e9,bs=0,bx=0,by=0;for(let k=1;k<CIZ.length;k++){const a=CIZ[k-1],c=CIZ[k],dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1;
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/L2,0,1),qx=a[0]+dx*t,qy=a[1]+dy*t,d=Math.hypot(qx-x,qy-y);if(d<b){b=d;bs=YOL.cum[k-1]+Math.sqrt(L2)*t;bx=qx;by=qy;}}
 return{d:b,s:bs,x:bx,y:by};}
// trafik: yaya caddesinde, caddenin üstünden geçen kenarları yol grafiğinden çıkar (noktalarının yarısı caddede olan kenarlar);
// araç caddesinde bu kenarların sınıfı caddeninkine iner (şerit ofseti RW'den)
{const G=D.G,yeni=[];let i=0,cik=0;while(i<G.length){const s=i;let p;[p,i]=dec(G,i+4);let yak=0;for(const q of p)if(yakinNokta(q[0],q[1]).d<4)yak++;
  const ust=p.length>1&&yak/p.length>=0.5;if(ust&&cfg.yaya){cik++;continue;}if(ust)G[s+3]=cfg.sinif;for(let k=s;k<i;k++)yeni.push(G[k]);}
 if(cik)D.G=yeni;}
// zemin: asfalt ve kum rengi yerine bina dibine kadar kaldırım, bordür ve koyu küp taş (zemin.js: curb→kilit/taş, closed→arnavut)
// cfg.zemin==='tas': bordürsüz, duvardan duvara meydan taşı (zemin.js: meydan→taş); cfg.zrenk taşın rengi
{const GW=cfg.gw,ix=LAYERS.findIndex(L=>L.key==='bus8'),kc='curb'+cfg.k,kk='closed'+cfg.k,km='meydan'+cfg.k;
 const yeni=cfg.zemin==='tas'?[{key:km,col:cfg.zrenk||'#8e8d8a',kind:'stroke',w:GW}]:[{key:kc,col:'#9c968a',kind:'stroke',w:GW+5},{key:kc,col:'#e2ddd0',kind:'stroke',w:GW+0.7},{key:kk,col:'#8e8a83',kind:'stroke',w:GW}];
 LAYERS.splice(ix<0?LAYERS.length:ix,0,...yeni);const bb=bbox(CIZ);for(const k of cfg.zemin==='tas'?[km]:[kc,kk])tileAdd(bb,k,p=>toPath2D(CIZ,false,p));}
const KATH=cfg.kath||3.4,CEPHE=cfg.cephe||9.5,RNK=cfg.renk||RENK;

// ---------------------------------------------------------------- 2. binalar: caddeye bakan cepheleri bul, kat ve rengi ayarla
const BINA=[];let HAZIR=false;
function cepheleriBul(){
 const bb=bbox(CIZ),PAY=24;
 for(const r of STATIC){if(r.x1<bb[0]-PAY||r.x0>bb[2]+PAY||r.y1<bb[1]-PAY||r.y0>bb[3]+PAY)continue;
  if(window.GALATA&&GALATA.gizle&&GALATA.gizle(r))continue;
  if(cfg.atla&&cfg.atla(r))continue;
  // cami, kule, minare atla (çatıdaki su deposu silindirleri sorun değil: onların tabanı çatıda)
  if(r.parts.some(p=>p.t==='dome'||p.t==='cone'||p.t==='tree'||p.t==='bush'||(p.t==='cyl'&&!p.z0)))continue;
  let ana=null,ab=0;for(const p of r.parts){if(p.t!=='box'||p.z0||!p.c||p.h<3)continue;const b=bbox(p.c),a=(b[2]-b[0])*(b[3]-b[1]);if(a>ab){ab=a;ana=p;}}
  if(!ana||ana.c.length>24)continue;
  const c=ana.c,n=c.length,yuz=[];
  for(let k=0;k<n;k++){const a=c[k],b=c[(k+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<2.2)continue;
   // kenar boyunca örnekle: noktaların çoğu caddeye 9,5 m'den yakın ve cadde yönüne bakıyorsa cephedir
   const nx=ana.nr[k*2],ny=ana.nr[k*2+1],m=Math.max(3,Math.ceil(L/3));let iyi=0,ss=0;
   for(let t=0;t<m;t++){const f=(t+0.5)/m,mx=a[0]+(b[0]-a[0])*f,my=a[1]+(b[1]-a[1])*f,q=yakinNokta(mx,my);
    if(q.d>CEPHE||q.d<1.0||(nx*(q.x-mx)+ny*(q.y-my))/q.d<0.5)continue;if((q.s<2||q.s>YOL.len-2)&&q.d>5)continue;iyi++;ss+=q.s;}
   if(iyi<m*0.6){
    // kıvrımda ve köşelerde caddeye dik duran ama caddeden görünen yüzler: önündeki boşluk caddeye değiyorsa
    let gor=0,gs=0;for(let t=0;t<m;t++){const f=(t+0.5)/m,fx=a[0]+(b[0]-a[0])*f,fy=a[1]+(b[1]-a[1])*f,q=yakinNokta(fx+nx*3,fy+ny*3);
     if(q.d<CEPHE-0.5&&q.d<yakinNokta(fx,fy).d+0.5&&!doluMu(fx+nx*2,fy+ny*2)){gor++;gs+=q.s;}}
    if(L<3||gor<m*0.6)continue;iyi=gor;ss=gs;}
   yuz.push({a,b,L,nx,ny,ux:(b[0]-a[0])/L,uy:(b[1]-a[1])/L,s:ss/iyi});}
  if(!yuz.length)continue;
  const id=(r.x0*7.1+r.y0*3.3)|0,h1=hs(id,1,1),h2=hs(id,2,2);
  const kat=cfg.kat[0]+(h1<cfg.kat[1]?0:h1<cfg.kat[2]?1:2);
  const H=4.3+(kat-1)*KATH+0.9;
  const renk=RNK[(h2*RNK.length)|0];
  // bina kaydını değiştir: tek gövde, yeni yükseklik ve renk; dükkân ve korniş bizim katmandan gelir
  ana.h=H;ana.top=H+(ana.pitch||0);ana.wall=renk.slice();ana.shop=false;ana.korn=false;ana.gd=1;
  if(ana.rs==='hip'&&hs(id,3,3)<0.6){ana.rs='flat';ana.top=H;}
  r.parts.length=0;r.parts.push(ana);r.bh=null;
  BINA.push({r,p:ana,yuz,id,kat,renk,tip:(hs(id,4,4)*3)|0});}
 const alcak=goruKoridoru();
 // değişen döşemeleri yeniden kur
 if(typeof R3!=='undefined'&&R3){const ks=new Set();for(const B of BINA.map(B=>B.r).concat(alcak).map(r=>({r}))){const r=B.r,i=clamp(Math.floor((r.x0+r.x1)/2/TS),0,TW-1),j=clamp(Math.floor((r.y0+r.y1)/2/TS),0,THh-1);ks.add(j*TW+i);}
  for(const k of ks)if(R3.bld[k]!==undefined){const m=R3.bld[k];if(m){R3.scene.remove(m);m.geometry.dispose();}delete R3.bld[k];}
  R3.bIs=null;}}   // yarım kalan bina döşemesi (index.html tiles3) eski veriyle bitmesin

// Görüş koridoru: caddenin belli noktalarından (cfg.gorus, cadde başından metre) bakınca kule caddenin dibinde görünmeli.
// Galip Dede'de üst kısımdan (Mevlevihane hizası) kule, kıvrımdaki alçak binaların üstünden görünür; OSM'den gelen yükseklikler
// bu bakışı kapatıyor. Koridordaki binalar, gözden kulenin gövde ortasına giden çizgilerin altına indirilir (en az iki kat).
// Döndürür: alçaltılan kayıtlar.
function goruKoridoru(){if(typeof hAt!=='function'||!R3||!cfg.gorus)return[];
 const tb=hAt(KULE[0],KULE[1]),hedef=tb+36,cizgiler=[];
 for(const s of cfg.gorus)for(const off of[0,1,-1]){const q=at(YOL,s),x=q[0]-q[3]*off,y=q[1]+q[2]*off;cizgiler.push([x,y,hAt(x,y)+1.7]);}
 const bb=[Math.min(...cizgiler.map(c=>c[0]),KULE[0])-30,Math.min(...cizgiler.map(c=>c[1]),KULE[1])-30,Math.max(...cizgiler.map(c=>c[0]),KULE[0])+30,Math.max(...cizgiler.map(c=>c[1]),KULE[1])+30],sonuc=[];
 for(const r of STATIC){if(r.x1<bb[0]||r.x0>bb[2]||r.y1<bb[1]||r.y0>bb[3])continue;if(window.GALATA&&GALATA.gizle&&GALATA.gizle(r))continue;
  const ana=r.parts.find(p=>p.t==='box'&&!p.z0&&p.c);if(!ana)continue;let tavan=1e9;
  for(const[ex,ey,ez]of cizgiler){const dx=KULE[0]-ex,dy=KULE[1]-ey,L=Math.hypot(dx,dy);
   for(let t=25;t<L-10;t+=1){const px=ex+dx*t/L,py=ey+dy*t/L;if(px<r.x0||px>r.x1||py<r.y0||py>r.y1||!pip(px,py,ana.c))continue;tavan=Math.min(tavan,ez+(hedef-ez)*t/L-0.3);}}
  if(tavan>=1e9)continue;const bh=binaH(r),izin=Math.max(7.6,tavan-bh);if(ana.h<=izin)continue;
  ana.h=izin;ana.top=izin+(ana.rs==='hip'?ana.pitch||0:0);r.parts.length=0;r.parts.push(ana);sonuc.push(r);}
 return sonuc;}

let G3=null,VITM=null;
function kur3(){const M=malzemeler();if(!VITM)VITM=vitrinMalzeme(cfg.dukkan,cfg.vitrin);
 // tamponlar: 0-2 cephe tipleri, 3 vitrin, 4 düz renk, 5 korkuluk, 6 fener camı
 const T=[0,1,2,3,4,5,6].map(()=>({P:[],N:[],C:[],U:[]}));
 const tri=(t,a,b,c,n,col,ua,ub,uc)=>{const F=T[t];F.P.push(...a,...b,...c);for(let k=0;k<3;k++){F.N.push(n[0],n[1],n[2]);F.C.push(col[0],col[1],col[2]);}F.U.push(ua[0],ua[1],ub[0],ub[1],uc[0],uc[1]);};
 const Z=[0,0];
 // dörtgen: a,b alt (soldan sağa), c,d üst; n yüzey normali
 const dort=(t,a,b,c,d,n,col,ua=Z,ub=Z,uc=Z,ud=Z)=>{tri(t,a,b,c,n,col,ua,ub,uc);tri(t,a,c,d,n,col,ua,uc,ud);};
 // eksene hizalı olmayan kutu: merkez (x,y,z), boyut (uzunluk L ux yönünde, derinlik dp nx yönünde, yükseklik h), alt yüz dahil
 const kutu=(t,cx,cy,z0,z1,ux,uy,L,dp,col,uvf)=>{const nx=uy,ny=-ux,hl=L/2,hd=dp/2;
  const P=(s,o,z)=>[cx+ux*s+nx*o,z,cy+uy*s+ny*o];
  const ust=col.map(v=>v*1.06),alt=col.map(v=>v*0.62),yan=col.map(v=>v*0.9);
  dort(t,P(-hl,hd,z0),P(hl,hd,z0),P(hl,hd,z1),P(-hl,hd,z1),[nx,0,ny],col,...(uvf?uvf('on',L,z1-z0):[]));
  dort(t,P(hl,-hd,z0),P(-hl,-hd,z0),P(-hl,-hd,z1),P(hl,-hd,z1),[-nx,0,-ny],yan);
  dort(t,P(hl,hd,z0),P(hl,-hd,z0),P(hl,-hd,z1),P(hl,hd,z1),[ux,0,uy],yan,...(uvf?uvf('yan',dp,z1-z0):[]));
  dort(t,P(-hl,-hd,z0),P(-hl,hd,z0),P(-hl,hd,z1),P(-hl,-hd,z1),[-ux,0,-uy],yan,...(uvf?uvf('yan',dp,z1-z0):[]));
  dort(t,P(-hl,-hd,z1),P(hl,-hd,z1),P(hl,hd,z1),P(-hl,hd,z1),[0,1,0],ust);
  dort(t,P(-hl,hd,z0),P(hl,hd,z0),P(hl,-hd,z0),P(-hl,-hd,z0),[0,-1,0],alt);};
 const fenerler=[],yuzler=[];
 for(const B of BINA){const bh=binaH(B.r),top=bh+B.p.h,k0=1/0.8,wc=B.renk.map(v=>v/255*k0),silme=B.renk.map(v=>Math.min(1.1,v/255*1.16+0.08));
  for(const f of B.yuz){const{a,b,L,nx,ny,ux,uy}=f,O=0.04;
   const yer=(s,o)=>[a[0]+ux*s+nx*o,a[1]+uy*s+ny*o];
   // dükkân birimleri
   const nu=Math.max(1,Math.round(L/4.6)),uw=L/nu;let zs=-1e9;const gz=[];
   for(let u=0;u<nu;u++){const s0=u*uw,s1=s0+uw,g=Math.min(hAt(...yer(s0+0.3,1.2)),hAt(...yer(s1-0.3,1.2)))-0.08;gz.push(g);zs=Math.max(zs,g+4.05);}
   zs+=0.3;if(top-zs<5)zs=top-5;
   for(let u=0;u<nu;u++){const s0=u*uw+0.05,s1=(u+1)*uw-0.05,g=gz[u],A=yer(s0,O),Bq=yer(s1,O);
    const cell=cfg.hucre[(hs(B.id*13+u,f.s|0,7)*cfg.hucre.length)|0],cu=(cell%4)/4,cvv=1-((cell/4)|0)/2,du=0.25,dv=0.5;
    dort(3,[A[0],g,A[1]],[Bq[0],g,Bq[1]],[Bq[0],g+4.05,Bq[1]],[A[0],g+4.05,A[1]],[nx,0,ny],[1,1,1],[cu+0.004,cvv-dv+0.004],[cu+du-0.004,cvv-dv+0.004],[cu+du-0.004,cvv-0.004],[cu+0.004,cvv-0.004]);
    // dükkân altından yere kadar taş subasman (yokuşta)
    const ga=hAt(...yer(s0,1)),gb=hAt(...yer(s1,1)),gmin=Math.min(ga,gb,g)-0.6;
    if(g-gmin>0.05)dort(4,[A[0],gmin,A[1]],[Bq[0],gmin,Bq[1]],[Bq[0],g,Bq[1]],[A[0],g,A[1]],[nx,0,ny],[0.55,0.54,0.52]);
    // dükkânın üstünden birinci kata kadar duvar
    if(zs-(g+4.05)>0.02)dort(4,[A[0],g+4.05,A[1]],[Bq[0],g+4.05,Bq[1]],[Bq[0],zs,Bq[1]],[A[0],zs,A[1]],[nx,0,ny],wc.map(v=>v*0.8));
    // tente: bazı dükkânlarda
    const ht=hs(B.id+u*7,f.s|0,8);if(ht<cfg.tente){const tc=[[0.45,0.12,0.12],[0.16,0.3,0.2],[0.78,0.7,0.55],[0.2,0.22,0.3]][(ht*14|0)%4],dz=g+3.45,C1=yer(s0,0.06),C2=yer(s1,0.06),D1=yer(s0,1.25),D2=yer(s1,1.25);
     dort(4,[C1[0],dz,C1[1]],[C2[0],dz,C2[1]],[D2[0],dz-0.55,D2[1]],[D1[0],dz-0.55,D1[1]],[nx*0.4,0.92,ny*0.4],tc);
     dort(4,[D1[0],dz-0.55,D1[1]],[D2[0],dz-0.55,D2[1]],[D2[0],dz-0.8,D2[1]],[D1[0],dz-0.8,D1[1]],[nx,0,ny],tc.map(v=>v*0.85));}}
   // üst katlar
   const ust=top-0.9-zs,kn=Math.max(1,Math.round(ust/KATH)),kh=ust/kn,nb=Math.max(1,Math.round(L/2.7)),bw=L/nb;
   const A=yer(0,O),Bq=yer(L,O),u1=L/(bw*2),v1=kn/2;
   dort(B.tip,[A[0],zs,A[1]],[Bq[0],zs,Bq[1]],[Bq[0],top-0.9,Bq[1]],[A[0],top-0.9,A[1]],[nx,0,ny],wc,[0,0],[u1,0],[u1,v1],[0,v1]);
   // korniş: saçak altı silmesi ve en üstte parapet
   const band=(z0,z1,dp,col)=>kutu(4,(a[0]+b[0])/2+nx*dp/2,(a[1]+b[1])/2+ny*dp/2,z0,z1,ux,uy,L+dp*0.6,dp,col);
   band(top-0.9,top-0.6,0.5,silme);band(top-0.6,top-0.15,0.3,wc.map(v=>v*0.8));band(top-0.15,top+0.05,0.42,silme);
   band(zs-0.18,zs+0.05,0.22,silme);for(let k=1;k<kn;k++)band(zs+k*kh-0.08,zs+k*kh+0.08,0.12,silme);
   // cumba ya da demir balkonlar
   const hc=hs(B.id,f.s|0,9);
   if(hc<0.38&&L>=6&&kn>=2){const nbc=nb>=4?2:1,j=Math.floor((nb-nbc)/2),s0=j*bw,s1=s0+nbc*bw,cl=s1-s0,dp=0.8,cx=a[0]+ux*(s0+cl/2)+nx*(dp/2+0.02),cy=a[1]+uy*(s0+cl/2)+ny*(dp/2+0.02);
    const z0=zs+0.25,z1=top-0.95,kv=(z1-z0)/(2*kh);
    kutu(B.tip,cx,cy,z0,z1,ux,uy,cl,dp,wc,(yz,w,h)=>yz==='on'?[[0,0],[nbc/2,0],[nbc/2,kv],[0,kv]]:[[0,0],[0.1,0],[0.1,kv],[0,kv]]);
    kutu(4,cx+nx*0.04,cy+ny*0.04,z0-0.25,z0,ux,uy,cl+0.2,dp+0.1,silme);kutu(4,cx+nx*0.04,cy+ny*0.04,z1,z1+0.22,ux,uy,cl+0.3,dp+0.16,silme);}
   else if(hc<0.78&&kn>=2){const nbc=Math.min(nb,2),j=Math.floor((nb-nbc)/2),s0=j*bw,cl=nbc*bw-0.2,dp=0.85,kats=hc<0.58?[1]:Array.from({length:kn-1},(_,k)=>k+1);
    for(const k of kats){const cx=a[0]+ux*(s0+0.1+cl/2)+nx*(dp/2),cy=a[1]+uy*(s0+0.1+cl/2)+ny*(dp/2);
     const zd=zs+(k-1)*kh+0.02;   // k. üst katın zemini (k=1: birinci kat)
     kutu(4,cx,cy,zd-0.14,zd,ux,uy,cl,dp,silme.map(v=>v*0.9));
     // korkuluk: ön ve iki yan
     const F=yer(s0+0.1,dp),G=yer(s0+0.1+cl,dp),E=yer(s0+0.1,0.05),H=yer(s0+0.1+cl,0.05),kz=zd+0.95,uu=cl/1.6;
     dort(5,[F[0],zd,F[1]],[G[0],zd,G[1]],[G[0],kz,G[1]],[F[0],kz,F[1]],[nx,0,ny],[1,1,1],[0,0],[uu,0],[uu,1],[0,1]);
     dort(5,[E[0],zd,E[1]],[F[0],zd,F[1]],[F[0],kz,F[1]],[E[0],kz,E[1]],[-ux,0,-uy],[1,1,1],[0,0],[0.5,0],[0.5,1],[0,1]);
     dort(5,[G[0],zd,G[1]],[H[0],zd,H[1]],[H[0],kz,H[1]],[G[0],kz,G[1]],[ux,0,uy],[1,1,1],[0,0],[0.5,0],[0.5,1],[0,1]);}}
   yuzler.push({a,b,L,nx,ny,ux,uy,s:f.s,zs,top,gz});}}
 // duvar fenerleri: cadde boyunca ~15 m'de bir, karşılıklı cephelerde sırayla
 const KESIS=(x,y,dx,dy)=>{let best=null,bd=CEPHE+2.5;for(const f of yuzler){const ex=f.b[0]-f.a[0],ey=f.b[1]-f.a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-6)continue;
   const t=((f.a[0]-x)*ey-(f.a[1]-y)*ex)/den,u=((f.a[0]-x)*dy-(f.a[1]-y)*dx)/den;if(t>0.5&&t<bd&&u>0.04&&u<0.96&&(f.nx*dx+f.ny*dy)<-0.3){bd=t;best={f,t,u,x:x+dx*t,y:y+dy*t};}}return best;};
 let taraf=1;
 if(cfg.duvarFeneri!==false)for(let s=10;s<YOL.len-6;s+=14.5){const q=at(YOL,s),dx=-q[3]*taraf,dy=q[2]*taraf;taraf=-taraf;const h=KESIS(q[0],q[1],dx,dy);if(!h)continue;
  const f=h.f,g=hAt(q[0],q[1]),z=Math.max(f.zs+1.4,g+5.2),ax=h.x+f.nx*0.04,ay=h.y+f.ny*0.04;
  kutu(4,ax+f.nx*0.3,ay+f.ny*0.3,z+0.42,z+0.48,f.ux,f.uy,0.05,0.6,[0.08,0.08,0.09]);           // kol
  kutu(4,ax+f.nx*0.62,ay+f.ny*0.62,z+0.36,z+0.44,f.ux,f.uy,0.34,0.34,[0.08,0.08,0.09]);         // şapka
  kutu(6,ax+f.nx*0.62,ay+f.ny*0.62,z-0.08,z+0.36,f.ux,f.uy,0.24,0.24,[1,1,1]);                  // cam
  kutu(4,ax+f.nx*0.62,ay+f.ny*0.62,z-0.14,z-0.08,f.ux,f.uy,0.2,0.2,[0.08,0.08,0.09]);           // dip
  fenerler.push([ax+f.nx*0.62,z+0.14,ay+f.ny*0.62]);}
 // cephe olmayan boşluklar (Mevlevihane'nin hazîresi ve bahçesi): taş duvar, üstünde dökme demir parmaklık, aralarda taş babalar.
 // Yan sokak ağızları ve meydanlar boş kalır.
 const digerYol=ROADS.filter(r=>!r.gd&&r.c<=10&&r.pts.some(p=>yakinNokta(p[0],p[1]).d<30));
 const yolMu=(x,y)=>{for(const r of digerYol){const w=RW[r.c]/2+0.8;for(let k=1;k<r.pts.length;k++){const a=r.pts[k-1],c=r.pts[k],dx=c[0]-a[0],dy=c[1]-a[1],L2=dx*dx+dy*dy||1,t=clamp(((x-a[0])*dx+(y-a[1])*dy)/L2,0,1);if(Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y)<w)return true;}}return false;};
 const TAS=[0.66,0.63,0.58],TAS2=[0.78,0.76,0.72];
 // babalar: taş döşemenin iki kenarında, kaldırımın başında 2,4 m'de bir koyu demir dikme (yan sokak ağzında ve dolu yerde yok)
 if(cfg.baba)for(const yon of[1,-1])for(let s=6;s<YOL.len-6;s+=2.4){const q=at(YOL,s),o=cfg.gw/2+0.3,x=q[0]-q[3]*yon*o,y=q[1]+q[2]*yon*o;
  if(doluMu(x,y)||yolMu(x,y))continue;const g=hAt(x,y)-0.05;kutu(4,x,y,g,g+0.78,q[2],q[3],0.15,0.15,[0.1,0.1,0.11]);kutu(4,x,y,g+0.78,g+0.84,q[2],q[3],0.19,0.19,[0.16,0.16,0.17]);}
 for(const yon of[1,-1]){let bas=-1;const OFS=4.0;
  const bosMu=s=>{const q=at(YOL,s),px=-q[3]*yon,py=q[2]*yon;if(KESIS(q[0],q[1],px,py))return false;
   for(let o=3.5;o<=9;o+=0.75)if(doluMu(q[0]+px*o,q[1]+py*o))return false;
   for(const o of[5,7,9])if(yolMu(q[0]+px*o,q[1]+py*o))return false;return true;};
  for(let s=3;s<=YOL.len-3;s+=1){const b=bosMu(s);if(b&&bas<0)bas=s;
   if((!b||s+1>YOL.len-3)&&bas>=0){const s1=b?s:s-1;
    if(s1-bas>=6)for(let t=bas+0.5;t<s1-0.5;t+=2){const t1=Math.min(t+2,s1-0.5),q0=at(YOL,t),q1=at(YOL,t1),A=[q0[0]-q0[3]*yon*OFS,q0[1]+q0[2]*yon*OFS],B=[q1[0]-q1[3]*yon*OFS,q1[1]+q1[2]*yon*OFS];
     const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<0.2)continue;const ux=(B[0]-A[0])/L,uy=(B[1]-A[1])/L,cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2,g=Math.min(hAt(...A),hAt(...B))-0.3;
     kutu(4,cx,cy,g,g+1.25,ux,uy,L+0.02,0.5,TAS);kutu(4,cx,cy,g+1.25,g+1.4,ux,uy,L+0.02,0.6,TAS2);
     // parmaklık: yola bakan yüz
     const z0=g+1.4,z1=g+2.6,uu=L/1.6;dort(5,[A[0],z0,A[1]],[B[0],z0,B[1]],[B[0],z1,B[1]],[A[0],z1,A[1]],[uy,0,-ux],[1,1,1],[0,0],[uu,0],[uu,1],[0,1]);
     if(Math.round(t-bas)%6<2)kutu(4,A[0],A[1],g,g+2.9,ux,uy,0.55,0.62,TAS2);}
    bas=-1;}}}
 // caddenin üstüne gerili teller: ışıklı tel yıldızlar ve kırmızı bayrak dizileri
 const teller=[],yildiz=[],ampul=[];let tk=0;
 const TA=cfg.telAra||11,SUS=cfg.teller==='sus';
 if(cfg.teller)for(let s=16;s<YOL.len-8;s+=TA,tk++){const q=at(YOL,s),l=KESIS(q[0],q[1],-q[3],q[2]),r=KESIS(q[0],q[1],q[3],-q[2]);if(!l||!r)continue;
  const g=hAt(q[0],q[1]),z=g+(SUS?8.4:tk%2?9.2:7.6),P0=[l.x,z,l.y],P1=[r.x,z,r.y],n=14,pts=[];
  for(let k=0;k<=n;k++){const t=k/n,sag=Math.sin(Math.PI*t)*(SUS||tk%2?0.7:0.45);pts.push([P0[0]+(P1[0]-P0[0])*t,z-sag,P0[2]+(P1[2]-P0[2])*t]);}
  teller.push(pts);
  if(SUS){for(const k of[3,(n/2)|0,n-3])yildiz.push(pts[k]);for(let k=1;k<n;k++)ampul.push(pts[k]);}
  else if(tk%2){yildiz.push(pts[(n/2)|0]);for(let k=1;k<n;k++)ampul.push(pts[k]);}
  else{ // bayraklar
   for(let k=1;k<n;k++){const p0=pts[k-1],p1=pts[k],mx=(p0[0]+p1[0])/2,mz=(p0[2]+p1[2])/2,my=(p0[1]+p1[1])/2;
    const ddx=(p1[0]-p0[0])*0.42,ddz=(p1[2]-p0[2])*0.42,ln=Math.hypot(p1[0]-p0[0],p1[2]-p0[2])||1,nx=(p1[2]-p0[2])/ln,nz=-(p1[0]-p0[0])/ln;
    tri(4,[mx-ddx,my,mz-ddz],[mx+ddx,my,mz+ddz],[mx,my-0.45,mz],[nx,0,nz],[0.78,0.08,0.1],Z,Z,Z);}}}
 // geometriler
 const grup=new THREE.Group();grup.name=cfg.k;
 const mats=[...M.cephe,VITM,M.duz,M.kork,M.cam];
 T.forEach((F,t)=>{if(!F.P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(F.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(F.N,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(F.C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(F.U,2));g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mats[t]);m.receiveShadow=true;m.castShadow=t===4;grup.add(m);});
 if(teller.length){const P=[];for(const pts of teller)for(let k=1;k<pts.length;k++)P.push(...pts[k-1],...pts[k]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  grup.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x2a2a2a})));}
 const nokta=(L,tex,size,op)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L.flat(),3));
  const m=new THREE.PointsMaterial({map:tex,size,sizeAttenuation:true,transparent:true,depthWrite:false,opacity:op,blending:THREE.AdditiveBlending});const o=new THREE.Points(g,m);grup.add(o);return m;};
 const yildizM=new THREE.PointsMaterial({map:M.yildiz,size:2.2,sizeAttenuation:true,transparent:true,alphaTest:0.3,color:0xe8e4da});
 {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(yildiz.flat(),3));grup.add(new THREE.Points(g,yildizM));}
 const haleM=nokta(fenerler,M.hale,2.4,0),ampulM=nokta(ampul,M.hale,0.5,0),yildizIsik=nokta(yildiz,M.hale,2.2,0);
 R3.scene.add(grup);
 G3={grup,haleM,ampulM,yildizIsik,yildizM,fener:fenerler.length,tel:teller.length,yuz:yuzler.length};}
function sok3(){if(!G3)return;G3.grup.traverse(o=>{if(o.geometry)o.geometry.dispose();});R3.scene.remove(G3.grup);G3=null;}

function gece(){if(!G3||!MAT)return;const k=typeof DARK==='number'?DARK:0;
 for(const m of MAT.cephe){m.emissive.setScalar(k>0.2?1:0);m.emissiveIntensity=k*0.85;}
 VITM.emissive.setScalar(k>0.2?1:0);VITM.emissiveIntensity=k*0.55;
 MAT.cam.color.setRGB(0.85+k*0.15,0.8+k*0.18,0.66+k*0.2);
 G3.haleM.opacity=k*0.95;G3.ampulM.opacity=k*0.9;G3.yildizIsik.opacity=k*0.6;G3.yildizM.color.setRGB(0.9+k*0.1,0.88+k*0.1,0.84+k*0.04);}

// ---------------------------------------------------------------- 5. kalabalık
let pedT=0;
function kalabalik(dt){pedT-=dt;if(pedT>0)return;pedT=0.6;if(typeof peds==='undefined'||peds.length>=170)return;
 const q=yakinNokta(player.x,player.y);if(q.d>140)return;
 const YAY=cfg.yayilma||4.4;let n=0;for(const p of peds)if(Math.abs(p.x-player.x)<70&&Math.abs(p.y-player.y)<70&&yakinNokta(p.x,p.y).d<YAY/2+0.6)n++;if(n>=(cfg.kalabalikN||26))return;
 for(let k=0;k<6;k++){const s=clamp(q.s+(Math.random()-0.5)*120,2,YOL.len-2),t=at(YOL,s),o=(Math.random()-0.5)*YAY,x=t[0]-t[3]*o,y=t[1]+t[2]*o;
  if(Math.hypot(x-player.x,y-player.y)<25)continue;try{if(!walk(x,y))continue;const pp=pushCircle(x,y,0.4);if(pp[0]||pp[1])continue;}catch(e){continue;}
  const p=mkPed(x,y);p.a=Math.atan2(t[3],t[2])+(Math.random()<0.5?0:Math.PI);break;}}
if(cfg.kalabalik)HOOK.tick.push(dt=>{try{kalabalik(dt||0.033);}catch(e){}});

// ---------------------------------------------------------------- bağla
const MERKEZ=at(YOL,YOL.len/2);
HOOK.sync3.push(()=>{
 if(!HAZIR){HAZIR=true;for(const r of ROADS)if(r.n===NI)r.gd=1;try{cepheleriBul();}catch(e){console.warn(AD+' binaları',e);}}
 if(typeof V3==='function'&&!V3()){if(G3)G3.grup.visible=false;return;}
 const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y,d=Math.hypot(px-MERKEZ[0],py-MERKEZ[1]);
 if(!G3&&d<650){try{kur3();}catch(e){console.warn(AD+' cepheleri',e);G3=null;}}
 else if(G3&&d>900)sok3();
 if(G3){G3.grup.visible=true;gece();}});
return{ad:AD,NI,pay:cfg.pay,CIZ,YOL,BINA,yakinNokta,get G3(){return G3;}};}

// ================================================================ caddeler
// cfg: k (zemin katmanı ve grup adı), gw (taş döşeme genişliği, m), yaya / sinif, duz, kat ([en az kat, eşik1, eşik2]: +0/+1/+2 kat),
//      baba (kaldırım babaları), pay (binaların eksenden en az uzaklığı, m; yolpayi.js), gorus (kuleye bakış noktaları),
//      dukkan (vitrin atlasının 8 hücresine yazılacak tabela adları), hucre (kullanılan hücreler), tente (oranı), teller, kalabalik
const GD=cadde({ad:'Galip Dede Caddesi',k:'GD',gw:6.4,yaya:true,kat:[4,0.22,0.68],gorus:[45,55,65],dukkan:DUKKAN_GD,hucre:[0,1,2,3,4,5,6,7],tente:0.28,teller:true,kalabalik:true});
// Büyük Hendek: kafeler, plakçı, hediyelikçi (atlasın pastane, plak ve hediyelik hücreleri; tabelalar uydurma)
// fotoğraflarda duvardan duvara ≈10 m: 6 m taş yol, iki yanda babalı 2 m kaldırım (OSM ekseni ortada değil, binalar eksene 0,5 m'ye kadar giriyor)
const BH=cadde({ad:'Büyük Hendek Caddesi',k:'BH',gw:6,yaya:false,sinif:5,duz:true,pay:5,kat:[5,0.25,0.7],baba:true,gorus:[20,70,120,170,220,270],
 dukkan:[['',''],['',''],['',''],['HENDEK KAHVESİ','TÜRK KAHVESİ · SALEP'],['',''],['KULE PLAK','TAŞ PLAK · KASET'],['GALATA HEDİYELİK','SEMAZEN · NAZARLIK'],['','']],
 hucre:[3,3,5,6,6],tente:0.4,teller:false,kalabalik:true});
if(GD)window.GALIPDEDE=GD;
if(BH)window.BUYUKHENDEK=BH;
window.KULECADDELERI=[GD,BH].filter(Boolean);
// başka caddeler de aynı yapıyı kullanır (istiklal.js)
window.CADDE=cfg=>{const C=cadde(cfg);if(C)window.KULECADDELERI.push(C);return C;};
})();
