/* Ulaşım: üç helikopter pisti ve uçan helikopter, paraşüt, denizde yüzme, kıyılarda park halinde tekneler, yayayken zıplama.
   E (dokunmatik: BİN) yakındaki helikoptere ya da tekneye bindirir, yine E indirir.
   Helikopter: W/S ileri-geri, A/D dön, Space yüksel, Shift alçal. Pervane dönmeden kalkmaz; inmek için yere ya da çatıya kon.
   Tekne: W gaz, S geri, A/D dümen, Space fren. İnmek için kıyıya, rıhtıma ya da iskeleye yanaş.
   Havadaki helikopterden E ile atlanır: serbest düşüş (≈190 km/s'te sabitlenir), Space ya da E paraşütü açar; 110 m'de kendiliğinden açılır.
   Paraşüt: W ön askı (hızlı, çok batar), S fren, Space tam fren (yere yakın flare), A/D dön. Kuzeydoğudan poyraz eser.
   Kıyıdan denize yürüyen ya da sudan uzak yerde tekneden inen yüzer: W yüz, A/D dön, Shift hızlı; kıyıya, rıhtıma yüzünce çıkar, tekneye yanaşıp E ile biner.
   Yayayken Space zıplar. Dokunmatik: ZIPLA, helikopterde YUKARI / AŞAĞI düğmeleri; yön çubuğu sürer. */
(function(){
if(typeof HOOK==='undefined')return;
const PISTLER=[
 {ad:'Eminönü Helipisti',la:41.01735,lo:28.97215,renk:[20,24,30],serit:[255,198,26],kiyi:1},   // oyunun başladığı yerin sahili
 {ad:'Yenikapı Helipisti',la:41.0026,lo:28.9548,renk:[26,52,96],serit:[236,238,240]},
 {ad:'Sarayburnu Helipisti',la:41.0152,lo:28.9842,renk:[178,30,36],serit:[244,244,240]}];
// kıyıda park halinde bekleyen tekneler: sürat teknesi ya da balıkçı kayığı (m:'kayik')
const ISKELELER=[
 {ad:'Eminönü',la:41.0178,lo:28.9712,renk:[22,64,140]},
 {ad:'Eminönü',la:41.0184,lo:28.9732,renk:[34,120,180],m:'kayik'},
 {ad:'Sirkeci',la:41.0170,lo:28.9792,renk:[200,40,40]},
 {ad:'Sarayburnu',la:41.0152,lo:28.9878,renk:[236,236,232],m:'kayik'},
 {ad:'Karaköy',la:41.0222,lo:28.9765,renk:[24,26,30]},
 {ad:'Ahırkapı',la:41.0036,lo:28.9830,renk:[230,120,20],m:'kayik'},
 {ad:'Kadırga',la:41.0022,lo:28.9720,renk:[120,40,130]},
 {ad:'Kumkapı',la:41.0008,lo:28.9628,renk:[186,34,34]},
 {ad:'Kumkapı',la:41.0004,lo:28.9652,renk:[40,120,200],m:'kayik'},
 {ad:'Yenikapı',la:40.9963,lo:28.9500,renk:[18,118,108]},
 {ad:'Samatya',la:40.9990,lo:28.9380,renk:[60,140,70],m:'kayik'},
 {ad:'Unkapanı',la:41.0236,lo:28.9600,renk:[226,152,28]},
 {ad:'Fener',la:41.0305,lo:28.9505,renk:[30,60,120],m:'kayik'},
 {ad:'Balat',la:41.0338,lo:28.9465,renk:[200,60,40]},
 // jet skiler
 {ad:'Eminönü',la:41.0181,lo:28.9722,renk:[255,198,26],m:'jet'},
 {ad:'Karaköy',la:41.0216,lo:28.9752,renk:[226,36,60],m:'jet'},
 {ad:'Ahırkapı',la:41.0040,lo:28.9850,renk:[30,140,255],m:'jet'},
 {ad:'Kumkapı',la:41.0006,lo:28.9640,renk:[40,190,110],m:'jet'},
 {ad:'Yenikapı',la:40.9970,lo:28.9520,renk:[255,120,0],m:'jet'}];
const TIP={surat:{acc:9.5,geri:5,vmax:31,vgeri:-7,don:1.05,ad:'sürat teknesi'},kayik:{acc:4.2,geri:3,vmax:12.5,vgeri:-4,don:1.3,ad:'kayık'},jet:{acc:13,geri:4,vmax:24,vgeri:-3.5,don:2.1,ad:'jet ski'}};
const U={kur:false,heli:[],tekne:[],batan:[],fareDon:0,yuzFaz:0,yuzK:0,arac:null,girT:0,kanopi:null,jz:0,jv:0,spBas:false,zipIste:false,yuk:false,asa:false,sesT:0,kopukT:0,sonHtml:'',sonE:''};
const DENIZ=0.0;
const RUZGAR=[-0.8,2.1];   // poyraz: kuzeydoğudan güneybatıya ≈2,2 m/s (oyun y'si güneye artar)

// ---------------------------------------------------------------- yer bulma
function acikYer(x,y,r,sart,menzil=160){for(let rad=0;rad<menzil;rad+=3)for(let k=0;k<(rad?16:1);k++){const a=k/16*TAU+rad*0.37,px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;
 if(!walk(px,py)||(mb(px,py)&2))continue;let ok=true;for(let i=0;i<12&&ok;i++){const b=i/12*TAU;if(!walk(px+Math.cos(b)*r,py+Math.sin(b)*r))ok=false;}
 if(!ok)continue;const q=pushCircle(px,py,r);if(Math.abs(q[0])+Math.abs(q[1])>1e-3)continue;if(sart&&!sart(px,py))continue;return[px,py];}return null;}
// kıyı: 20 m içinde deniz var
const kiyida=(x,y)=>{for(const l of[11,15,20])for(let i=0;i<16;i++){const b=i/16*TAU;if(su(x+Math.cos(b)*l,y+Math.sin(b)*l))return true;}return false;};
// su: kara çokgeni ve iskelelerin dışı. Köprüler (yol maskesi) suyu kapatmaz, tekne altından geçer. Bit 8 kur()'da çizilir.
const su=(x,y)=>x>8&&y>8&&x<WX-8&&y<WY-8&&(mb(x,y)&8)===0;
// tekne yeri: kıyıya (yürünebilir, boş bir noktaya) 6,5 m'den yakın, altı noktası da suda, burnu açık denize bakan bir yer
function suYeri(x,y){for(let rad=0;rad<500;rad+=2)for(let k=0;k<(rad?24:1);k++){const a=k/24*TAU,px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;
 if(!su(px,py)||U.tekne.some(b=>Math.hypot(b.x-px,b.y-py)<14))continue;let kiyi=false;for(const rr of[2.5,3.5,4.5,5.5,6.5]){for(let i=0;i<16&&!kiyi;i++){const b=i/16*TAU,qx=px+Math.cos(b)*rr,qy=py+Math.sin(b)*rr;
  if(walk(qx,qy)){const q=pushCircle(qx,qy,0.45);if(Math.abs(q[0])+Math.abs(q[1])<1e-3)kiyi=true;}}if(kiyi)break;}
 if(!kiyi)continue;let best=-1,ba=0;for(let i=0;i<24;i++){const b=i/24*TAU;if(suSay(px,py,b)!==6)continue;let sc=0;for(const l of[8,14,20,28])if(su(px+Math.cos(b)*l,py+Math.sin(b)*l))sc++;if(sc>best){best=sc;ba=b;}}
 if(best>=3)return[px,py,ba];}return null;}
// bir noktadaki en yüksek yüzey: yer ya da bina / ağaç tepesi (helikopter buna konar)
function zemin(x,y){let top=hAt(x,y);const i=clamp((x/GC)|0,0,GW-1),j=clamp((y/GC)|0,0,GH-1),cell=GRID[j*GW+i];
 for(const r of cell){if(x<r.x0||x>r.x1||y<r.y0||y>r.y1)continue;const bh=hAt((r.x0+r.x1)/2,(r.y0+r.y1)/2);
  for(const p of r.parts){let ic=false;if(p.c)ic=pip(x,y,p.c);else if(p.r)ic=Math.hypot(x-p.x,y-p.y)<p.r*(p.t==='tree'?0.8:1);if(ic)top=Math.max(top,bh+p.top);}}
 return top;}
function inisYeri(x,y,a,denizden){let best=null,bd=1e9;for(const rr of[2.5,3.5,5,6.5,8,10,12])for(let k=0;k<16;k++){const b=a+k/16*TAU,px=x+Math.cos(b)*rr,py=y+Math.sin(b)*rr;
 if(!walk(px,py)||(denizden&&window.KOPRU&&KOPRU.uzerinde(px,py)))continue;const q=pushCircle(px,py,0.45);if(Math.abs(q[0])+Math.abs(q[1])>1e-3)continue;if(rr<bd){bd=rr;best=[px,py];}}
 return best;}

function kur(){if(U.kur||typeof NODES==='undefined'||!NODES.length)return;U.kur=true;
 maskLayer(8,m=>{m.fill(LANDPATH);for(const p of MAPDATA.piers){const[pts]=dec(p,1);if(p[0]===0){polyTo(m,pts);m.fill();}else{m.lineWidth=4;lineTo_(m,pts);m.stroke();}}});
 for(const p of PISTLER){const[x0,y0]=P(p.la,p.lo),q=p.kiyi?(acikYer(x0,y0,7.5,kiyida,260)||acikYer(x0,y0,6,kiyida,260)):(acikYer(x0,y0,8)||acikYer(x0,y0,6));if(!q)continue;
  const h={tur:'heli',ad:p.ad,x:q[0],y:q[1],z:hAt(q[0],q[1]),a:-Math.PI/2,vx:0,vy:0,vz:0,wy:0,rot:0,egim:0,yat:0,hp:100,renk:p.renk,serit:p.serit,faz:0,kfaz:0};
  h.ev=[h.x,h.y,h.a];h.pist=[h.x,h.y];U.heli.push(h);}
 for(const s of ISKELELER){const[x0,y0]=P(s.la,s.lo),q=suYeri(x0,y0);if(!q)continue;
  const m=s.m||'surat',b={tur:'tekne',m,T:TIP[m],ad:s.ad,isim:s.ad+(m==='kayik'?' kayığı':m==='jet'?' jet skisi':' teknesi'),x:q[0],y:q[1],a:q[2],v:0,wy:0,egim:0,yat:0,hp:100,renk:s.renk,faz:Math.random()*9};b.ev=[b.x,b.y,b.a];U.tekne.push(b);}}

// ---------------------------------------------------------------- bin / in
const hepsi=()=>U.heli.concat(U.tekne);
function yakin(){let best=null,bd=1e9;for(const o of hepsi()){if(o.olu||o.dusuyor||o.batiyor)continue;const d=Math.hypot(o.x-player.x,o.y-player.y),r=o.tur==='heli'?6.5:o.m==='jet'?6:9;if(d<r&&d<bd){bd=d;best=o;}}return best?{o:best,d:bd}:null;}
function bin(o){if(window.SILAH&&SILAH.S.elde)SILAH.cek(SILAH.S.elde);
 U.arac=o;player.hidden=true;U.jz=U.jv=0;player.jz=0;document.body.classList.add('binek',o.tur==='heli'?'helide':'teknede');
 tone(o.tur==='heli'?[180,240]:[140,200],0.15,'triangle',0.05);
 if(o.tur==='heli')toast(isTouch?'🚁 Helikopter. Pervane ısınınca YUKARI ile kalk; yön çubuğu ileri gider ve döner, AŞAĞI ile alçal. ATEŞ: makineli.':'🚁 Helikopter. Pervane ısınınca Space ile kalk. W/S ileri-geri, A/D dön, Shift alçal, sol tık / F makineli. Yere ya da çatıya konunca E ile in.','good');
 else{const ad=o.m==='kayik'?'🛶 Balıkçı kayığı':o.m==='jet'?'🌊 Jet ski (≈85 km/s, keskin döner)':'🚤 Sürat teknesi';toast(isTouch?ad+'. Yön çubuğuyla sür; kıyıya yanaşıp in, açıkta inersen denize atlarsın.':ad+'. W gaz, S geri, A/D dümen, Space fren. Kıyıya yanaşıp E ile in; açıkta inersen denize atlarsın.','good');}
 document.body.classList.remove('yuzuyor','parasutte');}
function in_(){const o=U.arac;if(!o)return;
 if(o.tur==='heli'){const ir=o.z-zemin(o.x,o.y);if(ir>2.5){atla(o);return;}if(ir>0.6||Math.hypot(o.vx,o.vy)>3){toast(isTouch?'Önce kon: AŞAĞI ile alçal.':'Önce kon: Shift ile alçal.');return;}}
 else if(Math.abs(o.v)>3.5){toast('Önce yavaşla (Space fren).');return;}
 if(o.tur==='heli'){const gz=zemin(o.x,o.y);if(gz>hAt(o.x,o.y)+1.5){for(const k of[1,-1]){const c=Math.cos(o.a+Math.PI/2*k),s_=Math.sin(o.a+Math.PI/2*k);
   for(const r of[2.8,3.6,4.5]){const x=o.x+c*r,y=o.y+s_*r;if(Math.abs(catiZ(x,y)-gz)<0.6){player.x=x;player.y=y;player.a=o.a;player.hidden=false;U.arac=null;U.pz=gz;U.jv=0;U.tepe=gz;
    document.body.classList.remove('binek','helide','teknede');tone([240,180],0.12,'triangle',0.05);toast('Çatıya indin. Kenardan atlarsan düşersin.');return;}}}}}
 const q=inisYeri(o.x,o.y,o.a+Math.PI/2,o.tur==='tekne');
 if(!q){const c=Math.cos(o.a+Math.PI/2),s_=Math.sin(o.a+Math.PI/2);let wx=o.x+c*2.6,wy=o.y+s_*2.6;if(!su(wx,wy)){wx=o.x-c*2.6;wy=o.y-s_*2.6;}
  if(su(wx,wy)){U.arac=null;document.body.classList.remove('helide','teknede');player.hidden=false;yuzBasla(wx,wy,o.a,true);return;}
  toast(o.tur==='heli'?'Burada inecek yer yok; yere ya da açık bir alana kon.':'Kıyı uzak: rıhtıma ya da iskeleye yanaş.');return;}
 player.x=q[0];player.y=q[1];player.a=o.a;player.hidden=false;U.arac=null;document.body.classList.remove('binek','helide','teknede');tone([240,180],0.12,'triangle',0.05);}
const eskiToggle=window.toggleCar;
window.toggleCar=function(){const o=U.arac;
 if(o&&o.tur==='parasut'){if(o.faz==='serbest')ac(o);else toast('Paraşütle süzülüyorsun: yere, çatıya ya da denize kon.');return;}
 if(o&&o.tur==='yuzme'){const y=yakin();if(y&&y.o.tur==='tekne'&&y.d<5.5)bin(y.o);else toast('Tekneye yanaş (5 m) ya da kıyıya yüz.');return;}
 if(o){in_();return;}
 if(MODE==='world'&&!player.car&&!player.anim&&!fightIntro){const y=yakin();if(y){const nc=nearestCar();if(!nc||Math.hypot(nc.x-player.x,nc.y-player.y)>y.d){bin(y.o);return;}}}
 return eskiToggle.apply(this,arguments);};

// ---------------------------------------------------------------- sürüş
function girdi(up,dn,lf,rt,jOn){let fwd=(up?1:0)-(dn?1:0),turn=(rt?1:0)-(lf?1:0),lift=(keys.Space||U.yuk?1:0)-(keys.ShiftLeft||keys.ShiftRight||U.asa?1:0);
 if(jOn){const jm=Math.hypot(joy.x,joy.y);if(U.arac.tur!=='tekne'){fwd=clamp(-joy.y*1.3,-1,1);turn=clamp(joy.x*1.4,-1,1);}
  else{fwd=joy.y>0.45?-Math.min(1,joy.y*1.3):Math.min(1,jm*1.3);turn=clamp(joy.x*1.5,-1,1);}}
 return{fwd,turn,lift,fren:!!keys.Space||hbTouch};}
function heliAdim(h,dt,g){const bin_=U.arac===h;
 if(h.batiyor){heliBatAdim(h,dt);return;}
 // vurulup hasarı biten helikopter: kuyruk rotoru gider, kendi çevresinde dönerek düşer, dumanla yanar
 if(h.dusuyor){h.wy+=(4.2-h.wy)*Math.min(1,dt*1.2);h.a+=h.wy*dt;h.vz-=(h.terk?10.5:7.5)*dt;h.vx*=1-dt*0.3;h.vy*=1-dt*0.3;h.yat+=(0.35-h.yat)*dt;h.egim+=(-0.2-h.egim)*dt;
  h.x=clamp(h.x+h.vx*dt,12,WX-12);h.y=clamp(h.y+h.vy*dt,12,WY-12);h.z+=h.vz*dt;yanar(h.x-Math.cos(h.a)*3,h.y-Math.sin(h.a)*3,h.z+1.4,dt*14);
  const g2=zemin(h.x,h.y);if(h.z<=g2){h.z=g2;if(su(h.x,h.y)&&!walk(h.x,h.y)){if(window.SILAH)SILAH.patla(h.x,h.y,DENIZ+1,'heli');heliBat(h);}else heliPatla(h);}return;}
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
 if(h.z<=g2+0.05&&su(h.x,h.y)&&!walk(h.x,h.y)){heliBat(h);return;}
 h.z=Math.min(h.z,g2+260);if(!bin_)h.uyar=0;
 if(h.hp<=0){if(h.z-zemin(h.x,h.y)>2){h.dusuyor=1;if(bin_)toast(isTouch?'🔥 Helikopter vuruldu, düşüyor! ATLA!':'🔥 Helikopter vuruldu, düşüyor! E ile paraşütle atla!','bad');}else heliPatla(h);}}
function heliPatla(h){h.olu=1;h.dirilT=40;h.dusuyor=0;parcala(h);shake=Math.max(shake,1);
 if(window.SILAH)SILAH.patla(h.x,h.y,h.z+1,'heli');else explode({x:h.x,y:h.y});
 if(U.arac===h){U.arac=null;document.body.classList.remove('binek','helide','teknede');const[x,y]=freeSpot(h.x,h.y,0.5);player.x=x;player.y=y;player.hidden=false;
  if(window.SILAH)SILAH.yarala(70,'patlama');toast('💥 Helikopter düştü! Kıl payı kurtuldun.','bad');}}
// teknenin altı noktası (burun, kıç, iki yan) suda mı: 6 ise serbest; kıyıya sıkışınca daha açık suya doğru gitmesine izin verilir
function suSay(x,y,a,k=1){const c=Math.cos(a),s=Math.sin(a);let n=0;for(const[l,w]of[[3.4,0],[-3.2,0],[2,1.1],[2,-1.1],[-2.6,1.15],[-2.6,-1.15]])if(su(x+c*l*k-s*w*k,y+s*l*k+c*w*k))n++;return n;}
// köprü ayaklarına çarpma (tekne ve yüzen)
function ayakIt(nx,ny,pay,v){if(!window.KOPRU)return[nx,ny,false];let vur=false;for(const q of KOPRU.K.ayaklar){const dx=nx-q[0],dy=ny-q[1];if(Math.abs(dx)>9||Math.abs(dy)>9)continue;const d=Math.hypot(dx,dy),m=q[2]+pay;if(d<m&&d>1e-3){nx=q[0]+dx/d*m;ny=q[1]+dy/d*m;vur=true;}}return[nx,ny,vur];}
function tekneAdim(b,dt,g){const bin_=U.arac===b;let gaz=0,dum=0,fren=false;if(bin_&&g){gaz=g.fwd;dum=g.turn;fren=g.fren;}
 const T_=b.T;b.v+=(gaz>0?gaz*T_.acc:gaz*T_.geri)*dt;b.v*=Math.max(0,1-dt*(0.18+(gaz?0:0.32)+(fren?1.8:0)));b.v=clamp(b.v,T_.vgeri,T_.vmax);
 const ek=clamp(Math.abs(b.v)/5,0.2,1)*(b.v<-0.3?-1:1);b.wy+=(dum*T_.don*ek-b.wy)*Math.min(1,dt*2.6);b.a+=b.wy*dt;
 const c=Math.cos(b.a),s=Math.sin(b.a);let nx=b.x+c*b.v*dt,ny=b.y+s*b.v*dt;
 for(const f of ferries.concat(ships)){const dx=nx-f.x,dy=ny-f.y,fx=Math.cos(f.a),fy=Math.sin(f.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx,hl=f.L/2+3,hw=f.W/2+1.4;
  if(Math.abs(lx)<hl&&Math.abs(ly)<hw){if(hl-Math.abs(lx)<hw-Math.abs(ly)){const d=Math.sign(lx)*(hl-Math.abs(lx));nx+=fx*d;ny+=fy*d;}else{const d=Math.sign(ly)*(hw-Math.abs(ly));nx+=-fy*d;ny+=fx*d;}
   if(Math.abs(b.v)>6){shake=Math.max(shake,0.5);noise(0.2,0.25);}b.v*=0.5;}}
 {const r=ayakIt(nx,ny,b.m==='jet'?1.1:2.2);if(r[2]){if(Math.abs(b.v)>5){shake=Math.max(shake,0.5);noise(0.2,0.3);}b.v*=0.5;}nx=r[0];ny=r[1];}
 const kk=b.m==='jet'?0.5:1,yeni=suSay(nx,ny,b.a,kk),ul=Math.sign(b.v)||1;if(yeni===6||(su(nx+c*3.4*kk*ul,ny+s*3.4*kk*ul)&&yeni>=suSay(b.x,b.y,b.a,kk))){b.x=nx;b.y=ny;}else{const sp=Math.abs(b.v);b.v*=-0.3;b.wy*=0.5;if(sp>5){shake=Math.max(shake,Math.min(1,sp*0.04));noise(0.2,0.3);}}
 const jet=b.m==='jet',hp=jet?clamp(Math.abs(b.v)/T_.vmax,0,1):0;
 b.egim+=(0.02+0.09*clamp(b.v/T_.vmax,0,1)*(gaz>0?1:0.6)*(b.m==='kayik'?0.5:1)+(jet?Math.sin(performance.now()/110+b.faz)*0.05*hp:0)-b.egim)*Math.min(1,dt*(jet?6:2));
 b.yat+=(-b.wy*(jet?0.42:0.22)*clamp(Math.abs(b.v)/(jet?8:12),0,1)-b.yat)*Math.min(1,dt*(jet?5:3));}
function surus(dt,up,dn,lf,rt,jOn){const o=U.arac,g=girdi(up,dn,lf,rt,jOn);
 if(o.tur==='heli')heliAdim(o,dt,g);else if(o.tur==='tekne')tekneAdim(o,dt,g);else if(o.tur==='parasut')parasutAdim(o,dt,g);else if(o.tur==='dusus')dususAdim(o,dt);else yuzAdim(o,dt,g);
 if(U.arac!==o)return;   // kondu / sudan çıktı: oyuncu yerini kendisi aldı
 player.x=o.x;player.y=o.y;player.a=o.a;player.step=0;if(o.tur==='yuzme')U.yuzFaz+=dt*(0.22+Math.abs(o.v)*0.4);}
function kam(){const o=U.arac,gh=(o.tur==='tekne'||o.tur==='yuzme'?hAt0:hAt)(o.x,o.y);
 if(o.tur==='parasut'){const ac_=o.faz!=='serbest';return{tx:o.x,ty:o.y,dist:ac_?14:8.5,pitch:ac_?0.3:0.5,lookH:o.z-gh+(ac_?3.6:0.6),yawT:o.a,ah:0};}
 if(o.tur==='yuzme')return{tx:o.x,ty:o.y,dist:5.8,pitch:0.2,lookH:DENIZ-gh+0.5,yawT:o.a,ah:0.5};
 if(o.tur==='dusus')return{tx:o.x,ty:o.y,dist:7.5,pitch:0.4,lookH:o.z-gh+0.9,yawT:o.a,ah:0};
 if(o.tur==='heli'){const sp=Math.hypot(o.vx,o.vy);return{tx:o.x,ty:o.y,dist:13+Math.min(16,sp*0.22),pitch:0.3,lookH:o.z-gh+1.6,yawT:o.a,ah:2+Math.min(sp,40)*0.1};}
 return{tx:o.x,ty:o.y,dist:9.5+Math.min(8,Math.abs(o.v)*0.16),pitch:0.2,lookH:DENIZ-gh+1.6,yawT:o.a,ah:2+Math.abs(o.v)*0.08};}

// ---------------------------------------------------------------- paraşüt
// Serbest düşüş: g = 9,81, yüzüstü son hız ≈53 m/s (190 km/s); W ile öne "track" (en çok ≈14 m/s yatay), A/D döner.
// Açılış 2,2 sn sürer (açılma şoku, ≈40-60 m irtifa kaybı); kanopi (kanat tipi, 9 hücre) havada ≈9 m/s ileri, ≈4,6 m/s batar.
// Fren (S) yavaşlatır ve batışı azaltır; tam fren uzun tutulursa kanat stall olur (batış 7,5 m/s).
// Frenin hızla çekilmesi (flare) ileri hızı kaldırma kuvvetine çevirir: iniş yumuşar. Ön askı (W) hızlandırır, çok batırır.
// Dönüşte kanopi yatar, batış artar. Rüzgâr yere göre sürükler. İnişte dikey hız 7 m/s'yi geçerse yaralanırsın.
const G_=9.81,KF=G_/(53*53);
function atla(h){const p={tur:'parasut',faz:'serbest',x:h.x,y:h.y,z:h.z+0.4,vx:h.vx,vy:h.vy,vz:Math.min(0,h.vz),a:h.a,wy:0,yat:0,acT:0,acik:0,fren:0,sonFren:0,stall:0,heli:h,spEski:true};
 // helikopterin yanından düşer, gövdeye çarpmasın
 p.x+=-Math.sin(h.a)*1.6;p.y+=Math.cos(h.a)*1.6;
 U.arac=p;player.hidden=false;document.body.classList.remove('helide');document.body.classList.add('parasutte');
 // pilotsuz kalan helikopter burnunu kaybeder: dönerek, yanarak hızla düşer; karada parçalanıp patlar, denizde batar
 h.dusuyor=1;h.terk=1;h.vz=Math.min(h.vz,-3);
 const ir=Math.round(h.z-zemin(h.x,h.y));noise(0.3,0.12);
 toast(ir>130?(isTouch?'🪂 Atladın! '+ir+' m. AÇ ile paraşütü aç; açmazsan yere çakılırsın.':'🪂 Atladın! '+ir+' m. Space ya da E: paraşütü aç; açmazsan yere çakılırsın. W: öne süzül, A/D: dön.'):'🪂 Alçaktan atladın, paraşüt açılmaya yetişmeyebilir!','good');}
function ac(p){if(p.faz!=='serbest')return;p.faz='aciliyor';p.acT=0;noise(0.4,0.22);tone([90,70],0.3,'sawtooth',0.03);
 toast(isTouch?'Paraşüt açıldı. Yön çubuğu: ileri ön askı, geri fren, yanlar dön. Yere yaklaşınca tam geri çek (flare).':'Paraşüt açıldı. A/D dön, S fren, W ön askı. Yere 5-6 m kala Space ile flare yap.','good');}
function parasutAdim(p,dt,g){const gn=zemin(p.x,p.y),agl=p.z-gn;let fwd=g?g.fwd:0,turn=g?g.turn:0;
 // fareyle yönlendirme: imleç kilitliyken fareyi sağa-sola kaydırmak dönüş ipini çeker
 turn=clamp(turn+clamp(U.fareDon*0.03,-1,1),-1,1);U.fareDon*=Math.max(0,1-dt*5);
 if(p.faz==='serbest'){
  const sp=!!(g&&g.lift>0);if(sp&&!p.spEski)ac(p);p.spEski=sp;   // otomatik açma yok: açmazsan yere çakılırsın
  p.vz+=(-G_+KF*p.vz*p.vz)*dt;
  const ca=Math.cos(p.a),sa=Math.sin(p.a);let rx=p.vx-RUZGAR[0],ry=p.vy-RUZGAR[1];
  rx*=Math.max(0,1-dt*0.22);ry*=Math.max(0,1-dt*0.22);
  const vf=rx*ca+ry*sa;if(fwd>0&&vf<14)rx+=ca*fwd*4*dt,ry+=sa*fwd*4*dt;
  p.vx=rx+RUZGAR[0];p.vy=ry+RUZGAR[1];
  p.wy+=(turn*1.7-p.wy)*Math.min(1,dt*4);p.a+=p.wy*dt;p.yat+=(turn*0.5-p.yat)*Math.min(1,dt*4);}
 else{
  if(p.faz==='aciliyor'){p.acT+=dt;p.acik=clamp(p.acT/2.2,0,1);if(p.acT>=2.2)p.faz='kanopi';}
  // fren: S yarım, Space tam (dokunmatikte yön çubuğunu geri çekmek)
  const fren=clamp(Math.max(fwd<0?-fwd:0,g&&g.lift>0?1:0),0,1),onAski=fwd>0?fwd:0;
  p.fren+=(fren-p.fren)*Math.min(1,dt*5);
  if(p.fren>0.85)p.stall+=dt;else p.stall=Math.max(0,p.stall-dt*2);
  const k=p.acik*p.acik;
  let ileri=9-5.2*p.fren+3.2*onAski,bat=4.6-2.4*p.fren+2.3*onAski+Math.abs(p.wy)*2.2;
  if(p.stall>2.2){ileri=1.5;bat=7.5;}
  // flare: ileri hızın hızla düşmesi kaldırma verir
  const ca=Math.cos(p.a),sa=Math.sin(p.a),hiz=(p.vx-RUZGAR[0])*ca+(p.vy-RUZGAR[1])*sa;
  const dus=Math.max(0,hiz-ileri);
  p.wy+=(turn*(1.15-0.4*p.fren)*k-p.wy)*Math.min(1,dt*2.6);p.a+=p.wy*dt;
  p.yat+=(-p.wy*0.45-p.yat)*Math.min(1,dt*3);
  const hr=p.faz==='aciliyor'?3+k*2:1.6;
  const tx=ca*ileri+RUZGAR[0],ty=sa*ileri+RUZGAR[1];p.vx+=(tx-p.vx)*Math.min(1,dt*hr*0.6);p.vy+=(ty-p.vy)*Math.min(1,dt*hr*0.6);
  const hedefVz=p.faz==='aciliyor'?-(5+(1-p.acik)*14):-bat+Math.min(4,dus*0.9);
  p.vz+=(hedefVz-p.vz)*Math.min(1,dt*(p.faz==='aciliyor'?0.6+p.acik*3:1.4));}
 // hareket ve çarpma (bina duvarı)
 const nx=clamp(p.x+p.vx*dt,8,WX-8),ny=clamp(p.y+p.vy*dt,8,WY-8);
 if(zemin(nx,ny)>p.z+0.3){const sp=Math.hypot(p.vx,p.vy);if(sp>6){shake=Math.max(shake,0.5);noise(0.2,0.25);if(dusmeHasar((sp-6)*4,'Duvara çarptın!'))return;}p.vx*=-0.15;p.vy*=-0.15;}
 else{p.x=nx;p.y=ny;}
 p.z+=p.vz*dt;const g2=zemin(p.x,p.y);
 if(p.z<=g2)kondu(p,g2);}
// düşme hasarı yeleğe bakmaz. Ölürse (can dolup hastanede uyanır) paraşüt / yüzme biter
function dusmeHasar(d,msg){if(d<=0||!window.SILAH)return false;const z=state.zirh,can0=player.hp;state.zirh=0;SILAH.yarala(d,'dusme');state.zirh=z;
 if(player.hp>can0){U.arac=null;document.body.classList.remove('binek','parasutte','yuzuyor');return true;}
 if(msg)toast(msg+' −'+Math.round(d)+' can','bad');return false;}
function kondu(p,g2){const darbe=-p.vz,yatay=Math.hypot(p.vx-RUZGAR[0],p.vy-RUZGAR[1]);U.kanopi={x:p.x,y:p.y,z:g2,a:p.a,t:2.5,acik:p.acik};
 if(su(p.x,p.y)&&!walk(p.x,p.y)){kopuk(p.x,p.y,1.2,2,3);noise(0.35,0.3);
  yuzBasla(p.x,p.y,p.a,false);if(darbe>30&&dusmeHasar((darbe-30)*5,'Suya sert çarptın!'))return;toast('🌊 Denize kondun. Yüzerek kıyıya ya da bir tekneye git.','good');return;}
 let x=p.x,y=p.y,cati=g2>hAt(x,y)+1.5&&catiZ(x,y)>=g2-0.3;
 if(cati){U.pz=g2;U.jv=0;U.tepe=g2;}   // çatıya konan çatıda kalır: yürüyebilir, kenardan atlayabilir
 else if(!walk(x,y)){const q=inisYeri(x,y,p.a)||freeSpot(x,y,0.5);x=q[0];y=q[1];}
 U.arac=null;document.body.classList.remove('binek','parasutte');player.x=x;player.y=y;player.a=p.a;player.hidden=false;
 const d=Math.max(0,darbe-7)*9+Math.max(0,yatay-11)*3;shake=Math.max(shake,Math.min(1,darbe*0.05));noise(0.15,0.2);
 if(darbe>22&&p.acik<0.5){dusmeHasar(9999,'Paraşüt açılmadı, yere çakıldın!');toast('💀 Paraşüt açılmadı, yere çakıldın!','bad');return;}   // serbest düşüşte yere çarpmak öldürür
 if(d>0)dusmeHasar(d,darbe>25?'Paraşüt tam açılmadan yere çakıldın!':'Sert iniş!');
 else toast(cati?'🪂 Çatıya kondun. Çatılarda yürüyebilirsin; kenardan atlarsan düşersin.':yatay<6&&darbe<3.5?'🪂 Tüy gibi indin!':'🪂 Yere indin.','good');}

// ---------------------------------------------------------------- yüzme
// Kulaç ≈1,5 m/s, Shift ile ≈2,5 m/s; S geri. Dalgayla iner kalkar. Vapura ve gemiye çarpmaz, iter.
// Kıyıya, rıhtıma ya da iskeleye yüzünce çıkar; 5 m içindeki tekneye E ile biner.
function yuzBasla(x,y,a,atladi){U.arac={tur:'yuzme',x,y,a,v:0,wy:0};player.hidden=false;player.x=x;player.y=y;
 document.body.classList.add('binek','yuzuyor');document.body.classList.remove('parasutte','helide','teknede');
 kopuk(x,y,0.8,1.4,2.2);noise(0.3,0.22);
 if(atladi&&!U.yuzUyar){U.yuzUyar=1;toast(isTouch?'🌊 Denizdesin. Yön çubuğuyla yüz; kıyıya varınca çıkarsın, tekneye yanaşınca BİN.':'🌊 Denizdesin. W yüz, A/D dön, Shift hızlı. Kıyıya yüzünce çıkarsın; tekneye yanaşıp E ile binersin.','good');}}
function yuzAdim(o,dt,g){const kos=keys.ShiftLeft||keys.ShiftRight||(joy.id!==null&&Math.hypot(joy.x,joy.y)>0.92);
 const hedef=g.fwd>0?g.fwd*(kos?2.5:1.5):g.fwd*0.6;o.v+=(hedef-o.v)*Math.min(1,dt*1.6);
 o.wy+=(g.turn*1.7-o.wy)*Math.min(1,dt*5);o.a+=o.wy*dt;
 const c=Math.cos(o.a),s=Math.sin(o.a);let nx=o.x+c*o.v*dt,ny=o.y+s*o.v*dt;
 for(const f of ferries.concat(ships)){const dx=nx-f.x,dy=ny-f.y,fx=Math.cos(f.a),fy=Math.sin(f.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx,hl=f.L/2+1,hw=f.W/2+0.8;
  if(Math.abs(lx)<hl&&Math.abs(ly)<hw){if(hl-Math.abs(lx)<hw-Math.abs(ly)){const d=Math.sign(lx)*(hl-Math.abs(lx));nx+=fx*d;ny+=fy*d;}else{const d=Math.sign(ly)*(hw-Math.abs(ly));nx+=-fy*d;ny+=fx*d;}}}
 for(const b of U.tekne){const dx=nx-b.x,dy=ny-b.y,d=Math.hypot(dx,dy),m=b.m==='jet'?1.4:2.2;if(d<m&&d>1e-3){nx=b.x+dx/d*m;ny=b.y+dy/d*m;}}
 {const r=ayakIt(nx,ny,0.5);nx=r[0];ny=r[1];}
 if(su(nx,ny)){o.x=nx;o.y=ny;}
 else if(walk(nx,ny)){const q=pushCircle(nx+c*0.6,ny+s*0.6,0.4);if(Math.abs(q[0])+Math.abs(q[1])<0.3&&walk(nx+c*0.6+q[0],ny+s*0.6+q[1])){cik(nx+c*0.6+q[0],ny+s*0.6+q[1],o.a);return;}o.v=0;}
 else o.v=0;
 if(Math.abs(o.v)>0.6&&(o.kT=(o.kT||0)-dt)<=0){o.kT=0.35;kopuk(o.x-c*0.6,o.y-s*0.6,0.3,1.1,0.9);}}
function cik(x,y,a){U.arac=null;document.body.classList.remove('binek','yuzuyor');player.x=x;player.y=y;player.a=a;player.hidden=false;noise(0.12,0.1);toast('Kıyıya çıktın.');}

// ---------------------------------------------------------------- çatılar, araba üstü, tırmanma
// U.pz: ayakların mutlak yüksekliği. Zemin ya da altındaki çatı / araba tavanı (0,5 m'den alçaksa basılır, yüksekse duvardır).
// Çatı kenarından yürüyüp çıkınca düşersin; 4,5 m'den yüksek düşüş can götürür, 15-20 m'den öldürür. Denize düşersen yüzersin.
// Space: araba önündeyse üstüne sıçrar, bina duvarına bakıyorsan çatıya tırmanır (S ile bırakırsın), yoksa zıplar.
function catiZ(x,y){let top=-1e9;const i=clamp((x/GC)|0,0,GW-1),j=clamp((y/GC)|0,0,GH-1),cell=GRID[j*GW+i];
 for(const r of cell){if(x<r.x0||x>r.x1||y<r.y0||y>r.y1)continue;let bh=null;
  for(const p of r.parts){if(p.t==='tree')continue;let ic=false;if(p.c)ic=pip(x,y,p.c);else if(p.r)ic=Math.hypot(x-p.x,y-p.y)<p.r;if(ic){if(bh===null)bh=hAt((r.x0+r.x1)/2,(r.y0+r.y1)/2);top=Math.max(top,bh+p.top);}}}
 return top;}
function aracTepe(c){if(c.ustH)return c.ustH;const m=c.m||{},A=window.ARAC&&m.mesh&&ARAC.modeller[m.mesh];let h=c.type==='bus'?3.1:c.type==='moto'?0:1.42;
 if(A&&A.boy){h=(m.H||A.boy[1]*c.L/A.boy[0])*0.96;c.ustH=h;}return h;}
function aracUst(x,y){let best=null;for(const c of cars){if(c.type==='moto')continue;const dx=x-c.x,dy=y-c.y;if(Math.abs(dx)>c.L||Math.abs(dy)>c.L)continue;
  const fx=Math.cos(c.a),fy=Math.sin(c.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;if(Math.abs(lx)<c.L/2-0.1&&Math.abs(ly)<c.Wd/2-0.05){const z=hAt(c.x,c.y)+aracTepe(c);if(!best||z>best.z)best={z,c};}}
 return best;}
function destek(x,y,pz){let z=hAt(x,y),car=null;const r=catiZ(x,y);if(r>z&&r<=pz+0.5)z=r;const a=aracUst(x,y);if(a&&a.z>z&&a.z<=pz+0.5){z=a.z;car=a.c;}return{z,car};}
// index.html yayanın adımını buna sorar: yerdeyken bildiğimiz walk, yüksekteyken yalnız daha yüksek bina duvarı engeldir
function yurur(x,y){if(U.tir)return false;const pz=U.pz;if(pz==null||pz-hAt(player.x,player.y)<0.5)return walk(x,y);return catiZ(x,y)<=pz+0.45;}
const engel=(x,y)=>!walk(x,y)||pushCircle(x,y,0.05).some(v=>v);   // bina duvarı (maske ya da çarpışma kutusu)
const ustte=c=>U.pz!=null&&U.pz>=hAt(c.x,c.y)+aracTepe(c)-0.35;
function dikey(dt,zip,yaya){const gz=hAt(player.x,player.y);if(U.pz==null){U.pz=gz;U.tepe=gz;U.jv=0;}
 if(U.tir){const t=U.tir;player.x=t.x;player.y=t.y;player.a=t.a;U.tirF+=dt;U.pz+=4.2*dt;
  if((keys.KeyS||keys.ArrowDown)&&U.pz-gz>0.6){U.tir=null;U.jv=0;U.tepe=U.pz;}
  else if(U.pz>=t.z){player.x=t.ex;player.y=t.ey;U.pz=t.z;U.tepe=t.z;U.tir=null;U.jv=0;tone([330,440],0.08,'triangle',0.03);}
  player.jz=U.pz-hAt(player.x,player.y);return;}
 // altındaki araba giderse oyuncu da onunla gider (döner)
 const uc=U.ustCar;if(uc&&cars.includes(uc)&&U.jv===0){if(U.ucx!=null){player.x+=uc.x-U.ucx;player.y+=uc.y-U.ucy;const da=angDiff(uc.a,U.uca);
   if(da){const dx=player.x-uc.x,dy=player.y-uc.y,c=Math.cos(da),s=Math.sin(da);player.x=uc.x+dx*c-dy*s;player.y=uc.y+dx*s+dy*c;player.a+=da;}}U.ucx=uc.x;U.ucy=uc.y;U.uca=uc.a;}else U.ucx=null;
 const d=destek(player.x,player.y,U.pz),yerde=U.jv===0&&U.pz<=d.z+0.5;
 if(zip&&yerde){const c=Math.cos(player.a),s=Math.sin(player.a);let v=5.4,ne='zipla';
  for(let r=0.5;r<=1.9&&ne==='zipla';r+=0.2){const a=aracUst(player.x+c*r,player.y+s*r);if(a&&a.z>d.z+0.4&&a.z-d.z<3.4){v=Math.sqrt(2*15*(a.z-d.z+0.45));ne='araba';}}
  if(ne==='zipla')for(let r=0.35;r<=1.25;r+=0.15){const x=player.x+c*r,y=player.y+s*r;if(!engel(x,y))continue;const z=catiZ(x,y);if(z>d.z+1.7){const ex=x+c*0.9,ey=y+s*0.9,ez=catiZ(ex,ey);
   if(Math.abs(ez-z)<0.8&&z-d.z<80){U.tir={x:x-c*0.36,y:y-s*0.36,a:Math.atan2(s,c),z:Math.max(z,ez),ex,ey};U.tirF=0;U.pz=d.z;ne='tir';
    if(!U.tirUyar){U.tirUyar=1;toast('🧗 Duvara tırmanıyorsun. S ile bırakırsın.');}}break;}}
  if(ne!=='tir'){U.jv=v;U.pz=d.z;U.tepe=d.z;tone(ne==='araba'?[260,390]:[300,430],0.06,'triangle',0.03);}
  else{player.jz=U.pz-gz;return;}}
 if(U.jv!==0||U.pz>d.z+0.5){U.jv-=15*dt;U.pz+=U.jv*dt;U.tepe=Math.max(U.tepe,U.pz);
  if(su(player.x,player.y)&&!walk(player.x,player.y)&&U.pz<=DENIZ+0.2){const yuk=U.tepe-DENIZ;U.pz=null;U.jv=0;player.jz=0;
   for(let k=0;k<3;k++)kopuk(player.x+(Math.random()-0.5)*1.5,player.y+(Math.random()-0.5)*1.5,0.9,1.8,2.6);noise(0.4,0.3);yuzBasla(player.x,player.y,player.a,true);
   if(yuk>6)toast('🌊 '+Math.round(yuk)+' m yüksekten denize düştün!','good');return;}
  const d2=destek(player.x,player.y,U.pz-U.jv*dt);
  if(U.pz<=d2.z){const dus=U.tepe-d2.z;U.pz=d2.z;U.jv=0;U.tepe=d2.z;
   if(dus>4.5){shake=Math.max(shake,Math.min(1,dus*0.04));noise(0.15,0.25);dusmeHasar((dus-4.5)*9,dus>12?'Yüksekten düştün!':'Sert düştün!');}else if(dus>1.6)noise(0.06,0.08);}}
 else{U.pz=d.z;U.tepe=d.z;}
 U.ustCar=U.jv===0&&Math.abs(U.pz-d.z)<0.05?d.car:null;
 player.jz=U.pz-hAt(player.x,player.y);}
function tirmanPoz(t){const H={},k=Math.sin(t*7);for(const[s,ad]of[[1,'Left'],[-1,'Right']]){const q=s*k;
 H[ad+'Arm']=[s*0.25,0.9,0.35+0.1*q];H[ad+'ForeArm']=[s*0.1,0.75+0.25*q,0.6];H[ad+'UpLeg']=[s*0.12,-0.7,0.6+0.3*q];H[ad+'Leg']=[s*0.05,-1,-0.2];}return H;}

// ---------------------------------------------------------------- her kare
HOOK.tick.push(dt=>{kur();if(!U.kur)return;
 // yaya dikey hareket: zıplama, araba ve çatı üstünde durma, duvara tırmanma, yüksekten düşme
 const serbest=!player.car&&!U.arac&&!player.hidden,yaya=serbest&&!player.anim&&!fightIntro&&!(player.knock>0);
 const zipBas=(keys.Space&&!U.spBas)||U.zipIste;U.spBas=!!keys.Space;U.zipIste=false;
 if(!serbest){U.pz=null;U.jv=0;U.tir=null;U.ustCar=null;U.ucx=null;player.jz=0;}
 else dikey(dt,yaya&&zipBas,yaya);
 U.jz=player.jz;
 // kıyıdan denize yürüyen suya atlar: önü yürünemez, 1,2 m ötesi deniz
 const hareket=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||(joy.id!==null&&Math.hypot(joy.x,joy.y)>0.3);
 if(yaya&&hareket&&player.jz<0.05&&U.jv===0&&!U.tir){const c=Math.cos(player.a),s=Math.sin(player.a);
  if(!walk(player.x+c*0.7,player.y+s*0.7)&&su(player.x+c*1.6,player.y+s*1.6)){U.girT+=dt;const z=hAt(player.x,player.y),yuksek=z-DENIZ>1.3;if(U.girT>(yuksek?0.7:0.25)){U.girT=0;   // köprüde korkuluğa bir an yaslanmak düşürmesin
   if(yuksek)dususBasla(player.x+c*0.9,player.y+s*0.9,z,player.a);else yuzBasla(player.x+c*2.2,player.y+s*2.2,player.a,true);}}else U.girT=0;}else U.girT=0;
 batanAdim(dt);
 // paraşütteyken ya da yüzerken başka bir şey oyuncuyu taşıdıysa (vurulup hastanede uyanmak gibi) bitir
 {const o=U.arac;if(o&&(o.tur==='parasut'||o.tur==='yuzme'||o.tur==='dusus')&&Math.hypot(player.x-o.x,player.y-o.y)>4){U.arac=null;document.body.classList.remove('binek','parasutte','yuzuyor','kanopi');}}
 document.body.classList.toggle('kanopi',!!(U.arac&&U.arac.tur==='parasut'&&U.arac.faz!=='serbest'));
 if(U.kanopi){U.kanopi.t-=dt;if(U.kanopi.t<=0)U.kanopi=null;}
 // binilmemiş helikopter ve tekneler: yavaşlar, uzaktaysa yerine döner
 if(U.heli.some(h=>h.asker&&h.olu&&h.dirilT<30)){for(const h of U.heli)if(h.asker&&h.olu&&h.dirilT<30&&h.o&&h.o.parent)h.o.parent.remove(h.o);U.heli=U.heli.filter(h=>!(h.asker&&h.olu&&h.dirilT<30));}
 for(const h of U.heli){if(h.olu){h.dirilT-=dt;if(h.asker)continue;if(h.dirilT<=0){Object.assign(h,{olu:0,hp:100,x:h.ev[0],y:h.ev[1],a:h.ev[2],z:hAt(h.ev[0],h.ev[1]),vx:0,vy:0,vz:0,wy:0,rot:0,yat:0,egim:0,dusuyor:0,terk:0,batiyor:null});}continue;}
  if(U.arac!==h){if(h.ai&&!h.dusuyor&&!h.batiyor)continue;heliAdim(h,dt,null);if(h.asker)continue;if(h.olu||h.dusuyor||h.batiyor)continue;if(Math.hypot(h.x-player.x,h.y-player.y)>700&&Math.hypot(h.x-h.ev[0],h.y-h.ev[1])>5&&h.z-zemin(h.x,h.y)<0.5)Object.assign(h,{x:h.ev[0],y:h.ev[1],a:h.ev[2],z:hAt(h.ev[0],h.ev[1]),vx:0,vy:0,vz:0,hp:100});}}
 for(const b of U.tekne)if(U.arac!==b){tekneAdim(b,dt,null);if(Math.hypot(b.x-player.x,b.y-player.y)>700&&Math.hypot(b.x-b.ev[0],b.y-b.ev[1])>5)Object.assign(b,{x:b.ev[0],y:b.ev[1],a:b.ev[2],v:0});}
 // pervane ve motor sesi
 U.sesT-=dt;if(U.sesT<=0){let best=0;for(const h of U.heli){if(h.olu||h.rot<0.08)continue;const d=Math.hypot(h.x-player.x,h.y-player.y);best=Math.max(best,h.rot*Math.max(0,1-d/180));}
  const b=U.arac&&U.arac.tur==='tekne'?U.arac:null;
  const pa=U.arac&&U.arac.tur==='parasut'?U.arac:null;
  if(pa&&pa.faz==='serbest'){U.sesT=0.06;noise(0.09,Math.min(0.09,-pa.vz*0.0018));}
  else if(best>0.02){U.sesT=1/(5+best*13);noise(0.05,0.11*best);}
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
// balıkçı kayığı: iki ucu sivri ahşap gövde, renkli bordo şeridi, küçük dümen evi ve tente
function kayikMesh(b){const gr=new THREE.Group(),G=R3.G;
 const sh=new THREE.Shape();const P_=[[-3.0,0],[-2.5,-0.82],[-1.0,-1.08],[1.0,-1.08],[2.6,-0.78],[3.3,0],[2.6,0.78],[1.0,1.08],[-1.0,1.08],[-2.5,0.82]];
 sh.moveTo(P_[0][0],P_[0][1]);for(let i=1;i<P_.length;i++)sh.lineTo(P_[i][0],P_[i][1]);sh.closePath();
 const ext=(d)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:0.06,bevelSize:0.06,bevelSegments:1,steps:1});g.rotateX(Math.PI/2);return g;};
 const govde=new THREE.MeshPhongMaterial({color:0xf4f1e8,shininess:30}),renk=new THREE.MeshPhongMaterial({color:rgb3(b.renk),shininess:30}),ahsap=mat3([128,86,50]),koyu=mat3([60,44,30]);
 const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,gol=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=gol;gr.add(o);return o;};
 add(ext(0.85),govde,0,0.55,0);add(ext(0.22),renk,0,0.5,0,1.02,1,1.03,false);add(ext(0.06),ahsap,0,0.62,0,1.03,1,1.04,false);
 add(G.box,ahsap,0,0.58,0,5.2,0.05,1.7,false);                                        // güverte
 add(G.box,govde,-0.6,1.05,0,1.3,0.95,1.25);add(G.box,mat3([40,60,80]),-0.05,1.22,0,0.04,0.38,0.9,false); // dümen evi + cam
 add(G.box,renk,-0.6,1.56,0,1.45,0.08,1.4);                                           // dam
 for(const z of[-0.9,0.9])add(G.cyl,koyu,-2.2,1.25,z,0.035,1.3,0.035,false);add(G.box,mat3([210,60,40]),-2.2,1.92,0,0.95,0.05,1.9,false); // tente
 add(G.cyl,koyu,1.9,1.4,0,0.05,1.8,0.05);                                             // direk
 for(let i=0;i<3;i++)add(G.cyl,mat3([230,130,40]),2.5-i*0.4,0.7,0.95-((i%2)*1.9),0.12,0.12,0.12,false); // şamandıra
 return gr;}
// kanat tipi paraşüt: 9 hücre, yay biçimli, kırmızı-beyaz; askı ipleri koşum noktasında birleşir
// grubun kökü iplerin birleştiği yer (pilotun omuz hizası): kanopi yatınca ve öne eğilince ipler pilotta kalır
function kanopiMesh(){const gr=new THREE.Group(),ic=new THREE.Group(),n=9,span=8.6,chord=3.1,R=6.2,K=new THREE.Group();ic.position.y=6.25;gr.add(ic);ic.add(K);
 const m=[new THREE.MeshLambertMaterial({color:0xd8202e,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0xf4f1ea,side:THREE.DoubleSide}),new THREE.MeshLambertMaterial({color:0x1d3f8a,side:THREE.DoubleSide})];
 for(let i=0;i<n;i++){const t=(i+0.5)/n-0.5,ang=t*span/R;const c=new THREE.Mesh(new THREE.BoxGeometry(chord,0.42,span/n*1.03),m[i===4?2:i%2]);
  c.position.set(0,Math.cos(ang)*R-R,Math.sin(ang)*R);c.rotation.x=ang;c.castShadow=true;K.add(c);
  const on=new THREE.Mesh(new THREE.CylinderGeometry(0.21,0.21,span/n*1.03,8,1,false,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),m[i===4?2:i%2]);
  on.position.copy(c.position);on.position.x+=chord/2;on.rotation.x=ang;K.add(on);}
 const P=[];for(let i=0;i<=n;i++){const t=i/n-0.5,ang=t*span/R,y=Math.cos(ang)*R-R-0.21,z=Math.sin(ang)*R;for(const x of[chord*0.42,0,-chord*0.42])P.push(x,y,z,0.05,-6.25,z*0.05);}
 const ip=new THREE.BufferGeometry();ip.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 const ipl=new THREE.LineSegments(ip,new THREE.LineBasicMaterial({color:0x2a2a2a,transparent:true,opacity:0.7}));ic.add(ipl);
 gr.userData={K,ipl};return gr;}
function kopukKur(sc){kopukler=[];const geo=new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2);
 for(let i=0;i<48;i++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.visible=false;m.renderOrder=2;sc.add(m);kopukler.push({m,t:0,max:1,r:1});}}
function kopuk(x,y,r,sure,buyu){if(!kopukler)return;const k=kopukler.find(q=>q.t<=0);if(!k)return;k.x=x;k.y=y;k.r=r;k.t=k.max=sure;k.g=buyu;k.m.visible=true;}

// ---------------------------------------------------------------- iskelet: kol ve bacakları hedef yöne çevir
// Hedefler modelin kendi çerçevesinde: +y baş, +z göğsün baktığı yön, +x karakterin solu. Önce ata kemikler.
const COCUK={LeftArm:'LeftForeArm',LeftForeArm:'LeftHand',RightArm:'RightForeArm',RightForeArm:'RightHand',LeftUpLeg:'LeftLeg',LeftLeg:'LeftFoot',RightUpLeg:'RightLeg',RightLeg:'RightFoot'};
const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion(),_v1=new THREE.Vector3(),_v2=new THREE.Vector3();
function kemikYon(o,H){const K=o.userData&&o.userData.kr;if(!K)return false;const M=K.M;
 if(!M.ix){M.ix={};M.kemik.forEach((k,i)=>{M.ix[k.ad.replace('mixamorig:','')]=i;});}
 const ic=K.kem[K.kok].parent&&K.kem[K.kok].parent.parent;if(!ic)return false;
 o.updateMatrixWorld(true);ic.getWorldQuaternion(_q3);
 for(const ad in H){const i=M.ix[ad],ci=M.ix[COCUK[ad]];if(i===undefined||ci===undefined)continue;const b=K.kem[i];
  _v1.copy(K.kem[ci].position).normalize();b.getWorldQuaternion(_q1);_v1.applyQuaternion(_q1);
  _v2.fromArray(H[ad]).normalize().applyQuaternion(_q3);
  _q2.setFromUnitVectors(_v1,_v2).multiply(_q1);b.parent.getWorldQuaternion(_q1).invert();b.quaternion.copy(_q1.multiply(_q2));b.updateMatrixWorld(true);}
 return true;}
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];};
const karis=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
// serbest stil kulaç: kollar yel değirmeni gibi döner (suyun içinde çekiş, dışarıda dirsek yüksek geri dönüş), bacaklar çırpar
function kulacPoz(f){const H={};
 for(const[s,ad]of[[1,'Left'],[-1,'Right']]){const th=((f+(s>0?0:0.5))%1)*TAU;let ust,alt;
  if(th<Math.PI){ust=nrm([s*0.2,Math.cos(th),Math.sin(th)]);alt=nrm([ust[0],ust[1],ust[2]+0.35]);}
  else{const u=(th-Math.PI)/Math.PI;ust=nrm([s*0.75*Math.sin(u*Math.PI),Math.cos(th),Math.sin(th)*0.7]);alt=nrm(karis([s*0.06,0.55,0.85],ust,u*u));}
  H[ad+'Arm']=ust;H[ad+'ForeArm']=alt;}
 for(const[s,ad]of[[1,'Left'],[-1,'Right']]){const k=Math.sin(f*TAU*3+(s>0?0:Math.PI));H[ad+'UpLeg']=[s*0.07,-1,k*0.2];H[ad+'Leg']=[s*0.05,-1,k*0.2-0.16-0.12*Math.max(0,k)];}
 return H;}
// suda dik durma: kollar yanda yatay kürek çeker, bacaklar çırpma (yumurta çırpıcı)
function suDurPoz(t){const H={},w=t*TAU*0.8;
 for(const[s,ad]of[[1,'Left'],[-1,'Right']]){H[ad+'Arm']=[s*0.9,-0.3,0.35];H[ad+'ForeArm']=[s*(0.3+0.5*Math.sin(w)),-0.15,0.9];
  const p=w*1.2+(s>0?0:Math.PI);H[ad+'UpLeg']=[s*0.35,-0.8,0.5];H[ad+'Leg']=[s*(0.25+0.2*Math.cos(p)),-1,-0.15+0.3*Math.sin(p)];}
 return H;}
// paraşütte: serbest düşüşte kollar ve bacaklar açık (kutu duruşu); kanopi altında eller fren iplerinde
function dususPoz(serb,t){const H={};for(const[s,ad]of[[1,'Left'],[-1,'Right']]){
 if(serb==='kutu'){H[ad+'Arm']=[s*0.9,0.45,-0.25];H[ad+'ForeArm']=[s*0.35,0.9,-0.25];H[ad+'UpLeg']=[s*0.3,-1,-0.1];H[ad+'Leg']=[s*0.25,-0.45,-0.85];}
 else if(serb==='kanopi'){H[ad+'Arm']=[s*0.35,1,0.12];H[ad+'ForeArm']=[s*0.12,1,0.05];H[ad+'UpLeg']=[s*0.06,-1,0.12];H[ad+'Leg']=[s*0.05,-1,0.05];}
 else{const k=Math.sin(t*9+(s>0?0:Math.PI));H[ad+'Arm']=[s*0.7,0.6+0.3*k,0.3];H[ad+'ForeArm']=[s*0.3,0.9,0.4];H[ad+'UpLeg']=[s*0.12,-1,0.3*k];H[ad+'Leg']=[s*0.08,-1,-0.3];}}
 return H;}
// jet skide oturur: dizler önde, eller gidonda
function oturPoz(){const H={};for(const[s,ad]of[[1,'Left'],[-1,'Right']]){H[ad+'Arm']=[s*0.3,-0.8,0.55];H[ad+'ForeArm']=[s*0.15,-0.2,1];H[ad+'UpLeg']=[s*0.22,-0.35,1];H[ad+'Leg']=[s*0.05,-1,-0.15];}return H;}

// ---------------------------------------------------------------- ateş, duman, enkaz (3D)
const ENKAZ=[];let ATES=null;
function yumusakDoku(ic,dis){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g_=x.createRadialGradient(32,32,0,32,32,32);
 g_.addColorStop(0,ic);g_.addColorStop(0.4,dis);g_.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g_;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function atesKur(sc){ATES={f:[],d:[]};const tf=yumusakDoku('rgba(255,244,210,1)','rgba(255,130,30,0.85)'),td=yumusakDoku('rgba(70,68,66,0.9)','rgba(90,88,86,0.5)');
 for(let i=0;i<50;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tf,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));s.visible=false;sc.add(s);ATES.f.push({s,t:0});}
 for(let i=0;i<70;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:td,transparent:true,depthWrite:false}));s.visible=false;sc.add(s);ATES.d.push({s,t:0});}}
function parcacik(tur,x,y,z,r,sure,vz){if(!ATES)return;const p=(tur==='f'?ATES.f:ATES.d).find(q=>q.t<=0);if(!p)return;
 Object.assign(p,{x,y,z,r,t:sure,max:sure,vz,vx:(Math.random()-0.5)*0.8+RUZGAR[0]*(tur==='d'?0.6:0.1),vy:(Math.random()-0.5)*0.8+RUZGAR[1]*(tur==='d'?0.6:0.1)});p.s.visible=true;}
function yanar(x,y,z,k){if(Math.random()<k)parcacik('f',x+(Math.random()-0.5)*1.4,y+(Math.random()-0.5)*1.4,z+0.2,1+Math.random()*1.2,0.45+Math.random()*0.35,2.2+Math.random()*1.5);
 if(Math.random()<k*0.6)parcacik('d',x,y,z+1.2,1.4,3.5+Math.random()*2,2+Math.random());}
// helikopter parçalanır: her parça dünyaya bırakılır, yanık renge döner, savrulur, sekip durur; gövde bir süre yanar
function parcala(h){const o=h.o;if(!o)return;const sc=R3.scene;o.updateMatrixWorld(true);const ud=o.userData,kids=o.children.slice();
 kids.forEach((c,i)=>{if(c===ud.disk){o.remove(c);return;}sc.attach(c);
  c.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();if(m.material.color)m.material.color.multiplyScalar(i===0?0.4:0.3);if(m.material.emissive)m.material.emissive.setScalar(0);m.material.opacity=1;m.material.transparent=false;m.castShadow=true;});
  const dx=c.position.x-h.x,dz=c.position.z-h.y,l=Math.hypot(dx,dz)||1,g=i===0?1.5:5+Math.random()*10;
  ENKAZ.push({o:c,vx:dx/l*g+h.vx*0.4+(Math.random()-0.5)*4,vy:dz/l*g+h.vy*0.4+(Math.random()-0.5)*4,vz:(i===0?2:4)+Math.random()*(i===0?2:10),
   wx:(Math.random()-0.5)*(i===0?1.5:9),wy:(Math.random()-0.5)*(i===0?1.5:9)+(c===ud.rotor?12:0),wz:(Math.random()-0.5)*(i===0?1.5:9),t:35,yanar:i===0?18:Math.random()<0.25?6:0});});
 sc.remove(o);h.o=null;}
function enkazAdim(dt){const sc=R3.scene;
 for(let i=ENKAZ.length-1;i>=0;i--){const e=ENKAZ[i],o=e.o,p=o.position;e.t-=dt;
  if(!e.dur){e.vz-=9.81*dt;p.x+=e.vx*dt;p.z+=e.vy*dt;p.y+=e.vz*dt;o.rotation.x+=e.wx*dt;o.rotation.y+=e.wy*dt;o.rotation.z+=e.wz*dt;
   const deniz=su(p.x,p.z)&&!walk(p.x,p.z),gz=deniz?DENIZ:zemin(p.x,p.z);
   if(p.y<=gz){if(deniz){e.dur=e.bat=1;kopuk(p.x,p.z,0.6,1.4,2.2);e.yanar=0;}
    else if(Math.abs(e.vz)<3){e.dur=1;p.y=gz;}else{p.y=gz;e.vz=-e.vz*0.28;e.vx*=0.45;e.vy*=0.45;e.wx*=0.4;e.wy*=0.4;e.wz*=0.4;if(Math.random()<0.5)noise(0.06,0.06);}}}
  else if(e.bat){p.y-=dt*0.7;if(p.y<DENIZ-4)e.t=0;}
  if(e.yanar>0){e.yanar-=dt;yanar(p.x,p.z,p.y,dt*(e.yanar>4?22:8));}
  if(e.t<=0){sc.remove(o);ENKAZ.splice(i,1);}}
 if(!ATES)return;for(const L of[ATES.f,ATES.d])for(const q of L){if(q.t<=0)continue;q.t-=dt;if(q.t<=0){q.s.visible=false;continue;}const f=q.t/q.max,fire=L===ATES.f;
  q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s.position.set(q.x,q.z,q.y);const r=fire?q.r*(0.5+0.5*f):q.r*(1+2.2*(1-f));q.s.scale.set(r,r,1);q.s.material.opacity=fire?f:0.55*f*Math.min(1,(1-f)*6);}}

// ---------------------------------------------------------------- batma: suya düşen helikopter ve araba
// Helikopter suya değince birkaç saniye yüzer, üstü ağır olduğu için yan yatıp batar. İçindeki oyuncu kapıdan yüzerek çıkar.
function heliBat(h){if(h.batiyor)return;h.batiyor={t:0,yan:Math.random()<0.5?1:-1};h.dusuyor=0;h.vx*=0.2;h.vy*=0.2;h.vz=0;
 for(let k=0;k<4;k++)kopuk(h.x+(Math.random()-0.5)*5,h.y+(Math.random()-0.5)*5,1.2,2.4,3.5);noise(0.5,0.35);shake=Math.max(shake,0.6);
 if(U.arac===h)toast('🌊 Helikopter denize düştü, batıyor! Yüzerek çık.','bad');}
function heliBatAdim(h,dt){const b=h.batiyor;b.t+=dt;h.rot=Math.max(0,h.rot-dt*0.6);h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=1-dt;h.vy*=1-dt;
 if(b.t<3)h.z+=(DENIZ-0.7-h.z)*Math.min(1,dt*3);else h.z-=dt*(0.5+(b.t-3)*0.12);
 h.yat+=(b.yan*Math.min(1.7,Math.max(0,b.t-1.2)*0.45)-h.yat)*Math.min(1,dt*1.5);h.egim+=(-0.25-h.egim)*dt*0.5;
 if((b.kT=(b.kT||0)-dt)<=0){b.kT=0.3;kopuk(h.x+(Math.random()-0.5)*3,h.y+(Math.random()-0.5)*3,0.3,1,0.8);}
 if(U.arac===h&&b.t>1.3){const c=Math.cos(h.a+Math.PI/2),s=Math.sin(h.a+Math.PI/2);document.body.classList.remove('helide');yuzBasla(h.x+c*2.6,h.y+s*2.6,h.a,false);}
 if(h.z<DENIZ-7){h.batiyor=null;h.olu=1;h.dirilT=40;}}
// araba: kıyıdan ya da köprü korkuluğundan hızla çıkınca uçar (kıyıda 22 km/s, köprüde 55 km/s üstü), suya çarpar,
// birkaç saniye yüzer, motoru önde olduğundan burnu aşağı batar. Sürücü 1 sn sonra camdan çıkıp yüzer.
function arabaDus(c){const b={faz:'dus',z:hAt(c.x,c.y),vz:1.2,vx:c.vx,vy:c.vy,a:c.a,pit:0,rol:0,t:0,ts:0,oyuncu:c===player.car};c.batma=b;U.batan.push(c);
 shake=Math.max(shake,0.5);noise(0.25,0.3);if(b.oyuncu)toast(b.z>4?'Korkuluğu kırıp köprüden uçtun!':'Rıhtımdan denize uçtun!','bad');}
const _moveCar=window.moveCar;
if(_moveCar)window.moveCar=function(c,dt){if(c.batma)return;
 if(c===player.car){const sp=Math.hypot(c.vx,c.vy);if(sp>5.5){const fx=Math.cos(c.a),fy=Math.sin(c.a),sg=c.vx*fx+c.vy*fy>=0?1:-1,h=c.L/2-0.4,ux=c.x+c.vx*dt+fx*h*sg,uy=c.y+c.vy*dt+fy*h*sg;
  if(!walk(ux,uy)&&su(ux+c.vx/sp*1.6,uy+c.vy/sp*1.6)){const kopru=hAt(c.x,c.y)-hAt0(c.x,c.y)>2;if(sp>(kopru?15:6)){arabaDus(c);return;}}}}
 return _moveCar(c,dt);};
function batanAdim(dt){for(let i=U.batan.length-1;i>=0;i--){const c=U.batan[i],b=c.batma;b.t+=dt;c.a=b.a;c.vx=c.vy=0;
 if(b.faz==='dus'){b.vz-=9.81*dt;c.x+=b.vx*dt;c.y+=b.vy*dt;b.z+=b.vz*dt;b.pit+=(-0.55-b.pit)*Math.min(1,dt*1.4);
  const deniz=su(c.x,c.y);
  if(!deniz&&b.z<=hAt(c.x,c.y)){c.batma=null;U.batan.splice(i,1);continue;}
  if(deniz&&b.z<=DENIZ+0.3){b.faz='yuz';b.vx*=0.25;b.vy*=0.25;const sp=-b.vz;for(let k=0;k<5;k++)kopuk(c.x+(Math.random()-0.5)*4,c.y+(Math.random()-0.5)*4,1+sp*0.05,2.2,2.5+sp*0.12);
   noise(0.45,0.35);shake=Math.max(shake,Math.min(1,sp*0.06));if(b.oyuncu&&player.car===c&&sp>14&&window.SILAH)SILAH.yarala((sp-14)*4,'dusme');}}
 else{b.ts+=dt;c.x+=b.vx*dt;c.y+=b.vy*dt;b.vx*=1-dt*0.9;b.vy*=1-dt*0.9;
  if(b.ts<2.8)b.z+=(DENIZ-0.55-b.z)*Math.min(1,dt*3);else b.z-=dt*(0.35+(b.ts-2.8)*0.16);
  b.pit+=(-0.4-b.pit)*dt*0.6;b.rol+=(0.12-b.rol)*dt*0.3;
  if((b.kT=(b.kT||0)-dt)<=0){b.kT=0.22;kopuk(c.x+(Math.random()-0.5)*2.5,c.y+(Math.random()-0.5)*2.5,0.25,1,0.7);}
  if(player.car===c&&b.ts>1){const s=Math.cos(c.a+Math.PI/2),t=Math.sin(c.a+Math.PI/2);player.car=null;player.anim=null;player.hidden=false;
   const x=c.x+s*2.4,y=c.y+t*2.4;yuzBasla(su(x,y)?x:c.x-s*2.4,su(x,y)?y:c.y-t*2.4,c.a,false);toast('🌊 Araba batıyor! Camdan çıktın, kıyıya yüz.'+(state.cars.length?' (Aracın garajdan geri çağrılabilir.)':''),'bad');}
  if(b.z<DENIZ-6.5){const k=cars.indexOf(c);if(k>=0)cars.splice(k,1);U.batan.splice(i,1);}}}}
// köprüden ya da yüksek rıhtımdan denize düşüş
function dususBasla(x,y,z,a){U.arac={tur:'dusus',x,y,z,z0:z,vx:Math.cos(a)*2.2,vy:Math.sin(a)*2.2,vz:2.6,a,t:0};player.hidden=false;document.body.classList.add('binek');tone([420,300],0.12,'triangle',0.04);}
function dususAdim(o,dt){o.t+=dt;o.vz-=9.81*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
 const deniz=su(o.x,o.y)&&!walk(o.x,o.y);
 if(deniz&&o.z<=DENIZ+0.1){const yuk=o.z0-DENIZ;for(let k=0;k<3;k++)kopuk(o.x+(Math.random()-0.5)*1.5,o.y+(Math.random()-0.5)*1.5,0.9,1.8,2.6);noise(0.4,0.3);
  yuzBasla(o.x,o.y,o.a,true);if(yuk>6)toast('🌊 '+Math.round(yuk)+' m yüksekten denize atladın!','good');return;}
 if(!deniz&&o.z<=hAt(o.x,o.y)){const h=hAt(o.x,o.y);U.arac=null;document.body.classList.remove('binek');player.x=o.x;player.y=o.y;if(o.z0-h>4)dusmeHasar((o.z0-h-4)*8,'Sert düştün!');}}

// ---------------------------------------------------------------- jet ski modeli
function jetMesh(b){const gr=new THREE.Group(),G=R3.G;
 const sh=new THREE.Shape();const P_=[[-1.55,-0.5],[0.2,-0.6],[1.1,-0.44],[1.75,0],[1.1,0.44],[0.2,0.6],[-1.55,0.5]];sh.moveTo(P_[0][0],P_[0][1]);for(let i=1;i<P_.length;i++)sh.lineTo(P_[i][0],P_[i][1]);sh.closePath();
 const ext=(d,bv=0.07)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelSegments:3,steps:1});g.rotateX(Math.PI/2);return g;};
 const beyaz=new THREE.MeshPhongMaterial({color:0xf2f2ee,shininess:80,specular:0x666666}),renk=new THREE.MeshPhongMaterial({color:rgb3(b.renk),shininess:80,specular:0x555555}),koyu=mat3([28,30,34]);
 const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,gol=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=gol;gr.add(o);return o;};
 add(ext(0.26,0.13),beyaz,0,0.38,0,1,1,0.92);add(ext(0.22),renk,0,0.62,0,0.94,1,0.9);
 add(G.box,koyu,-0.5,0.8,0,1.2,0.2,0.44);add(G.box,koyu,-0.35,0.6,0.42,1.4,0.06,0.2,false);add(G.box,koyu,-0.35,0.6,-0.42,1.4,0.06,0.2,false);  // sele, ayaklık
 add(G.box,renk,0.62,0.84,0,0.55,0.32,0.68);add(G.box,new THREE.MeshPhongMaterial({color:0x223344,transparent:true,opacity:0.6}),0.9,0.98,0,0.05,0.14,0.5,false).rotation.z=0.7;
 add(G.cyl,koyu,0.5,1.06,0,0.03,0.82,0.03,false).rotation.x=Math.PI/2;add(G.cyl,koyu,0.58,0.95,0,0.03,0.25,0.03,false);
 add(G.box,koyu,-1.6,0.22,0,0.16,0.2,0.32);
 for(const c of gr.children)c.position.y+=0.12;   // zemin döşemesi y=0'da: beyaz gövde su üstünde görünsün
 return gr;}

let surucu=null,sonS=0;
HOOK.sync3.push(sc=>{if(!U.kur)return;const now=performance.now()/1000,dt=Math.min(0.1,sonS?now-sonS:0);sonS=now;
 for(const h of U.heli){if(!h.pistO){if(h.asker)h.pistO={children:[]};else pistKur(h,sc);}if(h.pistO.children[1])h.pistO.children[1].material.emissiveIntensity=0.25+DARK*0.9;
  if(!h.o){h.o=heliMesh(h);sc.add(h.o);}const o=h.o,ud=o.userData;o.visible=!h.olu;if(h.olu)continue;
  o.position.set(h.x,h.z,h.y);o.rotation.set(h.yat,-h.a,h.egim,'YXZ');
  ud.rotor.rotation.y-=h.rot*h.rot*dt*38;ud.kuy.rotation.z+=h.rot*dt*60;ud.disk.material.opacity=clamp((h.rot-0.55)*0.9,0,0.32);
  for(const b of ud.rotor.children)b.visible=h.rot<0.75||b===ud.rotor.children[0];
  ud.bek.emissiveIntensity=h.rot>0.1&&((now*1.6)%1)<0.15?2:0;}
 if(!kopukler)kopukKur(sc);
 if(!ATES)atesKur(sc);enkazAdim(dt);
 for(const c of U.batan){const o=R3.dyn.get(c),b=c.batma;if(o&&b){o.position.set(c.x,b.z,c.y);o.rotation.set(b.rol,-c.a,b.pit,'YXZ');}}
 for(const b of U.tekne){if(!b.o){b.o=b.m==='kayik'?kayikMesh(b):b.m==='jet'?jetMesh(b):tekneMesh(b);sc.add(b.o);}const bob=Math.sin(now*1.7+b.faz)*0.06,rl=Math.sin(now*1.3+b.faz)*0.025;
  b.o.position.set(b.x,DENIZ+bob-0.1,b.y);b.o.rotation.set(b.yat+rl,-b.a,b.egim,'YXZ');
  if(Math.abs(b.v)>3&&(b.kT=(b.kT||0)-dt)<=0){b.kT=b.m==='jet'?0.035:0.05;const k=kopukler.find(q=>q.t<=0);if(k){const c=Math.cos(b.a),s=Math.sin(b.a),L=b.m==='jet'?1.7:3.6;k.x=b.x-c*L+(Math.random()-0.5)*0.6;k.y=b.y-s*L+(Math.random()-0.5)*0.6;k.t=k.max=1.6+Math.abs(b.v)*0.05;k.r=0.6;k.g=0.9+Math.abs(b.v)*0.08;k.m.visible=true;}}}
 for(const k of kopukler){if(k.t<=0)continue;k.t-=dt;if(k.t<=0){k.m.visible=false;continue;}const f=k.t/k.max;k.r+=k.g*dt*(0.5+f);k.m.scale.set(k.r,1,k.r*0.8);k.m.position.set(k.x,DENIZ+0.04,k.y);k.m.material.opacity=0.55*f;}
 // paraşüt kanopisi: açılırken şişer, yatışla eğilir; inişten sonra 2,5 sn yere çöker
 {const p=U.arac&&U.arac.tur==='parasut'&&U.arac.faz!=='serbest'?U.arac:null,k=U.kanopi;
  if((p||k)&&!M3.kanopi){M3.kanopi=kanopiMesh();sc.add(M3.kanopi);}
  if(M3.kanopi){const o=M3.kanopi,K=o.userData.K;o.visible=!!(p||k);
   if(p){const a=p.acik,e=a<1?Math.min(1,a*1.25):1;K.scale.set(0.35+0.65*e,0.4+0.6*e+Math.sin(now*30)*(1-a)*0.15,0.2+0.8*a*a);
    o.position.set(p.x,p.z+1.55,p.y);o.rotation.set(p.yat,-p.a,-0.12+p.fren*0.18,'YXZ');o.userData.ipl.visible=a>0.3;}
   else if(k){const f=k.t/2.5,e=1-f*f;K.scale.set(1,0.4+0.6*f,0.3+0.7*f);o.position.set(k.x,k.z+0.2+1.2*f,k.y);o.rotation.set(0,-k.a,-e*1.5,'YXZ');o.userData.ipl.visible=f>0.5;}}}
 // teknedeki sürücü (oyuncunun kendi modeli gizli; teknede ayakta dümen başında durur)
 const t=U.arac&&U.arac.tur==='tekne'?U.arac:null;
 if(t){if(!surucu){surucu=pedMesh(PLAYERLOOK,true);surucu.traverse(c=>{if(c.geometry===R3.G.ring)c.visible=false;});sc.add(surucu);}
  // ilk kurulduğunda karakter modeli henüz yüklenmemiş olabilir: kutu insanı model gelince değiştir
  if(!surucu.userData.kr&&(U.srT=(U.srT||0)-dt)<0){U.srT=1;const y=pedMesh(PLAYERLOOK,true);if(y.userData.kr){sc.remove(surucu);surucu=y;y.traverse(c=>{if(c.geometry===R3.G.ring)c.visible=false;});sc.add(y);}}
  surucu.visible=true;const sp={x:t.x,y:t.y,a:t.a,step:0,down:0};poseHuman(surucu,sp);const c=Math.cos(t.a),s=Math.sin(t.a);
  if(t.m==='jet'){surucu.position.set(t.x-c*0.5,t.o.position.y+0.24,t.y-s*0.5);surucu.rotation.set(t.yat*0.8,-t.a,-0.12,'YXZ');kemikYon(surucu,oturPoz());}
  else surucu.position.set(t.x-c*0.55,t.o.position.y+0.68,t.y-s*0.55);}
 else if(surucu)surucu.visible=false;});
// zıplarken model yerden kalkar
// paraşütte: serbest düşüşte yüzüstü yatay, kanopi altında asılı; denizde: dururken dik (başı dışarıda), yüzerken öne yatık kulaç
const eskiPoz=window.poseHuman;window.poseHuman=function(o,p){eskiPoz(o,p);if(p!==player)return;const a=U.arac;
 const halka=o.userData.halka!==undefined?o.userData.halka:(o.userData.halka=o.children.find(c=>c.geometry===R3.G.ring)||null);
 if(a&&a.tur==='parasut'){if(halka)halka.visible=false;const serb=a.faz==='serbest';
  if(serb){o.rotation.set(a.yat,-a.a,-1.4,'YXZ');const c=Math.cos(a.a),s=Math.sin(a.a);o.position.set(a.x-c*0.9,a.z+0.2,a.y-s*0.9);kemikYon(o,dususPoz('kutu'));}
  else{o.rotation.set(a.yat*0.6,-a.a,-0.1*(1-a.fren),'YXZ');o.position.set(a.x,a.z,a.y);kemikYon(o,dususPoz('kanopi'));}return;}
 if(a&&a.tur==='dusus'){if(halka)halka.visible=false;o.rotation.set(0,-a.a,0.15,'YXZ');o.position.set(a.x,a.z,a.y);kemikYon(o,dususPoz('dus',a.t));return;}
 // yüzme: dururken dik, su göğüs hizasında (vücudun yarısı suda), kollar kürek çeker; yüzerken yüzüstü yatay,
 // sırt ve baş su yüzünde, serbest stil kulaç ve bacak çırpma; gövde kulaçla iki yana yuvarlanır
 if(a&&a.tur==='yuzme'){if(halka)halka.visible=false;const T_=performance.now()/1000,c=Math.cos(a.a),s=Math.sin(a.a);
  U.yuzK+=((Math.abs(a.v)>0.35?1:0)-U.yuzK)*Math.min(1,(T_-(U.yuzT||T_))*3);U.yuzT=T_;const k=U.yuzK*U.yuzK*(3-2*U.yuzK),f=U.yuzFaz%1;
  const bob=Math.sin(T_*TAU*0.8)*0.05*(1-k),ger=1.25*k,rol=Math.sin(f*TAU)*0.38*k;
  o.rotation.set(rol,-a.a,-0.08-1.3*k,'YXZ');o.position.set(a.x-c*ger,DENIZ-1.12+0.82*k+bob,a.y-s*ger);
  if(!kemikYon(o,k>0.5?kulacPoz(f):suDurPoz(T_))){o.rotation.set(0,-a.a,k>0.5?-1.2:-0.1,'YXZ');o.position.set(a.x-c*0.85*k,DENIZ+(k>0.5?-0.42:-1.3),a.y-s*0.85*k);}
  // kol suya girerken sıçrama, ayaklarda köpük
  if(k>0.5){const ff=(f*2)%1;if(U.sonF!==undefined&&ff<U.sonF){const yn=(f<0.5?1:-1);kopuk(a.x+c*0.9-s*yn*0.3,a.y+s*0.9+c*yn*0.3,0.18,0.7,0.9);}U.sonF=ff;
   if((U.ayT=(U.ayT||0)-1/60)<=0){U.ayT=0.12;kopuk(a.x-c*1.3,a.y-s*1.3,0.2,0.8,0.7);}}
  else if((U.ayT=(U.ayT||0)-1/60)<=0){U.ayT=0.6;kopuk(a.x,a.y,0.45,1.4,0.35);}
  return;}
 if(halka)halka.visible=true;if(player.jz>0)o.position.y+=player.jz;
 if(U.tir){const c=Math.cos(U.tir.a),s=Math.sin(U.tir.a);o.position.x+=c*0.05;o.position.z+=s*0.05;kemikYon(o,tirmanPoz(U.tirF));}
 else if(U.jv<-7)kemikYon(o,dususPoz('dus',performance.now()/1000));};

// ---------------------------------------------------------------- 2D çizim, harita
HOOK.dyn.push(dyn=>{for(const h of U.heli){if(h.olu)continue;dyn(h.x,h.y,6,()=>{g.save();g.translate(h.x,h.y);g.rotate(h.a);g.fillStyle=sh(h.renk,1);g.beginPath();g.ellipse(0.2,0,2.3,0.95,0,0,TAU);g.fill();
  g.fillRect(-6.3,-0.18,4.4,0.36);g.fillStyle='rgba(30,40,55,0.9)';g.beginPath();g.ellipse(1.3,0,0.9,0.7,0,0,TAU);g.fill();
  g.strokeStyle='rgba(20,20,24,'+(h.rot>0.6?0.25:0.85)+')';g.lineWidth=h.rot>0.6?0.15:0.32;const ra=T*h.rot*30;
  if(h.rot>0.6){g.fillStyle='rgba(20,20,24,0.18)';g.beginPath();g.arc(0,0,5.7,0,TAU);g.fill();}else{g.beginPath();for(let k=0;k<2;k++){const a=ra+k*Math.PI/2;g.moveTo(-Math.cos(a)*5.6,-Math.sin(a)*5.6);g.lineTo(Math.cos(a)*5.6,Math.sin(a)*5.6);}g.stroke();}
  g.restore();});}
 {const p=U.arac&&U.arac.tur==='parasut'&&U.arac.faz!=='serbest'?U.arac:null;if(p)dyn(p.x,p.y,6,()=>{g.save();g.translate(p.x,p.y);g.rotate(p.a);
   const f=pf(Math.min(40,p.z-hAt(p.x,p.y))*0.15+6);g.scale(f,f);g.fillStyle='rgba(0,0,0,0.18)';g.fillRect(-1.6,-4.3,3.2,8.6);
   for(let i=0;i<9;i++){g.fillStyle=i===4?'#1d3f8a':i%2?'#f4f1ea':'#d8202e';g.fillRect(-1.55,-4.3+i*0.955,3.1,0.96);}g.restore();});}
 for(const b of U.tekne)dyn(b.x,b.y,4,()=>{g.save();g.translate(b.x,b.y);g.rotate(b.a);if(b.m==='jet')g.scale(0.48,0.5);g.fillStyle='#f2f2ee';g.beginPath();g.moveTo(3.6,0);g.lineTo(1.6,1.1);g.lineTo(-3.3,1.1);g.lineTo(-3.3,-1.1);g.lineTo(1.6,-1.1);g.closePath();g.fill();
  g.strokeStyle=sh(b.renk,1);g.lineWidth=0.25;g.stroke();g.fillStyle='#d6cebc';g.fillRect(-2.9,-0.9,1.1,1.8);g.fillStyle='#2a2c30';g.fillRect(-3.8,-0.22,0.5,0.44);g.restore();});});
function ikon(x,y,r,col,ch){g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();g.fillStyle='#fff';g.font='bold '+Math.round(r*1.3)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,x,y+0.5);g.textBaseline='alphabetic';}
HOOK.mini.push((P2,s)=>{const m=mg2;const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y;let yk=null,yd=1e9;
 for(const h of U.heli){if(h.asker)continue;const d=Math.hypot(h.pist[0]-px,h.pist[1]-py);if(d<yd){yd=d;yk=h;}}
 if(yk){const[x,y]=P2(yk.pist[0],yk.pist[1]),c=s/2,dx=x-c,dy=y-c,l=Math.hypot(dx,dy),R=c-13;if(l>R){const ex=c+dx/l*R,ey=c+dy/l*R;
  m.fillStyle='#1f6fd1';m.strokeStyle='#fff';m.lineWidth=1.5;m.beginPath();m.arc(ex,ey,7.5,0,TAU);m.fill();m.stroke();
  const ua=Math.atan2(dy,dx);m.beginPath();m.moveTo(ex+Math.cos(ua)*11,ey+Math.sin(ua)*11);m.lineTo(ex+Math.cos(ua+0.5)*7.6,ey+Math.sin(ua+0.5)*7.6);m.lineTo(ex+Math.cos(ua-0.5)*7.6,ey+Math.sin(ua-0.5)*7.6);m.closePath();m.fill();
  m.fillStyle='#fff';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText('H',ex,ey+3.5);}}
 for(const h of U.heli){if(h.olu||h.asker)continue;for(const q of[h.pist,[h.x,h.y]]){const[x,y]=P2(q[0],q[1]);if(x<-8||y<-8||x>s+8||y>s+8)continue;
  m.fillStyle=q===h.pist?'#1f6fd1':'#ffc61a';m.strokeStyle='#fff';m.lineWidth=1.2;m.beginPath();m.arc(x,y,7,0,TAU);m.fill();m.stroke();m.fillStyle=q===h.pist?'#fff':'#111';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText('H',x,y+3.5);if(Math.hypot(h.x-h.pist[0],h.y-h.pist[1])<4)break;}}
 for(const b of U.tekne){const[x,y]=P2(b.x,b.y);if(x<-6||y<-6||x>s+6||y>s+6)continue;m.fillStyle='#41d0e8';m.strokeStyle='#fff';m.lineWidth=1;m.beginPath();m.arc(x,y,4,0,TAU);m.fill();m.stroke();}});
HOOK.big.push((tp,sc)=>{for(const h of U.heli){if(h.asker)continue;const[x,y]=tp(h.pist[0],h.pist[1]);
  g.strokeStyle='rgba(255,210,60,0.9)';g.lineWidth=2.5;g.beginPath();g.arc(x,y,16,0,TAU);g.stroke();ikon(x,y,12,'#1f6fd1','H');
  const ad=W>700?h.ad:h.ad.replace(' Helipisti','');g.font='bold '+(W>700?12:11)+'px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.85)';g.strokeText(ad,x,y+30);g.fillStyle='#bcdcff';g.fillText(ad,x,y+30);
  if(!h.olu&&Math.hypot(h.x-h.pist[0],h.y-h.pist[1])>8){const[a,b]=tp(h.x,h.y);ikon(a,b,6,'#ffc61a','H');}}
 for(const b of U.tekne){const[x,y]=tp(b.x,b.y);ikon(x,y,6,'#1aa7c4','⛵');}});

// ---------------------------------------------------------------- adres arama: helikopter ve tekne
const ARA=[{k:['helikopter','heli','helipist','helipisti','pist','helikopterpisti'],tur:'heli'},{k:['tekne','bot','surat','motor','deniz','kayik','balikci','jet','jetski'],tur:'tekne'}];
const _ara=window.searchAddr;
window.searchAddr=function(q){const r=_ara(q);if(!U.kur)return r;const toks=trn(q).split(' ').filter(t=>t.length>=2);if(!toks.length)return r;
 const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y,ek=[];
 for(const a of ARA){if(!toks.some(t=>a.k.some(w=>w.startsWith(t)&&(t.length>=3||w===t))))continue;
  if(a.tur==='heli')for(const h of U.heli){if(h.asker)continue;ek.push({n:h.ad,kind:'Helikopter pisti',x:h.pist[0],y:h.pist[1]});
    if(!h.olu&&Math.hypot(h.x-h.pist[0],h.y-h.pist[1])>8)ek.push({n:'Helikopter ('+h.ad.replace(' Helipisti','')+' pistinden)',kind:'Helikopter',x:h.x,y:h.y});}
  else for(const b of U.tekne)ek.push({n:b.isim,kind:b.m==='kayik'?'Balıkçı kayığı':b.m==='jet'?'Jet ski':'Sürat teknesi',x:b.x,y:b.y});}
 if(!ek.length)return r;for(const e of ek)e.d=Math.hypot(e.x-px,e.y-py);ek.sort((a,b)=>a.d-b.d);ek[0]={...ek[0],kind:ek[0].kind+' · EN YAKIN'};
 return ek.concat(r).slice(0,8);};

// ---------------------------------------------------------------- arayüz: durum satırı, düğmeler
HOOK.overlay.push(()=>{if(!U.kur||MODE!=='world')return;const st=document.getElementById('status');if(!st)return;let html=null,e=null;
 const o=U.arac;
 if(o&&o.tur==='parasut'){const ir=Math.max(0,Math.round(o.z-zemin(o.x,o.y)));
  html=o.faz==='serbest'?`SERBEST DÜŞÜŞ <span style="color:#ff8c1e">${Math.round(-o.vz*3.6)} km/s</span> · irtifa <b>${ir} m</b> · <span style="color:#41d0e8">${isTouch?'AÇ':'[Space]'} paraşüt</span>`
   :`PARAŞÜT · irtifa <b>${ir} m</b> · iniş <span style="color:${-o.vz>7?'#ff6a5a':'#7dff9a'}">${(-o.vz).toFixed(1).replace('.',',')} m/s</span> · ileri ${Math.round(Math.hypot(o.vx,o.vy)*3.6)} km/s`+(o.stall>2.2?' · <b style="color:#ff6a5a">STALL</b>':'');
  e=o.faz==='serbest'?'AÇ':'—';}
 else if(o&&o.tur==='dusus'){html=`DÜŞÜYORSUN <span style="color:#ff8c1e">${Math.max(0,Math.round(o.z-DENIZ))} m</span>`;e='—';}
 else if(o&&o.tur==='yuzme'){const y=yakin(),t=y&&y.o.tur==='tekne'&&y.d<5.5;html='YÜZÜYORSUN'+(t?` · <span style="color:#41d0e8">${isTouch?'BİN':'[E]'} ${y.o.isim}</span>`:' · kıyıya ya da tekneye yüz');e=t?'BİN':'—';}
 else if(o){const sp=o.tur==='heli'?Math.hypot(o.vx,o.vy):Math.abs(o.v),ir=o.tur==='heli'?o.z-zemin(o.x,o.y):0;
  html=(o.tur==='heli'?(o.dusuyor?'<b style="color:#ff6a5a">HELİKOPTER DÜŞÜYOR</b>':o.batiyor?'<b style="color:#ff6a5a">HELİKOPTER BATIYOR</b>':'HELİKOPTER'):o.m==='kayik'?'BALIKÇI KAYIĞI':o.m==='jet'?'JET SKİ':'SÜRAT TEKNESİ')+` <span style="color:#ffd84a">${Math.round(sp*3.6)} km/s</span>`+(o.tur==='heli'?` · irtifa <b>${Math.max(0,Math.round(o.z-hAt(o.x,o.y)))} m</b>`+(o.rot<0.9?' · pervane %'+Math.round(o.rot*100):'')+(ir>2.5?` · <span style="color:#41d0e8">${isTouch?'ATLA':'[E] atla'}</span>`:''):'');e=ir>2.5?'ATLA':'İN';}
 else if(!player.car&&!player.hidden){const y=yakin();if(y){const cur=st.innerHTML;if(cur!==U.sonHtml){st.innerHTML=cur+' · <span style="color:#41d0e8">'+(isTouch?'BİN':'[E]')+' '+(y.o.tur==='heli'?'helikopter':y.o.m==='kayik'?'kayık':y.o.m==='jet'?'jet ski':'tekne')+'</span>';U.sonHtml=st.innerHTML;}e='BİN';}}
 if(html!==null&&st.innerHTML!==U.sonHtml||html!==null&&U.sonX!==html){st.innerHTML=html;U.sonHtml=st.innerHTML;U.sonX=html;}
 if(e&&tbE.textContent!==e)tbE.textContent=e;
 {const yk=document.getElementById('tbYuk'),t_=document.body.classList.contains('kanopi')?'FREN':'YUKARI';if(yk&&yk.textContent!==t_)yk.textContent=t_;}
 document.body.classList.toggle('yaya3',!o&&!player.car&&!player.hidden);});
document.addEventListener('mousemove',e=>{if(U.arac&&U.arac.tur==='parasut'&&window.FARE&&FARE.kilit()&&Math.abs(e.movementX||0)<250)U.fareDon+=e.movementX||0;});
{const css=document.createElement('style');css.textContent=`
#tbZip,#tbYuk,#tbAsa{display:none}
body.touch.yaya3:not(.fight) #tbZip{display:flex;right:calc(196px + env(safe-area-inset-right,0px));bottom:calc(86px + env(safe-area-inset-bottom,0px));width:54px;height:54px;font-size:11px}
body.touch.helide #tbYuk,body.touch.kanopi #tbYuk{display:flex;right:calc(190px + env(safe-area-inset-right,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));width:64px;height:64px;font-size:12px}
body.touch.helide #tbAsa{display:flex;right:calc(190px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:64px;height:64px;font-size:12px}
body.binek #tbSil,body.binek #tbAtes,body.binek #tbF{display:none!important}
#tbYuk.on,#tbAsa.on,#tbZip.on{background:var(--taksi,#ffc61a);color:#111}`;document.head.appendChild(css);
 const yap=(id,txt,ad)=>{const d=document.createElement('div');d.className='tb';d.id=id;d.textContent=txt;d.setAttribute('role','button');d.setAttribute('aria-label',ad);document.body.appendChild(d);return d;};
 const z=yap('tbZip','ZIPLA','Zıpla');z.addEventListener('pointerdown',e=>{e.preventDefault();U.zipIste=true;z.classList.add('on');setTimeout(()=>z.classList.remove('on'),150);});
 for(const[id,txt,k,ad]of[['tbYuk','YUKARI','yuk','Yüksel'],['tbAsa','AŞAĞI','asa','Alçal']]){const d=yap(id,txt,ad);
  d.addEventListener('pointerdown',e=>{e.preventDefault();U[k]=true;d.classList.add('on');try{d.setPointerCapture(e.pointerId);}catch(_){}});
  const bit=()=>{U[k]=false;d.classList.remove('on');};d.addEventListener('pointerup',bit);d.addEventListener('pointercancel',bit);}}

window.ULASIM={U,ENKAZ,parcacik,yanar,heliBat,parcala,arabaDus,dususBasla,kemikYon,aktif:()=>!!U.arac,yurur,ustte,catiZ,aracTepe,denizde:()=>!!U.arac&&(U.arac.tur==='tekne'||U.arac.tur==='yuzme'),surus,kam,zemin,bin,in_,atla,ac,yuzBasla,su};
})();
