'use strict';
/* Viyadükler ve üst geçitler: karada köprü olan araç yolları (OSM bridge=yes|viaduct, data.js'te yolun b bayrağı) ikinci katta durur.
   Haritaya özgü bir şey yok: her bölgedeki karada kalan köprü yolu (en az MIN_L m, suya değmeyen, adı "Köprüsü" olmayan) aynı kuralla kurulur.
   Denizdeki köprüler kopruler.js'te kalır.

   Katman: oyunda her nokta tek bir zemin yüksekliği taşır (hAt). Viyadüğün altından da yol geçtiği için (Mecidiyeköy'de Büyükdere Caddesi
   tam altından gider) güverte yalnız "üst katta" olanlar için vardır: index.html'deki genel KAT değişkeni 1 iken hAt() güverteyi verir,
   0 iken zemini. Her araç kendi katını taşır (c.kat); index.html araç döngülerinde KAT'ı o aracınkine çevirir, yayalar hep zemindedir.
   · Trafik: yol grafiğinin viyadük üstündeki kenarları (V.kenar) üst kattır; AI aracın katı bulunduğu kenardan gelir.
   · Oyuncu, polis ve serbest araçlar: viyadüğün alçak ucundan (rampa başı, zeminden en çok 0,9 m yukarıda) yol yönünde girince üst kata geçer,
     öteki uçtan inince zemine döner. Güvertede kenara gelen araç korkuluğa çarpar (önceki konuma döner, yana hızı söner).
   3D: güverte (asfalt, şerit çizgileri), yanlar ve alt yüz, beton korkuluklar, zeminden güverteye ayaklar ve başlık kirişleri. */
(function(){
const H_UST=7.5,H_ALT=4.8,RAMPA=110,MIN_L=60,ADIM=2,KALIN=1.4,AYAK=30,INIS=0.9;
const V={yol:[],kenar:new Set(),hazir:false,kuruldu3:false};
const ss=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function segUzak(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;const t=clamp(((px-a[0])*dx+(py-a[1])*dy)/l2,0,1);return Math.hypot(px-a[0]-dx*t,py-a[1]-dy*t);}
// en yakın nokta: uzaklık ve o noktadaki yön (birim)
function yakin(px,py,pts){let d=1e9,tx=1,ty=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],e=segUzak(px,py,a,b);if(e<d){d=e;const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;tx=(b[0]-a[0])/l;ty=(b[1]-a[1])/l;}}return[d,tx,ty];}
const kara=(x,y)=>x<8||y<8||x>WX-8||y>WY-8||(mb(x,y)&8)!==0;

function kur(){if(V.hazir||typeof ROADS==='undefined'||!ROADS.length||!EDGES.length||!R3||!TOPO3)return;V.hazir=true;
 for(const r of ROADS){if(!r.b||r.x||r.c>7)continue;if(/Köprüsü$/.test(ROADNAMES[r.n]||''))continue;
  const P=mkPath(r.pts);if(P.len<MIN_L)continue;
  let su=false;for(let s=0;s<=P.len;s+=ADIM){const q=at(P,Math.min(s,P.len));if(!kara(q[0],q[1])){su=true;break;}}if(su)continue;
  const L=P.len,H=clamp(L*0.08,H_ALT,H_UST),RA=Math.min(RAMPA,L/2-6),g0=hAt0(r.pts[0][0],r.pts[0][1]),g1=hAt0(r.pts[r.pts.length-1][0],r.pts[r.pts.length-1][1]);
  const yuk=s=>{const g=g0+(g1-g0)*clamp(s/L,0,1);return g+H*ss(Math.min(s,L-s)/RA);};
  // eksen örnekleri (2 m): konum, yön, güverte yüksekliği
  const ek=[];for(let s=0;;s+=ADIM){const t=Math.min(s,L),q=at(P,t);ek.push({x:q[0],y:q[1],tx:q[2],ty:q[3],s:t,h:yuk(t)});if(t>=L)break;}
  const hw=RW[r.c]/2+0.4;
  // 1 m ızgara: koridorun içindeki her hücrede güverte yüksekliği (0: koridor dışı)
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of r.pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);}
  x0=Math.floor(x0-hw-2);y0=Math.floor(y0-hw-2);const gw=Math.ceil(x1+hw+2-x0),gh=Math.ceil(y1+hw+2-y0),g=new Float32Array(gw*gh);
  for(let i=1;i<ek.length;i++){const a=ek[i-1],b=ek[i];
   const i0=Math.max(0,Math.floor(Math.min(a.x,b.x)-hw-x0)),i1=Math.min(gw-1,Math.ceil(Math.max(a.x,b.x)+hw-x0)),j0=Math.max(0,Math.floor(Math.min(a.y,b.y)-hw-y0)),j1=Math.min(gh-1,Math.ceil(Math.max(a.y,b.y)+hw-y0));
   for(let j=j0;j<=j1;j++)for(let ii=i0;ii<=i1;ii++){const px=x0+ii+0.5,py=y0+j+0.5,dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy||1,t=clamp(((px-a.x)*dx+(py-a.y)*dy)/l2,0,1);
    if(Math.hypot(px-a.x-dx*t,py-a.y-dy*t)>hw)continue;const h=a.h+(b.h-a.h)*t,q=j*gw+ii;if(h>g[q])g[q]=h;}}
  V.yol.push({r,P,L,hw,ek,x0,y0,gw,gh,g,x1:x0+gw,y1:y0+gh,ad:ROADNAMES[r.n]||''});}
 // yol grafiğinin viyadük üstündeki kenarları: kenarın çeyrek, orta ve üç çeyrek noktaları viyadük ekseninde, yönü eksene paralel
 for(let i=0;i<EDGES.length;i++){const e=EDGES[i];if(e.P.len<4)continue;
  for(const v of V.yol){let ok=true;for(const f of[0.25,0.5,0.75]){const q=at(e.P,e.P.len*f);if(q[0]<v.x0||q[1]<v.y0||q[0]>v.x1||q[1]>v.y1){ok=false;break;}
    const[d,tx,ty]=yakin(q[0],q[1],v.r.pts);if(d>1.2||Math.abs(tx*q[2]+ty*q[3])<0.9){ok=false;break;}}
   if(ok){V.kenar.add(i);break;}}}
 VIYAH=guverteH;}

// güverte yüksekliği (koridor dışında 0)
function guverte(x,y){let h=0;for(const v of V.yol){if(x<v.x0||y<v.y0||x>=v.x1||y>=v.y1)continue;const k=v.g[((y-v.y0)|0)*v.gw+((x-v.x0)|0)];if(k>h)h=k;}return h;}
function guverteH(x,y,t){const v=guverte(x,y);return v>t?v:t;}
// alçak uçtan yol yönünde mi giriyor
function girisMi(x,y,a){const h=guverte(x,y);if(!h||h-hAt0(x,y)>INIS)return false;const fx=Math.cos(a),fy=Math.sin(a);
 for(const v of V.yol){if(x<v.x0||y<v.y0||x>=v.x1||y>=v.y1)continue;const[d,tx,ty]=yakin(x,y,v.r.pts);if(d<=v.hw&&Math.abs(fx*tx+fy*ty)>0.8)return true;}return false;}
// serbest hareket eden bir şeyin (araç ya da yaya) katı: o.x, o.y, o.a; o.kat; önceki geçerli konum o._vk
function katAdim(o,arac){const x=o.x,y=o.y;
 if(!(o.kat|0)){if(girisMi(x,y,o.a))o.kat=1;o._vk=null;return;}
 const h=guverte(x,y);
 if(h){o._vk=[x,y];return;}
 // koridordan çıktı: güverte zemine yakınsa iner, değilse korkuluğa çarpar
 const p=o._vk;if(!p){o.kat=0;return;}
 const hp=guverte(p[0],p[1]);if(!hp||hp-hAt0(p[0],p[1])<=INIS+0.4){o.kat=0;o._vk=null;return;}
 o.x=p[0];o.y=p[1];if(arac){const sp=Math.hypot(o.vx||0,o.vy||0);if(sp>7&&typeof damage==='function')damage(o,(sp-7)*1.2,0,0);
  // eksene paralel hız kalır, yana hız söner
  let tx=Math.cos(o.a),ty=Math.sin(o.a);for(const v of V.yol){if(p[0]<v.x0||p[1]<v.y0||p[0]>=v.x1||p[1]>=v.y1)continue;const k=yakin(p[0],p[1],v.r.pts);if(k[0]<=v.hw+0.5){tx=k[1];ty=k[2];break;}}
  const vp=(o.vx||0)*tx+(o.vy||0)*ty;o.vx=tx*vp*0.85;o.vy=ty*vp*0.85;}}

function adim(){if(!V.hazir){kur();return;}if(!V.yol.length)return;
 const pc=player.car;
 for(const c of cars){if(c.ai&&c!==pc){c.kat=V.kenar.has(c.ai.e)?1:0;continue;}if(c===pc||c.cop||c.vx||c.vy)katAdim(c,true);}
 if(pc)player.kat=pc.kat|0;else katAdim(player,false);
 KAT=player.kat|0;}

// ---------------------------------------------------------------- 3D
const dokular={};
function doku(serit){if(dokular[serit])return dokular[serit];const cv=document.createElement('canvas');cv.width=256;cv.height=512;const x=cv.getContext('2d');
 x.fillStyle='#55585c';x.fillRect(0,0,256,512);for(let i=0;i<5000;i++){const v=70+Math.random()*30|0;x.fillStyle=`rgba(${v},${v},${v+3},0.35)`;x.fillRect(Math.random()*256,Math.random()*512,2,2);}
 x.fillStyle='#e8e8e2';x.fillRect(8,0,5,512);x.fillRect(243,0,5,512);
 for(let k=1;k<serit;k++){const px=8+(240*k/serit)|0;for(let y=0;y<512;y+=128)x.fillRect(px-2,y,4,64);}
 const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=R3.maxAniso||4;return dokular[serit]=t;}
function kur3(sc){V.kuruldu3=true;if(!V.yol.length)return;
 const beton=new THREE.MeshLambertMaterial({color:0xa9a59c}),koyu=new THREE.MeshLambertMaterial({color:0x8c887f,side:THREE.DoubleSide});
 const yan=[],kor=[],ayak=[],grup=new Map();
 for(const v of V.yol){const serit=Math.max(1,Math.round(v.hw*2/3.4));if(!grup.has(serit))grup.set(serit,{P:[],UV:[]});const G=grup.get(serit),hw=v.hw;
  let onc=null;
  for(const e of v.ek){const nx=-e.ty,ny=e.tx,l=[e.x+nx*hw,e.y+ny*hw],r=[e.x-nx*hw,e.y-ny*hw],cur={l,r,h:e.h,s:e.s,g:hAt0(e.x,e.y)};
   if(onc){const a=onc,b=cur,va=a.s/16,vb=b.s/16;
    G.P.push(a.l[0],a.h,a.l[1],b.r[0],b.h,b.r[1],a.r[0],a.h,a.r[1], a.l[0],a.h,a.l[1],b.l[0],b.h,b.l[1],b.r[0],b.h,b.r[1]);
    G.UV.push(0,va,1,vb,1,va, 0,va,0,vb,1,vb);
    const ust=Math.max(a.h-a.g,b.h-b.g)>0.3;
    if(ust){for(const k of['l','r']){const p=a[k],q=b[k];yan.push(p[0],a.h,p[1],p[0],a.h-KALIN,p[1],q[0],b.h,q[1], q[0],b.h,q[1],p[0],a.h-KALIN,p[1],q[0],b.h-KALIN,q[1]);}
     yan.push(a.l[0],a.h-KALIN,a.l[1],a.r[0],a.h-KALIN,a.r[1],b.r[0],b.h-KALIN,b.r[1], a.l[0],a.h-KALIN,a.l[1],b.r[0],b.h-KALIN,b.r[1],b.l[0],b.h-KALIN,b.l[1]);}
    if(Math.min(a.h-a.g,b.h-b.g)>0.8)for(const k of['l','r'])kor.push([a[k],b[k],a.h,b.h,k==='l'?1:-1,e.tx,e.ty]);}
   onc=cur;}
  // ayaklar: güverte zeminden 3 m'den yüksekse AYAK m'de bir, eksende (iki şeritlik yolda tek, geniş yolda iki)
  for(let s=AYAK/2;s<v.L;s+=AYAK){const e=v.ek[Math.min(v.ek.length-1,Math.round(s/ADIM))],g=hAt0(e.x,e.y);if(e.h-g<3)continue;
   const nx=-e.ty,ny=e.tx,n=v.hw>6?2:1;for(let k=0;k<n;k++){const o=n===1?0:(k?1:-1)*v.hw*0.45;ayak.push([e.x+nx*o,e.y+ny*o,g-0.5,e.h-KALIN,Math.atan2(e.ty,e.tx),v.hw]);}}}
 for(const[serit,G]of grup){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(G.P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(G.UV,2));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:doku(serit)}));m.receiveShadow=true;m.castShadow=true;sc.add(m);}
 if(yan.length){const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(yan,3));g2.computeVertexNormals();const m2=new THREE.Mesh(g2,koyu);m2.castShadow=true;sc.add(m2);}
 const B=R3.G.box,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=new THREE.Vector3(),Tv=new THREE.Vector3(),E=new THREE.Euler();
 // beton korkuluk (New Jersey bariyeri gibi): 0,9 m yüksek, 0,45 m kalın, güverte kenarının 0,25 m içinde
 const ki=new THREE.InstancedMesh(B,beton,Math.max(1,kor.length));ki.count=kor.length;
 kor.forEach(([a,b,ha,hb,sn,tx,ty],i)=>{const nx=-ty*sn,ny=tx*sn,ax=a[0]-nx*0.25,ay=a[1]-ny*0.25,bx=b[0]-nx*0.25,by=b[1]-ny*0.25,l=Math.hypot(bx-ax,by-ay);
  E.set(0,-Math.atan2(by-ay,bx-ax),Math.atan2(hb-ha,l),'YXZ');Q.setFromEuler(E);M.compose(Tv.set((ax+bx)/2,(ha+hb)/2+0.45,(ay+by)/2),Q,Sv.set(l+0.06,0.9,0.45));ki.setMatrixAt(i,M);});
 ornekKure(ki);ki.castShadow=true;sc.add(ki);
 // ayak + başlık kirişi
 const ai=new THREE.InstancedMesh(B,beton,Math.max(1,ayak.length*2));ai.count=ayak.length*2;
 ayak.forEach(([x,y,z0,z1,an,hw],i)=>{Q.setFromEuler(E.set(0,-an,0));M.compose(Tv.set(x,(z0+z1)/2,y),Q,Sv.set(1.4,z1-z0,1.9));ai.setMatrixAt(i*2,M);
  M.compose(Tv.set(x,z1-0.45,y),Q,Sv.set(1.8,0.9,Math.min(hw*1.6,hw>6?6:hw*1.7)));ai.setMatrixAt(i*2+1,M);});
 ornekKure(ai);ai.castShadow=true;sc.add(ai);}

if(typeof HOOK!=='undefined'){
 HOOK.tick.push(adim);
 HOOK.sync3.push(sc=>{if(V.hazir&&!V.kuruldu3)kur3(sc);});}
window.VIYADUK={V,guverte,girisMi,katAdim};
})();
