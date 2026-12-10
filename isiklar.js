'use strict';
// =============================================================== trafik ışıkları
// Konumlar OpenStreetMap'teki gerçek ışıklardır (highway=traffic_signals, crossing=traffic_signals); veri
// tools/isiklar.py ile aşağıya yazılır. Her ışık en yakın yola oturur:
//  · kavşak düğümündeki ışık: kavşağa giren her yola, dur çizgisi hizasında sağ kaldırıma bir direk
//  · yol üstündeki yönlü ışık: yakın kavşağa giden yöne; yaya geçidi ışığı: iki yöne
// 45 m içindeki ışıklar bir kavşak sayılır ve yönlerine göre iki faza ayrılır (yeşil 15 sn, sarı 3, kırmızı-kırmızı 2).
// Tek fazlı ışık (yaya geçidi) 22 sn yeşil, 3 sarı, 9 kırmızı. Saat herkeste aynıdır (Date.now), çevrimiçi
// oyuncular aynı ışığı görür. Trafik kırmızıda, durabiliyorsa sarıda da durur; kaçan şüpheli ve sirenli polis durmaz.
// Oyuncu kırmızıda geçerken polis görürse 1 yıldız.
(()=>{
// VERİ BAŞI
const VERI=[52297,14742,0,50478,29549,2,50123,42303,0,54460,14101,2,51605,27349,0,65550,11161,2,63775,13385,0,62951,19184,1,49272,52175,2,54483,13929,0,6342,32312,2,47518,22899,2,48549,20093,0,47592,22613,2,47004,28702,1,19455,11498,1,22359,2304,2,22219,2299,2,51675,36646,2,67581,6037,2,33182,38397,2,33384,38376,2,33973,38984,0,35558,43683,2,58408,36260,1,50513,45492,2,60112,9354,1,52276,14594,0,15607,37862,2,13837,42799,0,47115,12357,0,54394,13947,2,55194,24430,1,26956,43416,2,65427,10938,2,15230,37308,2,14831,37294,1,3672,63671,1,5111,47969,1,4992,47961,2,59006,36283,1,56911,49676,1,55675,51237,1,32267,46287,2,25418,42789,2,21858,41554,2,22689,36783,2,15767,30709,1,15556,30641,2,21792,37564,1,22529,36787,1,30002,35811,2,33838,23129,1,34094,23074,1,27136,34811,0,25493,39395,2,26107,33506,0,24781,34520,0,29935,35901,2,15993,12169,2,27347,16455,1,18705,6264,2,16419,3172,2,2691,7271,2,4530,8815,2,566,2748,1,771,3429,2,3148,7666,2,9160,11856,2,56494,50397,1,56804,49936,1,56505,50217,1,13381,36139,0,13546,36239,2,13336,36395,2,17356,32289,1,47580,11623,0,48694,19807,0,54367,24932,2,51088,37984,0,8491,33250,2,52791,36701,1,35973,24294,0,35860,24276,0,15782,18614,2,23909,42527,2,23995,42313,2,25329,39576,2,22267,2347,2,22338,2279,2,44799,21128,1,37849,27673,2,44263,20792,1,67102,12874,2,67158,12876,2,68327,11440,1,47278,12355,0,48759,11545,1,27489,41561,1,27788,41483,1,4653,61429,2,5085,47734,2,62004,9638,2,67483,6043,1,19,1968,2,4369,8659,1,3524,7969,1,3297,7638,2,5382,10203,2,5496,10283,2,51559,27275,0,49643,35065,2,49728,34912,2,47501,45132,0,53139,36696,1,59287,36321,2,58748,36170,1,50978,37888,0,43308,33791,1,51554,27400,0,50462,29590,2,50572,52214,1,37961,27708,2,50079,29411,2,49269,35289,2,49522,35191,2,49530,35149,2,51023,37996,0,51826,36415,2,50036,17375,2,43738,33881,2,10828,34486,1,37560,41027,2,22944,3174,1,32300,43961,2,17836,39285,2,17967,39087,2,17289,19448,2,53209,41386,0,20788,41184,1,31945,43926,1,25382,42895,2,44535,21100,1,66802,9073,2,58203,23404,1,59988,8999,2,60194,9146,2,55102,24382,2,27585,17966,2,26914,43550,2,19528,8051,1,19524,7819,2,19842,7947,2,19743,8003,1,49156,52290,2,50408,52176,1,67661,6046,2,48194,45295,2,25338,43024,2,25291,43009,2,62217,9672,1,19200,23262,1,3567,54629,1,58545,36067,2,14876,22663,1,14788,22914,1,24927,211,2,50976,38007,0,46833,45134,0,46837,45090,0,37267,43841,0,37267,43862,0,26947,43446,2,23938,42457,2,23971,42374,2,17880,39220,2,17921,39156,2,15686,37811,2,15731,37740,2,13389,36314,2,13419,36268,2,10483,34442,2,10505,34406,2,8533,33180,2,8553,33148,2,6056,32694,2,42453,44276,2,42457,44249,2,8851,30085,2,8876,30108,2,37524,41099,2,54379,14129,0,62252,19827,1,4490,61581,2,4493,61308,2,4281,61548,1,43767,44607,2,43781,44536,2,50154,29318,1,53187,41347,2,51159,45576,2,51161,45559,2,47542,45234,2,43106,44460,2,43124,44369,2,32375,43849,2,32376,43878,2,15172,37273,2,15031,37490,2,15081,37413,2,15116,37359,2,33337,38236,2,50659,52262,2,15077,3252,1,14548,2974,2,17042,19713,2,36320,24888,1,36240,24699,1,1232,3831,2,1193,3883,2,1032,3974,1,15786,18732,1,15763,18465,2,15732,18484,2,15784,18484,2,15765,18511,2,15512,18704,1,15557,18734,2,15453,18803,1,15554,18661,1,15587,18681,2,11699,16639,2,14798,22592,2,14890,22923,1,14584,22845,1,14509,22971,2,12207,26946,3,159,34646,2,8665,33087,2,5365,38866,1,5499,38776,1,5245,38795,2,2868,7210,1,4211,8592,1,66651,9023,0,25565,42936,1,25366,42942,2,27291,32735,2,21827,41624,2,21794,41695,2,21758,41775,2,21080,41088,2,21027,41155,2,20978,41228,2,20887,41424,2,21004,41189,2,984,34063,2,51074,38130,2,19927,40555,1,129,1898,2,381,2628,1,386,2811,1,797,3479,2,907,3420,2,931,3468,2,1217,4164,1,2686,7132,1,2714,7264,2,3260,7602,2,3175,7692,2,3396,7909,1,26990,43310,2,7131,13748,2,7363,13814,2,5477,10237,2,5409,10267,2,9346,12082,2,8877,12571,1,9135,12152,1,12425,588,1,12434,798,2,30256,20205,2,24537,4175,1,4489,8777,2,4412,8860,2,4376,8826,2,6691,12867,2,6893,12876,2,6869,12823,2,6709,12904,2,67378,12570,2,67156,12923,2,14589,2869,2,14421,2937,2,14446,2968,2,14540,2848,2,15056,3349,2,16329,3307,2,11490,6921,2,11462,6743,2,11553,6721,1,16052,12174,1,10160,9541,2,10468,9652,2,10292,9726,1,10312,9404,2,31969,37600,2,32044,37676,2,15593,30474,1,67341,12551,2,24639,163,1,35869,24144,0,35995,24453,0,61425,21432,2,61526,21512,2,61457,21391,1,61497,21551,1,65656,15524,0,65731,15712,1,62366,20050,1,60244,9288,1,32484,46467,2,21601,9520,1,21888,9507,2,21856,9573,2,24673,3932,2,24753,4124,2,24470,4080,1,3862,63084,2,3959,63121,2,5162,47728,2,5232,39399,2,5305,39401,2,5456,38774,2,5320,38669,2,5393,38681,2,10769,34333,2,13469,36192,2,19689,40645,2,19771,40521,2,19747,40556,2,19767,40248,2,52605,9709,2,53762,9240,2,53838,9335,2,191,2011,2,30434,44274,1,32076,43646,2,32330,43991,2,34971,39809,2,34930,39876,2,34942,39708,1,35171,39729,1,35085,39762,2,35132,39607,2,35188,39641,2,33128,38595,2,33140,38289,1,31952,37629,2,32016,37686,2,33852,44065,2,34076,43864,2,34075,43893,2,36513,43926,2,36508,43773,2,36510,43842,2,36511,43868,2,37266,43936,0,37268,43754,0,37293,43937,2,32191,37486,2,32524,46497,1,32810,46583,2,32737,46602,2,32470,46535,2,32422,46642,1,32251,41290,2,32096,41110,2,261,20337,2,4497,27271,1,4723,27361,1,4519,27325,2,4470,27569,2,4512,27549,2,3040,24414,2,22221,36633,1,22433,36368,2,22018,36568,2,22733,36829,2,22281,37019,2,27687,41177,2,27684,41578,1,27522,41440,1,27556,41822,2,27595,41863,2,21654,37391,2,17635,32200,2,17485,32191,1,15842,30780,1,15771,30490,2,15597,30678,2,43941,34093,2,20318,40475,2,19742,40876,2,19800,40877,2,20331,40617,1,20365,40445,0,22238,37058,2,22449,36558,1,19644,40609,2,15814,37695,2,17797,39259,2,18037,39135,2,15774,37672,2,15640,37883,2,13569,36316,1,13265,36257,1,13248,36338,2,10773,34286,2,10394,34483,2,67297,12610,2,67525,12436,1,67390,12910,2,68188,11562,1,40065,44009,2,40092,43861,2,40081,43918,2,40074,43959,2,49495,35320,2,51938,36343,2,51808,36522,2,51868,36311,2,49563,35045,2,50269,29212,1,11522,16759,2,45776,26909,2,45914,26962,2,46960,28611,1,47302,28749,1,47139,28734,1,35566,43737,2,56554,23998,2,52165,27920,2,51624,27330,2,51568,27266,2,56835,49894,2,56772,49848,2,32159,46662,2,30342,36247,2,30414,36137,2,5219,47802,2,18819,6313,2,15197,3238,2,12610,779,2,16818,19442,2,17489,19719,2,18375,21422,2,51925,9956,2,52056,10200,2,34773,35730,2,34881,35800,2,33224,38429,2,33318,38325,2,24956,29881,2,25264,29859,0,24924,29661,0,24152,30447,0,27108,32497,0,27427,32714,0,27162,32719,0,27135,32533,2,27233,32454,2,27388,32663,2,27211,32681,2,28130,33825,0,28418,33989,0,28157,34042,0,28182,33901,2,28285,33821,2,28287,34036,2,28392,33955,2,34841,35859,2,34805,35680,2,41658,32396,2,53121,45720,1,50516,45475,2,18748,2021,2,18641,1955,2,45827,34197,2,45838,34126,2,65594,11286,2,65643,11264,2,66619,9068,2,65373,10933,2,65512,10853,2,65492,10805,2,21680,9705,1,23948,10478,1,43857,33824,2,23157,2956,2,23069,2893,2,52183,27982,2,52024,27885,2,19397,11486,1,19011,23031,2,18531,21604,2,19095,16974,3,3955,54620,1,3949,54217,1,4016,54373,1,4078,54894,2,4745,50058,2,5329,38609,2,5181,39351,2,5135,39431,2,5134,39395,2,5176,39435,2,5254,39188,1,4753,50015,2,4682,49996,2,4692,49949,2,3953,63144,2,3880,63042,2,173,60200,2,4626,61467,2,4590,61457,2,978,34112,2,37297,43754,2,37295,43842,2,37294,43862,2,25663,13276,2,25535,13232,2,25499,13095,1,4493,27504,2,4454,27524,2,3575,28578,1,3525,28537,1,3445,28381,1,3600,28255,1,38332,27948,0,38279,27925,0,59256,36387,2,52857,36555,2,23733,10524,2,23989,10622,1,29912,20572,2,30867,21269,2,30965,21271,2,35089,23613,2,34973,23561,2,36383,24706,2,49665,34861,2,41471,32572,2,41617,32584,2,40189,30956,2,50632,52096,2,50635,52172,2,56570,36545,2,56514,36560,2,56548,36474,2,51391,36259,1,56723,36435,2,59406,36398,1,55519,51422,1,56561,50286,2,49910,17247,2,50000,17177,1,52358,14727,2,52216,14607,2,45009,15103,0,45057,15084,0,45005,15012,0,44972,15048,0,1027,29915,1,44491,21150,1,56772,49725,0,65825,15630,2,7337,13760,2,7170,13837,2,11612,16680,2,11594,16729,2,11639,16614,2,11572,16781,2,54448,24870,1,54517,25106,2,54592,25191,2,54559,25231,1,54469,25125,1,61982,9818,1,62040,9595,1,62201,9738,1,62068,9909,1,59824,9204,2,59862,9071,2,60191,9275,2,59996,8969,1,56468,50378,0,59283,36505,1,52098,27994,1,29041,19599,2,58546,36038,1,62139,9839,2,47555,45165,0,48203,45206,2,49084,45269,0,49077,45367,0,49113,45340,0,48192,45326,0,48163,45265,0,53119,45328,2,53278,45375,2,53250,45361,2,53302,45387,2,53205,41333,0,53172,45604,1,50876,37971,0,51789,38814,0,46164,15922,0,30488,44173,1,25431,43139,0,20704,41068,1,25325,42927,1,25621,42977,1,31869,43899,1,31981,43921,0,32423,43849,1,283,20397,2,13630,45102,1,13685,45035,1,13739,45103,1,13682,45168,1,34934,23561,1,30812,21120,0,33959,43892,0,33972,43863,0,43118,44401,2,43778,44550,2,43777,44558,2,23332,3184,2,37521,40951,2,37379,41015,0,47480,45157,2,47489,45196,2,48224,45272,2,48227,45240,2,30476,36122,2,30496,36090,0,47618,11610,1,51973,9939,1,52002,10220,1,48806,11543,2,48798,11431,2,48835,11428,1,53799,9208,1,53798,9369,1,55543,7356,1,55677,7282,1,55865,7181,1,55713,7359,2,55841,7138,2,55777,7242,2,55598,7050,2,55608,7038,1,55723,7140,2,55799,7251,1,55544,7445,1,55613,7155,1,62174,9639,2,62151,9736,2,62110,9656,2,62071,9889,2,67342,12637,2,67109,12929,2,67703,6018,1,67644,6236,1,67496,6087,2,44052,33871,2,43571,33725,1,43322,33727,1,55120,24337,1,55145,24456,2,55226,24650,2,55206,24619,2,58200,23142,2,58249,23122,1,58197,23314,1,58311,23128,1,58297,23259,1,58330,23291,2,58256,23389,2,62178,19848,1,62262,19856,2,62077,19870,2,62160,19902,2,62391,20014,2,62856,19253,1,62781,19089,2,62773,18978,2,62971,19152,2,62806,18945,1,62871,19174,2,56493,23856,2,56516,23847,1,56527,24011,1,12422,35804,0,12413,35878,0,22478,36326,0,25237,29666,0,311,20314,0,270,20404,0,49105,52294,1,49310,52172,1,50673,52096,1,23342,3170,1,59302,36454,2,40080,31042,2,1206,54383,2,1347,54286,2,4935,47972,1,5599,43162,2,5677,43160,2,50632,52274,1,44181,20845,1,60171,7226,1,60003,7030,1,56436,50238,2,56790,49738,2,56490,50238,2,30498,36211,0,30305,36216,0,1298,29729,1,32067,37238,1,32042,37271,2,50536,45478,1,50496,45490,1,51181,45562,1,51138,45573,1,53266,45325,1,53097,45302,1,36462,43870,1,36555,43841,1,35512,43871,2,35514,43907,2,35461,43907,1,35649,43869,1,33901,43980,2,43916,33633,1,43949,33722,2,43944,33760,2,13888,40806,1,13984,40718,1,13785,40616,1,32086,46665,1,32525,46532,1,32723,46634,1,32838,46590,1,32219,46292,2,32267,46341,2,32405,46335,2,32222,46343,2];
// VERİ SONU
const DUR=[],KAV=[],BYE=new Map(),IZ=new Map();let HAZIR=false;
const aci=(a,b)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;};
const ik=(x,y)=>((x/40)|0)+','+((y/40)|0);

// ---------------------------------------------------------------- yerleşim
function kur(){pedAg();
 const deg=n=>(NADJ[n]||[]).length,N=VERI.length/3,sx=[],sy=[],sk=[];
 for(let i=0;i<N;i++){sx.push(VERI[i*3]/10);sy.push(VERI[i*3+1]/10);sk.push(VERI[i*3+2]);}
 // 45 m içindeki ışıklar aynı kavşak
 const par=[...Array(N).keys()],bul=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},G=new Map();
 for(let i=0;i<N;i++){const k=((sx[i]/45)|0)+','+((sy[i]/45)|0);(G.get(k)||G.set(k,[]).get(k)).push(i);}
 for(let i=0;i<N;i++){const cx=(sx[i]/45)|0,cy=(sy[i]/45)|0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=G.get((cx+a)+','+(cy+b));if(L)for(const j of L)if(j>i&&Math.hypot(sx[i]-sx[j],sy[i]-sy[j])<45)par[bul(i)]=bul(j);}}
 const kid=new Map(),izin=(E,dir)=>dir>0?E.o>=0:E.o<=0;
 const ekle=(e,s,dir,k,tur)=>{const E=EDGES[e];if(E.P.len<5)return;s=clamp(s,1.5,E.P.len-1.5);const L=BYE.get(e)||[];
  for(const d of L)if(d.dir===dir&&Math.abs(d.s-s)<15)return;
  const q=at(E.P,s),d={id:DUR.length,e,s,dir,k,x:q[0],y:q[1],dx:q[2]*dir,dy:q[3]*dir,w:RW[E.c]/2,iki:E.o===0,tur};
  DUR.push(d);L.push(d);BYE.set(e,L);};
 const dugumIsik=(n,k,tur)=>{const gen=Math.max(...NADJ[n].map(a=>RW[EDGES[a[2]].c]))/2;
  for(const a of NADJ[n]){const ei=a[2],F=EDGES[ei];if(F.a===F.b||F.P.len<7)continue;const ucB=F.b===n,dir=ucB?1:-1;if(!izin(F,dir))continue;
   const geri=clamp(gen+2.5,4,F.P.len*0.6);ekle(ei,ucB?F.P.len-geri:geri,dir,k,tur);}};
 for(let i=0;i<N;i++){const x=sx[i],y=sy[i],q=yakinYol(x,y);if(!q)continue;const E=EDGES[q.e],p=at(E.P,q.s);
  if(Math.hypot(p[0]-x,p[1]-y)>RW[E.c]/2+7)continue;
  const r=bul(i);let k=kid.get(r);if(k===undefined){k=KAV.length;KAV.push({uye:[]});kid.set(r,k);}
  const L=E.P.len,da=q.s,db=L-q.s,ka=deg(E.a)>=3,kb=deg(E.b)>=3,t=sk[i];
  // düğümde ya da yönsüz kavşak ışığı kavşağa çok yakınsa: kavşağa giren bütün yollar
  const yak=t===0?20:4;
  if(kb&&db<yak&&db<=da){dugumIsik(E.b,k,t);continue;}if(ka&&da<yak){dugumIsik(E.a,k,t);continue;}
  const yon=[];
  if(t===1){let dir=0;if(kb&&db<60&&(!ka||db<=da))dir=1;else if(ka&&da<60)dir=-1;if(dir&&izin(E,dir))yon.push(dir);}
  if(!yon.length){if(izin(E,1))yon.push(1);if(izin(E,-1))yon.push(-1);}
  for(const dir of yon)ekle(q.e,q.s-dir*1.5,dir,k,t);}
 // fazlar: kavşaktaki ilk yola paralel gelenler 0, dik gelenler 1
 for(const d of DUR)KAV[d.k].uye.push(d);
 KAV.forEach((K,i)=>{if(!K.uye.length)return;const ref=Math.atan2(K.uye[0].dy,K.uye[0].dx);
  for(const d of K.uye){let a=Math.abs(aci(ref,Math.atan2(d.dy,d.dx)));if(a>Math.PI/2)a=Math.PI-a;d.grp=a<Math.PI/4?0:1;}
  K.iki=K.uye.some(d=>d.grp===1);K.flas=K.uye.every(d=>d.tur===3);K.dongu=K.iki?40:34;
  K.off=(((i*2654435761)>>>0)%1000)/1000*K.dongu;});
 for(const d of DUR)(IZ.get(ik(d.x,d.y))||IZ.set(ik(d.x,d.y),[]).get(ik(d.x,d.y))).push(d);
 HAZIR=true;
 const say={kav:KAV.filter(K=>K.uye.length).length,dur:DUR.length};console.info('trafik ışıkları',N,'OSM →',say);
 zemin();}

// ---------------------------------------------------------------- ışık durumu: g yeşil, y sarı, r kırmızı, f flaşör
function durum(d){const K=KAV[d.k];if(K.flas)return 'f';const t=((Date.now()/1000+K.off)%K.dongu+K.dongu)%K.dongu;
 if(!K.iki)return t<22?'g':t<25?'y':'r';
 const u=d.grp?t-20:t;return u>=0&&u<15?'g':u>=15&&u<18?'y':'r';}

// ---------------------------------------------------------------- trafik: kırmızıda dur
// updateAI çağırır; tv: aracın bu karedeki hedef hızı. c.kirmizi: önünde kırmızı var (takıldı sayılmasın)
function hiz(c,ai,tv){c.kirmizi=false;if(!HAZIR||c.suspect||c.siren)return tv;const L=BYE.get(ai.e);if(!L)return tv;
 for(const d of L){if(d.dir!==ai.dir)continue;const ad=(d.s-ai.s)*ai.dir;if(ad<-1||ad>90)continue;
  const st=durum(d);if(st==='g'||st==='f'){if(c.isikGec===d.id)c.isikGec=-1;continue;}
  const f=ad-c.L/2-0.6,v=ai.v;if(f<-0.2||c.isikGec===d.id)continue;
  if(st==='y'&&f<v*v/10){c.isikGec=d.id;continue;}         // sarıda duramayacak kadar yakın: geç
  if(st==='r'&&f<v*v/26-0.5){c.isikGec=d.id;continue;}     // kırmızı yeni yandı, fren yetmez
  c.kirmizi=true;tv=Math.min(tv,Math.max(0,f*1.3));}
 return tv;}

// ---------------------------------------------------------------- oyuncu kırmızıda geçerse
const ONCE=new Map();let cezaT=0;
HOOK.tick.push(dt=>{if(!HAZIR||MODE!=='world')return;cezaT-=dt;const c=player.car;if(!c||c.ai){ONCE.clear();return;}
 const sp=Math.hypot(c.vx,c.vy),fx=Math.cos(c.a),fy=Math.sin(c.a),cx=(c.x/40)|0,cy=(c.y/40)|0;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=IZ.get((cx+a)+','+(cy+b));if(!L)continue;
  for(const d of L){const rx=c.x-d.x,ry=c.y-d.y,on=rx*d.dx+ry*d.dy,yan=-rx*d.dy+ry*d.dx;
   const icinde=Math.abs(on)<8&&(d.iki?yan>-0.8&&yan<d.w+0.8:Math.abs(yan)<d.w+0.8)&&fx*d.dx+fy*d.dy>0.5;
   const once=ONCE.get(d.id);ONCE.set(d.id,icinde?on:null);
   if(icinde&&once!=null&&once<0&&on>=0&&sp>5&&durum(d)==='r'&&cezaT<=0){cezaT=15;crime(1,'Kırmızı ışıkta geçtin!',true);}}}});

// ---------------------------------------------------------------- zemin: dur çizgileri; ışıklı kavşakta DUR/YOL VER levhası kalkar
function zemin(){if(!LAYERS.some(L=>L.key==='durcz'))LAYERS.push({key:'durcz',col:'rgba(244,242,232,0.95)',kind:'stroke',w:0.38,boya3:1});
 const YB=window.YOLBOYA||(window.YOLBOYA={zebra:[],dur:[]});
 const kirli=new Set(),tk=(x,y)=>clamp(Math.floor(y/TS),0,THh-1)*TW+clamp(Math.floor(x/TS),0,TW-1);
 for(const d of DUR){if(d.tur===3)continue;const rx=-d.dy,ry=d.dx,b0=d.iki?0.1:-(d.w-0.3),b1=d.w-0.3,cx=d.x+d.dx*0.6,cy=d.y+d.dy*0.6;
  const x0=cx+rx*b0,y0=cy+ry*b0,x1=cx+rx*b1,y1=cy+ry*b1;
  tileAdd([Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1)],'durcz',p=>{p.moveTo(x0,y0);p.lineTo(x1,y1);});YB.dur.push([x0,y0,x1,y1]);kirli.add(tk(x0,y0));}
 if(typeof R3!=='undefined'&&R3)for(const k of kirli){const m=R3.ground[k];if(m){R3.scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();delete R3.ground[k];}}
 if(window.LEVHA)for(const l of LEVHA.liste){if(l.t!=='dur'&&l.t!=='yolver')continue;const L=IZ.get(ik(l.x,l.y));
  for(let a=-1;a<=1&&!l.gizle;a++)for(let b=-1;b<=1&&!l.gizle;b++){const M=IZ.get((((l.x/40)|0)+a)+','+(((l.y/40)|0)+b));if(M)for(const d of M)if(Math.hypot(d.x-l.x,d.y-l.y)<30){l.gizle=1;break;}}}}

// ---------------------------------------------------------------- direk ve başlık yerleri
// Direk sağ kaldırımda dur çizgisi hizasında; 10 m'den geniş yollarda direk 5,8 m, yolun üstüne kol uzanır ve uçta ikinci başlık asılır.
const BAS=[];  // {d, x,y,z (başlık merkezi), uzun}
function yerler(){for(const d of DUR){const rx=-d.dy,ry=d.dx;let px=0,py=0,ok=false;
  for(const o of[d.w+0.55,d.w+1.1,d.w+0.2,d.w+1.8]){px=d.x+rx*o;py=d.y+ry*o;const m=mb(px,py);if((m&1)&&!(m&2)){ok=true;break;}}
  if(!ok){px=d.x+rx*(d.w+0.55);py=d.y+ry*(d.w+0.55);}
  const h=hAt(px,py),genis=d.w>=5&&d.tur!==3;d.px=px;d.py=py;d.h=h;d.genis=genis;
  BAS.push({d,x:px-d.dx*0.2,y:py-d.dy*0.2,z:h+2.85});
  if(genis){const A=Math.min(d.w*0.75+0.55,8);d.kol=A;BAS.push({d,x:px-rx*A-d.dx*0.1,y:py-ry*A-d.dy*0.1,z:h+5.05});}}}

// ---------------------------------------------------------------- 3D: tek seferde, dört örnekli (instanced) ağ
const R_ON=[0xff2a1a,0xffb000,0x22f07a],R_OFF=[0x3a110d,0x3a2a08,0x0b3019];
let M3=null;
// Örgüler şehirdeki bütün ışıklara yetecek kadar yer ayırır ama yalnız oyuncunun çevresindekiler doldurulur (yakin3). Eskiden hepsi
// (3 bini aşkın lamba, toplam ~125 bin üçgen) görüş kırpması olmadan her karede ve gölge geçişinde çiziliyor, renkleri her karede geziliyordu.
function kur3(){if(M3||!HAZIR||typeof R3==='undefined'||!R3)return;yerler();const nD=DUR.length,nB=BAS.length;
 const metal=new THREE.MeshLambertMaterial({color:0x4b5258}),govde=new THREE.MeshLambertMaterial({color:0x1c1e21});
 const nKol=DUR.filter(d=>d.genis).length;
 const direk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07,0.09,1,8),metal,nD);
 const kol=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.13,0.13),metal,Math.max(1,nKol));
 const bas=new THREE.InstancedMesh(new THREE.BoxGeometry(0.36,1.02,0.26),govde,nB);
 const siper=new THREE.InstancedMesh(new THREE.BoxGeometry(0.3,0.03,0.18),govde,nB*3);
 const lamba=new THREE.InstancedMesh(new THREE.CircleGeometry(0.105,14),new THREE.MeshBasicMaterial({color:0xffffff}),nB*3);
 lamba.setColorAt(0,new THREE.Color(R_OFF[0]));   // instanceColor tamponu kurulsun
 for(const d of DUR)d.bas=[];for(const b of BAS)b.d.bas.push(b);
 for(const m of[direk,kol,bas,siper,lamba]){m.count=0;m.frustumCulled=false;R3.scene.add(m);}
 direk.castShadow=bas.castShadow=kol.castShadow=true;
 M3={direk,kol,bas,siper,lamba,yak:[],x:1e9,y:1e9,R:0,o:new THREE.Object3D(),renk:new THREE.Color(),kare:0};}
// yakın küme: kamera 60 m yer değiştirince (ya da sis uzaklığı değişince) sisin bittiği yerin biraz ötesine kadar olan ışıklar yeniden dizilir
function yakin3(){const M=M3,c=R3.camera.position,R=(window.KALITE?KALITE.p.sis[1]:1000)+90;
 if(Math.abs(c.x-M.x)<60&&Math.abs(c.z-M.y)<60&&R===M.R)return;M.x=c.x;M.y=c.z;M.R=R;const o=M.o;let nd=0,nk=0,nb=0;M.yak.length=0;
 for(const d of DUR){if(Math.abs(d.px-c.x)>R||Math.abs(d.py-c.z)>R)continue;const H=d.genis?5.8:3.4;
  o.position.set(d.px,d.h+H/2,d.py);o.rotation.set(0,0,0);o.scale.set(1,H,1);o.updateMatrix();M.direk.setMatrixAt(nd++,o.matrix);
  if(d.genis){const rx=-d.dy,ry=d.dx;o.position.set(d.px-rx*d.kol/2,d.h+5.62,d.py-ry*d.kol/2);o.rotation.set(0,Math.atan2(d.dx,d.dy),0);o.scale.set(d.kol,1,1);o.updateMatrix();M.kol.setMatrixAt(nk++,o.matrix);}
  const th=Math.atan2(-d.dx,-d.dy),fx=-d.dx,fy=-d.dy;o.rotation.set(0,th,0);o.scale.set(1,1,1);
  for(const b of d.bas){o.position.set(b.x,b.z,b.y);o.updateMatrix();M.bas.setMatrixAt(nb,o.matrix);
   for(let j=0;j<3;j++){const z=b.z+0.31-j*0.31;
    o.position.set(b.x+fx*0.135,z,b.y+fy*0.135);o.updateMatrix();M.lamba.setMatrixAt(nb*3+j,o.matrix);
    o.position.set(b.x+fx*0.22,z+0.12,b.y+fy*0.22);o.updateMatrix();M.siper.setMatrixAt(nb*3+j,o.matrix);}
   b.son='';M.yak.push(b);nb++;}}
 M.direk.count=nd;M.kol.count=nk;M.bas.count=nb;M.siper.count=M.lamba.count=nb*3;
 for(const m of[M.direk,M.kol,M.bas,M.siper,M.lamba])m.instanceMatrix.needsUpdate=true;}
function boya3(){if(!M3)return;yakin3();const M=M3,L=M.lamba,renk=M.renk,yan=((Date.now()/500)|0)%2===0,K=++M.kare,Y=M.yak;let degisti=false;
 for(let i=0;i<Y.length;i++){const b=Y[i],d=b.d;if(d.sK!==K){d.sK=K;d.sD=durum(d);}const st=d.sD,k=st==='f'?(yan?'y':'-'):st;if(k===b.son)continue;b.son=k;degisti=true;
  for(let j=0;j<3;j++)L.setColorAt(i*3+j,renk.setHex((k==='r'&&j===0)||(k==='y'&&j===1)||(k==='g'&&j===2)?R_ON[j]:R_OFF[j]));}
 if(degisti)L.instanceColor.needsUpdate=true;}
HOOK.sync3.push(()=>{if(!HAZIR)return;if(!M3)kur3();boya3();});

// ---------------------------------------------------------------- 2D: direğin tepesinde küçük, hep okunur ışık
const R2=['#ff3b2a','#ffbe1a','#2ee87a'],K2=['#4a1712','#4a3810','#123d22'];
function ciz2(d){if(d.px===undefined){d.px=d.x+(-d.dy)*(d.w+0.55);d.py=d.y+d.dx*(d.w+0.55);}
 const f=pf(3.2),tx=CX+(d.px-CX)*f,ty=CY+(d.py-CY)*f,st=durum(d),yan=((Date.now()/500)|0)%2===0;
 g.strokeStyle='rgba(60,64,70,0.95)';g.lineWidth=0.14;g.beginPath();g.moveTo(d.px,d.py);g.lineTo(tx,ty);g.stroke();
 g.save();g.translate(tx,ty);g.rotate(Math.PI/2+VROT);g.fillStyle='#16181b';g.fillRect(-0.32,-1.25,0.64,1.3);
 for(let j=0;j<3;j++){const on=(st==='r'&&j===0)||(st==='y'&&j===1)||(st==='g'&&j===2)||(st==='f'&&j===1&&yan);
  g.fillStyle=on?R2[j]:K2[j];g.beginPath();g.arc(0,-1.04+j*0.41,0.16,0,Math.PI*2);g.fill();}
 g.restore();}
HOOK.dyn.push(dyn=>{if(!HAZIR||SC<4.5)return;const r=Math.max(W,H)/SC/2+40,i0=((VX-r)/40)|0,i1=((VX+r)/40)|0,j0=((VY-r)/40)|0,j1=((VY+r)/40)|0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const L=IZ.get(i+','+j);if(L)for(const d of L)dyn(d.x,d.y,3,ciz2,d);}});

window.ISIK={hiz,durum,liste:DUR,kavsak:KAV};
// dünya ve levhalar hazır olunca kur (levhalar DUR/YOL VER koyar; ışıklı kavşakta onları gizleriz)
const t0=performance.now();
const bekle=setInterval(()=>{if(typeof EDGES==='undefined'||!EDGES.length||!NADJ.length||typeof LAYERS==='undefined')return;
 if(!window.LEVHA&&performance.now()-t0<15000)return;clearInterval(bekle);
 const s=performance.now();try{kur();}catch(e){console.error('trafik ışıkları kurulamadı',e);}console.info('ışık yerleşimi',Math.round(performance.now()-s),'ms');},250);
})();
