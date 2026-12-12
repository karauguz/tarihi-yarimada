'use strict';
// =============================================================== asfaltın yaşı: teker izi, oluk kiri, yama, çatlak, rögar
// Zemin döşemesinin tuvalinde (buildGround, metre başına zeminPx piksel) asfalt tek düze bir griydi; zemin.js onun üstüne
// 5 m'de bir tekrarlanan asfalt dokusunu bindiriyor. Gerçek şehir asfaltını okutan şey büyük ölçekteki izler:
//  · teker izi: her şeritte iki koyu, cilalı bant (şerit ortasından ±0,85 m), kenarı bulanık
//  · oluk: bordürün dibinde, asfaltın kenarında 0,55 m'lik kir bandı
//  · yama ve kazı izi: kazılıp yeniden dökülmüş dikdörtgenler (yenisi koyu, eskisi soluk), kenarında zift derzi; yolu enine
//    kesen altyapı kazısı
//  · çatlak ve rögar kapağı
// Bantlar yolun sınıf yolundan (TILES'taki road* Path2D) çizilir: genişliği 2o+b olan çizgiden 2o−b'lik çizgi silinince
// eksenden ±o uzakta b genişliğinde iki bant kalır. Bantlar yarım çözünürlüklü bir tuvalde toplanıp 35 cm'lik bulanıklıkla
// tek seferde bindirilir (çarpma: yalnız koyulaştırır). Yama, çatlak ve rögar yol başına sabit tohumla: her döşeme aynı yolu aynı yerde boyar, sınırda kopukluk yok.
// Kalite: DÜŞÜK'te yok (telefonda tuval çizimi işlemcide); ORTA ve YÜKSEK'te var. Döşeme başına süre BOYA.sure'de.
(()=>{
let tmp=null,YT=null;
const aracYolu=r=>!r.x&&!r.b&&r.c<9;
function dizin(){if(YT)return YT;YT=new Map();
 ROADS.forEach((r,id)=>{if(!aracYolu(r))return;const b=bbox(r.pts),m=RW[r.c]/2+1;
  for(let j=Math.floor((b[1]-m)/TS);j<=Math.floor((b[3]+m)/TS);j++)for(let i=Math.floor((b[0]-m)/TS);i<=Math.floor((b[2]+m)/TS);i++){
   const k=j*4096+i;(YT.get(k)||YT.set(k,[]).get(k)).push(id);}});return YT;}
function tohum(n){let s=(n|0)^0x5bd1e995;return()=>{s=Math.imul(s^(s>>>15),0x2c1b3c6d);s^=s+Math.imul(s^(s>>>7),61|s);return((s^(s>>>14))>>>0)/4294967296;};}

// bir yol sınıfının bantları: [eksenden uzaklık, genişlik, renk]; dıştan içe çizilir (silme içini temizler).
// Şerit düzeni yolcizgi.js'in ayırıcılarıyla aynı: geniş yollar (≥10 m) çoğunlukla tek yönlü, tek sayıda şerit, eksene simetrik;
// 7-8 m'lik yol çift yönlü iki şerit; daha dar sokakta tek şerit ortada. Her şeritte iki teker izi (şerit ortasından ±0,85 m).
function bantlar(w){const h=w/2,B=[[h-0.3,0.55,'rgba(26,22,18,0.55)']],ic=w-1.075,merkez=[];   // oluk
 if(w>=10){let nl=Math.round(ic/3.4);if(nl%2===0)nl--;const lw=ic/nl;for(let k=0;k<=(nl-1)/2;k++)merkez.push(k*lw);}
 else if(w>=7)merkez.push(ic/4);else merkez.push(0);
 const iz=new Set();for(const c of merkez)for(const o of[c+0.85,Math.abs(c-0.85)])iz.add(+o.toFixed(2));
 for(const o of iz)B.push([o,0.7,'rgba(10,10,12,0.38)']);
 return B.sort((a,b)=>b[0]-a[0]);}

function boya(m,i,j){const p=window.KALITE&&KALITE.p;if(p&&p.ad==='DÜŞÜK')return;
 const tex=m.material.map,c=tex&&tex.image;if(!c||!c.getContext)return;const t0=performance.now();
 const x=c.getContext('2d'),GPX=c.width/TS,t=TILES[j*TW+i],x0=i*TS,y0=j*TS;
 // ---- bantlar
 const S=c.width>>1;if(!tmp||tmp.width!==S){tmp=document.createElement('canvas');tmp.width=tmp.height=S;}
 const y=tmp.getContext('2d');y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='source-over';y.clearRect(0,0,S,S);
 y.setTransform(GPX/2,0,0,GPX/2,-x0*GPX/2,-y0*GPX/2);y.lineCap='butt';y.lineJoin='round';let var_=false;
 for(const key in t){if(!key.startsWith('road'))continue;const w=parseFloat(key.slice(4));if(!(w>0))continue;const P=t[key];var_=true;
  for(const[o,b,renk]of bantlar(w)){y.globalCompositeOperation='source-over';y.strokeStyle=renk;y.lineWidth=2*o+b;y.stroke(P);
   if(2*o-b>0.05){y.globalCompositeOperation='destination-out';y.strokeStyle='#000';y.lineWidth=2*o-b;y.stroke(P);}}}
 if(var_){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='multiply';x.globalAlpha=0.75;x.filter='blur('+(GPX*0.35).toFixed(1)+'px)';x.drawImage(tmp,0,0,c.width,c.height);x.restore();}
 // ---- yama, kazı, çatlak, rögar
 const L=dizin().get(j*4096+i);
 if(L){x.save();x.setTransform(GPX,0,0,GPX,-x0*GPX,-y0*GPX);
  const icinde=(px,py)=>px>x0-8&&px<x0+TS+8&&py>y0-8&&py<y0+TS+8;
  for(const id of L){const r=ROADS[id],w=RW[r.c],P=mkPath(r.pts),R=tohum(id*31+7);
   for(let s=R()*40;s<P.len;s+=22+R()*55){const q=at(P,s),tx=q[2],ty=q[3],nx=-ty,ny=tx,tur=R(),a=R(),b=R(),e=R(),f=R();
    if(!icinde(q[0],q[1]))continue;
    x.save();
    if(tur<0.42){   // yama: yol boyunca dikdörtgen, şeritten taşmaz
     const W=Math.min(w-1.2,1+a*2.4),Lg=1.4+b*4.5,o=(e-0.5)*Math.max(0,w-1.2-W);
     x.setTransform(GPX*tx,GPX*ty,GPX*nx,GPX*ny,(q[0]+nx*o-x0)*GPX,(q[1]+ny*o-y0)*GPX);
     x.fillStyle=f<0.6?'rgba(14,14,16,0.2)':'rgba(170,168,160,0.10)';x.fillRect(-Lg/2,-W/2,Lg,W);
     x.strokeStyle='rgba(8,8,8,0.5)';x.lineWidth=0.12;x.strokeRect(-Lg/2,-W/2,Lg,W);}
    else if(tur<0.5){   // altyapı kazısı: yolu enine kesen şerit
     x.setTransform(GPX*tx,GPX*ty,GPX*nx,GPX*ny,(q[0]-x0)*GPX,(q[1]-y0)*GPX);const W=w-0.7,Lg=0.7+a*0.6;
     x.fillStyle='rgba(16,16,18,0.24)';x.fillRect(-Lg/2,-W/2,Lg,W);x.strokeStyle='rgba(8,8,8,0.45)';x.lineWidth=0.1;x.strokeRect(-Lg/2,-W/2,Lg,W);}
    else if(tur<0.85){   // çatlak: çoğunlukla yol boyunca kıvrılan ince çizgi, ucunda dallanma
     x.setTransform(GPX,0,0,GPX,-x0*GPX,-y0*GPX);let o=(a-0.5)*(w-1),px=q[0]+nx*o,py=q[1]+ny*o,dx=tx,dy=ty,n=6+(b*16|0);
     x.strokeStyle='rgba(6,6,6,0.55)';x.lineWidth=0.09;x.lineCap='round';x.beginPath();x.moveTo(px,py);
     for(let k=0;k<n;k++){const d=(R()-0.5)*0.9;const cs=Math.cos(d),sn=Math.sin(d),ndx=dx*cs-dy*sn,ndy=dx*sn+dy*cs;dx=ndx;dy=ndy;
      // eksenden fazla sapmasın
      const yan=(px-q[0])*nx+(py-q[1])*ny;if(Math.abs(yan)>w/2-0.6){dx=tx;dy=ty;}
      px+=dx*0.5;py+=dy*0.5;x.lineTo(px,py);
      if(R()<0.12){x.moveTo(px,py);x.lineTo(px+(nx*(R()-0.5)+dx*0.3)*1.2,py+(ny*(R()-0.5)+dy*0.3)*1.2);x.moveTo(px,py);}}
     x.stroke();}
    else{   // rögar kapağı: şerit ortasında
     x.setTransform(GPX,0,0,GPX,-x0*GPX,-y0*GPX);const o=(a<0.5?-1:1)*Math.min(w/4,1.7),px=q[0]+nx*o,py=q[1]+ny*o;
     x.fillStyle='rgba(38,36,34,0.9)';x.beginPath();x.arc(px,py,0.36,0,TAU);x.fill();
     x.strokeStyle='rgba(120,116,108,0.8)';x.lineWidth=0.07;x.beginPath();x.arc(px,py,0.3,0,TAU);x.stroke();
     x.strokeStyle='rgba(20,20,20,0.9)';x.lineWidth=0.05;x.beginPath();x.arc(px,py,0.4,0,TAU);x.stroke();}
    x.restore();}}
  x.restore();}
 tex.needsUpdate=true;B.sure=Math.max(B.sure,performance.now()-t0);B.n++;}

const eski=window.buildGround;
window.buildGround=function(i,j){const m=eski(i,j);if(m)try{boya(m,i,j);}catch(e){console.warn('asfalt',e);}return m;};
const B=window.ASFALT={boya,sure:0,n:0};
})();
