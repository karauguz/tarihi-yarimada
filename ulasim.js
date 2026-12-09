/* Ulaşım: iki helikopter pisti ve uçan helikopter, kıyıda kullanılabilir sürat tekneleri, yayayken zıplama.
   E (dokunmatik: BİN) yakındaki helikoptere ya da tekneye bindirir, yine E indirir.
   Helikopter: W/S ileri-geri, A/D dön, Space yüksel, Shift alçal. Pervane dönmeden kalkmaz; inmek için yere ya da çatıya kon.
   Tekne: W gaz, S geri, A/D dümen, Space fren. İnmek için kıyıya, rıhtıma ya da iskeleye yanaş.
   Yayayken Space zıplar. Dokunmatik: ZIPLA, helikopterde YUKARI / AŞAĞI düğmeleri; yön çubuğu sürer. */
(function(){
if(typeof HOOK==='undefined')return;
const PISTLER=[
 {ad:'Yenikapı Helipisti',la:41.0026,lo:28.9548,renk:[26,52,96],serit:[236,238,240]},
 {ad:'Sarayburnu Helipisti',la:41.0152,lo:28.9842,renk:[178,30,36],serit:[244,244,240]}];
const ISKELELER=[
 {ad:'Eminönü',la:41.0178,lo:28.9712,renk:[22,64,140]},
 {ad:'Kumkapı',la:41.0008,lo:28.9628,renk:[186,34,34]},
 {ad:'Yenikapı',la:40.9963,lo:28.9500,renk:[18,118,108]},
 {ad:'Unkapanı',la:41.0236,lo:28.9600,renk:[226,152,28]}];
const U={kur:false,heli:[],tekne:[],arac:null,jz:0,jv:0,spBas:false,zipIste:false,yuk:false,asa:false,sesT:0,kopukT:0,sonHtml:'',sonE:''};
const DENIZ=0.0;

// ---------------------------------------------------------------- yer bulma
function acikYer(x,y,r){for(let rad=0;rad<160;rad+=3)for(let k=0;k<(rad?16:1);k++){const a=k/16*TAU+rad*0.37,px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;
 if(!walk(px,py)||(mb(px,py)&2))continue;let ok=true;for(let i=0;i<12&&ok;i++){const b=i/12*TAU;if(!walk(px+Math.cos(b)*r,py+Math.sin(b)*r))ok=false;}
 if(!ok)continue;const q=pushCircle(px,py,r);if(Math.abs(q[0])+Math.abs(q[1])>1e-3)continue;return[px,py];}return null;}
// su: kara çokgeni ve iskelelerin dışı. Köprüler (yol maskesi) suyu kapatmaz, tekne altından geçer. Bit 8 kur()'da çizilir.
const su=(x,y)=>x>8&&y>8&&x<WX-8&&y<WY-8&&(mb(x,y)&8)===0;
// tekne yeri: kıyıya (yürünebilir, boş bir noktaya) 6,5 m'den yakın, altı noktası da suda, burnu açık denize bakan bir yer
function suYeri(x,y){for(let rad=0;rad<500;rad+=2)for(let k=0;k<(rad?24:1);k++){const a=k/24*TAU,px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;
 if(!su(px,py))continue;let kiyi=false;for(const rr of[2.5,3.5,4.5,5.5,6.5]){for(let i=0;i<16&&!kiyi;i++){const b=i/16*TAU,qx=px+Math.cos(b)*rr,qy=py+Math.sin(b)*rr;
  if(walk(qx,qy)){const q=pushCircle(qx,qy,0.45);if(Math.abs(q[0])+Math.abs(q[1])<1e-3)kiyi=true;}}if(kiyi)break;}
 if(!kiyi)continue;let best=-1,ba=0;for(let i=0;i<24;i++){const b=i/24*TAU;if(suSay(px,py,b)!==6)continue;let sc=0;for(const l of[8,14,20,28])if(su(px+Math.cos(b)*l,py+Math.sin(b)*l))sc++;if(sc>best){best=sc;ba=b;}}
 if(best>=3)return[px,py,ba];}return null;}
// bir noktadaki en yüksek yüzey: yer ya da bina / ağaç tepesi (helikopter buna konar)
function zemin(x,y){let top=hAt(x,y);const i=clamp((x/GC)|0,0,GW-1),j=clamp((y/GC)|0,0,GH-1),cell=GRID[j*GW+i];
 for(const r of cell){if(x<r.x0||x>r.x1||y<r.y0||y>r.y1)continue;const bh=hAt((r.x0+r.x1)/2,(r.y0+r.y1)/2);
  for(const p of r.parts){let ic=false;if(p.c)ic=pip(x,y,p.c);else if(p.r)ic=Math.hypot(x-p.x,y-p.y)<p.r*(p.t==='tree'?0.8:1);if(ic)top=Math.max(top,bh+p.top);}}
 return top;}
function inisYeri(x,y,a){let best=null,bd=1e9;for(const rr of[2.5,3.5,5,6.5,8,10,12])for(let k=0;k<16;k++){const b=a+k/16*TAU,px=x+Math.cos(b)*rr,py=y+Math.sin(b)*rr;
 if(!walk(px,py))continue;const q=pushCircle(px,py,0.45);if(Math.abs(q[0])+Math.abs(q[1])>1e-3)continue;if(rr<bd){bd=rr;best=[px,py];}}
 return best;}

function kur(){if(U.kur||typeof NODES==='undefined'||!NODES.length)return;U.kur=true;
 maskLayer(8,m=>{m.fill(LANDPATH);for(const p of MAPDATA.piers){const[pts]=dec(p,1);if(p[0]===0){polyTo(m,pts);m.fill();}else{m.lineWidth=4;lineTo_(m,pts);m.stroke();}}});
 for(const p of PISTLER){const[x0,y0]=P(p.la,p.lo),q=acikYer(x0,y0,8)||acikYer(x0,y0,6);if(!q)continue;
  const h={tur:'heli',ad:p.ad,x:q[0],y:q[1],z:hAt(q[0],q[1]),a:-Math.PI/2,vx:0,vy:0,vz:0,wy:0,rot:0,egim:0,yat:0,hp:100,renk:p.renk,serit:p.serit,faz:0,kfaz:0};
  h.ev=[h.x,h.y,h.a];h.pist=[h.x,h.y];U.heli.push(h);}
 for(const s of ISKELELER){const[x0,y0]=P(s.la,s.lo),q=suYeri(x0,y0);if(!q)continue;
  const b={tur:'tekne',ad:s.ad,x:q[0],y:q[1],a:q[2],v:0,wy:0,egim:0,yat:0,hp:100,renk:s.renk,faz:Math.random()*9};b.ev=[b.x,b.y,b.a];U.tekne.push(b);}}

// ---------------------------------------------------------------- bin / in
const hepsi=()=>U.heli.concat(U.tekne);
function yakin(){let best=null,bd=1e9;for(const o of hepsi()){if(o.olu)continue;const d=Math.hypot(o.x-player.x,o.y-player.y),r=o.tur==='heli'?6.5:9;if(d<r&&d<bd){bd=d;best=o;}}return best?{o:best,d:bd}:null;}
function bin(o){if(window.SILAH&&SILAH.S.elde)SILAH.cek(SILAH.S.elde);
 U.arac=o;player.hidden=true;U.jz=U.jv=0;player.jz=0;document.body.classList.add('binek',o.tur==='heli'?'helide':'teknede');
 tone(o.tur==='heli'?[180,240]:[140,200],0.15,'triangle',0.05);
 if(o.tur==='heli')toast(isTouch?'🚁 Helikopter. Pervane ısınınca YUKARI ile kalk; yön çubuğu ileri gider ve döner, AŞAĞI ile alçal.':'🚁 Helikopter. Pervane ısınınca Space ile kalk. W/S ileri-geri, A/D dön, Shift alçal. Yere ya da çatıya konunca E ile in.','good');
 else toast(isTouch?'🚤 Sürat teknesi. Yön çubuğuyla sür; inmek için kıyıya yanaş.':'🚤 Sürat teknesi. W gaz, S geri, A/D dümen, Space fren. Kıyıya, rıhtıma ya da iskeleye yanaşınca E ile in.','good');}
function in_(){const o=U.arac;if(!o)return;
 if(o.tur==='heli'){if(o.z-zemin(o.x,o.y)>0.6||Math.hypot(o.vx,o.vy)>3){toast(isTouch?'Önce kon: AŞAĞI ile alçal.':'Önce kon: Shift ile alçal.');return;}}
 else if(Math.abs(o.v)>3.5){toast('Önce yavaşla (Space fren).');return;}
 const q=inisYeri(o.x,o.y,o.a+Math.PI/2);if(!q){toast(o.tur==='heli'?'Burada inecek yer yok; yere ya da açık bir alana kon.':'Kıyı uzak: rıhtıma ya da iskeleye yanaş.');return;}
 player.x=q[0];player.y=q[1];player.a=o.a;player.hidden=false;U.arac=null;document.body.classList.remove('binek','helide','teknede');tone([240,180],0.12,'triangle',0.05);}
const eskiToggle=window.toggleCar;
window.toggleCar=function(){if(U.arac){in_();return;}
 if(MODE==='world'&&!player.car&&!player.anim&&!fightIntro){const y=yakin();if(y){const nc=nearestCar();if(!nc||Math.hypot(nc.x-player.x,nc.y-player.y)>y.d){bin(y.o);return;}}}
 return eskiToggle.apply(this,arguments);};

// ---------------------------------------------------------------- sürüş
function girdi(up,dn,lf,rt,jOn){let fwd=(up?1:0)-(dn?1:0),turn=(rt?1:0)-(lf?1:0),lift=(keys.Space||U.yuk?1:0)-(keys.ShiftLeft||keys.ShiftRight||U.asa?1:0);
 if(jOn){const jm=Math.hypot(joy.x,joy.y);if(U.arac.tur==='heli'){fwd=clamp(-joy.y*1.3,-1,1);turn=clamp(joy.x*1.4,-1,1);}
  else{fwd=joy.y>0.45?-Math.min(1,joy.y*1.3):Math.min(1,jm*1.3);turn=clamp(joy.x*1.5,-1,1);}}
 return{fwd,turn,lift,fren:!!keys.Space||hbTouch};}
function heliAdim(h,dt,g){const bin_=U.arac===h;
 h.rot+=((bin_?1:0)-h.rot)*Math.min(1,dt*(bin_?0.5:0.22));
 const gn=zemin(h.x,h.y),hava=h.z-gn>0.3,guc=clamp((h.rot-0.6)/0.35,0,1);
 let fwd=0,turn=0,lift=0;if(bin_&&g){fwd=g.fwd;turn=g.turn;lift=g.lift;}
 if(!hava&&lift<=0)turn*=0.25;
 h.wy+=(turn*1.45*guc-h.wy)*Math.min(1,dt*4);h.a+=h.wy*dt;
 const ca=Math.cos(h.a),sa=Math.sin(h.a);let vf=h.vx*ca+h.vy*sa,vs=-h.vx*sa+h.vy*ca;
 if(hava)vf+=fwd*(fwd>0?15:8)*guc*dt;
 vf*=Math.max(0,1-dt*(hava?0.3:4));vs*=Math.max(0,1-dt*(hava?1.5:5));h.vx=vf*ca-vs*sa;h.vy=vf*sa+vs*ca;
 let tvz=lift>0?9.5*guc:lift<0?-7:0;if(guc<0.15&&hava)tvz=-5;if(lift>0&&guc<0.15&&bin_&&!h.uyar){h.uyar=1;toast('Pervane ısınıyor…');}
 h.vz+=(tvz-h.vz)*Math.min(1,dt*(guc<0.15?1:2.4));
 h.egim+=(-(hava?fwd:0)*0.2*guc-vf*0.004-h.egim)*Math.min(1,dt*3);h.yat+=(h.wy*Math.min(1,Math.abs(vf)/12)*0.22-h.yat)*Math.min(1,dt*3);
 const nx=clamp(h.x+h.vx*dt,12,WX-12),ny=clamp(h.y+h.vy*dt,12,WY-12);
 if(zemin(nx,ny)>h.z+0.5){const sp=Math.hypot(h.vx,h.vy);h.vx*=-0.35;h.vy*=-0.35;
  if(sp>7){shake=Math.max(shake,Math.min(1.4,sp*0.05));noise(0.25,0.35);h.hp-=sp*1.6;if(bin_)toast('Çarptın! Helikopter hasar aldı · '+Math.max(0,Math.round(h.hp)),'bad');}}
 else{h.x=nx;h.y=ny;}
 h.z+=h.vz*dt;const g2=zemin(h.x,h.y);
 if(h.z<g2){if(h.vz<-8.5){h.hp-=(-h.vz-8.5)*10;shake=Math.max(shake,0.8);noise(0.3,0.3);}h.z=g2;h.vz=Math.max(0,h.vz);}
 h.z=Math.min(h.z,g2+260);if(!bin_)h.uyar=0;
 if(h.hp<=0)heliPatla(h);}
function heliPatla(h){h.olu=1;h.dirilT=40;
 if(window.SILAH)SILAH.patla(h.x,h.y,h.z+1,'heli');else explode({x:h.x,y:h.y});
 if(U.arac===h){U.arac=null;document.body.classList.remove('binek','helide','teknede');const[x,y]=freeSpot(h.x,h.y,0.5);player.x=x;player.y=y;player.hidden=false;
  if(window.SILAH)SILAH.yarala(70,'patlama');toast('💥 Helikopter düştü! Kıl payı kurtuldun.','bad');}}
// teknenin altı noktası (burun, kıç, iki yan) suda mı: 6 ise serbest; kıyıya sıkışınca daha açık suya doğru gitmesine izin verilir
function suSay(x,y,a){const c=Math.cos(a),s=Math.sin(a);let n=0;for(const[l,w]of[[3.4,0],[-3.2,0],[2,1.1],[2,-1.1],[-2.6,1.15],[-2.6,-1.15]])if(su(x+c*l-s*w,y+s*l+c*w))n++;return n;}
function tekneAdim(b,dt,g){const bin_=U.arac===b;let gaz=0,dum=0,fren=false;if(bin_&&g){gaz=g.fwd;dum=g.turn;fren=g.fren;}
 b.v+=(gaz>0?gaz*9.5:gaz*5)*dt;b.v*=Math.max(0,1-dt*(0.18+(gaz?0:0.32)+(fren?1.8:0)));b.v=clamp(b.v,-7,31);
 const ek=clamp(Math.abs(b.v)/5,0.2,1)*(b.v<-0.3?-1:1);b.wy+=(dum*1.05*ek-b.wy)*Math.min(1,dt*2.6);b.a+=b.wy*dt;
 const c=Math.cos(b.a),s=Math.sin(b.a);let nx=b.x+c*b.v*dt,ny=b.y+s*b.v*dt;
 for(const f of ferries.concat(ships)){const dx=nx-f.x,dy=ny-f.y,fx=Math.cos(f.a),fy=Math.sin(f.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx,hl=f.L/2+3,hw=f.W/2+1.4;
  if(Math.abs(lx)<hl&&Math.abs(ly)<hw){if(hl-Math.abs(lx)<hw-Math.abs(ly)){const d=Math.sign(lx)*(hl-Math.abs(lx));nx+=fx*d;ny+=fy*d;}else{const d=Math.sign(ly)*(hw-Math.abs(ly));nx+=-fy*d;ny+=fx*d;}
   if(Math.abs(b.v)>6){shake=Math.max(shake,0.5);noise(0.2,0.25);}b.v*=0.5;}}
 const yeni=suSay(nx,ny,b.a),ul=Math.sign(b.v)||1;if(yeni===6||(su(nx+c*3.4*ul,ny+s*3.4*ul)&&yeni>=suSay(b.x,b.y,b.a))){b.x=nx;b.y=ny;}else{const sp=Math.abs(b.v);b.v*=-0.3;b.wy*=0.5;if(sp>5){shake=Math.max(shake,Math.min(1,sp*0.04));noise(0.2,0.3);}}
 b.egim+=(0.02+0.09*clamp(b.v/30,0,1)*(gaz>0?1:0.6)-b.egim)*Math.min(1,dt*2);b.yat+=(-b.wy*0.22*clamp(Math.abs(b.v)/12,0,1)-b.yat)*Math.min(1,dt*3);}
function surus(dt,up,dn,lf,rt,jOn){const o=U.arac,g=girdi(up,dn,lf,rt,jOn);
 if(o.tur==='heli')heliAdim(o,dt,g);else tekneAdim(o,dt,g);
 player.x=o.x;player.y=o.y;player.a=o.a;player.step=0;}
function kam(){const o=U.arac,gh=hAt(o.x,o.y);
 if(o.tur==='heli'){const sp=Math.hypot(o.vx,o.vy);return{tx:o.x,ty:o.y,dist:13+Math.min(16,sp*0.22),pitch:0.3,lookH:o.z-gh+1.6,yawT:o.a,ah:2+Math.min(sp,40)*0.1};}
 return{tx:o.x,ty:o.y,dist:9.5+Math.min(8,Math.abs(o.v)*0.16),pitch:0.2,lookH:DENIZ-gh+1.6,yawT:o.a,ah:2+Math.abs(o.v)*0.08};}

// ---------------------------------------------------------------- her kare
HOOK.tick.push(dt=>{kur();if(!U.kur)return;
 // zıplama (yayayken Space / ZIPLA)
 const yaya=!player.car&&!U.arac&&!player.anim&&!player.hidden&&!fightIntro&&!(player.knock>0);
 if(yaya&&((keys.Space&&!U.spBas)||U.zipIste)&&U.jz<=0.001){U.jv=5.4;tone([300,430],0.06,'triangle',0.03);}
 U.spBas=!!keys.Space;U.zipIste=false;
 if(U.jz>0||U.jv>0){U.jv-=15*dt;U.jz+=U.jv*dt;if(U.jz<=0){U.jz=0;U.jv=0;}}
 if(!yaya){U.jz=U.jv=0;}player.jz=U.jz;
 // binilmemiş helikopter ve tekneler: yavaşlar, uzaktaysa yerine döner
 for(const h of U.heli){if(h.olu){h.dirilT-=dt;if(h.dirilT<=0){Object.assign(h,{olu:0,hp:100,x:h.ev[0],y:h.ev[1],a:h.ev[2],z:hAt(h.ev[0],h.ev[1]),vx:0,vy:0,vz:0,rot:0});}continue;}
  if(U.arac!==h){heliAdim(h,dt,null);if(Math.hypot(h.x-player.x,h.y-player.y)>700&&Math.hypot(h.x-h.ev[0],h.y-h.ev[1])>5&&h.z-zemin(h.x,h.y)<0.5)Object.assign(h,{x:h.ev[0],y:h.ev[1],a:h.ev[2],z:hAt(h.ev[0],h.ev[1]),vx:0,vy:0,vz:0,hp:100});}}
 for(const b of U.tekne)if(U.arac!==b){tekneAdim(b,dt,null);if(Math.hypot(b.x-player.x,b.y-player.y)>700&&Math.hypot(b.x-b.ev[0],b.y-b.ev[1])>5)Object.assign(b,{x:b.ev[0],y:b.ev[1],a:b.ev[2],v:0});}
 // pervane ve motor sesi
 U.sesT-=dt;if(U.sesT<=0){let best=0;for(const h of U.heli){if(h.olu||h.rot<0.08)continue;const d=Math.hypot(h.x-player.x,h.y-player.y);best=Math.max(best,h.rot*Math.max(0,1-d/180));}
  const b=U.arac&&U.arac.tur==='tekne'?U.arac:null;
  if(best>0.02){U.sesT=1/(5+best*13);noise(0.05,0.11*best);}
  else if(b){U.sesT=0.11;tone([48+Math.abs(b.v)*3.2],0.13,'sawtooth',0.012+Math.abs(b.v)*0.0005);}
  else U.sesT=0.2;}});

// ---------------------------------------------------------------- 3D
const M3={};let kopukler=null;
function pistDoku(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 x.fillStyle='#5b5e62';x.fillRect(0,0,512,512);
 for(let i=0;i<2600;i++){const v=80+Math.random()*30|0;x.fillStyle=`rgba(${v},${v},${v+4},0.35)`;x.fillRect(Math.random()*512,Math.random()*512,2,2);}
 x.strokeStyle='#f2f0e8';x.lineWidth=10;x.strokeRect(14,14,484,484);
 x.fillStyle='#3a3d42';x.beginPath();x.arc(256,256,214,0,TAU);x.fill();
 x.strokeStyle='#ffc61a';x.lineWidth=16;x.beginPath();x.arc(256,256,200,0,TAU);x.stroke();
 x.fillStyle='#f6f4ee';x.fillRect(166,140,46,232);x.fillRect(300,140,46,232);x.fillRect(166,232,180,46);
 const t=new THREE.CanvasTexture(c);t.anisotropy=R3.maxAniso||4;return t;}
function pistKur(h,sc){const gr=new THREE.Group();const y=hAt(h.pist[0],h.pist[1])+0.07;
 const zem=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshLambertMaterial({map:M3.pist||(M3.pist=pistDoku()),polygonOffset:true,polygonOffsetFactor:-2}));
 zem.rotation.x=-Math.PI/2;zem.receiveShadow=true;gr.add(zem);
 const lm=M3.isik||(M3.isik=new THREE.MeshLambertMaterial({color:0x2a7a3a,emissive:0x44ff66,emissiveIntensity:0.2}));const lg=new THREE.SphereGeometry(0.13,8,6);
 for(let i=0;i<12;i++){const a=i/12*TAU,l=new THREE.Mesh(lg,lm);l.position.set(Math.cos(a)*7.6,0.1,Math.sin(a)*7.6);gr.add(l);}
 // rüzgâr tulumu
 const dk=new THREE.Mesh(R3.G.cyl,mat3([170,172,176]));dk.scale.set(0.06,4.2,0.06);dk.position.set(7.2,2.1,-7.2);dk.castShadow=true;gr.add(dk);
 const tl=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.12,1.4,10,1,true),new THREE.MeshLambertMaterial({color:0xff6a1a,side:THREE.DoubleSide}));tl.rotation.z=Math.PI/2;tl.position.set(6.5,4,-7.2);gr.add(tl);
 gr.position.set(h.pist[0],y,h.pist[1]);sc.add(gr);h.pistO=gr;}
function heliMesh(h){const gr=new THREE.Group(),G=R3.G;
 const govde=new THREE.MeshPhongMaterial({color:rgb3(h.renk),shininess:60,specular:0x444444}),serit=mat3(h.serit),koyu=mat3([34,36,40]),metal=mat3([150,154,160]);
 const cam=new THREE.MeshPhongMaterial({color:0x1b2836,emissive:0x0a1018,shininess:90,specular:0x99aabb,transparent:true,opacity:0.9});
 const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,gol=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=gol;gr.add(o);return o;};
 const prof=[[0.001,-2.1],[0.42,-1.95],[0.82,-1.35],[0.98,-0.4],[0.96,0.6],[0.82,1.35],[0.52,1.95],[0.18,2.3],[0.001,2.36]].map(p=>new THREE.Vector2(p[0],p[1]));
 const lg=new THREE.LatheGeometry(prof,18).rotateZ(-Math.PI/2);add(lg,govde,0,1.42,0,1,1.02,0.82);
 add(new THREE.SphereGeometry(1,18,12,0,TAU,0,Math.PI*0.62),cam,1.05,1.55,0,1.15,0.86,0.72).rotation.z=-0.95;
 for(const s of[1,-1]){add(G.box,serit,-0.2,1.18,s*0.79,3.2,0.16,0.02,false);add(G.box,cam,-0.35,1.72,s*0.74,0.9,0.5,0.04,false);}
 add(new THREE.CylinderGeometry(0.15,0.33,4.8,12).rotateZ(Math.PI/2),govde,-4.05,1.68,0);
 add(G.box,govde,-6.25,2.28,0,0.95,1.3,0.08).rotation.z=-0.42;
 add(G.box,serit,-5.45,1.7,0,0.42,0.06,1.75);
 add(new THREE.CylinderGeometry(0.42,0.55,1.7,12).rotateZ(Math.PI/2),koyu,-0.35,2.36,0,1,1,0.9);
 add(G.cyl,metal,0,2.88,0,0.09,0.45,0.09);
 const rotor=new THREE.Group();rotor.position.set(0,3.12,0);gr.add(rotor);
 const hub=new THREE.Mesh(G.cyl,koyu);hub.scale.set(0.26,0.16,0.26);rotor.add(hub);
 const bm=mat3([40,42,46]);for(let k=0;k<4;k++){const b=new THREE.Mesh(G.box,bm);b.scale.set(5.6,0.045,0.32);b.position.set(Math.cos(k*Math.PI/2)*2.85,0,Math.sin(k*Math.PI/2)*2.85);b.rotation.y=-k*Math.PI/2;b.castShadow=true;rotor.add(b);}
 const disk=new THREE.Mesh(new THREE.CircleGeometry(5.75,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x1a1c20,transparent:true,opacity:0,depthWrite:false}));disk.position.y=3.12;gr.add(disk);
 const kuy=new THREE.Group();kuy.position.set(-6.42,2.5,0.16);gr.add(kuy);for(let k=0;k<2;k++){const b=new THREE.Mesh(G.box,bm);b.scale.set(0.09,1.25,0.04);b.rotation.z=k*Math.PI/2;kuy.add(b);}
 for(const s of[1,-1]){add(G.cyl,metal,-0.1,0.07,s*0.9,0.055,3.6,0.055,true).rotation.z=Math.PI/2;
  add(G.cyl,metal,1.85,0.2,s*0.9,0.055,0.5,0.055,false).rotation.z=-1.1;
  for(const x of[0.75,-0.95]){const st=add(G.cyl,metal,x,0.45,s*0.74,0.045,0.85,0.045,false);st.rotation.x=s*0.42;}}
 const bek=new THREE.MeshLambertMaterial({color:0x661010,emissive:0xff2020,emissiveIntensity:0});add(new THREE.SphereGeometry(0.09,8,6),bek,-6.6,2.95,0,1,1,1,false);add(new THREE.SphereGeometry(0.1,8,6),bek,-0.2,0.5,0,1,1,1,false);
 gr.userData={rotor,disk,kuy,bek};return gr;}
function tekneMesh(b){const gr=new THREE.Group(),G=R3.G;
 const sh=new THREE.Shape();const P_=[[-3.3,-1.12],[-0.2,-1.3],[1.6,-1.08],[2.9,-0.55],[3.6,0],[2.9,0.55],[1.6,1.08],[-0.2,1.3],[-3.3,1.12]];sh.moveTo(P_[0][0],P_[0][1]);for(let i=1;i<P_.length;i++)sh.lineTo(P_[i][0],P_[i][1]);sh.closePath();
 const ext=(d,bev)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bev,bevelThickness:0.08,bevelSize:0.08,bevelSegments:2,steps:1});g.rotateX(Math.PI/2);return g;};
 const beyaz=new THREE.MeshPhongMaterial({color:0xf2f2ee,shininess:70,specular:0x555555}),renk=new THREE.MeshPhongMaterial({color:rgb3(b.renk),shininess:70,specular:0x444444});
 const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,gol=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=gol;gr.add(o);return o;};
 add(ext(0.95,true),beyaz,0,0.6,0,1,1,1);add(ext(0.2,false),renk,0,0.34,0,1.025,1,1.03,false);add(ext(0.08,false),mat3([200,190,170]),0,0.66,0,0.93,1,0.9,false);
 add(G.box,mat3([214,206,188]),-2.35,0.9,0,1.15,0.42,2.0);add(G.box,renk,-2.35,1.2,0,1.15,0.24,2.0).position.x=-2.78;
 add(G.box,beyaz,0.15,1.12,0,0.75,0.95,0.9);add(G.box,mat3([30,32,36]),0.3,1.62,0,0.45,0.06,0.6,false);
 add(G.box,new THREE.MeshPhongMaterial({color:0x223344,transparent:true,opacity:0.55,shininess:90}),0.72,1.72,0,0.05,0.5,1.5,false).rotation.z=0.55;
 add(G.box,mat3([38,40,44]),-3.62,0.75,0,0.45,0.95,0.42);add(G.box,mat3([230,230,230]),-3.62,1.32,0,0.55,0.3,0.48);
 add(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshLambertMaterial({color:0x661111,emissive:0xff2222,emissiveIntensity:0.5}),2.6,0.72,-0.62,1,1,1,false);
 add(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshLambertMaterial({color:0x116611,emissive:0x22ff44,emissiveIntensity:0.5}),2.6,0.72,0.62,1,1,1,false);
 return gr;}
function kopukKur(sc){kopukler=[];const geo=new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2);
 for(let i=0;i<48;i++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.visible=false;m.renderOrder=2;sc.add(m);kopukler.push({m,t:0,max:1,r:1});}}
let surucu=null,sonS=0;
HOOK.sync3.push(sc=>{if(!U.kur)return;const now=performance.now()/1000,dt=Math.min(0.1,sonS?now-sonS:0);sonS=now;
 for(const h of U.heli){if(!h.pistO)pistKur(h,sc);if(h.pistO.children[1])h.pistO.children[1].material.emissiveIntensity=0.25+DARK*0.9;
  if(!h.o){h.o=heliMesh(h);sc.add(h.o);}const o=h.o,ud=o.userData;o.visible=!h.olu;if(h.olu)continue;
  o.position.set(h.x,h.z,h.y);o.rotation.set(h.yat,-h.a,h.egim,'YXZ');
  ud.rotor.rotation.y-=h.rot*h.rot*dt*38;ud.kuy.rotation.z+=h.rot*dt*60;ud.disk.material.opacity=clamp((h.rot-0.55)*0.9,0,0.32);
  for(const b of ud.rotor.children)b.visible=h.rot<0.75||b===ud.rotor.children[0];
  ud.bek.emissiveIntensity=h.rot>0.1&&((now*1.6)%1)<0.15?2:0;}
 if(!kopukler)kopukKur(sc);
 for(const b of U.tekne){if(!b.o){b.o=tekneMesh(b);sc.add(b.o);}const bob=Math.sin(now*1.7+b.faz)*0.06,rl=Math.sin(now*1.3+b.faz)*0.025;
  b.o.position.set(b.x,DENIZ+bob-0.1,b.y);b.o.rotation.set(b.yat+rl,-b.a,b.egim,'YXZ');
  if(Math.abs(b.v)>3&&(b.kT=(b.kT||0)-dt)<=0){b.kT=0.05;const k=kopukler.find(q=>q.t<=0);if(k){const c=Math.cos(b.a),s=Math.sin(b.a);k.x=b.x-c*3.6+(Math.random()-0.5)*0.6;k.y=b.y-s*3.6+(Math.random()-0.5)*0.6;k.t=k.max=1.6+Math.abs(b.v)*0.05;k.r=0.6;k.g=0.9+Math.abs(b.v)*0.08;k.m.visible=true;}}}
 for(const k of kopukler){if(k.t<=0)continue;k.t-=dt;if(k.t<=0){k.m.visible=false;continue;}const f=k.t/k.max;k.r+=k.g*dt*(0.5+f);k.m.scale.set(k.r,1,k.r*0.8);k.m.position.set(k.x,DENIZ+0.04,k.y);k.m.material.opacity=0.55*f;}
 // teknedeki sürücü (oyuncunun kendi modeli gizli; teknede ayakta dümen başında durur)
 const t=U.arac&&U.arac.tur==='tekne'?U.arac:null;
 if(t){if(!surucu){surucu=pedMesh(PLAYERLOOK,true);surucu.traverse(c=>{if(c.geometry===R3.G.ring)c.visible=false;});sc.add(surucu);}
  surucu.visible=true;const sp={x:t.x,y:t.y,a:t.a,step:0,down:0};poseHuman(surucu,sp);const c=Math.cos(t.a),s=Math.sin(t.a);
  surucu.position.set(t.x-c*0.55,t.o.position.y+0.68,t.y-s*0.55);}
 else if(surucu)surucu.visible=false;});
// zıplarken model yerden kalkar
const eskiPoz=window.poseHuman;window.poseHuman=function(o,p){eskiPoz(o,p);if(p===player&&player.jz>0)o.position.y+=player.jz;};

// ---------------------------------------------------------------- 2D çizim, harita
HOOK.dyn.push(dyn=>{for(const h of U.heli){if(h.olu)continue;dyn(h.x,h.y,6,()=>{g.save();g.translate(h.x,h.y);g.rotate(h.a);g.fillStyle=sh(h.renk,1);g.beginPath();g.ellipse(0.2,0,2.3,0.95,0,0,TAU);g.fill();
  g.fillRect(-6.3,-0.18,4.4,0.36);g.fillStyle='rgba(30,40,55,0.9)';g.beginPath();g.ellipse(1.3,0,0.9,0.7,0,0,TAU);g.fill();
  g.strokeStyle='rgba(20,20,24,'+(h.rot>0.6?0.25:0.85)+')';g.lineWidth=h.rot>0.6?0.15:0.32;const ra=T*h.rot*30;
  if(h.rot>0.6){g.fillStyle='rgba(20,20,24,0.18)';g.beginPath();g.arc(0,0,5.7,0,TAU);g.fill();}else{g.beginPath();for(let k=0;k<2;k++){const a=ra+k*Math.PI/2;g.moveTo(-Math.cos(a)*5.6,-Math.sin(a)*5.6);g.lineTo(Math.cos(a)*5.6,Math.sin(a)*5.6);}g.stroke();}
  g.restore();});}
 for(const b of U.tekne)dyn(b.x,b.y,4,()=>{g.save();g.translate(b.x,b.y);g.rotate(b.a);g.fillStyle='#f2f2ee';g.beginPath();g.moveTo(3.6,0);g.lineTo(1.6,1.1);g.lineTo(-3.3,1.1);g.lineTo(-3.3,-1.1);g.lineTo(1.6,-1.1);g.closePath();g.fill();
  g.strokeStyle=sh(b.renk,1);g.lineWidth=0.25;g.stroke();g.fillStyle='#d6cebc';g.fillRect(-2.9,-0.9,1.1,1.8);g.fillStyle='#2a2c30';g.fillRect(-3.8,-0.22,0.5,0.44);g.restore();});});
function ikon(x,y,r,col,ch){g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();g.fillStyle='#fff';g.font='bold '+Math.round(r*1.3)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,x,y+0.5);g.textBaseline='alphabetic';}
HOOK.mini.push((P2,s)=>{const m=mg2;const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y;let yk=null,yd=1e9;
 for(const h of U.heli){const d=Math.hypot(h.pist[0]-px,h.pist[1]-py);if(d<yd){yd=d;yk=h;}}
 if(yk){const[x,y]=P2(yk.pist[0],yk.pist[1]),c=s/2,dx=x-c,dy=y-c,l=Math.hypot(dx,dy),R=c-13;if(l>R){const ex=c+dx/l*R,ey=c+dy/l*R;
  m.fillStyle='#1f6fd1';m.strokeStyle='#fff';m.lineWidth=1.5;m.beginPath();m.arc(ex,ey,7.5,0,TAU);m.fill();m.stroke();
  const ua=Math.atan2(dy,dx);m.beginPath();m.moveTo(ex+Math.cos(ua)*11,ey+Math.sin(ua)*11);m.lineTo(ex+Math.cos(ua+0.5)*7.6,ey+Math.sin(ua+0.5)*7.6);m.lineTo(ex+Math.cos(ua-0.5)*7.6,ey+Math.sin(ua-0.5)*7.6);m.closePath();m.fill();
  m.fillStyle='#fff';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText('H',ex,ey+3.5);}}
 for(const h of U.heli){if(h.olu)continue;for(const q of[h.pist,[h.x,h.y]]){const[x,y]=P2(q[0],q[1]);if(x<-8||y<-8||x>s+8||y>s+8)continue;
  m.fillStyle=q===h.pist?'#1f6fd1':'#ffc61a';m.strokeStyle='#fff';m.lineWidth=1.2;m.beginPath();m.arc(x,y,7,0,TAU);m.fill();m.stroke();m.fillStyle=q===h.pist?'#fff':'#111';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText('H',x,y+3.5);if(Math.hypot(h.x-h.pist[0],h.y-h.pist[1])<4)break;}}
 for(const b of U.tekne){const[x,y]=P2(b.x,b.y);if(x<-6||y<-6||x>s+6||y>s+6)continue;m.fillStyle='#41d0e8';m.strokeStyle='#fff';m.lineWidth=1;m.beginPath();m.arc(x,y,4,0,TAU);m.fill();m.stroke();}});
HOOK.big.push((tp,sc)=>{for(const h of U.heli){const[x,y]=tp(h.pist[0],h.pist[1]);
  g.strokeStyle='rgba(255,210,60,0.9)';g.lineWidth=2.5;g.beginPath();g.arc(x,y,16,0,TAU);g.stroke();ikon(x,y,12,'#1f6fd1','H');
  const ad=W>700?h.ad:h.ad.replace(' Helipisti','');g.font='bold '+(W>700?12:11)+'px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.85)';g.strokeText(ad,x,y+30);g.fillStyle='#bcdcff';g.fillText(ad,x,y+30);
  if(!h.olu&&Math.hypot(h.x-h.pist[0],h.y-h.pist[1])>8){const[a,b]=tp(h.x,h.y);ikon(a,b,6,'#ffc61a','H');}}
 for(const b of U.tekne){const[x,y]=tp(b.x,b.y);ikon(x,y,6,'#1aa7c4','⛵');}});

// ---------------------------------------------------------------- adres arama: helikopter ve tekne
const ARA=[{k:['helikopter','heli','helipist','helipisti','pist','helikopterpisti'],tur:'heli'},{k:['tekne','bot','surat','motor','deniz'],tur:'tekne'}];
const _ara=window.searchAddr;
window.searchAddr=function(q){const r=_ara(q);if(!U.kur)return r;const toks=trn(q).split(' ').filter(t=>t.length>=2);if(!toks.length)return r;
 const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y,ek=[];
 for(const a of ARA){if(!toks.some(t=>a.k.some(w=>w.startsWith(t)&&(t.length>=3||w===t))))continue;
  if(a.tur==='heli')for(const h of U.heli){ek.push({n:h.ad,kind:'Helikopter pisti',x:h.pist[0],y:h.pist[1]});
    if(!h.olu&&Math.hypot(h.x-h.pist[0],h.y-h.pist[1])>8)ek.push({n:'Helikopter ('+h.ad.replace(' Helipisti','')+' pistinden)',kind:'Helikopter',x:h.x,y:h.y});}
  else for(const b of U.tekne)ek.push({n:b.ad+' teknesi',kind:'Sürat teknesi',x:b.x,y:b.y});}
 if(!ek.length)return r;for(const e of ek)e.d=Math.hypot(e.x-px,e.y-py);ek.sort((a,b)=>a.d-b.d);ek[0]={...ek[0],kind:ek[0].kind+' · EN YAKIN'};
 return ek.concat(r).slice(0,8);};

// ---------------------------------------------------------------- arayüz: durum satırı, düğmeler
HOOK.overlay.push(()=>{if(!U.kur||MODE!=='world')return;const st=document.getElementById('status');if(!st)return;let html=null,e=null;
 const o=U.arac;
 if(o){const sp=o.tur==='heli'?Math.hypot(o.vx,o.vy):Math.abs(o.v);
  html=(o.tur==='heli'?'HELİKOPTER':'SÜRAT TEKNESİ')+` <span style="color:#ffd84a">${Math.round(sp*3.6)} km/s</span>`+(o.tur==='heli'?` · irtifa <b>${Math.max(0,Math.round(o.z-hAt(o.x,o.y)))} m</b>`+(o.rot<0.9?' · pervane %'+Math.round(o.rot*100):''):'');e='İN';}
 else if(!player.car&&!player.hidden){const y=yakin();if(y){const cur=st.innerHTML;if(cur!==U.sonHtml){st.innerHTML=cur+' · <span style="color:#41d0e8">'+(isTouch?'BİN':'[E]')+' '+(y.o.tur==='heli'?'helikopter':'tekne')+'</span>';U.sonHtml=st.innerHTML;}e='BİN';}}
 if(html!==null&&st.innerHTML!==U.sonHtml||html!==null&&U.sonX!==html){st.innerHTML=html;U.sonHtml=st.innerHTML;U.sonX=html;}
 if(e&&tbE.textContent!==e)tbE.textContent=e;
 document.body.classList.toggle('yaya3',!o&&!player.car&&!player.hidden);});
{const css=document.createElement('style');css.textContent=`
#tbZip,#tbYuk,#tbAsa{display:none}
body.touch.yaya3:not(.fight) #tbZip{display:flex;right:calc(196px + env(safe-area-inset-right,0px));bottom:calc(86px + env(safe-area-inset-bottom,0px));width:54px;height:54px;font-size:11px}
body.touch.helide #tbYuk{display:flex;right:calc(190px + env(safe-area-inset-right,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));width:64px;height:64px;font-size:12px}
body.touch.helide #tbAsa{display:flex;right:calc(190px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:64px;height:64px;font-size:12px}
body.binek #tbSil,body.binek #tbAtes,body.binek #tbF{display:none!important}
#tbYuk.on,#tbAsa.on,#tbZip.on{background:var(--taksi,#ffc61a);color:#111}`;document.head.appendChild(css);
 const yap=(id,txt,ad)=>{const d=document.createElement('div');d.className='tb';d.id=id;d.textContent=txt;d.setAttribute('role','button');d.setAttribute('aria-label',ad);document.body.appendChild(d);return d;};
 const z=yap('tbZip','ZIPLA','Zıpla');z.addEventListener('pointerdown',e=>{e.preventDefault();U.zipIste=true;z.classList.add('on');setTimeout(()=>z.classList.remove('on'),150);});
 for(const[id,txt,k,ad]of[['tbYuk','YUKARI','yuk','Yüksel'],['tbAsa','AŞAĞI','asa','Alçal']]){const d=yap(id,txt,ad);
  d.addEventListener('pointerdown',e=>{e.preventDefault();U[k]=true;d.classList.add('on');try{d.setPointerCapture(e.pointerId);}catch(_){}});
  const bit=()=>{U[k]=false;d.classList.remove('on');};d.addEventListener('pointerup',bit);d.addEventListener('pointercancel',bit);}}

window.ULASIM={U,aktif:()=>!!U.arac,surus,kam,zemin,bin,in_};
})();
