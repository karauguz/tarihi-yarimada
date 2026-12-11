// Sürüş fiziği: oyuncu arabasının ve polis araçlarının hareketi. Trafik araçları yol grafiğinde kinematik ilerler (index.html updateAI).
//   SURUS        bütün ayarlar (sürüş ayar paneli ve araç kataloğu buradan beslenecek)
//   carPhys      bir karelik sürüş: 120 Hz sabit adımlara böler, ekranda iki adım arasını çizer
//   carAdim      tek fizik adımı (bugünkü iki boyutlu arcade modeli)
//   moveCar      konumu ilerletir, binalara ve direklere çarptırır (ulasim.js sarar: batan araç kımıldamaz)
//   sanziman     hızdan vites ve devir türetir (yalnız ses, kamera ve gösterge için)
//   aracDurum    aracın anlık durumu, birimli: ses, kamera, ağ ve panel bunu okur, araç nesnesinin iç alanlarını değil
//   surusFark, surusUygula, surusSifirla   ayar panelinin kullandığı kayıt yardımcıları (SURUS_RESMI: depodaki değerler)
// Çekirdekten (index.html) kullandıkları: player, PERK, TOPO3, R3, hAt, walk, pushCircle, damage, clamp, lerp. Bunlar ancak
// çağrı anında gerekir; bu dosya çekirdekten önce yüklenir ki SURUS çekirdeğin ilk satırından itibaren tanımlı olsun.
// Tarayıcısız ölçüm ve test: tools/surus/olcum.js, tools/test/surus.js (bu dosyayı olduğu gibi yükler).
'use strict';
// İvme: MODELS'teki acc gerçeğe yakın değer; oyunda SURUS.ivme katıyla sertleşir. Güç hız arttıkça azalır ama geç düşer (1-(v/vmax)^2.6),
// böylece araç azami hıza yaklaşana kadar çekişli kalır. Fren basınca hemen yarı güçle tutar, 0,05 sn'de tama çıkar.
// Gazı bırakınca motor freni ve yuvarlanma direnci yavaşlatır.
// SURUS: carPhys'in bütün sabitleri tek yerde. Sürüş ayar paneli bunları canlı değiştirir; ölçüm aracı
// (tools/surus/olcum.js) ve sürüş testi (tools/test/surus.js) bunları okur. Bir değer bilerek değişirse taban
// yeniden yazılır: node tools/surus/olcum.js --yaz. Hızlar m/s, ivmeler m/s², oranlar 1/sn, süreler sn.
const SURUS={
 ivme:1.8,                       // MODELS.acc çarpanı: oyunda kalkış gerçeğinden serttir
 gucUs:2.6,                      // güç eğrisi 1-(v/vmax)^gucUs: azami hıza yaklaşana kadar çekişli kalır
 hasar:{agirHp:30,agirKat:0.6,ortaHp:50,ortaKat:0.85}, // hp eşiğin altındayken azami hız ve ivme çarpanı
 yonEsik:0.3,                    // ileri/geri ayrımı için en düşük hız
 geriGazFren:16,                 // geri kayarken gaza basınca durdurma ivmesi
 fren:{moto:15,otobus:11,superKupe:21,spor:19,diger:17,ilk:0.5,artis:10,lamba:0.5}, // azami fren ivmesi gövdeye göre; ilk: basar basmaz oran; artis: tama çıkış hızı; lamba: stop lambasının yandığı en düşük hız
 geri:{bekle:0.25,durdur:14,azami:9,azamiOran:0.2,ivmeOran:0.6}, // frene basılı tutunca önce durur (bekle sn), sonra geri vites
 bosta:{taban:0.25,egim:0.12,tavan:0.9,hava:0.03}, // gazsız yavaşlama: min(tavan, taban+egim·v)+hava·v
 durHiz:0.6,                    // bunun altında araç duruyor sayılır: el freni ve fren aracı yokuşta tutar
 yokus:{olcu:1.6,g:9.81},        // eğim aracın burnu ile kuyruğu arasından (olcu m)
 dalis:{frenEsik:0.2,frenHiz:1,fren:-0.045,kalkisHiz:20,kalkis:0.025,yumusak:6}, // görsel burun inişi ve kalkışta kalkma
 elFreni:{direksiyonEsik:0.2,yavas:3,sert:9,kayma:4,tutus:0.5,donus:2.4,driftHiz:4}, // direksiyon kırıkken az yavaşlatır, araç kayarak döner
 kayma:{buyukEsik:1.5,buyuk:5,araba:11,moto:14}, // yanal kaymanın sönme hızı
 direksiyon:{araba:10,moto:12,tamHiz:4.5,donusAraba:2.7,donusMoto:3.3,frenBp:0.9,frenHiz:16,frenKat:0.85}, // kırılma hızı, tam dönüşe çıkılan hız, dönüş katsayısı, sert frende kısma
 tutus:{taban:0.45,olcekAraba:32,olcekMoto:40}, // tutuş = max(taban, 1/(1+v/olcek))
 altAdim:{boy:0.7,enCok:5},      // çarpışma için alt adım: en çok boy m yol, en çok enCok adım
 adim:{hz:120,enCok:12},         // sabit fizik adımı: saniyede hz adım, bir karede en çok enCok adım (gerisi atılır)
 // Şanzıman: vites ve devir. Bugünkü fizik vites bilmez; bunlar hızdan türetilir ve yalnız ses, kamera, gösterge içindir
 // (sürüşü etkilemez). Yeni araç modelinde (sürüş planı 3. adım) gerçek şanzımandan gelecek, aracDurum arayüzü aynı kalır.
 sanziman:{
  vites:{araba:5,super:7,otobus:4,moto:6},        // vites sayısı, araç sınıfına göre
  tepe:0.97,egri:0.85,                          // son vitesin üst hızı vmax·tepe; k. vitesin üst hızı tepe·(k/n)^egri (alt vitesler kısa)
  altOran:0.62,                                 // vites atınca devir, bir önceki vitesin üst hızının bu oranından başlar
  taban:0.08,rolantiGaz:0.38,                   // devir oranı: hareket hâlinde en az taban; dururken gaza basınca en çok rolantiGaz
  gecis:0.12,gecisDusus:0.8,                    // vites geçişi sn; geçiş sırasında devir oranı çarpanı
  yumusak:12,                                   // devirin hedefe yaklaşma hızı (1/sn)
  devir:{araba:{rolanti:800,kesme:6500},super:{rolanti:950,kesme:8500},otobus:{rolanti:600,kesme:2600},moto:{rolanti:1300,kesme:10500}}, // d/dk
 },
};
const GUC=r=>Math.max(0,1-Math.pow(Math.max(0,r),SURUS.gucUs));
// Resmî ayarlar: depodaki değerler (yüklenirken alınan kopya). Ayar paneli SURUS'u canlı değiştirir; değişiklik ancak dışa
// aktarılıp bu dosyaya PR ile girerse kalıcı olur. Çevrimiçi yarışta panel ayarları resmî değerlere döndürür.
const SURUS_RESMI=JSON.parse(JSON.stringify(SURUS));
// ayar ağacının yaprakları: [['elFreni.sert', 9], ...]
function surusYapraklar(o,on){const r=[];for(const k of Object.keys(o)){const v=o[k],y=(on?on+'.':'')+k;if(v&&typeof v==='object')r.push(...surusYapraklar(v,y));else r.push([y,v]);}return r;}
function surusOku(o,yol){for(const k of yol.split('.')){if(!o||typeof o!=='object'||!Object.prototype.hasOwnProperty.call(o,k))return undefined;o=o[k];}return o;}
// resmî değerden ayrılan ayarlar: [{yol, resmi, simdi}]
// (kaydırıcı adımına yuvarlamadan kalan kayan nokta artığı, ör. 2,5000000000000004, fark sayılmaz)
function surusFark(){return surusYapraklar(SURUS_RESMI).map(([yol,resmi])=>({yol,resmi,simdi:surusOku(SURUS,yol)}))
 .filter(f=>!(typeof f.simdi==='number'&&Math.abs(f.simdi-f.resmi)<=1e-9*Math.max(1,Math.abs(f.resmi))));}
// Ayarları uygular. Girdi iç içe nesne ({elFreni:{sert:8}}) ya da düz yollar ({'elFreni.sert':8}) olabilir. Yalnız bilinen
// yollara sonlu sayı yazılır; resmîde pozitif olan değer sıfır ya da negatif olamaz (bölme, adım sayısı). Döner: {uygulanan, reddedilen}.
function surusUygula(girdi){
 const duz=girdi&&typeof girdi==='object'?surusYapraklar(girdi):[],uygulanan=[],reddedilen=[];
 for(const[yol,v]of duz){const resmi=surusOku(SURUS_RESMI,yol);
  if(typeof resmi!=='number'){reddedilen.push({yol,neden:'bilinmeyen ayar'});continue;}
  if(typeof v!=='number'||!Number.isFinite(v)){reddedilen.push({yol,neden:'sonlu sayı değil'});continue;}
  if(resmi>0&&v<=0){reddedilen.push({yol,neden:'pozitif olmalı'});continue;}
  const p=yol.split('.'),son=p.pop();let o=SURUS;for(const k of p)o=o[k];o[son]=v;uygulanan.push(yol);}
 return{uygulanan,reddedilen};}
function surusSifirla(){surusUygula(SURUS_RESMI);}
// vitrinde gösterilen 0-100 km/s süresi: carPhys'in aynı eğrisiyle adım adım
function sifirYuz(m){let v=0,t=0;const h=Math.min(27.8,m.vmax*0.98);while(v<h&&t<60){v+=m.acc*SURUS.ivme*GUC(v/m.vmax)*0.01;t+=0.01;}return t;}
function carAdim(c,dt,acc,steer,hb){
 const S=SURUS,m=c.m,fx=Math.cos(c.a),fy=Math.sin(c.a),moto=m.type==='moto';let fw=c.vx*fx+c.vy*fy,lt=-c.vx*fy+c.vy*fx;
 const dmg=c.hp<S.hasar.agirHp?S.hasar.agirKat:c.hp<S.hasar.ortaHp?S.hasar.ortaKat:1,vmax=m.vmax*dmg*(c===player.car?PERK.vmax:1);
 if(c.wreck||c.hp<=0){acc=0;steer=0;}
 c.thr=Math.max(0,acc);c.hb=!!hb;const sup=m.body==='super'||m.body==='coupe',F=S.fren,G=S.geri;
 if(acc>=0)c.revT=0;
 if(acc>0){c.bp=0;if(fw<-S.yonEsik)fw+=Math.min(-fw,S.geriGazFren*dt);else fw+=m.acc*S.ivme*acc*dmg*(c===player.car?PERK.acc:1)*GUC(fw/vmax)*dt;}
 else if(acc<0){if(fw>S.yonEsik){c.bp=Math.min(1,(c.bp||0)+dt*F.artis);const bmax=moto?F.moto:m.body==='bus'?F.otobus:sup?F.superKupe:m.body==='sport'?F.spor:F.diger;fw-=Math.min(fw,bmax*(F.ilk+(1-F.ilk)*c.bp)*dt);c.revT=0;}
  else{c.bp=0;c.revT=(c.revT||0)+dt;if(c.revT<G.bekle)fw*=Math.max(0,1-dt*G.durdur);else fw=Math.max(-Math.min(G.azami,m.vmax*G.azamiOran),fw-m.acc*S.ivme*G.ivmeOran*dt);}}
 else{c.bp=0;const B=S.bosta,dec=(Math.min(B.tavan,B.taban+Math.abs(fw)*B.egim)+Math.abs(fw)*B.hava)*dt;fw-=Math.sign(fw)*Math.min(Math.abs(fw),dec);}
 // yokuş: yerçekiminin yola paralel bileşeni (9,81·sinθ). Yokuş yukarı yavaşlatır, aşağı hızlandırır, gazsız araç geri kayar.
 // El freni ve dururken basılı fren aracı yerinde tutar. Eğim aracın burnu ile kuyruğu arasındaki yükseklik farkından.
 if(TOPO3&&R3){const Y=S.yokus,h=Y.olcu,gF=(hAt(c.x+fx*h,c.y+fy*h)-hAt(c.x-fx*h,c.y-fy*h))/(2*h);c.egim=gF;
  const tut=hb||(acc<0&&Math.abs(fw)<S.durHiz&&c.revT<G.bekle);if(!tut)fw-=Y.g*gF/Math.sqrt(1+gF*gF)*dt;else if(Math.abs(fw)<S.durHiz)fw=0;}
 {const D=S.dalis,tgt=c.bp>D.frenEsik&&fw>D.frenHiz?D.fren*c.bp:acc>0&&fw<D.kalkisHiz?D.kalkis*acc:0;c.dive=(c.dive||0)+(tgt-(c.dive||0))*Math.min(1,dt*D.yumusak);}
 // el freni: direksiyon düzken sert durdurur; direksiyon kırıkken az yavaşlatır ki araç kayarak dönsün (drift)
 const E=S.elFreni,K=S.kayma,R=S.direksiyon;
 if(hb)fw-=Math.sign(fw)*Math.min(Math.abs(fw),(Math.abs(steer)>E.direksiyonEsik?E.yavas:E.sert)*dt);
 // Direksiyon: eskisinin iki katı hızla kırılır (0,1 sn'de %66, 0,3 sn'de %95; motorda daha da hızlı), bırakınca aynı hızla ortalanır. Dönüş hızı (rad/s) yavaşta
 // tam güce 4,5 m/s'de çıkar (park hızında olduğu yerde dönmesin); hız arttıkça tutuş azalır ama eskisi kadar değil:
 // 72 km/s'te dönüş yarıçapı ~17 m'den ~12 m'ye indi. Yanal kayma daha çabuk söner, araç burnunu izler (el freninde kayar).
 // yanal kayma: el freninde arka tutmaz (4/sn söner, araç ~25-30° yan kayarak döner); bırakınca kayma birden değil 0,2 sn'de toparlanır
 lt*=Math.max(0,1-(hb?E.kayma:Math.abs(lt)>K.buyukEsik?K.buyuk:moto?K.moto:K.araba)*dt);
 c.steer=lerp(c.steer,steer,Math.min(1,dt*(moto?R.moto:R.araba)));
 const T=S.tutus,grip=Math.max(hb?E.tutus:T.taban,1/(1+Math.abs(fw)/(moto?T.olcekMoto:T.olcekAraba))),a0=c.a;
 c.a+=c.steer*dt*(hb?E.donus:moto?R.donusMoto:R.donusAraba)*clamp(fw/R.tamHiz,-1,1)*grip*(c.bp>R.frenBp&&fw>R.frenHiz?R.frenKat:1);
 // el freninde hız vektörü aracın burnuyla dönmez, dünyada yönünü korur: aradaki fark yanal kaymaya (drift) döner.
 // Normal sürüşte hız burunla birlikte döner (tam tutuş).
 if(hb&&Math.abs(fw)>E.driftHiz){const da=c.a-a0,cd=Math.cos(da),sd=Math.sin(da),f2=fw*cd+lt*sd;lt=-fw*sd+lt*cd;fw=f2;}
 c.yr=(c.a-a0)/Math.max(dt,1e-4);c.fw=fw;c.lt=lt;
 c.brk=(acc<0&&fw>F.lamba)||hb||(acc<0&&c.revT<G.bekle&&Math.abs(fw)<S.durHiz)?1:0;
 const nx=Math.cos(c.a),ny=Math.sin(c.a);c.vx=nx*fw-ny*lt;c.vy=ny*fw+nx*lt;const ns=Math.min(S.altAdim.enCok,Math.ceil(Math.abs(fw)*dt/S.altAdim.boy));for(let k=0;k<ns;k++)moveCar(c,dt/ns);}
// Sabit adım: araç fiziği kare hızından bağımsız, hep 1/SURUS.adim.hz sn'lik adımlarla ilerler. Kareden artan süre
// biriktirilir (c.fs.t) ve sonraki karede adıma tamamlanır. Böylece 30, 60 ve 144 fps aynı yolu çizer, lastik modeli kararlı kalır.
// Çizim: c.x, c.y, c.a son iki adım arasındaki ara değerdir (en çok bir adım, 8 ms geride); 144 Hz ekranda adımsız
// geçen karelerde araç takılmasın diye. Fiziğin gerçek konumu c.fs.x/y/a'da. Kareler arasında başka kod (çarpışma,
// ışınlama, kovalamaca) c.x/c.y/c.a'yı değiştirirse fark bir sonraki adımda gerçek konuma da eklenir.
function carPhys(c,dt,acc,steer,hb){
 const A=SURUS.adim,H=1/A.hz;let f=c.fs;
 if(!f)f=c.fs={t:0,x:c.x,y:c.y,a:c.a,px:c.x,py:c.y,pa:c.a,gx:c.x,gy:c.y,ga:c.a};
 const ex=c.x-f.gx,ey=c.y-f.gy,ea=c.a-f.ga;f.x+=ex;f.y+=ey;f.a+=ea;f.px+=ex;f.py+=ey;f.pa+=ea;
 c.x=f.x;c.y=f.y;c.a=f.a;f.t+=dt;let n=0;
 while(f.t>=H-1e-9&&n<A.enCok){f.px=c.x;f.py=c.y;f.pa=c.a;const f0=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
  carAdim(c,H,acc,steer,hb);c.ivme=(c.fw-f0)/H;sanziman(c,H);f.t-=H;n++;}
 if(n>=A.enCok)f.t=Math.min(f.t,H);
 f.x=c.x;f.y=c.y;f.a=c.a;const k=clamp(f.t/H,0,1);
 c.x=f.gx=f.px+(f.x-f.px)*k;c.y=f.gy=f.py+(f.y-f.py)*k;c.a=f.ga=f.pa+(f.a-f.pa)*k;}
function moveCar(c,dt){
 const ox=c.x,oy=c.y;c.x+=c.vx*dt;c.y+=c.vy*dt;const fx=Math.cos(c.a),fy=Math.sin(c.a),h=c.L/2-0.4;
 if(!walk(c.x+fx*h,c.y+fy*h)||!walk(c.x-fx*h,c.y-fy*h)){c.x=ox;c.y=oy;const sp=Math.hypot(c.vx,c.vy);if(sp>5)damage(c,(sp-5)*1.6,Math.sign(c.vx*fx+c.vy*fy)*c.L/2,0);c.vx*=-0.2;c.vy*=-0.2;return;}
 const n=c.type==='bus'?4:c.type==='moto'?1:c.L>5.5?3:2,rr=c.Wd/2+0.05;let hx=0,hy=0;
 for(let k=0;k<n;k++){const o=n===1?0:(k/(n-1)-0.5)*(c.L-c.Wd),p=pushCircle(c.x+fx*o,c.y+fy*o,rr);if(p[0]||p[1]){c.x+=p[0];c.y+=p[1];hx+=p[0];hy+=p[1];}}
 if(hx||hy){const l=Math.hypot(hx,hy),nx=hx/l,ny=hy/l,vn=c.vx*nx+c.vy*ny;
  if(vn<0){if(-vn>3.5){const lx=-(nx*fx+ny*fy)*c.L/2,ly=-(-nx*fy+ny*fx)*c.Wd/2;damage(c,(-vn-3.5)*2.4,lx,ly);}c.vx-=1.4*vn*nx;c.vy-=1.4*vn*ny;c.vx*=0.85;c.vy*=0.85;}}}

// araç sınıfı: şanzıman ve devir ayarlarının anahtarı
function aracSinifi(m){return m.type==='moto'?'moto':m.body==='bus'||m.body==='minibus'?'otobus':m.body==='super'||m.body==='coupe'?'super':'araba';}
// Hızdan vites ve devir (her fizik adımında). Bugünkü ses kodundaki (engineSound2) geçici hesabın aynısı, sürüş tarafına alındı:
// vitesler hızla dolar, vites atınca devir düşer, geçiş sırasında kısa bir devir kaybı olur. Sürüşü etkilemez.
function sanziman(c,dt){
 const Z=SURUS.sanziman,m=c.m,s=aracSinifi(m),n=Z.vites[s],top=m.vmax*Z.tepe,fw=c.fw||0,v=Math.abs(fw),ust=k=>top*Math.pow(k/n,Z.egri);
 let g=1;while(g<n&&v>ust(g))g++;
 if(c.vites>0&&g>c.vites)c.vitesT=Z.gecis;c.vitesT=Math.max(0,(c.vitesT||0)-dt);
 const lo=g>1?ust(g-1)*Z.altOran:0,hi=ust(g);
 let o=v<SURUS.durHiz?(c.thr||0)*Z.rolantiGaz:Z.taban+(1-Z.taban)*clamp((v-lo)/(hi-lo),0,1);if(c.vitesT>0)o*=Z.gecisDusus;
 c.devirO=c.devirO===undefined?o:c.devirO+(o-c.devirO)*(1-Math.exp(-Z.yumusak*dt));
 c.vites=fw<-SURUS.yonEsik?-1:g;}
// Aracın anlık durumu. Ses, kamera, ağ ve panel aracı bu arayüzden okur; alan adları ve birimleri sözleşmedir, değişirse
// okuyanlar da değişir. Yeni araç modeli (sürüş planı 3. adım) aynı alanları gerçek değerlerle doldurur, tekerlek başına
// yük ve kayma da o zaman eklenir. Hızlar m/s, ivmeler g, açılar derece, devir d/dk, oranlar 0–1.
//   hiz, kms        hızın büyüklüğü (m/s, km/s)        ileri, yanal   burun yönünde ve yana hız (m/s; geri giderken ileri < 0)
//   kaymaAcisi      hız ile burun arasındaki açı (°)    donus          burnun dönüş hızı (rad/s, sola +)
//   boyunaG, yanalG ivme (g)                            egim           yolun eğimi, burun yönünde (yükseklik/yol)
//   gaz, fren       pedal (0–1)                         elFreni, stop  el freni çekili mi, stop lambası yanıyor mu
//   direksiyon      -1 (sol) … 1 (sağ)                  vites          -1 geri, 1…vitesSayisi
//   vitesGecisi     vites değişiyor mu                  devir, devirOrani   d/dk; 0 rölanti, 1 kesme
//   rolanti, kesme  d/dk                                sinif          araba / super / otobus / moto
//   can, pert       dayanıklılık (0–100), araç bitti mi
function aracDurum(c){
 if(!c||!c.m)return null;
 const m=c.m,s=aracSinifi(m),Z=SURUS.sanziman,D=Z.devir[s],fw=c.fw||0,lt=c.lt||0,v=Math.hypot(c.vx||0,c.vy||0),o=c.devirO||0;
 return{hiz:v,kms:v*3.6,ileri:fw,yanal:lt,kaymaAcisi:v>1?Math.atan2(lt,Math.abs(fw))*180/Math.PI:0,donus:c.yr||0,
  boyunaG:(c.ivme||0)/9.81,yanalG:fw*(c.yr||0)/9.81,egim:c.egim||0,
  gaz:c.thr||0,fren:c.bp||0,elFreni:!!c.hb,stop:!!c.brk,direksiyon:c.steer||0,
  vites:c.vites||1,vitesSayisi:Z.vites[s],vitesGecisi:(c.vitesT||0)>0,devir:D.rolanti+(D.kesme-D.rolanti)*o,devirOrani:o,rolanti:D.rolanti,kesme:D.kesme,
  sinif:s,can:c.hp,pert:!!c.wreck||c.hp<=0};}
