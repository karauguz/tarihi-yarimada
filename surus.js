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
 // Şanzıman: tek otomatik şanzıman (vites ve devir), ses dalındaki geçici şanzımandan (ses/hesap.js vitesOranlari, vitesAdimi)
 // buraya taşındı. Vites dizisi aracın kendi tam gaz hız-zaman eğrisinden kurulur; klavyede gaz ya tam ya hiç olduğundan
 // büyütme anlık tuşa değil yumuşatılmış gaza bakar, kısa basıp bırakmak vitesi oynatmaz. Eski modelde yalnız ses, kamera ve
 // gösterge içindir; yeni modelde vites atarken çekiş kısa süre kesilir (yeni.vitesKesinti).
 sanziman:{
  vites:{araba:5,super:7,otobus:4,moto:6},        // en çok vites sayısı, araç sınıfına göre (en kısa vites enKisa sn'ye sığmazsa azalır, en az 3)
  tepe:0.97,                                    // son vitesin üst hızı vmax·tepe
  uzama:1.4,bir:1.3,enKisa:1.3,                 // her vites bir öncekinden uzama kat uzun sürer; birinci vites ikinciden bir kat; en kısa vites en az enKisa sn
  tamGaz:0.92,                                  // tam gazda büyütme devri (dizi kurulurken)
  buyut:0.56,buyutGaz:0.36,                     // büyütme devri: buyut + buyutGaz·gaz² (gazsız 0,56: gaz bırakınca üst vitese geçer; tam gazda 0,92)
  kucult:0.26,kickdown:0.33,                    // küçültme: devir kucult'un altında ya da gaz uzun süre tam basılı ve devir kickdown'un altında
  bekle:1,                                      // iki vites değişimi arasında en az bekleme (sn)
  gazYukari:0.35,gazAsagi:0.9,                  // gazın yumuşatılma süresi (sn): basınca ve bırakınca
  taban:0.08,rolantiGaz:0.3,                    // rölanti devir oranı (ses tarafındaki 0,08); dururken gaza basınca devir artışı
  gecis:0.15,gecisDusus:0.8,                    // gazdayken vites atma süresi sn; geçiş sırasında devir oranı çarpanı
  yumusak:12,                                   // devirin hedefe yaklaşma hızı (1/sn)
  devir:{araba:{rolanti:800,kesme:6500},super:{rolanti:950,kesme:8500},otobus:{rolanti:600,kesme:2600},moto:{rolanti:1300,kesme:10500}}, // d/dk
 },
 // ------------------------------------------------------------------ yeni model (sürüş planı 3. adım, ?surus=yeni)
 // Bisiklet modeli: ön ve arka aks, kütle, ağırlık merkezi, dönme ataleti. Lastik kaydıkça tutar, tepe açısını geçince
 // tutuşu düşer (sin(egri·atan(B·α))). Boyuna ivme yükü akslar arasında kaydırır: frende ön, gazda arka yüklenir.
 // Her aks tutuş dairesiyle sınırlı: gaz ya da fren aksın yanal tutuşunu yer. Aracın kimliği katalogdan (aşağıda).
 yeni:{
  vitesKesinti:0.5,                           // gazdayken vites atma süresince (sanziman.gecis) çekişin kesilen payı: vites hissi
  ivme:1.8,                                   // MODELS.acc çarpanı, eski modelle aynı (Egeya 0–100 ≈ 4,1 sn; 1,1 denendi, kullanıcıya göre araçlar kalkmıyordu)
  lastik:{tepeAci:8,egri:1.2,yukDuyar:0.12},   // tepe kayma açısı (°); eğri biçimi (1,2: tepeden sonra tutuş %5 düşer, kayma tutulabilir); yük arttıkça tutuş katsayısının düşüşü
  direksiyon:{aci:45,hiz:12,hizOlcek:16,ortala:18}, // en büyük teker açısı (°; arcade: gerçeğinden geniş); kırılma hızı (1/sn), hız arttıkça hiz/(1+v/hizOlcek) ile yavaşlar (yüksek hızda kısa basış küçük düzeltme olur); ortalanma hızı
  yardim:{                                     // arcade yardımları (0 kapalı)
   direksiyonSinir:1,                         // ön teker kayma açısı tepeyi geçmez (klavye: tuş ya tam ya hiç; 1 tam yardım)
   karsiDireksiyon:0.4,                       // savrulmada tekerleri kayma yönüne çevirme oranı
   yanalTutus:1.35,                           // virajda lastiğin boyuna tutuşa göre fazladan tuttuğu kat (arcade; 1 gerçekçi, 1,35 eski modelin çevikliği)
   yonOnceligi:0.8,                           // direksiyon kırıkken gazın kısılma oranı (tam direksiyonda gücün %20'si): gaz basılıyken de araç döner
   cekisKontrol:0.6,                          // patinajı önleme (1: çekiş tutuşun %65'inde kesilir) ve virajda arka kayınca arkaya giden gücü kısma
   abs:1,                                     // frende tekerlek kilitlenmez, direksiyon tutar
   denge:0.6,                                 // arka kayarken savrulmayı büyüten dönüşü frenler (ESP benzeri; el freninde kapalı)
   yonTutma:3,                                // burnun dönüşü direksiyonun istediğine (v·tan(teker)/aks) bu hızla (1/sn) yaklaşır: bırakınca araç düzelir, kısa basış aracı savurmaz
   donusSinir:1.15,                           // burnun dönüş hızı, tutuşun o hızda verebileceğinin (tutus·g/v) bu katını geçemez (el freninde kapalı)
   savrulmaSinir:38,savrulmaGuc:5,            // gövde kayma açısı bu dereceyi geçince araç toparlanmaya zorlanır
  },
  elFreni:{kilit:0.55,yanal:0.18},             // el freni: arka aksın boyuna frenlemesi ve kalan yanal tutuşu (aks tutuşunun oranı)
  yuk:{oran:0.7,yumusak:9},                    // ağırlık aktarımı (1 gerçek; arcade için az) ve gecikmesi (yaylanma, 1/sn)
  kamera:{kayma:0.45,ivme:0.12,enCok:1.5,yumusak:3}, // kamera (yalnız yeni modelde): kayarken bakış, burunla gidiş yönü arasına bu oranla döner; boyuna ivmenin m/(m/s²) katı kadar uzaklaşır (gaz) ya da yaklaşır (fren), en çok enCok m, yumuşatma 1/sn
  iz:{arka:1.15,on:1.3,aralik:2},              // lastik izi (yeni modelde gerçek kaymadan): kayma açısı tepe açısının bu katını geçince iz başlar, aralik kat daha fazlasında tam koyu
  dusukHiz:{alt:3,ust:7},
  // Devrilme: yanal ivme statik devrilme eşiğinin (iz/(2·ağırlık merkezi) g) esik katını geçince (yüksek gövdeli araçta aşırı sert
  // viraj) ya da araç yan kayarken yanHiz m/s'ten hızlı çarpınca devrilir ve yuvarlanır: gövde (kesiti iz × boy·ağırlık merkezi
  // kutusu) yan hızdan yuvarla katıyla dönme hızı alır, kenarının üstünde ağırlıkla döner; her yüzüne (yan, tavan, öbür yan, teker)
  // çarpınca dönme hızının kayip kadarı kalır, sonum sürekli söndürür. Çarpmada dönme otur rad/s'nin altına inerse o yüzüne oturur.
  // Egeya ~9 m/s'te yanına, 10–18 m/s'te tavanına, ~22 m/s'te öbür yanına, ~30 m/s'te tam tur atıp tekerine düşer. Yan yatan araç
  // durunca kendiHiz'den yavaş devrildiyse kendi tekerine döner (doğrulmaya meyilli); tavanındaki araç oyuncu inip itince
  // (itmeYan / itmeTavan sn) donme rad/s ile doğrulur. Devrik araç sürtünme·g ile yavaşlar, sürülemez.
  devrilme:{esik:2,iz:0.85,yanHiz:8,kendiHiz:10,surtunme:0.7,donme:5,itmeYan:1.5,itmeTavan:3,hasar:12,yuvarla:1,kayip:0.6,sonum:0.4,otur:1,boy:2.7},
  // Hasar (arcade): esik altındaki çarpma cana işlemez (sürtünme, park çarpması), üstü carpma katıyla işler. Binaya çarpma 50 km/s'te
  // ~%6, 100 km/s'te ~%16 can. Can duman'ın altında açık, koyuDuman'ın altında koyu duman; alev yalnız pert (can 0) olunca, yanma sn
  // sonra patlar.
  hasar:{carpma:0.3,esik:4,yanma:8,duman:30,koyuDuman:12},
 },
 // Araç kataloğu: gövdeye göre varsayılan (yeni eklenen araç için), araca göre özel değerler (her araç kendi kaydıyla). kutle kg; onAgirlik ön aksa düşen ağırlık oranı;
 // aks aks mesafesi / boy; agirlikMerkezi yerden m; cekisOn çekişin öne düşen payı (1 önden, 0 arkadan); tutus lastik
 // tutuş katsayısı (g); fren istenen fren ivmesi (g, tutuşla sınırlı); frenOn fren dağılımı; atalet dönme ataleti çarpanı
 // (küçük: çevik); denge ön/arka tutuş dengesi (1'in altında: önce burun kayar, araç güvenli; 1'in üstünde: arka kolay kayar).
 katalog:{
  govde:{
   sedan:  {kutle:1250,onAgirlik:0.6, aks:0.6, agirlikMerkezi:0.52,cekisOn:1,tutus:2.0, fren:1.25,frenOn:0.68,atalet:0.72, denge:0.94},
   hatch:  {kutle:1350,onAgirlik:0.6, aks:0.6, agirlikMerkezi:0.5, cekisOn:1,tutus:2.05,fren:1.3, frenOn:0.68,atalet:0.72, denge:0.94},
   box:    {kutle:1050,onAgirlik:0.54,aks:0.58,agirlikMerkezi:0.55,cekisOn:0,tutus:1.8,fren:1.1, frenOn:0.66,atalet:0.76,denge:0.94},
   sport:  {kutle:1300,onAgirlik:0.52,aks:0.61,agirlikMerkezi:0.47,cekisOn:0,tutus:2.15,fren:1.35,frenOn:0.64,atalet:0.68,denge:0.94},
   super:  {kutle:1450,onAgirlik:0.42,aks:0.58,agirlikMerkezi:0.42,cekisOn:0,tutus:2.35,fren:1.45,frenOn:0.62,atalet:0.64, denge:0.94},
   coupe:  {kutle:1500,onAgirlik:0.39,aks:0.54,agirlikMerkezi:0.45,cekisOn:0,tutus:2.25,fren:1.45,frenOn:0.62,atalet:0.68,denge:0.94},
   van:    {kutle:1400,onAgirlik:0.58,aks:0.62,agirlikMerkezi:0.65,cekisOn:1,tutus:1.75, fren:1.1, frenOn:0.7, atalet:0.8,   denge:0.94},
   minibus:{kutle:2300,onAgirlik:0.55,aks:0.6, agirlikMerkezi:0.8, cekisOn:0,tutus:1.55,fren:1,   frenOn:0.7, atalet:0.9, denge:0.94},
   bus:    {kutle:12000,onAgirlik:0.38,aks:0.5,agirlikMerkezi:1.2, cekisOn:0,tutus:1.25,   fren:0.75,frenOn:0.6, atalet:1.0, denge:0.94},
  },
  arac:{   // dört tekerlekli bütün araçlar (motosikletler eski modelde); değerler gerçek karşılıklarından, oyun için tutuş yüksek
   //       kutle         onAgirlik       aks            agirlikMerkezi       cekisOn     tutus        fren        frenOn         atalet        denge
   egea:  {kutle:1260,onAgirlik:0.62,aks:0.6, agirlikMerkezi:0.53,cekisOn:1,   tutus:2,   fren:1.25,frenOn:0.7, atalet:0.72,denge:0.92}, // önden çekişli sedan: güvenli, zorlayınca burnu kaçar
   taxi:  {kutle:1340,onAgirlik:0.6, aks:0.6, agirlikMerkezi:0.55,cekisOn:1,   tutus:1.95,fren:1.2, frenOn:0.7, atalet:0.76,denge:0.9},  // Egeya taksi: tüp ve yolcuyla ağır, daha uysal
   police:{kutle:1320,onAgirlik:0.61,aks:0.6, agirlikMerkezi:0.52,cekisOn:1,   tutus:2.05,fren:1.35,frenOn:0.7, atalet:0.72,denge:0.93}, // Egeya polis: sert yay, iyi fren
   dogan: {kutle:1000,onAgirlik:0.53,aks:0.57,agirlikMerkezi:0.56,cekisOn:0,   tutus:1.8, fren:1.05,frenOn:0.64,atalet:0.76,denge:1},    // Şahinci, arkadan itişli kutu: hafif, gazla arkası kayar
   korola:{kutle:1080,onAgirlik:0.51,aks:0.57,agirlikMerkezi:0.58,cekisOn:0,   tutus:1.75,fren:1.05,frenOn:0.64,atalet:0.82,denge:0.97}, // Kartalcık, Şahinci'nin station'ı: arkası ağır, daha uysal ve tembel
   klio:  {kutle:900, onAgirlik:0.52,aks:0.59,agirlikMerkezi:0.54,cekisOn:0,   tutus:1.7, fren:1,   frenOn:0.64,atalet:0.7, denge:1.03}, // Murad 124: en hafif, kısa, arkası oynak
   megan: {kutle:950, onAgirlik:0.61,aks:0.56,agirlikMerkezi:0.56,cekisOn:1,   tutus:1.75,fren:1.05,frenOn:0.68,atalet:0.78,denge:0.88}, // Torus, önden çekişli: yumuşak, belirgin burun kaçırır
   anatol:{kutle:860, onAgirlik:0.53,aks:0.57,agirlikMerkezi:0.53,cekisOn:0,   tutus:1.65,fren:0.95,frenOn:0.64,atalet:0.74,denge:1},    // Anatol A1, cam elyafı gövde: hafif ama lastik ve fren zayıf
   pasat: {kutle:2100,onAgirlik:0.47,aks:0.63,agirlikMerkezi:0.52,cekisOn:0,   tutus:2,   fren:1.3, frenOn:0.66,atalet:0.82,denge:0.93}, // Tokk T-10, elektrikli: ağır ama batarya altta, arkadan itişli, dengeli
   doblu: {kutle:1450,onAgirlik:0.6, aks:0.62,agirlikMerkezi:0.72,cekisOn:1,   tutus:1.65,fren:1.05,frenOn:0.7, atalet:0.85,denge:0.87}, // Doblu, yüksek kutu: virajda erken burun kaçırır
   m3:    {kutle:950, onAgirlik:0.53,aks:0.56,agirlikMerkezi:0.45,cekisOn:0,   tutus:2,   fren:1.3, frenOn:0.64,atalet:0.66,denge:1.01}, // STC-61, hafif arkadan itişli spor: çevik, sınırda oynak
   merso: {kutle:1500,onAgirlik:0.53,aks:0.59,agirlikMerkezi:0.55,cekisOn:0,   tutus:1.85,fren:1.2, frenOn:0.66,atalet:0.82,denge:0.95}, // Mersedes kasa, arkadan itişli: ağır, sakin, uzun yolcu
   bemve: {kutle:1850,onAgirlik:0.53,aks:0.6, agirlikMerkezi:0.5, cekisOn:0.3, tutus:2.15,fren:1.45,frenOn:0.64,atalet:0.72,denge:0.97}, // M-Beş: arkaya yatkın dört çeker, güçlü, gazla arkası açılır
   avdi:  {kutle:1850,onAgirlik:0.58,aks:0.6, agirlikMerkezi:0.52,cekisOn:0.45,tutus:2.05,fren:1.35,frenOn:0.66,atalet:0.76,denge:0.9},  // A-Altı, önü ağır dört çeker: her havada tutar, burnu kaçırır
   porsa: {kutle:1640,onAgirlik:0.38,aks:0.54,agirlikMerkezi:0.45,cekisOn:0.3, tutus:2.25,fren:1.55,frenOn:0.58,atalet:0.66,denge:0.95}, // 9-Bir-Bir Turbo, motor arkada: çıkışta çok çeker, kalkışta burnu hafif
   ferro: {kutle:1430,onAgirlik:0.41,aks:0.59,agirlikMerkezi:0.4, cekisOn:0,   tutus:2.3, fren:1.5, frenOn:0.6, atalet:0.62,denge:0.97}, // Rosso F8, ortadan motorlu arkadan itişli: çok tutar, sınırı keskin
   lambo: {kutle:1420,onAgirlik:0.43,aks:0.57,agirlikMerkezi:0.4, cekisOn:0.35,tutus:2.35,fren:1.55,frenOn:0.6, atalet:0.62,denge:0.95}, // Toro, ortadan motorlu dört çeker: çevik ve güvenli
   bugi:  {kutle:1995,onAgirlik:0.43,aks:0.6, agirlikMerkezi:0.42,cekisOn:0.35,tutus:2.3, fren:1.55,frenOn:0.6, atalet:0.7, denge:0.95}, // Şiron: ağır dört çeker, düz yolda roket, virajda kütlesini hissettirir
   dolmus:{kutle:2600,onAgirlik:0.5, aks:0.64,agirlikMerkezi:0.85,cekisOn:0,   tutus:1.45,fren:0.95,frenOn:0.66,atalet:1,   denge:0.88}, // Fort Tranzit dolmuş: yüksek ve ağır, erken burun kaçırır
   bus:   {kutle:12000,onAgirlik:0.38,aks:0.5,agirlikMerkezi:1.2, cekisOn:0,   tutus:1.25,fren:0.75,frenOn:0.6, atalet:1,   denge:0.94}, // İETT otobüsü: 12 m, ağır, geniş döner
  },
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
// Elle verilmiş aralıklar: oranlar ve yardımlar sıfır olabilir (yardım kapalı, arkadan itiş). Diğerleri değerin kendisinden (panel).
const SURUS_ARALIK=[
 [/^yeni\.yardim\.savrulmaSinir$/,5,90,1],[/^yeni\.yardim\.savrulmaGuc$/,0,20,0.5],[/^yeni\.yardim\.yonTutma$/,0,12,0.25],[/^yeni\.yardim\.yanalTutus$/,1,2,0.05],[/^yeni\.kamera\.(kayma|ivme)$/,0,1,0.01],[/^yeni\.yardim\./,0,1.5,0.05],
 [/\.(cekisOn|frenOn|onAgirlik)$/,0,1,0.01],[/^katalog\..*\.denge$/,0.5,1.5,0.01],[/^yeni\.yuk\.oran$/,0,1.5,0.05],[/^yeni\.hasar\.carpma$/,0,3,0.05],[/^yeni\.hasar\.esik$/,0,30,0.5],[/^yeni\.hasar\.(duman|koyuDuman)$/,0,100,1],[/^yeni\.vitesKesinti$/,0,1,0.05],[/^yeni\.elFreni\./,0,1,0.01],
];
function surusAralik(yol){for(const[re,min,max,step]of SURUS_ARALIK)if(re.test(yol))return{min,max,step};return null;}
function surusUygula(girdi){
 const duz=girdi&&typeof girdi==='object'?surusYapraklar(girdi):[],uygulanan=[],reddedilen=[];
 for(const[yol,v]of duz){const resmi=surusOku(SURUS_RESMI,yol);
  if(typeof resmi!=='number'){reddedilen.push({yol,neden:'bilinmeyen ayar'});continue;}
  if(typeof v!=='number'||!Number.isFinite(v)){reddedilen.push({yol,neden:'sonlu sayı değil'});continue;}
  const ar=surusAralik(yol);
  if(ar?(v<ar.min||v>ar.max):(resmi>0&&v<=0)){reddedilen.push({yol,neden:ar?'aralık dışı ('+ar.min+'–'+ar.max+')':'pozitif olmalı'});continue;}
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
// ------------------------------------------------------------------ yeni model (?surus=yeni)
// Hangi model: yalnız oyuncunun dört tekerlekli aracı, ?surus=yeni bayrağıyla ve çevrimiçi yarışta değilken (yarış herkes
// için aynı fizikle koşulur). Polis ve trafik araçları eski modelde kalır. F9 oyun içinde eski ve yeni arasında geçer.
const SURUS_SECIM={yeni:false};
function surusYarista(){return typeof window!=='undefined'&&!!(window.YARIS&&YARIS.Y&&YARIS.Y.yaris);}
function surusYeniMi(c){return SURUS_SECIM.yeni&&c===player.car&&c.m.type!=='moto'&&!surusYarista();}
// aracın katalog değerleri: gövde varsayılanı, üstüne araca özel değerler (panel canlı değiştirebilir, her adımda okunur)
function aracKatalog(c){const K=SURUS.katalog,m=c.m,g=K.govde[m.body]||K.govde.sedan,o=K.arac[c.mk];return o?Object.assign({},g,o):g;}
const DER=Math.PI/180;
// Lastik: yanal kuvvet oranı kayma açısına göre (Pacejka'nın sade biçimi). Tepe açısında 1, sonra azalır.
function lastikEgri(al,Y){const C=Y.lastik.egri,B=Math.tan(Math.PI/(2*C))/(Y.lastik.tepeAci*DER);return Math.sin(C*Math.atan(B*al));}
// Aks: istenen boyuna kuvveti tutuş dairesine sığdırır, kalan yanal tutuşu verir. limit < 1: yardım (çekiş kontrolü, ABS) kuvveti
// tutuşun bu payında keser, tekerlek kaymaz. limit ≥ 1 (yardım kapalı): tutuşu aşan kuvvet tekerleği kaydırır (patinaj ya da
// kilitlenme): boyuna tutuşun %90'ı kalır, yanal tutuş %30'a düşer.
function aksKuvvet(Fx,cap,limit){
 if(limit<1)Fx=clamp(Fx,-cap*limit,cap*limit);
 if(Math.abs(Fx)<=cap)return{Fx,yanal:Math.sqrt(Math.max(0,cap*cap-Fx*Fx)),patinaj:0};
 return{Fx:Math.sign(Fx)*cap*0.9,yanal:cap*0.3,patinaj:1};}
function carAdimYeni(c,dt,acc,steer,hb){
 const S=SURUS,Y=S.yeni,Ya=Y.yardim,m=c.m,K=aracKatalog(c),g=S.yokus.g,F=S.fren,G=S.geri;
 const ca=Math.cos(c.a),sa=Math.sin(c.a);let u=c.vx*ca+c.vy*sa,v=-c.vx*sa+c.vy*ca,r=c.r===undefined?(c.yr||0):c.r;
 const Pk=c===player.car?PERK:{acc:1,vmax:1},dmg=c.hp<S.hasar.agirHp?S.hasar.agirKat:c.hp<S.hasar.ortaHp?S.hasar.ortaKat:1,vmax=m.vmax*dmg*Pk.vmax;
 if(c.wreck||c.hp<=0){acc=0;steer=0;}
 c.thr=Math.max(0,acc);c.hb=!!hb;
 // geometri: aks mesafesi, ağırlık merkezinin akslara uzaklığı (a öne, b arkaya), dönme ataleti
 const wb=m.L*K.aks,b=wb*K.onAgirlik,a=wb-b,M=K.kutle,Iz=M*a*b*K.atalet,h=K.agirlikMerkezi,au=Math.abs(u);
 // direksiyon: tuş tam ya da hiç; yardım tam direksiyonu hızdaki tutuş sınırına (artı tepe kayma açısına) indirir
 {const Dr=Y.direksiyon,s0=c.steer||0,kir=Math.abs(steer)>Math.abs(s0)&&steer*s0>=0;   // kırarken hıza göre yavaş, bırakırken çabuk
  c.steer=lerp(s0,steer,Math.min(1,dt*(kir?Dr.hiz/(1+au/Dr.hizOlcek):Dr.ortala)));}
 // direksiyon sınırı yardımı: ön teker, ön aksın gittiği yönden en çok tepe kayma açısı kadar ayrılır. Tam direksiyon önü
 // tutuşun tepesinde tutar, ötesine geçip aracı sürüklemez; araç kayarken teker kendiliğinden kayma yönüne bakar.
 const dmax=Y.direksiyon.aci*DER;let delta=c.steer*dmax;
 if(Ya.direksiyonSinir>0&&u>1){const yf=Math.atan2(v+a*r,u),tp=Y.lastik.tepeAci*DER,ws=clamp((u-1)/3,0,1)*Math.min(1,Ya.direksiyonSinir);
  // tutuş sınırındaki dönüşün kinematik teker açısı: bunun altı sınırlanmaz (yavaşta direksiyon tam, virajın girişi çabuk).
  // Arka kaymaya başlayınca bu pay kalkar, ön teker yine kayma yönüne göre sınırlanır (savrulmayı büyütmesin).
  const arP=c.kayma?Math.abs(c.kayma.arka):0,dg=Math.atan(wb*K.tutus*Math.max(1,Ya.yanalTutus||1)*g/(u*u))*clamp(1-arP/tp,0,1);
  delta+=(clamp(delta,Math.min(yf-tp,-dg),Math.max(yf+tp,dg))-delta)*ws;}
 const beta=au>1?Math.atan2(v,au):0;
 // karşı direksiyon yardımı (yakalama): arka kayarken oyuncu direksiyonu bırakır ya da ters çevirirse ön teker kayma yönüne döner.
 // Oyuncu virajın içine kırmaya devam ederse dokunmaz (dönmek istiyordur; savrulmayı denge yardımı tutar).
 const arO=c.kayma?c.kayma.arka:0,tepe=Y.lastik.tepeAci*DER;
 if(Ya.karsiDireksiyon>0&&u>2&&Math.abs(arO)>tepe&&c.steer*Math.sign(arO)>=-0.2)
  delta=clamp(delta+Ya.karsiDireksiyon*(arO-Math.sign(arO)*tepe),-Y.direksiyon.aci*DER,Y.direksiyon.aci*DER);
 // ağırlık aktarımı: boyuna ivme (bir önceki adımdan, yaylanma gecikmesiyle) yükü akslar arasında kaydırır
 const ax=c.ax||0,dF=M*ax*h/wb*Y.yuk.oran,Fz0f=M*g*b/wb,Fz0r=M*g*a/wb;
 const Fzf=Math.max(0.15*M*g,Fz0f-dF),Fzr=Math.max(0.15*M*g,Fz0r+dF);
 const dn=Math.sqrt(K.denge),muF=K.tutus*dn*(1-Y.lastik.yukDuyar*(Fzf/Fz0f-1)),muR=K.tutus/dn*(1-Y.lastik.yukDuyar*(Fzr/Fz0r-1));
 const capF=muF*Fzf,capR=muR*Fzr,yk=Math.max(1,Ya.yanalTutus||1),muY=K.tutus*yk;   // yk: arcade yanal tutuş (virajda lastik boyunadan çok tutar)
 // boyuna istek: gaz, fren, geri vites, boşta yavaşlama (eski modelle aynı mantık)
 let surus=0,fren=0,bosta=0;
 if(acc>=0)c.revT=0;
 if(acc>0){c.bp=0;if(u<-S.yonEsik)fren=S.geriGazFren;else surus=m.acc*Y.ivme*acc*dmg*Pk.acc*GUC(u/vmax);}
 else if(acc<0){if(u>S.yonEsik){c.bp=Math.min(1,(c.bp||0)+dt*F.artis);fren=K.fren*g*(F.ilk+(1-F.ilk)*c.bp);c.revT=0;}
  else{c.bp=0;c.revT=(c.revT||0)+dt;if(c.revT<G.bekle)fren=G.durdur;else if(u>-Math.min(G.azami,m.vmax*G.azamiOran))surus=-m.acc*Y.ivme*G.ivmeOran;}}
 else{c.bp=0;const B=S.bosta;bosta=Math.min(B.tavan,B.taban+au*B.egim)+au*B.hava;}
 // yön önceliği (arcade): direksiyon kırıkken gaz kısılır, lastik tutuşu çekişe değil dönüşe gider (klavyede gaz basılı viraj alınır)
 if(surus>0&&u>5)surus*=Math.max(0.1,1-clamp(Ya.yonOnceligi,0,1)*Math.abs(c.steer||0));
 if(surus>0&&(c.vitesT||0)>0)surus*=1-clamp(Y.vitesKesinti,0,1);   // vites atarken çekiş kısa süre kesilir (şanzıman gecis sn)
 const yon=u>=0?1:-1,fd=M*surus,fb=M*fren,cek=clamp(K.cekisOn,0,1);
 let FxF=fd*cek-yon*fb*K.frenOn,FxR=fd*(1-cek)-yon*fb*(1-K.frenOn);
 // çekiş kontrolü: çekiş aksın tutuşunun bir payıyla sınırlı; arka kaymaya başlayınca (virajda gaz) arkaya giden güç de kesilir,
 // gaz aracı fırlatmaz. ABS: fren tutuşun %92'sini geçmez, tekerlek kilitlenmez.
 const tk=clamp(Ya.cekisKontrol,0,1),tcl=1-0.35*tk,absl=Ya.abs>0?0.92:1.2;
 const arK=c.kayma?Math.abs(c.kayma.arka)/(Y.lastik.tepeAci*DER):0,tclR=tcl*clamp(1-tk*1.5*Math.max(0,arK-0.4),0.15,1);
 const lim=(Fx,arka)=>Fx*yon<0?absl:arka?tclR:tcl;
 let on=aksKuvvet(FxF,capF,lim(FxF,false)),ark;
 if(hb&&au>0.3)ark={Fx:-yon*capR*Y.elFreni.kilit,yanal:capR*Y.elFreni.yanal,patinaj:1};
 else ark=aksKuvvet(FxR,capR,lim(FxR,true));
 // yanal: tekerin kayma açısı (teker eksenine göre), kuvvet tutuş dairesinde kalanla sınırlı
 const cd=Math.cos(delta),sd=Math.sin(delta),vfy=v+a*r,vry=v-b*r;
 const wfx=u*cd+vfy*sd,wfy=-u*sd+vfy*cd;
 const af=au>0.05||Math.abs(vfy)>0.05?Math.atan2(wfy,Math.abs(wfx)):0,ar=au>0.05||Math.abs(vry)>0.05?Math.atan2(vry,au):0;
 const FyF=clamp(-capF*yk*lastikEgri(af,Y),-on.yanal*yk,on.yanal*yk),FyR=clamp(-capR*yk*lastikEgri(ar,Y),-ark.yanal*yk,ark.yanal*yk);
 // gövdeye kuvvet ve tork
 let Fx=on.Fx*cd-FyF*sd+ark.Fx-yon*M*bosta,Fy=on.Fx*sd+FyF*cd+FyR;
 let Mz=a*(on.Fx*sd+FyF*cd)-b*FyR;
 // denge yardımı (ESP benzeri): arka tepe kayma açısını geçmiş ve dönüş kaymayı büyütüyorsa dönüşe ters tork. El freninde kapalı (drift isteniyor).
 if(Ya.denge>0&&!hb&&u>3&&Math.abs(ar)>tepe*1.4&&r*ar<0)Mz-=Math.sign(r)*Iz*Ya.denge*20*(Math.abs(ar)-tepe*1.4);
 // savrulma sınırı (arcade): gövde kayma açısı sınırı geçince yanal kayma söndürülür, savrulmayı büyüten dönüş frenlenir
 const asim=Ya.savrulmaSinir*DER,fazla=Math.max(0,Math.abs(beta)-asim);
 if(fazla>0&&u>3){Fy-=Math.sign(v)*M*Ya.savrulmaGuc*fazla*g;if(r*beta<0)r*=Math.max(0,1-Ya.savrulmaGuc*fazla*dt*4);}
 // yokuş
 let egimI=0;
 if(TOPO3&&R3){const Yk=S.yokus,hh=Yk.olcu,gF=(hAt(c.x+ca*hh,c.y+sa*hh)-hAt(c.x-ca*hh,c.y-sa*hh))/(2*hh);c.egim=gF;
  const tut=hb||(acc<0&&au<S.durHiz&&c.revT<G.bekle);if(!tut)egimI=-g*gF/Math.sqrt(1+gF*gF);}
 // tümleme (yarı kapalı Euler: önce hızlar, sonra konum)
 const u0=u;
 u+=(Fx/M+egimI+v*r)*dt;v+=(Fy/M-u0*r)*dt;r+=Mz/Iz*dt;
 // fren ve boşta yavaşlama aracı durdurur, geri götürmez
 if((fren>0||bosta>0||(hb&&au>0.3))&&surus===0&&u*u0<0&&Math.abs(v)<1)u=0;   // yan kayarken değil: dönen araçta ileri hız işaret değiştirir
 const sp=Math.hypot(u,v);
 if((hb||(acc<0&&c.revT<G.bekle))&&sp<S.durHiz){u=0;v=0;}
 // park hızı: kinematik bisiklet (arka aks kaymaz) ile karışım. Toplam hıza bakar: yan kayan araç kinematiğe düşmez.
 const DH=Y.dusukHiz,w=clamp((sp-DH.alt)/(DH.ust-DH.alt),0,1);
 if(w<1){const rk=u*Math.tan(delta)/wb;r=w*r+(1-w)*rk;v=w*v+(1-w)*rk*b;const s2=Math.hypot(u,v);if(s2>1e-6){u*=sp/s2;v*=sp/s2;}}   // karışım hızı büyütmez
 // yön tutma ve dönüş hızı sınırı (arcade): araç direksiyonun istediği kadar ve tutuşun izin verdiğinden hızlı dönmez;
 // kısa direksiyon basışı ve gazla kayma aracı fırlatmaz, direksiyon bırakılınca araç düzelir
 if(Ya.yonTutma>0&&!hb&&u>3){const rh=u*Math.tan(delta)/wb,rm=muY*g/u;r+=(clamp(rh,-rm,rm)-r)*Math.min(1,dt*Ya.yonTutma);}
 if(Ya.donusSinir>0&&!hb&&Math.abs(u)>5){const rm=muY*g/Math.abs(u)*Ya.donusSinir,fz=Math.abs(r)-rm;if(fz>0)r-=Math.sign(r)*fz*Math.min(1,dt*15);}
 // durum: ağırlık aktarımı için boyuna ivme (yaylanma gecikmeli), telemetri ve ses için kayma ve yük
 c.ax=ax+(Fx/M-ax)*Math.min(1,dt*Y.yuk.yumusak);c.ay=Fy/M;
 c.kayma={on:af,arka:ar,govde:beta,patinajOn:on.patinaj,patinajArka:ark.patinaj};c.yuk={on:Fzf,arka:Fzr};
 {const D=S.dalis,tgt=c.bp>D.frenEsik&&u>D.frenHiz?D.fren*c.bp:acc>0&&u<D.kalkisHiz?D.kalkis*acc:0;c.dive=(c.dive||0)+(tgt-(c.dive||0))*Math.min(1,dt*D.yumusak);}
 c.a+=r*dt;c.r=r;c.yr=r;c.fw=u;c.lt=v;
 c.brk=(acc<0&&u>F.lamba)||hb||(acc<0&&c.revT<G.bekle&&Math.abs(u)<S.durHiz)?1:0;
 const nx=Math.cos(c.a),ny=Math.sin(c.a);c.vx=nx*u-ny*v;c.vy=ny*u+nx*v;
 const sp0=Math.hypot(c.vx,c.vy),ns=Math.min(S.altAdim.enCok,Math.ceil(sp0*dt/S.altAdim.boy));for(let k=0;k<ns;k++)moveCar(c,dt/ns);
 const carpti=sp0>2&&Math.hypot(c.vx,c.vy)<sp0*0.7;if(carpti)c.r*=0.3;   // çarpınca dönme de söner
 devrilmeDenetle(c,carpti?v:0);}   // v: çarpmadan önceki yan hız
// ------------------------------------------------------------------ devrilme (yalnız yeni model)
// Statik devrilme eşiği (g): iz genişliğinin yarısı / ağırlık merkezi yüksekliği. Sedan ~1,4, Doblu ~1,1, otobüs ~0,9.
function devrilmeEsigi(c){const D=SURUS.yeni.devrilme,K=aracKatalog(c);return c.Wd*D.iz/(2*K.agirlikMerkezi);}
// Devrik gövde kesiti: genişlik iz (c.Wd), yükseklik boy·ağırlık merkezi (sedan ~1,4 m, Doblu ~1,9, otobüs ~3,2).
function devrikBoyut(c){const K=aracKatalog(c);return{W:c.Wd,H:K.agirlikMerkezi*SURUS.yeni.devrilme.boy};}
// Yuvarlanmanın bir adımı (dönme açısı d.aci ≥ 0, devrilme yönünde; dönme hızı d.w). Kutu yere kenarıyla basar: ağırlık merkezi
// yüksekliği h(φ) = W/2·|sin φ| + H/2·|cos φ|, ağırlık torku −g·h'(φ), kenar çevresinde eylemsizlik (W²+H²)/3. Her yüze (φ = k·π/2)
// gelişte çarpma: hızın kayip kadarı kalır; otur'un altındaysa yüzüne oturur. Döner: çarpılan yüz (k) ya da -1.
function yuvarlanAdim(d,B,D,dt){
 const Ip=(B.W*B.W+B.H*B.H)/3,s=Math.sin(d.aci),co=Math.cos(d.aci),dh=B.W/2*Math.sign(s)*co-B.H/2*Math.sign(co)*s;
 d.w+=-SURUS.yokus.g*dh/Ip*dt;d.w*=Math.exp(-D.sonum*dt);
 const q=Math.PI/2,a0=d.aci;d.aci+=d.w*dt;
 const k0=Math.floor(a0/q+1e-9),k1=Math.floor(d.aci/q+1e-9);
 if(k1===k0&&d.aci>0)return-1;
 const k=d.aci<=0?0:d.w>0?k1:k0;d.w*=D.kayip;
 if(k===0||Math.abs(d.w)<D.otur){d.aci=k*q;d.w=0;d.oturdu=true;}
 return k;}
// Devrilmeden sonra nereye oturacağı (yalnız bilgi ve sınama için; adımlar aynı yoldan gider): radyan, π/2 yan, π tavan, 2π teker.
function yuvarlanSonu(c,w0){const D=SURUS.yeni.devrilme,B=devrikBoyut(c),d={aci:0,w:w0},h=1/SURUS.adim.hz;
 for(let i=0;i<30*SURUS.adim.hz&&!d.oturdu;i++)yuvarlanAdim(d,B,D,h);return d.aci;}
// Devrilme denetimi, her adımın sonunda. yanCarpma: bu adımda çarpmadan önceki yan hız (m/s), çarpma yoksa 0.
function devrilmeDenetle(c,yanCarpma){
 const D=SURUS.yeni.devrilme,ay=(c.ay||0)/9.81;let neden=null,hiz=0,yon=0;
 if(Math.abs(ay)>devrilmeEsigi(c)*D.esik){neden='viraj';hiz=Math.abs(c.lt||0);yon=-Math.sign(ay);}          // virajın dışına devrilir
 else if(Math.abs(yanCarpma)>D.yanHiz){neden='carpma';hiz=Math.abs(yanCarpma);yon=Math.sign(yanCarpma);}  // kayma yönüne devrilir
 if(!neden)return false;
 // dönme hızı: yan hızın ağırlık merkezinden kenar çevresinde açısal momentuma dönmesi; virajda en az kenarı aşacak kadar
 const B=devrikBoyut(c),Ip=(B.W*B.W+B.H*B.H)/3,asma=Math.sqrt(2*SURUS.yokus.g*(Math.hypot(B.W,B.H)/2-B.H/2)/Ip)*1.15;
 const w=Math.max(neden==='viraj'?asma:0,D.yuvarla*hiz*(B.H/2)/Ip);
 c.devrik={aci:0,w,hedef:yuvarlanSonu(c,w),yon:yon||1,t:0,neden,kendi:hiz<D.kendiHiz,donus:false,oturdu:false};
 if(c.devrik.hedef<=0){c.devrik=null;return false;}   // kenarı aşamadı: tekerine geri düştü
 if(typeof damage==='function')damage(c,D.hasar+hiz,0,(yon||1)*c.Wd/2);   // devrildiği yan ezilir
 return true;}
// Yüzüne çarpan devrik aracın o yanı göçer (yan, tavan); yalnız yeni modelin hasarında
function devrikGocuk(c,k,w){if(!c.dents||c.model!=='yeni'||c.dents.length>=14||k%4===0||w<1.5)return;
 const s=Math.min(1,0.25+w/8);if(k%4===2)c.dents.push([0,0,s,1]);else c.dents.push([0,(k%4===1?1:-1)*c.devrik.yon*c.Wd/2,s]);}
// Devrik aracın adımı: sürülemez, sürtünerek yavaşlar, yuvarlanır; yüzüne oturur. Yan yatan ve yavaş devrilmiş araç durunca
// kendi tekerine döner; itilen araç da (devrikDogrult) en yakın teker yüzüne döner.
function devrikAdim(c,dt){
 const d=c.devrik,D=SURUS.yeni.devrilme,q=Math.PI/2;d.t+=dt;if(d.w==null)d.w=0;
 c.thr=0;c.bp=0;c.hb=false;c.brk=0;c.steer=lerp(c.steer||0,0,Math.min(1,dt*6));
 const sp=Math.hypot(c.vx,c.vy),dec=D.surtunme*SURUS.yokus.g*dt,k=sp>dec?(sp-dec)/sp:0;c.vx*=k;c.vy*=k;
 c.r=(c.r||0)*Math.exp(-3*dt);c.a+=c.r*dt;c.yr=c.r;
 const fx=Math.cos(c.a),fy=Math.sin(c.a);c.fw=c.vx*fx+c.vy*fy;c.lt=-c.vx*fy+c.vy*fx;c.ay=0;c.ax=0;
 if(!d.oturdu&&!d.donus&&d.w===0&&Math.abs(d.aci/q-Math.round(d.aci/q))<1e-6)d.oturdu=true;   // dışarıdan yüzüne konmuş
 if(d.donus){const hd=Math.round(d.aci/(4*q)+1e-9)*4*q,s=Math.sign(hd-d.aci);
  d.aci+=s*D.donme*dt;if(s===0||Math.sign(hd-d.aci)!==s){c.devrik=null;c.r=0;}}
 else if(!d.oturdu){const w0=Math.abs(d.w),y=yuvarlanAdim(d,devrikBoyut(c),D,dt);if(y>=0)devrikGocuk(c,y,w0);
  if(d.oturdu&&Math.round(d.aci/q)%4===0){c.devrik=null;c.r=0;}}   // tekerine düştü
 else if(d.kendi&&Math.round(d.aci/q)%2===1&&sp<0.3)d.donus=true;   // yan yatan, yavaş devrilmiş: durunca tekerine döner
 const ns=Math.min(SURUS.altAdim.enCok,Math.ceil(Math.hypot(c.vx,c.vy)*dt/SURUS.altAdim.boy));for(let i=0;i<ns;i++)moveCar(c,dt/ns);}
// Devrik görünüm: gövde uzun ekseni çevresinde aci kadar döner (kök yerde, ortada), en alt noktası yere değecek kadar kalkar.
function devrikKalkma(c){const d=c.devrik;if(!d)return 0;const B=devrikBoyut(c);return B.W/2*Math.abs(Math.sin(d.aci))+Math.max(0,-B.H*Math.cos(d.aci));}
// Oyuncu iterek doğrultur (index.html: devrik araca E). Süre yan yatmışta itmeYan, tavanında itmeTavan sn.
function devrikItmeSuresi(c){const D=SURUS.yeni.devrilme;return c.devrik&&Math.round(c.devrik.aci/(Math.PI/2))%2===0?D.itmeTavan:D.itmeYan;}
function devrikDogrult(c){if(c.devrik){c.devrik.donus=true;c.devrik.kendi=true;}}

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
  const yeni=surusYeniMi(c);c.model=yeni?'yeni':'eski';(c.devrik?devrikAdim:yeni?carAdimYeni:carAdim)(c,H,acc,steer,hb);c.ivme=(c.fw-f0)/H;sanziman(c,H);f.t-=H;n++;}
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
// Vites dizisi: her vitesin kırmızı çizgi hızı (m/s), artan, sonuncusu azami hız. Aracın tam gaz hız-zaman eğrisinden: ikinci
// vitesten sonra her vites bir öncekinden uzama kat uzun sürer (gerçek arabada da üst vitesler uzundur), birinci vites
// ikinciden bir kat uzun (yoksa kalkıştaki 1→2 büyütmesinde devir çöker). Büyütmeden sonra devir ≈ 0,55, 0,65, 0,7, 0,8.
// Ayar ya da ivme değişince yeniden kurulur.
const VITES_DIZI=new WeakMap();
function vitesDizisi(m,ivme){
 const Z=SURUS.sanziman,s=aracSinifi(m),top=m.vmax*Z.tepe,ana=[ivme,SURUS.gucUs,Z.uzama,Z.bir,Z.enKisa,Z.tamGaz,Z.vites[s],top].join();
 const e=VITES_DIZI.get(m);if(e&&e.ana===ana)return e.vg;
 const dt=0.02,hiz=[0];let v=0,t=0;
 while(v<0.95*top&&t<60){v+=Math.max(0,m.acc*ivme*GUC(v/m.vmax))*dt;t+=dt;hiz.push(v);}
 const w=k=>k===0?Z.bir:Math.pow(Z.uzama,k-1),pay=n=>{let q=0;for(let k=0;k<n;k++)q+=w(k);return q;};
 let n=Math.max(1,Z.vites[s]|0);while(n>3&&t/pay(n)<Z.enKisa)n--;
 const d0=t/pay(n),vg=[];let tk=0;
 for(let k=0;k<n-1;k++){tk+=d0*w(k);vg.push(Math.min(top*0.98,Math.max(hiz[Math.min(hiz.length-1,Math.round(tk/dt))]/Z.tamGaz,(vg[k-1]||0)+0.5)));}
 vg.push(top);VITES_DIZI.set(m,{ana,vg});return vg;}
// Şanzımanın bir adımı (her fizik adımında): vites ve devir. Büyütme yumuşatılmış gaza bakar (tam gazda devir 0,92'de, gazsızda
// 0,56'da: gaz bırakınca bir saniye içinde üst vites, şehirde düşük devir); küçültme devir 0,26'nın altına inince ya da gaz uzun
// süre tam basılı ve devir düşükse (kickdown). Her değişimden sonra 1 sn yeni değişim yok: vites avı yok.
function sanziman(c,dt){
 const Z=SURUS.sanziman,vg=vitesDizisi(c.m,c.model==='yeni'?SURUS.yeni.ivme:SURUS.ivme),n=vg.length,fw=c.fw||0,hiz=Math.abs(fw),gaz=clamp(c.thr||0,0,1);
 const d=c.sz||(c.sz={vites:0,bekle:0,gazS:gaz,gecis:0});
 d.gazS+=(gaz-d.gazS)*(1-Math.exp(-dt/(gaz>d.gazS?Z.gazYukari:Z.gazAsagi)));
 d.bekle=Math.max(0,d.bekle-dt);d.gecis=Math.max(0,d.gecis-dt);
 let v=clamp(d.vites|0,0,n-1);const dv=k=>hiz/vg[k];
 if(hiz<SURUS.durHiz)v=0;
 else if(!d.bekle){
  if(v<n-1&&dv(v)>Z.buyut+Z.buyutGaz*d.gazS*d.gazS){v++;d.bekle=Z.bekle;if(gaz>0.2)d.gecis=Z.gecis;}
  else if(v>0&&(dv(v)<Z.kucult||(d.gazS>0.9&&gaz>0.5&&dv(v)<Z.kickdown&&dv(v-1)<0.7))){v--;d.bekle=Z.bekle;}}
 d.vites=v;
 const r=Math.min(1,Math.max(Z.taban+0.07*clamp(hiz/3,0,1)+(v===0?gaz*Z.rolantiGaz:0),dv(v)));
 let o=clamp((r-Z.taban)/(1-Z.taban),0,1);if(d.gecis>0)o*=Z.gecisDusus;   // devir oranı: 0 rölanti, 1 kesme
 c.devirO=c.devirO===undefined?o:c.devirO+(o-c.devirO)*(1-Math.exp(-Z.yumusak*dt));
 c.vitesT=d.gecis;c.vitesSayisi=n;c.vites=fw<-SURUS.yonEsik?-1:v+1;}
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
//   model           'yeni' ya da 'eski' (?surus=yeni)   kaymaOn, kaymaArka  lastik kayma açısı (°; yalnız yeni modelde, eskide 0)
//   patinaj         tekerlek dönüyor ya da kilitli      onYuk          ön aksa düşen yük oranı (yalnız yeni modelde)
//   devrik          araç devrik mi                      devrikAci      gövdenin yana dönme açısı (°; 90 yan, 180 tavan, 270 öbür yan)
function aracDurum(c){
 if(!c||!c.m)return null;
 const yeni=c.model==='yeni'&&!!c.kayma,k=c.kayma||{},m=c.m,s=aracSinifi(m),Z=SURUS.sanziman,D=Z.devir[s],fw=c.fw||0,lt=c.lt||0,v=Math.hypot(c.vx||0,c.vy||0),o=c.devirO||0;
 return{hiz:v,kms:v*3.6,ileri:fw,yanal:lt,kaymaAcisi:v>1?Math.atan2(lt,Math.abs(fw))*180/Math.PI:0,donus:c.yr||0,
  boyunaG:(c.ivme||0)/9.81,yanalG:yeni?c.ay/9.81:fw*(c.yr||0)/9.81,egim:c.egim||0,
  gaz:c.thr||0,fren:c.bp||0,elFreni:!!c.hb,stop:!!c.brk,direksiyon:c.steer||0,
  vites:c.vites||1,vitesSayisi:c.vitesSayisi||vitesDizisi(m,c.model==='yeni'?SURUS.yeni.ivme:SURUS.ivme).length,vitesGecisi:(c.vitesT||0)>0,devir:D.rolanti+(D.kesme-D.rolanti)*o,devirOrani:o,rolanti:D.rolanti,kesme:D.kesme,
  sinif:s,can:c.hp,pert:!!c.wreck||c.hp<=0,
  devrik:!!c.devrik,devrikAci:c.devrik?(c.devrik.aci%(2*Math.PI))/DER:0,
  model:yeni?'yeni':'eski',kaymaOn:yeni?k.on/DER:0,kaymaArka:yeni?k.arka/DER:0,patinaj:yeni&&!!(k.patinajOn||k.patinajArka),
  onYuk:yeni?c.yuk.on/(c.yuk.on+c.yuk.arka):0};}
// ?surus=yeni: yeni model açık başlar; F9 eski ve yeni model arasında geçer (karşılaştırmak için). Ekranın üstünde hangi modelin
// sürüldüğü yazar. Bayrak yoksa hiçbir şey değişmez.
if(typeof location!=='undefined'&&typeof addEventListener==='function'&&/[?&]surus=yeni/.test(location.search)){
 SURUS_SECIM.bayrak=true;SURUS_SECIM.yeni=true;
 const yaz=()=>{const e=SURUS_SECIM.etiket;if(!e)return;const yr=surusYarista();
  e.textContent=(yr?'ESKİ SÜRÜŞ (yarış)':SURUS_SECIM.yeni?'YENİ SÜRÜŞ':'ESKİ SÜRÜŞ')+' · F9';e.style.background=SURUS_SECIM.yeni&&!yr?'rgba(30,120,60,0.85)':'rgba(90,90,90,0.85)';};
 const kur=()=>{const e=document.createElement('div');SURUS_SECIM.etiket=e;
  e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:6px;z-index:9000;padding:2px 9px;border-radius:4px;color:#fff;font:bold 11px sans-serif;letter-spacing:0.5px;pointer-events:none';
  document.body.appendChild(e);yaz();setInterval(yaz,500);};
 if(document.body)kur();else addEventListener('DOMContentLoaded',kur);
 addEventListener('keydown',e=>{if(e.code!=='F9')return;e.preventDefault();SURUS_SECIM.yeni=!SURUS_SECIM.yeni;yaz();
  if(typeof toast==='function')toast(SURUS_SECIM.yeni?'Yeni sürüş modeli':'Eski sürüş modeli');});
}
