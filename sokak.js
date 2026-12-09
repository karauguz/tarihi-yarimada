'use strict';
// =============================================================== sokak işleri: balık, su, simit, kapkaç
// Yeni karakter ₺0 ve silahsız başlar (state.eko===2, index.html). İlk para sermayesiz işlerden gelir:
//  🎣 Galata Köprüsü'nde olta (T): bekle, "VURUYOR!" çıkınca T'ye bas. Balığı Eminönü'ndeki balık-ekmek teknesine
//     ya da daha iyi fiyata Kumkapı balıkçılarına sat (halkaya girince kendiliğinden satılır).
//  💧 Tahtakale'deki toptancıdan koli su al (T), sokakta T ile "Buz gibi su!" diye bağır: yakındaki yayalar alır.
//  🥯 Hocapaşa'daki fırından simit tablası al (T), aynı şekilde sat. Su öğleden sonra, simit sabah daha çok gider.
//  👜 Kapkaç (masaüstü K, dokunmatikte yayanın dibinde GÖREV düğmesine iki kez): yayanın parasını kapar; suçtur,
//     tanık polis varsa yıldız gelir, itibar düşer. Arkadan yaklaşmak şansı artırır.
// Mal sayıları state.sokak'ta durur; T tuşu (index.html tKey) burada sarılır, eski işler önceliğini korur.
(()=>{
const SK=()=>state.sokak||(state.sokak={balik:{},su:0,simit:0});
const BALIK=[{k:'hamsi',n:'Hamsi',p:4,w:40},{k:'istavrit',n:'İstavrit',p:6,w:35},{k:'mezgit',n:'Mezgit',p:10,w:15},{k:'lufer',n:'Lüfer',p:25,w:8},{k:'levrek',n:'Levrek',p:45,w:2}];
const MAL={su:{n:'Su',ic:'💧',koli:12,alis:18,satis:5,bagir:'Buz gibi suuu!',saat:[11,18]},simit:{n:'Simit',ic:'🥯',koli:10,alis:35,satis:8,bagir:'Taze simiiit!',saat:[6,11]}};
Object.assign(PLACES,{
 olta:{la:41.01990,lo:28.97330,n:'Galata Köprüsü · Olta (T: balık tut)',short:'OLTA',col:'#2fb6c9',ic:'🎣',r:6},
 balikci:{la:41.01745,lo:28.97200,n:'Balık-Ekmek Teknesi · balık alır',short:'BALIKÇI',col:'#2f8fc9',ic:'🐟',r:4},
 kumkapi:{la:41.00280,lo:28.96420,n:'Kumkapı Balıkçıları · balığa iyi fiyat',short:'KUMKAPI',col:'#2f6fc9',ic:'🐟',r:5},
 toptanci:{la:41.01560,lo:28.96780,n:'Tahtakale Toptancı · koli su (T)',short:'SU',col:'#5ab4ff',ic:'💧',r:4},
 firin:{la:41.01430,lo:28.97560,n:'Hocapaşa Fırını · simit tablası (T)',short:'FIRIN',col:'#d9a441',ic:'🥯',r:4}});
const yakin=(k,ek=0)=>{const p=PLACES[k];return p&&p.x!=null&&!player.car&&Math.hypot(p.x-player.x,p.y-player.y)<p.r+ek;};
const saat=()=>(((state.min%1440)+1440)%1440)/60;
const O={on:false,t:0,vur:0,x:0,y:0},K={son:0,cd:0,tik:0,ped:null};
let bagirCd=0;

// ---------------------------------------------------------------- olta
function oltaAt(){if(O.on){if(O.vur>0)tut();else toast('🎣 Sabret, daha vurmadı…');return;}
 O.on=true;O.t=3+rnd()*6;O.vur=0;O.x=player.x;O.y=player.y;tone([300,220],0.12,'sine',0.04);toast('🎣 Oltayı attın. Vurunca '+(isTouch?'GÖREV':'T')+'\'ye bas!');}
function tut(){O.on=false;O.vur=0;let r=rnd()*100;const b=BALIK.find(f=>(r-=f.w)<0)||BALIK[0];const s=SK();s.balik[b.k]=(s.balik[b.k]||0)+1;save();
 tone([520,660,880],0.18,'triangle',0.06);toast('🐟 '+b.n+' tuttun! (₺'+b.p+' eder) · T: yeniden at','good');if(b.p>=25)gainXp(8,'iri balık');}
function oltaTick(dt){if(!O.on)return;if(player.car||Math.hypot(player.x-O.x,player.y-O.y)>2.5){O.on=false;toast('🎣 Oltayı topladın.');return;}
 if(O.vur>0){O.vur-=dt;if(O.vur<=0){O.on=false;tone([300,200],0.2,'sawtooth',0.03);toast('Balık kaçtı! T: yeniden at','bad');}return;}
 O.t-=dt;if(O.t<=0){O.vur=1.1;tone([880,880,1100],0.12,'square',0.06);toast('❗ VURUYOR! '+(isTouch?'GÖREV':'T')+'\'ye bas!','moto');}}
function balikSat(carpan,yer){const s=SK();let top=0,adet=0;for(const b of BALIK){const q=s.balik[b.k]||0;if(q){top+=Math.round(b.p*carpan)*q;adet+=q;}}
 if(!adet)return;s.balik={};money(top,adet+' balık sattın · '+yer);stat('balik');save();}

// ---------------------------------------------------------------- su ve simit
function koliAl(k){const M=MAL[k],s=SK();if(state.money<M.alis){toast(M.ic+' '+M.n+' '+M.koli+'\'li '+(k==='su'?'koli':'tabla')+' ₺'+M.alis+'. Paran yetmiyor: önce Galata Köprüsü\'nde balık tut.','bad');return;}
 money(-M.alis,M.koli+' '+M.n.toLowerCase()+' aldın');s[k]+=M.koli;save();toast(M.ic+' Sokakta '+(isTouch?'GÖREV':'T')+' ile bağır: yakındaki yayalar alır. Tanesi ₺'+M.satis+'.','good');}
function bagir(){const s=SK(),k=s.su>0&&(s.simit<=0||(saat()>=11&&saat()<18))?'su':'simit',M=MAL[k];if(bagirCd>0)return true;bagirCd=1.8;
 const h=saat(),cok=h>=M.saat[0]&&h<M.saat[1],sans=cok?0.55:0.3;let n=0,kazanc=0;
 for(const p of peds){if(n>=3||s[k]<=0)break;if(p.cop||p.kaba||p.gang||p.down||p.flee>0||p.aldi)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d>7)continue;
  p.aldi=1;if(rnd()>sans)continue;p.a=Math.atan2(player.y-p.y,player.x-p.x);p.t=Math.max(p.t||0,1.5);s[k]--;n++;kazanc+=M.satis;}
 tone([392,494],0.15,'triangle',0.04);
 if(n){money(kazanc,n+' '+M.n.toLowerCase()+' sattın');stat('sokak');}
 else toast('📣 "'+M.bagir+'" · alan olmadı'+(cok?'':' (bu saatte '+M.n.toLowerCase()+' az gider)')+'. Kalabalığa git.');
 if(s[k]<=0)toast(M.ic+' '+M.n+' bitti. '+(k==='su'?'Tahtakale toptancıdan':'Hocapaşa fırınından')+' yenisini al.','good');save();return true;}

// ---------------------------------------------------------------- kapkaç
function kurban(){let best=null,bd=1.7;for(const p of peds){if(p.cop||p.kaba||p.gang||p.down||p.kap||p.quest||p.keep)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d<bd){bd=d;best=p;}}return best;}
function kapkac(){if(MODE!=='world'||player.car||player.hidden||player.anim)return false;const p=kurban();if(!p){toast('Kapkaç için bir yayanın dibine git.','bad');return false;}
 if(K.cd>0)return true;K.cd=1;p.kap=1;
 const arka=Math.cos(Math.atan2(player.y-p.y,player.x-p.x)-p.a)<0,sans=(arka?0.85:0.6)-(p.flee>0?0.3:0);
 p.a=Math.atan2(p.y-player.y,p.x-player.x);p.flee=2.5;
 if(rnd()<sans){const m=Math.round(R(15,70)*(rnd()<0.1?3:1));money(m,'kapkaç');tone([700,500],0.12,'square',0.05);crime(1,'Kapkaç!',true);if(window.karmaAdd)karmaAdd(-2);}
 else{toast('Çantasını sıkı tuttu, bağırarak kaçtı!','bad');crime(1,'Kapkaç girişimi!',true);}
 return true;}

// ---------------------------------------------------------------- T tuşu, K tuşu, girişte satış
const eskiT=window.tKey;
window.tKey=function(){if(MODE!=='world')return eskiT();const s=SK();
 if(!mission.stage&&!player.car){
  if(yakin('olta',1)||O.on){oltaAt();return;}
  if(yakin('toptanci')){koliAl('su');return;}
  if(yakin('firin')){koliAl('simit');return;}
  if(isTouch){const p=kurban();if(p&&!(s.su>0||s.simit>0)){const now=performance.now();if(K.ped===p&&now-K.tik<2000){K.ped=null;kapkac();return;}K.ped=p;K.tik=now;toast('👜 Kapkaç için GÖREV\'e bir daha bas (suçtur).');return;}}
  if((s.su>0||s.simit>0)&&!yakin('kurye',7)){bagir();return;}}
 eskiT();};
HOOK.key.push(code=>{if(code==='KeyK')kapkac();});
const ici={};
HOOK.tick.push(dt=>{bagirCd=Math.max(0,bagirCd-dt);K.cd=Math.max(0,K.cd-dt);oltaTick(dt);
 for(const[k,c,ad]of[['balikci',1,'balık-ekmekçi'],['kumkapi',1.5,'Kumkapı']]){const i=yakin(k);if(i&&!ici[k]){ici[k]=1;const s=SK();if(Object.values(s.balik).some(v=>v>0))balikSat(c,ad);else if(!state.sokak.ipucuB){state.sokak.ipucuB=1;toast('🐟 Burası balık alır. Galata Köprüsü\'nde tuttuğun balığı getir.');}}else if(!i&&!yakin(k,4))ici[k]=0;}
 for(const k of['olta','toptanci','firin']){const i=yakin(k);if(i&&!ici[k]){ici[k]=1;const M=k==='olta'?null:MAL[k==='toptanci'?'su':'simit'];
   toast(k==='olta'?'🎣 Olta yeri: '+(isTouch?'GÖREV':'T')+' ile oltayı at.':M.ic+' '+(isTouch?'GÖREV':'T')+': '+M.koli+'\'li '+(k==='toptanci'?'koli':'tabla')+' ₺'+M.alis+' · tanesini ₺'+M.satis+'\'ye satarsın');}else if(!i&&!yakin(k,4))ici[k]=0;}
 hudMal();});

// ---------------------------------------------------------------- HUD: taşınan mal, olta göstergesi
const chip=document.createElement('div');chip.className='chip';chip.id='hMal';chip.style.display='none';chip.title='Sokak malı';
(document.getElementById('hud')||document.body).appendChild(chip);
let hudSon='';
function hudMal(){const s=SK(),b=Object.values(s.balik).reduce((a,v)=>a+v,0),p=[];if(b)p.push('🐟 '+b);if(s.su>0)p.push('💧 '+s.su);if(s.simit>0)p.push('🥯 '+s.simit);
 const t=p.join(' · ');if(t===hudSon)return;hudSon=t;chip.textContent=t;chip.style.display=t&&MODE!=='title'?'':'none';}
HOOK.overlay.push(is3d=>{if(!O.on||MODE!=='world')return;let sx,sy;
 if(is3d){const v=new THREE.Vector3(player.x,hAt(player.x,player.y)+2.6,player.y).project(R3.camera);if(v.z>1)return;sx=(v.x+1)/2*W;sy=(1-v.y)/2*H;}else{const f=pf(2.2);[sx,sy]=w2s(CX+(player.x-CX)*f,CY+(player.y-CY)*f);sy-=18;}
 g.save();g.textAlign='center';g.textBaseline='middle';const vur=O.vur>0;
 g.fillStyle=vur?'rgba(230,74,60,.92)':'rgba(10,14,18,.78)';g.beginPath();g.arc(sx,sy,vur?22:16,0,TAU);g.fill();
 g.font=(vur?'700 22px':'18px')+' sans-serif';g.fillStyle='#fff';g.fillText(vur?'❗':'🎣',sx,sy+1);
 if(vur){g.strokeStyle='#ffd84a';g.lineWidth=3;g.beginPath();g.arc(sx,sy,25,-Math.PI/2,-Math.PI/2+TAU*Math.max(0,O.vur/1.1));g.stroke();}
 g.restore();});

// ---------------------------------------------------------------- yeni karaktere ilk yol gösterme
const eskiBasla=window.startGame;window.startGame=function(){const r=eskiBasla.apply(this,arguments);
 if(state.eko===2&&!SK().hosgeldin){state.sokak.hosgeldin=1;save();
  setTimeout(()=>toast('Cebinde beş kuruş yok, silahın da yok. 🎣 Galata Köprüsü\'nde balık tut, Kumkapı\'da sat; parayla 💧 su ya da 🥯 simit alıp sokakta sat. Silahı bugünün semt pazarında tezgâh altından alırsın (haritada 🧺).','moto'),2600);}
 hudMal();return r;};
window.SOKAK={O,SK,oltaAt,tut,bagir,kapkac,koliAl,balikSat};
})();
