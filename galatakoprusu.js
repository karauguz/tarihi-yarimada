'use strict';
/* Galata Köprüsü (1994): uydu görüntüsü (Esri World Imagery) ve Commons fotoğraflarına bakılarak kuruldu.
   Ölçüler: 490 m boy, 42 m genişlik, ortada 80 m'lik açılır (baskül) açıklık; uyduda açıklığın iki ucunda,
   güvertenin iki yanında sivri burunlu ayak platformları üstünde dört kule (eksen boyunca ≈100 m, karşılıklı ≈50 m).
   Üst kat: ortada tramvay (iki hat, katener direkleri), iki yanda ikişer şerit, geniş kaldırımlar, açık mavi-gri
   Osmanlı geçmeli korkuluk, kollu sokak lambaları, korkuluk boyunca oltacılar.
   Alt kat: iki yanda balık lokantaları ve kafeler (cam cepheler, ışıklı tabelalar; Higgsfield atlası
   assets/kopru/lokanta.jpg, tabela adları uydurma), dışta açık mavi boru korkuluklu gezinti yolu, masalar,
   saçak boyunca ampuller, gece tavanı aydınlatan mor-pembe ışık.
   Güverte suyun 8,6 m üstünde (fotoğraflarda ≈8 m; vapur rotaları Galata'nın altından geçmiyor).
   Yükseklik, yürünür alan ve ayaklar kopruler.js'in kümesi üzerinden kurulur (KOPRU.K.ozel). */
(function(){
if(!window.KOPRU||typeof THREE==='undefined')return;
const AD='Galata Köprüsü',HW=21,H=8.6,TAB=1.7;            // yarı genişlik, güverte kotu, güverte kalınlığı
const MERKEZ=[41.020028,28.973179];                         // uydu: açılır açıklığın ortası
const BAS=40,KS=50,KD=25.5;                                 // kanatlar ±40 m; kuleler s=±50, d=±25,5
const LZ=1.4,LH=5.2,LD=8.5,LF=15,UW=4.6;                    // alt kat: zemin kotu, cephe yüksekliği, arka duvar, cephe, dükkân genişliği
const G={c:null,O:[0,0],ax:1,ay:0,s0:-220,s1:220,L0:58,L1:150,grup:null};
const hs=(a,b,k)=>{let h=Math.imul((a*73.13|0)^Math.imul(b*91.7|0,0x27d4eb2d)^(k*0x9e3779b1|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return((h^h>>>16)>>>0)/4294967296;};
// yerel çerçeve: s eksen boyunca (Karaköy +), d yana (doğu, Boğaz tarafı +)
const w=(s,d)=>[G.O[0]+G.ax*s-G.ay*d,G.O[1]+G.ay*s+G.ax*d];
const yerel=(x,y)=>{const dx=x-G.O[0],dy=y-G.O[1];return[dx*G.ax+dy*G.ay,-dx*G.ay+dy*G.ax];};
const hS=s=>G.c.yuk(w(s,0));
const egim=(s,L)=>Math.atan2(hS(s+L/2)-hS(s-L/2),L);

// ---------------------------------------------------------------- yükseklik, yürünür alan, ayaklar
function hazir(c){G.c=c;G.ax=c.ax;G.ay=c.ay;G.O=P(MERKEZ[0],MERKEZ[1]);
 let s0=1e9,s1=-1e9;for(const k of c.kos)if(k.ana)for(const p of[k.pts[0],k.pts[k.pts.length-1]]){const s=yerel(p[0],p[1])[0];s0=Math.min(s0,s);s1=Math.max(s1,s);}
 G.s0=s0;G.s1=s1;
 // alt kat: güvertenin altı lokanta + tabela sığacak kadar yüksekse
 const yeter=s=>hS(s)-TAB>=LZ+LH+0.2;let L1=G.L0;while(L1<Math.min(-s0,s1)-5&&yeter(L1+1)&&yeter(-L1-1))L1+=1;
 G.L1=G.L0+Math.floor((L1-G.L0)/UW)*UW;
 const su=(x,y)=>(mb(x,y)&8)===0,ic=(s,d)=>Math.abs(d)<=HW&&s>=s0-1&&s<=s1+1;
 // güverte ızgarası: 42 m'lik dikdörtgen; dışarıda kalan (OSM'deki alt kat yaya yolları) suya döner
 for(let j=0;j<c.gh;j++)for(let i=0;i<c.gw;i++){const x=c.x0+i+0.5,y=c.y0+j+0.5;if(!su(x,y))continue;const[s,d]=yerel(x,y);
  c.g[j*c.gw+i]=ic(s,d)?Math.max(0.01,c.yuk([x,y])):0;}
 // maske: güverte yürünür, dışı değil (2 m hücre)
 const i0=Math.max(0,Math.floor(c.x0*MR)),i1=Math.min(MW-1,Math.ceil(c.x1*MR)),j0=Math.max(0,Math.floor(c.y0*MR)),j1=Math.min(MH-1,Math.ceil(c.y1*MR));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=(i+0.5)/MR,y=(j+0.5)/MR,q=j*MW+i;if(MASK[q]&8)continue;const[s,d]=yerel(x,y);
  if(s<s0-2||s>s1+2)continue;if(ic(s,d))MASK[q]|=1;else MASK[q]&=~3;}
 // ayaklar: genel silindirler kalkar; yerine sütun sıraları, açılır kısmın karşı ağırlık ayakları, kule platformları, alt kat kaidesi
 const K=KOPRU.K;K.ayaklar=K.ayaklar.filter(q=>{const[s,d]=yerel(q[0],q[1]);return !(s>s0-10&&s<s1+10&&Math.abs(d)<HW+15);});
 const ayak=(s,d,r)=>{const[x,y]=w(s,d);K.ayaklar.push([x,y,r,hS(s),1]);};
 G.sira=[];for(const sg of[-1,1])for(let s=BAS+24;sg>0?s<s1-8:s<-s0-8;s+=26){const ss=sg*s;if(hS(ss)<3)break;G.sira.push(ss);
  const alt=Math.abs(ss)<=G.L1;for(const d of alt?[-6,0,6]:[-17,-6,0,6,17])ayak(ss,d,1.1);}
 for(const sg of[-1,1]){for(const s of[BAS+2,BAS+8,KS+5])for(let d=-HW+2;d<=HW-2;d+=5)ayak(sg*s,d,3.2);for(const dd of[-1,1])ayak(sg*KS,dd*(KD+3),6);
  for(let s=G.L0;s<=G.L1;s+=5)for(const d of[11.6,17.9])for(const dd of[-1,1])ayak(sg*s,dd*d,3.4);}
 G.hazir=true;}

// ---------------------------------------------------------------- yapı kurucu (köşe renkli tek mesh)
function Yapi(){const P_=[],N=[],C=[];
 const ekle=(g,m,col)=>{const q=g.index?g.toNonIndexed():g;if(m)q.applyMatrix4(m);if(!q.attributes.normal)q.computeVertexNormals();const p=q.attributes.position.array,n=q.attributes.normal.array;
  for(let i=0;i<p.length;i++){P_.push(p[i]);N.push(n[i]);}for(let i=0;i<p.length/3;i++)C.push(col[0],col[1],col[2]);if(q!==g)q.dispose();g.dispose();};
 const M=(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz));
 const c3=c=>c.map(v=>v>1?v/255:v),A=new THREE.Vector3(),B=new THREE.Vector3(),Y_=new THREE.Vector3(0,1,0);
 const o={
  kutu(x,y,z,w_,h,d,col,ry=0,rx=0,rz=0){ekle(new THREE.BoxGeometry(w_,h,d),M(x,y,z,ry,rx,rz),c3(col));},
  sil(x,y,z,r0,r1,h,col,n=10){ekle(new THREE.CylinderGeometry(r1,r0,h,n),M(x,y,z),c3(col));},
  kure(x,y,z,r,col,n=8){ekle(new THREE.SphereGeometry(r,n,Math.max(4,n*0.6|0)),M(x,y,z),c3(col));},
  piramit(x,y,z,r,h,col){ekle(new THREE.ConeGeometry(r,h,4),M(x,y,z,Math.PI/4),c3(col));},
  cubuk(a,b,r,col,n=5){A.set(a[0],a[1],a[2]);B.set(b[0],b[1],b[2]);const L=A.distanceTo(B);if(L<1e-3)return;const g=new THREE.CylinderGeometry(r,r,L,n);
   const m=new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5),new THREE.Quaternion().setFromUnitVectors(Y_,B.clone().sub(A).normalize()),new THREE.Vector3(1,1,1));ekle(g,m,c3(col));},
  dort(a,b,c,d,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));g.computeVertexNormals();ekle(g,null,c3(col));},
  prizma(pts,y0,y1,col,ust){const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])));const g=new THREE.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false});
   // şekil (s, −d) düzleminde, z boyunca uzar; taban: x→s, y→−d, z→yukarı (aynalamasız, normaller doğru kalır)
   const B_=()=>new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,-1),new THREE.Vector3(0,1,0));ekle(g,B_().setPosition(0,y0,0),c3(col));
   if(ust)ekle(new THREE.ShapeGeometry(sh),B_().setPosition(0,y1+0.01,0),c3(ust));},
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;},
  get bos(){return !P_.length;}};
 return o;}
const LAM=(o={})=>new THREE.MeshLambertMaterial(Object.assign({vertexColors:true},o));
function tuval(w_,h,f){const c=document.createElement('canvas');c.width=w_;c.height=h;const x=c.getContext('2d');f(x,w_,h);const t=new THREE.CanvasTexture(c);t.anisotropy=R3.maxAniso||4;return t;}

// ---------------------------------------------------------------- dokular
// güverte kesiti: u = d (−21…21), v = 12 m'lik tekrar
const KES={tram:4.2,serit:13.8,kald:14.2};
function guverteDokusu(){const t=tuval(512,128,(x,W,Hh)=>{const px=d=>(d+HW)/(2*HW)*W,py=s=>s/12*Hh;
 const bant=(d0,d1,col)=>{x.fillStyle=col;x.fillRect(px(d0),0,px(d1)-px(d0),Hh);};
 bant(-HW,HW,'#5a5c5e');
 // asfalt: kumlama
 for(let i=0;i<5200;i++){const g=70+Math.random()*30|0;x.fillStyle=`rgba(${g},${g},${g+2},0.35)`;x.fillRect(Math.random()*W,Math.random()*Hh,1.4,1.4);}
 // tramvay yolu: beton plak, raylar (tramvayın gittiği hat d≈−2,6; karşı hat +2,0)
 bant(-KES.tram,KES.tram,'#8d8a83');for(let s=0;s<12;s+=3){x.fillStyle='rgba(60,58,54,0.5)';x.fillRect(px(-KES.tram),py(s),px(KES.tram)-px(-KES.tram),1);}
 for(const m of[-2.6,2.0])for(const r of[-0.72,0.72]){x.fillStyle='#4c4d50';x.fillRect(px(m+r)-2.5,0,5,Hh);x.fillStyle='#b9bcc0';x.fillRect(px(m+r)-1,0,1.6,Hh);}
 // orta refüj bordürleri
 for(const sg of[-1,1]){bant(sg>0?KES.tram:-KES.tram-0.45,sg>0?KES.tram+0.45:-KES.tram,'#b8b4aa');
  // şerit çizgileri: kenar düz, arası kesik
  x.fillStyle='#e8e6dc';const k0=sg*(KES.tram+0.75),k1=sg*(KES.serit-0.35);x.fillRect(px(k0)-1.2,0,2.4,Hh);x.fillRect(px(k1)-1.2,0,2.4,Hh);
  x.fillRect(px(sg*9.2)-1.2,py(0),2.4,py(3));
  // kaldırım: açık gri taş, 1 m'lik derzler
  bant(sg>0?KES.serit:-KES.kald,sg>0?KES.kald:-KES.serit,'#a6a199');
  bant(sg>0?KES.kald:-HW,sg>0?HW:-KES.kald,'#8b867c');
  x.strokeStyle='rgba(80,76,70,0.45)';x.lineWidth=1;const a=sg>0?KES.kald:-HW,b=sg>0?HW:-KES.kald;
  for(let d=a;d<=b+1e-6;d+=1){x.beginPath();x.moveTo(px(d),0);x.lineTo(px(d),Hh);x.stroke();}
  for(let s=0;s<12;s+=1){x.beginPath();x.moveTo(px(a),py(s));x.lineTo(px(b),py(s));x.stroke();}}});
 t.wrapS=THREE.ClampToEdgeWrapping;t.wrapT=THREE.RepeatWrapping;return t;}
// Osmanlı geçmeli korkuluk paneli: sekiz köşeli yıldızlar, beyaz (malzeme rengiyle boyanır), arası saydam
function kafesDokusu(){return tuval(256,112,(x,W,Hh)=>{x.clearRect(0,0,W,Hh);x.strokeStyle='#fff';x.lineCap='round';
 x.lineWidth=8;x.strokeRect(4,4,W-8,Hh-8);x.lineWidth=3.2;
 const nx=7,ny=3,dx=(W-16)/nx,dy=(Hh-16)/ny,r=Math.min(dx,dy)*0.46;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const cx=8+dx*(i+0.5),cy=8+dy*(j+0.5);
  for(const a0 of[0,Math.PI/4]){x.beginPath();for(let k=0;k<4;k++){const a=a0+k*Math.PI/2;x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}x.closePath();x.stroke();}
  x.beginPath();x.arc(cx,cy,r*0.34,0,Math.PI*2);x.stroke();
  if(i<nx-1){x.beginPath();x.moveTo(cx+r,cy);x.lineTo(cx+dx-r,cy);x.stroke();}
  if(j<ny-1){x.beginPath();x.moveTo(cx,cy+r);x.lineTo(cx,cy+dy-r);x.stroke();}}});}
function bayrakDokusu(){return tuval(240,160,(x,W,Hh)=>{x.fillStyle='#e30a17';x.fillRect(0,0,W,Hh);const g=Hh;
 x.fillStyle='#fff';x.beginPath();x.arc(g*0.5,g*0.5,g*0.25,0,Math.PI*2);x.fill();x.fillStyle='#e30a17';x.beginPath();x.arc(g*0.5625,g*0.5,g*0.2,0,Math.PI*2);x.fill();
 x.fillStyle='#fff';x.beginPath();const sx=g*0.8625,sy=g*0.5,R_=g*0.125;for(let k=0;k<10;k++){const a=k*Math.PI/5,r=k%2?R_*0.38:R_;x.lineTo(sx+Math.cos(a)*r,sy+Math.sin(a)*r);}x.closePath();x.fill();});}
// lokanta cepheleri: Higgsfield atlası (4×2 hücre) iki kez alt alta, her hücreye ayrı tabela adı
const ADLAR=[['KÖPRÜALTI BALIK','HAMSİ USTA','ÇAY · NARGİLE','LÜFER EVİ','İSKELE MEYHANE','KAYMAK TATLICI','FENER BALIK','KÖPRÜ BAR'],
 ['İSTAVRİT KÖŞKÜ','BALIK EKMEK','HALİÇ KAHVESİ','MEZGİT SOFRASI','RAKI · MEZE','DONDURMACI','LEVREK EVİ','GECE BAR']];
const RENKLER=['#f4d27a','#ffffff','#9fe3ff','#ff8f7a','#f4d27a','#ffc4dc','#b7f3a8','#f4d27a'];
function cepheDokusu(){const c=document.createElement('canvas');c.width=2048;c.height=2316;const x=c.getContext('2d');x.fillStyle='#2b2422';x.fillRect(0,0,c.width,c.height);
 const t=new THREE.CanvasTexture(c);t.anisotropy=R3.maxAniso||4;
 const img=new Image();img.onload=()=>{for(let k=0;k<2;k++){x.drawImage(img,0,k*1158,2048,1158);
  for(let i=0;i<8;i++){const cx=(i%4)*512,cy=k*1158+(i>>2)*579,b0=cx+0.035*512,b1=cx+0.965*512,y0=cy+0.04*579,y1=cy+0.235*579,ad=ADLAR[k][i];
   x.save();let f=60;x.font=`700 ${f}px Georgia, 'Times New Roman', serif`;while(x.measureText(ad).width>(b1-b0)*0.86&&f>24){f-=2;x.font=`700 ${f}px Georgia, 'Times New Roman', serif`;}
   x.textAlign='center';x.textBaseline='middle';x.shadowColor=RENKLER[i];x.shadowBlur=14;x.fillStyle=RENKLER[i];x.fillText(ad,(b0+b1)/2,(y0+y1)/2+2);x.shadowBlur=0;x.fillText(ad,(b0+b1)/2,(y0+y1)/2+2);x.restore();}}
  t.needsUpdate=true;};
 img.src='assets/kopru/lokanta.jpg';return t;}

// ---------------------------------------------------------------- 3D
function kur3(sc,c){if(!G.hazir)hazir(c);
 const grup=new THREE.Group();grup.name='galataKoprusu';grup.position.set(G.O[0],0,G.O[1]);grup.rotation.y=-Math.atan2(G.ay,G.ax);G.grup=grup;
 const Y=Yapi(),ISIK=Yapi(),CAM=Yapi(),s0=G.s0,s1=G.s1;
 const FAS=[150,176,180],ALT=[112,126,132],BETON=[160,158,150],BETON2=[132,132,126],KOR=[166,194,200],BEYAZ=[236,234,226],CAMR=[58,82,94],CINKO=[98,108,114];
 // 1) güverte üstü: dokulu şerit
 {const P_=[],U=[],I=[];let n=0;for(let s=s0;;s=Math.min(s1,s+2)){const h=hS(s)+0.02;P_.push(s,h,-HW,s,h,HW);U.push(0,s/12,1,s/12);if(n)I.push(2*n-2,2*n-1,2*n,2*n-1,2*n+1,2*n);n++;if(s>=s1)break;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:guverteDokusu()}));m.receiveShadow=true;grup.add(m);}
 // 2) güverte yanları (soluk çelik mavisi kutu kiriş), altı; kanat derzleri
 for(let s=s0;s<s1;s+=3){const a=s,b=Math.min(s1,s+3),ha=hS(a),hb=hS(b);
  for(const dd of[-1,1]){const d=dd*HW;Y.dort([a,ha+0.12,d],[b,hb+0.12,d],[b,hb-TAB,d],[a,ha-TAB,d],FAS);Y.dort([a,ha-TAB*0.55,d+dd*0.06],[b,hb-TAB*0.55,d+dd*0.06],[b,hb-TAB*0.62,d+dd*0.06],[a,ha-TAB*0.62,d+dd*0.06],[120,146,150]);}
  Y.dort([a,ha-TAB,-HW],[b,hb-TAB,-HW],[b,hb-TAB,HW],[a,ha-TAB,HW],ALT);}
 for(const s of[-BAS,0,BAS])Y.kutu(s,hS(s)+0.03,0,0.22,0.02,2*HW,[38,38,40]);
 // refüj ve kaldırım bordürleri
 for(let s=s0+1;s<s1-1;s+=4){const L=4,h=hS(s+2),e=egim(s+2,L);for(const d of[-KES.tram-0.22,KES.tram+0.22])Y.kutu(s+2,h+0.1,d,L,0.2,0.42,[190,186,176],0,0,e);
  for(const d of[-KES.serit-0.2,KES.serit+0.2])Y.kutu(s+2,h+0.08,d,L,0.16,0.4,[200,196,186],0,0,e);}
 // 3) korkuluk: geçmeli paneller (örnekli), dikmeler, küpeşte
 {const ARA=2.5,ks=[];for(const dd of[-1,1])for(let s=s0+1.4;s<s1-1.2;s+=ARA)ks.push([s,dd]);
  const pm=new THREE.MeshLambertMaterial({map:kafesDokusu(),color:0xb9d2d6,alphaTest:0.5,side:THREE.DoubleSide}),pi_=new THREE.InstancedMesh(new THREE.PlaneGeometry(ARA-0.14,0.86),pm,ks.length);
  const Mx=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
  ks.forEach(([s,dd],i)=>{const h=hS(s+ARA/2),e=egim(s+ARA/2,ARA);E.set(0,0,e,'YXZ');Q.setFromEuler(E);Mx.compose(V.set(s+ARA/2,h+0.62,dd*(HW-0.1)),Q,S1);pi_.setMatrixAt(i,Mx);
   Y.kutu(s,hS(s)+0.6,dd*(HW-0.1),0.16,1.2,0.16,KOR);Y.kutu(s+ARA/2,h+1.16,dd*(HW-0.1),ARA+0.02,0.1,0.2,KOR,0,0,e);Y.kutu(s+ARA/2,h+0.16,dd*(HW-0.1),ARA,0.12,0.12,KOR,0,0,e);});
  pi_.castShadow=true;grup.add(pi_);}
 // 4) sokak lambaları (yola uzanan kollu, iki başlıklı) ve tramvay katener direkleri
 G.lambalar=[];
 for(let s=s0+14;s<s1-10;s+=32){if(Math.abs(Math.abs(s)-KS)<8)continue;const h=hS(s);
  for(const dd of[-1,1]){const d=dd*(HW-0.55);Y.sil(s,h+4.6,d,0.17,0.11,9.2,[110,118,122],8);Y.sil(s,h+0.35,d,0.26,0.26,0.7,[96,104,108],8);
   Y.cubuk([s,h+8.6,d],[s,h+9.25,d-dd*1.0],0.06,[110,118,122]);Y.cubuk([s,h+9.25,d-dd*1.0],[s,h+9.2,d-dd*2.3],0.06,[110,118,122]);
   ISIK.kutu(s,h+9.1,d-dd*2.45,0.42,0.16,0.8,[240,236,220]);Y.kutu(s,h+9.22,d-dd*2.45,0.5,0.12,0.9,[90,96,100]);
   Y.cubuk([s,h+8.2,d],[s,h+8.6,d+dd*0.8],0.05,[110,118,122]);ISIK.kutu(s,h+8.52,d+dd*0.9,0.36,0.14,0.6,[240,236,220]);
   const[x,y]=w(s,d);if(window.DONATI)DONATI.cember(x,y,0.22);G.lambalar.push([x,y]);}}
 {let onceki=null;for(let s=s0+30;s<s1-20;s+=32){if(Math.abs(Math.abs(s)-KS)<8)continue;const h=hS(s);
  Y.sil(s,h+3.7,-0.3,0.16,0.12,7.4,[84,92,96],8);Y.kutu(s,h+6.5,-0.3,0.14,0.14,9.4,[84,92,96]);
  for(const d of[-2.6,2.0]){Y.kutu(s,h+6.25,d,0.1,0.5,0.1,[70,74,78]);if(onceki!=null)Y.cubuk([onceki,hS(onceki)+5.9,d],[s,h+5.9,d],0.018,[40,40,42],4);}
  const[x,y]=w(s,-0.3);if(window.DONATI)DONATI.cember(x,y,0.2);onceki=s;}}
 // 5) açılır kısım: karşı ağırlık ayakları ve dört kule
 const bayraklar=[],bm=new THREE.MeshLambertMaterial({map:bayrakDokusu(),side:THREE.DoubleSide});
 for(const sg of[-1,1]){const sm=sg*(BAS+(KS+8-BAS)/2),h=hS(sm);
  Y.kutu(sm,(h-TAB-1.2)/2,0,KS+8-BAS,h-TAB+1.2,2*HW-0.6,BETON2);
  for(const dd of[-1,1]){const ts=sg*KS,td=dd*KD,h0=hS(ts);
   // sivri burunlu platform (uydudaki gibi dışa bakan burun)
   const pts=[[-10,-4.6],[10,-4.6],[10,3],[0,10],[-10,3]].map(([a,b])=>[ts+a,td+dd*b]);
   Y.prizma(pts,-1,h0-0.45,BETON,[176,172,164]);
   // kule: beyaz gövde, iki şerit koyu cam, saçak, kurşun kaplı piramit çatı, bayrak direği
   const y0=h0-0.45,KH=11.2;Y.kutu(ts,y0+KH/2,td,8,KH,8,BEYAZ);
   for(const yy of[2.6,6.1,9.4]){CAM.kutu(ts,y0+yy,td,8.08,1.6,6.4,CAMR);CAM.kutu(ts,y0+yy,td,6.4,1.6,8.08,CAMR);}
   for(const a of[-1,1])for(const b of[-1,1])Y.kutu(ts+a*3.85,y0+KH/2,td+b*3.85,0.5,KH,0.5,[206,204,196]);
   Y.kutu(ts,y0+7.8,td,8.25,0.22,8.25,[214,212,204]);
   CAM.kutu(ts,y0+1.3,td-dd*4.02,2.0,2.4,0.08,CAMR);
   Y.kutu(ts,y0+KH+0.22,td,8.9,0.45,8.9,[214,212,204]);Y.kutu(ts,y0+4.4,td,8.25,0.22,8.25,[214,212,204]);Y.kutu(ts,y0+0.15,td,8.3,0.3,8.3,[150,150,146]);
   Y.piramit(ts,y0+KH+0.45+1.45,td,6.25,2.9,CINKO);Y.sil(ts,y0+KH+3.3,td,0.5,0.35,0.8,[200,200,196],8);
   const yt=y0+KH+3.7;Y.sil(ts,yt+2.2,td,0.07,0.05,4.4,[226,226,222],6);Y.kure(ts,yt+4.45,td,0.13,[212,180,80]);
   const bg=new THREE.PlaneGeometry(2.1,1.4,8,1);bg.translate(1.05,0,0);const b=new THREE.Mesh(bg,bm);b.position.set(ts,yt+3.6,td);b.rotation.y=dd*0.3;
   b.userData={p0:Float32Array.from(bg.attributes.position.array),f:hs(sg,dd,3)*6};grup.add(b);bayraklar.push(b);}}
 // 6) sabit açıklık ayakları: sütunlar ve başlık kirişi (alt kat olan yerde orta üç sütun)
 for(const s of G.sira){const h=hS(s),alt=Math.abs(s)<=G.L1;for(const d of alt?[-6,0,6]:[-17,-6,0,6,17])Y.sil(s,(h-TAB-1)/2,d,1.1,1.1,h-TAB+1,BETON2,12);
  Y.kutu(s,h-TAB-0.45,0,1.8,0.9,alt?2*LD:2*HW-1,BETON2);}
 // 7) alt kat: kaide, lokanta kütlesi, cepheler, gezinti yolu, masalar, boru korkuluk, saçak ampulleri
 const cephe=[],ampul=[];
 for(const sg of[-1,1])for(const dd of[-1,1]){const a=G.L0,b=G.L1,sm=sg*(a+b)/2,L=b-a,hm=hS(sm)-TAB;
  Y.kutu(sm,(LZ-1)/2,dd*(LD+HW+0.2)/2,L,LZ+1,HW+0.2-LD,BETON2);Y.kutu(sm,LZ+0.02,dd*(LF+HW)/2,L,0.04,HW-LF,[146,140,132]);
  Y.kutu(sm,(LZ+hm)/2,dd*(LD+LF)/2,L,hm-LZ,LF-LD-0.02,[78,62,56]);
  for(const s of[a,b])Y.kutu(sg*s,(LZ+hm)/2,dd*(LD+HW)/2,0.3,hm-LZ,HW-LD,[150,150,146]);
  // dükkânlar
  const n=Math.round(L/UW);for(let i=0;i<n;i++){const sa=sg*(a+i*UW),sb=sg*(a+(i+1)*UW);cephe.push([sa,sb,dd,(hs(i,sg*3+dd,11)*16)|0]);}
  // masalar: beyaz örtü, kırmızı sandalyeler
  for(let s=a+1.6;s<b-1;s+=2.3){if(hs(s|0,sg*5+dd,13)<0.18)continue;const ss=sg*s,d=dd*17.4;Y.kutu(ss,LZ+0.38,d,0.78,0.76,0.78,[238,236,230]);
   for(const k of[-1,1]){Y.kutu(ss,LZ+0.24,d+k*0.66,0.42,0.06,0.42,[150,28,38]);Y.kutu(ss,LZ+0.5,d+k*0.86,0.42,0.6,0.06,[150,28,38]);Y.kutu(ss,LZ+0.12,d+k*0.66,0.36,0.24,0.36,[60,40,36]);}}
  // boru korkuluk
  for(let s=a;s<=b+1e-6;s+=2)Y.sil(sg*s,LZ+0.53,dd*(HW-0.02),0.045,0.045,1.06,[118,178,206],6);
  for(const yy of[0.55,1.04])Y.kutu(sm,LZ+yy,dd*(HW-0.02),L,0.08,0.08,[118,178,206]);
  for(let s=a+0.6;s<b;s+=1.2)ampul.push([sg*s,hS(sg*s)-TAB-0.14,dd*(HW-0.3)]);}
 // cepheler: tek doku, gece içeriden yanar
 {const P_=[],U=[];for(const[sa,sb,dd,k]of cephe){const d=dd*(LF+0.02),u0=(k%4)/4,u1=u0+0.25,v1=1-((k>>2)&3)/4,v0=v1-0.25;
   // dışarıdan bakana soldan sağa okunsun
   const[l,r]=dd>0?(sa<sb?[sa,sb]:[sb,sa]):(sa<sb?[sb,sa]:[sa,sb]);
   P_.push(l,LZ,d,r,LZ,d,r,LZ+LH,d,l,LZ,d,r,LZ+LH,d,l,LZ+LH,d);U.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P_,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();
  const t=cepheDokusu();G.cepheM=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0,side:THREE.DoubleSide});grup.add(new THREE.Mesh(g,G.cepheM));}
 // saçak ampulleri ve gece tavan ışığı
 {const im=new THREE.InstancedMesh(new THREE.SphereGeometry(0.08,6,4),new THREE.MeshLambertMaterial({color:0xfff0c8,emissive:0xffd890,emissiveIntensity:0}),ampul.length),Mx=new THREE.Matrix4();
  ampul.forEach((p,i)=>{Mx.makeTranslation(p[0],p[1],p[2]);im.setMatrixAt(i,Mx);});grup.add(im);G.ampulM=im.material;
  const tv=Yapi();for(const sg of[-1,1])for(const dd of[-1,1])for(let s=G.L0;s<G.L1;s+=4){const a=sg*s,b=sg*Math.min(G.L1,s+4);tv.dort([a,hS(a)-TAB-0.03,dd*LF],[b,hS(b)-TAB-0.03,dd*LF],[b,hS(b)-TAB-0.03,dd*HW],[a,hS(a)-TAB-0.03,dd*HW],[1,1,1]);}
  G.tavanM=new THREE.MeshLambertMaterial({color:0x6e7c84,emissive:0xc04aa0,emissiveIntensity:0,side:THREE.DoubleSide});grup.add(new THREE.Mesh(tv.geo(),G.tavanM));}
 // 8) oltalar ve kovalar (oltacı yayalar sync3'te gelir)
 G.olta=[];const OLTA=typeof PLACES!=='undefined'&&PLACES.olta;const oy=OLTA?yerel(OLTA.x,OLTA.y):[1e9,0];
 for(const dd of[-1,1])for(let s=s0+60;s<s1-50;s+=7){if(hs(s|0,dd,17)<0.45||Math.abs(Math.abs(s)-KS)<12||Math.abs(s)<BAS+2)continue;if(Math.hypot(s-oy[0],dd*HW-oy[1])<6)continue;
  const h=hS(s),d=dd*(HW-0.75),uc=[s+0.3,h+3.1,dd*(HW+2.6)];Y.cubuk([s+0.05,h+0.9,dd*(HW-0.45)],uc,0.025,[40,40,44],4);Y.cubuk(uc,[s+0.3,0.2,dd*(HW+2.6)],0.006,[200,200,200],3);
  Y.sil(s-0.6,h+0.2,dd*(HW-0.9),0.18,0.2,0.4,hs(s|0,dd,19)<0.5?[40,110,190]:[230,230,226],8);G.olta.push([s,d,dd]);}
 const ana=new THREE.Mesh(Y.geo(),LAM({side:THREE.DoubleSide}));ana.castShadow=true;ana.receiveShadow=true;grup.add(ana);
 G.isikM=LAM({emissive:0xfff0c8,emissiveIntensity:0});grup.add(new THREE.Mesh(ISIK.geo(),G.isikM));
 G.camM=LAM({emissive:0xffc878,emissiveIntensity:0});grup.add(new THREE.Mesh(CAM.geo(),G.camM));
 G.bayrak=bayraklar;sc.add(grup);}

// ---------------------------------------------------------------- oltacılar, gece, bayraklar
const OLTACI=[];let saat=0,temiz=false;
// genel donatı (donati.js) köprüye OSM yollarına göre cadde lambası, büfe, durak koyar: köprünün kendi lambaları var, bunlar kalkar (çarpışmalarıyla)
function donatiTemizle(){if(temiz||!window.DONATI||!DONATI.say)return;temiz=true;const at_=new Set(['cadde','fener','bufe','durak','bank']),sil=[];
 for(const c of DONATI.IZG.values())for(let i=c.length-1;i>=0;i--){const p=c[i],[s,d]=yerel(p.x,p.y);if(at_.has(p.t)&&s>G.s0-4&&s<G.s1+4&&Math.abs(d)<HW+14){sil.push(p);c.splice(i,1);}}
 for(const p of sil){const i0=clamp((p.x/CGC)|0,0,CGW-1),j0=clamp((p.y/CGC)|0,0,CGH-1);for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){const L=CGRID[j*CGW+i];if(!L)continue;
  for(let k=L.length-1;k>=0;k--){const q=L[k];if((q.k===0&&Math.abs(q.x-p.x)<1e-6&&Math.abs(q.y-p.y)<1e-6)||(q.k===1&&Math.abs(q.cx-p.x)<1e-6&&Math.abs(q.cy-p.y)<1e-6))L.splice(k,1);}}}
 if(sil.length)DONATI.yeniden();G.donatiSil=sil.length;}
function oltacilar(){if(OLTACI.length||!G.olta||typeof mkPed!=='function')return;
 for(const[s,d,dd]of G.olta){const[x,y]=w(s,d),a=Math.atan2(G.ax*dd,-G.ay*dd);try{const q=mkPed(x,y);q.keep=true;q.v=0;q.t=1e9;q.a=a;q.oltaci=1;OLTACI.push(q);}catch(e){}}}
if(typeof HOOK!=='undefined'){
 KOPRU.K.ozel[AD]={H,RAMPA:70,hazir,kur3};
 HOOK.tick.push(()=>{for(const q of OLTACI){if(q.down||q.dead||q.flee)continue;q.v=0;q.t=1e9;}});
 HOOK.sync3.push(()=>{if(!G.grup)return;const pc=player.car,px=pc?pc.x:player.x,py=pc?pc.y:player.y,uz=Math.hypot(px-G.O[0],py-G.O[1]);
  G.grup.visible=!(typeof V3==='function'&&!V3())&&uz<2200;if(!G.grup.visible)return;
  donatiTemizle();if(uz<500)oltacilar();
  const dk=typeof DARK==='number'?DARK:0;G.isikM.emissiveIntensity=dk>0.3?1.3:0;G.camM.emissiveIntensity=dk*0.75;G.cepheM.emissiveIntensity=0.06+dk*0.62;
  G.ampulM.emissiveIntensity=dk>0.3?1.6:0;G.tavanM.emissiveIntensity=dk*0.32;
  saat+=0.033;if(uz<450)for(const m of G.bayrak){const p=m.geometry.attributes.position,a=p.array,b=m.userData.p0;for(let i=0;i<a.length;i+=3){const x=b[i];a[i+2]=Math.sin(saat*4+m.userData.f+x*2.2)*0.14*x;a[i+1]=b[i+1]-x*x*0.03;}p.needsUpdate=true;}});}
window.GALATA_KOPRUSU={G,w,yerel,hS};
})();
