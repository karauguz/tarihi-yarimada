'use strict';
// =============================================================== çevrimiçi: Google ile giriş ve bulut kaydı (Supabase)
// index.html'deki oyun betiğinden sonra yüklenir; oyunun genel değişkenlerini (state, toast, ACTS…) kullanır.
// İnternet yoksa ya da Supabase yüklenemezse oyun eskisi gibi çevrimdışı çalışır.
const SB_URL='https://bzapkjnsstvhcnhzdwqw.supabase.co',SB_KEY='sb_publishable_jWGYO6y8PEBS-EkvZFvqaA_etqmdXTJ';
const RESETKEY='tarihiyarimada_reset';
const NET={sb:null,ready:false,failed:false,msg:'',google:null,user:null,prof:null,synced:false,hold:false,dirty:false,busy:false,lastUp:0,naming:false,hooks:[]};

(function(){const st=document.createElement('style');st.textContent=`
.net{margin:16px auto 0;padding-top:12px;border-top:1px solid #2c3740;text-align:center;font-size:14px;line-height:1.45}
.net small{display:block;color:#aab3bb;font-size:12px;margin-top:6px}
.net .who{display:inline-flex;align-items:center;gap:8px;font:400 19px Impact,"Arial Black",sans-serif;letter-spacing:1px;color:#f4efe4}
.net .who i{width:9px;height:9px;border-radius:50%;background:#4fd06a;box-shadow:0 0 0 3px rgba(79,208,106,.25)}
.gbtn{display:inline-flex;align-items:center;gap:10px;min-height:44px;padding:0 18px 0 12px;border-radius:4px;border:1px solid #dadce0;background:#fff;color:#1f1f1f;
 font:600 15px "Trebuchet MS",Roboto,Arial,sans-serif;cursor:pointer;margin-top:4px}
.gbtn:hover{background:#f2f2f2}.gbtn:focus-visible{outline:3px solid #ffd84a;outline-offset:2px}.gbtn:disabled{opacity:.5;cursor:default}
.gbtn svg{width:20px;height:20px;flex:none}
.net input{font:600 16px "Trebuchet MS",sans-serif;padding:9px 12px;border-radius:4px;border:2px solid #ffd84a;background:#0d1418;color:#fff;width:180px;outline:none}
.net .err{color:#e64a3c;font-size:12px;margin-top:4px;min-height:1em}
.syncc{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0;text-align:left}
.syncc div{background:#1d262d;border:2px solid #2c3740;border-radius:6px;padding:10px}.syncc b{display:block;color:#ffd84a;font:400 17px Impact,sans-serif;letter-spacing:1px;margin-bottom:4px}
`;document.head.appendChild(st);})();

const GLOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------- başlatma
function netLoad(){
 if(location.protocol==='file:'){NET.failed=true;NET.msg='Çevrimiçi oyun için oyunu bir sunucudan aç (python -m http.server 8765).';return;}
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.min.js';s.async=true;
 s.onload=netStart;s.onerror=()=>{NET.failed=true;NET.msg='Sunucuya ulaşılamadı; çevrimdışı oynuyorsun.';netTitle();};document.head.appendChild(s);
 fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}}).then(r=>r.json()).then(j=>{NET.google=!!(j.external&&j.external.google);netTitle();}).catch(()=>{});}
function netStart(){
 try{NET.sb=supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
 catch(e){NET.failed=true;NET.msg='Çevrimiçi bağlantı kurulamadı.';console.error(e);netTitle();return;}
 NET.ready=true;
 const q=new URLSearchParams(location.search+'&'+location.hash.slice(1)),err=q.get('error_description');
 if(err)setTimeout(()=>toast('Giriş yapılamadı: '+err,'bad'),600);
 NET.sb.auth.onAuthStateChange((ev,session)=>{const u=session?session.user:null;
  if(q.has('code')||err)history.replaceState(null,'',location.pathname);
  if((u&&u.id)!==(NET.user&&NET.user.id)){NET.user=u;setTimeout(netOnUser,0);}}); // Supabase çağrıları geri çağırımın dışında yapılır
 netTitle();}
async function netOnUser(){const u=NET.user;NET.synced=false;NET.hold=false;
 if(!u){NET.prof=null;netTitle();netHooks();return;}
 const{data:p,error}=await NET.sb.from('profiles').select('*').eq('id',u.id).maybeSingle();
 if(error)console.warn(error);
 NET.prof=p||{id:u.id,name:'Yolcu',level:1,karma:0,look:{}};
 await netSyncSave();netTitle();netHooks();}
function netHooks(){for(const f of NET.hooks){try{f();}catch(e){console.error(e);}}}
const netOn=()=>!!(NET.ready&&NET.user);

// ---------------------------------------------------------------- bulut kaydı
function netDirty(){if(netOn())NET.dirty=true;}
function saveSummary(s){const st=s.story||{};return `₺${(s.money||0).toLocaleString('tr-TR')} · ${Object.keys(s.disc||{}).length} keşif · ${(s.cars||[]).length} araç · hikâye ${st.ch||0}/6`+(s.rpg?` · Sv. ${s.rpg.lvl||1}`:'');}
async function netSyncSave(){const u=NET.user;if(!u)return;
 const{data,error}=await NET.sb.from('saves').select('data').eq('user_id',u.id).maybeSingle();
 if(error){toast('Bulut kaydı okunamadı: '+error.message,'bad');return;}
 const cloud=data&&data.data;let reset=false;try{reset=localStorage.getItem(RESETKEY)===u.id;}catch(e){}
 if(!cloud||reset){try{localStorage.removeItem(RESETKEY);}catch(e){}NET.synced=true;const had=hasSave();await netUpload(true);if(had&&!reset)toast('☁ Bu cihazdaki ilerlemen hesabına kaydedildi.','good');return;}
 if(state._uid===u.id){NET.synced=true;
  if((cloud._t||0)>(state._t||0)+2000)netApply(cloud);else if((state._t||0)>(cloud._t||0))netUpload(true);return;}
 if(!hasSave()){NET.synced=true;netApply(cloud);return;}
 NET.hold=true;netChoose(cloud);}
async function netUpload(force){const u=NET.user;if(!u||!NET.synced||NET.hold||NET.busy)return;if(!force&&!NET.dirty)return;
 if(typeof NOSAVE!=='undefined'&&NOSAVE)return;
 NET.busy=true;NET.dirty=false;state._uid=u.id;
 const{error}=await NET.sb.from('saves').upsert({user_id:u.id,data:state,updated_at:new Date().toISOString()});
 NET.busy=false;if(error){NET.dirty=true;console.warn('bulut kaydı',error);}else NET.lastUp=Date.now();}
setInterval(()=>netUpload(false),15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();netUpload(true);}});
// Buluttaki kayıt yeni: oyun dünyası o kayıtla yeniden kurulur (sahip olunan araçlar, motorlar vs. açılışta yerleşir).
function netApply(cloud){
 const go=()=>{try{localStorage.setItem(SAVEKEY,JSON.stringify(cloud));}catch(e){}NOSAVE=true;location.reload();};
 if(MODE==='title'||MODE==='loading'){go();return;}
 NET.hold=true;
 showScreen(`<h2>☁ HESABINDAKİ KAYIT DAHA YENİ</h2><div class="sub">Başka bir cihazda daha ileri gitmişsin: ${esc(saveSummary(cloud))}.<br>Yüklemek için oyun yeniden başlar.</div>
  <button class="btn" data-act="netLoadCloud">HESABIMDAKİNİ YÜKLE</button><button class="btn dark" data-act="netKeepLocal">BU CİHAZDAKİNİ KORU</button>`);NET.pending=cloud;}
function netChoose(cloud){NET.pending=cloud;
 const h=`<h2>☁ HANGİ KAYITLA DEVAM?</h2><div class="sub">Bu cihazda hesabına bağlı olmayan bir ilerleme var. Birini seç; diğeri silinir.</div>
 <div class="syncc"><div><b>BU CİHAZ</b>${esc(saveSummary(state))}</div><div><b>HESABIN (${esc(NET.prof?NET.prof.name:'')})</b>${esc(saveSummary(cloud))}</div></div>
 <button class="btn" data-act="netLoadCloud">HESABIMDAKİNİ YÜKLE</button><button class="btn dark" data-act="netKeepLocal">BU CİHAZDAKİNİ HESABIMA YAZ</button>`;
 if(MODE==='title'){scrEl.innerHTML='<div class="panel" style="max-width:560px">'+h+'</div>';scrEl.classList.add('on');}else showScreen(h);}
ACTS.netLoadCloud=()=>{const c=NET.pending;NET.pending=null;if(!c)return;try{localStorage.setItem(SAVEKEY,JSON.stringify(c));}catch(e){}NOSAVE=true;location.reload();};
ACTS.netKeepLocal=async()=>{NET.pending=null;NET.hold=false;NET.synced=true;await netUpload(true);toast('☁ Bu cihazdaki ilerleme hesabına yazıldı.','good');if(MODE==='title')showTitle();else closeScreen();};
ACTS.reset=()=>{if(confirm(netOn()?'Tüm kayıt (para, keşifler, araçlar, motorlar) hem bu cihazda hem hesabında silinsin mi?':'Tüm kayıt (para, keşifler, araçlar, motorlar) silinsin mi?')){
 try{localStorage.removeItem(SAVEKEY);if(netOn())localStorage.setItem(RESETKEY,NET.user.id);}catch(e){}NOSAVE=true;location.reload();}};

// ---------------------------------------------------------------- başlık ekranı: giriş kutusu
function netTitleHtml(){let h='<div class="net" id="netbox">';
 if(netOn()){const n=NET.prof?NET.prof.name:'…';
  if(NET.naming)h+=`<label for="netname" style="display:block;margin-bottom:6px">Oyuncu adın (2–20 harf)</label><input id="netname" maxlength="20" value="${esc(n)}" autocomplete="off" spellcheck="false"> <button class="btn" data-act="netNameSave">KAYDET</button><button class="btn dark" data-act="netNameCancel">VAZGEÇ</button><div class="err" id="netnerr" role="alert"></div>`;
  else h+=`<div class="who"><i aria-hidden="true"></i>${esc(n)}</div><br><button class="btn dark" data-act="netName">ADINI DEĞİŞTİR</button><button class="btn dark" data-act="netLogout">ÇIKIŞ YAP</button><small>Kaydın hesabında; başka cihazdan girince kaldığın yerden devam edersin.${NET.hold?' <b style="color:#ffd84a">Kayıt seçimi bekleniyor.</b>':''}</small>`;}
 else if(NET.failed)h+=`<small>${esc(NET.msg)}</small>`;
 else{const off=NET.google===false;
  h+=`<button class="gbtn" data-act="netLogin" ${!NET.ready||off?'disabled':''}>${GLOGO}<span>Google ile giriş yap</span></button>
  <small>${off?'Google ile giriş henüz açılmadı. Şimdilik misafir olarak oynayabilirsin.':!NET.ready?'Sunucuya bağlanılıyor…':'Giriş yapınca kaydın hesabına yazılır, diğer oyuncuları görürsün. Misafir olarak da oynayabilirsin.'}</small>`;}
 return h+'</div>';}
function netTitle(){if(MODE==='title'&&!NET.pending){showTitle();const i=$('netname');if(i){i.focus();i.select();}}}
ACTS.netLogin=async b=>{if(!NET.ready)return;b.disabled=true;
 const{error}=await NET.sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
 if(error){b.disabled=false;toast('Giriş başlatılamadı: '+error.message,'bad');}};
ACTS.netLogout=async()=>{await netUpload(true);await NET.sb.auth.signOut();toast('Çıkış yapıldı. Misafir olarak devam ediyorsun.');};
ACTS.netName=()=>{NET.naming=true;netTitle();};
ACTS.netNameCancel=()=>{NET.naming=false;netTitle();};
ACTS.netNameSave=async()=>{const i=$('netname'),e=$('netnerr'),n=(i.value||'').replace(/\s+/g,' ').trim();
 if(n.length<2||n.length>20){e.textContent='Ad 2 ile 20 harf arasında olmalı.';i.focus();return;}
 const{error}=await NET.sb.from('profiles').update({name:n,updated_at:new Date().toISOString()}).eq('id',NET.user.id);
 if(error){e.textContent=error.code==='23505'?'Bu ad başka bir oyuncuda. Başka bir ad seç.':'Kaydedilemedi: '+error.message;i.focus();return;}
 NET.prof.name=n;NET.naming=false;netTitle();netHooks();toast('Adın artık: '+n,'good');};
addEventListener('keydown',e=>{if(e.target&&e.target.id==='netname'){e.stopPropagation();if(e.key==='Enter')ACTS.netNameSave();if(e.key==='Escape')ACTS.netNameCancel();}},true);


// =============================================================== çok oyunculu: diğer oyuncular, sohbet
// Realtime yayınında gönderen doğrulanmaz; kimlik bu yüzden kanalın adından gelir
// (supabase/migrations/*_sohbet_guvenligi.sql):
//   dunya        : varlık, kim bağlı. Anahtarı istemci yazar, yalnız ipucudur.
//   oyuncu:<id>  : o oyuncunun saniyede 5 konum yayını. Yalnız sahibi yayınlayabilir.
//   sohbet       : yalnız sunucu yayınlar (sohbet_yaz); ad ve itibar profilden okunur.
// Ad, seviye, itibar ve görünüş profiller tablosundan okunur. Bir oyuncu, profili bulunup kendi kanalından
// konum gelince görünür; sahte varlık anahtarı kimseyi şehre sokamaz. Oyuncular arasında çarpışma yok.
const OTHERS=new Map(),MP3=new Map();
const MP={ch:null,me:null,chat:null,subs:new Map(),takip:null,wp:null,joined:false,synced:false,last:null,lastT:0,log:[],lastChat:0,open:false,uiT:0};
const MPMAX=40,UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const LOOKS=[[220,40,40],[40,90,190],[30,140,80],[230,150,30],[140,60,170],[30,160,170],[235,235,230],[40,40,44],[200,90,140],[120,80,50]];
const HAIRS=[[30,22,16],[20,20,20],[90,60,30],[180,180,170],[200,40,60],[230,200,120]];
const kcol=k=>k<=-60?'#e64a3c':k<=-20?'#ff8c1e':k>=30?'#4fd06a':'#f4efe4';
function hashId(id){let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);}
function lookOf(id,look){const h=hashId(id);return{c:(look&&look.c)||LOOKS[h%LOOKS.length],h:(look&&look.h)||HAIRS[(h>>4)%HAIRS.length]};}
function myLvl(){return(state.rpg&&state.rpg.lvl)||1;}
function myKarma(){return(state.rpg&&state.rpg.karma)||0;}
function applyLook(){if(!netOn())return;const L=lookOf(NET.user.id,NET.prof&&NET.prof.look);PLAYERLOOK.col=L.c.slice();PLAYERLOOK.hair=L.h.slice();delete PLAYERLOOK.cs;delete PLAYERLOOK.hs;
 if(typeof R3!=='undefined'&&R3&&R3.player){R3.scene.remove(R3.player);R3.player=null;}}
async function rtAuth(){try{const{data}=await NET.sb.auth.getSession();if(data.session)await NET.sb.realtime.setAuth(data.session.access_token);}catch(e){console.warn(e);}}
const priv=(o={})=>({config:{private:true,...o}});
async function mpDrop(){for(const ch of[MP.ch,MP.me,MP.chat,...MP.subs.values()])if(ch)try{await NET.sb.removeChannel(ch);}catch(e){}
 MP.ch=MP.me=MP.chat=null;MP.subs.clear();}
async function mpJoin(){
 await mpDrop();MP.joined=MP.synced=false;OTHERS.clear();mpUI();
 if(!netOn())return;applyLook();await rtAuth();
 MP.me=NET.sb.channel('oyuncu:'+NET.user.id,priv({broadcast:{self:false}})).subscribe(st=>{
  if(st==='SUBSCRIBED'){MP.joined=true;MP.last=null;mpUI();}
  else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'){MP.joined=false;mpUI();if(st!=='CLOSED')console.warn('konum kanalı:',st);}});
 MP.chat=NET.sb.channel('sohbet',priv()).on('broadcast',{event:'c'},({payload})=>mpChatIn(payload)).subscribe();
 const ch=NET.sb.channel('dunya',priv({presence:{key:NET.user.id}}));
 ch.on('presence',{event:'sync'},()=>mpFollow(Object.keys(ch.presenceState())))
  .subscribe(async st=>{if(st==='SUBSCRIBED')await ch.track({v:2});else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT')console.warn('dunya kanalı:',st);});
 MP.ch=ch;}
// Varlık listesindeki her oyuncunun kendi konum kanalı dinlenir (en çok MPMAX kişi).
function mpFollow(keys){const me=NET.user&&NET.user.id,ids=keys.filter(id=>id!==me&&UUID.test(id)).slice(0,MPMAX),want=new Set(ids);
 for(const[id,ch]of MP.subs)if(!want.has(id)){NET.sb.removeChannel(ch).catch(()=>{});MP.subs.delete(id);
  const o=OTHERS.get(id);if(o&&o.told)mpSys(o.n+' ayrıldı.');OTHERS.delete(id);}
 const yeni=ids.filter(id=>!MP.subs.has(id));
 for(const id of yeni){mpGet(id).quiet=!MP.synced;
  MP.subs.set(id,NET.sb.channel('oyuncu:'+id,priv()).on('broadcast',{event:'p'},({payload})=>mpPos(id,payload)).subscribe());}
 MP.synced=true;mpProfiles(yeni);mpUI();}
async function mpProfiles(ids){if(!ids.length)return;
 const{data,error}=await NET.sb.from('profiles').select('id,name,level,karma,look').in('id',ids);
 if(error){console.warn('profiller',error);return;}
 for(const p of data||[]){const o=OTHERS.get(p.id);if(!o)continue;o.n=p.name;o.l=p.level||1;o.k=p.karma||0;
  const L=lookOf(p.id,p.look);if(String(L.c)!==String(o.c)){o.c=L.c;o.look.col=L.c.slice();delete o.look.cs;o.rebuild=1;}
  o.look.hair=L.h.slice();delete o.look.hs;o.named=1;mpAnnounce(o);}}
setInterval(()=>{if(MP.subs.size)mpProfiles([...MP.subs.keys()]);},60000); // seviye, itibar, ad değişiklikleri
function mpAnnounce(o){if(o.told||!o.named||!o.seen)return;o.told=1;if(!o.quiet)mpSys(o.n+' şehre geldi.');mpUI();}
const mpCount=()=>{let n=0;for(const o of OTHERS.values())if(o.told)n++;return n;};
// Seviye ve itibar değişince profil (sıralama, diğer oyuncuların gördüğü etiket) güncellenir.
// Profile doğrudan yazılamaz: sunucu profil_bildir ile seviyeye hız sınırı koyar (2 dakikada bir seviye, en çok 30 birikim).
// Başkalarına sunucunun kabul ettiği seviye görünür; geride kalan kısım sonraki bildirimlerde yetişir.
const profBehind=()=>netOn()&&NET.prof&&(NET.prof.level!==myLvl()||NET.prof.karma!==Math.round(myKarma()));
let profT=0;function netProfileSync(){if(!netOn())return;clearTimeout(profT);profT=setTimeout(async()=>{
 const{data,error}=await NET.sb.rpc('profil_bildir',{p_seviye:myLvl(),p_karma:Math.round(myKarma())});
 if(error){console.warn('profil',error);return;}if(!data||!NET.prof)return;
 NET.prof.level=data.level;NET.prof.karma=data.karma;},2500);}
NET.hooks.push(()=>{if(profBehind())netProfileSync();});
setInterval(()=>{if(profBehind())netProfileSync();},120000);
NET.hooks.push(mpJoin);

// ---------------------------------------------------------------- oyuncu pazarı ve dünya bossu (sunucu çağrıları)
const rpcOk=({data,error})=>{if(error)throw new Error(error.message);return data;};
// Ticareti yapılabilen her şey sunucuda (supabase/migrations/*_sunucu_otoritesi.sql, docs/sunucu-siniri.md).
// Pazar eşyası sunucu eşyasıdır (sid); pazar parası kasadadır. Dönüşler {ok, hata, …}.
async function netMarketList(){return rpcOk(await NET.sb.from('listings').select('id,seller,seller_name,item,price,created_at').is('buyer',null).not('esya_id','is',null).order('created_at',{ascending:false}).limit(60));}
async function netMarketPut(sid,price){return rpcOk(await NET.sb.rpc('ilan_ver',{eid:sid,p_fiyat:price}));}
async function netMarketBuy(id){return rpcOk(await NET.sb.rpc('ilan_satin_al',{lid:id}));}
async function netMarketWithdraw(id){return rpcOk(await NET.sb.rpc('ilan_geri_cek',{lid:id}));}
async function netMarketCollect(){return rpcOk(await NET.sb.rpc('satis_tahsil'))||0;} // net tutar kasaya girer
async function netKasa(){const d=rpcOk(await NET.sb.from('kasa').select('bakiye').maybeSingle());return d?+d.bakiye:0;}
async function netKasadanCek(miktar){return rpcOk(await NET.sb.rpc('kasadan_cek',{miktar}));}
async function netGanimet(semt,kademe,lider){return rpcOk(await NET.sb.rpc('ganimet_al',{p_semt:semt,p_kademe:kademe,p_lider:!!lider}));}
async function netEsnafaSat(sid){return rpcOk(await NET.sb.rpc('esya_esnafa_sat',{eid:sid}));}
async function netEsyalarim(){return rpcOk(await NET.sb.from('esyalar').select('id,tur,nadirlik,bonus,ilanda'));}
// Girişte çanta sunucu deposuyla eşitlenir (başka cihazda satılan çıkar, bekleyen gelir).
NET.hooks.push(()=>{if(netOn()&&window.invSync)netEsyalarim().then(invSync).catch(e=>console.warn(e));});
async function netBossHit(dmg){return rpcOk(await NET.sb.rpc('boss_vur',{dmg:Math.round(dmg)}));}
async function netBossClaim(){return rpcOk(await NET.sb.rpc('boss_odul'))||[];}
// Semt hâkimiyeti: kurallar sunucuda (supabase/migrations/*_semt_hakimiyet.sql). Dönüşler {ok, hata}.
async function netReis(did){return rpcOk(await NET.sb.rpc('reis_cikti',{did}));}
async function netSemtAl(did){return rpcOk(await NET.sb.rpc('semt_al',{did}));}
async function netSemtGelir(){return rpcOk(await NET.sb.rpc('semt_gelir'))||0;}
async function netSemtBirak(did){return rpcOk(await NET.sb.rpc('semt_birak',{did}));}
// Boss canı ve semt sahipleri tablo değişikliklerinden canlı izlenir.
const WATCH={ch:null};
async function netWatch(){
 if(WATCH.ch){try{await NET.sb.removeChannel(WATCH.ch);}catch(e){}WATCH.ch=null;}
 if(!netOn())return;await rtAuth();
 try{const{data}=await NET.sb.from('boss').select('*').eq('id',1).maybeSingle();if(data&&window.bossRow)bossRow(data);}catch(e){console.warn(e);}
 netBossClaim().then(l=>{if(l.length&&window.bossPay)bossPay(l);}).catch(e=>console.warn(e)); // kaçırılan boss ödülleri
 try{const{data}=await NET.sb.from('districts').select('*');if(data&&window.districtRows)districtRows(data);}catch(e){console.warn(e);}
 WATCH.ch=NET.sb.channel('tablolar',priv())
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'boss'},({new:row})=>{if(window.bossRow)bossRow(row);})
  .on('postgres_changes',{event:'*',schema:'public',table:'districts'},({new:row})=>{if(row&&row.id&&window.districtRows)districtRows([row]);})
  .subscribe();}
NET.hooks.push(netWatch);
function mpGet(id){let o=OTHERS.get(id);if(!o){const L=lookOf(id);o={id,n:'?',l:1,k:0,c:L.c,x:0,y:0,a:0,tx:0,ty:0,ta:0,s:0,m:'',car:null,z:0,seen:0,vis:false,fresh:true,
  look:{x:0,y:0,a:0,step:0,col:L.c.slice(),hair:L.h.slice(),down:0,oyuncu:1}};OTHERS.set(id,o);}return o;}
// Kimlik kanal adından gelir (yalnız sahibi o kanala yayın yapabilir); yayının içindeki alanlar yalnız konumdur.
function mpPos(id,p){const o=OTHERS.get(id);if(!o||!p)return;const x=+p.x,y=+p.y;if(!isFinite(x)||!isFinite(y))return;
 o.tx=x;o.ty=y;o.ta=+p.a||0;o.s=Math.min(60,Math.abs(+p.s||0));o.z=p.z?1:0;o.seen=performance.now();
 if(o.fresh){o.x=o.tx;o.y=o.ty;o.a=o.ta;o.fresh=false;}
 const m=MODELS[p.m]?p.m:'';if(m!==o.m||(m&&p.o&&String(p.o)!==String(o.car&&o.car.col))){o.m=m;o.car=m?mkCar(o.x,o.y,o.a,m):null;if(o.car&&Array.isArray(p.o))o.car.col=p.o.slice(0,3);o.rebuild=1;}
 mpAnnounce(o);}
function mpTick(dt){const now=performance.now();if(!OTHERS.size)return;const k=Math.min(1,dt*7);
 for(const o of OTHERS.values()){o.vis=!!o.told&&now-o.seen<7000;if(!o.vis)continue;
  if(Math.hypot(o.tx-o.x,o.ty-o.y)>60){o.x=o.tx;o.y=o.ty;}else{o.x+=(o.tx-o.x)*k;o.y+=(o.ty-o.y)*k;}o.a+=angDiff(o.ta,o.a)*k;
  const L=o.look;L.x=o.x;L.y=o.y;L.a=o.a;L.step+=(o.m?0:o.s)*dt;
  if(o.car){const c=o.car;c.x=o.x;c.y=o.y;c.a=o.a;c.vx=Math.cos(o.a)*o.s;c.vy=Math.sin(o.a)*o.s;}}}
HOOK.tick.push(mpTick);
setInterval(()=>{if(!MP.joined||MODE==='title'||MODE==='loading')return;const c=player.car,now=performance.now(),dt=(now-MP.lastT)/1000;
 const x=+(c?c.x:player.x).toFixed(1),y=+(c?c.y:player.y).toFixed(1),a=+(c?c.a:player.a).toFixed(2),m=c?c.mk:'',z=MODE==='fight'?1:0,L=MP.last;
 if(L&&L.m===m&&L.z===z&&Math.abs(L.x-x)<0.05&&Math.abs(L.y-y)<0.05&&Math.abs(L.a-a)<0.04&&dt<2.5)return;
 const s=c?Math.hypot(c.vx,c.vy):L&&dt<1?Math.min(9,Math.hypot(x-L.x,y-L.y)/dt):0;
 const p={x,y,a,s:+s.toFixed(1),m,z};if(c)p.o=c.col;
 MP.me.send({type:'broadcast',event:'p',payload:p});MP.last=p;MP.lastT=now;},200);

// ---- çizim: 2D (ressam sıralamasına katılır), 3D, isim etiketleri, mini harita
HOOK.dyn.push(dyn=>{for(const o of OTHERS.values()){if(!o.vis)continue;if(o.car)dyn(o.x,o.y,o.car.L/2+1,drawCar,o.car);else dyn(o.x,o.y,1,mpDrawPed,o);}});
function mpDrawPed(o){g.fillStyle='rgba(0,0,0,0.22)';g.beginPath();g.arc(o.x,o.y,0.5,0,TAU);g.fill();drawPed(o.look);}
HOOK.sync3.push(sc=>{const used=new Set();
 for(const o of OTHERS.values()){if(!o.vis)continue;used.add(o);let m=MP3.get(o);
  if(m&&o.rebuild){sc.remove(m);m=null;}o.rebuild=0;
  if(!m){m=o.car?carMesh(o.car):pedMesh(o.look);sc.add(m);MP3.set(o,m);}
  if(o.car){const ud=m.userData;slopeSet(m,o.x,o.y,o.a,Math.max(1.4,o.car.L*0.8));if(ud.rider)ud.rider.visible=true;if(ud.head)ud.head.emissiveIntensity=DARK>0.35?1.2:0.25;}
  else poseHuman(m,o.look);}
 for(const[o,m]of MP3)if(!used.has(o)){sc.remove(m);MP3.delete(o);}});
HOOK.overlay.push(is3d=>{if(!OTHERS.size||MODE==='title')return;g.save();g.font='700 13px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';
 const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y;
 for(const o of OTHERS.values()){if(!o.vis||Math.hypot(o.x-px,o.y-py)>(is3d?160:300))continue;let sx,sy;
  if(is3d){const v=new THREE.Vector3(o.x,hAt(o.x,o.y)+(o.car?2.6:2.5),o.y).project(R3.camera);if(v.z>1)continue;sx=(v.x+1)/2*W;sy=(1-v.y)/2*H;}
  else{const f=pf(o.car?2.6:2.2);[sx,sy]=w2s(CX+(o.x-CX)*f,CY+(o.y-CY)*f);sy-=16;}
  if(sx<-80||sx>W+80||sy<-30||sy>H+30)continue;
  const t=o.n+'  ·  Sv.'+o.l+(o.z?'  ⚔':''),w=g.measureText(t).width+16;
  g.fillStyle='rgba(10,14,18,.82)';g.fillRect(sx-w/2,sy-10,w,20);g.fillStyle=kcol(o.k);g.fillRect(sx-w/2,sy-10,3,20);g.fillStyle='#fff';g.fillText(t,sx+1,sy+1);}
 g.restore();});
HOOK.mini.push((P2,s)=>{for(const o of OTHERS.values()){if(!o.vis)continue;const[x,y]=P2(o.x,o.y);
 mg2.fillStyle='#7fd4ff';mg2.strokeStyle='#0d1418';mg2.lineWidth=2;mg2.beginPath();mg2.arc(clamp(x,5,s-5),clamp(y,5,s-5),4,0,TAU);mg2.fill();mg2.stroke();}});

// ---- büyük harita: konumu bilinen bütün çevrimiçi oyuncular. Tıklayınca onu takip eden mor rota açılır.
// Takip, hedef her karede oyuncunun konumuna kaydırılarak yapılır (GPS 12 m kayınca rotayı yeniler).
// Biter: yanına varınca (20 m), oyuncu çıkınca, başka hedef seçilince ya da hedef kaldırılınca.
const mpBilinen=o=>o.told&&o.seen&&!o.fresh;
HOOK.big.push((tp,sc)=>{const now=performance.now(),dar=W<700;g.save();g.textAlign='center';g.font='bold 12px "Trebuchet MS",sans-serif';
 for(const o of OTHERS.values()){if(!mpBilinen(o))continue;const[x,y]=tp(o.x,o.y),eski=now-o.seen>7000,tak=MP.takip===o.id;
  g.globalAlpha=eski?0.55:1; // 7 sn'dir konum gelmeyen: son bilinen yerinde, soluk
  if(tak){g.strokeStyle='#c58cff';g.lineWidth=3;g.beginPath();g.arc(x,y,12+Math.sin(T*6)*2,0,TAU);g.stroke();}
  g.fillStyle='#7fd4ff';g.strokeStyle='#0d1418';g.lineWidth=2.5;g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.stroke();
  if(o.car){g.fillStyle='#0d1418';g.fillRect(x-3,y-2,6,4);}
  g.globalAlpha=eski?0.8:1;const t=o.n+(dar?'':'  ·  Sv.'+o.l)+(o.z?'  ⚔':''),w=g.measureText(t).width+14;
  g.fillStyle=tak?'rgba(60,30,90,.92)':'rgba(10,14,18,.85)';g.fillRect(x-w/2,y-30,w,18);g.fillStyle=kcol(o.k);g.fillRect(x-w/2,y-30,3,18);
  g.fillStyle='#fff';g.fillText(t,x+1,y-17);}
 g.restore();});
HOOK.bigClick.push((sx,sy,a)=>{let en=null,ed=1e9;const r=isTouch?24:16;
 for(const o of OTHERS.values()){if(!mpBilinen(o))continue;const dx=a.ox+o.x*a.sc-sx,dy=a.oy+o.y*a.sc-sy,d=Math.hypot(dx,dy);
  if((d<r||(Math.abs(dx)<60&&dy>12&&dy<32))&&d<ed){ed=d;en=o;}} // nokta ya da üstündeki ad etiketi
 if(!en)return false;
 if(MP.takip===en.id){mpTakipBitir();toast('📍 '+en.n+' takibi bırakıldı.');}else mpTakip(en);
 return true;});
function mpTakip(o){MP.takip=o.id;MP.wp=state.wp=[o.x,o.y];state.wpName=o.n;gps.tx=null;gps.t=0;
 toast('📍 '+o.n+' işaretlendi: mor rota onu takip ediyor.','good');tone([660,880],0.12,'triangle',0.05);}
function mpTakipBitir(){if(MP.wp&&state.wp===MP.wp){state.wp=null;gps.tx=null;}MP.takip=null;MP.wp=null;}
HOOK.tick.push(()=>{if(!MP.takip)return;
 if(state.wp!==MP.wp){MP.takip=null;MP.wp=null;return;} // başka hedef seçildi ya da hedef kaldırıldı
 const o=OTHERS.get(MP.takip);
 if(!o||!o.told){const n=o?o.n:null;mpTakipBitir();if(netOn())toast('📍 '+(n||'Takip ettiğin oyuncu')+' şehirden ayrıldı, takip bitti.');return;}
 const px=player.car?player.car.x:player.x,py=player.car?player.car.y:player.y;
 if(Math.hypot(o.x-px,o.y-py)<20){mpTakipBitir();toast('📍 '+o.n+' yanında.','good');return;}
 MP.wp[0]=o.x;MP.wp[1]=o.y;state.wpName=o.n;});
ACTS.mpGit=b=>{const o=OTHERS.get(b.dataset.id);closeScreen();if(o&&mpBilinen(o)&&MODE==='world')mpTakip(o);};

// ---- sohbet
(function(){const st=document.createElement('style');st.textContent=`
#chat{position:fixed;left:14px;bottom:118px;width:min(380px,calc(100% - 28px));z-index:4;font:600 14px/1.4 "Trebuchet MS",sans-serif;pointer-events:none}
#chatlog div{background:rgba(10,14,18,.72);border-radius:3px;padding:3px 9px;margin-top:3px;width:fit-content;max-width:100%;overflow-wrap:anywhere;text-shadow:1px 1px 0 #000;transition:opacity .4s}
#chatlog div.old{opacity:0}#chat.open #chatlog div.old{opacity:1}
#chatlog b{margin-right:6px}#chatlog .sys{color:#aab3bb;font-style:italic}
#chatin{display:none;pointer-events:auto;width:100%;box-sizing:border-box;margin-top:6px;font:600 16px "Trebuchet MS",sans-serif;padding:9px 12px;border-radius:4px;border:2px solid #7fd4ff;background:rgba(13,20,24,.95);color:#fff;outline:none}
#chat.open #chatin{display:block}
#hNet{display:none}#hNet b{color:#7fd4ff}
body.fight #chat,body.cine #chat{display:none}
body.touch #chat{bottom:auto;top:200px;width:calc(55% - 20px)}
#tbO{right:16px;top:394px;width:42px;height:42px;font-size:9px}
`;document.head.appendChild(st);
 const d=document.createElement('div');d.id='chat';d.innerHTML='<div id="chatlog" aria-live="polite"></div><label for="chatin" class="sr" style="position:absolute;left:-9999px">Sohbet mesajı</label><input id="chatin" maxlength="120" autocomplete="off" spellcheck="false" placeholder="Herkese yaz · Enter gönder · Esc kapat">';
 document.body.appendChild(d);
 const hn=document.createElement('div');hn.className='chip';hn.id='hNet';$('hud').appendChild(hn);
 const tb=document.createElement('div');tb.className='tb';tb.id='tbO';tb.textContent='SOHBET';$('touch').appendChild(tb);
 tb.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();chatOpen();});
 const inp=$('chatin');
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){chatSend(inp.value);inp.value='';chatClose();e.preventDefault();}else if(e.key==='Escape'){inp.value='';chatClose();}},true);
 inp.addEventListener('keyup',e=>e.stopPropagation());inp.addEventListener('blur',()=>setTimeout(chatClose,0));})();
function mpUI(){const hn=$('hNet');if(!hn)return;const on=netOn();hn.style.display=on?'':'none';
 if(on)hn.innerHTML=MP.joined?'🌐 <b>'+(mpCount()+1)+'</b> çevrimiçi':'🌐 bağlanıyor…';$('tbO').style.display=on?'':'none';}
function chatOpen(){if(!netOn()){toast('Sohbet için başlık ekranından Google ile giriş yap.');return;}if(MODE!=='world')return;
 for(const k in keys)keys[k]=false;MP.open=true;$('chat').classList.add('open');const i=$('chatin');i.focus();}
function chatClose(){MP.open=false;$('chat').classList.remove('open');const i=$('chatin');if(document.activeElement===i)i.blur();}
// Mesajı sunucu yayınlar (sohbet_yaz): adı ve itibarı profilden okur, hızı sınırlar. Kendi mesajın da yayından gelir.
async function chatSend(t){t=String(t||'').replace(/\s+/g,' ').trim().slice(0,120);if(!t||!netOn())return;const now=performance.now();
 if(now-MP.lastChat<1000){mpSys('Biraz yavaş: saniyede bir mesaj.');return;}MP.lastChat=now;
 try{const r=rpcOk(await NET.sb.rpc('sohbet_yaz',{metin:t}));if(r&&!r.ok)mpSys(r.hata||'Mesaj gönderilemedi.');}
 catch(e){mpSys('Mesaj gönderilemedi: '+e.message);}}
function mpChatIn(p){if(!p||!p.t)return;const mine=!!(NET.user&&p.i===NET.user.id);MP.log.push({n:String(p.n||'?').slice(0,24),t:String(p.t).slice(0,120),k:+p.k||0,me:!!mine,at:performance.now()});chatRender();
 if(!mine&&MODE==='world')tone([1200],0.06,'sine',0.03);}
function mpSys(t){MP.log.push({sys:1,t,at:performance.now()});chatRender();}
function chatRender(){while(MP.log.length>40)MP.log.shift();const el=$('chatlog');if(!el)return;el.innerHTML='';
 for(const m of MP.log.slice(-7)){const d=document.createElement('div');if(m.sys){d.className='sys';d.textContent=m.t;}
  else{const b=document.createElement('b');b.style.color=m.me?'#7fd4ff':kcol(m.k);b.textContent=m.n;d.append(b,document.createTextNode(m.t));}
  d.dataset.at=m.at;el.appendChild(d);}}
setInterval(()=>{const now=performance.now();for(const d of document.querySelectorAll('#chatlog div'))d.classList.toggle('old',now-(+d.dataset.at)>14000);
 if(MP.joined){const n=mpCount()+1,hn=$('hNet');if(hn&&hn.dataset.n!=n){hn.dataset.n=n;mpUI();}}},500);
HOOK.key.push(code=>{if(code==='KeyO')chatOpen();});

// ---- menü: ÇEVRİMİÇİ sekmesi
HOOK.tabs.push(['online','ÇEVRİMİÇİ']);
HOOK.tab.online=()=>{const row=(a,b)=>`<div class="row"><span>${a}</span><span>${b}</span></div>`;
 if(!netOn())return '<p>Diğer oyuncuları görmek ve sohbet etmek için başlık ekranından <b>Google ile giriş yap</b>.</p>'+(NET.google===false?'<div class="sub">Google ile giriş henüz açılmadı.</div>':'');
 const zoneOf=(x,y)=>{let b=null,bd=1e9;for(const d of DISTRICTS){const dd=Math.hypot(d.x-x,d.y-y);if(dd<bd){bd=dd;b=d;}}return b?b.n:'';};
 let h=`<div class="sub">${MP.joined?'Şehirde '+(mpCount()+1)+' oyuncu var.':'Sunucuya bağlanılıyor…'} Sohbet: <kbd>O</kbd>. Birinin yanına gitmek için YANINA GİT'e bas ya da haritada (<kbd>M</kbd>) üstüne tıkla; rota onu takip eder.</div>`;
 h+=row(`<b style="color:#7fd4ff">${esc(NET.prof.name)}</b> (sen) · Sv.${myLvl()}`,esc(zoneOf(player.x,player.y)));
 for(const o of OTHERS.values()){if(!o.told)continue;const d=Math.round(Math.hypot(o.x-player.x,o.y-player.y));
  h+=`<div class="row"><span><b style="color:${kcol(o.k)}">${esc(o.n)}</b> · Sv.${o.l}${o.z?' · ⚔ kavgada':''}<br><small style="color:#aab">${mpBilinen(o)?esc(zoneOf(o.x,o.y))+' · '+d+' m':'konumu bekleniyor'}</small></span>${mpBilinen(o)?`<button class="btn dark" data-act="mpGit" data-id="${esc(o.id)}">📍 ${MP.takip===o.id?'TAKİPTE':'YANINA GİT'}</button>`:''}</div>`;}
 if(!mpCount())h+='<p>Şu an şehirde senden başka kimse yok. Arkadaşına oyunun adresini gönder: <b>karauguz.github.io/tarihi-yarimada</b></p>';
 return h;};

netLoad();
