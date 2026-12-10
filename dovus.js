// =============================================================== 2D dövüş ekranı: sprite'lar ve sahneler
// Dövüşçüler 3D karakter tiplerinin (karakterler.js) salon oyunu tarzı 2D hâlleri. Her tipin 12 karelik
// bir atlası var (assets/dovus/<ad>.webp, kare kutuları kareler.json'da). Sahneler gerçekçi, geniş
// fotoğraf arka planlar (assets/dovus/sahne_<ad>.jpg). Hepsi ilk dövüşte yüklenir; yüklenmeyen
// görsel yerine index.html'deki eski çizim (drawFighter, drawFightBG) kullanılır.
// Atlas kareleri: 0 duruş, 1-2 yürüme, 3 düz yumruk, 4 kroşe, 5 aparkat, 6 tekme, 7 blok,
// 8 darbe yeme, 9 yerde, 10 zafer, 11 geri kaçış. Her kare [x, y, genişlik, yükseklik, çapaX, çapaY]; çapa ayakların
// tabandaki ortası. Hepsi sağa bakar; sola bakan dövüşçü aynalanır.
(function(){
const YOL='assets/dovus/';
const BOY=1.85;                                  // duruş karesinin dünyadaki boyu (m)
const IRI={riza:1.07,reis:1.1};                   // arena şampiyonları biraz iri
// Sokaktaki yayanın tipine göre rakip adı
const ADLAR={amca:['Sarhoş Dayı','Huysuz Amca','Kavgacı Esnaf','Huysuz Hamal'],teyze:['Sinirli Teyze','Mahallenin Teyzesi','Pazarcı Teyze'],
 carsafli:['Çarşaflı Abla','Sert Abla'],genckadin:['Kavgacı Kız','Boksör Kız','Laf Altında Kalmayan Kız'],takim:['Kravatlı Bey','Plaza Beyi','Sinirli Müdür'],
 genc:['Laf Atan Genç','Kapkaççı','Sokak Serserisi']};
// Arena rakiplerinin tipi (OPP sırasıyla)
const ARENA=['genc','cete','amca','takim','riza','reis'];
const SIVILLER=['amca','teyze','genckadin','takim','genc','carsafli'];
let KARE=null,kareSoz=null;const ATLAS={},SAHNE={},ISTENDI={};
// kare tablosu bir kez istenir; başarısız olursa 5 sn sonra yeniden denenebilir
const kareYukle=()=>kareSoz||(kareSoz=fetch(YOL+'kareler.json').then(r=>r.json()).then(j=>KARE=j).catch(e=>{setTimeout(()=>kareSoz=null,5000);throw e;}));
function resim(tab,ad,dosya){if(tab[ad])return tab[ad];const i=new Image();i.decoding='async';i.src=YOL+dosya;tab[ad]=i;return i;}
const hazir=i=>i&&i.complete&&i.naturalWidth>0;
const bekle=i=>hazir(i)?Promise.resolve():i.decode().catch(()=>{});
// Atlasları ve sahneyi yüklemeye başlar; hepsi çözülünce biten bir söz döner.
function hazirla(adlar,sahne){const sz=[];if(sahne)sz.push(bekle(resim(SAHNE,sahne,'sahne_'+sahne+'.jpg')));
 sz.push(kareYukle().then(()=>Promise.all(adlar.filter(a=>a&&KARE[a]).map(a=>bekle(resim(ATLAS,a,a+'.webp'))))).catch(e=>console.warn('dövüş kareleri',e)));
 return Promise.all(sz);}
function sahneAdi(F){return F.place==='arena'?'arena':F.night>0.45?'sokak_gece':(F.seed%2?'sokak_gun':'iskele');}
// Rakibin tipi ve (gerekirse) adı
function tip(o,p){if(o.arena!=null)return ARENA[o.arena]||'cete';if(!p)return'cete';
 if(p.cop)return'polis';if(p.gang||p.kaba)return'cete';
 return SIVILLER.includes(p.kt)?p.kt:SIVILLER[Math.abs((p.id||Math.round(p.x*7+p.y*13))|0)%SIVILLER.length];}
function ad(kt){const l=ADLAR[kt];return l?l[(Math.random()*l.length)|0]:null;}
// Dövüşçünün durumundan kare
function kare(f,t){const s=f.state;
 if(s==='win')return 10;if(s==='block')return 7;if(s==='hit')return 8;if(s==='dodge')return 11;
 if(s==='down'||s==='ko')return f.fall<0.45?8:9;if(s==='up')return f.fall>0.5?9:0;
 if(s==='walk')return[1,0,2,0][Math.floor(f.walk/1.7)&3];
 if(s==='atk'&&f.atk){const A=f.atk,D=A.def;if(A.t<D.w*0.55)return 0;if(A.t>D.w+D.a+D.r*0.7)return 0;return{jab:3,cross:4,upper:5,kick:6}[A.k]??0;}
 return 0;}
const isik=document.createElement('canvas'),ix=isik.getContext('2d',{willReadFrequently:false});   // her karede çizilir: hızlandırılmış kalsın (kalite.js)
function ciz(c2,f,px,gy,s,t){const kt=f.kt;if(!kt)return false;if(!ATLAS[kt]&&!ISTENDI[kt]){ISTENDI[kt]=1;hazirla([kt]);}if(!KARE)return false;
 const im=ATLAS[kt];if(!KARE[kt]||!hazir(im))return false;
 const K=KARE[kt],k=kare(f,t||0),r=K.kare[k],o=BOY*s*(IRI[kt]||1)/K.boy;
 let nefes=0;if(k===0&&f.state!=='atk')nefes=Math.sin((t||0)*3.2+f.x)*0.012;
 const dw=r[2]*o,dh=r[3]*o*(1+nefes),ax=r[4]*o,ay=r[5]*o*(1+nefes);
 c2.save();c2.translate(px,gy);if(f.face<0)c2.scale(-1,1);
 if(f.state==='atk'&&f.atk&&f.atk.t<f.atk.def.w*0.55)c2.rotate(-0.05);   // hazırlık: hafif geri yaslan
 if(k===8&&(f.state==='down'||f.state==='ko'))c2.rotate(-f.fall*0.9);   // düşerken geriye devril
 if(f.flash>0){ // darbe anında beyaz parlama: kareyi ayrı tuvalde beyaza boya
  const w=Math.ceil(r[2]),h=Math.ceil(r[3]);if(isik.width<w)isik.width=w;if(isik.height<h)isik.height=h;
  ix.clearRect(0,0,isik.width,isik.height);ix.globalCompositeOperation='source-over';ix.drawImage(im,r[0],r[1],r[2],r[3],0,0,r[2],r[3]);
  ix.globalCompositeOperation='source-atop';ix.fillStyle='rgba(255,255,255,0.85)';ix.fillRect(0,0,w,h);ix.globalCompositeOperation='source-over';
  c2.drawImage(isik,0,0,r[2],r[3],-ax,-ay,dw,dh);}
 else c2.drawImage(im,r[0],r[1],r[2],r[3],-ax,-ay,dw,dh);
 c2.restore();return true;}
// Yüz portresi: duruş karesinin üst kısmı (HUD)
function portre(c2,kt,x,y,b,ayna){if(!KARE||!KARE[kt])return false;const im=ATLAS[kt];if(!hazir(im))return false;
 const r=KARE[kt].kare[0],h=K_BAS*r[3],cx=r[0]+r[4],kw=h;
 c2.save();c2.beginPath();c2.rect(x,y,b,b);c2.clip();c2.translate(x+b/2,y);if(ayna)c2.scale(-1,1);
 c2.drawImage(im,cx-kw/2,r[1],kw,h,-b/2,0,b,b);c2.restore();return true;}
const K_BAS=0.24;
// Sahne: ayaklar resmin %86 yüksekliğine oturur; resmin altında kalan şerit zeminin uzatılmasıyla dolar.
function arka(F,s,gy,sx){const sa=sahneAdi(F),im=SAHNE[sa]||resim(SAHNE,sa,'sahne_'+sa+'.jpg');if(!hazir(im))return false;
 const iw=im.naturalWidth,ih=im.naturalHeight,ay=0.86;
 let dh=Math.max(gy/ay,W*ih/iw*0.999);const dw=dh*iw/ih,top=gy-dh*ay;
 let dx=W/2-dw/2-(F.camX-4.5)*s*0.55+sx*0.6;dx=Math.min(0,Math.max(W-dw,dx));
 g.drawImage(im,dx,top,dw,dh);
 // resmin altı (dikey ekran): zemin bandı aynalanarak uzar, aşağı doğru kararır
 const alt=top+dh;if(alt<H){const bh=ih*0.14,dbh=dh*0.14;g.save();g.beginPath();g.rect(0,alt-1,W,H-alt+1);g.clip();
  for(let y=alt,k=0;y<H;y+=dbh,k++){g.save();if(k%2===0){g.translate(0,y+dbh);g.scale(1,-1);g.drawImage(im,0,ih-bh,iw,bh,dx,0,dw,dbh);}else g.drawImage(im,0,ih-bh,iw,bh,dx,y,dw,dbh);g.restore();}
  const ag=g.createLinearGradient(0,alt,0,H);ag.addColorStop(0,'rgba(10,8,6,0.35)');ag.addColorStop(1,'rgba(10,8,6,0.92)');g.fillStyle=ag;g.fillRect(0,alt,W,H-alt);g.restore();}
 // alt kenarı karart: zemin uzaması belli olmasın, dövüşçüler öne çıksın
 const gr=g.createLinearGradient(0,gy-s*0.2,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0.55)');g.fillStyle=gr;g.fillRect(0,gy-s*0.2,W,H-gy+s*0.2);
 // kenar gölgesi (salon ekranı hissi)
 const vg=g.createRadialGradient(W/2,H*0.55,Math.min(W,H)*0.35,W/2,H*0.55,Math.max(W,H)*0.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.45)');g.fillStyle=vg;g.fillRect(0,0,W,H);
 if(F.cheer>0&&F.place==='arena'){g.fillStyle=`rgba(255,200,120,${0.06*F.cheer})`;g.fillRect(0,0,W,H);}
 return true;}
window.DOVUS={hazirla,tip,ad,ciz,arka,portre,sahneAdi,ARENA};
// oyuncunun atlası, oyun açıldıktan biraz sonra yüklenir
setTimeout(()=>hazirla(['oyuncu']),4000);
})();
