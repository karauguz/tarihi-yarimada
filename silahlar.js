'use strict';
// =============================================================== silahlar: tabanca, M16, nişangâh; silahlı polis ve kabadayılar; bıçaklı çocuk
// Oyuncu silahı yerden alır: ezilen ya da vurulan polisin tabancası (özel harekâtçının M16'sı), vurulan kabadayının tabancası düşer.
// Masaüstü: 1 tabanca, 2 M16, 3 el bombası, 4 RPG, 5 keskin nişancı tüfeği (aynı tuş kaldırır; dürbün ve 3B ışın keskin.js, mermi kamerası agircekim.js); fareyle bakış (imleç kilitli: nişangâh ortada), sol tık ateş. Cephane sınırsız.
// Eski kayıtlar oyuna her girişte tabanca, M16, 5 el bombası, RPG (4 roket) ve kurşun geçirmez yelekle (100 zırh) doğulur. Zırh kurşun ve patlama
// hasarını candan önce yer; polisten yelek düşer. El bombası nişanın düştüğü yere kavisle atılır, 2,4 sn sonra patlar; RPG roketi ilk
// değdiği yerde patlar. Patlama 7,5 m içini yaralar, 4,5 m içindeki araçları havaya uçurur.
// Dokunmatik: SİLAH düğmesi silahı çeker, ATEŞ basılı tutulur; nişan önündeki en yakın hedefe kendiliğinden kilitlenir.
// Atış anında hesaplanır (ışın): binada durur, ilk insana ya da araca isabet eder. Yayalar silah sesinden kaçar.
// Polis 2 yıldızdan itibaren ateş eder (4 yıldızda bazıları M16'lı özel harekât), silahlı kabadayı kızınca ateş eder.
// Suça sürüklenmiş çocuk: arada bir yanına gelip bıçakla para ister. Parayı verirsen (E) gider, uzaklaşırsan bir süre kovalar,
// beklersen bıçaklayıp parayı alır kaçar. Silah çekersen ya da üstüne yürürsen (F) korkup kaçar. Çocuğa ateş edilmez, ezilmez:
// mermi ve araç ona işlemez (araç yalnız devirir). index.html bu dosyaya window.SILAH üzerinden birkaç yerden sorar.
(()=>{
const TUR={
 tabanca:{ad:'TABANCA',hasar:40,aralik:0.28,oto:false,sarjor:12,dolum:1.3,menzil:55,sapma:0.018,geri:0.45,ses:[0.13,0.42,180]},
 m16:{ad:'M16',hasar:30,aralik:0.095,oto:true,sarjor:30,dolum:2.1,menzil:95,sapma:0.03,geri:0.2,ses:[0.1,0.36,120]},
 bomba:{ad:'EL BOMBASI',firlat:1,aralik:0.7,oto:false,sarjor:1,dolum:0.5,menzil:30,sapma:0,geri:0,ses:[0.05,0.12,300]},
 rpg:{ad:'RPG',roket:1,aralik:0.6,oto:false,sarjor:1,dolum:2.6,menzil:160,sapma:0,geri:0,ses:[0.35,0.5,90]},
 // sürgülü keskin nişancı tüfeği (marka yok): tek atış, her atıştan sonra sürgü çekilir; dürbünsüz atış savruktur (sapma keskin.js'te)
 sniper:{ad:'ŞAHİN .338',hasar:200,aralik:1.35,oto:false,sarjor:5,dolum:3.2,menzil:240,sapma:0.002,geri:1.2,ses:[0.26,0.75,62]}};
const SIRA=['tabanca','m16','bomba','rpg','sniper'],TUS={Digit1:'tabanca',Digit2:'m16',Digit3:'bomba',Digit4:'rpg',Digit5:'sniper'};
const TEHIZAT={tabanca:[12,48],m16:[30,90],bomba:[1,4],rpg:[1,3],sniper:[5,30]};
const uzunluk=t=>t==='sniper'?2:t==='m16'?1:0;   // namlu ucu ne kadar önde (namlu())
const S={elde:null,cool:0,dol:0,yay:0,ates:false,tetik:false,mx:-1,my:-1,ax:0,ay:0,az:null,kilit:null,zirhT:0,patT:0,isabet:0,olum:0,flas:0,aci:0,sucT:0,cocT:40,cocuk:null,kenarT:0};
const DUSEN=[],IZ=[],KAN=[],UCAN=[],PATLA=[],DUMAN=[];
const sahip=t=>!!(state.silah&&state.silah[t]);
const kilitli=()=>!!(window.FARE&&FARE.kilit());
const yerde=()=>MODE==='world'&&!player.car&&!player.anim&&!player.hidden&&!fightIntro;
const aktif=()=>!!S.elde&&yerde()&&!bigMap;
const can=p=>p.hp??(p.cop?110:p.kaba?120:100);

// ---------------------------------------------------------------- silahı çek / kaldır / doldur
function cek(t){if(!yerde())return;
 if(t&&!sahip(t)){toast(t==='m16'?'M16\'n yok. Özel harekâtçılarda bulunur.':t==='tabanca'?'Tabancan yok. Polislerden ve kabadayılardan düşer.':TUR[t].ad+' kalmadı. Oyuna yeniden girince verilir.');return;}
 S.elde=S.elde===t?null:t;S.dol=0;tone([S.elde?520:300],0.05,'square',0.04);
 if(S.elde){const w=state.silah[S.elde];if(!w.s&&w.y)doldur();}
 for(const p of peds)if(p.cocuk&&S.elde&&Math.hypot(p.x-player.x,p.y-player.y)<16)cocukKac(p,1);
 dom();}
// dokunmatik SİLAH düğmesi: sıradaki silah; sonuncudan sonra kaldırır
function sirala(){const L=SIRA.filter(sahip);if(!L.length)return;const i=S.elde?L.indexOf(S.elde):-1;if(i+1>=L.length){if(S.elde)cek(S.elde);}else cek(L[i+1]);}
// cephane sınırsız: şarjör hiç boşalmaz, doldurmaya gerek yok (R silah eldeyken radyoyu değiştirmesin diye yine yutulur)
function doldur(){return !!(S.elde&&!player.car);}
function al(tur,mermi){if(tur==='zirh'){state.zirh=Math.min(100,(state.zirh||0)+mermi);tone([520,780],0.12,'triangle',0.06);toast('🛡 Yelek aldın · zırh '+Math.round(state.zirh),'good');zirhDom();save();return;}
 if(!state.silah)state.silah={};const ilk=!state.silah[tur],D=TUR[tur];
 const w=state.silah[tur]||(state.silah[tur]={s:0,y:0});w.y+=mermi;if(ilk){const k=Math.min(D.sarjor,w.y);w.s=k;w.y-=k;}
 tone([660,990],0.12,'triangle',0.06);
 toast(ilk?('🔫 '+D.ad+' aldın · '+(w.s+w.y)+' mermi. '+(isTouch?'SİLAH düğmesiyle çek, ATEŞ\'e bas.':(SIRA.indexOf(tur)+1)+' ile çek, fareyle nişan al, sol tık ateş.')):'🔫 '+D.ad+' mermisi +'+mermi,'good');
 save();dom();}

// ---------------------------------------------------------------- nişan
const RC=typeof THREE!=='undefined'?new THREE.Raycaster():null,V2=typeof THREE!=='undefined'?new THREE.Vector2():null;
const hedefOlur=p=>!p.olu&&!p.cocuk&&!p.oyuncu;
function nisan(){const px=player.x,py=player.y;S.kilit=null;S.az=null;
 if(isTouch||S.mx<0){ // dokunmatik: önündeki en yakın hedef (önce sana saldıranlar)
  let en=null,eb=1e9;const fa=player.a,R=TUR[S.elde].menzil*0.8;
  for(const p of peds){if(!hedefOlur(p)||p.down>0)continue;const dx=p.x-px,dy=p.y-py,d=Math.hypot(dx,dy);if(d>R||d<0.5)continue;
   const da=Math.abs(angDiff(Math.atan2(dy,dx),fa));if(da>0.75)continue;const s=d*(1+da*1.5)*((p.cop&&wanted>=2)||p.angry>0?0.4:1);if(s<eb&&clearLine(px,py,p.x,p.y)){eb=s;en=p;}}
  S.kilit=en;if(en){S.ax=en.x;S.ay=en.y;player.a=Math.atan2(en.y-py,en.x-px);}else{S.ax=px+Math.cos(player.a)*20;S.ay=py+Math.sin(player.a)*20;}return;}
 if(V3()&&RC){const cam=R3.camera;V2.set(S.mx/W*2-1,-(S.my/H)*2+1);RC.setFromCamera(V2,cam);const r=RC.ray;
  // fare insanın üstündeyse ona kilitlen (gövdesi ~0,5 m)
  let en=null,et=1e9;const v=new THREE.Vector3();
  for(const p of peds){if(!hedefOlur(p))continue;if(Math.abs(p.x-px)>90||Math.abs(p.y-py)>90)continue;const gy=hAt(p.x,p.y);
   for(const h of p.down>0?[0.3]:[0.5,1.0,1.45]){v.set(p.x,gy+h,p.y);const t=v.clone().sub(r.origin).dot(r.direction);if(t<0)continue;if(r.distanceSqToPoint(v)<0.3*0.3&&t<et){et=t;en=p;}}}
  if(en){S.kilit=en;S.ax=en.x;S.ay=en.y;S.az=hAt(en.x,en.y)+(en.down>0?0.3:1.1);}
  else{// ışın yere (ya da binaya) değdiği yere kadar; değmezse 150 m ilerisi
   let t=150;for(let u=1;u<150;u+=u<20?0.5:2){const x=r.origin.x+r.direction.x*u,y=r.origin.z+r.direction.z*u,z=r.origin.y+r.direction.y*u;if(z<=hAt(x,y)||(u>2&&!walk(x,y))){t=u;break;}}
   S.ax=r.origin.x+r.direction.x*t;S.ay=r.origin.z+r.direction.z*t;S.az=r.origin.y+r.direction.y*t;}}
 else{const a=-Math.PI/2-VROT,sx=S.mx-W/2,sy=S.my-H/2,dx=sx*Math.cos(a)+sy*Math.sin(a),dy=-sx*Math.sin(a)+sy*Math.cos(a);S.ax=VX+dx/SC;S.ay=VY+dy/SC;
  for(const p of peds)if(hedefOlur(p)&&Math.hypot(p.x-S.ax,p.y-S.ay)<0.9){S.kilit=p;S.ax=p.x;S.ay=p.y;break;}}
 if(Math.hypot(S.ax-px,S.ay-py)>0.6)player.a=Math.atan2(S.ay-py,S.ax-px);}

// ---------------------------------------------------------------- ışın: (x0,y0)'dan a yönüne ilk bina / insan / araç
// insansiz: yalnız bina ve araç (keskin.js insanları 3B ışınla kendi bulur)
function isin(x0,y0,a,R,haric,insansiz){const fx=Math.cos(a),fy=Math.sin(a);let t=R;
 const yuk=haric==='oyuncu'&&player.jz>1&&window.ULASIM&&ULASIM.catiZ?hAt(x0,y0)+player.jz+1.2:null;   // çatıdan ateş: yalnız daha yüksek bina keser
 for(let s=0.5;s<R;s+=0.5){const x=x0+fx*s,y=y0+fy*s;if(yuk!==null?ULASIM.catiZ(x,y)>yuk:!walk(x,y)){t=s;break;}}
 let ped=null,car=null;
 if(!insansiz)for(const p of peds){if(p===haric||p.olu||p.cocuk)continue;const dx=p.x-x0,dy=p.y-y0,u=dx*fx+dy*fy;if(u<0.3||u>t)continue;const v=Math.abs(-dx*fy+dy*fx);if(v<(p.down>0?0.5:0.42)){t=u;ped=p;}}
 for(const c of cars){if(c===player.car&&haric==='oyuncu')continue;const dx=x0-c.x,dy=y0-c.y;if(Math.abs(dx)>R+c.L||Math.abs(dy)>R+c.L)continue;
  const cx=Math.cos(c.a),cy=Math.sin(c.a),ox=dx*cx+dy*cy,oy=-dx*cy+dy*cx,dl=fx*cx+fy*cy,dw=-fx*cy+fy*cx,hl=c.L/2,hw=c.Wd/2;
  let t0=-1e9,t1=1e9;for(const[o,d,h]of[[ox,dl,hl],[oy,dw,hw]]){if(Math.abs(d)<1e-6){if(Math.abs(o)>h){t0=1e9;break;}continue;}let a1=(-h-o)/d,a2=(h-o)/d;if(a1>a2)[a1,a2]=[a2,a1];t0=Math.max(t0,a1);t1=Math.min(t1,a2);}
  if(t0<=t1&&t0>0.2&&t0<t){t=t0;car=c;ped=null;}}
 return{t,ped,car,x:x0+fx*t,y:y0+fy*t};}

// ---------------------------------------------------------------- ateş
// ---------------------------------------------------------------- silahla araç hasarı: can biter, araç alev alır, ≈5 sn sonra patlar (her yeni kurşun yangını hızlandırır)
function aracHasar(c,v){if(!c||c.wreck||!(v>0))return;const once=c.hp;c.hp=Math.max(0,c.hp-v);if(once<=0)c.burn=(c.burn||0)+v*0.05;
 if(c===player.car){shake=Math.max(shake,0.08);if(once>=40&&c.hp<40)toast('⚠ Araç ağır hasarlı!','bad');if(once>0&&c.hp<=0)toast('🔥 Araç yanıyor, patlamadan in!','bad');}
 else if(c.hp<=0&&c.ai)c.ai.v=0;}
// x, y verilirse ses atışın yerinden gelir (konumlu, ses/baglanti.js); verilmezse (oyuncunun kendi silahı) dinleyicide çalar
function ses(D,d,x,y){if(x!=null&&typeof konumluSes==='function'){konumluSes(x,y,1.4,h=>{noise(D.ses[0],D.ses[1],h);tone([D.ses[2]],0.08,'sawtooth',0.05,h);},{ref:8,sure:0.5});return;}
 const k=Math.max(0.05,1-d/140);noise(D.ses[0],D.ses[1]*k);tone([D.ses[2]],0.08,'sawtooth',0.05*k);}
function namlu(x,y,a,uzun){const g=hAt(x,y)+(x===player.x&&y===player.y&&player.jz>0?player.jz:0),u=uzun===2?1.42:uzun?0.95:0.6;return[x+Math.cos(a)*u-Math.sin(a)*0.18,g+1.38,y+Math.sin(a)*u+Math.cos(a)*0.18];}
function atesEt(){const D=TUR[S.elde],w=state.silah&&state.silah[S.elde];
 if(!D||!w||S.cool>0||S.dol>0)return;
 w.s=D.sarjor;
 if(D.firlat||D.roket){S.cool=D.aralik;if(D.firlat)bombaAt();else roketAt();
  if(S.sucT<=0){S.sucT=25;crime(1,D.firlat?'Sokakta bomba attın!':'Sokakta roket attın!',true);}dom();return;}
 S.cool=D.aralik;S.flas=0.05;
 const mv=Math.hypot(player.x-(S.lpx??player.x),player.y-(S.lpy??player.y))>0.02;
 const a=player.a+(rnd()*2-1)*D.sapma*(1+S.yay*2.5+(mv?0.8:0));S.yay=Math.min(1.6,S.yay+D.geri);
 const[mx,mh,my]=namlu(player.x,player.y,player.a,uzunluk(S.elde));
 // keskin nişancı: kameradan 3B ışın (kafa/gövde ayrımı); olmazsa düz ışın
 const k3=S.elde==='sniper'&&window.KESKIN?KESKIN.isin(D.menzil,mv):null,h=k3||isin(player.x,player.y,a,D.menzil,'oyuncu');
 IZ.push({x0:mx,z0:mh,y0:my,x1:h.x,z1:h.z??hAt(h.x,h.y)+(h.ped?1.1:1.25),y1:h.y,t:S.elde==='sniper'?0.16:0.07});
 ses(D,0);shake=Math.max(shake,S.elde==='sniper'?0.3:S.elde==='m16'?0.12:0.18);
 if(S.elde==='sniper'&&window.KESKIN)KESKIN.atildi(h);
 // keskin nişancı insana değdiyse mermi kamerası (agircekim.js) mermiyi götürür, vuruş mermi varınca işler
 if(h.ped){S.isabet=0.22;if(!(S.elde==='sniper'&&window.AGIR&&AGIR.mermi&&AGIR.mermi(h,[mx,mh,my],a)))vur(h.ped,D.hasar*(R(0.85,1.15)),'oyuncu',a);}
 else if(h.car){kivilcim(h.x,h.y,hAt(h.x,h.y)+0.9);aracHasar(h.car,D.hasar*0.16);if(h.car.ai&&rnd()<0.3)h.car.ai.v=0;}
 else kivilcim(h.x,h.y,hAt(h.x,h.y)+1.2);
 // ses: 45 m içindeki yayalar kaçar, silahlı kabadayılar kızar, polis duyar
 for(const p of peds){if(p.olu||p.down>0)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d>45)continue;
  if(p.cocuk){cocukKac(p,1);continue;}
  if(p.cop)continue;if(p.kaba&&p.silah&&d<30){p.angry=25;continue;}
  panik(p,player.x,player.y);}
 if(S.sucT<=0){S.sucT=25;crime(1,'Sokakta silah sıktın!',true);}
 dom();}
// ---------------------------------------------------------------- el bombası ve RPG: uçan cisimler, patlama
const G_=9.8;
function elNokta(){const a=player.a,g=hAt(player.x,player.y)+Math.max(0,player.jz||0);return[player.x+Math.cos(a)*0.35-Math.sin(a)*0.25,player.y+Math.sin(a)*0.35+Math.cos(a)*0.25,g+1.55];}
// el bombası nişanın düştüğü yere (en çok 30 m) kavisle gider; dokunmatikte kilitli hedefe ya da 15 m ileri
function bombaAt(){const[x,y,z]=elNokta();let tx=S.ax,ty=S.ay;if(isTouch&&!S.kilit){tx=player.x+Math.cos(player.a)*15;ty=player.y+Math.sin(player.a)*15;}
 let dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);if(d<0.5){dx=Math.cos(player.a);dy=Math.sin(player.a);d=1;}const dd=clamp(d,3,30);dx*=dd/d;dy*=dd/d;
 const tf=0.55+dd/24,gz=hAt(x+dx,y+dy)+0.1;
 UCAN.push({tur:'bomba',x,y,z,vx:dx/tf,vy:dy/tf,vz:(gz-z+0.5*G_*tf*tf)/tf,t:2.4,sahip:'oyuncu',don:rnd()*TAU});
 tone([200,160],0.06,'triangle',0.05);noise(0.06,0.08);}
// RPG: roket omuzdan nişana düz gider (48 m/sn), ilk değdiği yerde patlar
function roketAt(){const a=player.a,g=hAt(player.x,player.y)+Math.max(0,player.jz||0),x=player.x+Math.cos(a)*0.95-Math.sin(a)*0.2,y=player.y+Math.sin(a)*0.95+Math.cos(a)*0.2,z=g+1.55;
 let tz=S.az;if(tz==null)tz=S.kilit?hAt(S.kilit.x,S.kilit.y)+1.1:z;let dx=S.ax-x,dy=S.ay-y,dz=tz-z;if(Math.hypot(dx,dy)<1){dx=Math.cos(a);dy=Math.sin(a);dz=0;}
 const L=Math.hypot(dx,dy,dz),v=48;UCAN.push({tur:'roket',x,y,z,vx:dx/L*v,vy:dy/L*v,vz:dz/L*v,t:3.4,sahip:'oyuncu'});
 S.flas=0.08;shake=Math.max(shake,0.35);noise(0.35,0.5);tone([90,60],0.25,'sawtooth',0.07);
 // geri tepme dumanı
 for(let i=0;i<6;i++)DUMAN.push({x:player.x-Math.cos(a)*R(0.6,1.6),y:player.y-Math.sin(a)*R(0.6,1.6),z:g+1.5+R(-0.2,0.3),t:0,max:R(0.8,1.4),r:R(0.5,0.9),koyu:0});}
function ucanAdim(dt){for(let i=UCAN.length-1;i>=0;i--){const u=UCAN[i];u.t-=dt;
  if(u.tur==='bomba'){u.vz-=G_*dt;let nx=u.x+u.vx*dt,ny=u.y+u.vy*dt,nz=u.z+u.vz*dt;
   if(!walk(nx,u.y)){u.vx=-u.vx*0.4;nx=u.x;}if(!walk(u.x,ny)){u.vy=-u.vy*0.4;ny=u.y;}
   for(const c of cars){const dx=nx-c.x,dy=ny-c.y;if(Math.abs(dx)>c.L||Math.abs(dy)>c.L)continue;const fx=Math.cos(c.a),fy=Math.sin(c.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
    if(Math.abs(lx)<c.L/2&&Math.abs(ly)<c.Wd/2&&nz<hAt(c.x,c.y)+1.4){u.vx*=-0.35;u.vy*=-0.35;nx=u.x;ny=u.y;break;}}
   const gz=hAt(nx,ny)+0.07;if(nz<gz){nz=gz;if(u.vz<-1.5)tone([700],0.02,'square',0.02);u.vz=-u.vz*0.3;u.vx*=0.55;u.vy*=0.55;if(Math.abs(u.vz)<0.6)u.vz=0;}
   u.x=nx;u.y=ny;u.z=nz;u.don+=dt*(Math.hypot(u.vx,u.vy)*2);
   // yere düşen bombayı görenler kaçar
   if(u.t<1.8&&!u.kac){u.kac=1;for(const p of peds){if(p.olu||p.cop||p.down>0)continue;if(Math.hypot(p.x-u.x,p.y-u.y)<14){if(p.cocuk)cocukKac(p,1);else panik(p,u.x,u.y);}}}
   if(u.t<=0){UCAN.splice(i,1);patla(u.x,u.y,u.z,u.sahip);}continue;}
  // roket: küçük adımlarla ilerler; bina, yer, insan, araç
  const st=Math.ceil(Math.hypot(u.vx,u.vy,u.vz)*dt/0.4);let vur_=false;
  for(let k=0;k<st&&!vur_;k++){u.x+=u.vx*dt/st;u.y+=u.vy*dt/st;u.z+=u.vz*dt/st;const g=hAt(u.x,u.y);
   if(u.z<=g+0.05||!walk(u.x,u.y)){vur_=true;break;}
   for(const p of peds){if(p.olu||p.cocuk)continue;if(Math.abs(p.x-u.x)>0.6||Math.abs(p.y-u.y)>0.6)continue;const pg=hAt(p.x,p.y);if(Math.hypot(p.x-u.x,p.y-u.y)<0.55&&u.z<pg+(p.down>0?0.6:1.9)){vur_=true;break;}}
   if(vur_)break;
   for(const c of cars){if(c===player.car)continue;const dx=u.x-c.x,dy=u.y-c.y;if(Math.abs(dx)>c.L||Math.abs(dy)>c.L)continue;const fx=Math.cos(c.a),fy=Math.sin(c.a),lx=dx*fx+dy*fy,ly=-dx*fy+dy*fx;
    if(Math.abs(lx)<c.L/2+0.1&&Math.abs(ly)<c.Wd/2+0.1&&u.z<hAt(c.x,c.y)+1.6){vur_=true;break;}}}
  u.dT=(u.dT||0)-dt;if(u.dT<=0){u.dT=0.025;DUMAN.push({x:u.x,y:u.y,z:u.z,t:0,max:R(0.9,1.6),r:R(0.25,0.4),koyu:0});}
  if(vur_||u.t<=0){UCAN.splice(i,1);patla(u.x,u.y,Math.max(u.z,hAt(u.x,u.y)+0.3),u.sahip);}}}
// patlama: 7,5 m içi yaralanır (≈3,5 m içinde ölüm), 4,5 m içindeki araçlar havaya uçar, oyuncu da etkilenir (zırh yer)
const PR=7.5;
function patla(x,y,z,sahip){const g=hAt(x,y);PATLA.push({x,y,z:Math.max(z,g+0.4),t:0});olay(x,y,40);
 emit(x,y,1,'boom',36);for(let i=0;i<10;i++)emit(x+R(-1.5,1.5),y+R(-1.5,1.5),1.5,'smokeD');
 for(let i=0;i<14;i++)DUMAN.push({x:x+R(-1.4,1.4),y:y+R(-1.4,1.4),z:g+R(0.5,2.2),t:-R(0,0.25),max:R(2.2,3.6),r:R(1.4,2.4),koyu:1});
 const dp=Math.hypot(player.x-x,player.y-y);
 if(!(typeof konumluSes==='function'&&konumluSes(x,y,1,h=>{noise(1.1,0.75,h);tone([55,40],0.5,'sawtooth',0.08,h);},{ref:25,rolloff:0.6,sure:1.2}))){noise(1.1,0.75*Math.max(0.08,1-dp/160));tone([55,40],0.5,'sawtooth',0.08*Math.max(0.1,1-dp/120));}
 shake=Math.max(shake,1.3*Math.max(0,1-dp/70));
 for(const p of peds){if(p.olu)continue;const d=Math.hypot(p.x-x,p.y-y);if(d>PR){if(d<60&&!p.cop&&!(p.kaba&&p.silah)&&!(p.down>0)){if(p.cocuk)cocukKac(p,1);else panik(p,x,y);}continue;}
  const a=Math.atan2(p.y-y,p.x-x);if(p.cocuk){p.down=4;p.a=a;continue;}
  vur(p,230*Math.pow(1-d/PR,0.7),sahip,a);if(!p.olu){p.down=Math.max(p.down||0,3);p.a=a;}else kan(p.x,p.y,g+0.6,a,10);}
 for(const c of cars.slice()){if(c.wreck)continue;const d=Math.hypot(c.x-x,c.y-y);if(d<4.5){explode(c);c.yanT=14;}else{if(d<9)aracHasar(c,80*(1-d/9));if(d<PR&&c.ai)c.ai.v=0;}}
 if(!player.car&&dp<PR)yarala(140*Math.pow(1-dp/PR,0.8),'patlama');
 if(sahip==='oyuncu'&&S.patT<=0){S.patT=15;crime(2,'Patlama! Ortalık karıştı.');}}
function panik(p,x,y){if(p.keep||p.quest||p.story)return;if(p.seyir){p.seyir.o.n--;p.seyir=null;}p.yol=p.hedef=null;p.flee=R(5,9);p.a=Math.atan2(p.y-y,p.x-x)+R(-0.5,0.5);}

// ---------------------------------------------------------------- isabet, ölüm, düşen silah
function vur(p,hasar,kim,a){if(p.olu||p.cocuk)return;p.hp=can(p)-hasar;if(a!=null)p.vurA=a;kan(p.x,p.y,hAt(p.x,p.y)+1.1,a,6);
 // vurulan bir daha kalkmaz: yara ne olursa olsun yere yığılır ve orada kalır
 oldur(p,kim);}
function oldur(p,kim){if(p.olu||p.cocuk)return;p.olu=1;p.hp=0;p.down=1e9;p.cesetT=80;p.flee=0;p.angry=0;p.yol=p.hedef=null;
 if(p.seyir){p.seyir.o.n--;p.seyir=null;}p.keep=false;
 olay(p.x,p.y,45);
 if(p.silah)dus(p.x,p.y,p.silah,p.silah==='m16'?R(20,45)|0:R(8,20)|0);
 else if(p.cop)dus(p.x,p.y,'tabanca',R(8,16)|0);
 if(p.cop&&rnd()<0.4)dus(p.x,p.y,'zirh',50);
 if(kim==='oyuncu'){stat('olduru');if(p.cop)crime(2,'Polis öldürdün!');else crime(1,'Cinayet işledin!',true);S.olum=0.4;}}
function ezildi(p,c){if(p.cocuk){p.down=3;return;}oldur(p,c===player.car?'oyuncu':'arac');}
function dus(x,y,tur,mermi){const[fx,fy]=freeSpot(x+R(-0.8,0.8),y+R(-0.8,0.8),0.3);DUSEN.push({x:fx,y:fy,tur,mermi,t:120,a:rnd()*TAU});}
function kivilcim(x,y,z){for(let i=0;i<4;i++)KAN.push({x,y,z,vx:R(-2,2),vy:R(-2,2),vz:R(1,3),t:0.25,r:0.05,c:0});}
function kan(x,y,z,a,n){for(let i=0;i<n;i++)KAN.push({x,y,z,vx:Math.cos(a)*R(0.5,2.5)+R(-0.8,0.8),vy:Math.sin(a)*R(0.5,2.5)+R(-0.8,0.8),vz:R(0,2),t:R(0.3,0.6),r:R(0.05,0.09),c:1});}

// ---------------------------------------------------------------- oyuncunun canı
// kurşun geçirmez yelek: kurşun ve patlama hasarını candan önce zırh yer (bıçağı tutmaz)
function yarala(d,kaynak){if(MODE!=='world')return;
 if(state.zirh>0&&kaynak!=='bicak'){const z=Math.min(state.zirh,d);state.zirh-=z;d-=z;S.zirhT=0.3;tone([1200,900],0.03,'square',0.025);zirhDom();
  if(state.zirh<=0){state.zirh=0;toast('🛡 Yeleğin parçalandı!','bad');}if(d<=0.01){shake=Math.max(shake,0.1);return;}}
 player.hp-=d;S.aci=Math.min(1,S.aci+0.35+d/40);shake=Math.max(shake,0.25);noise(0.05,0.15);
 if(player.hp<=0)oyuncuOldu(kaynak);}
function oyuncuOldu(kaynak){player.hp=PERK.hp;const W_=Math.floor(wanted),ceza=Math.min(state.money,Math.round(60+state.money*0.1));money(-ceza);stat('vuruldu');
 if(player.car){player.car=null;player.hidden=false;}player.anim=null;wanted=0;bustT=0;S.elde=null;S.ates=false;endMission(null);
 for(let i=peds.length-1;i>=0;i--)if(peds[i].cop&&!peds[i].devriye&&!peds[i].olu)peds.splice(i,1);
 for(let i=cars.length-1;i>=0;i--)if(cars[i].cop)cars.splice(i,1);UCAN.length=0;
 const[x,y]=freeSpot(...P(...HASTANE),0.5);player.x=x;player.y=y;CX=BX=VX=x;CY=BY=VY=y;dom();
 showScreen(`<h2 style="color:#e64a3c">✚ ${kaynak==='bicak'?'BIÇAKLANDIN':kaynak==='patlama'?'PATLAMADA YARALANDIN':'VURULDUN'}</h2><div class="sub">Cerrahpaşa · acil servis</div><p>Ameliyat başarılı geçti. Hastane masrafı: <b style="color:#ffd84a">₺${ceza}</b>.${W_?'<br>Polis seni hastanede aramadı; aranman düştü.':''}</p><button class="btn" data-act="close">DEVAM</button>`);}
const HASTANE=[41.0047,28.9393];

// ---------------------------------------------------------------- düşman ateşi (polis, kabadayı)
// index.html: updateCopPed ve kızgın kabadayı adımı bunu çağırır. true: dur ve ateş et (yürüme), false: yürümeye devam
// oyuncunun vurulacak yeri: yaya, araba ya da binek (helikopter, tekne, paraşüt, yüzme); z: nişan yüksekliği
function hedefNokta(){const ar=window.ULASIM&&ULASIM.U&&ULASIM.U.arac;
 if(ar&&ar.x!=null)return{x:ar.x,y:ar.y,z:(ar.z??hAt(ar.x,ar.y))+(ar.tur==='heli'?1.4:0.9),ar};
 if(player.car)return{x:player.car.x,y:player.car.y,z:hAt(player.car.x,player.car.y)+1};
 if(player.hidden)return null;return{x:player.x,y:player.y,z:hAt(player.x,player.y)+Math.max(0,player.jz||0)+1.1};}
function dusmanAtes(p,dt,d){if(!p.silah||p.down>0||p.olu)return false;const H=hedefNokta();if(!H)return false;
 if(p.cop&&wanted<2&&!p.asker)return false;const R_=(p.silah==='m16'?40:30)*(p.asker?1.6:1)*(H.ar&&H.ar.tur==='heli'?1.5:1);if(d>R_)return false;
 const tx=H.x,ty=H.y,havada=H.ar&&H.z-hAt(tx,ty)>14;
 p.losT=(p.losT||0)-dt;if(p.losT<=0){p.losT=0.4;p.los=havada||clearLine(p.x,p.y,tx,ty);}
 if(!p.los)return false;
 p.a=Math.atan2(ty-p.y,tx-p.x);p.nisan=1;
 p.atesT=(p.atesT??R(0.4,1))-dt;
 if(p.atesT<=0){const m16=p.silah==='m16';p.seri=(p.seri||0)+1;
  if(m16){if(p.seri<4)p.atesT=0.11;else{p.seri=0;p.atesT=R(0.9,1.5);}}else p.atesT=R(0.75,1.3);
  const mv=player.car?Math.hypot(player.car.vx,player.car.vy)>3:Math.hypot(player.x-(S.lpx??player.x),player.y-(S.lpy??player.y))>0.03;
  const sans=clamp(0.6-d*0.014-(mv?0.2:0),0.07,0.62),vurdu=rnd()<sans;
  const[mx,mh,my]=namlu(p.x,p.y,p.a,m16);let hx=tx,hy=ty,hz=H.z+R(-0.3,0.3);if(!vurdu){const k=R(0.8,2.2)*(rnd()<0.5?-1:1);hx+=Math.cos(p.a+Math.PI/2)*k;hy+=Math.sin(p.a+Math.PI/2)*k;hz+=R(-0.5,0.8);}
  IZ.push({x0:mx,z0:mh,y0:my,x1:hx,z1:hz,y1:hy,t:0.07,dus:1});p.flas=0.05;ses(TUR[p.silah],d,p.x,p.y);
  if(vurdu){const ar=H.ar;
   if(ar&&ar.tur==='heli'){kivilcim(hx,hy,hz);if(window.ASKER)ASKER.heliHasar(ar,m16?1.3:1.6,'dusman');if(rnd()<0.12)yarala(m16?5:7,'kursun');}   // helikopter gövdesi kurşunu çoğunlukla tutar
   else if(player.car){aracHasar(player.car,m16?2.6:3.2);if(rnd()<0.3)yarala(m16?5:7,'kursun');else{kivilcim(hx,hy,hAt(hx,hy)+1);shake=Math.max(shake,0.1);}}
   else if(ar&&ar.tur==='tekne'){kivilcim(hx,hy,hz);if(rnd()<0.4)yarala(m16?5:7,'kursun');}
   else yarala(m16?7:9,'kursun');}
  for(const q of peds)if(q!==p&&!q.cop&&!q.olu&&!(q.down>0)&&!(q.kaba&&q.silah)&&Math.hypot(q.x-p.x,q.y-p.y)<35){if(q.cocuk)cocukKac(q,1);else panik(q,p.x,p.y);}}
 return d<(p.cop?15:12);}

// ---------------------------------------------------------------- bıçaklı çocuk
const SOZ={gel:['Abi bi dakika!','Abi, bi sigara var mı?','Hey abi, dur bakalım.'],tehdit:['Cüzdanı ver abi, uzatma!','Parayı ver, kimse bir şey görmedi.','Abi sakin ol, parayı ver gideyim.'],
 kac:['Tamam abi tamam! Gidiyorum!','Yok yok, şaka yaptım abi!','Abi sakin, tamam!'],al:['Sağ ol abi.','Eyvallah abi.'],bicak:['Söyledim sana!']};
// semtin risk kademesi (mmo.js ZT: 0 güvenli … 3 yüksek)
const risk=()=>{try{return ZT[curZone]||0;}catch(e){return 0;}};
function cocukDogur(){const ris=risk()>=2;
 for(let k=0;k<20;k++){const an=rnd()*TAU,d=R(28,42),x=player.x+Math.cos(an)*d,y=player.y+Math.sin(an)*d,m=mb(x,y);if(!(m&1)||(m&2))continue;const q=pushCircle(x,y,0.4);if(q[0]||q[1])continue;
  if(!clearLine(x,y,player.x,player.y))continue;
  const p=mkPed(x,y,[38,38,42]);p.cocuk=1;p.keep=1;p.v=3.4;p.cd='gel';p.cdT=40;p.miktar=Math.min(Math.max(20,Math.round(state.money*0.15/5)*5),ris?160:110);return p;}
 return null;}
function konus(p,k){const t=pick(SOZ[k]);toast('"'+t+'"','bad');p.balon=t;p.balonT=3;}
function cocukKac(p,korktu){if(p.cd==='kac'||p.cd==='git')return;p.cd='kac';p.cdT=7;p.bicak=0;if(korktu)konus(p,'kac');}
function cocukAdim(p,dt){const dx=player.x-p.x,dy=player.y-p.y,d=Math.hypot(dx,dy),yer=yerde();p.cdT-=dt;if(p.balonT>0)p.balonT-=dt;
 if(p.down>0){p.down-=dt;return;}
 const yuru=(sp,a)=>{const nx=p.x+Math.cos(a)*sp*dt,ny=p.y+Math.sin(a)*sp*dt;if(walk(nx,ny)){p.x=nx;p.y=ny;}else p.a+=R(-1,1);p.step+=sp*dt;const q=pushCircle(p.x,p.y,0.36);p.x+=q[0];p.y+=q[1];};
 if(S.elde&&yer&&d<16&&p.cd!=='git')cocukKac(p,1);
 if(p.cd==='gel'){if(!yer||d>80||p.cdT<0){p.cd='git';return;}p.a=Math.atan2(dy,dx);if(d>2){yuru(p.v,p.a);if(d<12&&!p.sesli){p.sesli=1;konus(p,'gel');}}else{p.cd='tehdit';p.cdT=7;p.bicak=1;konus(p,'tehdit');tone([300,240],0.2,'triangle',0.05);}}
 else if(p.cd==='tehdit'){p.a=Math.atan2(dy,dx);if(!yer){p.cd='git';p.bicak=0;return;}
  if(d>5){p.cd='kovala';p.cdT=6;return;}
  if(p.cdT<=0){p.cd='kac';p.cdT=7;p.bicak=1;konus(p,'bicak');const al=Math.min(state.money,Math.round(p.miktar*1.5));yarala(18,'bicak');if(MODE==='world'&&al)money(-al,'Çocuk bıçakladı, parayı alıp kaçtı');}}
 else if(p.cd==='kovala'){p.a=Math.atan2(dy,dx);if(!yer||p.cdT<=0||d>40){p.cd='git';p.bicak=0;return;}if(d>2)yuru(5.2,p.a);else{p.cd='tehdit';p.cdT=Math.max(2.5,p.cdT);}}
 else if(p.cd==='kac'){p.bicak=0;const a=Math.atan2(-dy,-dx);p.a+=angDiff(a,p.a)*Math.min(1,dt*5);yuru(6,p.a);if(p.cdT<=0||d>70)return'sil';}
 else{p.bicak=0;const a=Math.atan2(-dy,-dx);p.a+=angDiff(a,p.a)*Math.min(1,dt*3);yuru(1.5,p.a);if(d>60)return'sil';}}
function cocukVer(){const p=S.cocuk;if(!p||p.cd!=='tehdit'||Math.hypot(p.x-player.x,p.y-player.y)>4)return false;
 const v=Math.min(state.money,p.miktar);if(v)money(-v,'Çocuğa parayı verdin');konus(p,'al');p.cd='git';p.bicak=0;return true;}
function cocukTick(dt){if(S.cocuk&&!peds.includes(S.cocuk))S.cocuk=null;
 if(!S.cocuk){S.cocT-=dt*(DARK>0.5?1.7:1)*[0.4,1,1.4,1.8][risk()];if(S.cocT<=0&&yerde()&&!mission.stage&&state.money>=20){S.cocT=R(70,140);S.cocuk=cocukDogur();}return;}
 const p=S.cocuk;if(cocukAdim(p,dt)==='sil'||Math.hypot(p.x-player.x,p.y-player.y)>200){peds.splice(peds.indexOf(p),1);S.cocuk=null;}}

// ---------------------------------------------------------------- her kare
HOOK.tick.push(dt=>{if(MODE!=='world')return;
 S.cool=Math.max(0,S.cool-dt);S.zirhT=Math.max(0,S.zirhT-dt);S.patT-=dt;S.yay=Math.max(0,S.yay-dt*2.4);S.isabet=Math.max(0,S.isabet-dt);S.olum=Math.max(0,S.olum-dt);S.flas=Math.max(0,S.flas-dt);S.aci=Math.max(0,S.aci-dt*0.9);S.sucT-=dt;
 if(S.dol>0){S.dol-=dt;if(S.dol<=0&&S.elde){const w=state.silah[S.elde],k=Math.min(TUR[S.elde].sarjor-w.s,w.y);w.s+=k;w.y-=k;tone([440,660],0.06,'square',0.04);dom();}}
 if(S.elde&&!sahip(S.elde))S.elde=null;
 if(kilitli()){S.mx=W/2;S.my=H/2;}
 if(aktif()){nisan();if(S.ates&&(TUR[S.elde].oto||S.tetik)&&S.cool<=0&&S.dol<=0){S.tetik=false;atesEt();}
  // fare ekran kenarındaysa kamera o yana döner
  if(V3()&&!isTouch&&S.mx>=0&&!kilitli()){const k=S.mx<W*0.07?1:S.mx>W*0.93?-1:0;if(k){cam3.uYaw+=k*dt*1.6;cam3.uT=1;}}}
 else if(S.elde&&player.car)S.ates=false;
 S.lpx=player.x;S.lpy=player.y;
 // yerdeki silahlar
 for(let i=DUSEN.length-1;i>=0;i--){const d=DUSEN[i];d.t-=dt;if(d.t<=0){DUSEN.splice(i,1);continue;}
  if(yerde()&&Math.hypot(d.x-player.x,d.y-player.y)<1.4){DUSEN.splice(i,1);al(d.tur,d.mermi);}}
 for(let i=IZ.length-1;i>=0;i--){IZ[i].t-=dt;if(IZ[i].t<=0)IZ.splice(i,1);}
 ucanAdim(dt);
 for(const c of cars){if(!(c.yanT>0))continue;c.yanT-=dt;if(Math.abs(c.x-player.x)>150||Math.abs(c.y-player.y)>150)continue;const g=hAt(c.x,c.y);
  if(rnd()<dt*9)DUMAN.push({x:c.x+R(-1,1),y:c.y+R(-0.6,0.6),z:g+1.3,t:0,max:R(2.5,4),r:R(0.7,1.1),koyu:1});
  if(c.yanT>4&&rnd()<dt*16)DUMAN.push({x:c.x+R(-1.2,1.2),y:c.y+R(-0.6,0.6),z:g+1,t:0,max:R(0.35,0.6),r:R(0.35,0.6),koyu:0,alev:1});}
 for(let i=PATLA.length-1;i>=0;i--){PATLA[i].t+=dt;if(PATLA[i].t>1)PATLA.splice(i,1);}
 for(let i=DUMAN.length-1;i>=0;i--){const d=DUMAN[i];d.t+=dt;d.z+=dt*(d.alev?2.2:d.koyu?1.1:0.3);if(d.t>d.max)DUMAN.splice(i,1);}if(DUMAN.length>140)DUMAN.splice(0,DUMAN.length-140);
 for(let i=KAN.length-1;i>=0;i--){const k=KAN[i];k.t-=dt;if(k.t<=0){KAN.splice(i,1);continue;}k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt;k.vz-=9*dt;}
 for(const p of peds){if(p.flas>0)p.flas-=dt;if(p.nisan>0)p.nisan-=dt*2;}
 cocukTick(dt);
 const on=!!S.elde&&!isTouch&&yerde()&&!bigMap;document.body.classList.toggle('nisanda',on);
 if(isTouch){B.classList.toggle('silahli',!!S.elde&&yerde());B.classList.toggle('silahvar',SIRA.some(sahip)&&yerde());}});
const B=document.body;

// ---------------------------------------------------------------- girdi
// 1 tabanca, 2 M16, 3 el bombası, 4 RPG, 5 keskin nişancı; eldeki silahın tuşuna yeniden basmak kaldırır (G yiyecek tuşu olarak kalır)
HOOK.key.push(code=>{const t=TUS[code];if(t)cek(t);});
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;S.mx=e.clientX;S.my=e.clientY;},{passive:true});
// imleç kilitli değilse ilk tık kilitler (ateş etmez; index.html kilidi ister)
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0||!aktif()||e.target!==cv)return;if(window.FARE&&FARE.uygun()&&!FARE.kilit())return;e.stopPropagation();S.ates=true;S.tetik=true;S.mx=e.clientX;S.my=e.clientY;},true);
addEventListener('pointerup',e=>{if(e.button===0)S.ates=false;});
addEventListener('blur',()=>{S.ates=false;});
cv.addEventListener('contextmenu',e=>{if(MODE==='world')e.preventDefault();});
// dokunmatik düğmeler: SİLAH (çek/kaldır) ve ATEŞ (basılı tut)
const css=document.createElement('style');css.textContent=`
body.nisanda #c{cursor:none}
#hZirh{color:var(--nazar2,#7cc8ff);transition:transform .12s ease-out}#hZirh.vur{transform:scale(1.12)}body:not(.touch) #hZirh{order:2}
#hZirh::before{content:'';flex:none;width:17px;height:17px;background:currentColor;filter:drop-shadow(1px 1px 0 #000);
 -webkit-mask:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 1.5 3 5v6.4c0 5.4 3.8 9.8 9 11.1 5.2-1.3 9-5.7 9-11.1V5z'/%3E%3C/svg%3E") center/contain no-repeat;
 mask:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 1.5 3 5v6.4c0 5.4 3.8 9.8 9 11.1 5.2-1.3 9-5.7 9-11.1V5z'/%3E%3C/svg%3E") center/contain no-repeat}
#silahHud{position:fixed;right:14px;top:58px;z-index:2;display:none;align-items:baseline;gap:8px;pointer-events:none;color:var(--ak,#f5f1e8);
 text-shadow:2px 2px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000}
#silahHud.on{display:flex}
#silahHud .ad{font:400 13px var(--fd,Impact),Impact,sans-serif;letter-spacing:1px;color:var(--taksi,#ffc61a)}
#silahHud .m{font:800 24px var(--fb,'Arial Narrow'),sans-serif;font-variant-numeric:tabular-nums}
#silahHud .y{font:700 15px var(--fb,'Arial Narrow'),sans-serif;color:var(--soluk,#a9adb8);font-variant-numeric:tabular-nums}
#silahHud.bos .m{color:var(--neon,#ff3b3b)}
#silahHud .dol{font:700 13px var(--fb,'Arial Narrow'),sans-serif;color:var(--taksi,#ffc61a);font-style:italic}
/* dokunmatikte sağ üst köşe mini harita ve olay şeridiyle dolu: mermi sayacı ATEŞ'in hemen üstünde, başparmağın gördüğü yerde.
   Silah çekiliyken KAVGA düğmesi gizli (aynı yerde duruyor, ATEŞ onun işini görüyor). */
body.touch #silahHud{top:auto;bottom:calc(108px + env(safe-area-inset-bottom,0px));right:calc(104px + env(safe-area-inset-right,0px))}
body.touch.silahli #tbF{display:none}
#tbSil,#tbAtes{display:none}
body.touch.silahvar:not(.incar) #tbSil{display:flex;right:calc(196px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:54px;height:54px;font-size:11px}
body.touch.silahli:not(.incar) #tbSil{border-color:var(--taksi,#ffc61a);color:var(--taksi,#ffc61a)}
body.touch.silahli:not(.incar) #tbAtes{display:flex;right:calc(110px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));width:76px;height:76px;font-size:15px;
 border:3px solid var(--neon,#ff3b3b);background:rgba(80,16,12,.78);color:#fff}
body.touch.silahli #tbAtes.on{background:rgba(255,59,59,.92)}`;
document.head.appendChild(css);
const hud=document.createElement('div');hud.id='silahHud';document.body.appendChild(hud);
// zırh çipi: can çipinin hemen yanında, yelek varken görünür (kalkan simgesi CSS maskesi)
const hz=document.createElement('div');hz.className='chip';hz.id='hZirh';{const h=document.getElementById('hHp');if(h)h.after(hz);else document.body.appendChild(hz);}
function zirhDom(){const z=Math.round(state.zirh||0);hz.style.display=z>0&&MODE!=='title'?'':'none';hz.innerHTML='<b>'+z+'</b>';hz.classList.toggle('vur',S.zirhT>0);}
// oyuna her girişte: tabanca, M16, el bombası, RPG, keskin nişancı tüfeği ve yelek (eksikse tamamlanır)
function techizat(){if(!state.silah)state.silah={};for(const t in TEHIZAT){const w=state.silah[t]||(state.silah[t]={s:0,y:0});const[a,b]=TEHIZAT[t];w.s=Math.max(w.s,a);w.y=Math.max(w.y,b);}
 state.zirh=Math.max(state.zirh||0,100);save();dom();zirhDom();
 setTimeout(()=>toast(isTouch?'🔫 Tabanca, M16, el bombası, RPG, keskin nişancı tüfeği (cephane sınırsız) ve kurşun geçirmez yelekle çıktın. SİLAH düğmesi silahları sırayla çeker.':'🔫 Tabanca, M16, el bombası, RPG, keskin nişancı tüfeği (cephane sınırsız) ve kurşun geçirmez yelekle çıktın. 1–5 silah çeker, fareyle bak, sol tık ateş; tüfekte sağ tık dürbün.','good'),900);}
// her doğuşta (eski ve yeni karakter): tabanca, M16, el bombası, RPG, keskin nişancı tüfeği ve yelek; cephane sınırsız
const eskiBasla=window.startGame;window.startGame=function(){const r=eskiBasla.apply(this,arguments);techizat();return r;};
function dom(){if(!S.elde||player.car){hud.classList.remove('on');return;}const w=state.silah[S.elde],D=TUR[S.elde];hud.classList.add('on');hud.classList.remove('bos');
 // masaüstünde sağ üstteki durum kutusunun (seviye, saat, para, aranma yıldızları) hemen altında; kutunun boyu yıldızlarla değişir
 if(!isTouch){const H=document.getElementById('hud');if(H){const b=H.getBoundingClientRect();hud.style.top=Math.round(b.bottom+8)+'px';}}
 hud.innerHTML=`<span class="ad">${D.ad}</span><span class="m">∞</span><span class="y">sınırsız</span>`;}
{const yap=(id,txt)=>{const d=document.createElement('div');d.className='tb';d.id=id;d.textContent=txt;document.body.appendChild(d);return d;};
 const sb=yap('tbSil','SİLAH'),ab=yap('tbAtes','ATEŞ');
 sb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();sirala();});
 ab.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();S.ates=true;S.tetik=true;ab.classList.add('on');try{ab.setPointerCapture(e.pointerId);}catch(_){}});
 for(const ev of['pointerup','pointercancel'])ab.addEventListener(ev,()=>{S.ates=false;ab.classList.remove('on');});}
setInterval(()=>{if(S.elde)dom();else hud.classList.remove('on');zirhDom();},250);

// ---------------------------------------------------------------- 2D: nişangâh, isabet işareti, acı
HOOK.overlay.push(is3d=>{if(MODE!=='world')return;
 if(S.zirhT>0){const k=S.zirhT/0.3,gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.75);gr.addColorStop(0,'rgba(80,170,255,0)');gr.addColorStop(1,`rgba(80,170,255,${0.4*k})`);g.fillStyle=gr;g.fillRect(0,0,W,H);}
 // imleç kilitli değilken: sahneye tıklayınca fareyle bakış başlar
 if(is3d&&window.FARE&&FARE.uygun()&&!FARE.kilit()){g.save();g.font='700 14px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';const t='TIKLA · fareyle bak     Esc · imleci bırak',w=g.measureText(t).width+28;
  g.fillStyle='rgba(13,14,18,.78)';g.beginPath();g.roundRect?g.roundRect(W/2-w/2,H-78,w,28,14):g.rect(W/2-w/2,H-78,w,28);g.fill();g.fillStyle='#f5f1e8';g.fillText(t,W/2,H-64);g.restore();}
 if(S.aci>0){const k=S.aci,gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);gr.addColorStop(0,'rgba(180,0,0,0)');gr.addColorStop(1,`rgba(180,0,0,${0.55*k})`);g.fillStyle=gr;g.fillRect(0,0,W,H);}
 // çocuğun sözü ve "E: parayı ver"
 const c=S.cocuk;if(c&&is3d&&R3){const v=new THREE.Vector3(c.x,hAt(c.x,c.y)+2.05,c.y).project(R3.camera);if(v.z<1){const sx=(v.x+1)/2*W,sy=(1-v.y)/2*H;
  g.save();g.textAlign='center';g.textBaseline='middle';
  if(c.balonT>0&&c.balon){g.font='700 15px "Barlow Condensed","Arial Narrow",sans-serif';const w=g.measureText(c.balon).width+18;g.fillStyle='rgba(13,14,18,.86)';g.fillRect(sx-w/2,sy-34,w,24);g.fillStyle='#f5f1e8';g.fillText(c.balon,sx,sy-22);}
  if(c.cd==='tehdit'){const k=clamp(c.cdT/7,0,1);g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(sx,sy+8,15,0,TAU);g.stroke();g.strokeStyle='#ff3b3b';g.beginPath();g.arc(sx,sy+8,15,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
   g.font='400 13px Bungee,Impact,sans-serif';const t=(isTouch?'BİN':'E')+' · ₺'+Math.min(state.money,c.miktar)+' VER';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(t,sx,sy+38);g.fillStyle='#ffc61a';g.fillText(t,sx,sy+38);}
  g.restore();}}
 if(!aktif()||(window.KESKIN&&KESKIN.durbunde())||(window.AGIR&&AGIR.sahnede()))return;   // dürbün kendi artısını çizer; sinematikte nişangâh yok
 // nişangâh: dört çizgi, araları sapmayla açılır; hedefin üstündeyken kırmızı; isabette çarpı, öldürünce büyük çarpı
 let x=S.mx,y=S.my;
 if(isTouch||x<0||S.kilit){const t=S.kilit;let wx=S.ax,wy=S.ay,wz=hAt(wx,wy)+1.2;if(t){wx=t.x;wy=t.y;wz=hAt(t.x,t.y)+(t.down>0?0.3:1.15);}
  if(is3d&&R3){const v=new THREE.Vector3(wx,wz,wy).project(R3.camera);if(v.z>1)return;x=(v.x+1)/2*W;y=(1-v.y)/2*H;}else[x,y]=w2s(wx,wy);}
 // el bombası: düşeceği yer ve öldürücü alan (3,5 m) yerde halka
 if(S.elde==='bomba'&&is3d&&R3){let dx=S.ax-player.x,dy=S.ay-player.y,d=Math.hypot(dx,dy);if(isTouch&&!S.kilit){dx=Math.cos(player.a);dy=Math.sin(player.a);d=1;dx*=15;dy*=15;d=15;}
  if(d>0.5){const dd=clamp(d,3,30),cx=player.x+dx/d*dd,cy=player.y+dy/d*dd,gz=hAt(cx,cy)+0.05,v=new THREE.Vector3();g.save();g.beginPath();
   let ok=true;for(let i=0;i<=24;i++){const a=i/24*TAU;v.set(cx+Math.cos(a)*3.5,gz,cy+Math.sin(a)*3.5).project(R3.camera);if(v.z>1){ok=false;break;}const sx=(v.x+1)/2*W,sy=(1-v.y)/2*H;if(i)g.lineTo(sx,sy);else g.moveTo(sx,sy);}
   if(ok){g.setLineDash([6,6]);g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.55)';g.stroke();g.lineWidth=2;g.strokeStyle='#ff8a00';g.stroke();g.setLineDash([]);}g.restore();}}
 const D=TUR[S.elde],gap=7+S.yay*16+(D.oto?3:0),L=9,kir=!!S.kilit;
 g.save();g.translate(x,y);g.lineCap='round';
 for(const[w,col]of[[5,'rgba(0,0,0,.75)'],[2.4,kir?'#ff3b3b':'#ffc61a']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();
  for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(a*gap,b*gap);g.lineTo(a*(gap+L),b*(gap+L));}g.stroke();}
 g.fillStyle=kir?'#ff3b3b':'#ffc61a';g.beginPath();g.arc(0,0,1.8,0,TAU);g.fill();
 if(S.isabet>0||S.olum>0){const k=S.olum>0?1.6:1,a=Math.min(1,(S.olum||S.isabet)*5);g.globalAlpha=a;g.strokeStyle=S.olum>0?'#ff3b3b':'#fff';g.lineWidth=2.6;g.beginPath();
  for(const[a1,b1]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.moveTo(a1*6*k,b1*6*k);g.lineTo(a1*13*k,b1*13*k);}g.stroke();g.globalAlpha=1;}
 if(S.dol>0){const k=1-S.dol/D.dolum;g.strokeStyle='#ffc61a';g.lineWidth=3;g.beginPath();g.arc(0,0,gap+L+6,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();}
 g.restore();});
// 2D görünümde yerdeki silahlar
HOOK.dyn.push(dyn=>{for(const u of UCAN)dyn(u.x,u.y,1,()=>{g.save();g.translate(u.x,u.y);if(u.tur==='bomba'){g.fillStyle='#3d4a2a';g.beginPath();g.arc(0,0,0.22,0,TAU);g.fill();g.strokeStyle='#ffc61a';g.lineWidth=0.06;g.stroke();}
  else{g.rotate(Math.atan2(u.vy,u.vx));g.fillStyle='#5c6238';g.fillRect(-0.4,-0.08,0.8,0.16);g.fillStyle='#ff8a00';g.fillRect(-0.7,-0.06,0.3,0.12);}g.restore();},null);});
HOOK.dyn.push(dyn=>{for(const d of DUSEN)dyn(d.x,d.y,1,()=>{g.save();g.translate(d.x,d.y);g.rotate(d.a);g.fillStyle='#ffc61a';g.globalAlpha=0.35+0.25*Math.sin(T*5);g.beginPath();g.arc(0,0,0.9,0,TAU);g.fill();g.globalAlpha=1;
 if(d.tur==='zirh'){g.fillStyle='#1d2a3c';g.fillRect(-0.3,-0.35,0.6,0.7);}else{g.fillStyle='#1c1d20';g.fillRect(-0.35,-0.07,d.tur==='sniper'?1.25:d.tur==='m16'||d.tur==='rpg'?0.95:0.45,0.14);}g.restore();},null);});

// ---------------------------------------------------------------- 3D: eldeki silah, kol duruşu, yerdeki silahlar, mermi izi, ağız ateşi, kan
const M3={};
function malz(){if(M3.metal)return;M3.metal=new THREE.MeshLambertMaterial({color:0x1d1e22});M3.metal2=new THREE.MeshLambertMaterial({color:0x34363c});M3.agac=new THREE.MeshLambertMaterial({color:0x2a2b2e});
 M3.bicak=new THREE.MeshLambertMaterial({color:0xd0d4da,emissive:0x222428});M3.sap=new THREE.MeshLambertMaterial({color:0x3a2416});
 M3.haki=new THREE.MeshLambertMaterial({color:0x4b5530});M3.haki2=new THREE.MeshLambertMaterial({color:0x3a4426});M3.yelek=new THREE.MeshLambertMaterial({color:0x1d2a3c});M3.zeytin=new THREE.MeshLambertMaterial({color:0x4c5a34});M3.zeytin2=new THREE.MeshLambertMaterial({color:0x3b4628});M3.mercek=new THREE.MeshLambertMaterial({color:0x0c1118,emissive:0x0a2a3a});M3.serit=new THREE.MeshLambertMaterial({color:0x3a4a60});
 M3.kure=new THREE.SphereGeometry(1,10,8);M3.silindir=new THREE.CylinderGeometry(1,1,1,12);M3.koni=new THREE.ConeGeometry(1,1,12);}
// silindir / koni +x boyunca (uzunluk l, yarıçap r)
const boru=(gr,m,geo,r,l,x,y,z=0)=>{const b=new THREE.Mesh(geo,m);b.scale.set(r,l,r);b.rotation.z=-Math.PI/2;b.position.set(x,y,z);b.castShadow=true;gr.add(b);return b;};
const kutu=(gr,m,sx,sy,sz,x,y,z,rz=0)=>{const b=new THREE.Mesh(R3.G.box,m);b.scale.set(sx,sy,sz);b.position.set(x,y,z);b.rotation.z=rz;b.castShadow=true;gr.add(b);return b;};
// silahlar +x'e bakar, kabza eldedir (orijin)
function silahMesh(tur){malz();const gr=new THREE.Group();
 if(tur==='tabanca'){kutu(gr,M3.metal,0.2,0.035,0.03,0.07,0.055,0);kutu(gr,M3.metal2,0.17,0.03,0.028,0.06,0.025,0);kutu(gr,M3.metal,0.045,0.11,0.03,-0.01,-0.03,0,0.25);}
 else if(tur==='m16'){kutu(gr,M3.metal,0.36,0.07,0.05,0.05,0.04,0);kutu(gr,M3.metal2,0.3,0.035,0.035,0.38,0.05,0);kutu(gr,M3.metal,0.12,0.02,0.02,0.58,0.05,0);
  kutu(gr,M3.agac,0.22,0.08,0.045,-0.24,0.02,0,-0.08);kutu(gr,M3.metal,0.04,0.12,0.035,0.08,-0.05,0,-0.18);kutu(gr,M3.metal,0.045,0.09,0.03,-0.03,-0.04,0,0.25);
  kutu(gr,M3.metal2,0.16,0.03,0.025,0.06,0.1,0);kutu(gr,M3.metal,0.02,0.05,0.02,0.45,0.08,0);}
 else if(tur==='bomba'){const k=new THREE.Mesh(M3.kure,M3.haki2);k.scale.set(0.045,0.058,0.045);k.position.y=0.02;k.castShadow=true;gr.add(k);
  kutu(gr,M3.metal2,0.03,0.025,0.03,0,0.085,0);kutu(gr,M3.metal2,0.012,0.07,0.018,0.03,0.05,0,-0.2);}
 else if(tur==='rpg'){// orijin arka kabza; boru 1 m, ucunda savaş başlığı
  boru(gr,M3.haki,M3.silindir,0.045,1.0,0.05,0.13);boru(gr,M3.haki2,M3.silindir,0.06,0.1,-0.47,0.13);boru(gr,M3.haki2,M3.silindir,0.075,0.14,0.6,0.13);boru(gr,M3.haki2,M3.koni,0.075,0.26,0.8,0.13);
  kutu(gr,M3.metal,0.04,0.12,0.035,0,0.05,0,0.2);kutu(gr,M3.metal,0.04,0.1,0.035,0.32,0.06,0,0.2);kutu(gr,M3.metal,0.06,0.05,0.02,0.15,0.19,-0.03);}
 else if(tur==='sniper'){// orijin kabza: zeytin yeşili kundak ve dipçik, uzun namlu ve namlu freni, üstte dürbün, sürgü kolu, katlı çatal ayak
  kutu(gr,M3.zeytin,0.62,0.085,0.06,0.12,0.03,0);kutu(gr,M3.zeytin,0.34,0.13,0.055,-0.33,0.0,0,-0.06);kutu(gr,M3.zeytin2,0.05,0.15,0.058,-0.5,-0.005,0);
  kutu(gr,M3.zeytin2,0.1,0.045,0.05,-0.22,-0.075,0,0.5);kutu(gr,M3.metal,0.045,0.1,0.035,-0.02,-0.06,0,0.25);kutu(gr,M3.metal,0.07,0.1,0.04,0.12,-0.06,0);
  kutu(gr,M3.metal2,0.3,0.05,0.045,0.06,0.08,0);boru(gr,M3.metal,M3.silindir,0.017,0.78,0.78,0.07);boru(gr,M3.metal2,M3.silindir,0.03,0.1,1.2,0.07);
  boru(gr,M3.metal,M3.silindir,0.034,0.34,0.08,0.165);boru(gr,M3.metal,M3.silindir,0.046,0.08,0.28,0.165);boru(gr,M3.metal,M3.silindir,0.042,0.07,-0.1,0.165);
  {const c=new THREE.Mesh(M3.silindir,M3.mercek);c.scale.set(0.04,0.01,0.04);c.rotation.z=-Math.PI/2;c.position.set(0.325,0.165,0);gr.add(c);}
  kutu(gr,M3.metal2,0.03,0.05,0.03,0.04,0.12,0);kutu(gr,M3.metal2,0.03,0.05,0.03,0.17,0.12,0);
  kutu(gr,M3.metal,0.015,0.015,0.09,-0.05,0.08,0.05);{const t=new THREE.Mesh(M3.kure,M3.metal2);t.scale.setScalar(0.02);t.position.set(-0.05,0.08,0.1);gr.add(t);}
  kutu(gr,M3.metal,0.32,0.012,0.012,0.52,-0.005,0.025);kutu(gr,M3.metal,0.32,0.012,0.012,0.52,-0.005,-0.025);}
 else if(tur==='zirh'){kutu(gr,M3.yelek,0.42,0.14,0.5,0,0,0);kutu(gr,M3.serit,0.44,0.15,0.06,0,0,0.12);kutu(gr,M3.serit,0.44,0.15,0.06,0,0,-0.12);}
 else{kutu(gr,M3.sap,0.12,0.034,0.03,0,0,0);kutu(gr,M3.metal2,0.015,0.05,0.04,0.065,0,0);kutu(gr,M3.bicak,0.22,0.045,0.008,0.18,0.006,0);}
 return gr;}
function roketMesh(){malz();const gr=new THREE.Group(),z=(m,geo,r,l,zz)=>{const b=new THREE.Mesh(geo,m);b.scale.set(r,l,r);b.rotation.x=Math.PI/2;b.position.z=zz;gr.add(b);};
 z(M3.haki2,M3.silindir,0.06,0.3,0);z(M3.haki2,M3.koni,0.07,0.24,0.26);z(M3.metal,M3.silindir,0.025,0.4,-0.33);return gr;}
const _v=typeof THREE!=='undefined'?[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()]:null;
function kemikler(K){if(K.ix)return K.ix;const ad=n=>K.M.kemik.findIndex(k=>k.ad==='mixamorig:'+n);
 return K.ix={ra:ad('RightArm'),rf:ad('RightForeArm'),rh:ad('RightHand'),la:ad('LeftArm'),lf:ad('LeftForeArm'),lh:ad('LeftHand'),sp:ad('Spine2')};}
// kemik i'yi, çocuğu ic dünya yönü D'yi gösterecek biçimde döndür
function yon(K,i,ic,D){const A=K.kem[i],C=K.kem[ic],a=_v[0],c=_v[1];A.updateMatrixWorld(true);A.getWorldPosition(a);C.getWorldPosition(c);c.sub(a).normalize();
 const q=_v[3].setFromUnitVectors(c,D),wq=A.getWorldQuaternion(_v[4]),pq=A.parent.getWorldQuaternion(_v[5]);
 A.quaternion.copy(pq.invert().multiply(q.multiply(wq)));A.updateMatrixWorld(true);}
// iki kemikli IK: el (ih) dünya noktası Tw'ye; dirsek 'kutup' yönüne (aşağı ve dışa) kırılır. Ön kol ve el önce dinlenme duruşuna döner.
const pos=(K,i)=>K.kem[i].getWorldPosition(new THREE.Vector3());
function kolIK(K,ia,ifo,ih,Tw,kutup){K.kem[ifo].quaternion.fromArray(K.M.kemik[ifo].q);K.kem[ih].quaternion.fromArray(K.M.kemik[ih].q);K.kem[ia].updateMatrixWorld(true);
 const S_=pos(K,ia),E=pos(K,ifo),H=pos(K,ih),L1=E.distanceTo(S_),L2=H.distanceTo(E),dv=Tw.clone().sub(S_),d0=dv.length()||1e-3;dv.divideScalar(d0);
 const d=clamp(d0,Math.abs(L1-L2)+0.01,L1+L2-0.002),ca=clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),sa=Math.sqrt(1-ca*ca);
 const pl=kutup.clone().sub(dv.clone().multiplyScalar(kutup.dot(dv)));if(pl.lengthSq()<1e-6)pl.set(0,-1,0);pl.normalize();
 const dir=_v[2];const El=S_.clone().add(dv.clone().multiplyScalar(L1*ca)).add(pl.multiplyScalar(L1*sa));
 yon(K,ia,ifo,dir.copy(El).sub(S_).normalize());const T2=S_.clone().add(dv.multiplyScalar(d));yon(K,ifo,ih,dir.copy(T2).sub(pos(K,ifo)).normalize());}
// silah tutuş duruşu; dönüş: silahın o grubundaki yeri (yerel) ya da null
// tabanca: iki el göğsün önünde, kollar nişana uzanır. M16: dipçik sağ omuzda, sağ el kabzada, sol el el kundağında. Bıçak: sağ el öne-aşağı.
function kolDurus(o,p,tur){const K=o.userData.kr;if(!K)return null;const ix=kemikler(K);if(ix.ra<0||ix.rf<0||ix.rh<0)return null;o.updateMatrixWorld(true);
 const a=p.a,f=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),sg=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),asagi=new THREE.Vector3(0,-1,0);
 const ra=pos(K,ix.ra),la=ix.la>=0?pos(K,ix.la):ra.clone(),gogus=ra.clone().add(la).multiplyScalar(0.5);
 const yerel=v=>v.applyMatrix4(_m.copy(o.matrixWorld).invert());
 if(tur==='bicak'||tur==='bomba'){const T_=ra.clone().add(f.clone().multiplyScalar(0.38)).add(new THREE.Vector3(0,-0.32,0));kolIK(K,ix.ra,ix.rf,ix.rh,T_,asagi.clone().add(sg.clone().multiplyScalar(0.6)));return yerel(pos(K,ix.rh));}
 if(tur==='rpg'){const kab=ra.clone().add(f.clone().multiplyScalar(0.16)).add(sg.clone().multiplyScalar(-0.04)).add(new THREE.Vector3(0,-0.12,0));
  kolIK(K,ix.ra,ix.rf,ix.rh,kab.clone(),asagi.clone().add(sg.clone().multiplyScalar(0.9)));
  if(ix.la>=0)kolIK(K,ix.la,ix.lf,ix.lh,kab.clone().add(f.clone().multiplyScalar(0.32)).add(new THREE.Vector3(0,0.01,0)),asagi.clone().add(sg.clone().multiplyScalar(-0.9)));
  return yerel(kab);}
 if(tur==='sniper'){const sil=ra.clone().add(f.clone().multiplyScalar(0.28)).add(sg.clone().multiplyScalar(-0.07)).add(new THREE.Vector3(0,-0.06,0));
  kolIK(K,ix.ra,ix.rf,ix.rh,sil.clone().add(f.clone().multiplyScalar(0.06)).add(new THREE.Vector3(0,-0.06,0)),asagi.clone().add(sg.clone().multiplyScalar(0.9)));
  if(ix.la>=0)kolIK(K,ix.la,ix.lf,ix.lh,sil.clone().add(f.clone().multiplyScalar(0.5)).add(new THREE.Vector3(0,-0.04,0)),asagi.clone().add(sg.clone().multiplyScalar(-0.9)));
  return yerel(sil);}
 if(tur==='m16'){const sil=ra.clone().add(f.clone().multiplyScalar(0.3)).add(sg.clone().multiplyScalar(-0.07)).add(new THREE.Vector3(0,-0.05,0));
  kolIK(K,ix.ra,ix.rf,ix.rh,sil.clone().add(f.clone().multiplyScalar(0.07)).add(new THREE.Vector3(0,-0.06,0)),asagi.clone().add(sg.clone().multiplyScalar(0.9)));
  if(ix.la>=0)kolIK(K,ix.la,ix.lf,ix.lh,sil.clone().add(f.clone().multiplyScalar(0.36)).add(new THREE.Vector3(0,-0.04,0)),asagi.clone().add(sg.clone().multiplyScalar(-0.9)));
  return yerel(sil);}
 const T_=gogus.add(f.clone().multiplyScalar(0.5)).add(new THREE.Vector3(0,-0.04,0));
 kolIK(K,ix.ra,ix.rf,ix.rh,T_.clone().add(sg.clone().multiplyScalar(0.02)),asagi.clone().add(sg.clone().multiplyScalar(0.7)));
 if(ix.la>=0)kolIK(K,ix.la,ix.lf,ix.lh,T_.clone().add(sg.clone().multiplyScalar(-0.04)).add(f.clone().multiplyScalar(-0.04)),asagi.clone().add(sg.clone().multiplyScalar(-0.7)));
 return yerel(pos(K,ix.rh));}
const _m=typeof THREE!=='undefined'?new THREE.Matrix4():null;
function eldeSilah(o,tur){const ud=o.userData;if(ud.silahTur===tur)return ud.silahO;if(ud.silahO){o.remove(ud.silahO);ud.silahO=null;}ud.silahTur=tur;if(!tur)return null;
 ud.silahO=silahMesh(tur);o.add(ud.silahO);return ud.silahO;}
// poseHuman'dan sonra: silahı (ya da bıçağı) tutanların kolu ve eldeki model
const eskiPoz=window.poseHuman;
window.poseHuman=function(o,p){eskiPoz(o,p);if(!R3)return;
 const oy=p===player,tur=oy?(aktif()&&!(S.elde==='bomba'&&!state.silah.bomba.s)?S.elde:null):p.olu||p.down>0?null:p.cocuk?(p.bicak?'bicak':null):(p.silah&&(p.nisan>0||(p.cop&&wanted>=2)||(p.kaba&&p.angry>0)))?p.silah:null;
 if(p.cocuk&&o.scale.x!==0.9)o.scale.setScalar(0.9);
 const s=eldeSilah(o,tur);if(!s)return;const h=kolDurus(o,p,tur);
 if(h)s.position.copy(h);else s.position.set(0.55,1.3,0.2);
 s.rotation.set(0,0,tur==='bicak'?-0.5:tur==='bomba'?0.3:0);};
// sahnedeki tekil nesneler
let iz3=null,flas3=[],kan3=null,isik3=null,ates3=null,duman3=[],dumanDoku=null;const yer3=new Map(),ucan3=new Map(),patla3=new Map(),is3=[];
function atesDokusu(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,214,140,1)');gr.addColorStop(0.3,'rgba(255,140,40,.9)');gr.addColorStop(0.7,'rgba(200,60,10,.45)');gr.addColorStop(1,'rgba(120,20,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function dumanDokusu(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(0.5,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
function flasDoku(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,220,1)');gr.addColorStop(0.35,'rgba(255,200,80,.85)');gr.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
HOOK.sync3.push(sc=>{
 if(!iz3){const N=48,geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));
  iz3=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xffe9a8,transparent:true,opacity:0.85}));iz3.frustumCulled=false;sc.add(iz3);
  const ft=flasDoku();for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.visible=false;s.scale.set(0.7,0.7,1);sc.add(s);flas3.push(s);}
  const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(160*3),3));kg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(160*3),3));
  kan3=new THREE.Points(kg,new THREE.PointsMaterial({size:0.09,vertexColors:true}));kan3.frustumCulled=false;sc.add(kan3);
  // patlama ışığı sahnede hep durur (sonradan ışık eklemek bütün malzemeleri yeniden derletir); şiddeti 0
  isik3=new THREE.PointLight(0xff9030,0,32,1.6);sc.add(isik3);ates3=atesDokusu();dumanDoku=dumanDokusu();
  for(let i=0;i<140;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:dumanDoku,transparent:true,depthWrite:false,color:0x333333}));m.visible=false;sc.add(m);duman3.push(m);}}
 {const a=iz3.geometry.attributes.position.array;a.fill(0);let i=0;for(const z of IZ){if(i>=48)break;a.set([z.x0,z.z0,z.y0,z.x1,z.z1,z.y1],i*6);i++;}iz3.geometry.attributes.position.needsUpdate=true;}
 {const a=kan3.geometry.attributes.position.array,c=kan3.geometry.attributes.color.array;a.fill(-999);let i=0;for(const k of KAN){if(i>=160)break;a[i*3]=k.x;a[i*3+1]=k.z;a[i*3+2]=k.y;
   if(k.c){c[i*3]=0.55;c[i*3+1]=0.02;c[i*3+2]=0.02;}else{c[i*3]=1;c[i*3+1]=0.85;c[i*3+2]=0.4;}i++;}kan3.geometry.attributes.position.needsUpdate=true;kan3.geometry.attributes.color.needsUpdate=true;}
 // ağız ateşi: oyuncu ve ateş eden düşmanlar
 let fi=0;const yak=(x,y,a,uzun)=>{if(fi>=flas3.length)return;const[mx,mh,my]=namlu(x,y,a,uzun),s=flas3[fi++];s.visible=true;s.position.set(mx,mh,my);const k=R(0.45,0.8);s.scale.set(k,k,1);};
 if(S.flas>0&&aktif())yak(player.x,player.y,player.a,uzunluk(S.elde));
 for(const p of peds)if(p.flas>0&&p.silah)yak(p.x,p.y,p.a,p.silah==='m16');
 for(let i=fi;i<flas3.length;i++)flas3[i].visible=false;
 // yerdeki silahlar: dönen sarı halka ve silah
 const var_=new Set();for(const d of DUSEN){var_.add(d);let o=yer3.get(d);if(!o){o=new THREE.Group();const s=silahMesh(d.tur);s.scale.setScalar(1.6);s.position.y=0.12;s.rotation.x=Math.PI/2;o.add(s);
   const r=new THREE.Mesh(R3.G.ring,new THREE.MeshBasicMaterial({color:0xffc61a,transparent:true,opacity:0.75,depthWrite:false}));r.scale.set(0.8,1,0.8);r.position.y=0.06;o.add(r);o.userData.r=r;sc.add(o);yer3.set(d,o);}
  o.position.set(d.x,hAt(d.x,d.y),d.y);o.rotation.y=d.a+T*0.8;o.userData.r.material.opacity=0.45+0.3*Math.sin(T*5);}
 for(const[d,o]of yer3)if(!var_.has(d)){sc.remove(o);yer3.delete(d);}
 // uçan bombalar ve roketler
 const uv=new Set();for(const u of UCAN){uv.add(u);let o=ucan3.get(u);if(!o){o=u.tur==='bomba'?silahMesh('bomba'):roketMesh();if(u.tur==='bomba')o.scale.setScalar(1.3);sc.add(o);ucan3.set(u,o);}
  o.position.set(u.x,u.z,u.y);if(u.tur==='bomba')o.rotation.set(u.don,u.don*0.7,0);else o.lookAt(u.x+u.vx,u.z+u.vz,u.y+u.vy);}
 for(const[u,o]of ucan3)if(!uv.has(u)){sc.remove(o);ucan3.delete(u);}
 // patlama: büyüyüp sönen ateş topu, ışık, yerde is
 let isik=0;const pv=new Set();for(const e of PATLA){pv.add(e);let o=patla3.get(e);
  if(!o){o=new THREE.Group();for(let i=0;i<4;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:ates3,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));m.position.set(R(-0.8,0.8),R(-0.2,1.2),R(-0.8,0.8));o.add(m);}
   o.position.set(e.x,e.z,e.y);sc.add(o);patla3.set(e,o);
   const ic=new THREE.Mesh(new THREE.CircleGeometry(2.4,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   ic.position.set(e.x,hAt(e.x,e.y)+0.03,e.y);sc.add(ic);is3.push({o:ic,t:60});if(is3.length>12){sc.remove(is3[0].o);is3.shift();}}
  const k=Math.min(1,e.t/0.25),sc_=1.2+4.6*(1-(1-k)*(1-k)),op=Math.max(0,1-e.t/0.6)*0.95;o.children.forEach((m,i)=>{const z=sc_*(0.7+i*0.12);m.scale.set(z,z,1);m.material.opacity=op;});o.visible=op>0;
  if(e.t<0.45)isik=Math.max(isik,2.6*(1-e.t/0.45));if(isik3&&e.t<0.45)isik3.position.set(e.x,e.z+2,e.y);}
 for(const[e,o]of patla3)if(!pv.has(e)){sc.remove(o);patla3.delete(e);}
 if(isik3)isik3.intensity=isik;
 for(let i=is3.length-1;i>=0;i--){const z=is3[i];z.t-=1/60;z.o.material.opacity=Math.min(0.5,z.t/10);if(z.t<=0){sc.remove(z.o);is3.splice(i,1);}}
 // duman: roket izi açık gri, patlama koyu
 for(let i=0;i<duman3.length;i++){const m=duman3[i],d=DUMAN[i];if(!d||d.t<0){m.visible=false;continue;}const k=d.t/d.max,z=d.r*(1+2.2*k);
  m.visible=true;m.position.set(d.x,d.z,d.y);m.scale.set(z,z,1);m.material.color.setHex(d.alev?0xff7a1a:d.koyu?0x2a2826:0xd6d4d0);m.material.opacity=(d.alev?0.95:d.koyu?0.8:0.55)*(1-k);}});

// ---------------------------------------------------------------- yakalanınca silahlar alınır; çocuğa kavga yok
const eskiBusted=window.busted;window.busted=function(){if(state.silah&&Object.keys(state.silah).length){state.silah={};S.elde=null;setTimeout(()=>toast('🔫 Silahlarına el konuldu.','bad'),400);}dom();return eskiBusted.apply(this,arguments);};
const eskiKavga=window.tryFight;window.tryFight=function(){const c=S.cocuk;if(c&&yerde()&&Math.hypot(c.x-player.x,c.y-player.y)<3){cocukKac(c,1);return;}return eskiKavga.apply(this,arguments);};

// hasarlı aracın 3D dumanı ve yangını (motor kaputundan): 45 canın altında gri, 20'nin altında kara duman ve alev, can bitince tüm araç yanar
HOOK.tick.push(dt=>{if(!window.ULASIM||!ULASIM.parcacik)return;for(const c of cars){if(c.hp>=45||Math.abs(c.x-CX)>160||Math.abs(c.y-CY)>160)continue;
 const g=hAt(c.x,c.y),fx=Math.cos(c.a),fy=Math.sin(c.a),hx=c.x+fx*c.L*0.32,hy=c.y+fy*c.L*0.32;
 if(c.wreck){if(c.yanT===undefined)c.yanT=10;if(Math.random()<dt*3)ULASIM.parcacik('d',c.x,c.y,g+1.2,1.6,4,2);if((c.yanT||0)>0){c.yanT-=dt;ULASIM.yanar(c.x,c.y,g+0.6,dt*8);}continue;}
 if(c.hp<=0){ULASIM.yanar(hx,hy,g+0.7,dt*16);ULASIM.yanar(c.x,c.y,g+0.9,dt*10);}
 else if(c.hp<20){ULASIM.yanar(hx,hy,g+0.8,dt*7);}
 else if(Math.random()<dt*4)ULASIM.parcacik('d',hx,hy,g+1.1,0.9,2.5,1.6);}});
// araç patlayınca 3D ateş topu (index.html explode yalnız 2D parçacık atar)
{const eskiPatla=window.explode;window.explode=function(c){eskiPatla(c);if(!window.ULASIM||!ULASIM.parcacik||Math.hypot(c.x-CX,c.y-CY)>200)return;const g=hAt(c.x,c.y);
 for(let i=0;i<22;i++)ULASIM.parcacik('f',c.x+R(-1.8,1.8),c.y+R(-1.8,1.8),g+R(0.3,2.2),R(2,3.8),R(0.5,1.0),R(2,6));for(let i=0;i<10;i++)ULASIM.parcacik('d',c.x+R(-2,2),c.y+R(-2,2),g+R(1,3),R(2,3),R(3,5),R(2,4));};}
window.SILAH={S,TUR,DUSEN,UCAN,PATLA,IZ,isin,kan,kivilcim,aracHasar,hedefNokta,namlu,ses,patla,techizat,cek,al,doldur:()=>aktif()?(doldur(),true):false,atesEt,vur,oldur,ezildi,dus,yarala,dusmanAtes,cocukVer,cocukDogur,aktif,kolIK,kemikler};
})();
