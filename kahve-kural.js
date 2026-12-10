'use strict';
// =============================================================== kahvehane kuralları: tavla, ihaleli batak, 101 okey
// Bu dosya hem tarayıcıda (çevrimdışı masa, botlar, ipuçları) hem sunucuda (supabase/functions/kahve) çalışır.
// Kuralların tek kaynağı burasıdır: sunucu hamleyi bu dosyayla doğrular, tarayıcı aynı dosyayla çizer ve bot oynatır.
// Durum (st) düz JSON'dur; zar ve karıştırma durumun içindeki tohumla (st.r) yapılır, böylece sunucu durumu saklayıp
// sonraki istekte kaldığı yerden sürdürebilir. Gizli bilgi (eller, deste) yalnız gorunum(st, koltuk) ile süzülerek dışarı çıkar.
//
// Ortak arayüz (K.OYUN[tur]):
//   n                     koltuk sayısı
//   yeni(tohum)           yeni oyun durumu
//   kim(st)               sıradaki koltuk (oyun bittiyse -1)
//   hamle(st, k, h)       k koltuğunun hamlesi; {ok:true} ya da {ok:false, hata}
//   bot(st, k)            k koltuğu için bir hamle önerir (zaman aşımında ve çırakta)
//   gorunum(st, k)        k koltuğunun gördüğü durum (k = -1: seyirci)
//   sure(st)              sıradaki hamle için tanınan süre (ms)
// Masa (koltuklar, otomatik başlama, zaman aşımı, çırak) en alttaki K.masa* fonksiyonlarındadır.
(function(kok){
const K={};

// ---------------------------------------------------------------- ortak yardımcılar
function rnd(st){let t=(st.r=(st.r+0x6D2B79F5)|0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
function kar(st,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(st)*(i+1));const x=a[i];a[i]=a[j];a[j]=x;}return a;}
// olay: herkesin gördüğü kayıt. ozel = {k, e}: yalnız k koltuğunun gördüğü ek alanlar (çekilen taş gibi).
function olay(st,o,ozel){o.n=++st.on;if(ozel)o._o=ozel;st.ol.push(o);if(st.ol.length>80)st.ol.shift();}
function olaylar(st,k){return st.ol.map(o=>{const a=Object.assign({},o);delete a._o;if(o._o&&o._o.k===k)Object.assign(a,o._o.e);return a;});}
const kopya=o=>JSON.parse(JSON.stringify(o));
const hata=m=>({ok:false,hata:m});
const TAMAM={ok:true};
K.kopya=kopya;

// =============================================================== TAVLA
// Tahta her oyuncu için kendi gözünden tutulur: b[k][p] = k'nin p uzaklığındaki pul sayısı.
// p = 1..24 tahta, 25 = kırık (bar), 0 = toplanan. Rakibin p uzaklığı benim 25-p uzaklığımdır.
// Kahvehane usulü: açılışta herkes bir zar atar, büyük atan iki zarı yeniden atarak başlar. Mars 2 sayı, 3 sayı alan kazanır.
const TV={ad:'Tavla',n:2,hedef:3,
 yeni(tohum){const st={tur:'tavla',n:2,r:tohum|0,on:0,ol:[],puan:[0,0],el:0,hedef:TV.hedef,bitti:false,sonuc:null};TV.elBasla(st);return st;},
 elBasla(st){st.el++;const b=()=>{const a=Array(26).fill(0);a[24]=2;a[13]=5;a[8]=3;a[6]=5;return a;};
  st.b=[b(),b()];st.zar=[];st.kalan=[];st.once=null;st.faz='zar';
  let a,c;do{a=1+Math.floor(rnd(st)*6);c=1+Math.floor(rnd(st)*6);}while(a===c);
  st.sira=a>c?0:1;olay(st,{t:'acilis',z:[a,c],sira:st.sira,el:st.el});},
 kim:st=>st.bitti?-1:st.sira,
 sure:st=>st.faz==='zar'?15000:30000,
 // tek pulu p'den d zarıyla oynat: varılacak uzaklık ya da null
 tek(a,o,p,d){if(!(a[p]>0))return null;if(a[25]>0&&p!==25)return null;const h=p-d;
  if(h>=1)return o[25-h]>=2?null:h;
  for(let q=7;q<=25;q++)if(a[q]>0)return null;           // toplamak için hepsi evde olmalı
  if(h===0)return 0;
  for(let q=p+1;q<=6;q++)if(a[q]>0)return null;           // büyük zarla toplama: daha geride pul yoksa
  return 0;},
 uygula(a,o,p,h){a=a.slice();o=o.slice();a[p]--;let kir=false;if(h>=1){if(o[25-h]===1){o[25-h]=0;o[25]++;kir=true;}a[h]++;}else a[0]++;return{a,o,kir};},
 enUzun(a,o,kalan,memo){const key=a.join()+'|'+o.join()+'|'+kalan.join();if(memo.has(key))return memo.get(key);let en=0;
  const gor=new Set();for(let i=0;i<kalan.length;i++){const d=kalan[i];if(gor.has(d))continue;gor.add(d);
   for(let p=25;p>=1;p--){const h=TV.tek(a,o,p,d);if(h==null)continue;const u=TV.uygula(a,o,p,h),k2=kalan.slice();k2.splice(i,1);
    en=Math.max(en,1+TV.enUzun(u.a,u.o,k2,memo));if(en===kalan.length)break;}if(en===kalan.length)break;}
  memo.set(key,en);return en;},
 // kuralın izin verdiği ilk hamleler: zarların en çoğunu kullanan bir dizinin başı olmalı; tek zar kullanılabiliyorsa büyüğü
 yasal(st,k){if(st.faz!=='oyna'||st.sira!==k)return[];const a=st.b[k],o=st.b[1-k],kalan=st.kalan,memo=new Map();
  const M=TV.enUzun(a,o,kalan,memo);if(!M)return[];let out=[];const gor=new Set();
  for(let i=0;i<kalan.length;i++){const d=kalan[i];if(gor.has(d))continue;gor.add(d);const k2=kalan.slice();k2.splice(i,1);
   for(let p=25;p>=1;p--){const h=TV.tek(a,o,p,d);if(h==null)continue;const u=TV.uygula(a,o,p,h);if(1+TV.enUzun(u.a,u.o,k2,memo)===M)out.push({p,d,h,kir:u.kir});}}
  if(M===1&&kalan.length===2&&kalan[0]!==kalan[1]){const b=Math.max(kalan[0],kalan[1]);if(out.some(m=>m.d===b))out=out.filter(m=>m.d===b);}
  return out;},
 hamle(st,k,h){if(st.bitti)return hata('Oyun bitti.');if(st.sira!==k)return hata('Sıra sende değil.');
  if(h.t==='zar'){if(st.faz!=='zar')return hata('Zar atıldı.');const a=1+Math.floor(rnd(st)*6),c=1+Math.floor(rnd(st)*6);
   st.zar=[a,c];st.kalan=a===c?[a,a,a,a]:[a,c];st.faz='oyna';st.once={b:kopya(st.b),kalan:st.kalan.slice()};
   olay(st,{t:'zar',k,z:[a,c]});if(!TV.yasal(st,k).length){olay(st,{t:'gecti',k});TV.siraGec(st);}return TAMAM;}
  if(h.t==='oyna'){if(st.faz!=='oyna')return hata('Önce zar at.');const m=TV.yasal(st,k).find(m=>m.p===+h.p&&m.d===+h.d);
   if(!m)return hata('Bu pul o zarla oynanmaz.');const u=TV.uygula(st.b[k],st.b[1-k],m.p,m.h);st.b[k]=u.a;st.b[1-k]=u.o;
   st.kalan.splice(st.kalan.indexOf(m.d),1);olay(st,{t:'pul',k,p:m.p,h:m.h,d:m.d,kir:u.kir});
   if(st.b[k][0]===15)return TV.elBitti(st,k),TAMAM;
   if(!st.kalan.length||!TV.yasal(st,k).length)TV.siraGec(st);return TAMAM;}
  if(h.t==='geri'){if(st.faz!=='oyna'||!st.once||st.kalan.length===st.once.kalan.length)return hata('Geri alınacak hamle yok.');
   st.b=kopya(st.once.b);st.kalan=st.once.kalan.slice();olay(st,{t:'geri',k});return TAMAM;}
  return hata('Bilinmeyen hamle.');},
 siraGec(st){st.sira=1-st.sira;st.faz='zar';st.kalan=[];st.once=null;},
 elBitti(st,k){const o=1-k,mars=st.b[o][0]===0,p=mars?2:1;st.puan[k]+=p;olay(st,{t:'el_bitti',kazanan:k,puan:p,mars,toplam:st.puan.slice()});
  if(st.puan[k]>=st.hedef){st.bitti=true;st.sonuc={sira:[k,o],puan:st.puan.slice()};olay(st,{t:'oyun_bitti',sira:[k,o]});return;}
  TV.elBasla(st);},
 // ---- bot: zarların bütün yasal dizilerini dener, sonucu puanlar
 diziler(a,o,kalan){const memo=new Map(),M=TV.enUzun(a,o,kalan,memo),son=new Map();if(!M)return[];
  const git=(a,o,kalan,yol)=>{if(yol.length===M){const key=a.join()+'|'+o.join()+(M===1?'|'+yol[0].d:'');if(!son.has(key))son.set(key,{yol,a,o});return;}
   const gor=new Set();for(let i=0;i<kalan.length;i++){const d=kalan[i];if(gor.has(d))continue;gor.add(d);const k2=kalan.slice();k2.splice(i,1);
    for(let p=25;p>=1;p--){const h=TV.tek(a,o,p,d);if(h==null)continue;const u=TV.uygula(a,o,p,h);if(1+TV.enUzun(u.a,u.o,k2,memo)<M-yol.length)continue;
     git(u.a,u.o,k2,yol.concat([{p,d,h}]));if(son.size>400)return;}}};
  git(a,o,kalan,[]);let out=[...son.values()];
  if(M===1&&kalan.length===2&&kalan[0]!==kalan[1]){const b=Math.max(...kalan);if(out.some(x=>x.yol[0].d===b))out=out.filter(x=>x.yol[0].d===b);}
  return out;},
 deger(a,o){let pip=0,opip=0;for(let p=1;p<=25;p++){pip+=p*a[p];opip+=p*o[p];}
  let temas=false;{let enUzakRakip=0;for(let q=1;q<=25;q++)if(o[q]>0)enUzakRakip=Math.max(enUzakRakip,25-q);for(let p=1;p<=25;p++)if(a[p]>0&&p>enUzakRakip){temas=true;break;}}
  let s=(opip-pip)+a[0]*6;if(!temas)return s+a[0]*4;
  for(let p=1;p<=24;p++){
   if(a[p]>=2){s+=p<=6?7:p<=9?4:2;if(a[p+1]>=2&&p<=11)s+=3;}           // kapı ve ardışık kapılar
   if(a[p]===1){let risk=0;for(let x=0;x<p;x++){const q=25-x,n=x===0?o[25]:o[q];if(!n)continue;const fark=p-x;risk+=fark<=6?11:fark<=12?3:0;}
    s-=Math.min(36,risk)/36*(10+(25-p)*0.6);}}
  s+=o[25]*9-a[25]*9;for(let p=1;p<=6;p++)if(a[p]>=2&&o[25])s+=3;return s;},
 bot(st,k){if(st.faz==='zar')return{t:'zar'};const D=TV.diziler(st.b[k],st.b[1-k],st.kalan);if(!D.length)return{t:'zar'};
  let en=D[0],ed=-1e9;for(const x of D){const v=TV.deger(x.a,x.o);if(v>ed){ed=v;en=x;}}const m=en.yol[0];return{t:'oyna',p:m.p,d:m.d};},
 gorunum(st,k){return{tur:'tavla',n:2,el:st.el,hedef:st.hedef,puan:st.puan,sira:st.sira,faz:st.faz,zar:st.zar,kalan:st.kalan,b:st.b,
  yasal:st.bitti?[]:TV.yasal(st,st.sira),geriVar:!!(st.once&&st.kalan.length<st.once.kalan.length),bitti:st.bitti,sonuc:st.sonuc,olay:olaylar(st,k)};}
};

// =============================================================== İHALELİ BATAK (tekli, 4 kişi)
// Kart "M14" gibi yazılır: renk (M maça, K kupa, S sinek, R karo) + değer (2..14, 14 = as).
// İhale en az 5. Herkes pas geçerse son kalan en azından 5'e mecbur. İhaleyi alan kozu seçer ve ilk eli açar.
// Renk izlenir ve yerdeki en büyüğü geçmek zorunludur (yükseltme); renk yoksa koz çakılır, yerde koz varsa üstüne çıkılır.
// Koz çakılmadan kozla el açılmaz (elde başka renk varsa). Puan: ihaleyi tutturan aldığı el kadar, batan ihalesi kadar eksi;
// ötekiler aldıkları el kadar. 5 el oynanır, en çok puan toplayan kazanır.
const RENK=['M','K','S','R'],RENK_AD={M:'Maça',K:'Kupa',S:'Sinek',R:'Karo'};
const kr=c=>c[0],kd=c=>+c.slice(1);
const BT={ad:'Batak',n:4,elSayisi:5,enAz:5,
 yeni(tohum){const st={tur:'batak',n:4,r:tohum|0,on:0,ol:[],puan:[0,0,0,0],el:0,elSayisi:BT.elSayisi,dagitan:3,bitti:false,sonuc:null,cetele:[]};BT.elBasla(st);return st;},
 sirala:el=>el.sort((a,b)=>RENK.indexOf(kr(a))-RENK.indexOf(kr(b))||kd(b)-kd(a)),
 elBasla(st){st.el++;st.dagitan=(st.dagitan+1)%4;const d=[];for(const r of RENK)for(let s=2;s<=14;s++)d.push(r+s);kar(st,d);
  st.eller=[0,1,2,3].map(i=>BT.sirala(d.slice(i*13,i*13+13)));st.faz='ihale';st.sira=(st.dagitan+1)%4;
  st.ihale={en:0,kim:-1,pas:[false,false,false,false],soz:[null,null,null,null]};st.koz=null;st.kozKirik=false;st.yer=[];st.sonYer=null;st.alinan=[0,0,0,0];
  olay(st,{t:'dagit',el:st.el,dagitan:st.dagitan,sira:st.sira});},
 kim:st=>st.bitti?-1:st.sira,
 sure:st=>st.faz==='oyun'?20000:25000,
 zorunlu(st,k){const I=st.ihale;return I.en===0&&I.pas.filter(Boolean).length===3&&!I.pas[k];},
 gecerli(st,k){const el=st.eller[k],yer=st.yer,koz=st.koz;
  if(!yer.length){const kozsuz=el.filter(c=>kr(c)!==koz);return(!st.kozKirik&&kozsuz.length)?kozsuz:el.slice();}
  const L=kr(yer[0].c),ayni=el.filter(c=>kr(c)===L),kozluYer=yer.some(y=>kr(y.c)===koz);
  if(ayni.length){if(L!==koz&&kozluYer)return ayni;const en=Math.max(...yer.filter(y=>kr(y.c)===L).map(y=>kd(y.c))),ust=ayni.filter(c=>kd(c)>en);return ust.length?ust:ayni;}
  const kozlar=el.filter(c=>kr(c)===koz);
  if(kozlar.length){if(!kozluYer)return kozlar;const en=Math.max(...yer.filter(y=>kr(y.c)===koz).map(y=>kd(y.c))),ust=kozlar.filter(c=>kd(c)>en);return ust.length?ust:kozlar;}
  return el.slice();},
 kazanan(yer,koz){let b=yer[0];for(const y of yer.slice(1)){const br=kr(b.c),yr=kr(y.c);if(yr===br&&kd(y.c)>kd(b.c))b=y;else if(yr===koz&&br!==koz)b=y;}return b.k;},
 hamle(st,k,h){if(st.bitti)return hata('Oyun bitti.');if(st.sira!==k)return hata('Sıra sende değil.');const I=st.ihale;
  if(h.t==='ihale'){if(st.faz!=='ihale')return hata('İhale bitti.');const v=h.v|0;
   if(v===0){if(BT.zorunlu(st,k))return hata('Herkes pas geçti; ihale sana kaldı, en az '+BT.enAz+' de.');I.pas[k]=true;I.soz[k]='pas';olay(st,{t:'ihale',k,v:0});}
   else{if(v<BT.enAz||v>13||v<=I.en)return hata('İhale '+Math.max(BT.enAz,I.en+1)+' ile 13 arasında olmalı.');I.en=v;I.kim=k;I.soz[k]=v;olay(st,{t:'ihale',k,v});}
   const pas=I.pas.filter(Boolean).length;
   if(I.kim>=0&&(pas===3||I.en===13)){st.faz='koz';st.sira=I.kim;olay(st,{t:'ihale_aldi',k:I.kim,v:I.en});return TAMAM;}
   let n=(k+1)%4;while(I.pas[n])n=(n+1)%4;st.sira=n;return TAMAM;}
  if(h.t==='koz'){if(st.faz!=='koz')return hata('Koz seçilmez.');if(!RENK.includes(h.r))return hata('Böyle bir renk yok.');
   st.koz=h.r;st.faz='oyun';st.sira=I.kim;olay(st,{t:'koz',k,r:h.r});return TAMAM;}
  if(h.t==='kart'){if(st.faz!=='oyun')return hata('Kart atma sırası değil.');const c=String(h.c);
   if(!st.eller[k].includes(c))return hata('Bu kart elinde yok.');if(!BT.gecerli(st,k).includes(c))return hata(BT.neden(st,k,c));
   st.eller[k].splice(st.eller[k].indexOf(c),1);st.yer.push({k,c});const kirdi=kr(c)===st.koz&&!st.kozKirik;if(kr(c)===st.koz)st.kozKirik=true;
   olay(st,{t:'kart',k,c,kirdi});
   if(st.yer.length<4){st.sira=(k+1)%4;return TAMAM;}
   const w=BT.kazanan(st.yer,st.koz);st.alinan[w]++;st.sonYer={yer:st.yer,k:w};olay(st,{t:'el_aldi',k:w,yer:st.yer,alinan:st.alinan.slice()});st.yer=[];st.sira=w;
   if(!st.eller[w].length)BT.elBitti(st);return TAMAM;}
  return hata('Bilinmeyen hamle.');},
 neden(st,k,c){const yer=st.yer;if(!yer.length)return'Koz çakılmadan kozla açamazsın.';const L=kr(yer[0].c);
  if(st.eller[k].some(x=>kr(x)===L))return kr(c)===L?'Yerdeki '+RENK_AD[L].toLocaleLowerCase('tr')+'yı geçmek zorundasın.':RENK_AD[L]+' varken başka renk atılmaz.';
  return kr(c)===st.koz?'Yerdeki kozun üstüne çıkmak zorundasın.':RENK_AD[L]+' yoksa koz çakmak zorundasın.';},
 elBitti(st){const I=st.ihale,sat=[0,1,2,3].map(k=>k===I.kim?(st.alinan[k]>=I.en?st.alinan[k]:-I.en):st.alinan[k]);
  for(let k=0;k<4;k++)st.puan[k]+=sat[k];st.cetele.push(sat);
  olay(st,{t:'el_bitti',sat,ihale:I.en,kim:I.kim,tuttu:st.alinan[I.kim]>=I.en,alinan:st.alinan.slice(),toplam:st.puan.slice()});
  if(st.el>=st.elSayisi){st.bitti=true;const sira=[0,1,2,3].sort((a,b)=>st.puan[b]-st.puan[a]);st.sonuc={sira,puan:st.puan.slice()};olay(st,{t:'oyun_bitti',sira});return;}
  BT.elBasla(st);},
 // ---- bot
 tahmin(el){let en=null;for(const kz of RENK){let t=0;const kozN=el.filter(c=>kr(c)===kz).length;
   for(const r of RENK){const cs=el.filter(c=>kr(c)===r).map(kd).sort((a,b)=>b-a),n=cs.length;
    if(r===kz)t+=cs.filter(v=>v>=12).length*0.9+cs.filter(v=>v===10||v===11).length*0.35+Math.max(0,n-3)*0.85;
    else{if(cs[0]===14)t+=0.95;if(cs.includes(13)&&n>=2)t+=cs[0]===14?0.7:0.5;if(cs.includes(12)&&n>=3)t+=0.2;if(n<=1&&kozN>=4)t+=0.5;}}
   if(!en||t>en.t)en={kz,t};}return en;},
 bot(st,k){const I=st.ihale;
  if(st.faz==='ihale'){const t=BT.tahmin(st.eller[k]),gerek=Math.max(BT.enAz,I.en+1),v=Math.floor(t.t+0.15);
   if(v>=gerek)return{t:'ihale',v:gerek};return BT.zorunlu(st,k)?{t:'ihale',v:BT.enAz}:{t:'ihale',v:0};}
  if(st.faz==='koz')return{t:'koz',r:BT.tahmin(st.eller[k]).kz};
  const g=BT.gecerli(st,k),koz=st.koz,yer=st.yer,dg=c=>kd(c)+(kr(c)===koz?20:0),kucuk=a=>a.slice().sort((x,y)=>dg(x)-dg(y))[0];
  if(!yer.length){const as=g.filter(c=>kd(c)===14&&kr(c)!==koz);if(as.length)return{t:'kart',c:as[0]};
   if(k===I.kim){const kz=g.filter(c=>kr(c)===koz).sort((a,b)=>kd(b)-kd(a));if(kz.length&&kd(kz[0])>=13)return{t:'kart',c:kz[0]};}
   return{t:'kart',c:kucuk(g)};}
  const kaz=g.filter(c=>BT.kazanan(yer.concat([{k,c}]),koz)===k);
  if(kaz.length){kaz.sort((a,b)=>dg(a)-dg(b));return{t:'kart',c:yer.length===3?kaz[0]:kaz[kaz.length-1]};}
  return{t:'kart',c:kucuk(g)};},
 gorunum(st,k){const seyirci=!(k>=0);return{tur:'batak',n:4,el:st.el,elSayisi:st.elSayisi,dagitan:st.dagitan,puan:st.puan,cetele:st.cetele,sira:st.sira,faz:st.faz,
  ihale:st.ihale,koz:st.koz,kozKirik:st.kozKirik,yer:st.yer,sonYer:st.sonYer,alinan:st.alinan,
  elim:seyirci?null:st.eller[k],sayi:st.eller.map(e=>e.length),gecerli:(!seyirci&&!st.bitti&&st.sira===k&&st.faz==='oyun')?BT.gecerli(st,k):[],
  zorunlu:!seyirci&&st.faz==='ihale'&&BT.zorunlu(st,k),bitti:st.bitti,sonuc:st.sonuc,olay:olaylar(st,k)};}
};

// =============================================================== 101 OKEY
// Taş kimliği 0..105: renk*26 + (sayı-1)*2 + eş (0..103), 104 ve 105 sahte okey. Renkler: 0 sarı, 1 mavi, 2 siyah, 3 kırmızı.
// Gösterge açılır, okey göstergenin bir üstüdür (13'ün üstü 1). Okey her taşın yerine geçer, sahte okey okeyin kendisidir.
// Açan (dağıtanın sağı) 22 taşla başlar ve önce atar. Elin açılması: seri ve perlerin toplamı en az 101 ya da en az 5 çift.
// Açan, sonraki hamlelerinde yeni per indirir ve masadaki perlere taş işler. Yandan alınan taş o el kullanılmalı (açmak ya da işlemek);
// kullanılmazsa geri bırakılır. İşlenebilecek taşı ya da okeyi atmak 101 ceza. El sonu: biten −101, açamayan 202, açan elindeki
// taşların toplamı (okey 101); çiftten açan iki katı. Okey atarak ya da çiftten biten iki kat yazdırır. 3 el, en az puan kazanır.
const OKR=['Sarı','Mavi','Siyah','Kırmızı'];
const OK={ad:'101 Okey',n:4,elSayisi:3,acma:101,
 renk:t=>t>=104?-1:Math.floor(t/26),sayi:t=>t>=104?0:Math.floor((t%26)/2)+1,
 joker:(t,ok)=>t<104&&OK.renk(t)===ok.r&&OK.sayi(t)===ok.s,
 ef:(t,ok)=>t>=104?{r:ok.r,s:ok.s}:{r:OK.renk(t),s:OK.sayi(t)},
 yeni(tohum){const st={tur:'okey',n:4,r:tohum|0,on:0,ol:[],puan:[0,0,0,0],el:0,elSayisi:OK.elSayisi,dagitan:3,bitti:false,sonuc:null,cetele:[]};OK.elBasla(st);return st;},
 elBasla(st){st.el++;st.dagitan=(st.dagitan+1)%4;const d=kar(st,Array.from({length:106},(_,i)=>i));
  let gi=d.findIndex(t=>t<104);const g=d.splice(gi,1)[0];st.gosterge=g;st.okey={r:OK.renk(g),s:OK.sayi(g)%13+1};
  const acan=(st.dagitan+1)%4;st.eller=[[],[],[],[]];for(let i=0;i<4;i++){const n=i===acan?22:21;st.eller[i]=d.splice(0,n);}
  st.deste=d;st.atilan=[[],[],[],[]];st.masa=[];st.acik=[null,null,null,null];st.ceza=[0,0,0,0];st.sira=acan;st.faz='at';st.yandan=null;st.yanYasak=false;st.hamleSay=0;
  olay(st,{t:'dagit',el:st.el,dagitan:st.dagitan,sira:acan,gosterge:g,okey:st.okey});},
 kim:st=>st.bitti?-1:st.sira,
 sure:st=>st.faz==='cek'?20000:45000,
 // seri ya da per: {tip,deger,dizi} ya da null. dizi taşları sırayla tutar (okeyler yerine oturur)
 grup(ts,ok){if(!Array.isArray(ts)||ts.length<3||ts.length>13)return null;const W=[],N=[];for(const t of ts)(OK.joker(t,ok)?W:N).push(t);if(!N.length)return null;
  const e=t=>OK.ef(t,ok),s0=e(N[0]).s;
  if(ts.length<=4&&N.every(t=>e(t).s===s0)&&new Set(N.map(t=>e(t).r)).size===N.length)return{tip:'per',s:s0,deger:s0*ts.length,dizi:N.concat(W)};
  const r0=e(N[0]).r;if(!N.every(t=>e(t).r===r0))return null;const ss=N.map(t=>e(t).s).sort((a,b)=>a-b);for(let i=1;i<ss.length;i++)if(ss[i]===ss[i-1])return null;
  const n=ts.length,span=ss[ss.length-1]-ss[0]+1;if(span>n)return null;const fazla=n-span,ust=Math.min(fazla,13-ss[ss.length-1]),bas=ss[0]-(fazla-ust);if(bas<1)return null;
  const dizi=[];let wi=0;for(let v=bas;v<bas+n;v++){const t=N.find(x=>e(x).s===v);dizi.push(t!==undefined?t:W[wi++]);}
  return{tip:'seri',r:r0,bas,deger:n*(2*bas+n-1)/2,dizi};},
 cift(a,b,ok){if(a===b)return false;if(OK.joker(a,ok)||OK.joker(b,ok))return true;const x=OK.ef(a,ok),y=OK.ef(b,ok);return x.r===y.r&&x.s===y.s;},
 isle(g,t,ok){if(g.tip==='cift')return null;const G=OK.grup(g.dizi.concat([t]),ok);return G&&G.tip===g.tip?G:null;},
 islek(st,t){return st.masa.some(g=>OK.isle(g,t,st.okey));},
 deger:(t,ok)=>OK.joker(t,ok)?101:OK.ef(t,ok).s,
 elde(st,k,ts){const el=st.eller[k].slice();for(const t of ts){const i=el.indexOf(t);if(i<0)return null;el.splice(i,1);}return el;},
 hamle(st,k,h){if(st.bitti)return hata('Oyun bitti.');if(st.sira!==k)return hata('Sıra sende değil.');const ok=st.okey;
  if(h.t==='deste'){if(st.faz!=='cek')return hata('Taş çektin, şimdi at.');if(!st.deste.length)return hata('Deste bitti.');
   const t=st.deste.shift();st.eller[k].push(t);st.faz='at';st.hamleSay++;olay(st,{t:'cekti',k,yer:'deste',kalan:st.deste.length},{k,e:{tas:t}});return TAMAM;}
  if(h.t==='yan'){if(st.faz!=='cek')return hata('Taş çektin, şimdi at.');if(st.yanYasak)return hata('Bu el yandan alamazsın; desteden çek.');
   const p=(k+3)%4,yigin=st.atilan[p];if(!yigin.length)return hata('Yanda taş yok.');const t=yigin.pop();st.eller[k].push(t);st.yandan=t;st.faz='at';st.hamleSay++;
   olay(st,{t:'cekti',k,yer:'yan',tas:t,kalan:st.deste.length});return TAMAM;}
  if(h.t==='birak'){if(st.yandan==null||!st.eller[k].includes(st.yandan))return hata('Bırakılacak taş yok.');const t=st.yandan,p=(k+3)%4;
   st.eller[k].splice(st.eller[k].indexOf(t),1);st.atilan[p].push(t);st.yandan=null;st.yanYasak=true;st.faz='cek';olay(st,{t:'birakti',k,tas:t});return TAMAM;}
  if(h.t==='ac'){if(st.faz!=='at')return hata('Önce taş çek.');const G=(h.gruplar||[]).map(g=>OK.grup(g,ok));
   if(!G.length||G.some(g=>!g))return hata('Geçersiz per: aynı renkte ardışık ya da aynı sayıda farklı renklerden en az 3 taş.');
   const hepsi=[].concat(...h.gruplar);const kalan=OK.elde(st,k,hepsi);if(!kalan)return hata('Bu taşlar elinde yok.');if(!kalan.length)return hata('Atacak bir taş bırakmalısın.');
   if(st.acik[k]==='cift')return hata('Çiftten açtın; yalnız çift indirebilir ve işleyebilirsin.');
   if(!st.acik[k]){const top=G.reduce((s,g)=>s+g.deger,0);if(top<OK.acma)return hata('Toplam '+top+'. Açmak için en az '+OK.acma+' gerekir.');
    if(st.yandan!=null&&!hepsi.includes(st.yandan))return hata('Yandan aldığın taşı açtığın perlerde kullanmalısın.');st.acik[k]='seri';}
   st.eller[k]=kalan;for(const g of G)st.masa.push(Object.assign({k},g));olay(st,{t:'acti',k,tip:'seri',gruplar:G.map(g=>g.dizi),deger:G.reduce((s,g)=>s+g.deger,0)});
   if(st.yandan!=null&&!st.eller[k].includes(st.yandan))st.yandan=null;return TAMAM;}
  if(h.t==='cift'){if(st.faz!=='at')return hata('Önce taş çek.');const C=h.ciftler||[];if(!C.length||C.some(c=>!Array.isArray(c)||c.length!==2||!OK.cift(c[0],c[1],ok)))return hata('Çiftler aynı renk ve sayıda iki taştan oluşur.');
   if(st.acik[k]==='seri')return hata('Seriden açtın; çift indirilmez.');const hepsi=[].concat(...C),kalan=OK.elde(st,k,hepsi);if(!kalan)return hata('Bu taşlar elinde yok.');if(!kalan.length)return hata('Atacak bir taş bırakmalısın.');
   if(!st.acik[k]){if(C.length<5)return hata('Çiftten açmak için en az 5 çift gerekir.');if(st.yandan!=null&&!hepsi.includes(st.yandan))return hata('Yandan aldığın taşı çiftlerde kullanmalısın.');st.acik[k]='cift';}
   st.eller[k]=kalan;for(const c of C)st.masa.push({k,tip:'cift',dizi:c,deger:0});olay(st,{t:'acti',k,tip:'cift',gruplar:C});
   if(st.yandan!=null&&!st.eller[k].includes(st.yandan))st.yandan=null;return TAMAM;}
  if(h.t==='isle'){if(st.faz!=='at')return hata('Önce taş çek.');if(!st.acik[k])return hata('İşlemek için önce elini aç.');const t=+h.tas,g=st.masa[h.g|0];
   if(!st.eller[k].includes(t))return hata('Bu taş elinde yok.');if(st.eller[k].length<2)return hata('Atacak bir taş bırakmalısın.');if(!g)return hata('Böyle bir per yok.');
   const G=OK.isle(g,t,ok);if(!G)return hata('Bu taş o pere işlenmez.');st.eller[k].splice(st.eller[k].indexOf(t),1);Object.assign(g,G);if(st.yandan===t)st.yandan=null;
   olay(st,{t:'isledi',k,tas:t,g:h.g|0,dizi:G.dizi});return TAMAM;}
  if(h.t==='at'){if(st.faz!=='at')return hata('Önce taş çek.');const t=+h.tas;if(!st.eller[k].includes(t))return hata('Bu taş elinde yok.');
   if(st.yandan!=null&&st.eller[k].includes(st.yandan))return hata('Yandan aldığın taşı kullanmalısın (aç ya da işle) ya da geri bırak.');
   const islek=OK.islek(st,t),jok=OK.joker(t,ok);st.eller[k].splice(st.eller[k].indexOf(t),1);st.atilan[k].push(t);const bitti=!st.eller[k].length;
   let ceza=0;if(!bitti&&(islek||jok)){ceza=101;st.ceza[k]+=101;}
   olay(st,{t:'atti',k,tas:t,ceza,neden:ceza?(jok?'okey attı':'işlek taş attı'):null});
   if(bitti){OK.elBitti(st,k,jok);return TAMAM;}
   st.sira=(k+1)%4;st.faz='cek';st.yandan=null;st.yanYasak=false;
   if(!st.deste.length){olay(st,{t:'deste_bitti'});OK.elBitti(st,-1,false);}
   return TAMAM;}
  return hata('Bilinmeyen hamle.');},
 elBitti(st,biten,okeyle){const kat=biten>=0&&(okeyle||st.acik[biten]==='cift')?2:1,ok=st.okey;
  const sat=[0,1,2,3].map(k=>{let s;if(k===biten)s=-101*kat;else if(!st.acik[k])s=202*kat;
   else{s=st.eller[k].reduce((a,t)=>a+OK.deger(t,ok),0);if(st.acik[k]==='cift')s*=2;s*=kat;}return s+st.ceza[k];});
  for(let k=0;k<4;k++)st.puan[k]+=sat[k];st.cetele.push(sat);
  olay(st,{t:'el_bitti',biten,okeyle:!!okeyle,sat,toplam:st.puan.slice(),eller:st.eller.map(e=>e.slice())});
  if(st.el>=st.elSayisi){st.bitti=true;const sira=[0,1,2,3].sort((a,b)=>st.puan[a]-st.puan[b]);st.sonuc={sira,puan:st.puan.slice()};olay(st,{t:'oyun_bitti',sira});return;}
  OK.elBasla(st);},
 // ---- en iyi dizilim: elden çıkabilecek seri ve perlerin en değerli ayrık kümesi (bot ve "SERİ DİZ" / "AÇ" önerisi)
 adaylar(el,ok){const W=el.filter(t=>OK.joker(t,ok)),N=el.filter(t=>!OK.joker(t,ok)),kume=new Map();
  for(const t of N){const e=OK.ef(t,ok),key=e.r*16+e.s;if(!kume.has(key))kume.set(key,[]);kume.get(key).push(t);}
  const out=[],w=W.length;
  for(let r=0;r<4;r++)for(let bas=1;bas<=11;bas++)for(let n=3;bas+n-1<=13;n++){let eksik=0,var_=0;for(let v=bas;v<bas+n;v++)kume.has(r*16+v)?var_++:eksik++;
   if(eksik>w)break;if(!var_)continue;const ih=new Map();for(let v=bas;v<bas+n;v++)if(kume.has(r*16+v))ih.set(r*16+v,1);out.push({ih,w:eksik,deger:n*(2*bas+n-1)/2});}
  for(let s=1;s<=13;s++){const rs=[0,1,2,3].filter(r=>kume.has(r*16+s));for(let n=3;n<=4;n++)for(let m=0;m<=Math.min(w,n-1);m++){const gerek=n-m;if(gerek>rs.length||gerek<1)continue;
   const sec=(i,a)=>{if(a.length===gerek){const ih=new Map();for(const r of a)ih.set(r*16+s,1);out.push({ih,w:m,deger:s*n});return;}for(let j=i;j<rs.length;j++)sec(j+1,a.concat([rs[j]]));};sec(0,[]);}}
  return{out,kume,W};},
 dizilim(el,ok,limit){const{out,kume,W}=OK.adaylar(el,ok);out.sort((a,b)=>b.deger-a.deger);const kalan=new Map([...kume].map(([k,v])=>[k,v.length]));
  let en={deger:0,sec:[]},dugum=0;const L=limit||25000;
  const git=(i,w,deger,sec,tavan)=>{if(++dugum>L)return;if(deger>en.deger)en={deger,sec:sec.slice()};if(i>=out.length)return;if(deger+tavan<=en.deger)return;
   const a=out[i];let olur=a.w<=w;if(olur)for(const[k,n]of a.ih)if((kalan.get(k)||0)<n){olur=false;break;}
   if(olur){for(const[k,n]of a.ih)kalan.set(k,kalan.get(k)-n);sec.push(i);git(i+1,w-a.w,deger+a.deger,sec,tavan-a.deger);sec.pop();for(const[k,n]of a.ih)kalan.set(k,kalan.get(k)+n);}
   git(i+1,w,deger,sec,tavan-a.deger);};
  git(0,W.length,0,[],out.reduce((s,a)=>s+a.deger,0));
  // seçilen adayları taş kimliklerine çevir
  const havuz=new Map([...kume].map(([k,v])=>[k,v.slice()])),jw=W.slice(),gruplar=[];
  for(const i of en.sec){const a=out[i],ts=[];for(const[k,n]of a.ih)for(let j=0;j<n;j++)ts.push(havuz.get(k).pop());for(let j=0;j<a.w;j++)ts.push(jw.pop());const G=OK.grup(ts,ok);if(G)gruplar.push(G.dizi);}
  return{deger:en.deger,gruplar};},
 ciftler(el,ok){const W=el.filter(t=>OK.joker(t,ok)),kume=new Map(),out=[],tek=[];
  for(const t of el){if(OK.joker(t,ok))continue;const e=OK.ef(t,ok),key=e.r*16+e.s;if(!kume.has(key))kume.set(key,[]);kume.get(key).push(t);}
  for(const v of kume.values()){while(v.length>=2)out.push([v.pop(),v.pop()]);if(v.length)tek.push(v[0]);}
  tek.sort((a,b)=>OK.ef(b,ok).s-OK.ef(a,ok).s);while(W.length&&tek.length)out.push([tek.shift(),W.pop()]);if(W.length>=2)out.push([W.pop(),W.pop()]);return out;},
 // bot
 bot(st,k){const ok=st.okey,el=st.eller[k],acik=st.acik[k];
  if(st.faz==='cek'){const p=(k+3)%4,t=st.atilan[p][st.atilan[p].length-1];
   if(t!=null&&!st.yanYasak){if(!acik){const D=OK.dizilim(el.concat([t]),ok,8000);if(D.deger>=OK.acma&&D.gruplar.some(g=>g.includes(t)))return{t:'yan'};}
    else if(acik==='seri'&&st.masa.some(g=>OK.isle(g,t,ok)))return{t:'yan'};}
   return st.deste.length?{t:'deste'}:{t:'yan'};}
  if(!acik){const D=OK.dizilim(el,ok);
   if(D.deger>=OK.acma){const gs=OK.sigdir(D.gruplar,el);if(gs)return{t:'ac',gruplar:gs};}
   const C=OK.ciftler(el,ok);if(C.length>=5+(st.hamleSay>8?0:1)&&D.deger<80){const cs=C.slice(0,el.length%2?C.length:C.length-1);if(cs.length>=5&&(st.yandan==null||[].concat(...cs).includes(st.yandan)))return{t:'cift',ciftler:cs};}
   if(st.yandan!=null&&el.includes(st.yandan))return{t:'birak'};}
  else{
   for(const t of el){if(el.length<2)break;const gi=st.masa.findIndex(g=>OK.isle(g,t,ok));if(gi>=0)return{t:'isle',tas:t,g:gi};}
   if(acik==='seri'){const D=OK.dizilim(el,ok,4000);if(D.gruplar.length){const gs=OK.sigdir(D.gruplar,el);if(gs)return{t:'ac',gruplar:gs};}}
   else{const C=OK.ciftler(el,ok).filter(c=>!c.some(t=>OK.joker(t,ok)));if(C.length&&el.length>2){const cs=C.slice(0,Math.floor((el.length-1)/2));if(cs.length)return{t:'cift',ciftler:cs};}}
   if(st.yandan!=null&&el.includes(st.yandan))return{t:'birak'};}
  return{t:'at',tas:OK.atilacak(st,k)};},
 // açarken elde en az bir taş kalsın: gerekirse en düşük değerli grubu dışarıda bırak
 sigdir(gruplar,el){let gs=gruplar.slice();while(gs.length&&[].concat(...gs).length>=el.length)gs=gs.slice(0,-1);return gs.length?gs:null;},
 atilacak(st,k){const ok=st.okey,el=st.eller[k],D=st.acik[k]?{gruplar:[]}:OK.dizilim(el,ok,6000),grupta=new Set([].concat(...D.gruplar));
  const puan=t=>{if(OK.joker(t,ok))return-1e6;let p=0;const e=OK.ef(t,ok);if(grupta.has(t))p-=500;if(st.masa.length&&OK.islek(st,t))p-=300;
   for(const u of el){if(u===t)continue;if(OK.joker(u,ok))continue;const f=OK.ef(u,ok);if(f.r===e.r&&Math.abs(f.s-e.s)<=2&&f.s!==e.s)p-=f.s===e.s+1||f.s===e.s-1?40:20;if(f.s===e.s&&f.r!==e.r)p-=30;if(f.s===e.s&&f.r===e.r)p-=st.acik[k]==='cift'?60:10;}
   return p+e.s*2;};
  let en=el[0],ep=-1e9;for(const t of el){const p=puan(t);if(p>ep){ep=p;en=t;}}return en;},
 gorunum(st,k){const seyirci=!(k>=0);return{tur:'okey',n:4,el:st.el,elSayisi:st.elSayisi,dagitan:st.dagitan,puan:st.puan,cetele:st.cetele,sira:st.sira,faz:st.faz,
  gosterge:st.gosterge,okey:st.okey,deste:st.deste.length,atilan:st.atilan,masa:st.masa,acik:st.acik,ceza:st.ceza,
  elim:seyirci?null:st.eller[k],sayi:st.eller.map(e=>e.length),yandan:seyirci?null:st.yandan,yanYasak:st.yanYasak,bitti:st.bitti,sonuc:st.sonuc,olay:olaylar(st,k)};}
};

K.OYUN={tavla:TV,batak:BT,okey:OK};
K.TV=TV;K.BT=BT;K.OK=OK;K.RENK=RENK;K.RENK_AD=RENK_AD;K.OKR=OKR;

// =============================================================== masa: koltuklar, otomatik başlama, zaman aşımı, çırak
// Masa nesnesi düz JSON: {id, oyun, koltuk:[null | {id, ad, bot, yok, son, asim}], st, bitis, surum}
// Bütün koltuklar dolunca oyun kendiliğinden başlar. Oturan oyuncu "çırak çağır" derse boş koltuklara müdavimler oturur.
// Sırası gelen süresinde oynamazsa onun yerine bot oynar; iki kez üst üste olursa "yok" sayılır, dönene dek bot oynar.
// Oyunda insan kalmazsa masa dağılır. Oyun bitince masa 12 sn sonuçla kalır, sonra sıfırlanır; insanlar oturmaya devam eder,
// masa yine dolarsa rövanş kendiliğinden başlar.
const MUDAVIM=[{ad:'Rıza Amca',y:0},{ad:'Tespihçi Kemal',y:1},{ad:'Ocakçı Hüsnü',y:2},{ad:'Zeynep',y:3},{ad:'Kara Selim',y:4},{ad:'Gazeteci Nuri',y:5}];
K.MUDAVIM=MUDAVIM;
K.BOT_GECIKME=1100;K.SONUC_SURE=12000;K.NABIZ_SURE=90000;
K.masaYeni=(id,oyun)=>({id,oyun,koltuk:Array(K.OYUN[oyun].n).fill(null),st:null,bitis:0,surum:0});
const insanlar=m=>m.koltuk.filter(o=>o&&!o.bot);
K.masaKoltuk=(m,uid)=>m.koltuk.findIndex(o=>o&&!o.bot&&o.id===uid);
K.masaDurum=m=>m.st?(m.st.bitti?'bitti':'oyun'):(m.koltuk.some(Boolean)?'bekliyor':'bos');
function basla(m,now,tohum){const G=K.OYUN[m.oyun];m.st=G.yeni(tohum);for(const o of m.koltuk)if(o)o.asim=0;zamanla(m,now);}
function zamanla(m,now){const st=m.st;if(!st){m.bitis=0;return;}if(st.bitti){m.bitis=now+K.SONUC_SURE;return;}
 const k=K.OYUN[m.oyun].kim(st),o=m.koltuk[k];m.bitis=now+((!o||o.bot||o.yok)?K.BOT_GECIKME+Math.floor(rnd(st)*700):K.OYUN[m.oyun].sure(st));}
function muDoldur(m){const ad=new Set(m.koltuk.filter(Boolean).map(o=>o.ad));const bos=MUDAVIM.filter(x=>!ad.has(x.ad));let i=(m.st?m.st.r:m.id.length)>>>0;
 for(let k=0;k<m.koltuk.length;k++)if(!m.koltuk[k]){const x=bos.splice(i%bos.length,1)[0];i=(i*7+3)>>>0;m.koltuk[k]={id:'bot:'+x.y,ad:x.ad,y:x.y,bot:true};}}
K.masaOtur=(m,u,k,now,tohum)=>{k=k|0;if(k<0||k>=m.koltuk.length)return hata('Böyle bir sandalye yok.');
 const ben=K.masaKoltuk(m,u.id);if(ben>=0)return ben===k?TAMAM:hata('Bu masada zaten oturuyorsun.');
 const o=m.koltuk[k];if(o&&!o.bot)return hata('Bu sandalye dolu.');
 if(m.st&&m.st.bitti)return hata('Oyun yeni bitti; az sonra masa boşalır.');
 if(o&&o.bot&&!m.st)return hata('Bu sandalye dolu.');
 m.koltuk[k]={id:u.id,ad:String(u.ad||'Yolcu').slice(0,24),son:now,asim:0};
 if(o&&o.bot&&m.st){zamanla(m,now);return{ok:true,devraldi:true};}   // oyunda kalkanın yerine oturdu
 if(!m.st&&m.koltuk.every(Boolean))basla(m,now,tohum);
 return TAMAM;};
K.masaCirak=(m,uid,now,tohum)=>{if(K.masaKoltuk(m,uid)<0)return hata('Önce masaya otur.');if(m.st)return hata('Oyun zaten sürüyor.');muDoldur(m);basla(m,now,tohum);return TAMAM;};
K.masaKalk=(m,uid,now)=>{const k=K.masaKoltuk(m,uid);if(k<0)return TAMAM;
 if(!m.st||m.st.bitti){m.koltuk[k]=null;if(!insanlar(m).length){m.koltuk=m.koltuk.map(()=>null);m.st=null;m.bitis=0;}return TAMAM;}
 const x=MUDAVIM[k%MUDAVIM.length];m.koltuk[k]={id:'bot:'+x.y,ad:m.koltuk[k].ad+' (çırak)',y:x.y,bot:true,kacti:true};
 if(!insanlar(m).length){m.koltuk=m.koltuk.map(()=>null);m.st=null;m.bitis=0;return{ok:true,dagildi:true};}
 zamanla(m,now);return TAMAM;};
K.masaNabiz=(m,uid,now)=>{const k=K.masaKoltuk(m,uid);if(k<0)return hata('Masada değilsin.');const o=m.koltuk[k];o.son=now;if(o.yok){o.yok=false;o.asim=0;zamanla(m,now);}return TAMAM;};
K.masaHamle=(m,uid,h,now)=>{const k=K.masaKoltuk(m,uid);if(k<0)return hata('Masada değilsin.');if(!m.st)return hata('Oyun başlamadı.');
 const G=K.OYUN[m.oyun],o=m.koltuk[k];o.son=now;if(o.yok){o.yok=false;}if(G.kim(m.st)!==k)return hata('Sıra sende değil.');
 const r=G.hamle(m.st,k,h||{});if(r.ok){o.asim=0;zamanla(m,now);}return r;};
// Süre dolduysa sıradakinin yerine oynar (bot ya da zaman aşımı); oyun bittiyse ve sonuç süresi geçtiyse masayı sıfırlar.
// Bir çağrıda en çok bir hamle: istemciler arada animasyon gösterebilsin.
K.masaZaman=(m,now)=>{K.masaTemizle(m,now);if(!m.st||now<m.bitis)return{ok:false,erken:true};const st=m.st,G=K.OYUN[m.oyun];
 if(st.bitti){const r=st.r;m.st=null;m.koltuk=m.koltuk.map(o=>o&&!o.bot&&!o.yok?o:null);m.bitis=0;
  if(m.koltuk.every(Boolean))basla(m,now,(r^now)>>>0);   // masada kalan herkes insansa rövanş kendiliğinden başlar
  return{ok:true,sifir:true};}
 const k=G.kim(st),o=m.koltuk[k];let h=G.bot(st,k),r=G.hamle(st,k,h);
 if(!r.ok){console.warn('kahve bot hamlesi reddedildi',m.oyun,h,r.hata);const y=K.yedek(m.oyun,st,k);if(y)r=G.hamle(st,k,y);}
 if(o&&!o.bot&&!o.yok){o.asim=(o.asim||0)+1;if(o.asim>=2)o.yok=true;}
 zamanla(m,now);return{ok:r.ok,bot:true};};
// bot kuraldışı bir şey önerirse (olmamalı) en basit yasal hamle
K.yedek=(oyun,st,k)=>{if(oyun==='tavla'){if(st.faz==='zar')return{t:'zar'};const y=TV.yasal(st,k)[0];return y&&{t:'oyna',p:y.p,d:y.d};}
 if(oyun==='batak'){if(st.faz==='ihale')return{t:'ihale',v:BT.zorunlu(st,k)?BT.enAz:0};if(st.faz==='koz')return{t:'koz',r:'M'};return{t:'kart',c:BT.gecerli(st,k)[0]};}
 if(st.faz==='cek')return st.deste.length?{t:'deste'}:null;if(st.yandan!=null&&st.eller[k].includes(st.yandan))return{t:'birak'};return{t:'at',tas:st.eller[k][st.eller[k].length-1]};};
// oyun yokken nabzı kesilen oyuncuyu kaldırır; oyunda ise "yok" sayar
K.masaTemizle=(m,now)=>{let degisti=false;m.koltuk.forEach((o,k)=>{if(!o||o.bot||now-(o.son||0)<K.NABIZ_SURE)return;
  if(!m.st){m.koltuk[k]=null;degisti=true;}else if(!o.yok){o.yok=true;degisti=true;}});
 if(m.st&&!m.st.bitti&&m.koltuk.every(o=>!o||o.bot||o.yok)&&insanlar(m).every(o=>now-(o.son||0)>K.NABIZ_SURE*2)){m.koltuk=m.koltuk.map(()=>null);m.st=null;m.bitis=0;degisti=true;}
 if(degisti&&m.st)zamanla(m,now);return degisti;};
K.masaGorunum=m=>({id:m.id,oyun:m.oyun,durum:K.masaDurum(m),bitis:m.bitis,surum:m.surum,
 koltuk:m.koltuk.map(o=>o&&{id:o.bot?null:o.id,ad:o.ad,bot:!!o.bot,y:o.y,yok:!!o.yok}),
 oyunu:m.st?K.OYUN[m.oyun].gorunum(m.st,-1):null});
K.masaEl=(m,k)=>m.st?K.OYUN[m.oyun].gorunum(m.st,k):null;

kok.KAHVE_KURAL=K;
if(typeof module!=='undefined'&&module.exports)module.exports=K;
})(typeof globalThis!=='undefined'?globalThis:this);
