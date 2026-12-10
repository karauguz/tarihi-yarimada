'use strict';
// =============================================================== MMO sistemleri: seviye, stat, eşya, tehlikeli bölgeler, çeteler, itibar
// index.html'deki oyundan sonra yüklenir, HOOK kancalarıyla bağlanır. Çevrimdışı da çalışır; kayıt state.rpg içindedir.
const RPG_DEF={lvl:1,xp:0,pts:0,st:{guc:0,cev:0,day:0,sur:0},inv:[{k:'cay',q:2}],eq:{},karma:0,kills:0,zk:{}};
function rpg(){if(!state.rpg)state.rpg=JSON.parse(JSON.stringify(RPG_DEF));const r=state.rpg;
 for(const k in RPG_DEF)if(r[k]===undefined)r[k]=JSON.parse(JSON.stringify(RPG_DEF[k]));for(const k in RPG_DEF.st)if(r.st[k]==null)r.st[k]=0;return r;}
const hx=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------- statlar ve eşyalar
const STATS=[['guc','GÜÇ','Dövüşte vurduğun hasar +%5'],['cev','ÇEVİKLİK','Koşu hızı +%1,5 · dövüşte nefes +%5'],['day','DAYANIKLILIK','Azami can +6'],['sur','SÜRÜŞ','Araç ivmesi +%2,5 · azami hız +%1,2']];
const SN={guc:'GÜÇ',cev:'ÇEV',day:'DAY',sur:'SÜR',sans:'ŞANS',kar:'KARİZMA'};
const SLOTS=[['silah','Silah'],['ust','Üst'],['el','Eller'],['ayak','Ayak'],['aks','Takı']];
const RAR=[{n:'Normal',c:'#c9d1d9',m:1,v:1},{n:'Nadir',c:'#41a0ff',m:2,v:4},{n:'Efsane',c:'#ff9d2e',m:3,v:14}];
const ITEMS={
 musta:{n:'Muşta',s:'silah',b:{guc:2}},sopa:{n:'Beyzbol Sopası',s:'silah',b:{guc:3,cev:-1}},zincir:{n:'Zincir',s:'silah',b:{guc:2,cev:1}},baston:{n:'Gümüş Başlı Baston',s:'silah',b:{guc:1,kar:2}},
 ceket:{n:'Deri Ceket',s:'ust',b:{day:2}},yelek:{n:'Kabadayı Yeleği',s:'ust',b:{day:1,guc:1}},kaban:{n:'Lacivert Kaban',s:'ust',b:{day:3,cev:-1}},esofman:{n:'Eşofman Üstü',s:'ust',b:{cev:2}},
 eldiven:{n:'Sürücü Eldiveni',s:'el',b:{sur:2}},bandaj:{n:'Boks Bandajı',s:'el',b:{guc:1,cev:1}},
 spor:{n:'Spor Ayakkabı',s:'ayak',b:{cev:2}},postal:{n:'Postal',s:'ayak',b:{day:1,guc:1}},rugan:{n:'Rugan Ayakkabı',s:'ayak',b:{kar:2,sur:1}},
 tespih:{n:'Kehribar Tespih',s:'aks',b:{sans:2}},nazar:{n:'Nazar Boncuğu',s:'aks',b:{day:1,sans:1}},kolye:{n:'Altın Kolye',s:'aks',b:{kar:2}},gozluk:{n:'Güneş Gözlüğü',s:'aks',b:{sur:1,cev:1}},
 cay:{n:'Çay',use:25,price:15,d:'+25 can'},simit:{n:'Simit',use:45,price:25,d:'+45 can'},lokum:{n:'Lokum',use:80,price:50,d:'+80 can'}};
const GEAR=Object.keys(ITEMS).filter(k=>ITEMS[k].s),BAG=24;
function makeItem(k,r,rf){rf=rf||rnd;const T=ITEMS[k],b={};for(const s in T.b)b[s]=T.b[s]*(T.b[s]>0?RAR[r].m:1);
 const xs=['guc','cev','day','sur','sans','kar'];for(let i=0;i<r;i++){const s=xs[Math.floor(rf()*xs.length)];b[s]=(b[s]||0)+1+(r===2&&rf()<0.5?1:0);}
 return{id:Date.now().toString(36)+Math.floor(rnd()*1e6).toString(36),k,r,b};}
function itemName(it){return ITEMS[it.k]?ITEMS[it.k].n:'?';}
function bonusTxt(b){return Object.keys(b).filter(s=>b[s]).map(s=>(b[s]>0?'+':'')+b[s]+' '+SN[s]).join(' · ');}
function itemValue(it){const T=ITEMS[it.k];if(!T)return 0;if(T.use)return Math.round(T.price*0.4);return Math.round(40*RAR[it.r].v*(1+Object.values(it.b).reduce((a,v)=>a+Math.max(0,v),0)*0.08));}
function bagCount(){return rpg().inv.length;}
function addItem(it,quiet){const r=rpg(),T=ITEMS[it.k];
 if(T.use){const st=r.inv.find(o=>o.k===it.k&&o.q!=null);if(st){st.q+=it.q||1;save();return true;}if(r.inv.length>=BAG){if(!quiet)toast('Çanta dolu! '+T.n+' yerde kaldı.','bad');return false;}r.inv.push({k:it.k,q:it.q||1});save();return true;}
 if(r.inv.length>=BAG){if(!quiet)toast('Çanta dolu! '+T.n+' yerde kaldı. (I: karakter → eşya at ya da sat)','bad');return false;}r.inv.push(it);save();return true;}
function totals(){const r=rpg(),t={guc:r.st.guc,cev:r.st.cev,day:r.st.day,sur:r.st.sur,sans:0,kar:0};
 for(const s in r.eq){const it=r.eq[s];if(it)for(const k in it.b)t[k]=(t[k]||0)+it.b[k];}return t;}
function applyPerks(){const t=totals(),k=rpg().karma,f=v=>Math.max(0,v);
 PERK.hp=100+6*f(t.day);PERK.dmg=1+0.05*f(t.guc);PERK.st=1+0.05*f(t.cev);PERK.walk=1+0.015*f(t.cev);PERK.acc=1+0.025*f(t.sur);PERK.vmax=1+0.012*f(t.sur);
 PERK.cop=k<=-60?0.55:k<=-20?0.75:1;if(player.hp>PERK.hp)player.hp=PERK.hp;}
// Çarşı fiyat çarpanı: kötü şöhret pahalıya alır, karizma ve sevilen olmak indirim getirir.
function priceMul(){const k=rpg().karma,t=totals();return(k<=-60?1.5:k<=-20?1.25:k>=30?0.9:1)*Math.max(0.7,1-0.03*Math.max(0,t.kar));}

// ---------------------------------------------------------------- deneyim ve seviye
const xpNeed=l=>Math.round(80*Math.pow(l,1.6)),MAXLVL=50;
function gainXp(n,why){const r=rpg();n=Math.round(n);if(n<=0||r.lvl>=MAXLVL)return;r.xp+=n;xpFloat('+'+n+' XP'+(why?' · '+why:''));
 let up=false;while(r.lvl<MAXLVL&&r.xp>=xpNeed(r.lvl)){r.xp-=xpNeed(r.lvl);r.lvl++;r.pts+=3;up=true;}
 if(up){applyPerks();player.hp=PERK.hp;levelCard(r.lvl);if(window.netProfileSync)netProfileSync();}hudRpg();save();}
function levelCard(l){tone([523,659,784,1046,1318],0.5,'triangle',0.07);
 if(typeof DLG!=='undefined'&&!DLG.on&&MODE==='world'){const c=DLG.chap;c.innerHTML=`<small>SEVİYE ATLADIN</small><b>SEVİYE ${l}</b><span>+3 stat puanı · <kbd>I</kbd> karakter</span>`;
  c.classList.remove('on');void c.offsetWidth;c.classList.add('on');setTimeout(()=>{if(!DLG.on)c.classList.remove('on');},2400);}
 else toast('⬆ Seviye '+l+'! +3 stat puanı (I: karakter)','good');}
function karmaAdd(v){const r=rpg(),o=karmaTier(r.karma);r.karma=clamp(Math.round((r.karma+v)*10)/10,-100,100);if(v<0)MM.calm=0;
 const n=karmaTier(r.karma);if(n.k!==o.k){toast((v<0?'☠ ':'★ ')+'İtibarın: '+n.n+(n.k==='azili'?' · polis daha hızlı, esnaf kazık atar, halk kaçar':n.k==='kotu'?' · polis daha hızlı, çarşı pahalı':n.k==='sevilen'?' · çarşıda indirim':''),v<0?'bad':'good');if(window.netProfileSync)netProfileSync();}
 applyPerks();hudRpg();}
function karmaTier(k){return k<=-60?{k:'azili',n:'AZILI',c:'#e64a3c'}:k<=-20?{k:'kotu',n:'KÖTÜ ŞÖHRET',c:'#ff8c1e'}:k>=30?{k:'sevilen',n:'MAHALLENİN SEVGİLİSİ',c:'#4fd06a'}:{k:'sira',n:'SIRADAN',c:'#c9d1d9'};}

HOOK.stat.push(k=>{if(k==='taxi'||k==='kurye'||k==='npc'||k==='fw')dqAdd(k);});
HOOK.money.push(v=>{if(v>0)dqAdd('earn',v);});
const XPS={taxi:18,kurye:14,polis:20,sefer:30,durak:3,npc:40,hikaye:120},GOOD=new Set(['taxi','kurye','polis','sefer','npc','hikaye']);
HOOK.stat.push(k=>{if(XPS[k])gainXp(XPS[k]);if(GOOD.has(k))karmaAdd(k==='hikaye'?3:1);});
HOOK.crime.push(lvl=>karmaAdd(-3*lvl));
HOOK.disc.push(()=>gainXp(15,'keşif'));

// ---------------------------------------------------------------- tehlikeli bölgeler ve çeteler
// 0 güvenli · 1 düşük · 2 orta · 3 yüksek risk. Gece (20:30–05:00) riskli semtler bir kademe sertleşir.
const ZT={Sultanahmet:0,Cankurtaran:0,Sirkeci:0,'Eminönü':0,'Beyazıt':0,'Süleymaniye':0,
 'Kumkapı':1,Vezneciler:1,Laleli:1,Aksaray:1,'Yenikapı':1,Unkapanı:1,'Karaköy':1,Galata:1,'Azapkapı':1,'Fındıkzade':1,
 Fatih:2,'Çarşamba':2,Fener:2,Balat:2,Ayvansaray:2,'Karagümrük':2,'Cerrahpaşa':2,'Kocamustafapaşa':2,Samatya:2,Tophane:2,
 'Kasımpaşa':3,Yedikule:3,Topkapı:3,'Edirnekapı':3};
const RISK=[{n:'GÜVENLİ',c:'#4fd06a',ic:'🛡'},{n:'DÜŞÜK RİSK',c:'#ffd84a',ic:'⚠'},{n:'ORTA RİSK',c:'#ff8c1e',ic:'⚠'},{n:'YÜKSEK RİSK',c:'#e64a3c',ic:'☠'}];
const GLV=[[0,0],[2,3],[4,6],[7,9]],GCOUNT=[0,2,3,5];
const GSUF=['Kartalları','Kurtları','Tayfası','Çakalları','Delikanlıları','Bıçkınları','Yarasaları','Efeleri'];
const GCOL=[[150,20,30],[34,34,38],[90,30,120],[20,90,60],[170,95,20],[40,60,130],[120,120,30],[110,40,40]];
const MM={zone:null,tier:-1,t:0,grace:0,calm:0,lead:{}};
// Anadolu yakası (SEMT_ANADOLU) çetesiz güvenli bölge: semt hakimiyeti sunucuda yalnız DISTRICTS için var
for(const d of SEMT_ANADOLU)ZT[d.n]=0;
function zoneAt(x,y){let b=null,bd=1e9;for(const d of SEMTLER){const dd=(d.x-x)**2+(d.y-y)**2;if(dd<bd){bd=dd;b=d;}}return b;}
function baseTier(n){return ZT[n]!=null?ZT[n]:1;}
function tierOf(n){let t=baseTier(n);if(window.districtSafe&&districtSafe(n))return 0;if(t>0&&DARK>0.5)t=Math.min(3,t+1);return t;}
function gangOf(n){let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))|0;h=Math.abs(h);return{n:n+' '+GSUF[h%GSUF.length],col:GCOL[(h>>3)%GCOL.length]};}
function spawnGang(z,t){for(let k=0;k<12;k++){const an=rnd()*TAU,d=R(55,115),x=player.x+Math.cos(an)*d,y=player.y+Math.sin(an)*d,m=mb(x,y);
  if(!(m&1)||(m&2))continue;if(zoneAt(x,y)!==z)continue;const q=pushCircle(x,y,0.4);if(q[0]||q[1])continue;
  const G=gangOf(z.n),L=GLV[t],p=mkPed(x,y,G.col.slice());p.hair=pick([[20,20,20],[40,30,20],[25,25,30]]);p.v=R(0.9,1.25);
  p.gang={d:z.n,n:G.n,lvl:Math.round(R(L[0],L[1])),tier:t,kick:rnd()<0.4?1:0};return p;}}
const TAUNT=['Bu sokak bizim, yabancı!','Haraç vermeden geçemezsin.','Yanlış semte girdin birader.','Ceplerini boşalt bakalım!','Bizim mahallede ne arıyorsun?'];
function gangTick(dt){const z=MM.zone,t=MM.tier;MM.grace=Math.max(0,MM.grace-dt);if(!z)return;
 let n=0;for(const p of peds)if(p.gang&&!p.gang.boss){if(p.down>0||p.gang.beat)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d<170&&p.gang.d===z.n)n++;
  if(tierOf(p.gang.d)===0){p.angry=0;continue;}
  if(!(p.angry>0)&&MM.grace<=0&&!player.car&&!player.hidden&&!player.anim&&d<6+p.gang.tier*3&&!fightIntro){p.angry=14;p.a=Math.atan2(player.y-p.y,player.x-p.x);
   toast(p.gang.n+': "'+pick(TAUNT)+'"','bad');tone([180,140],0.25,'sawtooth',0.04);}}
 if(t>0&&n<GCOUNT[t]&&rnd()<0.35)spawnGang(z,t);}
function zoneTick(){const z=zoneAt(player.car?player.car.x:player.x,player.car?player.car.y:player.y),t=tierOf(z.n);
 if(z!==MM.zone||t!==MM.tier){const first=!MM.zone;MM.zone=z;MM.tier=t;hudRpg();
  if(!first&&MODE==='world'){if(t===0)toast('🛡 '+z.n+' · güvenli bölge','good');
   else{const L=GLV[t],own=window.districtOwner&&districtOwner(z.n);toast(RISK[t].ic+' '+z.n+' · '+RISK[t].n.toLocaleLowerCase('tr-TR')+' · '+gangOf(z.n).n+' (Sv. '+L[0]+'–'+L[1]+')'+(DARK>0.5&&baseTier(z.n)<t?' · gece daha tehlikeli':'')+(own?' · sahibi: '+own:''),'bad');}}}}

// dövüş sonuçları: çete üyeleri deneyim, para ve eşya bırakır
HOOK.fight.push((F,win)=>{MM.grace=60;   // 1 dk boyunca başka çeteci kavgaya çağırmaz
 const p=F.ped;
 if(F.arena!=null){if(win)gainXp(25*(F.arena+1),'dövüş kulübü');return;}
 if(!p)return;
 if(p.gang&&p.gang.wb){bossFightEnd(F,win,p);return;}
 if(p.gang){if(!win)return;const G=p.gang,r=rpg();G.beat=1;p.angry=0;r.kills++;r.zk[G.d]=(r.zk[G.d]||0)+1;
  gainXp((10+G.lvl*8)*(G.boss?4:1),G.boss?'çete lideri':'çete');karmaAdd(1);
  const cash=Math.round(R(10,25)*G.lvl*(1+0.05*Math.max(0,totals().sans)));money(cash,G.n+' üyesinin cebinden');
  rollDrop(G);dqAdd('gang');if(G.tier>=2)dqAdd('gangT');if(window.gangDefeated)gangDefeated(p);return;}
 if(win&&!p.cop&&!p.quest&&!p.story)gainXp(6,'sokak kavgası');});
// Çevrimiçiyken eşya zarını sunucu atar (ganimet_al) ve eşya hesaba yazılır (sid): pazara konabilir.
// Çevrimdışı düşen eşya "bağlı"dır: kullanılır, esnafa satılır, pazara konamaz. Yiyecek her zaman yerel.
const sidItem=e=>({id:'s'+e.sid,sid:e.sid,k:e.k,r:e.r,b:e.b||{}});
function giveItem(it,src){const r=it.r||0;
 if(!addItem(it,!!it.sid)){if(it.sid)toast('🎒 Çanta dolu: '+itemName(it)+' hesabında bekliyor, yer açınca Kapalıçarşı’ya girdiğinde gelir.','bad');return false;}
 toast('🎁 '+(r?RAR[r].n+' eşya: ':'Eşya: ')+itemName(it)+' ('+bonusTxt(it.b)+')'+(src?' · '+src:'')+' · I ile kuşan',r===2?'moto':r===1?'good':'');
 if(r)tone(r===2?[784,988,1318,1568]:[659,880],0.4,'triangle',0.06);return true;}
function rollDrop(G){const t=G.tier||1,luck=1+0.08*Math.max(0,totals().sans),boss=!!G.boss;
 if(rnd()<0.12*luck){addItem({k:pick(['cay','simit','simit','lokum']),q:1},true);}
 if(netOn()&&G.d&&!G.wb){netGanimet(G.d,clamp(t,1,3),boss).then(res=>{if(res&&res.ok&&res.esya)giveItem(sidItem(res.esya));else if(res&&!res.ok)console.warn('ganimet:',res.hata);}).catch(e=>console.warn(e));return;}
 if(!boss&&rnd()>(0.12+t*0.08)*luck)return;
 const roll=rnd()/luck,r=boss?(roll<0.35?2:1):roll<0.02+t*0.015?2:roll<0.14+t*0.06?1:0;giveItem(makeItem(pick(GEAR),r));}

// ---------------------------------------------------------------- itibar: kötü şöhretliden halk kaçar, zamanla unutulur
function karmaTick(dt){const r=rpg();MM.calm+=dt;if(r.karma<0&&MM.calm>120){MM.calm=0;karmaAdd(1);}
 if(r.karma<=-60&&!player.car)for(const p of peds){if(p.gang||p.cop||p.quest||p.story||p.keep||p.flee>0||p.down>0)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);
  if(d<7&&rnd()<0.05){p.a=Math.atan2(p.y-player.y,p.x-player.x);p.flee=1.5;}}}

let mmT=0;
HOOK.tick.push(dt=>{if(MODE!=='world')return;mmT-=dt;if(mmT<0){mmT=0.5;zoneTick();gangTick(0.5);}karmaTick(dt);});

// ---------------------------------------------------------------- arayüz: seviye çipi, risk çipi, +XP yazısı, çete etiketleri
(function(){const st=document.createElement('style');st.textContent=`
#hLvl{cursor:pointer;display:flex;align-items:center;gap:7px}#hLvl:hover{background:rgba(40,46,52,.92)}
#hLvl .xb{width:54px;height:6px;background:#0b0f12;border-radius:3px;overflow:hidden;display:inline-block}#hLvl .xb i{display:block;height:100%;background:#7fd4ff}
#hLvl .pt{background:#ffd84a;color:#141b21;border-radius:3px;padding:0 5px;font-size:12px;letter-spacing:0}
#hRisk{font-size:14px}
#xpf{position:fixed;top:44px;left:14px;z-index:6;pointer-events:none;font:700 13px "Trebuchet MS",sans-serif;color:#7fd4ff;text-shadow:1px 1px 0 #000;opacity:0}
#xpf.on{animation:xpUp 1.4s ease-out}
@keyframes xpUp{0%{opacity:0;transform:translateY(6px)}15%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0;transform:translateY(-8px)}}
body.fight #xpf,body.cine #xpf{display:none}
.ch{display:grid;grid-template-columns:minmax(260px,1fr) minmax(300px,1.35fr);gap:18px;min-width:min(820px,88vw)}
@media (max-width:760px){.ch{grid-template-columns:1fr}}
.ch h3{margin:2px 0 8px;font:400 18px Impact,"Arial Black",sans-serif;letter-spacing:1.5px;color:#ffd84a}
.lvbig{display:flex;align-items:baseline;gap:10px;font:400 44px Impact,"Arial Black",sans-serif;color:#ffd84a;line-height:1}
.lvbig small{font:700 13px "Trebuchet MS",sans-serif;color:#aab3bb;letter-spacing:0}
.xpbar{height:8px;background:#0b0f12;border-radius:4px;overflow:hidden;margin:8px 0 4px}.xpbar i{display:block;height:100%;background:#7fd4ff}
.strow{display:grid;grid-template-columns:1fr auto 44px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #253038}
.strow b{font:400 16px Impact,sans-serif;letter-spacing:1px}.strow small{display:block;color:#8b96a0;font-size:12px}
.strow .v{font:400 22px Impact,sans-serif;min-width:44px;text-align:right}.strow .v em{font:700 12px "Trebuchet MS",sans-serif;color:#7fd4ff;font-style:normal;margin-left:3px}
.plus{width:44px;height:44px;border-radius:4px;border:0;background:#ffd84a;color:#141b21;font:400 24px Impact,sans-serif;cursor:pointer}.plus:disabled{background:#2a333b;color:#55606a;cursor:default}
.plus:focus-visible,.it button:focus-visible{outline:3px solid #7fd4ff;outline-offset:2px}
.kbar{position:relative;height:10px;border-radius:5px;background:linear-gradient(90deg,#e64a3c 0 20%,#ff8c1e 20% 40%,#3a444c 40% 65%,#4fd06a 65%);margin:8px 0 2px}
.kbar i{position:absolute;top:-4px;width:4px;height:18px;background:#fff;border:1px solid #000;border-radius:2px;transform:translateX(-50%)}
.slots{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:12px}
.it{background:#1d262d;border:1px solid #2c3740;border-left:4px solid var(--rc);border-radius:4px;padding:7px 8px;font-size:12px;line-height:1.35;min-height:64px;display:flex;flex-direction:column;gap:3px}
.it .nm{font:700 13px "Trebuchet MS",sans-serif;color:var(--rc)}.it .rr{font-size:10px;letter-spacing:1.5px;color:#8b96a0;text-transform:uppercase}
.it .bn{color:#e8e2d2}.it.empty{border-left-color:#2c3740;color:#55606a;justify-content:center;text-align:center}
.it .acts{display:flex;gap:4px;margin-top:auto;flex-wrap:wrap}.it button{flex:1;min-height:30px;border:0;border-radius:3px;background:#2a333b;color:#eee;font:400 12px Impact,sans-serif;letter-spacing:1px;cursor:pointer}
.it button.y{background:#ffd84a;color:#141b21}
.bag{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px;max-height:44vh;overflow:auto;padding-right:2px}
`;document.head.appendChild(st);
 const h=document.createElement('div');h.className='chip';h.id='hLvl';h.title='Karakter (I)';$('hud').prepend(h);h.addEventListener('click',()=>{if(MODE==='world'){if(window.ENVANTER)ENVANTER.ac();else openMenu('karakter');}});
 const r=document.createElement('div');r.className='chip';r.id='hRisk';$('hud').appendChild(r);
 const f=document.createElement('div');f.id='xpf';document.body.appendChild(f);})();
function hudRpg(){const r=rpg(),h=$('hLvl'),rk=$('hRisk');if(!h)return;const p=Math.round(r.xp/xpNeed(r.lvl)*100);
 h.innerHTML=`SV <b>${r.lvl}</b><span class="xb" aria-hidden="true"><i style="width:${r.lvl>=MAXLVL?100:p}%"></i></span>${r.pts?`<span class="pt">+${r.pts}</span>`:''}`;
 if(MM.tier>=0){const R_=RISK[MM.tier];rk.innerHTML=`<span style="color:${R_.c}">${R_.ic} ${R_.n}</span>`;}
 const kt=karmaTier(r.karma);rk.title='İtibar: '+kt.n;}
let xpfT=0;function xpFloat(t){const f=$('xpf');if(!f)return;f.textContent=t;f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}
HOOK.overlay.push(is3d=>{if(MODE!=='world')return;g.save();g.font='700 12px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(const p of peds){if(!p.gang||p.down>0)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d>(p.gang.boss?60:24))continue;let sx,sy;
  if(is3d){const v=new THREE.Vector3(p.x,hAt(p.x,p.y)+2.4,p.y).project(R3.camera);if(v.z>1)continue;sx=(v.x+1)/2*W;sy=(1-v.y)/2*H;}else{const f=pf(2.2);[sx,sy]=w2s(CX+(p.x-CX)*f,CY+(p.y-CY)*f);sy-=14;}
  const t=(p.gang.wb?'☠ ':p.gang.boss?'👑 ':'')+p.gang.n+' · Sv.'+p.gang.lvl,w=g.measureText(t).width+12;g.fillStyle=p.angry>0?'rgba(120,20,20,.85)':'rgba(10,14,18,.78)';g.fillRect(sx-w/2,sy-9,w,18);
  g.fillStyle=p.gang.boss?'#ffd84a':'#ffb3a8';g.fillText(t,sx,sy+1);}
 g.restore();});

// ---------------------------------------------------------------- KARAKTER sekmesi (I)
HOOK.tabs.push(['karakter','KARAKTER']);
function itemCard(it,acts){if(!it)return'';const T=ITEMS[it.k],R_=it.q!=null?RAR[0]:RAR[it.r];
 return`<div class="it" style="--rc:${R_.c}"><span class="nm">${hx(T.n)}${it.q!=null?' ×'+it.q:''}</span>${it.q!=null?`<span class="bn">${T.d}</span>`:`<span class="rr">${R_.n}</span><span class="bn">${bonusTxt(it.b)}</span>`}<span class="acts">${acts}</span></div>`;}
HOOK.tab.karakter=()=>{const r=rpg(),t=totals(),kt=karmaTier(r.karma),need=xpNeed(r.lvl);applyPerks();
 let h=`<div class="ch"><div><div class="lvbig">SEVİYE ${r.lvl}<small>${r.lvl>=MAXLVL?'en yüksek seviye':r.xp+' / '+need+' XP'}</small></div><div class="xpbar"><i style="width:${r.lvl>=MAXLVL?100:Math.round(r.xp/need*100)}%"></i></div>
 <div class="sub" style="margin:0 0 6px">${r.pts?`<b style="color:#ffd84a">${r.pts} stat puanın var</b>: bir özelliğe ver.`:'Görev, keşif ve çete dövüşleriyle deneyim kazan; her seviye +3 puan.'} Can: ${Math.round(player.hp)} / ${PERK.hp}</div>`;
 for(const[k,n,d]of STATS){const it=t[k]-r.st[k];h+=`<div class="strow"><span><b>${n}</b><small>${d}</small></span><span class="v">${t[k]}${it?`<em>${it>0?'+':''}${it} eşya</em>`:''}</span><button class="plus" data-act="rpgPlus" data-s="${k}" aria-label="${n} +1" ${r.pts?'':'disabled'}>+</button></div>`;}
 h+=`<div class="strow"><span><b>ŞANS · KARİZMA</b><small>Yalnız eşyalardan: eşya düşme +%8 · çarşı fiyatı −%3</small></span><span class="v">${t.sans} · ${t.kar}</span><span></span></div>`;
 h+=`<h3 style="margin-top:14px">İTİBAR: <span style="color:${kt.c}">${kt.n}</span> (${Math.round(r.karma)})</h3><div class="kbar" role="img" aria-label="İtibar ${Math.round(r.karma)}"><i style="left:${(r.karma+100)/2}%"></i></div>
 <div class="sub">Masumlara saldırmak, araç gasbetmek, yaya ezmek itibarı düşürür; görevler ve çete temizliği yükseltir. Kötü şöhret: polis daha hızlı gelir, çarşı pahalı. Suç işlemezsen zamanla unutulur.</div>
 <div class="sub">Çete üyesi yendin: <b>${r.kills}</b></div></div><div><h3>KUŞANILAN</h3><div class="slots">`;
 for(const[s,n]of SLOTS){const it=r.eq[s];h+=it?itemCard(it,`<button data-act="rpgUneq" data-s="${s}">ÇIKAR</button>`):`<div class="it empty">${n}<br>boş</div>`;}
 h+=`</div><h3>ÇANTA <span style="color:#8b96a0;font:700 13px 'Trebuchet MS',sans-serif">${r.inv.length} / ${BAG}</span></h3>`;
 if(!r.inv.length)h+='<div class="sub">Çanta boş. Riskli semtlerde çete üyelerini yen, eşya düşürsünler.</div>';
 h+='<div class="bag">'+r.inv.map((it,i)=>itemCard(it,ITEMS[it.k].use?`<button class="y" data-act="rpgUse" data-i="${i}">KULLAN</button><button data-act="rpgDrop" data-i="${i}">AT</button>`:`<button class="y" data-act="rpgEq" data-i="${i}">KUŞAN</button><button data-act="rpgDrop" data-i="${i}">AT</button>`)).join('')+'</div></div></div>';
 return h;};
ACTS.rpgPlus=b=>{const r=rpg();if(!r.pts)return;r.st[b.dataset.s]++;r.pts--;applyPerks();save();hudRpg();openMenu('karakter');};
ACTS.rpgEq=b=>{const r=rpg(),i=+b.dataset.i,it=r.inv[i];if(!it||!ITEMS[it.k].s)return;const s=ITEMS[it.k].s;r.inv.splice(i,1);if(r.eq[s])r.inv.push(r.eq[s]);r.eq[s]=it;applyPerks();save();tone([440,660],0.12,'triangle',0.05);openMenu('karakter');};
ACTS.rpgUneq=b=>{const r=rpg(),s=b.dataset.s;if(!r.eq[s])return;if(r.inv.length>=BAG){toast('Çanta dolu, önce bir eşya at.','bad');return;}r.inv.push(r.eq[s]);delete r.eq[s];applyPerks();save();openMenu('karakter');};
function useItem(i){const r=rpg(),it=r.inv[i];if(!it)return false;const T=ITEMS[it.k];if(!T.use)return false;if(player.hp>=PERK.hp-0.5){toast('Canın zaten dolu.');return false;}
 player.hp=Math.min(PERK.hp,player.hp+T.use);if(--it.q<=0)r.inv.splice(i,1);dqAdd('heal');save();tone([520,780],0.15,'sine',0.05);toast(T.n+' iyi geldi: can '+Math.round(player.hp)+'/'+PERK.hp,'good');return true;}
ACTS.rpgUse=b=>{if(useItem(+b.dataset.i))openMenu('karakter');};
ACTS.rpgDrop=b=>{const r=rpg(),i=+b.dataset.i,it=r.inv[i];if(!it)return;if(it.sid){toast('Hesap eşyası atılamaz: Kapalıçarşı’da esnafa sat ya da pazara koy.','bad');return;}if(it.r>0&&!confirm(RAR[it.r].n+' eşya '+itemName(it)+' atılsın mı? Geri gelmez.'))return;r.inv.splice(i,1);save();openMenu('karakter');};
HOOK.key.push(code=>{if(code==='KeyI'){if(window.ENVANTER)ENVANTER.ac();else openMenu('karakter');}if(code==='KeyG')quickHeal();});
// G: çantadaki en küçük yiyecekle can doldur
function quickHeal(){const r=rpg();if(player.hp>=PERK.hp-0.5){toast('Canın dolu.');return;}const miss=PERK.hp-player.hp;
 const f=r.inv.map((it,i)=>[it,i]).filter(([it])=>ITEMS[it.k].use).sort((a,b)=>Math.abs(ITEMS[a[0].k].use-miss)-Math.abs(ITEMS[b[0].k].use-miss))[0];
 if(!f){toast('Çantada yiyecek yok. Kapalıçarşı\'dan çay, simit al.','bad');return;}useItem(f[1]);}

// =============================================================== Kapalıçarşı: esnaf, satış, oyuncu pazarı
// Fiyatlar saatten saate dalgalanır (aynı saatte her oyuncu için aynı). Kötü şöhret pahalıya alır.
PLACES.carsi={la:41.01098,lo:28.96722,n:'Kapalıçarşı · Esnaf ve Oyuncu Pazarı',short:'ÇARŞI',col:'#d9a441',ic:'🛍',r:4};
const hourIdx=()=>Math.floor(Date.now()/3600000);
const CATS={yiyecek:0,silah:1,ust:2,el:3,ayak:4,aks:5},CATN={yiyecek:'simitçiler',silah:'hırdavatçılar',ust:'terziler',el:'eldivenciler',ayak:'kunduracılar',aks:'kuyumcular'};
function mf(cat,h){h=h==null?hourIdx():h;const s=CATS[cat]||0;return Math.round((1+0.22*Math.sin(h*0.9+s*1.7)+0.08*Math.sin(h*2.3+s))*100)/100;}
const catOf=it=>ITEMS[it.k].s||'yiyecek';
function srand(seed){let t=seed>>>0;return()=>{t=t+0x6D2B79F5|0;let x=Math.imul(t^t>>>15,t|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296;};}
function shopStock(){const h=hourIdx(),r=srand(h*7919+13),out=[];const ks=GEAR.slice();for(let i=0;i<4;i++){const k=ks.splice(Math.floor(r()*ks.length),1)[0],q=r(),ra=q<0.07?2:q<0.32?1:0;out.push(makeItem(k,ra,r));}return out;}
const buyPrice=it=>it.q!=null||ITEMS[it.k].use?Math.round(ITEMS[it.k].price*mf('yiyecek')*priceMul()):Math.round(itemValue(it)*2.6*mf(catOf(it))*priceMul());
const sellPrice=it=>Math.max(1,Math.round(itemValue(it)*mf(catOf(it))));
function moodLine(){const c=Object.keys(CATS).map(k=>[k,mf(k)]).sort((a,b)=>b[1]-a[1]),up=c[0],dn=c[c.length-1],pc=v=>Math.round(Math.abs(v-1)*100);
 return `Bu saat ${CATN[up[0]]} coşkulu <b style="color:#4fd06a">▲%${pc(up[1])}</b>, ${CATN[dn[0]]} durgun <b style="color:#e64a3c">▼%${pc(dn[1])}</b>. Fiyatlar her saat değişir.`;}
const MKT={tab:'esnaf',list:null,loading:false,err:'',listing:-1,earn:0,kasa:0};
function cleanItem(it){if(!it||!ITEMS[it.k])return null;const T=ITEMS[it.k];if(T.use)return{k:it.k,q:clamp(Math.round(+it.q||1),1,20)};
 const r=clamp(Math.round(+it.r||0),0,2),b={};for(const s of['guc','cev','day','sur','sans','kar'])if(it.b&&it.b[s])b[s]=clamp(Math.round(+it.b[s]),-3,3*r+4);
 const o={id:Date.now().toString(36)+Math.floor(rnd()*1e6).toString(36),k:it.k,r,b};if(it.sid){o.sid=+it.sid;o.id='s'+o.sid;}return o;}
// Çanta ile sunucu deposunu eşitle: başka cihazda satılan/ilana konan çıkar, hesapta bekleyen eşya gelir.
function invSync(list){if(!Array.isArray(list))return;const r=rpg(),srv=new Map(list.map(e=>[+e.id,e]));let out=0,add=0,wait=0;
 r.inv=r.inv.filter(it=>{if(!it.sid)return true;const e=srv.get(+it.sid);if(e&&!e.ilanda)return true;out++;return false;});
 for(const s in r.eq){const it=r.eq[s];if(it&&it.sid){const e=srv.get(+it.sid);if(!e||e.ilanda){delete r.eq[s];out++;}}}
 const have=new Set([...r.inv,...Object.values(r.eq)].filter(it=>it&&it.sid).map(it=>+it.sid));
 for(const e of list){if(e.ilanda||have.has(+e.id))continue;if(r.inv.length>=BAG){wait++;continue;}r.inv.push(sidItem({sid:+e.id,k:e.tur,r:e.nadirlik,b:e.bonus}));add++;}
 if(out||add){applyPerks();save();hudRpg();}
 if(add)toast('🎒 Hesabındaki '+add+' eşya çantana geldi.','good');if(wait)toast('🎒 '+wait+' hesap eşyası çanta dolu olduğu için bekliyor.','bad');}
async function bzKasa(){if(!netOn())return;try{MKT.kasa=await netKasa();bzRender();}catch(e){console.warn(e);}}
function openBazaar(tab){if(tab)MKT.tab=tab;MKT.listing=-1;showScreen('<div id="bz"></div>');bzRender();if(MKT.tab==='pazar')bzLoad();bzCollect();bzKasa();if(netOn())netEsyalarim().then(l=>{invSync(l);bzRender();}).catch(e=>console.warn(e));}
function bzRender(){const el=$('bz');if(!el)return;const r=rpg(),pm=priceMul(),kt=karmaTier(r.karma);
 const tabs=[['esnaf','ESNAF'],['sat','SAT'],['pazar','OYUNCU PAZARI']].map(([k,n])=>`<button class="btn ${k===MKT.tab?'':'dark'}" data-act="bzTab" data-t="${k}">${n}</button>`).join('');
 let h=`<h2>🛍 KAPALIÇARŞI</h2><div class="sub">Paran: <b style="color:#ffd84a">₺${state.money.toLocaleString('tr-TR')}</b> · ${moodLine()}${pm>1?`<br><span style="color:${kt.c}">İtibarın yüzünden esnaf %${Math.round((pm-1)*100)} fazla istiyor.</span>`:pm<1?`<br><span style="color:#4fd06a">Esnaf sana %${Math.round((1-pm)*100)} indirim yapıyor.</span>`:''}</div><div class="tabs">${tabs}</div>`;
 if(MKT.tab==='esnaf'){h+='<h3 style="margin:4px 0 6px;font:400 17px Impact,sans-serif;letter-spacing:1px;color:#ffd84a">SİMİTÇİ · ÇAY OCAĞI</h3>';
  for(const k of['cay','simit','lokum']){const T=ITEMS[k],p=buyPrice({k,q:1});h+=`<div class="row"><span><b>${T.n}</b> · ${T.d}</span><span><button class="btn" data-act="bzFood" data-k="${k}" data-n="1" ${state.money<p?'disabled':''}>AL ₺${p}</button> <button class="btn dark" data-act="bzFood" data-k="${k}" data-n="5" ${state.money<p*5?'disabled':''}>5 TANE ₺${p*5}</button></span></div>`;}
  const h_=hourIdx();if(!r.shop||r.shop.h!==h_)r.shop={h:h_,b:[]};const mins=60-new Date().getMinutes();
  h+=`<h3 style="margin:14px 0 6px;font:400 17px Impact,sans-serif;letter-spacing:1px;color:#ffd84a">BU SAATİN MALLARI <span style="font:700 12px 'Trebuchet MS',sans-serif;color:#8b96a0;letter-spacing:0">${mins} dk sonra yenilenir</span></h3><div class="bag" style="max-height:none">`;
  shopStock().forEach((it,i)=>{const p=buyPrice(it),sold=r.shop.b.includes(i);h+=itemCard(it,sold?'<button disabled>SATILDI</button>':`<button class="y" data-act="bzGear" data-i="${i}" ${state.money<p?'disabled':''}>AL ₺${p.toLocaleString('tr-TR')}</button>`);});
  h+='</div>';}
 else if(MKT.tab==='sat'){const items=r.inv.map((it,i)=>[it,i]);
  h+=`<div class="sub">Esnaf hemen alır. ${netOn()?'<b>Hesap eşyaları</b> (girişliyken çeteden ve bosstan düşenler) satılınca para <b>kasaya</b> gider ve yalnız onlar <b>pazara konur</b>. Esnaftan alınan ya da çevrimdışı düşen eşya <b>bağlıdır</b>: satılınca para cebe gelir.':'Oyuncu pazarı için başlık ekranından Google ile giriş yap.'} Kuşandığın eşyayı satmak için önce çıkar (I).</div>`;
  if(!items.length)h+='<p>Çantan boş.</p>';
  h+='<div class="bag" style="max-height:52vh">'+items.map(([it,i])=>{const p=sellPrice(it);
   if(MKT.listing===i)return itemCard(it,`<label style="flex-basis:100%;font-size:11px;color:#aab" for="bzprice">Fiyat (₺)</label><input id="bzprice" type="number" min="1" max="1000000" value="${Math.round(p*2)}" style="width:100%;box-sizing:border-box;font:600 15px 'Trebuchet MS',sans-serif;padding:6px;border-radius:3px;border:2px solid #ffd84a;background:#0d1418;color:#fff"><button class="y" data-act="bzListGo" data-i="${i}">KOY</button><button data-act="bzListCancel">VAZGEÇ</button>`);
   return itemCard(it,`<button class="y" data-act="bzSell" data-i="${i}">SAT ₺${p}${it.sid?' · kasaya':''}</button>${netOn()&&it.sid?`<button data-act="bzList" data-i="${i}">PAZARA KOY</button>`:netOn()&&!ITEMS[it.k].use?'<span style="flex-basis:100%;font-size:11px;color:#8b96a0">bağlı: pazara konamaz</span>':''}`);}).join('')+'</div>';}
 else{if(!netOn())h+='<p>Oyuncu pazarında diğer oyuncuların koyduğu eşyaları alıp kendi eşyanı satabilirsin. Bunun için başlık ekranından <b>Google ile giriş yap</b>.</p>';
  else{h+=`<div class="row"><span>🏦 <b>Kasa: ₺${MKT.kasa.toLocaleString('tr-TR')}</b><small style="display:block;color:#8b96a0;font-size:12px">Pazarda kasadaki parayla alışveriş yapılır. Kasaya para hesap eşyası satarak ve pazardaki satışlarından (%5 vergi düşülür) girer; cepten yatırılamaz.</small></span><button class="btn dark" data-act="bzKasaCek" ${MKT.kasa<1?'disabled':''} style="padding:4px 10px;font-size:12px">CEBE ÇEK</button></div>
   <div class="sub">Diğer oyuncuların eşyaları. Kendi hesap eşyanı SAT sekmesinden koyarsın; satılınca para kasana gelir. <button class="btn dark" data-act="bzLoad" style="padding:3px 10px;font-size:12px">YENİLE</button></div>`;
   if(MKT.err)h+=`<p style="color:#e64a3c">${hx(MKT.err)}</p>`;
   if(MKT.loading&&!MKT.list)h+='<p>Pazar yükleniyor…</p>';
   else if(MKT.list&&!MKT.list.length)h+='<p>Pazarda şu an ilan yok. İlk ilanı sen koy!</p>';
   else if(MKT.list)h+='<div class="bag" style="max-height:52vh">'+MKT.list.map(l=>{const it=cleanItem(l.item);if(!it)return'';const mine=l.seller===NET.user.id;
    return itemCard(it,`<span style="flex-basis:100%;font-size:11px;color:#aab">${mine?'senin ilanın':'satan: '+hx(l.seller_name)}</span>`+(mine?`<button data-act="bzWithdraw" data-id="${l.id}">GERİ ÇEK</button>`:`<button class="y" data-act="bzMBuy" data-id="${l.id}" ${MKT.kasa<l.price?'disabled':''}>AL ₺${l.price.toLocaleString('tr-TR')}</button>`));}).join('')+'</div>';}}
 h+='<div style="margin-top:12px"><button class="btn dark" data-act="close">ÇIK</button></div>';el.innerHTML=h;
 const pi=$('bzprice');if(pi){pi.focus();pi.select();}}
async function bzLoad(){if(!netOn())return;MKT.loading=true;MKT.err='';bzRender();try{MKT.list=await netMarketList();}catch(e){MKT.err='Pazar yüklenemedi: '+e.message;}MKT.loading=false;bzRender();}
async function bzCollect(){if(!netOn())return;try{const v=await netMarketCollect();if(v>0){MKT.kasa+=v;toast('📦 Pazardaki eşyaların satıldı: kasaya ₺'+v.toLocaleString('tr-TR')+' (%5 vergi düşüldü)','good');tone([523,659,784],0.3,'triangle',0.06);bzRender();}}catch(e){console.warn(e);}}
setInterval(()=>{if(netOn()&&MODE!=='title')bzCollect();},90000);
ACTS.bzTab=b=>{MKT.tab=b.dataset.t;MKT.listing=-1;bzRender();if(MKT.tab==='pazar')bzLoad();};
ACTS.bzLoad=()=>bzLoad();
ACTS.bzFood=b=>{const k=b.dataset.k,n=+b.dataset.n,p=buyPrice({k,q:1})*n;if(state.money<p)return;if(!addItem({k,q:n}))return;money(-p,n+' '+ITEMS[k].n);bzRender();};
ACTS.bzGear=b=>{const r=rpg(),i=+b.dataset.i,it=shopStock()[i];if(!r.shop||r.shop.h!==hourIdx())r.shop={h:hourIdx(),b:[]};if(r.shop.b.includes(i))return;const p=buyPrice(it);if(state.money<p)return;
 it.id=Date.now().toString(36)+Math.floor(rnd()*1e6).toString(36);if(!addItem(it))return;r.shop.b.push(i);money(-p,itemName(it)+' alındı');tone([523,784],0.25,'triangle',0.06);bzRender();};
ACTS.bzSell=async b=>{const r=rpg(),i=+b.dataset.i,it=r.inv[i];if(!it)return;const p=sellPrice(it);
 if(it.sid){if(!netOn()){toast('Hesap eşyasını satmak için giriş yap.','bad');return;}if(it.r>0&&!confirm(RAR[it.r].n+' '+itemName(it)+' esnafa satılsın mı? Para kasaya gider.'))return;b.disabled=true;
  try{const res=await netEsnafaSat(it.sid);if(res&&res.ok){const j=r.inv.indexOf(it);if(j>=0)r.inv.splice(j,1);MKT.kasa=+res.bakiye;save();toast('🏦 '+itemName(it)+' satıldı: kasaya ₺'+res.tutar,'good');dqAdd('sell');}
   else{toast('Satılamadı: '+(res?res.hata:'?'),'bad');netEsyalarim().then(invSync).catch(()=>{});}}catch(e){toast('Satılamadı: '+e.message,'bad');}bzRender();return;}
 if(ITEMS[it.k].use){if(--it.q<=0)r.inv.splice(i,1);}else{if(it.r>0&&!confirm(RAR[it.r].n+' '+itemName(it)+' esnafa ₺'+p+'\'ye satılsın mı?'))return;r.inv.splice(i,1);}
 money(p,itemName(it)+' satıldı');dqAdd('sell');bzRender();};
ACTS.bzList=b=>{MKT.listing=+b.dataset.i;bzRender();};
ACTS.bzKasaCek=async b=>{const m=Math.min(MKT.kasa,1000000);if(m<1)return;b.disabled=true;
 try{const res=await netKasadanCek(m);if(res&&res.ok){MKT.kasa=+res.bakiye;money(res.miktar,'Kasadan cebe');}else toast('Çekilemedi: '+(res?res.hata:'?'),'bad');}catch(e){toast('Çekilemedi: '+e.message,'bad');}bzKasa();};
ACTS.bzListCancel=()=>{MKT.listing=-1;bzRender();};
ACTS.bzListGo=async b=>{const r=rpg(),i=+b.dataset.i,it=r.inv[i],pr=Math.round(+($('bzprice')||{}).value);
 if(!it||!it.sid)return;if(!(pr>=1&&pr<=1000000)){toast('Fiyat 1 ile 1.000.000 arasında olmalı.','bad');return;}b.disabled=true;
 try{const res=await netMarketPut(it.sid,pr);
  if(res&&res.ok){const j=r.inv.indexOf(it);if(j>=0)r.inv.splice(j,1);save();MKT.listing=-1;toast('📦 '+itemName(it)+' pazarda: ₺'+pr.toLocaleString('tr-TR'),'good');MKT.list=null;}
  else toast('İlan verilemedi: '+(res?res.hata:'?'),'bad');}
 catch(e){toast('İlan verilemedi: '+e.message,'bad');}bzRender();};
ACTS.bzMBuy=async b=>{const id=+b.dataset.id,l=MKT.list&&MKT.list.find(x=>x.id===id);if(!l)return;if(MKT.kasa<l.price){toast('Kasada yeterli para yok.','bad');return;}
 if(bagCount()>=BAG){toast('Çanta dolu.','bad');return;}b.disabled=true;
 try{const res=await netMarketBuy(id);if(!res||!res.ok){toast('Satın alınamadı: '+(res?res.hata:'?'),'bad');bzKasa();}
  else{MKT.kasa-=res.price;const it=cleanItem(res.item);if(it){addItem(it);toast('🛍 '+itemName(it)+' oyuncudan alındı: kasadan ₺'+res.price.toLocaleString('tr-TR'),'good');}tone([523,784],0.25,'triangle',0.06);}}
 catch(e){toast('Satın alınamadı: '+e.message,'bad');}MKT.list=MKT.list.filter(x=>x.id!==id);bzRender();};
ACTS.bzWithdraw=async b=>{const id=+b.dataset.id;b.disabled=true;
 try{const res=await netMarketWithdraw(id);if(res&&res.ok){if(res.esya)addItem(sidItem(res.esya));toast('İlan geri çekildi, eşya çantanda.','good');}else toast('Geri çekilemedi: '+(res?res.hata:'?'),'bad');}
 catch(e){toast('Geri çekilemedi: '+e.message,'bad');}MKT.list=(MKT.list||[]).filter(x=>x.id!==id);bzRender();bzCollect();};
addEventListener('keydown',e=>{if(e.target&&e.target.id==='bzprice'){e.stopPropagation();if(e.key==='Enter'){const b=scrEl.querySelector('[data-act="bzListGo"]');if(b)b.click();}if(e.key==='Escape')ACTS.bzListCancel();}},true);
function bazaarTick(){const c=PLACES.carsi;if(c.x==null)return;const d=Math.hypot(c.x-player.x,c.y-player.y);
 if(!player.car&&!player.hidden&&!player.anim&&d<3&&!c.inside&&MODE==='world'){c.inside=true;openBazaar();}if(d>5)c.inside=false;}

// =============================================================== dünya bossu: Karaköy'de, her yarım saatin ilk 10 dakikası
// Çevrimiçiyken tüm oyuncular aynı can havuzunu (6000) eritir; çevrimdışı tek başına 1500'lük havuz.
const BOSS={n:'Demir Yumruk Sadi',at:[41.02215,28.97445],place:'Karaköy Meydanı',lvl:12,slot:-1,hp:0,max:0,killer:null,doneSlot:-1,ped:null,pos:null,dmg:0,warned:-1};
const bossSlot=()=>Math.floor(Date.now()/1800000),bossSec=()=>Date.now()/1000-bossSlot()*1800;
const bossActive=()=>bossSec()<600&&BOSS.hp>0;
function bossReset(s){BOSS.slot=s;BOSS.max=netOn()?6000:1500;BOSS.hp=BOSS.max;BOSS.killer=null;BOSS.dmg=0;}
function bossRow(row){if(!row)return;const s=bossSlot();if(row.slot!==s){if(BOSS.slot!==s)bossReset(s);return;}
 if(BOSS.slot!==s)bossReset(s);BOSS.max=row.max_hp||6000;BOSS.hp=row.hp;if(row.killed_at&&BOSS.doneSlot!==s)bossKilled(row.killer,true);}
function bossTick(){const s=bossSlot();if(BOSS.slot!==s)bossReset(s);if(!BOSS.pos){const[x,y]=P(...BOSS.at);BOSS.pos=freeSpot(x,y,0.6);}
 const on=bossActive(),p=BOSS.ped;
 if(on&&(!p||!peds.includes(p))){const q=mkPed(BOSS.pos[0],BOSS.pos[1],[28,28,32]);q.hair=[200,200,200];q.keep=1;q.v=0;q.gang={boss:1,wb:1,n:BOSS.n,lvl:BOSS.lvl,tier:3,kick:1,d:'Karaköy'};BOSS.ped=q;}
 if(!on&&p){const i=peds.indexOf(p);if(i>=0)peds.splice(i,1);BOSS.ped=null;}
 if(BOSS.ped&&!(BOSS.ped.down>0))BOSS.ped.a=Math.atan2(player.y-BOSS.ped.y,player.x-BOSS.ped.x);
 const sec=bossSec(),pre=1800-sec;if(pre<300&&BOSS.warned!==s+1&&MODE==='world'){BOSS.warned=s+1;toast('☠ 5 dakika sonra '+BOSS.n+' '+BOSS.place+'\'nda! Üst ortadaki çubuğa tıklayıp yol al.','bad');}
 if(sec<2&&BOSS.warned!==s&&MODE==='world'){BOSS.warned=s;toast('☠ '+BOSS.n+' '+BOSS.place+'\'nda belirdi! '+(netOn()?'Bütün şehir ona karşı.':'Yaklaş, F ile dövüş.'),'bad');tone([220,165,110],0.6,'sawtooth',0.05);}
 bossBar();}
function bossFightEnd(F,win,p){const dmg=Math.max(0,Math.round(F.en.hpMax-F.en.hp));p.down=win?6:0;p.angry=0;if(!dmg)return;
 gainXp(dmg/4,'boss');dqAdd('boss',dmg);BOSS.dmg+=dmg;const s=bossSlot();
 if(netOn()&&window.netBossHit){netBossHit(dmg).then(res=>{if(!res)return;if(res.slot===s){BOSS.hp=res.hp;BOSS.max=res.max;if(res.hp<=0&&BOSS.doneSlot!==s)bossKilled(res.killer,true);}}).catch(e=>console.warn(e));}
 else{BOSS.hp=Math.max(0,BOSS.hp-dmg);if(BOSS.hp<=0&&BOSS.doneSlot!==s)bossKilled('sen',false);}
 toast('☠ '+BOSS.n+'\'ya '+dmg+' hasar verdin.'+(BOSS.hp>0?' Kalan: '+Math.max(0,BOSS.hp-(netOn()?dmg:0))+'. Tekrar F!':''),'good');}
function bossKilled(killer,online){const s=bossSlot();BOSS.doneSlot=s;BOSS.hp=0;BOSS.killer=killer;
 toast('🏆 '+BOSS.n+' yenildi! Son darbe: '+(killer||'?'),'good');tone([523,659,784,1046],0.6,'triangle',0.07);
 if(online){if(window.netBossClaim)netBossClaim().then(bossPay).catch(e=>console.warn(e));}
 else if(BOSS.dmg>0)bossPay([{dmg:BOSS.dmg,para:Math.min(3000,Math.round(BOSS.dmg*1.5))}]);}
function bossPay(list){for(const x of list||[]){if(!x.para)continue;money(x.para,'Boss ödülü ('+x.dmg+' hasar katkısı)');gainXp(100,'boss yenildi');if(x.esya)giveItem(sidItem(x.esya),'boss ödülü');else if(!netOn())rollDrop({tier:3,boss:true,wb:1});}}
(function(){const st=document.createElement('style');st.textContent=`
#boss{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:3;width:min(380px,calc(100% - 460px));min-width:250px;background:rgba(10,14,18,.86);border:2px solid #e64a3c;border-radius:6px;padding:5px 10px 7px;cursor:pointer;display:none;font:700 12px "Trebuchet MS",sans-serif;color:#f4efe4;text-align:left}
#boss:hover{background:rgba(40,20,20,.92)}#boss:focus-visible{outline:3px solid #ffd84a}
#boss .bh{display:flex;justify-content:space-between;gap:8px;align-items:baseline}#boss b{font:400 15px Impact,"Arial Black",sans-serif;letter-spacing:1.5px;color:#e64a3c}
#boss .hb{height:9px;background:#3a0d0d;border-radius:3px;overflow:hidden;margin-top:4px}#boss .hb i{display:block;height:100%;background:linear-gradient(90deg,#e64a3c,#ff8c1e);transition:width .4s}
#boss small{color:#aab3bb;font-size:11px}
body.fight #boss,body.cine #boss{display:none!important}body.touch #boss{top:auto;bottom:110px;width:calc(100% - 180px)}
#screen.on~#boss{display:none!important}
@media(max-width:760px){#boss{top:auto;bottom:120px;width:calc(100% - 24px);min-width:0}}
`;document.head.appendChild(st);const d=document.createElement('button');d.id='boss';d.type='button';document.body.appendChild(d);
 d.addEventListener('click',()=>{if(MODE!=='world'||!BOSS.pos)return;state.wp=[BOSS.pos[0],BOSS.pos[1]];state.wpName=BOSS.place;toast('📍 '+BOSS.place+' işaretlendi.','good');});})();
function bossBar(){const el=$('boss');if(!el)return;const sec=bossSec(),on=sec<600,pre=1800-sec;let show=false,h='';
 const mm=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
 if(on&&BOSS.hp>0){show=true;h=`<span class="bh"><b>☠ ${BOSS.n.toLocaleUpperCase('tr-TR')}</b><small>${mm(600-sec)} kaldı · 📍 ${BOSS.place}</small></span><div class="hb"><i style="width:${Math.round(BOSS.hp/BOSS.max*100)}%"></i></div><small>${BOSS.hp.toLocaleString('tr-TR')} / ${BOSS.max.toLocaleString('tr-TR')} can · ${netOn()?'tüm oyuncular ortak':'çevrimdışı: tek başına'}${BOSS.dmg?' · senin hasarın '+BOSS.dmg:''}</small>`;}
 else if(on&&BOSS.doneSlot===bossSlot()&&sec<600){show=true;h=`<span class="bh"><b style="color:#4fd06a">🏆 ${BOSS.n.toLocaleUpperCase('tr-TR')} YENİLDİ</b><small>son darbe: ${hx(BOSS.killer||'?')}</small></span><small>Sonraki boss ${mm(1800-sec)} sonra.</small>`;}
 else if(pre<300){show=true;h=`<span class="bh"><b>☠ ${BOSS.n.toLocaleUpperCase('tr-TR')}</b><small>${mm(pre)} sonra</small></span><small>📍 ${BOSS.place} · tıkla, yol göstereyim</small>`;}
 el.style.display=show&&MODE==='world'?'block':'none';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h;el.setAttribute('aria-label',el.textContent);}}
HOOK.mini.push((P2,s)=>{if(!BOSS.ped||!bossActive())return;const[x,y]=P2(BOSS.ped.x,BOSS.ped.y);mg2.fillStyle='#e64a3c';mg2.strokeStyle='#fff';mg2.lineWidth=1.5;mg2.beginPath();mg2.arc(clamp(x,7,s-7),clamp(y,7,s-7),5+Math.sin(T*6),0,TAU);mg2.fill();mg2.stroke();});

// =============================================================== günlük görev panosu (her gün herkes için aynı üç görev)
const DQ=[
 {k:'gang',n:'Riskli semtlerde {n} çete üyesi yen',need:[4,6],xp:90,m:250},
 {k:'gangT',n:'Orta ya da yüksek riskli semtte {n} çete üyesi yen',need:[2,3],xp:120,m:350},
 {k:'taxi',n:'{n} taksi seferi tamamla',need:[2,4],xp:80,m:200},
 {k:'kurye',n:'{n} kurye paketi teslim et',need:[3,5],xp:80,m:200},
 {k:'earn',n:'₺{n} kazan',need:[12,25],mul:100,xp:70,m:150},
 {k:'boss',n:'Dünya bossuna {n} hasar ver',need:[2,4],mul:100,xp:150,m:400},
 {k:'sell',n:'Kapalıçarşı\'da {n} eşya sat',need:[1,3],xp:60,m:120},
 {k:'fw',n:'{n} dövüş kazan',need:[3,5],xp:80,m:180},
 {k:'npc',n:'{n} sarı ! görevini bitir',need:[1,2],xp:100,m:250},
 {k:'heal',n:'Çay, simit ya da lokumla {n} kez can doldur',need:[2,3],xp:40,m:80}];
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function daily(){const r=rpg(),k=dayKey();if(r.daily&&r.daily.d===k)return r.daily;let h=0;for(const ch of k)h=(h*31+ch.charCodeAt(0))|0;const rf=srand(h),pool=DQ.slice(),q=[];
 while(q.length<3){const i=Math.floor(rf()*pool.length),D=pool.splice(i,1)[0];const n=(D.need[0]+Math.floor(rf()*(D.need[1]-D.need[0]+1)))*(D.mul||1);q.push({k:D.k,need:n,p:0,done:0});}
 r.daily={d:k,q,bonus:0};return r.daily;}
function dqText(q){const D=DQ.find(x=>x.k===q.k);return D.n.replace('{n}',q.need.toLocaleString('tr-TR'));}
function dqAdd(k,v){const dl=daily();let ch=false;for(const q of dl.q){if(q.k!==k||q.done)continue;q.p=Math.min(q.need,q.p+(v||1));ch=true;
  if(q.p>=q.need){q.done=1;const D=DQ.find(x=>x.k===q.k);toast('📋 Günlük görev tamam: '+dqText(q)+' · +₺'+D.m+' +'+D.xp+' XP','good');tone([660,880,1100],0.35,'triangle',0.06);setTimeout(()=>{money(D.m,'Günlük görev');gainXp(D.xp,'günlük');},50);}}
 if(ch&&!dl.bonus&&dl.q.every(q=>q.done)){dl.bonus=1;setTimeout(()=>{const it=makeItem(pick(GEAR),rnd()<0.2?2:1);if(addItem(it))toast('🎁 Üç günlük görevin hepsi bitti! Ödül: '+RAR[it.r].n+' '+itemName(it)+' ('+bonusTxt(it.b)+')','moto');},400);}
 if(ch)save();}
HOOK.tabs.push(['gunluk','GÜNLÜK']);
HOOK.tab.gunluk=()=>{const dl=daily(),now=new Date(),end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1),left=Math.round((end-now)/60000);
 let h=`<div class="sub">Bugünün görevleri bütün oyuncular için aynı. Yenilenmeye ${Math.floor(left/60)} sa ${left%60} dk. Üçü de bitince nadir ya da efsane eşya.</div>`;
 for(const q of dl.q){const D=DQ.find(x=>x.k===q.k),pc=Math.round(q.p/q.need*100);
  h+=`<div class="row" style="display:block"><div style="display:flex;justify-content:space-between;gap:10px"><span>${q.done?'✅':'📋'} <b>${dqText(q)}</b></span><span style="color:#ffd84a;white-space:nowrap">₺${D.m} · ${D.xp} XP</span></div>
  <div class="xpbar" style="margin:6px 0 2px"><i style="width:${pc}%;background:${q.done?'#4fd06a':'#7fd4ff'}"></i></div><small style="color:#8b96a0">${q.p.toLocaleString('tr-TR')} / ${q.need.toLocaleString('tr-TR')}</small></div>`;}
 h+=`<div class="row"><span>🎁 Üçü birden</span><span>${dl.bonus?'<b style="color:#4fd06a">alındı</b>':dl.q.filter(q=>q.done).length+' / 3'}</span></div>`;
 h+=`<div class="sub" style="margin-top:10px">☠ Dünya bossu her yarım saatin ilk 10 dakikasında ${BOSS.place}'nda. 🛍 Kapalıçarşı'da esnaf ve oyuncu pazarı var (haritada ÇARŞI).</div>`;
 return h;};

let mm4T=0;HOOK.tick.push(dt=>{if(MODE!=='world')return;bazaarTick();mm4T-=dt;if(mm4T<0){mm4T=0.5;bossTick();}});

// =============================================================== semt hâkimiyeti: reis, ele geçirme, haraç, baskın
// Riskli bir semtte yeterince çete üyesi yenince 👑 reis çıkar; reisi yenen semti alır. Semtin sahibiysen oranın çetesi
// sana saldırmaz ve haraç gelir; ama çete ara sıra baskın yapar, saldırganları yenmezsen semti kaybedersin.
// Çevrimiçiyken sahiplik sunucudadır (districts tablosu, semt_al / semt_gelir / semt_birak); çevrimdışı kayıtta (rpg.own).
const REISN=[0,4,5,6],MAXSEMT=3;
const DIST={}; // çevrimiçi: semt adı → {owner, owner_name, captured_at}
const SEMT={reis:null,raid:null,raidT:R(300,600),gelirT:45,aggro:0};
const ownRaw=()=>{const r=rpg();return r.own||(r.own={});};
const leadRaw=()=>{const r=rpg();return r.lead||(r.lead={});};
const meId=()=>netOn()?NET.user.id:null;
function mineD(n){return netOn()?!!(DIST[n]&&DIST[n].owner===meId()):!!ownRaw()[n];}
function myDistricts(){return netOn()?Object.keys(DIST).filter(k=>DIST[k].owner===meId()):Object.keys(ownRaw());}
function districtSafe(n){return mineD(n)&&!(SEMT.raid&&SEMT.raid.d===n);}
function districtOwner(n){if(mineD(n))return'sen';const d=DIST[n];return netOn()&&d&&d.owner?d.owner_name:null;}
function districtRows(rows){const me=meId();
 for(const row of rows){const old=DIST[row.id];DIST[row.id]=row;
  if(me&&old&&old.owner===me&&row.owner!==me){if(row.owner)toast('⚠ '+row.owner_name+', '+row.id+' semtini senden aldı!','bad');if(SEMT.raid&&SEMT.raid.d===row.id)raidEnd(false,true);}}
 semtHud();}
const harac=()=>{const k=karmaTier(rpg().karma).k;return k==='sevilen'?3:k==='azili'?1:2;};
const distAt=n=>DISTRICTS.find(d=>d.n===n);
function spotNear(n,a,b){for(let k=0;k<14;k++){const an=rnd()*TAU,d=R(a,b),x=player.x+Math.cos(an)*d,y=player.y+Math.sin(an)*d,m=mb(x,y);
  if(!(m&1)||(m&2))continue;if(n){const z=zoneAt(x,y);if(!z||z.n!==n)continue;}const q=pushCircle(x,y,0.4);if(q[0]||q[1])continue;return[x,y];}return null;}
function semtPed(n,lvl,extra){const s=spotNear(n,14,30)||spotNear(n,6,14);if(!s)return null;const G=gangOf(n),t=Math.max(1,baseTier(n));
 const p=mkPed(s[0],s[1],G.col.slice());p.hair=pick([[20,20,20],[40,30,20],[25,25,30]]);p.v=R(1,1.3);
 p.gang=Object.assign({d:n,n:G.n,lvl,tier:t,kick:1},extra);p.angry=30;p.a=Math.atan2(player.y-p.y,player.x-p.x);return p;}

// ---- reis
function gangDefeated(p){const G=p.gang,d=G.d;
 if(G.raid){raidHit(p);return;}
 if(G.boss&&!G.wb){if(SEMT.reis&&SEMT.reis.p===p)captureD(d,p);return;}
 if(mineD(d)||SEMT.reis)return;
 const L=leadRaw(),need=REISN[baseTier(d)]||5;L[d]=(L[d]||0)+1;
 if(L[d]>=need){L[d]=0;spawnReis(d);}
 else if(L[d]===need-1)toast('👑 '+gangOf(d).n+' sinirlendi: bir üye daha yenersen reis ortaya çıkar.','bad');}
function spawnReis(d){const t=Math.max(1,baseTier(d)),G=gangOf(d);
 const p=semtPed(d,GLV[t][1]+2,{boss:1,n:G.n+' Reisi'});if(!p){leadRaw()[d]=(REISN[t]||5)-1;return;}
 p.col=G.col.map(v=>Math.min(255,v+40));p.hair=[180,180,180];
 SEMT.reis={p,d,t0:Date.now()};
 const own=districtOwner(d);
 toast('👑 '+G.n+' Reisi ortaya çıktı! Yenersen '+d+(own?' ('+own+'\'dan)':'')+' senin olur.','moto');tone([196,247,294],0.5,'sawtooth',0.05);
 if(netOn())netReis(d).then(r=>{if(r&&!r.ok)toast('Reis: '+r.hata,'bad');}).catch(e=>console.warn(e));}
function captureD(d,p){const s=SEMT.reis;SEMT.reis=null;
 const done=()=>{karmaAdd(3);gainXp(150,'semt');SEMT.raidT=Math.max(SEMT.raidT,R(300,600));
  toast('🏴 '+d+' artık senin! Oranın çetesi sana dokunmaz, dakikada ₺'+harac()+' haraç gelir. Çete geri almak için baskın yapabilir.','good');
  tone([392,523,659,784],0.6,'triangle',0.07);MM.tier=-2;semtHud();save();};
 if(myDistricts().length>=MAXSEMT){toast('Aynı anda en çok '+MAXSEMT+' semtin olabilir. SEMTLER sekmesinden birini bırak.','bad');return;}
 if(!netOn()){ownRaw()[d]={t:Date.now(),inc:Date.now()};done();return;}
 const wait=Math.max(0,22000-(Date.now()-(s?s.t0:0)));
 setTimeout(()=>netSemtAl(d).then(r=>{if(r&&r.ok){DIST[d]=Object.assign(DIST[d]||{id:d},{owner:meId(),owner_name:NET.prof.name,captured_at:new Date().toISOString()});done();}
  else toast(d+' alınamadı: '+(r?r.hata:'sunucuya ulaşılamadı'),'bad');}).catch(e=>toast(d+' alınamadı: '+e.message,'bad')),wait);}
function releaseD(d,why){if(netOn()){netSemtBirak(d).catch(e=>console.warn(e));if(DIST[d])Object.assign(DIST[d],{owner:null,owner_name:null});}else delete ownRaw()[d];
 if(SEMT.raid&&SEMT.raid.d===d)raidEnd(false,true);MM.tier=-2;semtHud();save();if(why)toast(why,'bad');}

// ---- baskın
function raidStart(){const own=myDistricts();if(!own.length)return;const d=pick(own),t=Math.max(1,baseTier(d));
 SEMT.raid={d,t:180,need:t+1,beat:0,peds:[],sp:0};
 toast('⚔ '+gangOf(d).n+' '+d+'\'yı geri almak için baskın yapıyor! 3 dakika içinde git, '+(t+1)+' saldırganı yen. Sağ üstteki çipe tıkla, yol göstereyim.','bad');
 tone([220,196,165],0.5,'sawtooth',0.06);MM.tier=-2;semtHud();}
function raidHit(p){const R_=SEMT.raid;if(!R_||p.gang.d!==R_.d)return;R_.beat++;
 if(R_.beat>=R_.need)raidEnd(true);else toast('⚔ Saldırgan yenildi: '+R_.beat+' / '+R_.need,'good');semtHud();}
function raidEnd(win,silent){const R_=SEMT.raid;if(!R_)return;SEMT.raid=null;SEMT.raidT=R(420,900);
 for(const p of R_.peds){const i=peds.indexOf(p);if(i>=0&&!(p.down>0))peds.splice(i,1);}
 if(win){gainXp(80,'semt savundun');karmaAdd(2);money(Math.round(R(150,300)*(1+0.3*(baseTier(R_.d)-1))),R_.d+' savunuldu');toast('🛡 '+R_.d+' savunuldu! Çete bir süre ses çıkarmaz.','good');}
 else if(!silent)releaseD(R_.d,'🏳 Baskına yetişemedin: '+R_.d+' artık '+gangOf(R_.d).n+'\'nın.');
 MM.tier=-2;semtHud();}
function raidTick(dt){const R_=SEMT.raid;
 if(!R_){if(myDistricts().length){SEMT.raidT-=dt*(karmaTier(rpg().karma).k==='azili'?1.6:1);if(SEMT.raidT<=0)raidStart();}return;}
 R_.t-=dt;if(R_.t<=0){raidEnd(false);return;}
 R_.peds=R_.peds.filter(p=>peds.includes(p)&&!p.gang.beat);R_.sp-=dt;
 if(MM.zone&&MM.zone.n===R_.d&&R_.sp<=0&&R_.peds.length<Math.min(2,R_.need-R_.beat)){const t=Math.max(1,baseTier(R_.d)),p=semtPed(R_.d,GLV[t][1]+1,{raid:1,kick:rnd()<0.5?1:0});if(p){R_.peds.push(p);R_.sp=4;}}}
// reis ve saldırganlar oyuncuyu kovalar (45 m içinde); kavgadan sonra kısa bir nefes payı
function chaseTick(){if(MM.grace>0||player.car||player.hidden)return;const list=SEMT.raid?SEMT.raid.peds.slice():[];if(SEMT.reis)list.push(SEMT.reis.p);
 for(const p of list){if(p.down>0||p.gang.beat)continue;const d=Math.hypot(p.x-player.x,p.y-player.y);if(d>=45){p._ld=null;continue;}p.angry=Math.max(p.angry||0,4);
  // düz çizgide engele takıldıysa: yakınsa üstüne atılır, uzaksa yana adım atar
  p._st=p._ld!=null&&p._ld-d<0.3?(p._st||0)+1:0;p._ld=d;
  if(p._st>=3){p._st=0;if(d<4.5&&!fightIntro&&MODE==='world'&&!player.anim){p.angry=0;p._ld=null;startFight({ped:p});return;}
   const sp=spotNear(null,8,16);if(sp){p.x=sp[0];p.y=sp[1];p._ld=null;}}}
 const s=SEMT.reis;if(s&&!peds.includes(s.p)){SEMT.reis=null;leadRaw()[s.d]=(REISN[Math.max(1,baseTier(s.d))]||5)-1;toast('👑 '+s.d+' reisi gözden kayboldu. Bir üye daha yen, yine çıkar.','bad');}}

// ---- haraç
async function gelirTick(){const own=myDistricts();if(!own.length)return;let v=0;
 if(netOn()){try{v=await netSemtGelir();}catch(e){console.warn(e);return;}}
 else{const now=Date.now(),O=ownRaw(),h=harac();for(const d of own){const m=Math.min(480,Math.floor((now-(O[d].inc||now))/60000));if(m>=1){v+=m*h;O[d].inc=Math.max(O[d].inc+m*60000,now-480*60000);}}}
 if(v>0)money(v,'Semt haracı ('+own.length+' semt)');}

// ---- arayüz
(function(){const st=document.createElement('style');st.textContent=`
#hSemt{display:none;cursor:pointer;border:2px solid #e64a3c;color:#fff}#hSemt.on{display:block}#hSemt:focus-visible{outline:3px solid #ffd84a}
#hSemt b{color:#ff8c1e}.semtrow{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid #2c3740}
.semtrow small{display:block;color:#8b96a0;font:600 12px "Trebuchet MS",sans-serif}.semtbar{height:7px;background:#2c3740;border-radius:3px;overflow:hidden;width:110px;flex:none}.semtbar i{display:block;height:100%;background:#ff8c1e}
`;document.head.appendChild(st);const c=document.createElement('button');c.type='button';c.className='chip';c.id='hSemt';$('hud').appendChild(c);
 c.addEventListener('click',()=>{const R_=SEMT.raid,d=R_&&distAt(R_.d);if(!d||MODE!=='world')return;state.wp=[d.x,d.y];state.wpName=R_.d;toast('📍 '+R_.d+' işaretlendi.','good');});})();
function semtHud(){const c=$('hSemt');if(!c)return;const R_=SEMT.raid;c.classList.toggle('on',!!R_);if(!R_)return;
 const m=Math.max(0,Math.ceil(R_.t)),t=`⚔ <b>${R_.d.toLocaleUpperCase('tr-TR')}</b> ${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} · ${R_.beat}/${R_.need}`;
 if(c.dataset.h!==t){c.dataset.h=t;c.innerHTML=t;c.setAttribute('aria-label',R_.d+' baskını: '+m+' saniye kaldı, '+R_.beat+' / '+R_.need+' saldırgan yenildi. Yol göstermek için tıkla.');}}
HOOK.mini.push((P2,s)=>{const me=meId();for(const d of DISTRICTS){const mine=mineD(d.n),o=DIST[d.n];if(!mine&&!(netOn()&&o&&o.owner))continue;
  const[x,y]=P2(d.x,d.y);if(x<-6||y<-6||x>s+6||y>s+6)continue;const raid=SEMT.raid&&SEMT.raid.d===d.n;
  mg2.fillStyle=raid?(Math.sin(T*8)>0?'#e64a3c':'#ffd84a'):mine?'#4fd06a':'#7fd4ff';mg2.strokeStyle='#000';mg2.lineWidth=1;
  mg2.beginPath();mg2.moveTo(x,y+5);mg2.lineTo(x,y-6);mg2.lineTo(x+7,y-3.5);mg2.lineTo(x,y-1);mg2.closePath();mg2.fill();mg2.stroke();}});
HOOK.tabs.push(['semtler','SEMTLER']);
HOOK.tab.semtler=()=>{const own=myDistricts(),L=leadRaw(),me=meId();
 let h=`<div class="sub">Riskli bir semtte çete üyelerini yen; sayı dolunca <b style="color:#ffd84a">👑 reis</b> çıkar. Reisi yenersen semt senin: oranın çetesi sana saldırmaz, dakikada <b>₺${harac()}</b> haraç gelir (itibarın "sevilen"se ₺3, "azılı"ysa ₺1; en çok 8 saatlik birikim). Çete ara sıra baskın yapar: 3 dakikada saldırganları yenmezsen semti kaybedersin. Aynı anda en çok ${MAXSEMT} semt.${netOn()?' Başka oyuncunun semtini de reisini yenerek alabilirsin; yeni alınan semt 10 dakika korumadadır.':''}</div>`;
 h+=`<h3>SENİN SEMTLERİN <span style="color:#8b96a0;font:700 13px 'Trebuchet MS',sans-serif">${own.length} / ${MAXSEMT}</span></h3>`;
 if(!own.length)h+='<div class="sub">Henüz semtin yok. Fener, Balat ya da Kumkapı gibi riskli bir semtte çete üyelerini yenerek başla.</div>';
 for(const d of own){const raid=SEMT.raid&&SEMT.raid.d===d;h+=`<div class="semtrow"><span><b>🏴 ${hx(d)}</b><small>${RISK[baseTier(d)].n.toLocaleLowerCase('tr-TR')} · ${gangOf(d).n}${raid?' · <span style="color:#e64a3c">BASKIN ALTINDA</span>':''}</small></span><button class="btn dark" data-act="semtBirak" data-d="${hx(d)}" style="padding:4px 10px;font-size:12px">BIRAK</button></div>`;}
 const pr=Object.keys(L).filter(d=>L[d]>0&&!mineD(d));
 if(pr.length){h+='<h3 style="margin-top:14px">REİSE KALAN</h3>';for(const d of pr){const need=REISN[Math.max(1,baseTier(d))]||5;
  h+=`<div class="semtrow"><span><b>${hx(d)}</b><small>${gangOf(d).n} · ${L[d]} / ${need} üye</small></span><span class="semtbar"><i style="width:${Math.round(L[d]/need*100)}%"></i></span></div>`;}}
 if(netOn()){const others=Object.keys(DIST).filter(k=>DIST[k].owner&&DIST[k].owner!==me);
  h+='<h3 style="margin-top:14px">DİĞER OYUNCULARIN SEMTLERİ</h3>';
  if(!others.length)h+='<div class="sub">Şu an başka oyuncunun semti yok.</div>';
  for(const d of others)h+=`<div class="semtrow"><span><b>${hx(d)}</b><small>${RISK[baseTier(d)].n.toLocaleLowerCase('tr-TR')}</small></span><span style="color:#7fd4ff">${hx(DIST[d].owner_name||'?')}</span></div>`;}
 return h;};
ACTS.semtBirak=b=>{const d=b.dataset.d;if(!mineD(d))return;if(!confirm(d+' bırakılsın mı? Haraç kesilir, çete yine saldırır.'))return;releaseD(d);toast(d+' bırakıldı.');openMenu('semtler');};

let mm5T=0;HOOK.tick.push(dt=>{if(MODE!=='world')return;raidTick(dt);mm5T-=dt;if(mm5T<0){mm5T=0.5;chaseTick();semtHud();}
 SEMT.gelirT-=dt;if(SEMT.gelirT<0){SEMT.gelirT=netOn()?180:120;gelirTick();}});

// ---------------------------------------------------------------- başlangıç
rpg();applyPerks();setTimeout(hudRpg,0);
