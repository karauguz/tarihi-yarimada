'use strict';
// =============================================================== semt pazarları: gerçek haftanın gününe göre
// Her gün yarımadanın başka bir semtinde pazar kurulur (Türkiye saatiyle gün; çevrimiçi herkes aynı pazarı görür).
// Çarşamba'nın Fatih Çarşamba Pazarı gerçektir; öteki günlerin semtleri oyun için seçilmiştir.
// 8 tezgâh: manav, giyim, ayakkabıcı, tuhafiye, hırdavat, eskici, tezgâh altı (silah) ve oyuncuya kiralık boş tezgâh.
// Esnafın malı günlük tohumla belirlenir (o gün herkes için aynı), alınan mal o gün için tükenir.
// Tezgâh altından silah alınır: yakında polis varsa satıcı mal göstermez. Kiralık tezgâha balık, su, simit ve çantadaki
// eşyaları koyarsın; pazarda (tezgâhına 30 m içinde) dolaştıkça müşteriler alır. Gün bitince kalan mal sana geri döner.
// Test için ?pazargun=0..6 adres parametresi günü değiştirir. sokak.js'ten sonra yüklenir (T tuşunu o da sarar).
(()=>{
const GUNLER=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const PAZARLAR=[
 {g:0,n:'Kadırga Pazarı',la:41.00475,lo:28.97010},
 {g:1,n:'Kocamustafapaşa Pazarı',la:41.00400,lo:28.93120},
 {g:2,n:'Langa Pazarı',la:41.00680,lo:28.95320},
 {g:3,n:'Fatih Çarşamba Pazarı',la:41.02030,lo:28.94760},
 {g:4,n:'Vefa Pazarı',la:41.01470,lo:28.95860},
 {g:5,n:'Karagümrük Pazarı',la:41.02480,lo:28.93820},
 {g:6,n:'Balat Pazarı',la:41.02940,lo:28.94860}];
const trNow=()=>new Date(Date.now()+3*3600e3);
const qg=new URLSearchParams(location.search).get('pazargun');
const bugun=()=>qg!=null&&qg!==''?(+qg%7+7)%7:trNow().getUTCDay();
const gunKey=()=>(qg!=null&&qg!==''?'test'+qg+'-':'')+trNow().toISOString().slice(0,10);
const gunNo=()=>Math.floor((Date.now()+3*3600e3)/864e5);
const PZ=PAZARLAR[bugun()],KEY=gunKey();
PLACES.pazar={la:PZ.la,lo:PZ.lo,n:PZ.n+' · bugün kurulu ('+GUNLER[PZ.g]+')',short:'PAZAR',col:'#e07b39',ic:'🧺',r:10};

// pazara özgü yiyecekler (mmo.js ITEMS'e eklenir; çantada çay ve simit gibi davranır)
Object.assign(ITEMS,{elma:{n:'Elma',use:15,price:6,d:'+15 can'},peynir:{n:'Peynir Ekmek',use:35,price:18,d:'+35 can'},borek:{n:'Su Böreği',use:55,price:30,d:'+55 can'}});

const TIP={
 manav:{n:'Manav',ic:'🍎',renk:0x3f9a4a,tente:[0x3f9a4a,0xf4efe4]},
 giyim:{n:'Giyimci',ic:'🧥',renk:0x3a6fb0,tente:[0x3a6fb0,0xf4efe4],s:'ust'},
 ayak:{n:'Ayakkabıcı',ic:'👟',renk:0x8a5a35,tente:[0xb0533a,0xf4efe4],s:'ayak'},
 tuhafiye:{n:'Tuhafiye',ic:'📿',renk:0x8b4fa8,tente:[0x8b4fa8,0xffd84a],s:['aks','el']},
 hirdavat:{n:'Hırdavatçı',ic:'🔧',renk:0x6b7278,tente:[0x555c62,0xffd84a],s:'silah'},
 eskici:{n:'Eskici',ic:'♻️',renk:0x7a6a4a,tente:[0x7a6a4a,0xd9c79a]},
 alti:{n:'Tezgâh Altı',ic:'🎒',renk:0x2a2f33,tente:[0x2a2f33,0x444b52]},
 bos:{n:'Kiralık Tezgâh',ic:'🪧',renk:0x9a8a6a,tente:[0xffd84a,0xf4efe4]}};
const SIRA=['manav','giyim','ayak','tuhafiye','hirdavat','eskici','alti','bos'];
const SILAHLIK=[{k:'tabanca',n:'Tabanca (24 mermi)',ic:'🔫',f:900,al:['tabanca',24]},{k:'m16',n:'M16 (60 mermi)',ic:'🪖',f:3200,al:['m16',60]},
 {k:'bomba',n:'El bombası ×2',ic:'💣',f:500,al:['bomba',2]},{k:'rpg',n:'RPG (2 roket)',ic:'🚀',f:6000,al:['rpg',2]},{k:'zirh',n:'Kurşun geçirmez yelek (+50)',ic:'🦺',f:350,al:['zirh',50]}];
const KIRA=20,MESAFE=30;

const PS=()=>{const p=state.pazar||(state.pazar={});if(p.key!==KEY){p.key=KEY;p.alindi={};}return p;};
const M={tez:[],grup:null,esnaf:[],kalabalik:false,ici:false,musT:6,dagildi:false,ekran:null};

// ---------------------------------------------------------------- tezgâhların yeri
function kur(){const c=PLACES.pazar;if(c.x==null||M.tez.length)return;
 for(let i=0;i<SIRA.length;i++){const sira=i<4?-1:1,j=i%4,ox=(j-1.5)*3.6,oy=sira*3.4;
  let[x,y]=freeSpot(c.x+ox,c.y+oy,1.4,true);if(M.tez.some(t=>Math.hypot(t.x-x,t.y-y)<3))[x,y]=freeSpot(c.x+ox*1.6,c.y+oy*1.8,1.4,true);
  M.tez.push({i,tip:SIRA[i],x,y,a:sira<0?Math.PI/2:-Math.PI/2});}// tezgâhın önü pazarın ortasına bakar
 tezgahMesh();}
function tezgahMesh(){if(typeof R3==='undefined'||!R3||!R3.scene||M.grup||!M.tez.length)return;const G=new THREE.Group();G.name='semtPazari';
 const mat=c=>new THREE.MeshLambertMaterial({color:c});const masa=new THREE.BoxGeometry(2.4,0.9,1.1),dir=new THREE.BoxGeometry(0.08,2.3,0.08),serit=new THREE.BoxGeometry(0.47,0.07,1.7),kasa=new THREE.BoxGeometry(0.5,0.25,0.4);
 for(const t of M.tez){const T=TIP[t.tip],g=new THREE.Group();g.position.set(t.x,hAt(t.x,t.y),t.y);g.rotation.y=-t.a+Math.PI/2;
  const m=new THREE.Mesh(masa,mat(0x6e4a2c));m.position.y=0.45;g.add(m);
  for(const[dx,dz]of[[-1.15,-0.75],[1.15,-0.75],[-1.15,0.5],[1.15,0.5]]){const d=new THREE.Mesh(dir,mat(0x3a3f44));d.position.set(dx,1.15,dz);g.add(d);}
  for(let k=0;k<5;k++){const s=new THREE.Mesh(serit,mat(T.tente[k%2]));s.position.set(-0.94+k*0.47,2.32,-0.1);s.rotation.x=0.12;g.add(s);}
  if(t.tip!=='bos')for(let k=0;k<4;k++){const b=new THREE.Mesh(kasa,mat(k%2?T.renk:0xc9b48a));b.position.set(-0.8+k*0.53,1.02,0.05);g.add(b);}
  t.mesh=g;G.add(g);}
 R3.scene.add(G);M.grup=G;}
function kiraRenk(){if(!M.grup)return;const t=M.tez[SIRA.indexOf('bos')];if(!t||!t.mesh)return;const kirali=benimTezgah();
 t.mesh.children.forEach((c,k)=>{if(c.geometry&&c.geometry.parameters&&c.geometry.parameters.width===0.47)c.material.color.setHex(kirali?(k%2?0xe07b39:0xffd84a):TIP.bos.tente[k%2]);});}

// ---------------------------------------------------------------- esnaf ve kalabalık
function esnafTick(){const c=PLACES.pazar;if(!M.tez.length||M.dagildi)return;const d=Math.hypot(c.x-player.x,c.y-player.y);
 if(d<170){for(const t of M.tez){if(t.tip==='bos')continue;if(t.ped&&peds.includes(t.ped))continue;
   const bx=t.x-Math.cos(t.a)*1.2,by=t.y-Math.sin(t.a)*1.2,p=mkPed(bx,by);p.keep=true;p.v=0;p.esnaf=t.tip;p.a=t.a;p.name=TIP[t.tip].n;t.ped=p;}
  if(!M.kalabalik){M.kalabalik=true;for(let k=0;k<14;k++){const a=rnd()*TAU,r=R(2,12),x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(walk(x,y))mkPed(x,y);}}}
 else if(d>320){for(const t of M.tez)if(t.ped){const i=peds.indexOf(t.ped);if(i>=0)peds.splice(i,1);t.ped=null;}M.kalabalik=false;}
 for(const t of M.tez)if(t.ped&&!(t.ped.down>0)){t.ped.a=t.a;}}
function yakinTezgah(){if(player.car||!M.tez.length||M.dagildi)return null;let b=null,bd=3.2;for(const t of M.tez){const d=Math.hypot(t.x-player.x,t.y-player.y);if(d<bd){bd=d;b=t;}}return b;}

// ---------------------------------------------------------------- günlük mal
const fiyat=it=>{const T=ITEMS[it.k];if(T.use)return Math.max(1,Math.round(T.price*priceMul()));return Math.round(itemValue(it)*1.7*priceMul());};
function stok(tip){const T=TIP[tip],r=srand(gunNo()*131+SIRA.indexOf(tip)*17+PZ.g*7),out=[];
 if(tip==='manav'){for(const[k,q]of[['elma',8],['peynir',5],['borek',4],['simit',6],['cay',6]])out.push({id:tip+k,k,q});return out;}
 if(!T.s)return out;const ss=Array.isArray(T.s)?T.s:[T.s],ks=GEAR.filter(k=>ss.includes(ITEMS[k].s));
 for(let i=0;i<4;i++){const k=ks[Math.floor(r()*ks.length)],q=r(),ra=q<0.04?2:q<0.22?1:0,it=makeItem(k,ra,r);it.id=tip+'-'+i;out.push(it);}return out;}

// ---------------------------------------------------------------- ekranlar
const st=document.createElement('style');st.textContent=`
.pz h2{margin:0 0 2px}.pz .sub{margin-bottom:8px}
.pz-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:8px 0}
.pz-k{background:#10161b;border:1px solid #2c3740;border-left:4px solid var(--rc,#2c3740);border-radius:6px;padding:8px 10px;display:flex;flex-direction:column;gap:3px;min-height:88px}
.pz-k b{font-size:15px}.pz-k small{color:#8b96a0}.pz-k .f{color:#ffd84a;font-weight:700}
.pz-k button{margin-top:auto;min-height:32px;border:0;border-radius:4px;background:#ffd84a;color:#141b21;font:400 13px Impact,sans-serif;letter-spacing:1px;cursor:pointer}
.pz-k button.d{background:#2a333b;color:#eee}.pz-k button:disabled{background:#2a333b;color:#55606a;cursor:default}
.pz h3{font:400 16px Impact,sans-serif;letter-spacing:1px;color:#ffd84a;margin:12px 0 0}`;document.head.appendChild(st);
const kart=(rc,ic,ad,alt,f,dugme)=>`<div class="pz-k" style="--rc:${rc}"><b>${ic} ${ad}</b>${alt?`<small>${alt}</small>`:''}${f!=null?`<span class="f">₺${f.toLocaleString('tr-TR')}</span>`:''}${dugme}</div>`;
function ac(t){M.ekran=t;showScreen('<div class="pz" id="pzE"></div>');ciz();}
function ciz(){const el=document.getElementById('pzE');if(!el||!M.ekran)return;const t=M.ekran,T=TIP[t.tip],p=PS(),para=state.money;
 let h=`<h2>${T.ic} ${T.n.toUpperCase()}</h2><div class="sub">${PZ.n} · ${GUNLER[PZ.g]} · Paran: <b style="color:#ffd84a">₺${para.toLocaleString('tr-TR')}</b></div><div class="pz-l">`;
 if(t.tip==='alti'){if(copsNear(t.x,t.y,45)){h+=`</div><p>Satıcı gözüyle polisi işaret ediyor: <i>"Şimdi olmaz abi, etraf kalabalık. Polis gidince gel."</i></p>`;}
  else{for(const s of SILAHLIK){const var_=s.k!=='zirh'&&state.silah&&state.silah[s.k];h+=kart('#e64a3c',s.ic,s.n,var_?'Sende var: cephane eklenir':'Kimseye söyleme.',s.f,`<button data-act="pzSilah" data-k="${s.k}" ${para<s.f?'disabled':''}>AL</button>`);}h+='</div><div class="sub">Tezgâh altından alışveriş itibarını biraz düşürür.</div>';}}
 else if(t.tip==='eskici'){const r=rpg();const sat=r.inv.map((it,i)=>[it,i]).filter(([it])=>!it.sid&&!ITEMS[it.k].use);
  if(!sat.length)h+='</div><p>Eskici çantana bakıyor: "Satacak bir şeyin yok ki." (Kuşanılabilir eşyaları alır.)</p>';
  else{for(const[it,i]of sat){const f=Math.round(sellPrice(it)*0.9),R_=RAR[it.r];h+=kart(R_.c,'',hx(itemName(it)),R_.n+' · '+bonusTxt(it.b),f,`<button data-act="pzEskici" data-i="${i}">SAT</button>`);}h+='</div>';}}
 else if(t.tip==='bos'){h+='</div>'+tezgahHtml();}
 else{const al=p.alindi[t.tip]||{};const ls=stok(t.tip).filter(it=>it.q!=null?(al[it.id]||0)<it.q:!al[it.id]);
  if(!ls.length)h+='</div><p>"Bugünlük her şey bitti, haftaya gel!"</p>';
  else{for(const it of ls){const f=fiyat(it),T2=ITEMS[it.k];if(it.q!=null){const kal=it.q-(al[it.id]||0);h+=kart('#4fd06a','',T2.n,T2.d+' · '+kal+' tane kaldı',f,`<button data-act="pzAl" data-id="${it.id}" ${para<f?'disabled':''}>AL</button>`);}
    else{const R_=RAR[it.r];h+=kart(R_.c,'',hx(T2.n),R_.n+' · '+bonusTxt(it.b),f,`<button data-act="pzAl" data-id="${it.id}" ${para<f?'disabled':''}>AL</button>`);}}h+='</div>';}}
 h+=`<button class="btn" data-act="close">KAPAT</button>`;el.innerHTML=h;}
ACTS.pzAl=b=>{const t=M.ekran;if(!t)return;const p=PS(),it=stok(t.tip).find(x=>x.id===b.dataset.id);if(!it)return;const f=fiyat(it);if(state.money<f){toast('Paran yetmiyor.','bad');return;}
 const al=p.alindi[t.tip]||(p.alindi[t.tip]={});const ver=it.q!=null?{k:it.k,q:1}:Object.assign({},it,{id:Date.now().toString(36)+Math.floor(rnd()*1e6).toString(36)});
 if(!addItem(ver))return;money(-f,ITEMS[it.k].n+' aldın');if(it.q!=null)al[it.id]=(al[it.id]||0)+1;else al[it.id]=1;applyPerks();save();tone([440,660],0.1,'triangle',0.04);ciz();};
ACTS.pzSilah=b=>{const t=M.ekran,s=SILAHLIK.find(x=>x.k===b.dataset.k);if(!s||!t)return;if(copsNear(t.x,t.y,45)){toast('Polis yakında, satıcı vazgeçti.','bad');ciz();return;}
 if(state.money<s.f){toast('Paran yetmiyor.','bad');return;}money(-s.f,s.n+' (tezgâh altı)');window.SILAH&&SILAH.al(s.al[0],s.al[1]);if(window.karmaAdd)karmaAdd(-1);save();ciz();};
ACTS.pzEskici=b=>{const r=rpg(),i=+b.dataset.i,it=r.inv[i];if(!it||it.sid||ITEMS[it.k].use)return;const f=Math.round(sellPrice(it)*0.9);r.inv.splice(i,1);money(f,itemName(it)+' eskiciye satıldı');save();ciz();};

// ---------------------------------------------------------------- oyuncunun kiralık tezgâhı
function benimTezgah(){const p=PS();return p.tz&&p.tz.key===KEY?p.tz:null;}
function geriVer(tz){const s=window.SOKAK?SOKAK.SK():null;let n=0,para=0;
 for(const m of tz.mal){if(m.t==='esya'){if(addItem(m.it,true))n++;else{para+=Math.round(sellPrice(m.it)*0.8);}}
  else if(s){if(m.t==='balik')s.balik[m.k]=(s.balik[m.k]||0)+m.q;else s[m.t]=(s[m.t]||0)+m.q;n+=m.q;}}
 tz.mal=[];if(para)money(para,'çanta dolu: kalan mal eskiciye');return n;}
function tezgahKontrol(){const p=PS();if(p.tz&&p.tz.key!==KEY){const n=geriVer(p.tz);p.tz=null;save();if(n)toast('🧺 Dünkü pazardan kalan '+n+' mal sana geri döndü.','good');}}
const BALIKF={hamsi:4,istavrit:6,mezgit:10,lufer:25,levrek:45},BALIKN={hamsi:'Hamsi',istavrit:'İstavrit',mezgit:'Mezgit',lufer:'Lüfer',levrek:'Levrek'};
function tezgahHtml(){const tz=benimTezgah();
 if(!tz)return`<p>Boş tezgâh. Günlüğü <b style="color:#ffd84a">₺${KIRA}</b>. Kiralayınca balığını, suyunu, simidini ve çantandaki eşyaları koyarsın; sen pazarda dolaştıkça müşteriler alır. Akşam kalanı sana döner.</p><button class="btn" data-act="pzKira" ${state.money<KIRA?'disabled':''}>TEZGÂHI KİRALA (₺${KIRA})</button> `;
 let h=`<h3>TEZGÂHINDA</h3><div class="pz-l">`;
 if(!tz.mal.length)h+='<p style="grid-column:1/-1;color:#8b96a0">Tezgâh boş. Aşağıdan mal koy.</p>';
 tz.mal.forEach((m,i)=>{const ad=m.t==='esya'?itemName(m.it):m.t==='balik'?BALIKN[m.k]:m.t==='su'?'Su':'Simit';h+=kart('#e07b39','',hx(ad)+(m.q>1?' ×'+m.q:''),'tanesi',m.f,`<button class="d" data-act="pzGeri" data-i="${i}">GERİ AL</button>`);});
 h+=`</div><div class="sub">Tezgâhından ${MESAFE} m içinde kaldıkça müşteri gelir. Bugün kazandığın: <b style="color:#4fd06a">₺${tz.kazanc||0}</b></div><h3>KOYABİLECEKLERİN</h3><div class="pz-l">`;
 const s=window.SOKAK?SOKAK.SK():{balik:{},su:0,simit:0};let var_=0;
 for(const k in s.balik)if(s.balik[k]>0){var_=1;h+=kart('#2f8fc9','🐟',BALIKN[k]+' ×'+s.balik[k],'tezgâhta tanesi',Math.round(BALIKF[k]*1.3),`<button data-act="pzKoy" data-t="balik" data-k="${k}">HEPSİNİ KOY</button>`);}
 if(s.su>0){var_=1;h+=kart('#5ab4ff','💧','Su ×'+s.su,'tezgâhta tanesi',6,`<button data-act="pzKoy" data-t="su">HEPSİNİ KOY</button>`);}
 if(s.simit>0){var_=1;h+=kart('#d9a441','🥯','Simit ×'+s.simit,'tezgâhta tanesi',10,`<button data-act="pzKoy" data-t="simit">HEPSİNİ KOY</button>`);}
 rpg().inv.forEach((it,i)=>{if(it.sid)return;var_=1;const T=ITEMS[it.k],f=T.use?Math.round(T.price*1.2):Math.round(sellPrice(it)*1.6);h+=kart(T.use?'#4fd06a':RAR[it.r].c,'',hx(T.n)+(it.q>1?' ×'+it.q:''),T.use?T.d:RAR[it.r].n+' · '+bonusTxt(it.b),f,`<button data-act="pzKoy" data-t="esya" data-i="${i}">KOY</button>`);});
 if(!var_)h+='<p style="grid-column:1/-1;color:#8b96a0">Satacak malın yok. Balık tut, su ya da simit al, çantana eşya topla.</p>';
 return h+'</div>';}
ACTS.pzKira=()=>{if(benimTezgah())return;if(state.money<KIRA){toast('Kira için ₺'+KIRA+' lazım.','bad');return;}money(-KIRA,'tezgâh kirası');PS().tz={key:KEY,mal:[],kazanc:0};save();kiraRenk();ciz();};
ACTS.pzKoy=b=>{const tz=benimTezgah();if(!tz)return;const t=b.dataset.t,s=window.SOKAK?SOKAK.SK():null;
 if(t==='balik'&&s){const k=b.dataset.k,q=s.balik[k]||0;if(!q)return;s.balik[k]=0;tz.mal.push({t:'balik',k,q,f:Math.round(BALIKF[k]*1.3)});}
 else if((t==='su'||t==='simit')&&s){const q=s[t];if(!q)return;s[t]=0;tz.mal.push({t,q,f:t==='su'?6:10});}
 else if(t==='esya'){const r=rpg(),i=+b.dataset.i,it=r.inv[i];if(!it||it.sid)return;r.inv.splice(i,1);const T=ITEMS[it.k];
  if(T.use)tz.mal.push({t:'esya',it:{k:it.k,q:1},q:it.q,f:Math.round(T.price*1.2),yiyecek:1});else tz.mal.push({t:'esya',it,q:1,f:Math.round(sellPrice(it)*1.6)});}
 save();ciz();};
ACTS.pzGeri=b=>{const tz=benimTezgah();if(!tz)return;const m=tz.mal[+b.dataset.i];if(!m)return;
 if(m.yiyecek){if(!addItem({k:m.it.k,q:m.q}))return;}else if(m.t==='esya'){if(!addItem(m.it))return;}
 else{const s=SOKAK.SK();if(m.t==='balik')s.balik[m.k]=(s.balik[m.k]||0)+m.q;else s[m.t]+=m.q;}
 tz.mal.splice(+b.dataset.i,1);save();ciz();};
function musteri(dt){const tz=benimTezgah();if(!tz||!tz.mal.length||MODE!=='world')return;const t=M.tez[SIRA.indexOf('bos')];if(!t)return;
 if(Math.hypot(t.x-player.x,t.y-player.y)>MESAFE)return;M.musT-=dt;if(M.musT>0)return;M.musT=R(5,10);if(rnd()>0.65)return;
 const i=Math.floor(rnd()*tz.mal.length),m=tz.mal[i];m.q--;tz.kazanc=(tz.kazanc||0)+m.f;
 const ad=m.t==='esya'?itemName(m.it):m.t==='balik'?BALIKN[m.k]:m.t==='su'?'su':'simit';if(m.q<=0)tz.mal.splice(i,1);
 money(m.f,'🧺 tezgâhından '+ad+' satıldı');if(!tz.mal.length)toast('🧺 Tezgâhın boşaldı! Yeni mal koyabilirsin.','good');save();
 // bir alıcı tezgâha yaklaşır
 const p=peds.find(q=>!q.keep&&!q.cop&&!q.down&&Math.hypot(q.x-t.x,q.y-t.y)<14);if(p){p.a=Math.atan2(t.y-p.y,t.x-p.x);p.t=2;}}

// ---------------------------------------------------------------- T tuşu, döngü, çizim
const eskiT=window.tKey;
window.tKey=function(){if(MODE==='world'&&!mission.stage){const t=yakinTezgah();if(t){ac(t);return;}}eskiT();};
HOOK.tick.push(dt=>{if(M.dagildi)return;kur();tezgahMesh();esnafTick();musteri(dt);
 if(KEY!==gunKey()){M.dagildi=true;if(M.grup){R3.scene.remove(M.grup);M.grup=null;}for(const t of M.tez)if(t.ped){const i=peds.indexOf(t.ped);if(i>=0)peds.splice(i,1);}
  tezgahKontrol();toast('🧺 Gün bitti, '+PZ.n+' dağıldı. Yeni günün pazarı için oyunu yenile.');return;}
 const c=PLACES.pazar,ic=c.x!=null&&!player.car&&Math.hypot(c.x-player.x,c.y-player.y)<c.r+4;
 if(ic&&!M.ici){M.ici=true;toast('🧺 '+PZ.n+' kurulu! Tezgâhlara yaklaş, '+(isTouch?'GÖREV':'T')+' ile alışveriş et. Tezgâh altında başka mallar da var…','good');}else if(!ic&&!(c.x!=null&&Math.hypot(c.x-player.x,c.y-player.y)<c.r+12))M.ici=false;});
HOOK.overlay.push(is3d=>{if(MODE!=='world'||!M.tez.length||M.dagildi)return;
 const c=PLACES.pazar;if(Math.hypot(c.x-player.x,c.y-player.y)>60)return;g.save();
 if(!is3d){for(const t of M.tez){const ca=Math.cos(t.a),sa=Math.sin(t.a),pts=[[-1.2,-0.55],[1.2,-0.55],[1.2,0.55],[-1.2,0.55]].map(([u,v])=>w2s(t.x-sa*u+ca*v,t.y+ca*u+sa*v));
   g.fillStyle='#'+TIP[t.tip].tente[0].toString(16).padStart(6,'0');g.strokeStyle='#141b21';g.lineWidth=1.5;g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.stroke();}}
 g.font='700 12px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';const tz=benimTezgah();
 for(const t of M.tez){if(Math.hypot(t.x-player.x,t.y-player.y)>22)continue;let sx,sy;
  if(is3d){const v=new THREE.Vector3(t.x,hAt(t.x,t.y)+3,t.y).project(R3.camera);if(v.z>1)continue;sx=(v.x+1)/2*W;sy=(1-v.y)/2*H;}else{const f=pf(2.6);[sx,sy]=w2s(CX+(t.x-CX)*f,CY+(t.y-CY)*f);sy-=10;}
  const T=TIP[t.tip],yazi=T.ic+' '+(t.tip==='bos'&&tz?'Senin tezgâhın':t.tip==='alti'?'Seyyar':T.n),w=g.measureText(yazi).width+14;
  g.fillStyle='rgba(10,14,18,.8)';g.fillRect(sx-w/2,sy-10,w,20);g.fillStyle=t.tip==='bos'?'#ffd84a':'#f4efe4';g.fillText(yazi,sx,sy+1);}
 g.restore();});
const eskiBasla=window.startGame;window.startGame=function(){const r=eskiBasla.apply(this,arguments);tezgahKontrol();setTimeout(kiraRenk,500);return r;};
window.PAZAR={PZ,KEY,M,stok,ac,bugun,PAZARLAR,GUNLER,benimTezgah};
})();
