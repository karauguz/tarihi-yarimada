// Sokakta yumruk. Silahsız yayayken sol tık (dururken de) ya da hareket halindeyken F (dokunmatikte KAVGA) önündekine yumruk attırır.
// 3D'de karakter kameranın baktığı yöne, yakında biri varsa ona döner. Animasyon oyuncu modelinin "yumruk" klibinden gelir (Meshy kütüphanesi,
// Boxing Guard, Prep Straight Punch): düz sağ yumruk iki kat hızda oynar, ardından karakter 4 sn boks duruşunda bekler (dururken tüm gövde,
// yürürken üst gövde). Klip yoksa (2D, eski model) kollar IK ile kurulur.
// Tek yumruk bir yayayı yere serer; koşarken vurursan daha uzağa savrulur, daha uzun yatar.
// Polis, asker, kabadayı ve çete üyesi dayanıklıdır: yürürken iki yumruk, koşarken tek yumruk. Kabadayı ve çete karşılık vermeye gelir; yakalarsa kavga başlar.
// Yere düşen yaya kalkınca kaçar, çevredekiler dağılır. Sivile yumruk 1, polise ve askere 2 yıldızlık suç.
// Dururken F eskisi gibi dövüş ekranını açar. Elinde silah varken yumruk yok.
(()=>{
const Y={t:-1,el:1,vurdu:0,kosu:0,cool:0,hiz:0,sonAdim:null,sucT:0,copT:0,sira:0,kor:0,wU:0,wA:0,faz:0};
// klipte: 0-40 boks duruşu (döngü), 46 hazırlık, 57 kol en ileride, 86 yeniden duruş. Kare hızı 30; yumruk 2 kat hızlı.
const K0=46,KV=57,KS=86,HIZ=60;
const klipVar=()=>{const o=V3()&&R3&&R3.player;const K=o&&o.userData.kr;return !!(K&&K.M.klip.yumruk);};
const zaman=()=>klipVar()?{vur:(KV-K0)/HIZ,son:(KS-K0)/HIZ,tekrar:(74-K0)/HIZ}:{vur:0.11,son:0.34,tekrar:0.3};
const ITME=[];
const R_=(a,b)=>a+Math.random()*(b-a);
const ayakta=()=>MODE==='world'&&!player.car&&!player.anim&&!player.hidden&&!fightIntro&&!bigMap&&!(window.ULASIM&&ULASIM.U&&ULASIM.U.arac)&&!(player.jz>0.3)&&!(player.knock>0);
const silahli=()=>!!(window.SILAH&&SILAH.aktif());
const hareketli=()=>Y.hiz>0.8;

const eski=window.tryFight;
window.tryFight=function(){if(ayakta()&&!silahli()&&hareketli()){yumruk();return;}return eski.apply(this,arguments);};

function yumruk(){const Z=zaman();if(Y.t>=0&&Y.t<Z.tekrar){Y.sira=1;return;}   // vuruş bitmeden basılan tık sıraya girer
 Y.t=0;Y.sira=0;Y.el=-Y.el;Y.vurdu=0;Y.kosu=Y.hiz>6?1:0;Y.kor=4;
 noise(0.07,0.05);}   // savurma sesi
// kameranın baktığı yöne dön; 2,2 m içinde, o yönde biri varsa ona
function yonel(){if(!(Y.hiz<0.8))return;let a=player.a;
 if(V3()&&window.FARE&&FARE.kilit()&&typeof camRel==='function'){const[mx,my]=camRel(0,-1);a=Math.atan2(my,mx);}
 let en=null,ed=9;for(const p of peds){if(p.olu||p.cocuk||p.quest||p.story||p.down>0)continue;const dx=p.x-player.x,dy=p.y-player.y,d=Math.hypot(dx,dy);if(d>2.2)continue;
  const da=Math.abs(angDiff(Math.atan2(dy,dx),a));if(da>0.9)continue;const s=d+da;if(s<ed){ed=s;en=p;}}
 player.a=en?Math.atan2(en.y-player.y,en.x-player.x):a;}
// sol tık: silahsız yayayken yumruk (imleç kilitli değilse ilk tık kilitler)
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target!==cv)return;if(!ayakta()||silahli())return;
 if(window.FARE&&FARE.uygun()&&!FARE.kilit())return;yonel();yumruk();},true);

// önündeki en yakın yaya (koşarken kol biraz daha uzağa yetişir)
function hedef(){const a=player.a,fx=Math.cos(a),fy=Math.sin(a),menzil=Y.kosu?1.9:1.55;let en=null,es=1e9;
 for(const p of peds){if(p.olu||p.cocuk||p.quest||p.story||p.down>0)continue;
  const dx=p.x-player.x,dy=p.y-player.y;if(Math.abs(dx)>3||Math.abs(dy)>3)continue;
  const u=dx*fx+dy*fy;if(u<0.1||u>menzil)continue;const v=Math.abs(-dx*fy+dy*fx);if(v>0.8)continue;
  const s=u+v*0.6;if(s<es){es=s;en=p;}}
 return en;}

function darbe(p){const a=player.a,sert=p.cop||p.kaba||p.gang;
 noise(0.08,0.32);tone([120,72],0.1,'square',0.07);shake=Math.max(shake,Y.kosu?0.16:0.1);
 p.sersem=(p.sersemT>0?p.sersem||0:0)+(Y.kosu?2:1);p.sersemT=4;
 const yik=p.sersem>=(sert?2:1);
 if(p.seyir){p.seyir.o.n--;p.seyir=null;}p.yol=p.hedef=null;p.dinlen=0;
 if(yik){p.sersem=0;p.down=Y.kosu?4.5:3.2;p.a=a+Math.PI;p.kacA=a;   // sırtüstü, başı vuruş yönünde düşer; kalkınca o yöne kaçar
  ITME.push({p,vx:Math.cos(a)*(Y.kosu?5.5:3),vy:Math.sin(a)*(Y.kosu?5.5:3),t:0.45});stat('yumrukla');}
 else{ITME.push({p,vx:Math.cos(a)*1.6,vy:Math.sin(a)*1.6,t:0.25});p.a=Math.atan2(player.y-p.y,player.x-p.x);}
 // tepki: kabadayı ve çete karşılık verir; ötekiler (kalkınca) kaçar
 if((p.kaba||p.gang)&&!p.cop){if(!yik&&!(p.angry>0)){p.angry=14;toast('"'+pick(['Sen bana mı vurdun lan!','Gel bakalım buraya!','Bunu ödeyeceksin!'])+'"','bad');}}
 else if(!p.cop&&!p.keep){p.flee=R_(6,9);if(!yik){p.a=Math.atan2(p.y-player.y,p.x-player.x);p.dinlen=0.8;}}   // önce sersemler, sonra kaçar
 // çevredekiler dağılır
 for(const q of peds){if(q===p||q.olu||q.cop||q.kaba||q.gang||q.keep||q.quest||q.story||q.down>0||q.cocuk)continue;
  const dx=q.x-player.x,dy=q.y-player.y;if(dx*dx+dy*dy>100)continue;if(q.seyir){q.seyir.o.n--;q.seyir=null;}q.yol=q.hedef=null;q.flee=R_(4,7);q.a=Math.atan2(dy,dx)+R_(-0.5,0.5);}
 if(p.cop){if(Y.copT<=0){Y.copT=15;crime(2,p.asker?'Askere yumruk attın!':'Polise yumruk attın!');}}
 else if(Y.sucT<=0){Y.sucT=20;crime(1,'Sokakta adam dövdün!',true);}}

HOOK.tick.push(dt=>{if(!(dt>0))return;
 const st=player.step||0;if(Y.sonAdim==null)Y.sonAdim=st;const v=Math.max(0,st-Y.sonAdim)/dt;Y.sonAdim=st;Y.hiz+=(v-Y.hiz)*Math.min(1,dt*10);
 Y.cool-=dt;Y.sucT-=dt;Y.copT-=dt;
 for(const p of peds){if(p.sersemT>0)p.sersemT-=dt;if(p.kacA!=null&&!(p.down>0)){if(!p.olu&&!p.cop){p.a=p.kacA;if(p.kaba||p.gang)p.angry=12;}p.kacA=null;}}   // kabadayı kalkınca üstüne gelir
 const Z=zaman();
 if(!ayakta()||silahli()){Y.t=-1;Y.kor=0;Y.sira=0;}
 if(Y.t>=0){Y.t+=dt;if(!Y.vurdu&&Y.t>=Z.vur){Y.vurdu=1;const p=hedef();if(p)darbe(p);}
  if(Y.sira&&Y.t>=Z.tekrar){Y.t=-1;yumruk();}else if(Y.t>Z.son)Y.t=-1;}
 if(Y.kor>0&&Y.t<0)Y.kor-=dt;
 // klip ağırlıkları: vuruşta ve duruşta üst gövde; dururken kalça ve bacaklar da
 const ac=Y.t>=0||Y.kor>0,hU=ac?1:0,hA=ac&&Y.hiz<0.35?1:0;
 Y.wU+=(hU-Y.wU)*Math.min(1,dt*(hU>Y.wU?16:4));Y.wA+=(hA-Y.wA)*Math.min(1,dt*(hA>Y.wA?8:6));
 Y.faz=(Y.faz+dt*27)%40;
 if(Y.wU>0.01||Y.wA>0.01)player.ustKlip={ad:'yumruk',f:Y.t>=0?K0+Y.t*HIZ:Y.faz,w:Y.wU,wa:Y.wA};else player.ustKlip=null;
 for(let i=ITME.length-1;i>=0;i--){const m=ITME[i];m.t-=dt;const p=m.p;
  if(m.t<=0||p.olu||!peds.includes(p)){ITME.splice(i,1);continue;}
  const nx=p.x+m.vx*dt,ny=p.y+m.vy*dt;if(walk(nx,ny)){p.x=nx;p.y=ny;}else{m.vx=m.vy=0;}
  const k=Math.exp(-dt*5);m.vx*=k;m.vy*=k;}});

// Klip yoksa 3D: iki el çenenin önüne kalkar; vuran el oradan omuz hizasında ileri uzanır, gövde vuruşa doğru döner. Yürüme klibinin üstüne yumuşakça karışır.
const ss=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function zarf(t){return t<0.06?ss(t/0.06):t<0.22?1:1-ss((t-0.22)/0.12);}            // klipten yumruk duruşuna geçiş
function uzan(t){return t<0.05?0:t<0.13?ss((t-0.05)/0.08):t<0.19?1:1-ss((t-0.19)/0.13);}   // çeneden ileri
let _q,_wq,_pq,_up,sonKare=-1;
const eskiPoz=window.poseHuman;
window.poseHuman=function(o,p){eskiPoz(o,p);
 if(p!==player||Y.t<0||!window.SILAH||!SILAH.kolIK)return;const K=o.userData.kr;if(!K||K.M.klip.yumruk)return;   // klip varsa kollar klipten
 const ix=SILAH.kemikler(K);if(ix.ra<0||ix.la<0||ix.rh<0||ix.lh<0)return;
 if(!_q){_q=new THREE.Quaternion();_wq=new THREE.Quaternion();_pq=new THREE.Quaternion();_up=new THREE.Vector3(0,1,0);}
 const w=zarf(Y.t),e=uzan(Y.t),a=player.a,f=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),sg=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));
 const yan=Y.el>0?1:-1;
 // gövde dönüşü (Spine2); aynı karede ikinci kez çağrılırsa (klip yenilenmez) üst üste binmesin
 const now=typeof T==='number'?T:0;
 if(ix.sp>=0&&now!==sonKare){sonKare=now;const B=K.kem[ix.sp];o.updateMatrixWorld(true);
  _q.setFromAxisAngle(_up,yan*0.32*e*w);B.getWorldQuaternion(_wq);B.parent.getWorldQuaternion(_pq);B.quaternion.copy(_pq.invert().multiply(_q.multiply(_wq)));}
 o.updateMatrixWorld(true);
 const ra=K.kem[ix.ra].getWorldPosition(new THREE.Vector3()),la=K.kem[ix.la].getWorldPosition(new THREE.Vector3());
 const gogus=ra.clone().add(la).multiplyScalar(0.5);
 const koruma=s=>gogus.clone().add(new THREE.Vector3(0,-0.03,0)).add(f.clone().multiplyScalar(0.3)).add(sg.clone().multiplyScalar(0.11*s));
 const [iA,iF,iH,omuz]=yan>0?[ix.ra,ix.rf,ix.rh,ra]:[ix.la,ix.lf,ix.lh,la];
 const [jA,jF,jH]=yan>0?[ix.la,ix.lf,ix.lh]:[ix.ra,ix.rf,ix.rh];
 // vuran el: çeneden omuz hizasında ileri, biraz içe (hedefin ortasına)
 const ileri=omuz.clone().lerp(gogus,0.45).add(f.clone().multiplyScalar(0.64)).add(new THREE.Vector3(0,-0.02,0));
 const vurT=koruma(yan).lerp(ileri,e);vurT.lerp(K.kem[iH].getWorldPosition(new THREE.Vector3()),1-w);
 SILAH.kolIK(K,iA,iF,iH,vurT,new THREE.Vector3(0,-1,0).add(sg.clone().multiplyScalar(0.9*yan)));
 // öteki el çeneyi korur
 const koru=koruma(-yan).lerp(K.kem[jH].getWorldPosition(new THREE.Vector3()),1-w*0.95);
 SILAH.kolIK(K,jA,jF,jH,koru,new THREE.Vector3(0,-1,0).add(sg.clone().multiplyScalar(-0.9*yan)));};

window.YUMRUK={Y,hedef};
})();
