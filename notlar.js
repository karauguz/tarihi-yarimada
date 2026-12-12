'use strict';
// =============================================================== geliştiriciye notlar: şehre yapıştırılan post-it'ler
// Google ile giriş yapan oyuncu durduğu yere en çok 200 karakterlik bir istek notu yapıştırır (menü → NOTLAR ya da B).
// Notlar şehirde renkli kâğıtlar olarak durur; yanına gelen oyuncu metni, durum damgasını ve varsa yanıtı okur.
// Bir ajan 'yeni' notları belirli aralıklarla okuyup durum ve yanıt yazar (docs/not-ajani.md).
//
// Yük: notlar girişte tek sorguyla çekilir (en yeni 300), canlı kanal açılmaz; menü açılınca en çok dakikada bir tazelenir.
// Bütün kâğıtlar tek InstancedMesh (tek çizim çağrısı); her karede yalnız kameraya 90 m'den yakın olanlar döndürülür.
// Sunucu kuralları supabase/migrations/*_notlar.sql'de. Sunucusuz denemek için adrese ?notlar=deneme ekle.
(()=>{
const DENEME=/[?&]notlar=deneme/.test(location.search)||!!window.NOTLAR_DENEME;
const GIZLE='istanbulmaca_notlar_gizle',ENCOK=200,OKU=4.5,GOR=90,BOY=0.46,YUK=1.35;
const KAGIT=[[255,228,92],[255,158,196],[155,232,176],[159,212,255]];   // sarı, pembe, nane, mavi
const DAMGA={okundu:'OKUNDU',planlandi:'SIRADA',yapildi:'YAPILDI',olmaz:'OLMAZ'};
const N={liste:[],yonetici:false,cekT:0,yuk:false,gizle:false,mesh:null,kirli:true,yakin:null,t:0};
try{N.gizle=localStorage.getItem(GIZLE)==='1';}catch(e){}
const girisli=()=>DENEME||netOn(),benId=()=>DENEME?'deneme':(NET.user&&NET.user.id);
const renk=n=>KAGIT[Math.abs(+n.id||0)%KAGIT.length];
const yer=()=>player.car||player;
function ne(z){const dk=Math.max(0,(Date.now()-new Date(z).getTime())/60000);return dk<1?'az önce':dk<60?Math.floor(dk)+' dk önce':dk<1440?Math.floor(dk/60)+' sa önce':Math.floor(dk/1440)+' gün önce';}

// ---------------------------------------------------------------- sunucu (Supabase) ve yerel deneme arka ucu
const SUTUN='id,user_id,ad,x,y,metin,durum,yanit,gizli,created_at';
const SUNUCU=DENEME?(()=>{let L=null,no=10;const once=dk=>new Date(Date.now()-dk*60000).toISOString();
  const kur=()=>L||(L=[
   {id:1,user_id:'a',ad:'Hezarfen#042',x:START[0]+6,y:START[1]+3,metin:'Galata Kulesi\'nden paraşütle atlama yarışı olsun.',durum:'planlandi',yanit:'Güzel fikir, sıraya aldık.',gizli:false,created_at:once(4000)},
   {id:2,user_id:'deneme',ad:'Sen',x:START[0]-5,y:START[1]+7,metin:'Vapura binip karşıya geçebilsek.',durum:'yeni',yanit:null,gizli:false,created_at:once(50)},
   {id:3,user_id:'b',ad:'Balıkçı#310',x:START[0]+2,y:START[1]-9,metin:'Köprüde balık tutunca tezgâhta satabilelim.',durum:'yapildi',yanit:'Eklendi: pazarda balıkçı tezgâhı.',gizli:false,created_at:once(9000)}]);
  return{liste:async()=>kur().slice(),yonetici:async()=>false,
   birak:async(x,y,m)=>{if(kur().filter(n=>n.user_id==='deneme').length>=5)return{ok:false,hata:'Günde en çok 5 not bırakabilirsin.'};
    const n={id:++no,user_id:'deneme',ad:'Sen',x,y,metin:m,durum:'yeni',yanit:null,gizli:false,created_at:new Date().toISOString()};L.unshift(n);return{ok:true,not:n};},
   sil:async id=>{const i=kur().findIndex(n=>n.id===id);if(i<0)return{ok:false,hata:'Not bulunamadı.'};if(L[i].user_id!=='deneme')return{ok:false,hata:'Bu not senin değil.'};L.splice(i,1);return{ok:true};}};})()
 :{liste:async()=>{const{data,error}=await NET.sb.from('notlar').select(SUTUN).order('created_at',{ascending:false}).limit(300);if(error)throw new Error(error.message);return data||[];},
   yonetici:async()=>!!rpcOk(await NET.sb.rpc('yonetici_mi')),
   birak:async(x,y,m)=>rpcOk(await NET.sb.rpc('not_birak',{px:x,py:y,metin:m})),
   sil:async id=>rpcOk(await NET.sb.rpc('not_sil',{nid:id}))};

async function cek(zorla){
 if(!girisli()){if(N.liste.length){N.liste=[];N.kirli=true;}return;}
 if(N.yuk||(!zorla&&N.cekT&&performance.now()-N.cekT<60000))return;N.yuk=true;
 try{N.liste=await SUNUCU.liste();N.kirli=true;}catch(e){console.warn('notlar okunamadı',e);}
 N.cekT=performance.now();N.yuk=false;}
if(!DENEME)NET.hooks.push(()=>{N.cekT=0;N.yonetici=false;N.liste=[];N.kirli=true;
 if(netOn()){cek(true);SUNUCU.yonetici().then(v=>{N.yonetici=v;}).catch(()=>{});}});

// ---------------------------------------------------------------- arayüz: okuma kartı ve yazma kâğıdı
(function(){const st=document.createElement('style');st.textContent=`
#notkart,.notyaz{--murekkep:#1d1a14;color:var(--murekkep);border-radius:2px 2px 24px 3px/2px 2px 8px 3px}
#notkart::before,.notyaz::before{content:"";position:absolute;left:50%;top:-9px;width:78px;height:20px;margin-left:-39px;background:rgba(255,255,255,.44);box-shadow:0 1px 2px rgba(0,0,0,.2);transform:rotate(2deg)}
#notkart{position:fixed;right:28px;top:40%;z-index:4;width:min(292px,72vw);box-sizing:border-box;padding:24px 18px 14px;background:var(--kagit,#ffe45c);
 font:600 19px/1.28 var(--fb,"Trebuchet MS",sans-serif);box-shadow:0 12px 22px rgba(0,0,0,.45),inset 0 -18px 22px -18px rgba(0,0,0,.2);
 transform:translateY(-10px) rotate(var(--egim,-1.6deg));opacity:0;visibility:hidden;pointer-events:none;transition:opacity .16s ease-out,transform .2s ease-out,visibility 0s .2s}
#notkart.on{opacity:1;visibility:visible;transform:rotate(var(--egim,-1.6deg));transition:opacity .16s ease-out,transform .2s ease-out}
body.touch #notkart{right:auto;left:50%;top:30%;width:min(280px,64vw);margin-left:calc(min(280px,64vw)/-2 - 16px)}   /* sağdaki düğme sütununa değmesin */
.nk-metin{margin:0;overflow-wrap:anywhere}
.nk-alt{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;font:500 15px/1.2 var(--fb,"Trebuchet MS",sans-serif);color:rgba(29,26,20,.74)}
.nk-damga{font:400 12px/1 var(--fd,Impact,sans-serif);letter-spacing:.04em;padding:4px 6px 3px;border:2px solid currentColor;border-radius:3px;transform:rotate(-6deg);color:#a3160f;white-space:nowrap}
.nk-damga:empty{display:none}.nk-damga[data-d="yapildi"]{color:#125c2b}.nk-damga[data-d="okundu"]{color:#183fb8}.nk-damga[data-d="planlandi"]{color:#6e4500}
.nk-yanit{margin:10px 0 0;padding-top:8px;border-top:1px dashed rgba(29,26,20,.4);font:600 16px/1.3 var(--fb,"Trebuchet MS",sans-serif)}
.notyaz{position:relative;margin:18px auto 8px;max-width:420px;box-sizing:border-box;padding:24px 18px 12px;background:#ffe45c;box-shadow:0 10px 20px rgba(0,0,0,.42);transform:rotate(-.8deg);text-align:left}
.notyaz label{display:block;font:400 13px/1 var(--fd,Impact,sans-serif);letter-spacing:.04em;margin-bottom:8px;color:rgba(29,26,20,.74)}
.notyaz textarea{display:block;width:100%;box-sizing:border-box;height:140px;resize:none;border:0;border-radius:0;padding:0;outline:none;color:var(--murekkep);
 background:repeating-linear-gradient(transparent 0 27px,rgba(29,26,20,.17) 27px 28px);font:600 20px/28px var(--fb,"Trebuchet MS",sans-serif)}
.notyaz textarea:focus-visible{box-shadow:0 0 0 3px #ffe45c,0 0 0 6px #183fb8}
.notyaz textarea::placeholder{color:rgba(29,26,20,.5)}
.nt-alt{display:flex;justify-content:space-between;gap:10px;margin-top:8px;min-height:18px;font:600 15px/1.2 var(--fb,"Trebuchet MS",sans-serif)}
#nothata{color:#a3160f}#notsay{margin-left:auto;color:rgba(29,26,20,.74);font-variant-numeric:tabular-nums}
.nt-bas{margin:16px 0 2px;font:400 15px/1.2 var(--fd,Impact,sans-serif);letter-spacing:.04em;color:var(--taksi,#ffd84a)}
.nt-kagit{display:inline-block;width:11px;height:11px;margin-right:7px;border-radius:1px 1px 3px 1px;transform:rotate(-6deg);vertical-align:-1px}
.nt-damga{color:var(--taksi,#ffd84a);font-weight:700}
@media (prefers-reduced-motion:reduce){#notkart,#notkart.on{transition:none}}
`;document.head.appendChild(st);
 const k=document.createElement('div');k.id='notkart';k.setAttribute('role','status');k.setAttribute('aria-live','polite');
 k.innerHTML='<p class="nk-metin"></p><div class="nk-alt"><span class="nk-kim"></span><span class="nk-damga"></span></div><p class="nk-yanit" hidden></p>';
 document.body.appendChild(k);})();
function kart(n){const k=$('notkart');if(!n){k.classList.remove('on');return;}
 k.style.setProperty('--kagit','rgb('+renk(n)+')');k.style.setProperty('--egim',(+n.id%2?1.4:-1.6)+'deg');
 k.querySelector('.nk-metin').textContent=n.metin;
 k.querySelector('.nk-kim').textContent=(n.user_id===benId()?'Senin notun':n.ad)+' · '+ne(n.created_at);
 const d=k.querySelector('.nk-damga');d.textContent=DAMGA[n.durum]||'';d.dataset.d=n.durum;
 const y=k.querySelector('.nk-yanit');y.textContent=n.yanit?'Geliştirici: '+n.yanit:'';y.hidden=!n.yanit;k.classList.add('on');}

function yaz(){if(MODE!=='world')return;
 if(!girisli()){toast('Not bırakmak için başlık ekranından Google ile giriş yap.');return;}
 showScreen(`<h2>NOT BIRAK</h2><div class="sub">Oyunla ilgili isteğini yaz. Not durduğun yere yapışır; geliştirici ekibi okur, öbür oyuncular da görür.</div>
<div class="notyaz"><label for="notmetin">NOTUN</label><textarea id="notmetin" maxlength="${ENCOK}" autocomplete="off" placeholder="Örnek: Vapura binip karşıya geçebilsek"></textarea>
<div class="nt-alt"><span id="nothata" role="alert"></span><span id="notsay">0 / ${ENCOK}</span></div></div>
<button class="btn" data-act="notYapistir">YAPIŞTIR</button><button class="btn dark" data-act="close">VAZGEÇ</button>`);
 const ta=$('notmetin');
 ta.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')closeScreen();else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();ACTS.notYapistir();}});
 ta.addEventListener('keyup',e=>e.stopPropagation());
 ta.addEventListener('input',()=>{$('notsay').textContent=ta.value.length+' / '+ENCOK;$('nothata').textContent='';});
 setTimeout(()=>ta.focus(),0);}
ACTS.notYaz=()=>{if(MODE==='screen')closeScreen();yaz();};
ACTS.notYapistir=async()=>{const ta=$('notmetin'),h=$('nothata'),b=scrEl.querySelector('[data-act="notYapistir"]');if(!ta||!b||b.disabled)return;
 const m=ta.value.replace(/\s+/g,' ').trim().slice(0,ENCOK);
 if(m.length<3){h.textContent='Biraz daha yaz: en az 3 harf.';ta.focus();return;}
 const geri=t=>{h.textContent=t;b.disabled=false;b.textContent='YAPIŞTIR';},c=yer();
 b.disabled=true;b.textContent='YAPIŞTIRILIYOR…';
 try{const r=await SUNUCU.birak(c.x,c.y,m);if(!r||!r.ok){geri((r&&r.hata)||'Not yapıştırılamadı. Yeniden dene.');return;}
  N.liste.unshift(r.not);N.kirli=true;N.t=0;if($('notmetin')===ta)closeScreen();toast('Notun yapıştırıldı. Geliştirici ekibi okuyacak.','good');}
 catch(e){geri('Not yapıştırılamadı: '+e.message);}};
ACTS.notGoster=()=>{N.gizle=!N.gizle;try{localStorage.setItem(GIZLE,N.gizle?'1':'0');}catch(e){}N.kirli=true;N.t=0;openMenu('notlar');};
// silme iki basışla: ilk basış düğmeyi onay sorusuna çevirir
ACTS.notSil=async b=>{if(!b.dataset.onay){b.dataset.onay=1;b.textContent='EMİN MİSİN?';return;}
 const id=+b.dataset.id;b.disabled=true;
 try{const r=await SUNUCU.sil(id);if(r&&r.ok){N.liste=N.liste.filter(n=>n.id!==id);N.kirli=true;N.t=0;toast(r.gizlendi?'Not gizlendi.':'Notun silindi.');}
  else toast((r&&r.hata)||'Not silinemedi.','bad');}
 catch(e){toast('Not silinemedi: '+e.message,'bad');}
 if(MODE==='screen'&&scrEl.dataset.menu)openMenu('notlar');};
HOOK.key.push(code=>{if(code==='KeyB')yaz();});

// ---- menü: NOTLAR sekmesi
HOOK.tabs.push(['notlar','NOTLAR']);
HOOK.tab.notlar=()=>{cek();
 let h='<div class="sub">Oyunla ilgili isteğini şehre post-it gibi yapıştır. Geliştirici ekibi notları okur; yanıt notun üstünde belirir.'+(isTouch?'':' Kısayol: <kbd>B</kbd>')+'</div>';
 if(!girisli())return h+'<p>Not bırakmak ve notları görmek için başlık ekranından <b>Google ile giriş yap</b>.</p>';
 h+=`<button class="btn" data-act="notYaz">BURAYA NOT BIRAK</button><button class="btn dark" data-act="notGoster">${N.gizle?'NOTLARI GÖSTER':'NOTLARI GİZLE'}</button>`;
 const ben=benId(),c=yer(),uz=n=>Math.hypot(n.x-c.x,n.y-c.y);
 const satir=(n,dugme)=>`<div class="row"><span><i class="nt-kagit" style="background:rgb(${renk(n)})"></i>${esc(n.metin)}<br><small style="color:#aab">${n.user_id===ben?'':esc(n.ad)+' · '}${ne(n.created_at)} · ${Math.round(uz(n))} m`
  +(DAMGA[n.durum]?` · <span class="nt-damga">${DAMGA[n.durum]}</span>`:'')+(n.gizli?' · gizlendi, yalnız sen görürsün':'')+'</small>'
  +(n.yanit?`<br><small class="nt-damga">Geliştirici: ${esc(n.yanit)}</small>`:'')+`</span>${dugme}</div>`;
 const benim=N.liste.filter(n=>n.user_id===ben),baska=N.liste.filter(n=>n.user_id!==ben).sort((a,b)=>uz(a)-uz(b)).slice(0,N.yonetici?40:8);
 h+='<h3 class="nt-bas">SENİN NOTLARIN</h3>'+(benim.length?benim.map(n=>satir(n,`<button class="btn dark" data-act="notSil" data-id="${n.id}">SİL</button>`)).join(''):'<p>Henüz not bırakmadın.</p>');
 if(baska.length)h+='<h3 class="nt-bas">EN YAKIN NOTLAR</h3>'+baska.map(n=>satir(n,N.yonetici?`<button class="btn dark" data-act="notSil" data-id="${n.id}">GİZLE</button>`
  :`<button class="btn dark" data-act="wp" data-x="${n.x|0}" data-y="${n.y|0}">📍 İŞARETLE</button>`)).join('');
 return h;};

// ---------------------------------------------------------------- yakındaki notu oku
HOOK.tick.push(dt=>{N.t-=dt;if(N.t>0)return;N.t=0.2;if(DENEME&&!N.cekT)cek(true);
 let en=null,ed=OKU*OKU;if(!N.gizle&&MODE==='world'){const c=yer();for(const n of N.liste){const d=(n.x-c.x)**2+(n.y-c.y)**2;if(d<ed){ed=d;en=n;}}}
 if(en!==N.yakin){N.yakin=en;kart(en);}});

// ---------------------------------------------------------------- 3D: bütün kâğıtlar tek InstancedMesh
let GEO=null,MAT=null;const D3=new THREE.Object3D(),RK=new THREE.Color();
function doku(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);
 x.strokeStyle='rgba(30,26,20,.6)';x.lineWidth=3;x.lineCap='round';for(const[y,w]of[[22,40],[33,34],[44,22]]){x.beginPath();x.moveTo(11,y);x.lineTo(11+w,y);x.stroke();}
 x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.moveTo(64,44);x.lineTo(64,64);x.lineTo(44,64);x.closePath();x.fill();   // kıvrık köşe
 x.fillStyle='rgba(90,80,60,.35)';x.fillRect(21,0,22,8);                                                             // bant
 return new THREE.CanvasTexture(c);}
function yerlestir(m,i,n,a,dy){D3.position.set(n.x,n.h+dy,n.y);D3.rotation.set(0,a,(+n.id%2?1:-1)*0.09,'YXZ');D3.updateMatrix();m.setMatrixAt(i,D3.matrix);}
function meshKur(){const n=N.gizle?0:N.liste.length;
 if(N.mesh&&N.mesh.userData.kap<n){R3.scene.remove(N.mesh);N.mesh.dispose();N.mesh=null;}
 if(!N.mesh){if(!n)return;const kap=n+48;
  const m=new THREE.InstancedMesh(GEO||(GEO=new THREE.PlaneGeometry(BOY,BOY)),MAT||(MAT=new THREE.MeshBasicMaterial({map:doku(),side:THREE.DoubleSide})),kap);
  m.userData.kap=kap;m.frustumCulled=false;m.matrixAutoUpdate=false;R3.scene.add(m);N.mesh=m;}   // en çok birkaç yüz kâğıt, tek çağrı: kırpma hesabına değmez
 const m=N.mesh;m.count=n;
 for(let i=0;i<n;i++){const q=N.liste[i],r=renk(q);q.h=hAt(q.x,q.y)+YUK;yerlestir(m,i,q,(+q.id*2.4)%6.283,0);m.setColorAt(i,RK.setRGB(r[0]/255,r[1]/255,r[2]/255));}
 m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
HOOK.sync3.push(()=>{if(N.kirli){N.kirli=false;meshKur();}const m=N.mesh;if(!m||!m.count)return;
 const k=R3.camera.position,t=performance.now()/1000;let deg=false;
 for(let i=0;i<m.count;i++){const n=N.liste[i],dx=k.x-n.x,dz=k.z-n.y;if(dx*dx+dz*dz>GOR*GOR)continue;
  yerlestir(m,i,n,Math.atan2(dx,dz)+Math.sin(t*1.3+i)*0.1,Math.sin(t*1.7+i*1.9)*0.04);deg=true;}
 if(deg)m.instanceMatrix.needsUpdate=true;});
// 2D görünümler: küçük renkli kareler
HOOK.overlay.push(is3d=>{if(is3d||N.gizle||MODE!=='world'||!N.liste.length)return;g.save();g.strokeStyle='rgba(20,16,10,.85)';g.lineWidth=1.5;
 for(const n of N.liste){if(Math.abs(n.x-VX)>260||Math.abs(n.y-VY)>260)continue;const[sx,sy]=w2s(n.x,n.y);if(sx<-12||sx>W+12||sy<-12||sy>H+12)continue;
  g.fillStyle='rgb('+renk(n)+')';g.fillRect(sx-6,sy-6,12,12);g.strokeRect(sx-6,sy-6,12,12);}
 g.restore();});

window.NOTLAR={N,cek,yaz,DENEME};
})();
