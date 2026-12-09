'use strict';
// =============================================================== ENVANTER penceresi (I): Knight Online tarzı
// Solda karakter silüeti ve çevresinde kuşanma yuvaları, sağda 6×4 çanta ızgarası, altta statlar, silah kemeri ve zırh.
// Eşyalar sürükle-bırak ile kuşanılır / çıkarılır / çantada yer değiştirir; çift tık varsayılan işi yapar (kuşan, kullan, çıkar);
// tek tık ayrıntı kutusunu açar (dokunmatikte de). Masaüstünde fare üstüne gelince karşılaştırmalı bilgi balonu çıkar.
// Veri modeli mmo.js'tekiyle aynıdır (state.rpg.inv, state.rpg.eq); bu dosya yalnız arayüzdür.
(()=>{
const IKON={musta:'🤜',sopa:'🏏',zincir:'⛓️',baston:'🦯',ceket:'🧥',yelek:'🦺',kaban:'🧥',esofman:'👕',eldiven:'🧤',bandaj:'🩹',
 spor:'👟',postal:'🥾',rugan:'👞',tespih:'📿',nazar:'🧿',kolye:'🪙',gozluk:'🕶️',cay:'🍵',simit:'🥯',lokum:'🍬',elma:'🍎',peynir:'🥪',borek:'🥧'};
const YUVA_IKON={silah:'🤜',ust:'🧥',el:'🧤',ayak:'👟',aks:'📿'};
// silüet üzerindeki yerleri (yüzde): takı boyunda, üst gövdede, silah sağ elde, eller sol elde, ayak aşağıda
const YER={aks:[50,17],ust:[50,40],silah:[83,50],el:[17,50],ayak:[50,76]};
const SILAH_AD={tabanca:['🔫','Tabanca','1'],m16:['🪖','M16','2'],bomba:['💣','El bombası','3'],rpg:['🚀','RPG','4']};
const E={sec:null,surukle:null};
const ikon=it=>IKON[it.k]||'❔';
const rar=it=>it.q!=null?RAR[0]:RAR[it.r];
const esya=kaynak=>{const r=rpg();if(!kaynak)return null;const[t,v]=kaynak.split(':');return t==='bag'?r.inv[+v]:r.eq[v];};
const acik=()=>MODE==='screen'&&!!scrEl.querySelector('.env');

const st=document.createElement('style');st.textContent=`
.panel.envp{max-width:min(960px,96vw);padding:14px 16px}
.env{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:14px;font:14px/1.35 "Trebuchet MS",sans-serif;color:#e8e2d2;user-select:none;-webkit-user-select:none}
.env-ust{grid-column:1/-1;display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid #2c3740;padding-bottom:8px}
.env-ust h2{margin:0;font:400 24px Impact,"Arial Black",sans-serif;letter-spacing:2px;color:#ffd84a}
.env-ust .bilgi{display:flex;gap:14px;flex-wrap:wrap;flex:1;color:#c9d1d9;font-weight:700}
.env-ust .bilgi b{color:#ffd84a}
.env-kapat{width:36px;height:36px;border:0;border-radius:6px;background:#2a333b;color:#fff;font:700 18px sans-serif;cursor:pointer}
.env-kapat:hover{background:#e64a3c}
.doll{position:relative;aspect-ratio:7/8;background:radial-gradient(ellipse at 50% 45%,#22303a 0%,#10161b 75%);border:1px solid #2c3740;border-radius:8px;overflow:hidden}
.doll svg{position:absolute;inset:6% 18%;width:64%;height:88%;opacity:.55}
.yv{position:absolute;width:56px;height:56px;transform:translate(-50%,-50%)}
.hucre{position:relative;width:100%;height:100%;border:2px solid #34414c;border-radius:7px;background:rgba(10,14,18,.82);display:flex;align-items:center;justify-content:center;font-size:30px;cursor:pointer;box-sizing:border-box;touch-action:none}
.hucre.dolu{border-color:var(--rc);box-shadow:inset 0 0 14px color-mix(in srgb,var(--rc) 35%,transparent)}
.hucre.bos{color:#3d4a55;font-size:24px;filter:grayscale(1);opacity:.6}
.hucre.sec{outline:3px solid #ffd84a;outline-offset:1px}
.hucre.hedef{border-color:#4fd06a;background:rgba(79,208,106,.18)}
.hucre .ad{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);font:700 10px "Trebuchet MS",sans-serif;color:#8b96a0;white-space:nowrap;letter-spacing:.5px}
.hucre .q{position:absolute;right:3px;bottom:1px;font:700 12px "Trebuchet MS",sans-serif;color:#fff;text-shadow:0 0 3px #000}
.hucre .lk{position:absolute;left:3px;top:1px;font-size:10px}
.zirh{position:absolute;left:8px;right:8px;bottom:8px;height:8px;border-radius:4px;background:#1d262d;overflow:hidden}
.zirh i{display:block;height:100%;background:#41a0ff}
.zirh-et{position:absolute;left:10px;bottom:18px;font:700 11px "Trebuchet MS",sans-serif;color:#7fc0ff}
.sag{display:flex;flex-direction:column;gap:10px;min-width:0}
.bas3{display:flex;justify-content:space-between;align-items:baseline;font:400 15px Impact,sans-serif;letter-spacing:1.5px;color:#ffd84a;margin:0}
.bas3 small{font:700 12px "Trebuchet MS",sans-serif;color:#8b96a0;letter-spacing:0}
.canta{display:grid;grid-template-columns:repeat(6,minmax(0,62px));gap:6px}
.canta .hucre{aspect-ratio:1;height:auto}
.detay{min-height:84px;background:#10161b;border:1px solid #2c3740;border-radius:8px;padding:10px 12px;display:flex;gap:12px;align-items:flex-start}
.detay .bk{font-size:38px;line-height:1}
.detay .ic{flex:1;min-width:0}
.detay b{display:block;font-size:16px}
.detay .rr{font:700 12px "Trebuchet MS",sans-serif}
.detay .bn{color:#c9d1d9;font-size:13px;margin-top:2px}
.detay .bos-not{color:#8b96a0;font-size:13px}
.detay .dg{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
.detay button,.statlar button{min-height:34px;padding:0 14px;border:0;border-radius:5px;background:#2a333b;color:#eee;font:400 13px Impact,sans-serif;letter-spacing:1px;cursor:pointer}
.detay button.y{background:#ffd84a;color:#141b21}
.detay button:hover{filter:brightness(1.15)}
.up{color:#4fd06a}.down{color:#e64a3c}
.sol{display:flex;flex-direction:column;gap:8px;min-width:0}
.mini{display:flex;flex-direction:column;gap:2px;font-size:11px;min-width:84px}.mini .cubuk{display:block;margin:0;height:6px}
.statlar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.sk{background:#10161b;border:1px solid #2c3740;border-radius:6px;padding:4px 8px;display:flex;align-items:center;gap:6px}
.sk span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 11px "Trebuchet MS",sans-serif;color:#8b96a0;letter-spacing:.5px}
.sk b{font:400 18px Impact,sans-serif;color:#fff}
.sk em{font-style:normal;font-size:11px;color:#4fd06a}
.statlar button{min-height:24px;width:24px;padding:0;background:#ffd84a;color:#141b21;font-size:16px}
.statlar button:disabled{background:#2a333b;color:#55606a;cursor:default}
.cubuk{height:10px;border-radius:5px;background:#1d262d;overflow:hidden;margin:3px 0 8px}
.cubuk i{display:block;height:100%}
.bas3+.statlar,.bas3+.canta,.bas3+.kemer{margin-top:-4px}
.kemer{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.kemer .hucre{height:48px;font-size:22px;cursor:default}
.kemer .hucre.yok{opacity:.28;filter:grayscale(1)}
.kemer .hucre.elde{border-color:#ffd84a}
.kemer .tus{position:absolute;left:4px;top:2px;font:700 10px "Trebuchet MS",sans-serif;color:#8b96a0}
.ipucu{color:#8b96a0;font-size:12px}
#envBalon{position:fixed;z-index:20;pointer-events:none;max-width:260px;background:rgba(10,14,18,.96);border:1px solid var(--rc,#34414c);border-radius:7px;padding:8px 10px;font:13px/1.35 "Trebuchet MS",sans-serif;color:#e8e2d2;display:none;box-shadow:0 6px 20px rgba(0,0,0,.6)}
#envBalon b{display:block;color:var(--rc,#fff);font-size:14px}
#envHayalet{position:fixed;z-index:21;pointer-events:none;width:56px;height:56px;margin:-28px 0 0 -28px;display:flex;align-items:center;justify-content:center;font-size:32px;border:2px solid #ffd84a;border-radius:8px;background:rgba(10,14,18,.85);display:none}
@media(max-width:720px){.env{grid-template-columns:1fr}.env-ust .bilgi{order:3;flex-basis:100%;gap:10px}.doll{max-width:300px;width:100%;margin:0 auto}.statlar{grid-template-columns:repeat(2,minmax(0,1fr))}.yv{width:54px;height:54px}}
`;document.head.appendChild(st);
const balon=document.createElement('div');balon.id='envBalon';document.body.appendChild(balon);
const hayalet=document.createElement('div');hayalet.id='envHayalet';document.body.appendChild(hayalet);

// silüet (basit insan)
const SILUET=`<svg viewBox="0 0 100 140" aria-hidden="true"><g fill="#3b4b57"><circle cx="50" cy="16" r="11"/><path d="M33 31h34l9 40-8 2-6-26v34l4 52h-11l-5-44-5 44H34l4-52V47l-6 26-8-2z"/></g></svg>`;

function hucre(it,kaynak,bosIkon,ad){const sec=E.sec===kaynak;
 if(!it)return`<div class="hucre bos${sec?' sec':''}" data-kay="${kaynak}" data-drop="${kaynak}">${bosIkon||''}${ad?`<span class="ad">${ad}</span>`:''}</div>`;
 const R_=rar(it);return`<div class="hucre dolu${sec?' sec':''}" style="--rc:${R_.c}" data-kay="${kaynak}" data-drop="${kaynak}" data-ipucu="${kaynak}">${ikon(it)}${it.q!=null?`<span class="q">${it.q}</span>`:''}${it.sid?'<span class="lk" title="Hesap eşyası">🔒</span>':''}${ad?`<span class="ad">${ad}</span>`:''}</div>`;}

function fark(it){// çantadaki eşyayı aynı yuvadaki kuşanılanla karşılaştır
 const T=ITEMS[it.k];if(!T||!T.s)return'';const o=rpg().eq[T.s],a=it.b||{},b=(o&&o.b)||{},ks=new Set([...Object.keys(a),...Object.keys(b)]);
 const p=[];for(const k of ks){const d=(a[k]||0)-(b[k]||0);if(d)p.push(`<span class="${d>0?'up':'down'}">${d>0?'+':''}${d} ${SN[k]}</span>`);}
 return o?(p.length?'Kuşanılana göre: '+p.join(' · '):'Kuşanılanla aynı'):'Bu yuva boş: kuşanınca '+(bonusTxt(a)||'—');}

function bilgi(it,kaynak){const T=ITEMS[it.k],R_=rar(it),takili=kaynak.startsWith('eq:');
 const satir=it.q!=null?T.d:bonusTxt(it.b)||'Ek özellik yok';
 return{T,R_,html:`<b style="color:${R_.c}">${hx(T.n)}${it.q!=null?' ×'+it.q:''}</b><span class="rr" style="color:${R_.c}">${it.q!=null?'Yiyecek':R_.n+' · '+(SLOTS.find(s=>s[0]===T.s)||['',''])[1]}</span>
  <div class="bn">${satir}</div>${!takili&&T.s?`<div class="bn">${fark(it)}</div>`:''}<div class="bn" style="color:#8b96a0">Değeri ≈ ₺${itemValue(it)}${it.sid?' · hesap eşyası (pazarda satılır)':''}</div>`};}

function ciz(){if(!acik())return;const r=rpg(),t=totals(),need=xpNeed(r.lvl),kt=karmaTier(r.karma);applyPerks();
 const hp=Math.round(player.hp),xp=r.lvl>=MAXLVL?100:Math.round(r.xp/need*100);
 let h=`<div class="env"><div class="env-ust"><h2>ENVANTER</h2><div class="bilgi"><span>SEVİYE <b>${r.lvl}</b></span>`
  +`<span class="mini" title="Can"><span>CAN ${hp}/${PERK.hp}</span><i class="cubuk"><i style="width:${Math.round(hp/PERK.hp*100)}%;background:#e64a3c"></i></i></span>`
  +`<span class="mini" title="Deneyim"><span>XP ${r.lvl>=MAXLVL?'tam':r.xp+'/'+need}</span><i class="cubuk"><i style="width:${xp}%;background:#ffd84a"></i></i></span>`
  +`<span>₺ <b>${state.money.toLocaleString('tr-TR')}</b></span><span>İtibar <b style="color:${kt.c}">${kt.n}</b></span></div><button class="env-kapat" data-env="kapat" aria-label="Kapat (I)">✕</button></div>`;
 // sol: silüet, yuvalar, yelek, silah kemeri, özellikler
 h+=`<div class="sol"><div class="doll">${SILUET}`;
 for(const[s,n]of SLOTS){const[x,y]=YER[s];h+=`<div class="yv" style="left:${x}%;top:${y}%">${hucre(r.eq[s],'eq:'+s,YUVA_IKON[s],n)}</div>`;}
 const z=Math.round(state.zirh||0);h+=`<span class="zirh-et">🛡 Yelek ${z} / 100</span><div class="zirh" title="Kurşun geçirmez yelek"><i style="width:${z}%"></i></div></div>`;
 h+=`<p class="bas3">SİLAH KEMERİ <small>1–4 tuşları</small></p><div class="kemer">`;
 const elde=window.SILAH&&SILAH.S?SILAH.S.elde:null;
 for(const k in SILAH_AD){const[ic,ad,tus]=SILAH_AD[k],var_=!!(state.silah&&state.silah[k]);h+=`<div class="hucre ${var_?'dolu':'yok'}${elde===k?' elde':''}" style="--rc:#8b96a0" title="${ad}${var_?'':' (yok)'}"><span class="tus">${tus}</span>${ic}</div>`;}
 h+='</div>';
 h+=`<p class="bas3">ÖZELLİKLER <small>${r.pts?`<b style="color:#ffd84a">${r.pts} puan dağıtılabilir</b>`:'her seviye +3 puan'}</small></p><div class="statlar">`;
 for(const[k,n,d]of STATS){const es=t[k]-r.st[k];h+=`<div class="sk" title="${n}: ${hx(d)}"><span>${SN[k]}</span><b>${t[k]}</b>${es?`<em>${es>0?'+':''}${es}</em>`:''}<button data-env="plus" data-s="${k}" aria-label="${n} +1" ${r.pts?'':'disabled'}>+</button></div>`;}
 h+=`<div class="sk" title="Eşya düşme şansı"><span>ŞANS</span><b>${t.sans}</b></div><div class="sk" title="Çarşı fiyatları"><span>KARİZMA</span><b>${t.kar}</b></div></div>`;
 h+='</div>';
 // sağ: çanta ve ayrıntı
 h+=`<div class="sag"><p class="bas3">ÇANTA <small>${r.inv.length} / ${BAG} · sürükle-bırak ile kuşan, çift tıkla kullan</small></p><div class="canta">`;
 for(let i=0;i<BAG;i++)h+=hucre(r.inv[i],'bag:'+i);
 h+='</div><div class="detay">';
 const it=esya(E.sec);
 if(it){const{T,html}=bilgi(it,E.sec),takili=E.sec.startsWith('eq:');
  h+=`<span class="bk">${ikon(it)}</span><div class="ic">${html}<div class="dg">`;
  if(takili)h+=`<button class="y" data-env="cikar">ÇIKAR</button>`;
  else if(T.use)h+=`<button class="y" data-env="kullan">KULLAN</button><button data-env="at">AT</button>`;
  else h+=`<button class="y" data-env="kusan">KUŞAN</button><button data-env="at">AT</button>`;
  h+='</div></div>';}
 else h+=`<span class="bk" style="opacity:.3">🎒</span><div class="ic"><b>Bir eşya seç</b><div class="bos-not">Eşyaya tıkla, ayrıntısı burada çıkar. Çantadan karakterin üstündeki yuvaya sürükleyince kuşanırsın, yuvadan çantaya sürükleyince çıkarırsın. Riskli semtlerdeki çeteler eşya düşürür.</div></div>`;
 h+='</div></div></div>';
 scrEl.querySelector('.panel').innerHTML=h;}

function ac(){if(MODE!=='world')return;E.sec=null;E.acT=performance.now();showScreen('<div class="env"></div>');scrEl.querySelector('.panel').classList.add('envp');ciz();}
function kapat(){balon.style.display='none';hayalet.style.display='none';E.surukle=null;if(acik())closeScreen();}
window.ENVANTER={ac,kapat,acik};

// ---------------------------------------------------------------- işler
function kusan(i){const r=rpg(),it=r.inv[i];if(!it||!ITEMS[it.k].s)return false;const s=ITEMS[it.k].s;r.inv.splice(i,1);if(r.eq[s])r.inv.splice(i,0,r.eq[s]);r.eq[s]=it;
 applyPerks();save();hudRpg();tone([440,660],0.12,'triangle',0.05);E.sec='eq:'+s;return true;}
function cikar(s,hedef){const r=rpg(),it=r.eq[s];if(!it)return false;if(r.inv.length>=BAG){toast('Çanta dolu, önce bir eşya at.','bad');return false;}
 delete r.eq[s];if(hedef!=null&&hedef<=r.inv.length)r.inv.splice(hedef,0,it);else r.inv.push(it);applyPerks();save();hudRpg();tone([660,440],0.1,'triangle',0.04);E.sec='bag:'+r.inv.indexOf(it);return true;}
function at(i){const r=rpg(),it=r.inv[i];if(!it)return;if(it.sid){toast('Hesap eşyası atılamaz: Kapalıçarşı’da esnafa sat ya da pazara koy.','bad');return;}
 if((it.r>0||it.q>1)&&!confirm((it.q!=null?itemName(it)+' ×'+it.q:RAR[it.r].n+' eşya '+itemName(it))+' atılsın mı? Geri gelmez.'))return;r.inv.splice(i,1);save();E.sec=null;}
function varsayilan(kay){const[t,v]=kay.split(':'),it=esya(kay);if(!it)return;
 if(t==='eq')cikar(v);else if(ITEMS[it.k].use){if(useItem(+v)){const r=rpg();E.sec=r.inv[+v]&&r.inv[+v].k===it.k?kay:null;}}else kusan(+v);ciz();}
function birak(kay,hedef){if(!hedef||kay===hedef)return;const r=rpg(),[t1,v1]=kay.split(':'),[t2,v2]=hedef.split(':'),it=esya(kay);if(!it)return;
 if(t1==='bag'&&t2==='eq'){const T=ITEMS[it.k];if(T.s!==v2){toast(T.s?'Bu eşya '+(SLOTS.find(s=>s[0]===T.s)||['',''])[1]+' yuvasına takılır.':'Bu eşya kuşanılmaz.','bad');return;}kusan(+v1);}
 else if(t1==='eq'&&t2==='bag'){const hd=+v2,tgt=r.inv[hd];if(tgt&&ITEMS[tgt.k].s===v1){kusan(hd);}else cikar(v1,hd);}
 else if(t1==='bag'&&t2==='bag'){const a=+v1,b=Math.min(+v2,r.inv.length-1);if(a===b)return;const[x]=r.inv.splice(a,1);r.inv.splice(b,0,x);save();E.sec='bag:'+b;}
 ciz();}

// ---------------------------------------------------------------- girdi: tık, çift tık, sürükle-bırak, balon
let sonTik={kay:null,t:0};
scrEl.addEventListener('click',e=>{if(!acik())return;const b=e.target.closest('[data-env]');if(!b)return;e.stopPropagation();audio();const r=rpg(),[t,v]=(E.sec||':').split(':');
 const a=b.dataset.env;
 if(a==='kapat')kapat();
 else if(a==='plus'){if(r.pts>0){r.st[b.dataset.s]++;r.pts--;applyPerks();save();hudRpg();ciz();}}
 else if(a==='kusan'&&t==='bag'){kusan(+v);ciz();}
 else if(a==='cikar'&&t==='eq'){cikar(v);ciz();}
 else if(a==='kullan'&&t==='bag'){varsayilan(E.sec);}
 else if(a==='at'&&t==='bag'){at(+v);ciz();}});
scrEl.addEventListener('pointerdown',e=>{if(!acik())return;const c=e.target.closest('.hucre[data-kay]');if(!c)return;
 const kay=c.dataset.kay;if(!esya(kay)){E.sec=null;ciz();return;}e.preventDefault();
 E.surukle={kay,x:e.clientX,y:e.clientY,id:e.pointerId,tasindi:false};});
addEventListener('pointermove',e=>{const s=E.surukle;
 if(s&&s.id===e.pointerId){if(!s.tasindi&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>6){s.tasindi=true;const it=esya(s.kay);hayalet.textContent=it?ikon(it):'';hayalet.style.display='flex';balon.style.display='none';
   const T=it&&ITEMS[it.k];if(T&&T.s&&s.kay.startsWith('bag:'))scrEl.querySelector(`[data-drop="eq:${T.s}"]`)?.classList.add('hedef');}
  if(s.tasindi){hayalet.style.left=e.clientX+'px';hayalet.style.top=e.clientY+'px';}return;}
 if(!acik()||e.pointerType!=='mouse'){balon.style.display='none';return;}
 const c=e.target.closest&&e.target.closest('[data-ipucu]');if(!c){balon.style.display='none';return;}
 const it=esya(c.dataset.ipucu);if(!it){balon.style.display='none';return;}const{R_,html}=bilgi(it,c.dataset.ipucu);
 balon.style.setProperty('--rc',R_.c);balon.innerHTML=html;balon.style.display='block';
 const bw=balon.offsetWidth,bh=balon.offsetHeight;balon.style.left=Math.min(innerWidth-bw-8,e.clientX+16)+'px';balon.style.top=Math.min(innerHeight-bh-8,e.clientY+14)+'px';});
addEventListener('pointerup',e=>{const s=E.surukle;if(!s||s.id!==e.pointerId)return;E.surukle=null;hayalet.style.display='none';
 scrEl.querySelectorAll('.hedef').forEach(x=>x.classList.remove('hedef'));
 if(s.tasindi){const el=document.elementFromPoint(e.clientX,e.clientY),d=el&&el.closest&&el.closest('[data-drop]');birak(s.kay,d&&d.dataset.drop);return;}
 // tık / çift tık
 const now=performance.now();if(sonTik.kay===s.kay&&now-sonTik.t<350){sonTik.kay=null;varsayilan(s.kay);return;}
 sonTik={kay:s.kay,t:now};E.sec=E.sec===s.kay?null:s.kay;ciz();});
addEventListener('pointercancel',()=>{E.surukle=null;hayalet.style.display='none';});
// I ve Esc kapatır (oyunun kendi Esc'i de ekranı kapatır)
addEventListener('keydown',e=>{if(!acik())return;if(e.code==='KeyI'){if(e.repeat||performance.now()-(E.acT||0)<120)return;e.preventDefault();e.stopImmediatePropagation();kapat();}else if(e.code==='Escape'){balon.style.display='none';}},true);
// ekran başka bir şeyle değişince balonu gizle
new MutationObserver(()=>{if(!acik()){balon.style.display='none';hayalet.style.display='none';}}).observe(scrEl,{childList:true,attributes:true,attributeFilter:['class']});
})();
