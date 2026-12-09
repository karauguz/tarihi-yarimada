// Polis barikatı. Aranma 2 yıldız ve üstündeyken arabayla kaçıyorsan polis ≈20-30 sn'de bir önündeki yola barikat kurar:
// 110-180 m ileride, gideceğin yönden gelen yolun üstüne 2-3 polis arabası yolu enlemesine kapatır, aralarına turuncu
// bariyerler dizilir, arkalarında 2-3 polis (4 yıldızda bazıları M16'lı) durup sana ateş eder. Aynı anda en çok iki barikat.
// Arabalar yerinde durur (index.html updateCop: k.blok); çarparsan itersin. Barikatı geçip uzaklaşınca ya da aranma bitince kalkar.
(()=>{
const B={liste:[],t:12,uyar:false,mat:null,geo:null};

// (x,y)'ye en yakın yol noktası: [x,y,yönx,yöny], kenar e
function enYakinYol(x,y,maxD){let en=null,ed=maxD;
 for(const e of EDGES){if(e.c>6)continue;let bb=e.bb;if(!bb){bb=e.bb=[1e9,1e9,-1e9,-1e9];for(const q of e.P.p){bb[0]=Math.min(bb[0],q[0]);bb[1]=Math.min(bb[1],q[1]);bb[2]=Math.max(bb[2],q[0]);bb[3]=Math.max(bb[3],q[1]);}}
  if(x<bb[0]-ed||x>bb[2]+ed||y<bb[1]-ed||y>bb[3]+ed)continue;const p=e.P.p;
  for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<0.01)continue;const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/L2,0,1),px=a[0]+dx*t,py=a[1]+dy*t,d=Math.hypot(x-px,y-py);
   if(d<ed){ed=d;const L=Math.sqrt(L2);en={q:[px,py,dx/L,dy/L],e,d};}}}
 return en;}
// gideceğin yolun 110-180 m ilerisi
function yolNoktasi(){const c=player.car,sp=Math.hypot(c.vx,c.vy);if(sp<6)return null;const vx=c.vx/sp,vy=c.vy/sp;
 for(let k=0;k<8;k++){const L=R(110,180),en=enYakinYol(c.x+vx*L,c.y+vy*L,14);if(!en)continue;const[x,y,tx,ty]=en.q,dp=Math.hypot(x-c.x,y-c.y);
  if(dp<85||((x-c.x)*vx+(y-c.y)*vy)/dp<0.75||Math.abs(tx*vx+ty*vy)<0.5)continue;
  if(B.liste.some(b=>Math.hypot(b.x-x,b.y-y)<60))continue;return en;}
 return null;}
const bos=(x,y,r)=>{const q=pushCircle(x,y,r);return!q[0]&&!q[1]&&(walk(x,y)||!!enYakinYol(x,y,6));};   // bina değil, yol ya da yaya alanı
function kur(){const Y=yolNoktasi();if(!Y)return false;const[x,y,tx,ty]=Y.q,gen=RW[Y.e.c]||8,nx=-ty,ny=tx,ya=Math.atan2(ty,tx);
 const b={x,y,cars:[],peds:[],bar:[],t:0};
 // oyuncunun geleceği taraf: karşı taraf "arka"; polisler arkada durur
 const c0=player.car,on=((c0.x-x)*tx+(c0.y-y)*ty)>0?1:-1;
 const n=gen>=11?3:2,ara=Math.min(3.4,gen/n+0.4);
 for(let i=0;i<n;i++){const o=(i-(n-1)/2)*ara,cx=x+nx*o,cy=y+ny*o;if(!bos(cx,cy,1.1))continue;
  const c=mkCar(cx,cy,ya+Math.PI/2+R(-0.3,0.3)+(i%2?Math.PI:0),'police');c.cop=mkCop();c.cop.blok=1;c.siren=true;c.vx=c.vy=0;cars.push(c);b.cars.push(c);}
 if(!b.cars.length)return false;
 // turuncu-beyaz bariyerler: arabaların önünde ve yanlarda (yalnız görüntü; arabalar yolu zaten kapatır)
 const yarim=gen/2+0.3;for(let o=-yarim;o<=yarim+0.01;o+=1.6){const px=x+nx*o+tx*on*3.2,py=y+ny*o+ty*on*3.2;if(bos(px,py,0.4))b.bar.push({x:px,y:py,a:ya+Math.PI/2});}
 const W_=Math.floor(wanted),np=W_>=4?3:2;
 for(let i=0;i<np;i++){const o=(i-(np-1)/2)*2.6+R(-0.5,0.5),px=x+nx*o-tx*on*3.6,py=y+ny*o-ty*on*3.6;if(!bos(px,py,0.4))continue;
  const p=mkPed(px,py,[30,50,110]);p.cop=1;p.keep=1;p.hair=[25,35,80];p.blok=b;p.silah=W_>=4&&Math.random()<0.5?'m16':'tabanca';p.a=Math.atan2(c0.y-py,c0.x-px);b.peds.push(p);}
 B.liste.push(b);
 if(!B.uyar){B.uyar=true;toast('🚧 Polis ileride yolu kesti! Barikattan dolan ya da arabalara çarpıp geç.','bad');}else toast('🚧 İleride bir polis barikatı daha!','bad');
 return true;}
function kaldir(b){for(const c of b.cars){const i=cars.indexOf(c);if(i>=0&&!c.wreck&&c!==player.car)cars.splice(i,1);else if(c.cop)c.cop.blok=0;}
 for(const p of b.peds){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);}
 if(b.o&&b.o.parent)b.o.parent.remove(b.o);B.liste=B.liste.filter(q=>q!==b);}

HOOK.tick.push(dt=>{if(MODE!=='world')return;const W_=Math.floor(wanted);
 if(W_>=2&&player.car&&!player.car.wreck){B.t-=dt;if(B.t<=0&&B.liste.length<2)B.t=kur()?R(20,30):3;}else B.t=Math.max(B.t,8);
 for(const b of B.liste.slice()){b.t+=dt;const[px,py]=player.car?[player.car.x,player.car.y]:[player.x,player.y],d=Math.hypot(px-b.x,py-b.y);
  // çarpılan barikat arabası artık barikat değildir (fizikle itilir, sonra kovalamaya katılır)
  for(const c of b.cars)if(c.cop&&c.cop.blok&&Math.hypot(c.vx,c.vy)>3)c.cop.blok=0;
  if(d>380||(W_<1&&d>120)||b.t>150&&d>200)kaldir(b);}});

// ---------------------------------------------------------------- 3D: bariyerler
HOOK.sync3.push(sc=>{if(!B.geo){const g=new THREE.BoxGeometry(1.5,0.9,0.18);g.translate(0,0.45,0);B.geo=g;
  const cv_=document.createElement('canvas');cv_.width=128;cv_.height=64;const x=cv_.getContext('2d');x.fillStyle='#f4f1ea';x.fillRect(0,0,128,64);x.fillStyle='#e8521c';
  for(let i=-2;i<8;i++){x.beginPath();x.moveTo(i*24,64);x.lineTo(i*24+16,64);x.lineTo(i*24+48,0);x.lineTo(i*24+32,0);x.fill();}
  const tx=new THREE.CanvasTexture(cv_);B.mat=new THREE.MeshLambertMaterial({map:tx});
  B.ayak=new THREE.MeshLambertMaterial({color:0x2a2a2a});B.ayakGeo=new THREE.BoxGeometry(0.12,0.55,0.7);B.ayakGeo.translate(0,0.27,0);}
 for(const b of B.liste){if(b.o||!b.bar.length)continue;const gr=new THREE.Group();
  for(const q of b.bar){const g=new THREE.Group(),m=new THREE.Mesh(B.geo,B.mat);m.position.y=0.15;m.castShadow=true;g.add(m);
   for(const s of[-0.6,0.6]){const a=new THREE.Mesh(B.ayakGeo,B.ayak);a.position.x=s;g.add(a);}
   q.z=hAt(q.x,q.y);g.position.set(q.x,q.z,q.y);g.rotation.y=-q.a;gr.add(g);q.g=g;}
  sc.add(gr);b.o=gr;}
 for(const b of B.liste)for(const q of b.bar)if(q.g&&q.dus){q.g.position.set(q.x,q.z,q.y);q.g.rotation.set(q.rx,-q.a,q.rz,'YXZ');}});
// arabayla çarpılan bariyer savrulur, yuvarlanıp yere düşer
HOOK.tick.push(dt=>{for(const b of B.liste)for(const q of b.bar){
 if(!q.dus){for(const c of cars){if(Math.abs(c.x-q.x)>3||Math.abs(c.y-q.y)>3)continue;const sp=Math.hypot(c.vx,c.vy);if(sp>2.5&&Math.hypot(c.x-q.x,c.y-q.y)<c.L/2+0.4){
   q.dus=1;q.vx=c.vx*0.9+R(-2,2);q.vy=c.vy*0.9+R(-2,2);q.vz=2+sp*0.15;q.rx=0;q.rz=0;q.wx=R(-8,8);q.wz=R(-8,8);if(c===player.car)noise(0.12,0.18);break;}}continue;}
 if(q.dus===2)continue;q.vz-=15*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.rx+=q.wx*dt;q.rz+=q.wz*dt;const g=hAt(q.x,q.y);
 if(q.z<=g){q.z=g;q.vx*=0.4;q.vy*=0.4;q.vz=Math.abs(q.vz)>2?-q.vz*0.25:0;q.wx*=0.5;q.wz*=0.5;if(Math.hypot(q.vx,q.vy)<0.3&&q.vz===0){q.dus=2;q.rx=Math.round(q.rx/(Math.PI/2))*(Math.PI/2);q.rz=Math.PI/2;q.g&&q.g.rotation.set(q.rx,-q.a,q.rz,'YXZ');}}}});
// harita: barikat işareti
HOOK.mini.push((P2,s)=>{const m=mg2;for(const b of B.liste){const[x,y]=P2(b.x,b.y);if(x<-8||y<-8||x>s+8||y>s+8)continue;m.fillStyle='#e8521c';m.strokeStyle='#fff';m.lineWidth=1.5;m.fillRect(x-7,y-3,14,6);m.strokeRect(x-7,y-3,14,6);}});

window.BARIKAT={B,kur,kaldir};
})();
