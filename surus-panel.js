// Sürüş ayar paneli ("Araç sürüş sistemi"): geliştirici aracı. Yalnız adrese ?surus=panel eklenince etkin olur; F8 açar ve kapatır.
// Panel kitaplığı Tweakpane 4.0.5 (MIT lisanslı, github.com/cocopon/tweakpane). Panel ilk açıldığında CDN'den yüklenir, normal oyuncu
// bu dosyayı indirmez.
//
// Sekmeler:
//   Ayarlar     SURUS'taki bütün değerler (yeni model hariç), canlı. Değişiklik bir sonraki fizik adımında sürüşe işler.
//   Yeni model  ?surus=yeni modelinin ayarları ve araç kataloğu (gövdeye ve araca göre).
//   Telemetri   aracDurum'dan hız, vites, devir, ivmeler; hız, devir ve yanal g için canlı grafik.
//   Kayıt       değişen ayarların listesi; dışa aktar (JSON indirilir ve panoya kopyalanır), içe aktar, resmî değerlere dön.
//
// Değerlerin tek kaynağı depo (surus.js SURUS). Panelde yapılan değişiklik sayfa yenilenince kaybolur; kalıcı olması için dışa
// aktarılan değerler surus.js'e işlenir ve PR ile girer (taban ölçüm de yenilenir: npm run surus:taban). Resmî değerden ayrılan ayar
// varken ekranda "YEREL SÜRÜŞ AYARI" işareti görünür. Çevrimiçi yarışta (YARIS.Y.yaris) ayarlar resmî değerlere döner ve panel kilitlenir.
// Fare oyunda kilitliyse (3D bakış) panele tıklamadan önce Esc ile bırakın.
(()=>{
'use strict';
const ETKIN=/[?&]surus=panel/.test(location.search)||!!window.SURUS_PANEL_DENEME;
const ADRES='https://cdn.jsdelivr.net/npm/tweakpane@4.0.5/dist/tweakpane.min.js';
const D={acik:false,durum:'kapali',hata:null,kilit:false,pane:null,kap:null,isaret:null,sayfa:null};
window.SURUS_PANEL={etkin:ETKIN,durum:D,ac,kapat,degistir};
if(!ETKIN)return;

const tost=(m,k)=>{if(typeof toast==='function')toast(m,k);else console.log('sürüş paneli: '+m);};
const yarista=()=>!!(window.YARIS&&YARIS.Y&&YARIS.Y.yaris);

// Kaydırıcı aralığı değerin kendisinden: pozitif değer adım ile 4 katı arasında (sıfır ve negatif olamaz, surusUygula da reddeder),
// negatif değer 4 katı ile 0 arasında. 2 ve üstü tam sayılar (vites sayısı, devir, adım hızı) birer birer.
function aralik(v){
 if(v===0)return{min:0,max:1,step:0.01};
 const tam=Number.isInteger(v)&&Math.abs(v)>=2,step=tam?1:Math.pow(10,Math.floor(Math.log10(Math.abs(v)))-1);
 const yuv=x=>Math.round(x/step)*step;
 return v>0?{min:step,max:yuv(v*4),step}:{min:yuv(v*4),max:0,step};}

// SURUS ağacını klasörlere dök: iç içe nesne klasör, sayı kaydırıcı
function agac(ust,o,yol,haric=[]){
 const sayilar=Object.keys(o).filter(k=>typeof o[k]==='number'),nesneler=Object.keys(o).filter(k=>o[k]&&typeof o[k]==='object'&&!haric.includes(k));
 for(const k of sayilar){const y=(yol?yol+'.':'')+k,a=surusAralik(y)||aralik(surusOku(SURUS_RESMI,y));ust.addBinding(o,k,{label:k,...a});}
 for(const k of nesneler)agac(ust.addFolder({title:k,expanded:false}),o[k],(yol?yol+'.':'')+k);}

// telemetri: aracDurum'un gösterilen kopyası (oyun döngüsünden bağımsız, zamanlayıcıyla güncellenir)
const TEL={arac:'—',model:'—',katalog:'—',kms:0,vites:'—',devir:0,devirOrani:0,yanalG:0,boyunaG:0,kaymaAcisi:0,kaymaOn:0,kaymaArka:0,patinaj:false,onYuk:0,gaz:0,fren:0,galeriSifirYuz:0};
function telGuncelle(){
 const c=typeof player!=='undefined'&&player.car,d=c&&typeof aracDurum==='function'?aracDurum(c):null;
 if(!d){TEL.arac='araçta değil';return;}
 TEL.arac=c.m.n||c.mk;TEL.kms=d.kms;TEL.vites=d.vites<0?'G':d.vites+'/'+d.vitesSayisi;TEL.devir=d.devir;TEL.devirOrani=d.devirOrani;
 TEL.yanalG=d.yanalG;TEL.boyunaG=d.boyunaG;TEL.kaymaAcisi=d.kaymaAcisi;TEL.gaz=d.gaz;TEL.fren=d.fren;TEL.galeriSifirYuz=sifirYuz(c.m);
 TEL.model=d.model;TEL.kaymaOn=d.kaymaOn;TEL.kaymaArka=d.kaymaArka;TEL.patinaj=d.patinaj;TEL.onYuk=d.onYuk;
 TEL.katalog=SURUS.katalog.arac[c.mk]?'arac.'+c.mk+' (+ govde.'+c.m.body+')':'govde.'+c.m.body;}

const KAYIT={sayi:0,liste:'değişiklik yok'};
function kayitGuncelle(){
 const f=surusFark();KAYIT.sayi=f.length;
 KAYIT.liste=f.length?f.map(x=>x.yol+': '+x.resmi+' → '+x.simdi).join('\n'):'değişiklik yok';
 if(D.isaret){D.isaret.style.display=f.length?'block':'none';D.isaret.textContent='YEREL SÜRÜŞ AYARI · '+f.length+' değişiklik';}}

function disaAktar(){
 const veri={aciklama:'Sürüş ayarları (SURUS, surus.js). Değişen değerler "fark"ta; surus.js\'e işleyip PR açın, sonra: npm run surus:taban',
  tarih:new Date().toISOString(),fark:surusFark(),surus:JSON.parse(JSON.stringify(SURUS))};
 const metin=JSON.stringify(veri,null,1);
 try{navigator.clipboard&&navigator.clipboard.writeText(metin).catch(()=>{});}catch(e){}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([metin],{type:'application/json'}));a.download='surus-ayar.json';
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},0);
 tost('Sürüş ayarları dışa aktarıldı: surus-ayar.json (panoya da kopyalandı)');return veri;}

function iceAktar(metin){
 if(D.kilit){tost('Yarışta sürüş ayarları kilitli','bad');return null;}
 if(metin==null)metin=prompt('Dışa aktarılmış sürüş ayarlarını (JSON) yapıştırın:');
 if(!metin)return null;
 let o;try{o=JSON.parse(metin);}catch(e){tost('JSON okunamadı: '+e.message,'bad');return null;}
 const r=surusUygula(o&&o.surus&&typeof o.surus==='object'?o.surus:o);
 yenile();tost(r.uygulanan.length+' ayar uygulandı'+(r.reddedilen.length?', '+r.reddedilen.length+' ayar reddedildi':''),r.reddedilen.length?'bad':undefined);
 if(r.reddedilen.length)console.warn('sürüş paneli: reddedilen ayarlar',r.reddedilen);
 return r;}

// Tweakpane adıma yuvarlarken kayan nokta artığı bırakır (2,5 → 2,5000000000000004): değerler 12 anlamlı basamağa temizlenir
function temizle(){const t={};for(const[yol,v]of surusYapraklar(SURUS)){const r=+v.toPrecision(12);if(r!==v)t[yol]=r;}if(Object.keys(t).length)surusUygula(t);}
function sifirla(){surusSifirla();yenile();}
function yenile(){if(D.pane)D.pane.refresh();temizle();kayitGuncelle();}

// çevrimiçi yarışta resmî değerler: yerel ayar varsa geri alınır, ayar sekmesi kilitlenir
function kilitDenetle(){
 const k=yarista();
 if(k&&surusFark().length){surusSifirla();yenile();tost('Yarışta resmî sürüş ayarları geçerli: yerel ayarlar geri alındı','bad');}
 if(k!==D.kilit){D.kilit=k;kilitUygula();}}
function kilitUygula(){if(D.sayfa)for(const p of D.sayfa)for(const b of p.children)b.disabled=D.kilit;}

function kur(Pane){
 const kap=document.createElement('div');kap.id='surusPanel';
 kap.style.cssText='position:fixed;top:64px;right:12px;width:340px;max-height:calc(100vh - 90px);overflow:auto;z-index:9000';
 // panelde yazılan tuşlar ve tıklamalar oyuna gitmesin (sürüş, yumruk, harita yakınlaştırma)
 for(const t of['keydown','keyup','keypress','mousedown','mouseup','click','dblclick','pointerdown','pointerup','wheel','touchstart','touchend','contextmenu'])
  kap.addEventListener(t,e=>{if(!(t==='keydown'&&e.code==='F8'))e.stopPropagation();});
 document.body.appendChild(kap);
 const pane=new Pane({container:kap,title:'Araç sürüş sistemi'});
 const sek=pane.addTab({pages:[{title:'Ayarlar'},{title:'Yeni model'},{title:'Telemetri'},{title:'Kayıt'}]}),[pA,pY,pT,pK]=sek.pages;
 agac(pA,SURUS,'',['yeni','katalog']);
 // yeni model (?surus=yeni): genel ayarlar ve araç kataloğu; sürülen aracın hangi katalog kaydını kullandığı en üstte
 pY.addBinding(TEL,'katalog',{readonly:true,interval:250,label:'bu araç'});
 agac(pY.addFolder({title:'yeni',expanded:true}),SURUS.yeni,'yeni');
 agac(pY.addFolder({title:'katalog',expanded:true}),SURUS.katalog,'katalog');
 pane.on('change',()=>{temizle();kayitGuncelle();});
 const ro={readonly:true,interval:100};
 pT.addBinding(TEL,'arac',{...ro,label:'araç'});
 pT.addBinding(TEL,'model',{...ro,label:'model'});
 pT.addBinding(TEL,'kms',{...ro,label:'hız km/s',format:v=>v.toFixed(1)});
 pT.addBinding(TEL,'kms',{...ro,label:'',view:'graph',min:0,max:320});
 pT.addBinding(TEL,'vites',{...ro,label:'vites'});
 pT.addBinding(TEL,'devir',{...ro,label:'devir d/dk',format:v=>v.toFixed(0)});
 pT.addBinding(TEL,'devirOrani',{...ro,label:'',view:'graph',min:0,max:1});
 pT.addBinding(TEL,'yanalG',{...ro,label:'yanal g',format:v=>v.toFixed(2)});
 pT.addBinding(TEL,'yanalG',{...ro,label:'',view:'graph',min:-3,max:3});
 pT.addBinding(TEL,'boyunaG',{...ro,label:'boyuna g',format:v=>v.toFixed(2)});
 pT.addBinding(TEL,'kaymaAcisi',{...ro,label:'kayma açısı °',format:v=>v.toFixed(1)});
 pT.addBinding(TEL,'kaymaOn',{...ro,label:'ön lastik kayma °',format:v=>v.toFixed(1)});
 pT.addBinding(TEL,'kaymaArka',{...ro,label:'arka lastik kayma °',format:v=>v.toFixed(1)});
 pT.addBinding(TEL,'kaymaArka',{...ro,label:'',view:'graph',min:-40,max:40});
 pT.addBinding(TEL,'patinaj',{...ro,label:'patinaj / kilit'});
 pT.addBinding(TEL,'onYuk',{...ro,label:'ön aks yükü',format:v=>(v*100).toFixed(0)+'%'});
 pT.addBinding(TEL,'gaz',{...ro,label:'gaz',format:v=>v.toFixed(2)});
 pT.addBinding(TEL,'fren',{...ro,label:'fren',format:v=>v.toFixed(2)});
 pT.addBinding(TEL,'galeriSifirYuz',{...ro,label:'galeri 0–100 sn',format:v=>v.toFixed(2)});
 pK.addBinding(KAYIT,'sayi',{readonly:true,interval:250,label:'değişen ayar',format:v=>v.toFixed(0)});
 pK.addBinding(KAYIT,'liste',{readonly:true,interval:250,label:'fark',multiline:true,rows:8});
 pK.addButton({title:'Dışa aktar (indir + panoya kopyala)'}).on('click',disaAktar);
 pK.addButton({title:'İçe aktar (JSON yapıştır)'}).on('click',()=>iceAktar());
 pK.addButton({title:'Resmî değerlere dön'}).on('click',sifirla);
 Object.assign(D,{pane,kap,sayfa:[pA,pY]});kilitUygula();}

async function ac(){
 if(D.acik)return;D.acik=true;
 if(D.kap){D.kap.style.display='block';return;}
 if(D.durum==='yukleniyor')return;D.durum='yukleniyor';
 try{const m=await import(ADRES);kur(m.Pane);D.durum='hazir';if(!D.acik)D.kap.style.display='none';}
 catch(e){D.durum='yok';D.hata=String(e);D.acik=false;tost('Sürüş paneli yüklenemedi (Tweakpane)','bad');console.warn('sürüş paneli: Tweakpane yüklenemedi',e);}}
function kapat(){D.acik=false;if(D.kap)D.kap.style.display='none';}
function degistir(){D.acik?kapat():ac();}

// yerel ayar işareti: panel kapalıyken de görünür
const isaret=document.createElement('div');
isaret.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:9000;display:none;padding:3px 10px;border-radius:4px;'+
 'background:rgba(200,60,30,0.85);color:#fff;font:bold 12px sans-serif;letter-spacing:0.5px;pointer-events:none';
document.body.appendChild(isaret);D.isaret=isaret;

window.addEventListener('keydown',e=>{if(e.code==='F8'){e.preventDefault();degistir();}});
setInterval(telGuncelle,50);
setInterval(()=>{kilitDenetle();kayitGuncelle();},250);
Object.assign(window.SURUS_PANEL,{disaAktar,iceAktar,sifirla,kilitDenetle});
console.info('Sürüş paneli etkin: F8 açar. Kayıt → Dışa aktar ile ayarları surus.js\'e taşıyın.');
})();
