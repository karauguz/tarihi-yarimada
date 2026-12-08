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
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';s.async=true;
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
 if(error){e.textContent='Kaydedilemedi: '+error.message;return;}
 NET.prof.name=n;NET.naming=false;netTitle();netHooks();toast('Adın artık: '+n,'good');};
addEventListener('keydown',e=>{if(e.target&&e.target.id==='netname'){e.stopPropagation();if(e.key==='Enter')ACTS.netNameSave();if(e.key==='Escape')ACTS.netNameCancel();}},true);

netLoad();
