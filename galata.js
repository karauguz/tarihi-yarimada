// Galata Kulesi: haritadaki basit silindir yerine ayrıntılı model. Gerçek ölçülere yakın: dış çap ≈16,5 m, külahın ucuna 63,5 m,
// alemle ≈67 m. Aşağıdan yukarı: kaba taş kaide ve giriş kapısı; moloz taş gövde (taş taş çizilmiş doku ve kabartma), yedi sıra
// küçük mazgal pencere; silme; kesme taş kemerli pencere kuşağı (16 kemer, araları plastırlı); 48 taş konsolun taşıdığı seyir
// balkonu ve demir korkuluk (dikmeler + parmaklıklar + iki küpeşte); içeride çekilmiş üst kat (16 kemerli camlı pencere, gece
// yanar); dişli korniş; 24 kaburgalı kurşun külah, saçak ve yaldızlı alem. Gece taşlar aşağıdan aydınlatılmış gibi sıcak parlar.
// Kuleye tırmanabilirsin (Space): seyir balkonuna çıkarsın, balkonda dolaşırsın; korkuluktan aşarsan düşersin.
(()=>{
const LA=41.02562,LO=28.97416;
const G={r:null,ara:false,o:null,mats:null};

function bul(){if(G.ara)return G.r;if(!STATIC.length||typeof P!=='function')return null;G.ara=true;const[gx,gy]=P(LA,LO);let en=null,ed=25;
 for(const r of STATIC){if(gx<r.x0-30||gx>r.x1+30||gy<r.y0-30||gy>r.y1+30)continue;for(const p of r.parts){if(p.t!=='cone')continue;const d=Math.hypot(p.x-gx,p.y-gy);if(d<ed){ed=d;en=r;}}}
 if(!en)return null;G.r=en;const govde=en.parts.find(p=>p.t==='cyl'&&!p.z0)||en.parts[0];G.cx=govde.x;G.cy=govde.y;G.R=Math.max(6.5,Math.min(9.5,govde.r));
 // oyun mantığı (çatı, tırmanma, 2D çizim) için parçaları gerçek yüksekliklere çek: balkon zemini 49,6 m, üst kat 54,6 m, külah 63,4 m
 const R=G.R,TAS=[184,168,144],KUR=[84,96,108];
 en.parts.length=0;en.parts.push(Cyl(G.cx,G.cy,R,0,49.6,TAS,[160,150,136]),Object.assign(Cyl(G.cx,G.cy,R+1.25,49.25,49.6,[150,140,126]),{nc:1}),
  Object.assign(Cyl(G.cx,G.cy,R*0.86,49.6,54.6,[214,204,184]),{nc:1}),Object.assign(Cone(G.cx,G.cy,R*0.86,54.6,63.4,KUR),{nc:1}));
 return en;}

// ---------------------------------------------------------------- dokular (tuvalde çizilir; yatayda ve dikeyde döşenebilir)
function rnd_(s){let x=s|0;return()=>{x=(x*1664525+1013904223)|0;return((x>>>8)&0xffffff)/0x1000000;};}
function moloz(){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),b=document.createElement('canvas');b.width=b.height=S;const y=b.getContext('2d');
 const r=rnd_(7);x.fillStyle='#6e6455';x.fillRect(0,0,S,S);y.fillStyle='#202020';y.fillRect(0,0,S,S);
 let yy=0;const sira=[];while(yy<S){const h=Math.round(18+r()*20);sira.push([yy,Math.min(h,S-yy)]);yy+=h;}if(sira.length>1&&sira[sira.length-1][1]<12){const s=sira.pop();sira[sira.length-1][1]+=s[1];}
 for(const[y0,h]of sira){let xx=-r()*40;while(xx<S){const w=Math.round(24+r()*58),ton=118+r()*62,sic=r()*16-8,ye=r()*10;
   const col=`rgb(${(ton+sic+8)|0},${(ton+sic-2-ye*0.4)|0},${(ton-14-ye)|0})`;
   for(const ox of[0,-S,S]){const X=xx+ox+1.5,Y=y0+1.5,W=w-3,H=h-3;if(X>S||X+W<0)continue;
    x.fillStyle=col;x.beginPath();const k=3+r()*4;x.moveTo(X+k,Y);x.lineTo(X+W-k*0.6,Y+r()*1.5);x.quadraticCurveTo(X+W,Y,X+W,Y+k);x.lineTo(X+W-r()*1.5,Y+H-k);x.quadraticCurveTo(X+W,Y+H,X+W-k,Y+H);x.lineTo(X+k*0.7,Y+H-r()*1.2);x.quadraticCurveTo(X,Y+H,X,Y+H-k);x.lineTo(X+r()*1.5,Y+k);x.quadraticCurveTo(X,Y,X+k,Y);x.fill();
    const g=x.createLinearGradient(X,Y,X,Y+H);g.addColorStop(0,'rgba(255,248,230,0.16)');g.addColorStop(0.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0.22)');x.fillStyle=g;x.fill();
    const v=150+r()*80|0;y.fillStyle=`rgb(${v},${v},${v})`;y.beginPath();y.ellipse(X+W/2,Y+H/2,W/2,H/2,0,0,TAU);y.fill();}
   xx+=w;}}
 // leke, yosun, is: yağmur izleri aşağı doğru
 for(let i=0;i<2600;i++){const px=r()*S,py=r()*S,a=r();x.fillStyle=a<0.5?`rgba(40,34,26,${0.05+r()*0.08})`:a<0.8?`rgba(255,250,235,${0.04+r()*0.06})`:`rgba(80,92,60,${0.04+r()*0.05})`;x.fillRect(px,py,1+r()*3,1+r()*3);}
 for(let i=0;i<70;i++){const px=r()*S,py=r()*S,l=20+r()*90;const g=x.createLinearGradient(0,py,0,py+l);g.addColorStop(0,'rgba(30,26,20,0.10)');g.addColorStop(1,'rgba(30,26,20,0)');x.fillStyle=g;x.fillRect(px,py,2+r()*5,l);}
 return[c,b];}
function kesme(){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),b=document.createElement('canvas');b.width=b.height=S;const y=b.getContext('2d');const r=rnd_(19);
 x.fillStyle='#8a7f6e';x.fillRect(0,0,S,S);y.fillStyle='#303030';y.fillRect(0,0,S,S);const h=S/8;
 for(let j=0;j<8;j++){const off=j%2?-48:0;for(let i=-1;i<6;i++){const X=i*96+off+2,Y=j*h+2,W=92,H=h-4,t=190+r()*34;
  x.fillStyle=`rgb(${t|0},${(t-10)|0},${(t-28)|0})`;x.fillRect(X,Y,W,H);const g=x.createLinearGradient(0,Y,0,Y+H);g.addColorStop(0,'rgba(255,255,255,0.12)');g.addColorStop(1,'rgba(0,0,0,0.12)');x.fillStyle=g;x.fillRect(X,Y,W,H);
  y.fillStyle='#c8c8c8';y.fillRect(X+1,Y+1,W-2,H-2);}}
 for(let i=0;i<1800;i++){x.fillStyle=`rgba(${r()<0.5?'60,50,40':'255,250,240'},${0.04+r()*0.06})`;x.fillRect(r()*S,r()*S,1+r()*2,1+r()*2);}
 return[c,b];}
function kursun(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');const r=rnd_(3);x.fillStyle='#6c7882';x.fillRect(0,0,S,S);
 for(let j=0;j<16;j++){x.fillStyle=`rgba(${r()<0.5?'40,48,56':'190,200,210'},0.10)`;x.fillRect(0,j*16,S,15);x.fillStyle='rgba(30,36,44,0.35)';x.fillRect(0,j*16+15,S,1);}
 for(let i=0;i<1400;i++){x.fillStyle=`rgba(${r()<0.6?'30,36,40':'220,226,230'},${0.04+r()*0.07})`;x.fillRect(r()*S,r()*S,1+r()*3,1);}
 for(let i=0;i<40;i++){const px=r()*S;const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(120,150,140,0.18)');x.fillStyle=g;x.fillRect(px,0,3,S);}
 return c;}
function doku(cv_,rx,ry){const t=new THREE.CanvasTexture(cv_);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t;}

// ---------------------------------------------------------------- yardımcılar
const DIS=new THREE.Object3D();
// kemerli açıklık biçimi (alt orta 0,0; w genişlik, h toplam yükseklik, kemer yarım daire ya da basık)
function kemer(w,h,bas=1){const s=new THREE.Shape(),k=w/2*bas;s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-k);s.absellipse(0,h-k,w/2,k,0,Math.PI,false);s.lineTo(-w/2,0);return s;}
function cerceve(w,h,kal,bas,derin){const s=kemer(w+kal*2,h+kal,bas);const d=new THREE.Path(),k=w/2*bas;d.moveTo(-w/2,0);d.lineTo(-w/2,h-k);d.absellipse(0,h-k,w/2,k,Math.PI,0,true);d.lineTo(w/2,0);d.lineTo(-w/2,0);s.holes.push(d);
 return new THREE.ExtrudeGeometry(s,{depth:derin,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:1,curveSegments:14});}
// bir geometriyi çevreye diz: n adet, R yarıçap, z yükseklik; +z dışarı bakar
function cevre(geo,mat,n,R,z,a0=0,golge=false,atla=null){const m=new THREE.InstancedMesh(geo,mat,n);let k=0;
 for(let i=0;i<n;i++){const t=a0+i/n*TAU;if(atla&&atla(t))continue;DIS.position.set(Math.cos(t)*R,z,Math.sin(t)*R);DIS.rotation.set(0,Math.PI/2-t,0);DIS.updateMatrix();m.setMatrixAt(k++,DIS.matrix);}
 m.count=k;m.castShadow=golge;m.receiveShadow=true;return m;}
const torna=(pr,seg=96)=>new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p[0],p[1])),seg);

function kur(sc){const r=bul();if(!r)return;const R=G.R,cx=G.cx,cy=G.cy;
 const bx=(r.x0+r.x1)/2,by=(r.y0+r.y1)/2,bh=hAt(bx,by);let lo=bh;for(const q of[[r.x0,r.y0],[r.x1,r.y0],[r.x0,r.y1],[r.x1,r.y1]])lo=Math.min(lo,hAt(q[0],q[1]));
 const gr=new THREE.Group();gr.position.set(cx,bh,cy);gr.name='GalataKulesi';
 const[mc,mb]=moloz(),[kc,kb]=kesme();
 const tas=new THREE.MeshPhongMaterial({map:doku(mc,13,11),bumpMap:doku(mb,13,11),bumpScale:0.09,shininess:3,specular:0x111111,emissive:0x6a4a26,emissiveIntensity:0});
 const kesTas=new THREE.MeshPhongMaterial({map:doku(kc,14,1.4),bumpMap:doku(kb,14,1.4),bumpScale:0.05,shininess:5,specular:0x161616,emissive:0x6a4a26,emissiveIntensity:0});
 const ustDuvar=new THREE.MeshPhongMaterial({map:doku(kc,12,1.3),bumpMap:doku(kb,12,1.3),bumpScale:0.04,color:0xf4ecdc,shininess:5,emissive:0x6a4a26,emissiveIntensity:0});
 const silme=new THREE.MeshPhongMaterial({color:0xd9cdb4,shininess:6,emissive:0x6a4a26,emissiveIntensity:0});
 const koyuTas=new THREE.MeshPhongMaterial({color:0x9c907c,shininess:3,emissive:0x4a3420,emissiveIntensity:0});
 const bosluk=new THREE.MeshLambertMaterial({color:0x14110e});
 const cam=new THREE.MeshPhongMaterial({color:0x2c3a46,shininess:90,specular:0x8899aa,emissive:0xffc070,emissiveIntensity:0});
 const camUst=new THREE.MeshPhongMaterial({color:0x2c3a46,shininess:90,specular:0x8899aa,emissive:0xffc878,emissiveIntensity:0});
 const demir=new THREE.MeshPhongMaterial({color:0x1d2023,shininess:40,specular:0x333333});
 const kursunM=new THREE.MeshPhongMaterial({map:doku(kursun(),6,1),color:0xdfe6ea,shininess:35,specular:0x556066});
 const altin=new THREE.MeshPhongMaterial({color:0xc39a48,shininess:80,specular:0xffe2a0});
 const ahsap=new THREE.MeshPhongMaterial({color:0x4b2f1d,shininess:12});
 G.mats={tas,kesTas,ustDuvar,silme,koyuTas,cam,camUst};
 const ekle=(geo,mat,golge=true)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=golge;m.receiveShadow=true;gr.add(m);return m;};

 // kaide: yokuşta en alçak köşeye kadar iner
 const dip=lo-bh-1.2;
 ekle(torna([[0,dip],[R+0.55,dip],[R+0.55,0.55],[R+0.42,0.75],[R+0.3,0.95],[R+0.08,1.05],[0,1.05]],96),koyuTas);
 // gövde: moloz taş, yukarı doğru hafif incelir
 const GOV=44.2;ekle(new THREE.CylinderGeometry(R-0.12,R,GOV-1.0,96,1,true).translate(0,1.0+(GOV-1.0)/2,0),tas);
 // köşe taşı kuşakları (gövdede iki ince silme)
 for(const z of[14.6,29.8])ekle(torna([[R-0.2,z],[R+0.06,z],[R+0.12,z+0.12],[R+0.06,z+0.26],[R-0.2,z+0.26]]),silme,false);
 // küçük mazgal pencereler: yedi sıra, sıra sıra döner
 {const w=0.62,h=1.25,geoB=new THREE.ShapeGeometry(kemer(w,h,0.45),8),geoC=cerceve(w,h,0.16,0.45,0.22);
  const satir=[5.5,10.8,16.4,21.9,27.4,33.0,38.5];
  for(let i=0;i<satir.length;i++){const n=i%2?5:6,a0=i*0.47+0.2,Ri=R-0.12*(satir[i]/GOV);
   const bm=cevre(geoB,bosluk,n,Ri+0.015,satir[i],a0);gr.add(bm);const fm=cevre(geoC,silme,n,Ri-0.12,satir[i]-0.16,a0);gr.add(fm);
   // ince demir parmaklık
   gr.add(cevre(new THREE.BoxGeometry(0.03,h*0.8,0.03).translate(0,h*0.42,0.03),demir,n,Ri+0.03,satir[i],a0));}}
 // giriş kapısı: güney yüzde, kesme taş kemer, ahşap kapı ve kapı üstü kitabe
 {const t=Math.PI/2,w=2.0,h=3.5;const yer=(m,R_,z)=>{m.position.set(Math.cos(t)*R_,z,Math.sin(t)*R_);m.rotation.y=Math.PI/2-t;gr.add(m);return m;};
  yer(new THREE.Mesh(new THREE.ShapeGeometry(kemer(w,h),16),ahsap),R+0.03,0.95);
  const kc_=new THREE.Mesh(cerceve(w,h,0.42,1,0.36),kesTas);kc_.castShadow=true;yer(kc_,R-0.2,0.95);
  for(const s of[-0.45,0.45]){const k=new THREE.Mesh(new THREE.BoxGeometry(0.04,h-0.3,0.06),demir);k.position.set(Math.cos(t)*(R+0.06)+Math.cos(t+Math.PI/2)*s,0.95+(h-0.3)/2,Math.sin(t)*(R+0.06)+Math.sin(t+Math.PI/2)*s);k.rotation.y=Math.PI/2-t;gr.add(k);}
  const ki=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.7,0.12),silme);yer(ki,R+0.05,0.95+h+0.85);
  const lamba=new THREE.Mesh(new THREE.SphereGeometry(0.14,10,8),new THREE.MeshBasicMaterial({color:0xffd9a0}));G.lamba=lamba;
  for(const s of[-1.75,1.75]){const l=lamba.clone();l.position.set(Math.cos(t)*(R+0.35)+Math.cos(t+Math.PI/2)*s,3.2,Math.sin(t)*(R+0.35)+Math.sin(t+Math.PI/2)*s);gr.add(l);}}

 // silme: gövde ile pencere kuşağı arası
 ekle(torna([[R-0.3,GOV-0.1],[R+0.05,GOV-0.1],[R+0.22,GOV+0.05],[R+0.3,GOV+0.22],[R+0.18,GOV+0.36],[R+0.22,GOV+0.48],[R-0.3,GOV+0.48]]),silme);
 // kemerli pencere kuşağı (kesme taş), 16 kemer, aralarında plastırlar
 const K0=GOV+0.48,K1=48.7,RK=R-0.1;ekle(new THREE.CylinderGeometry(RK,RK,K1-K0,96,1,true).translate(0,(K0+K1)/2,0),kesTas);
 {const w=1.32,h=3.1,n=16;gr.add(cevre(new THREE.ShapeGeometry(kemer(w,h),16),cam,n,RK+0.02,K0+0.45,0.1));gr.add(cevre(cerceve(w,h,0.2,1,0.3),silme,n,RK-0.16,K0+0.45,0.1,true));
  gr.add(cevre(new THREE.BoxGeometry(0.05,h-0.1,0.05).translate(0,(h-0.1)/2,0.04),demir,n,RK+0.02,K0+0.45,0.1));
  gr.add(cevre(new THREE.BoxGeometry(w,0.05,0.05).translate(0,h*0.55,0.04),demir,n,RK+0.02,K0+0.45,0.1));
  gr.add(cevre(new THREE.BoxGeometry(0.42,K1-K0,0.16).translate(0,(K1-K0)/2,0.06),kesTas,n,RK,K0,0.1+Math.PI/n,true));
  // denizlik
  gr.add(cevre(new THREE.BoxGeometry(w+0.3,0.12,0.3).translate(0,0,0.12),silme,n,RK,K0+0.4,0.1));}
 // balkonu taşıyan konsollar: 48 kademeli taş
 {const p=new THREE.Shape([[0,0],[0,-1.0],[0.22,-1.0],[0.3,-0.86],[0.52,-0.62],[0.8,-0.36],[1.08,-0.16],[1.3,-0.05],[1.3,0]].map(q=>new THREE.Vector2(q[0],q[1])));
  const geo=new THREE.ExtrudeGeometry(p,{depth:0.34,bevelEnabled:false});geo.translate(0,0,-0.17);
  const m=new THREE.InstancedMesh(geo,silme,48);for(let i=0;i<48;i++){const t=i/48*TAU;DIS.position.set(Math.cos(t)*(RK-0.05),49.25,Math.sin(t)*(RK-0.05));DIS.rotation.set(0,-t,0);DIS.updateMatrix();m.setMatrixAt(i,DIS.matrix);}
  m.castShadow=true;gr.add(m);}
 ekle(torna([[RK-0.1,48.6],[RK+0.12,48.6],[RK+0.12,48.75],[RK-0.1,48.75]]),silme,false);
 // balkon döşemesi
 const BR=R+1.3;ekle(torna([[R-0.6,49.25],[BR,49.25],[BR+0.08,49.33],[BR+0.08,49.52],[BR,49.6],[R-0.6,49.6]],128),koyuTas);
 // korkuluk: dikmeler, parmaklıklar, küpeşte ve alt lama
 {const KR=BR-0.12,z=49.6;gr.add(cevre(new THREE.BoxGeometry(0.075,1.12,0.075).translate(0,0.56,0),demir,72,KR,z));
  gr.add(cevre(new THREE.BoxGeometry(0.022,0.92,0.022).translate(0,0.55,0),demir,432,KR,z,0.01));
  for(const[h,k]of[[1.12,0.045],[0.12,0.03],[0.98,0.02]]){const t=new THREE.Mesh(new THREE.TorusGeometry(KR,k,6,192),demir);t.rotation.x=Math.PI/2;t.position.y=z+h;gr.add(t);}}
 // üst kat (geri çekilmiş, açık renk taş), 16 camlı kemer pencere
 const RU=R*0.86,U0=49.6,U1=54.4;ekle(new THREE.CylinderGeometry(RU,RU,U1-U0,96,1,true).translate(0,(U0+U1)/2,0),ustDuvar);
 {const w=1.1,h=2.55,n=16;gr.add(cevre(new THREE.ShapeGeometry(kemer(w,h),16),camUst,n,RU+0.02,U0+1.0,0));gr.add(cevre(cerceve(w,h,0.16,1,0.24),silme,n,RU-0.12,U0+1.0,0,true));
  gr.add(cevre(new THREE.BoxGeometry(0.04,h-0.1,0.04).translate(0,(h-0.1)/2,0.04),demir,n,RU+0.02,U0+1.0,0));
  gr.add(cevre(new THREE.BoxGeometry(0.34,U1-U0,0.12).translate(0,(U1-U0)/2,0.05),silme,n,RU,U0,Math.PI/n,true));
  // kapı: balkona çıkış
  gr.add(cevre(new THREE.BoxGeometry(w+0.25,0.1,0.25).translate(0,0,0.1),silme,n,RU,U0+0.95,0));}
 // korniş ve dişler
 ekle(torna([[RU-0.2,U1],[RU+0.08,U1],[RU+0.2,U1+0.14],[RU+0.55,U1+0.3],[RU+0.62,U1+0.44],[RU+0.5,U1+0.5],[RU-0.2,U1+0.5]]),silme);
 gr.add(cevre(new THREE.BoxGeometry(0.16,0.2,0.22),silme,112,RU+0.12,U1-0.12,0));
 // kurşun külah: saçak, koni, kaburgalar, bilezik
 const C0=U1+0.5,CT=63.4,CR=RU+0.62;
 ekle(torna([[RU,C0-0.02],[CR+0.12,C0-0.02],[CR+0.12,C0+0.1],[CR-0.05,C0+0.18],[RU,C0+0.18]]),kursunM);
 ekle(new THREE.ConeGeometry(CR-0.05,CT-C0-0.15,96,6,true).translate(0,C0+0.15+(CT-C0-0.15)/2,0),kursunM);
 {const n=24,L=Math.hypot(CT-C0-0.15,CR-0.05),m=new THREE.InstancedMesh(new THREE.BoxGeometry(0.1,0.07,L),kursunM,n);
  for(let i=0;i<n;i++){const t=i/n*TAU,bx=Math.cos(t)*(CR-0.02),bz=Math.sin(t)*(CR-0.02);DIS.position.set(bx/2,(C0+0.15+CT)/2,bz/2);DIS.lookAt(0,CT,0);DIS.position.set(bx/2*1.003,(C0+0.15+CT)/2+0.02,bz/2*1.003);
   DIS.lookAt(0,CT+0.02,0);DIS.updateMatrix();m.setMatrixAt(i,DIS.matrix);}m.castShadow=true;gr.add(m);}
 for(const k of[0.35,0.68]){const rr=(CR-0.05)*(1-k)+0.04,zz=C0+0.15+(CT-C0-0.15)*k;const t=new THREE.Mesh(new THREE.TorusGeometry(rr,0.05,5,96),kursunM);t.rotation.x=Math.PI/2;t.position.y=zz;gr.add(t);}
 // çatı penceresi (küçük kuşbakışı) dört yöne
 for(let i=0;i<4;i++){const t=i/4*TAU+0.4,k=0.22,rr=(CR-0.05)*(1-k),zz=C0+0.15+(CT-C0-0.15)*k;const d=new THREE.Group();
  const ev=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.9,0.9),kursunM);ev.position.set(0,0.45,0);d.add(ev);const ca=new THREE.Mesh(new THREE.ConeGeometry(0.7,0.55,4,1).rotateY(Math.PI/4),kursunM);ca.position.y=1.15;ca.scale.z=0.9;d.add(ca);
  const pc=new THREE.Mesh(new THREE.ShapeGeometry(kemer(0.5,0.65),8),camUst);pc.position.set(0,0.12,0.46);d.add(pc);
  d.position.set(Math.cos(t)*(rr-0.35),zz-0.35,Math.sin(t)*(rr-0.35));d.rotation.y=Math.PI/2-t;gr.add(d);}
 // alem: yaldızlı, boğumlu
 ekle(torna([[0,CT-0.2],[0.42,CT-0.2],[0.46,CT-0.02],[0.3,CT+0.18],[0.38,CT+0.42],[0.34,CT+0.62],[0.14,CT+0.82],[0.11,CT+1.4],[0.24,CT+1.62],[0.26,CT+1.78],[0.1,CT+2.0],[0.07,CT+2.7],[0.17,CT+2.86],[0.17,CT+2.98],[0.05,CT+3.1],[0.03,CT+3.5],[0,CT+3.55]],24),altin);
 gr.traverse(m=>{if(m.isInstancedMesh)ornekKure(m);});   // çevreye dizili süsler: görüş dışındayken çizilmesin (index.html ornekKure)
 sc.add(gr);G.o=gr;}

HOOK.sync3.push(sc=>{if(!G.o){if(!G.denT||T>G.denT){G.denT=T+2;kur(sc);}return;}
 // gece: taş aşağıdan sıcak ışıkla aydınlanır, pencereler yanar
 const k=DARK;if(G.kSon===k)return;G.kSon=k;const M=G.mats;
 for(const m of[M.tas,M.kesTas,M.ustDuvar,M.silme])m.emissiveIntensity=k*0.42;M.koyuTas.emissiveIntensity=k*0.35;M.cam.emissiveIntensity=k*0.55;M.camUst.emissiveIntensity=k*1.25;});

window.GALATA={G,gizle:r=>bul()===r&&r!==null};
})();
