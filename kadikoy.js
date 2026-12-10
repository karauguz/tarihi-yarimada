/* Kadıköy (Yeldeğirmeni, Rasimpaşa, Osmanağa) bina tipleri ve mural binaları.
   index.html bu tipleri BTIP'in sonuna ekler (15-24); binaTipi() Kadıköy semtlerinde bunları seçer, mural binaları makeBuilding'de tanınır.
   Alanlar index.html'deki BTIP ile aynı (bkz. docs/binalar.md); hc buradaki atlasın hücresidir (assets/kadikoy/cephe.jpg).
   Araştırma, Street View notları ve kaynaklar: docs/kadikoy.md. Taban planları © OpenStreetMap katkıcıları (ODbL). */
window.KADIKOY=(()=>{
 const DOKU={cephe:'assets/kadikoy/cephe.jpg',gece:'assets/kadikoy/cephe_gece.jpg',mural:'assets/kadikoy/mural.jpg'};
 const SAGIR=10;                 // atlasın sağır yan duvar hücresi (penceresiz, sıvalı kalkan duvar)
 const DOGAL=[[1,1,1]];          // taş, tuğla, ahşap: dokunun kendi rengi
 const TIP=[
  {ad:'Art Nouveau taş apartman',hc:[0],kat:3.6,bay:2.9,f:[4,6],cat:0,korn:0.5,cumba:0.3,dukkan:0.2,klima:0.3,renk:DOGAL},
  {ad:'Erken kâgir apartman',hc:[1],kat:3.4,bay:2.8,f:[3,6],cat:0,korn:0.35,cumba:0.5,dukkan:0.5,klima:0.6,
   renk:[[0.93,0.80,0.52],[0.95,0.86,0.66],[0.88,0.72,0.55],[0.96,0.92,0.82],[0.90,0.78,0.62]]},
  {ad:'Neobarok kabartmalı apartman',hc:[2],kat:3.6,bay:3.0,f:[4,6],cat:0,korn:0.45,cumba:0.6,dukkan:0.3,klima:0.4,
   renk:[[0.96,0.93,0.85],[0.93,0.88,0.80],[0.92,0.87,0.88],[0.88,0.90,0.86]]},
  {ad:'Ahşap Kadıköy evi',hc:[3],kat:3.0,bay:2.6,f:[2,3],cat:0.9,sacak:0.6,korn:0,cumba:0.6,dukkan:0,klima:0.3,renk:DOGAL},
  {ad:'Yığma tuğla ev',hc:[4],kat:3.2,bay:2.7,f:[2,4],cat:0.6,sacak:0.4,korn:0.25,cumba:0.2,dukkan:0.2,klima:0.5,renk:DOGAL},
  {ad:'Otuzlar Art Deco apartmanı',hc:[5],kat:3.2,bay:3.2,f:[4,6],cat:0,korn:0.3,cekme:0.3,dukkan:0.4,klima:0.8,
   renk:[[0.78,0.88,0.62],[0.97,0.84,0.70],[0.95,0.92,0.84],[0.80,0.88,0.92]]},
  {ad:'Altmışlar çıkmalı apartman',hc:[6],kat:3.0,bay:3.6,f:[5,7],cat:0,korn:0.2,cumba:0.8,erker:1,dukkan:0.6,klima:1.2,
   renk:[[0.86,0.85,0.82],[0.92,0.89,0.82],[0.82,0.80,0.76]]},
  {ad:'Yetmişler kuşaklı apartman',hc:[7],kat:2.9,bay:3.4,f:[5,7],cat:0,korn:0.2,dukkan:0.7,klima:1.3,
   renk:[[0.95,0.95,0.92],[0.92,0.90,0.84],[0.90,0.92,0.94]]},
  {ad:'Tuğla kaplamalı apartman',hc:[8],kat:2.9,bay:3.2,f:[5,7],cat:0,korn:0.2,dukkan:0.6,klima:1.2,renk:DOGAL},
  {ad:'Seksenler balkonlu cadde apartmanı',hc:[9],kat:2.9,bay:3.0,f:[5,8],cat:0,korn:0.25,balkon:1,cekme:0.2,dukkan:0.85,klima:1.3,
   renk:[[0.86,0.55,0.42],[0.95,0.80,0.62],[0.93,0.93,0.90],[0.85,0.78,0.70]]},
 ];
 // Semt profilleri: tip ağırlıkları (TIP sırası). Yeldeğirmeni Street View gözleminden: erken kâgir ve 70-80'ler apartmanı baskın.
 const GRUP={
  yeldegirmeni:[5,16,8,5,6,9,12,14,10,15],
  carsi:       [2, 8,4,1,2,6,12,18,12,35],   // Kadıköy çarşısı, Halitağa, Söğütlüçeşme: dükkanlı cadde apartmanı
  moda:        [8,18,14,4,3,18,10,8,5,12],   // Moda, Caferağa: Art Deco ve neobarok daha sık
 };
 const SEMT=[['Yeldeğirmeni',40.9950,29.0290,'yeldegirmeni'],['Rasimpaşa',40.9965,29.0305,'yeldegirmeni'],['Osmanağa',40.9925,29.0275,'yeldegirmeni'],
  ['Kadıköy Çarşı',40.9905,29.0255,'carsi'],['Söğütlüçeşme',40.9925,29.0365,'carsi'],['Caferağa',40.9860,29.0280,'moda'],['Moda',40.9820,29.0265,'moda']];
 // Mural binaları: OSM taban planı (enlem, boylam), mural taban planının kenar'ıncı kenarına (taban[kenar] → taban[kenar+1]) boyanır.
 // Murallar özgündür (Higgsfield): gerçek eserlerin kopyası değil, aynı duvarlara Kadıköy temalı yeni resimler. Adresler Mural İstanbul festivalinin duvarları.
 const MURAL=[
  {id:'martisimit',ad:'Martı ve simit',adres:'Talimhane Sk. 2',osm:695560278,tip:7,kat:6,kenar:3,resim:0,
   taban:[[40.992906,29.028841],[40.992871,29.028838],[40.992768,29.029144],[40.992834,29.029176],[40.992906,29.028841]]},
  {id:'distopya',ad:'Liman şehri (siyah-beyaz)',adres:'Talimhane Sk. 55',osm:695624751,tip:6,kat:6,kenar:3,resim:1,
   taban:[[40.994053,29.028682],[40.99405,29.028623],[40.994047,29.028573],[40.993982,29.028593],[40.993987,29.028689],[40.994022,29.028685],[40.994053,29.028682]]},
  {id:'geometrik',ad:'Geometrik soyut',adres:'Talimhane Sk. 5',osm:695616995,tip:7,kat:7,kenar:0,resim:2,
   taban:[[40.993225,29.028631],[40.993071,29.028642],[40.993073,29.028699],[40.993075,29.028753],[40.99323,29.028738],[40.993225,29.028631]]},
  {id:'ronesans',ad:'Büst ve laleler',adres:'Reşitefendi Sk. 45',osm:695616989,tip:1,kat:6,kenar:0,resim:3,
   taban:[[40.992998,29.02809],[40.992878,29.028099],[40.992882,29.028165],[40.992992,29.028155],[40.993002,29.028154],[40.992998,29.02809]]},
  {id:'otel',ad:'Balıkçı ve lüfer',adres:'Reşitefendi Sk. 12',osm:1117412160,tip:9,kat:6,kenar:10,resim:4,
   taban:[[40.992623,29.025287],[40.992627,29.025267],[40.992612,29.025264],[40.992618,29.025224],[40.992595,29.025217],[40.992596,29.025208],[40.992572,29.025199],[40.992579,29.025156],[40.992657,29.025173],[40.992705,29.025181],[40.992705,29.025288],[40.992623,29.025287]]},
  {id:'gemi',ad:'Gemi ve hayvanlar (siyah-beyaz)',adres:'Tayyareci Sami Sk. 10',osm:695616924,tip:7,kat:6,kenar:1,resim:5,
   taban:[[40.993499,29.025697],[40.993424,29.025692],[40.99342,29.025861],[40.993469,29.025863],[40.993469,29.025839],[40.993495,29.025842],[40.993499,29.025697]]},
  {id:'aile',ad:'Kübist aile',adres:'Kırmızıkuşak Sk. 12',osm:695616935,tip:1,kat:5,kenar:1,resim:6,
   taban:[[40.993529,29.026199],[40.993435,29.026199],[40.99345,29.026301],[40.993527,29.026301],[40.993529,29.026199]]},
  {id:'oturankadin',ad:'Kilimli oturan kadın',adres:'Kırmızıkuşak Sk. 17',osm:695616920,tip:6,kat:6,kenar:1,resim:7,
   taban:[[40.993672,29.025926],[40.993592,29.025925],[40.993591,29.026079],[40.993671,29.02608],[40.993672,29.025926]]},
  {id:'yagmur',ad:'Yağmura el açanlar',adres:'Nakil Sk. 17',osm:695616949,tip:8,kat:6,kenar:1,resim:8,
   taban:[[40.993536,29.027276],[40.993413,29.027286],[40.99342,29.027459],[40.993542,29.027451],[40.993536,29.027276]]},
  {id:'ikilik',ad:'Güreşen devler',adres:'İskele Sk. 58',osm:695677691,tip:7,kat:7,kenar:3,resim:9,
   taban:[[40.99621,29.027832],[40.996096,29.027855],[40.996056,29.027863],[40.996063,29.027926],[40.996217,29.027895],[40.99621,29.027832]]},
  {id:'kaplan',ad:'Renkli kaplan',adres:'Mühendis Sarı Ali Sk. 26',osm:695699921,tip:6,kat:6,kenar:3,resim:10,
   taban:[[40.997931,29.029465],[40.997925,29.029408],[40.997762,29.029439],[40.997768,29.029496],[40.997931,29.029465]]},
  {id:'ruya',ad:'Bulutta fil',adres:'Karakolhane Cd. 83',osm:695699914,tip:9,kat:6,kenar:3,resim:11,
   taban:[[40.997299,29.029056],[40.997265,29.029067],[40.997217,29.02913],[40.99724,29.029154],[40.997282,29.029145],[40.997283,29.029171],[40.997313,29.029173],[40.997305,29.02911],[40.997299,29.029056]]}
 ];
 // mural atlası: 4 sütun × 3 satır; resim i'nin uv dikdörtgeni [u0,v0,u1,v1] (three.js flipY: v aşağıdan yukarı)
 const MURAL_UV=i=>{const c=i%4,r=Math.floor(i/4),h=Math.floor(2048/3)/2048;return [c*0.25,1-(r+1)*h,(c+1)*0.25,1-r*h];};
 const MURAL_ORAN=0.75;        // genişlik/yükseklik; duvara oran korunarak, ortalanmış oturur
 return {DOKU,SAGIR,TIP,GRUP,SEMT,MURAL,MURAL_UV,MURAL_ORAN};
})();
