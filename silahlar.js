'use strict';
// =============================================================== silahlar: tabanca, M16, nişangâh; silahlı polis ve kabadayılar; bıçaklı çocuk
// Oyuncu silahı yerden alır: ezilen ya da vurulan polisin tabancası (özel harekâtçının M16'sı), vurulan kabadayının tabancası düşer.
// Masaüstü: 1 tabanca, 2 M16, G silahı kaldır; fare nişan alır, sol tık ateş (M16'da basılı tut), R doldur, sağ tıkla sürükle: kamera.
// Dokunmatik: SİLAH düğmesi silahı çeker, ATEŞ basılı tutulur; nişan önündeki en yakın hedefe kendiliğinden kilitlenir.
// Atış anında hesaplanır (ışın): binada durur, ilk insana ya da araca isabet eder. Yayalar silah sesinden kaçar.
// Polis 2 yıldızdan itibaren ateş eder (4 yıldızda bazıları M16'lı özel harekât), silahlı kabadayı kızınca ateş eder.
// Suça sürüklenmiş çocuk: arada bir yanına gelip bıçakla para ister. Parayı verirsen (E) gider, uzaklaşırsan bir süre kovalar,
// beklersen bıçaklayıp parayı alır kaçar. Silah çekersen ya da üstüne yürürsen (F) korkup kaçar. Çocuğa ateş edilmez, ezilmez:
// mermi ve araç ona işlemez (araç yalnız devirir). index.html bu dosyaya window.SILAH üzerinden birkaç yerden sorar.
(()=>{
const TUR={
 tabanca:{ad:'TABANCA',hasar:40,aralik:0.28,oto:false,sarjor:12,dolum:1.3,menzil:55,sapma:0.018,geri:0.45,ses:[0.13,0.42,180]},
 m16:{ad:'M16',hasar:30,aralik:0.095,oto:true,sarjor:30,dolum:2.1,menzil:95,sapma:0.03,geri:0.2,ses:[0.1,0.36,120]}};
const S={elde:null,cool:0,dol:0,yay:0,ates:false,tetik:false,mx:-1,my:-1,ax:0,ay:0,kilit:null,isabet:0,olum:0,flas:0,aci:0,sucT:0,cocT:40,cocuk:null,kenarT:0};
const DUSEN=[],IZ=[],KAN=[];
const sahip=t=>!!(state.silah&&state.silah[t]);
const yerde=()=>MODE==='world'&&!player.car&&!player.anim&&!player.hidden&&!fightIntro;
const aktif=()=>!!S.elde&&yerde()&&!bigMap;
const can=p=>p.hp??(p.cop?110:p.kaba?120:100);

// ---------------------------------------------------------------- silahı çek / kaldır / doldur
function cek(t){if(!yerde())return;
 if(t&&!sahip(t)){toast(t==='m16'?'M16\'n yok. Özel harekâtçılarda bulunur.':'Tabancan yok. Polislerden ve kabadayılardan düşer.');return;}
 S.elde=S.elde===t?null:t;S.dol=0;tone([S.elde?520:300],0.05,'square',0.04);
 if(S.elde){const w=state.silah[S.elde];if(!w.s&&w.y)doldur();}
 for(const p of peds)if(p.cocuk&&S.elde&&Math.hypot(p.x-player.x,p.y-player.y)<16)cocukKac(p,1);
 dom();}
function sirala(){if(S.elde){cek(S.elde);return;}const L=['tabanca','m16'].filter(sahip);if(L.length)cek(L[L.length-1]);}
function doldur(){if(!S.elde||player.car)return false;const w=state.silah[S.elde],D=TUR[S.elde];
 if(S.dol>0||w.s>=D.sarjor||!w.y)return true;S.dol=D.dolum;tone([220,330],0.08,'square',0.04);return true;}
function al(tur,mermi){if(!state.silah)state.silah={};const ilk=!state.silah[tur],D=TUR[tur];
 const w=state.silah[tur]||(state.silah[tur]={s:0,y:0});w.y+=mermi;if(ilk){const k=Math.min(D.sarjor,w.y);w.s=k;w.y-=k;}
 tone([660,990],0.12,'triangle',0.06);
 toast(ilk?('🔫 '+D.ad+' aldın · '+(w.s+w.y)+' mermi. '+(isTouch?'SİLAH düğmesiyle çek, ATEŞ\'e bas.':(tur==='m16'?'2':'1')+' ile çek, fareyle nişan al, sol tık ateş, R doldur.')):'🔫 '+D.ad+' mermisi +'+mermi,'good');
 save();dom();}

// ---------------------------------------------------------------- nişan
const RC=typeof THREE!=='undefined'?new THREE.Raycaster():null,V2=typeof THREE!=='undefined'?new THREE.Vector2():null;
const hedefOlur=p=>!p.olu&&!p.cocuk&&!p.oyuncu;
function nisan(){const px=player.x,py=player.y;S.kilit=null;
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
  if(en){S.kilit=en;S.ax=en.x;S.ay=en.y;}
  else{const gy=hAt(px,py)+1.2,dy=r.direction.y;let t=dy<-0.02?(gy-r.origin.y)/dy:120;if(t<0||t>150)t=120;
   S.ax=r.origin.x+r.direction.x*t;S.ay=r.origin.z+r.direction.z*t;}}
 else{const a=-Math.PI/2-VROT,sx=S.mx-W/2,sy=S.my-H/2,dx=sx*Math.cos(a)+sy*Math.sin(a),dy=-sx*Math.sin(a)+sy*Math.cos(a);S.ax=VX+dx/SC;S.ay=VY+dy/SC;
  for(const p of peds)if(hedefOlur(p)&&Math.hypot(p.x-S.ax,p.y-S.ay)<0.9){S.kilit=p;S.ax=p.x;S.ay=p.y;break;}}
 if(Math.hypot(S.ax-px,S.ay-py)>0.6)player.a=Math.atan2(S.ay-py,S.ax-px);}

// ---------------------------------------------------------------- ışın: (x0,y0)'dan a yönüne ilk bina / insan / araç
function isin(x0,y0,a,R,haric){const fx=Math.cos(a),fy=Math.sin(a);let t=R;
 for(let s=0.5;s<R;s+=0.5){const x=x0+fx*s,y=y0+fy*s;if(!walk(x,y)){t=s;break;}}
 let ped=null,car=null;
 for(const p of peds){if(p===haric||p.olu||p.cocuk)continue;const dx=p.x-x0,dy=p.y-y0,u=dx*fx+dy*fy;if(u<0.3||u>t)continue;const v=Math.abs(-dx*fy+dy*fx);if(v<(p.down>0?0.5:0.42)){t=u;ped=p;}}
 for(const c of cars){if(c===player.car&&haric==='oyuncu')continue;const dx=x0-c.x,dy=y0-c.y;if(Math.abs(dx)>R+c.L||Math.abs(dy)>R+c.L)continue;
  const cx=Math.cos(c.a),cy=Math.sin(c.a),ox=dx*cx+dy*cy,oy=-dx*cy+dy*cx,dl=fx*cx+fy*cy,dw=-fx*cy+fy*cx,hl=c.L/2,hw=c.Wd/2;
  let t0=-1e9,t1=1e9;for(const[o,d,h]of[[ox,dl,hl],[oy,dw,hw]]){if(Math.abs(d)<1e-6){if(Math.abs(o)>h){t0=1e9;break;}continue;}let a1=(-h-o)/d,a2=(h-o)/d;if(a1>a2)[a1,a2]=[a2,a1];t0=Math.max(t0,a1);t1=Math.min(t1,a2);}
  if(t0<=t1&&t0>0.2&&t0<t){t=t0;car=c;ped=null;}}
 return{t,ped,car,x:x0+fx*t,y:y0+fy*t};}

// ---------------------------------------------------------------- ateş
function ses(D,d){const k=Math.max(0.05,1-d/140);noise(D.ses[0],D.ses[1]*k);tone([D.ses[2]],0.08,'sawtooth',0.05*k);}
function namlu(x,y,a,uzun){const g=hAt(x,y);return[x+Math.cos(a)*(uzun?0.95:0.6)-Math.sin(a)*0.18,g+1.38,y+Math.sin(a)*(uzun?0.95:0.6)+Math.cos(a)*0.18];}
function atesEt(){const D=TUR[S.elde],w=state.silah[S.elde];
 if(S.cool>0||S.dol>0)return;
 if(!w.s){if(w.y)doldur();else{tone([140],0.05,'square',0.05);S.cool=0.3;if(!S.bosT||T-S.bosT>2){S.bosT=T;toast(D.ad+': mermi bitti.');}}return;}
 w.s--;S.cool=D.aralik;S.flas=0.05;
 const mv=Math.hypot(player.x-(S.lpx??player.x),player.y-(S.lpy??player.y))>0.02;
 const a=player.a+(rnd()*2-1)*D.sapma*(1+S.yay*2.5+(mv?0.8:0));S.yay=Math.min(1.6,S.yay+D.geri);
 const[mx,mh,my]=namlu(player.x,player.y,player.a,S.elde==='m16');const h=isin(player.x,player.y,a,D.menzil,'oyuncu');
 IZ.push({x0:mx,z0:mh,y0:my,x1:h.x,z1:hAt(h.x,h.y)+(h.ped?1.1:1.25),y1:h.y,t:0.07});
 ses(D,0);shake=Math.max(shake,S.elde==='m16'?0.12:0.18);
 if(h.ped){S.isabet=0.22;vur(h.ped,D.hasar*(R(0.85,1.15)),'oyuncu',a);}
 else if(h.car){kivilcim(h.x,h.y,hAt(h.x,h.y)+0.9);if(h.car.ai&&rnd()<0.3)h.car.ai.v=0;}
 else kivilcim(h.x,h.y,hAt(h.x,h.y)+1.2);
 // ses: 45 m içindeki yayalar kaçar, silahlı kabadayılar kızar, polis duyar
 for(const p of peds){if(p.olu||p.down>0)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d>45)continue;
  if(p.cocuk){cocukKac(p,1);continue;}
  if(p.cop)continue;if(p.kaba&&p.silah&&d<30){p.angry=25;continue;}
  panik(p,player.x,player.y);}
 if(S.sucT<=0){S.sucT=25;crime(1,'Sokakta silah sıktın!',true);}
 dom();}
function panik(p,x,y){if(p.keep||p.quest||p.story)return;if(p.seyir){p.seyir.o.n--;p.seyir=null;}p.yol=p.hedef=null;p.flee=R(5,9);p.a=Math.atan2(p.y-y,p.x-x)+R(-0.5,0.5);}

// ---------------------------------------------------------------- isabet, ölüm, düşen silah
function vur(p,hasar,kim,a){if(p.olu||p.cocuk)return;p.hp=can(p)-hasar;kan(p.x,p.y,hAt(p.x,p.y)+1.1,a,6);
 if(p.hp<=0){oldur(p,kim);return;}
 p.down=Math.max(p.down||0,0.5);
 if(kim==='oyuncu'){if(p.cop){if(wanted<2)crime(2-Math.floor(wanted),'Polise ateş ettin!');}
  else if(p.kaba){p.angry=30;}else panik(p,player.x,player.y);}}
function oldur(p,kim){if(p.olu||p.cocuk)return;p.olu=1;p.hp=0;p.down=1e9;p.cesetT=80;p.flee=0;p.angry=0;p.yol=p.hedef=null;
 if(p.seyir){p.seyir.o.n--;p.seyir=null;}p.keep=false;
 olay(p.x,p.y,45);
 if(p.silah)dus(p.x,p.y,p.silah,p.silah==='m16'?R(20,45)|0:R(8,20)|0);
 else if(p.cop)dus(p.x,p.y,'tabanca',R(8,16)|0);
 if(kim==='oyuncu'){stat('olduru');if(p.cop)crime(2,'Polis öldürdün!');else crime(1,'Cinayet işledin!',true);S.olum=0.4;}}
function ezildi(p,c){if(p.cocuk){p.down=3;return;}oldur(p,c===player.car?'oyuncu':'arac');}
function dus(x,y,tur,mermi){const[fx,fy]=freeSpot(x+R(-0.8,0.8),y+R(-0.8,0.8),0.3);DUSEN.push({x:fx,y:fy,tur,mermi,t:120,a:rnd()*TAU});}
function kivilcim(x,y,z){for(let i=0;i<4;i++)KAN.push({x,y,z,vx:R(-2,2),vy:R(-2,2),vz:R(1,3),t:0.25,r:0.05,c:0});}
function kan(x,y,z,a,n){for(let i=0;i<n;i++)KAN.push({x,y,z,vx:Math.cos(a)*R(0.5,2.5)+R(-0.8,0.8),vy:Math.sin(a)*R(0.5,2.5)+R(-0.8,0.8),vz:R(0,2),t:R(0.3,0.6),r:R(0.05,0.09),c:1});}

// ---------------------------------------------------------------- oyuncunun canı
function yarala(d,kaynak){if(MODE!=='world')return;player.hp-=d;S.aci=Math.min(1,S.aci+0.35+d/40);shake=Math.max(shake,0.25);noise(0.05,0.15);
 if(player.hp<=0)oyuncuOldu(kaynak);}
function oyuncuOldu(kaynak){player.hp=PERK.hp;const W_=Math.floor(wanted),ceza=Math.min(state.money,Math.round(60+state.money*0.1));money(-ceza);stat('vuruldu');
 if(player.car){player.car=null;player.hidden=false;}player.anim=null;wanted=0;bustT=0;S.elde=null;S.ates=false;endMission(null);
 for(let i=peds.length-1;i>=0;i--)if(peds[i].cop&&!peds[i].devriye&&!peds[i].olu)peds.splice(i,1);
 for(let i=cars.length-1;i>=0;i--)if(cars[i].cop)cars.splice(i,1);
 const[x,y]=freeSpot(...P(...HASTANE),0.5);player.x=x;player.y=y;CX=BX=VX=x;CY=BY=VY=y;dom();
 showScreen(`<h2 style="color:#e64a3c">✚ ${kaynak==='bicak'?'BIÇAKLANDIN':'VURULDUN'}</h2><div class="sub">Cerrahpaşa · acil servis</div><p>Ameliyat başarılı geçti. Hastane masrafı: <b style="color:#ffd84a">₺${ceza}</b>.${W_?'<br>Polis seni hastanede aramadı; aranman düştü.':''}</p><button class="btn" data-act="close">DEVAM</button>`);}
const HASTANE=[41.0047,28.9393];

// ---------------------------------------------------------------- düşman ateşi (polis, kabadayı)
// index.html: updateCopPed ve kızgın kabadayı adımı bunu çağırır. true: dur ve ateş et (yürüme), false: yürümeye devam
function dusmanAtes(p,dt,d){if(!p.silah||p.down>0||p.olu)return false;if(player.hidden&&!player.car)return false;
 if(p.cop&&wanted<2)return false;const R_=p.silah==='m16'?40:30;if(d>R_)return false;
 p.losT=(p.losT||0)-dt;if(p.losT<=0){p.losT=0.4;const tx=player.car?player.car.x:player.x,ty=player.car?player.car.y:player.y;p.los=clearLine(p.x,p.y,tx,ty);}
 if(!p.los)return false;
 const tx=player.car?player.car.x:player.x,ty=player.car?player.car.y:player.y;p.a=Math.atan2(ty-p.y,tx-p.x);p.nisan=1;
 p.atesT=(p.atesT??R(0.4,1))-dt;
 if(p.atesT<=0){const m16=p.silah==='m16';p.seri=(p.seri||0)+1;
  if(m16){if(p.seri<4)p.atesT=0.11;else{p.seri=0;p.atesT=R(0.9,1.5);}}else p.atesT=R(0.75,1.3);
  const mv=player.car?Math.hypot(player.car.vx,player.car.vy)>3:Math.hypot(player.x-(S.lpx??player.x),player.y-(S.lpy??player.y))>0.03;
  const sans=clamp(0.6-d*0.014-(mv?0.2:0),0.07,0.62),vurdu=rnd()<sans;
  const[mx,mh,my]=namlu(p.x,p.y,p.a,m16);let hx=tx,hy=ty;if(!vurdu){const k=R(0.8,2.2)*(rnd()<0.5?-1:1);hx+=Math.cos(p.a+Math.PI/2)*k;hy+=Math.sin(p.a+Math.PI/2)*k;}
  IZ.push({x0:mx,z0:mh,y0:my,x1:hx,z1:hAt(hx,hy)+R(0.8,1.4),y1:hy,t:0.07,dus:1});p.flas=0.05;ses(TUR[p.silah],d);
  if(vurdu){if(player.car){if(rnd()<0.3)yarala(m16?5:7,'kursun');else{kivilcim(hx,hy,hAt(hx,hy)+1);shake=Math.max(shake,0.1);}}else yarala(m16?7:9,'kursun');}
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
 S.cool=Math.max(0,S.cool-dt);S.yay=Math.max(0,S.yay-dt*2.4);S.isabet=Math.max(0,S.isabet-dt);S.olum=Math.max(0,S.olum-dt);S.flas=Math.max(0,S.flas-dt);S.aci=Math.max(0,S.aci-dt*0.9);S.sucT-=dt;
 if(S.dol>0){S.dol-=dt;if(S.dol<=0&&S.elde){const w=state.silah[S.elde],k=Math.min(TUR[S.elde].sarjor-w.s,w.y);w.s+=k;w.y-=k;tone([440,660],0.06,'square',0.04);dom();}}
 if(S.elde&&!sahip(S.elde))S.elde=null;
 if(aktif()){nisan();if(S.ates&&(TUR[S.elde].oto||S.tetik)&&S.cool<=0&&S.dol<=0){S.tetik=false;atesEt();}
  // fare ekran kenarındaysa kamera o yana döner
  if(V3()&&!isTouch&&S.mx>=0){const k=S.mx<W*0.07?1:S.mx>W*0.93?-1:0;if(k){cam3.uYaw+=k*dt*1.6;cam3.uT=1;}}}
 else if(S.elde&&player.car)S.ates=false;
 S.lpx=player.x;S.lpy=player.y;
 // yerdeki silahlar
 for(let i=DUSEN.length-1;i>=0;i--){const d=DUSEN[i];d.t-=dt;if(d.t<=0){DUSEN.splice(i,1);continue;}
  if(yerde()&&Math.hypot(d.x-player.x,d.y-player.y)<1.4){DUSEN.splice(i,1);al(d.tur,d.mermi);}}
 for(let i=IZ.length-1;i>=0;i--){IZ[i].t-=dt;if(IZ[i].t<=0)IZ.splice(i,1);}
 for(let i=KAN.length-1;i>=0;i--){const k=KAN[i];k.t-=dt;if(k.t<=0){KAN.splice(i,1);continue;}k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt;k.vz-=9*dt;}
 for(const p of peds){if(p.flas>0)p.flas-=dt;if(p.nisan>0)p.nisan-=dt*2;}
 cocukTick(dt);
 const on=!!S.elde&&!isTouch&&yerde()&&!bigMap;document.body.classList.toggle('nisanda',on);
 if(isTouch){B.classList.toggle('silahli',!!S.elde&&yerde());B.classList.toggle('silahvar',(sahip('tabanca')||sahip('m16'))&&yerde());}});
const B=document.body;

// ---------------------------------------------------------------- girdi
// 1 tabanca, 2 M16; eldeki silahın tuşuna yeniden basmak kaldırır (G yiyecek tuşu olarak kalır)
HOOK.key.push(code=>{if(code==='Digit1')cek('tabanca');else if(code==='Digit2')cek('m16');});
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;S.mx=e.clientX;S.my=e.clientY;},{passive:true});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0||!aktif()||e.target!==cv)return;e.stopPropagation();S.ates=true;S.tetik=true;S.mx=e.clientX;S.my=e.clientY;},true);
addEventListener('pointerup',e=>{if(e.button===0)S.ates=false;});
addEventListener('blur',()=>{S.ates=false;});
cv.addEventListener('contextmenu',e=>{if(MODE==='world')e.preventDefault();});
// dokunmatik düğmeler: SİLAH (çek/kaldır) ve ATEŞ (basılı tut)
const css=document.createElement('style');css.textContent=`
body.nisanda #cv{cursor:none}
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
function dom(){if(!S.elde||player.car){hud.classList.remove('on');return;}const w=state.silah[S.elde],D=TUR[S.elde];hud.classList.add('on');hud.classList.toggle('bos',!w.s);
 // masaüstünde sağ üstteki durum kutusunun (seviye, saat, para, aranma yıldızları) hemen altında; kutunun boyu yıldızlarla değişir
 if(!isTouch){const H=document.getElementById('hud');if(H){const b=H.getBoundingClientRect();hud.style.top=Math.round(b.bottom+8)+'px';}}
 hud.innerHTML=`<span class="ad">${D.ad}</span><span class="m">${w.s}</span><span class="y">/ ${w.y}</span>${S.dol>0?'<span class="dol">dolduruluyor</span>':''}`;}
{const yap=(id,txt)=>{const d=document.createElement('div');d.className='tb';d.id=id;d.textContent=txt;document.body.appendChild(d);return d;};
 const sb=yap('tbSil','SİLAH'),ab=yap('tbAtes','ATEŞ');
 sb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();sirala();});
 ab.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();audio();S.ates=true;S.tetik=true;ab.classList.add('on');try{ab.setPointerCapture(e.pointerId);}catch(_){}});
 for(const ev of['pointerup','pointercancel'])ab.addEventListener(ev,()=>{S.ates=false;ab.classList.remove('on');});}
setInterval(()=>{if(S.elde)dom();else hud.classList.remove('on');},250);

// ---------------------------------------------------------------- 2D: nişangâh, isabet işareti, acı
HOOK.overlay.push(is3d=>{if(MODE!=='world')return;
 if(S.aci>0){const k=S.aci,gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.75);gr.addColorStop(0,'rgba(180,0,0,0)');gr.addColorStop(1,`rgba(180,0,0,${0.55*k})`);g.fillStyle=gr;g.fillRect(0,0,W,H);}
 // çocuğun sözü ve "E: parayı ver"
 const c=S.cocuk;if(c&&is3d&&R3){const v=new THREE.Vector3(c.x,hAt(c.x,c.y)+2.05,c.y).project(R3.camera);if(v.z<1){const sx=(v.x+1)/2*W,sy=(1-v.y)/2*H;
  g.save();g.textAlign='center';g.textBaseline='middle';
  if(c.balonT>0&&c.balon){g.font='700 15px "Barlow Condensed","Arial Narrow",sans-serif';const w=g.measureText(c.balon).width+18;g.fillStyle='rgba(13,14,18,.86)';g.fillRect(sx-w/2,sy-34,w,24);g.fillStyle='#f5f1e8';g.fillText(c.balon,sx,sy-22);}
  if(c.cd==='tehdit'){const k=clamp(c.cdT/7,0,1);g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(sx,sy+8,15,0,TAU);g.stroke();g.strokeStyle='#ff3b3b';g.beginPath();g.arc(sx,sy+8,15,-Math.PI/2,-Math.PI/2+TAU*k);g.stroke();
   g.font='400 13px Bungee,Impact,sans-serif';const t=(isTouch?'BİN':'E')+' · ₺'+Math.min(state.money,c.miktar)+' VER';g.lineWidth=4;g.strokeStyle='#000';g.strokeText(t,sx,sy+38);g.fillStyle='#ffc61a';g.fillText(t,sx,sy+38);}
  g.restore();}}
 if(!aktif())return;
 // nişangâh: dört çizgi, araları sapmayla açılır; hedefin üstündeyken kırmızı; isabette çarpı, öldürünce büyük çarpı
 let x=S.mx,y=S.my;
 if(isTouch||x<0||S.kilit){const t=S.kilit;let wx=S.ax,wy=S.ay,wz=hAt(wx,wy)+1.2;if(t){wx=t.x;wy=t.y;wz=hAt(t.x,t.y)+(t.down>0?0.3:1.15);}
  if(is3d&&R3){const v=new THREE.Vector3(wx,wz,wy).project(R3.camera);if(v.z>1)return;x=(v.x+1)/2*W;y=(1-v.y)/2*H;}else[x,y]=w2s(wx,wy);}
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
HOOK.dyn.push(dyn=>{for(const d of DUSEN)dyn(d.x,d.y,1,()=>{g.save();g.translate(d.x,d.y);g.rotate(d.a);g.fillStyle='#ffc61a';g.globalAlpha=0.35+0.25*Math.sin(T*5);g.beginPath();g.arc(0,0,0.9,0,TAU);g.fill();g.globalAlpha=1;
 g.fillStyle='#1c1d20';g.fillRect(-0.35,-0.07,d.tur==='m16'?0.95:0.45,0.14);g.restore();},null);});

// ---------------------------------------------------------------- 3D: eldeki silah, kol duruşu, yerdeki silahlar, mermi izi, ağız ateşi, kan
const M3={};
function malz(){if(M3.metal)return;M3.metal=new THREE.MeshLambertMaterial({color:0x1d1e22});M3.metal2=new THREE.MeshLambertMaterial({color:0x34363c});M3.agac=new THREE.MeshLambertMaterial({color:0x2a2b2e});
 M3.bicak=new THREE.MeshLambertMaterial({color:0xd0d4da,emissive:0x222428});M3.sap=new THREE.MeshLambertMaterial({color:0x3a2416});}
const kutu=(gr,m,sx,sy,sz,x,y,z,rz=0)=>{const b=new THREE.Mesh(R3.G.box,m);b.scale.set(sx,sy,sz);b.position.set(x,y,z);b.rotation.z=rz;b.castShadow=true;gr.add(b);return b;};
// silahlar +x'e bakar, kabza eldedir (orijin)
function silahMesh(tur){malz();const gr=new THREE.Group();
 if(tur==='tabanca'){kutu(gr,M3.metal,0.2,0.035,0.03,0.07,0.055,0);kutu(gr,M3.metal2,0.17,0.03,0.028,0.06,0.025,0);kutu(gr,M3.metal,0.045,0.11,0.03,-0.01,-0.03,0,0.25);}
 else if(tur==='m16'){kutu(gr,M3.metal,0.36,0.07,0.05,0.05,0.04,0);kutu(gr,M3.metal2,0.3,0.035,0.035,0.38,0.05,0);kutu(gr,M3.metal,0.12,0.02,0.02,0.58,0.05,0);
  kutu(gr,M3.agac,0.22,0.08,0.045,-0.24,0.02,0,-0.08);kutu(gr,M3.metal,0.04,0.12,0.035,0.08,-0.05,0,-0.18);kutu(gr,M3.metal,0.045,0.09,0.03,-0.03,-0.04,0,0.25);
  kutu(gr,M3.metal2,0.16,0.03,0.025,0.06,0.1,0);kutu(gr,M3.metal,0.02,0.05,0.02,0.45,0.08,0);}
 else{kutu(gr,M3.sap,0.12,0.034,0.03,0,0,0);kutu(gr,M3.metal2,0.015,0.05,0.04,0.065,0,0);kutu(gr,M3.bicak,0.22,0.045,0.008,0.18,0.006,0);}
 return gr;}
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
 if(tur==='bicak'){const T_=ra.clone().add(f.clone().multiplyScalar(0.38)).add(new THREE.Vector3(0,-0.32,0));kolIK(K,ix.ra,ix.rf,ix.rh,T_,asagi.clone().add(sg.clone().multiplyScalar(0.6)));return yerel(pos(K,ix.rh));}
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
 const oy=p===player,tur=oy?(aktif()?S.elde:null):p.olu||p.down>0?null:p.cocuk?(p.bicak?'bicak':null):(p.silah&&(p.nisan>0||(p.cop&&wanted>=2)||(p.kaba&&p.angry>0)))?p.silah:null;
 if(p.cocuk&&o.scale.x!==0.9)o.scale.setScalar(0.9);
 const s=eldeSilah(o,tur);if(!s)return;const h=kolDurus(o,p,tur);
 if(h)s.position.copy(h);else s.position.set(0.55,1.3,0.2);
 s.rotation.set(0,0,tur==='bicak'?-0.5:0);};
// sahnedeki tekil nesneler
let iz3=null,flas3=[],kan3=null;const yer3=new Map();
function flasDoku(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,220,1)');gr.addColorStop(0.35,'rgba(255,200,80,.85)');gr.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
HOOK.sync3.push(sc=>{
 if(!iz3){const N=48,geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3));
  iz3=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xffe9a8,transparent:true,opacity:0.85}));iz3.frustumCulled=false;sc.add(iz3);
  const ft=flasDoku();for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.visible=false;s.scale.set(0.7,0.7,1);sc.add(s);flas3.push(s);}
  const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(160*3),3));kg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(160*3),3));
  kan3=new THREE.Points(kg,new THREE.PointsMaterial({size:0.09,vertexColors:true}));kan3.frustumCulled=false;sc.add(kan3);}
 {const a=iz3.geometry.attributes.position.array;a.fill(0);let i=0;for(const z of IZ){if(i>=48)break;a.set([z.x0,z.z0,z.y0,z.x1,z.z1,z.y1],i*6);i++;}iz3.geometry.attributes.position.needsUpdate=true;}
 {const a=kan3.geometry.attributes.position.array,c=kan3.geometry.attributes.color.array;a.fill(-999);let i=0;for(const k of KAN){if(i>=160)break;a[i*3]=k.x;a[i*3+1]=k.z;a[i*3+2]=k.y;
   if(k.c){c[i*3]=0.55;c[i*3+1]=0.02;c[i*3+2]=0.02;}else{c[i*3]=1;c[i*3+1]=0.85;c[i*3+2]=0.4;}i++;}kan3.geometry.attributes.position.needsUpdate=true;kan3.geometry.attributes.color.needsUpdate=true;}
 // ağız ateşi: oyuncu ve ateş eden düşmanlar
 let fi=0;const yak=(x,y,a,uzun)=>{if(fi>=flas3.length)return;const[mx,mh,my]=namlu(x,y,a,uzun),s=flas3[fi++];s.visible=true;s.position.set(mx,mh,my);const k=R(0.45,0.8);s.scale.set(k,k,1);};
 if(S.flas>0&&aktif())yak(player.x,player.y,player.a,S.elde==='m16');
 for(const p of peds)if(p.flas>0&&p.silah)yak(p.x,p.y,p.a,p.silah==='m16');
 for(let i=fi;i<flas3.length;i++)flas3[i].visible=false;
 // yerdeki silahlar: dönen sarı halka ve silah
 const var_=new Set();for(const d of DUSEN){var_.add(d);let o=yer3.get(d);if(!o){o=new THREE.Group();const s=silahMesh(d.tur);s.scale.setScalar(1.6);s.position.y=0.12;s.rotation.x=Math.PI/2;o.add(s);
   const r=new THREE.Mesh(R3.G.ring,new THREE.MeshBasicMaterial({color:0xffc61a,transparent:true,opacity:0.75,depthWrite:false}));r.scale.set(0.8,1,0.8);r.position.y=0.06;o.add(r);o.userData.r=r;sc.add(o);yer3.set(d,o);}
  o.position.set(d.x,hAt(d.x,d.y),d.y);o.rotation.y=d.a+T*0.8;o.userData.r.material.opacity=0.45+0.3*Math.sin(T*5);}
 for(const[d,o]of yer3)if(!var_.has(d)){sc.remove(o);yer3.delete(d);}});

// ---------------------------------------------------------------- yakalanınca silahlar alınır; çocuğa kavga yok
const eskiBusted=window.busted;window.busted=function(){if(state.silah&&Object.keys(state.silah).length){state.silah={};S.elde=null;setTimeout(()=>toast('🔫 Silahlarına el konuldu.','bad'),400);}dom();return eskiBusted.apply(this,arguments);};
const eskiKavga=window.tryFight;window.tryFight=function(){const c=S.cocuk;if(c&&yerde()&&Math.hypot(c.x-player.x,c.y-player.y)<3){cocukKac(c,1);return;}return eskiKavga.apply(this,arguments);};

window.SILAH={S,TUR,DUSEN,cek,al,doldur:()=>aktif()?(doldur(),true):false,atesEt,vur,oldur,ezildi,dus,yarala,dusmanAtes,cocukVer,cocukDogur,aktif};
})();
