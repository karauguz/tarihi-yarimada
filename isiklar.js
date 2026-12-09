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
const VERI=[52297,270,0,50478,15077,2,50123,27831,0,51605,12877,0,62951,4712,1,49272,37703,2,6342,17840,2,47518,8428,2,48549,5621,0,47592,8142,2,47004,14231,1,51675,22174,2,33182,23925,2,33384,23904,2,33973,24512,0,35558,29212,2,58408,21788,1,50513,31020,2,52276,123,0,15607,23390,2,13837,28327,0,55194,9958,1,26956,28944,2,15230,22836,2,14831,22822,1,3672,49200,1,5111,33498,1,4992,33490,2,59006,21812,1,56911,35204,1,55675,36765,1,32267,31816,2,25418,28317,2,21858,27083,2,22689,22311,2,15767,16237,1,15556,16170,2,21792,23092,1,22529,22315,1,30002,21339,2,33838,8657,1,34094,8602,1,27136,20339,0,25493,24923,2,26107,19035,0,24781,20049,0,29935,21430,2,27347,1983,1,56494,35926,1,56804,35465,1,56505,35746,1,13381,21667,0,13546,21768,2,13336,21923,2,17356,17817,1,48694,5336,0,54367,10460,2,51088,23513,0,8491,18778,2,52791,22229,1,35973,9822,0,35860,9804,0,15782,4142,2,23909,28056,2,23995,27842,2,25329,25104,2,44799,6656,1,37849,13201,2,44263,6321,1,27489,27090,1,27788,27011,1,4653,46957,2,5085,33262,2,51559,12804,0,49643,20593,2,49728,20441,2,47501,30660,0,53139,22224,1,59287,21849,2,58748,21698,1,50978,23417,0,43308,19320,1,51554,12928,0,50462,15118,2,50572,37743,1,37961,13237,2,50079,14939,2,49269,20818,2,49522,20719,2,49530,20677,2,51023,23524,0,51826,21943,2,50036,2903,2,43738,19410,2,10828,20014,1,37560,26555,2,32300,29490,2,17836,24814,2,17967,24616,2,17289,4977,2,53209,26915,0,20788,26712,1,31945,29454,1,25382,28424,2,44535,6628,1,58203,8932,1,55102,9910,2,27585,3495,2,26914,29078,2,49156,37818,2,50408,37704,1,48194,30824,2,25338,28552,2,25291,28537,2,19200,8790,1,3567,40158,1,58545,21595,2,14876,8192,1,14788,8442,1,50976,23535,0,46833,30662,0,46837,30619,0,37267,29369,0,37267,29390,0,26947,28974,2,23938,27985,2,23971,27903,2,17880,24748,2,17921,24685,2,15686,23340,2,15731,23268,2,13389,21843,2,13419,21796,2,10483,19970,2,10505,19935,2,8533,18709,2,8553,18676,2,6056,18222,2,42453,29804,2,42457,29778,2,8851,15613,2,8876,15637,2,37524,26627,2,62252,5356,1,4490,47110,2,4493,46837,2,4281,47077,1,43767,30135,2,43781,30064,2,50154,14847,1,53187,26876,2,51159,31105,2,51161,31087,2,47542,30762,2,43106,29988,2,43124,29898,2,32375,29377,2,32376,29406,2,15172,22802,2,15031,23018,2,15081,22942,2,15116,22888,2,33337,23764,2,50659,37791,2,17042,5242,2,36320,10416,1,36240,10227,1,15786,4260,1,15763,3994,2,15732,4012,2,15784,4013,2,15765,4039,2,15512,4232,1,15557,4263,2,15453,4331,1,15554,4190,1,15587,4209,2,11699,2168,2,14798,8120,2,14890,8451,1,14584,8373,1,14509,8499,2,12207,12474,3,159,20174,2,8665,18615,2,5365,24394,1,5499,24304,1,5245,24323,2,25565,28465,1,25366,28470,2,27291,18263,2,21827,27152,2,21794,27224,2,21758,27303,2,21080,26617,2,21027,26683,2,20978,26757,2,20887,26952,2,21004,26717,2,984,19591,2,51074,23658,2,19927,26083,1,26990,28838,2,30256,5733,2,31969,23129,2,32044,23204,2,15593,16003,1,35869,9672,0,35995,9981,0,61425,6960,2,61526,7041,2,61457,6919,1,61497,7080,1,62366,5578,1,32484,31995,2,3862,48612,2,3959,48650,2,5162,33256,2,5232,24927,2,5305,24929,2,5456,24302,2,5320,24197,2,5393,24210,2,10769,19861,2,13469,21721,2,19689,26173,2,19771,26049,2,19747,26084,2,19767,25776,2,30434,29803,1,32076,29175,2,32330,29520,2,34971,25337,2,34930,25405,2,34942,25236,1,35171,25257,1,35085,25290,2,35132,25135,2,35188,25169,2,33128,24123,2,33140,23818,1,31952,23158,2,32016,23214,2,33852,29593,2,34076,29392,2,34075,29421,2,36513,29454,2,36508,29302,2,36510,29370,2,36511,29396,2,37266,29465,0,37268,29283,0,37293,29465,2,32191,23014,2,32524,32025,1,32810,32111,2,32737,32131,2,32470,32063,2,32422,32171,1,32251,26818,2,32096,26639,2,261,5866,2,4497,12799,1,4723,12889,1,4519,12853,2,4470,13097,2,4512,13078,2,3040,9942,2,22221,22162,1,22433,21897,2,22018,22096,2,22733,22357,2,22281,22547,2,27687,26706,2,27684,27106,1,27522,26968,1,27556,27350,2,27595,27392,2,21654,22919,2,17635,17728,2,17485,17720,1,15842,16308,1,15771,16018,2,15597,16206,2,43941,19621,2,20318,26003,2,19742,26405,2,19800,26405,2,20331,26146,1,20365,25973,0,22238,22587,2,22449,22087,1,19644,26138,2,15814,23223,2,17797,24788,2,18037,24663,2,15774,23201,2,15640,23412,2,13569,21844,1,13265,21785,1,13248,21867,2,10773,19815,2,10394,20012,2,40065,29538,2,40092,29389,2,40081,29446,2,40074,29487,2,49495,20849,2,51938,21872,2,51808,22051,2,51868,21839,2,49563,20573,2,50269,14741,1,11522,2288,2,45776,12437,2,45914,12491,2,46960,14140,1,47302,14277,1,47139,14262,1,35566,29265,2,56554,9527,2,52165,13448,2,51624,12858,2,51568,12794,2,56835,35423,2,56772,35377,2,32159,32190,2,30342,21776,2,30414,21665,2,5219,33331,2,16818,4970,2,17489,5247,2,18375,6951,2,34773,21258,2,34881,21329,2,33224,23957,2,33318,23854,2,24956,15410,2,25264,15387,0,24924,15189,0,24152,15975,0,27108,18026,0,27427,18243,0,27162,18248,0,27135,18061,2,27233,17983,2,27388,18191,2,27211,18210,2,28130,19353,0,28418,19517,0,28157,19570,0,28182,19429,2,28285,19349,2,28287,19564,2,28392,19483,2,34841,21388,2,34805,21209,2,41658,17925,2,53121,31248,1,50516,31004,2,45827,19726,2,45838,19655,2,43857,19352,2,52183,13510,2,52024,13414,2,19011,8559,2,18531,7132,2,19095,2502,3,3955,40148,1,3949,39745,1,4016,39901,1,4078,40423,2,4745,35587,2,5329,24138,2,5181,24879,2,5135,24960,2,5134,24924,2,5176,24963,2,5254,24716,1,4753,35543,2,4682,35524,2,4692,35478,2,3953,48673,2,3880,48570,2,173,45728,2,4626,46996,2,4590,46986,2,978,19640,2,37297,29283,2,37295,29370,2,37294,29390,2,4493,13032,2,4454,13052,2,3575,14106,1,3525,14065,1,3445,13909,1,3600,13783,1,38332,13477,0,38279,13454,0,59256,21915,2,52857,22084,2,29912,6100,2,30867,6797,2,30965,6799,2,35089,9141,2,34973,9089,2,36383,10234,2,49665,20389,2,41471,18100,2,41617,18112,2,40189,16484,2,50632,37625,2,50635,37700,2,56570,22074,2,56514,22088,2,56548,22002,2,51391,21787,1,56723,21964,2,59406,21926,1,55519,36951,1,56561,35814,2,49910,2775,2,50000,2706,1,52358,255,2,52216,136,2,45009,632,0,45057,613,0,45005,541,0,44972,577,0,1027,15443,1,44491,6679,1,56772,35253,0,11612,2209,2,11594,2257,2,11639,2142,2,11572,2310,2,54448,10398,1,54517,10634,2,54592,10719,2,54559,10760,1,54469,10654,1,56468,35906,0,59283,22034,1,52098,13522,1,29041,5127,2,58546,21566,1,47555,30694,0,48203,30734,2,49084,30797,0,49077,30896,0,49113,30868,0,48192,30854,0,48163,30794,0,53119,30856,2,53278,30904,2,53250,30889,2,53302,30915,2,53205,26862,0,53172,31132,1,50876,23499,0,51789,24342,0,46164,1450,0,30488,29701,1,25431,28667,0,20704,26597,1,25325,28456,1,25621,28505,1,31869,29427,1,31981,29449,0,32423,29377,1,283,5925,2,13630,30631,1,13685,30564,1,13739,30631,1,13682,30696,1,34934,9089,1,30812,6648,0,33959,29420,0,33972,29392,0,43118,29929,2,43778,30079,2,43777,30087,2,37521,26480,2,37379,26544,0,47480,30685,2,47489,30724,2,48224,30800,2,48227,30769,2,30476,21650,2,30496,21619,0,44052,19399,2,43571,19253,1,43322,19256,1,55120,9866,1,55145,9985,2,55226,10178,2,55206,10148,2,58200,8670,2,58249,8650,1,58197,8842,1,58311,8657,1,58297,8787,1,58330,8819,2,58256,8918,2,62178,5376,1,62262,5384,2,62077,5399,2,62160,5430,2,62391,5543,2,62856,4782,1,62781,4618,2,62773,4507,2,62971,4680,2,62806,4473,1,62871,4703,2,56493,9385,2,56516,9376,1,56527,9539,1,12422,21332,0,12413,21406,0,22478,21855,0,25237,15194,0,311,5843,0,270,5932,0,49105,37822,1,49310,37700,1,50673,37625,1,59302,21982,2,40080,16570,2,1206,39912,2,1347,39815,2,4935,33500,1,5599,28690,2,5677,28689,2,50632,37802,1,44181,6373,1,56436,35766,2,56790,35267,2,56490,35766,2,30498,21739,0,30305,21744,0,1298,15257,1,32067,22767,1,32042,22799,2,50536,31006,1,50496,31018,1,51181,31090,1,51138,31102,1,53266,30853,1,53097,30830,1,36462,29398,1,36555,29369,1,35512,29400,2,35514,29435,2,35461,29435,1,35649,29398,1,33901,29508,2,43916,19161,1,43949,19250,2,43944,19288,2,13888,26335,1,13984,26247,1,13785,26145,1,32086,32193,1,32525,32061,1,32723,32163,1,32838,32118,1,32219,31820,2,32267,31869,2,32405,31863,2,32222,31871,2];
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
function kur3(){if(M3||!HAZIR||typeof R3==='undefined'||!R3)return;yerler();const nD=DUR.length,nB=BAS.length;
 const metal=new THREE.MeshLambertMaterial({color:0x4b5258}),govde=new THREE.MeshLambertMaterial({color:0x1c1e21});
 const nKol=DUR.filter(d=>d.genis).length;
 const direk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07,0.09,1,8),metal,nD);
 const kol=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.13,0.13),metal,Math.max(1,nKol));
 const bas=new THREE.InstancedMesh(new THREE.BoxGeometry(0.36,1.02,0.26),govde,nB);
 const siper=new THREE.InstancedMesh(new THREE.BoxGeometry(0.3,0.03,0.18),govde,nB*3);
 const lamba=new THREE.InstancedMesh(new THREE.CircleGeometry(0.105,14),new THREE.MeshBasicMaterial({color:0xffffff}),nB*3);
 const o=new THREE.Object3D();let ki=0;
 for(let i=0;i<nD;i++){const d=DUR[i],H=d.genis?5.8:3.4;o.position.set(d.px,d.h+H/2,d.py);o.rotation.set(0,0,0);o.scale.set(1,H,1);o.updateMatrix();direk.setMatrixAt(i,o.matrix);
  if(d.genis){const rx=-d.dy,ry=d.dx;o.position.set(d.px-rx*d.kol/2,d.h+5.62,d.py-ry*d.kol/2);o.rotation.set(0,Math.atan2(d.dx,d.dy),0);o.scale.set(d.kol,1,1);o.updateMatrix();kol.setMatrixAt(ki++,o.matrix);}}
 if(!nKol){o.scale.set(0,0,0);o.updateMatrix();kol.setMatrixAt(0,o.matrix);}
 const renk=new THREE.Color();
 BAS.forEach((b,i)=>{const d=b.d,th=Math.atan2(-d.dx,-d.dy),fx=-d.dx,fy=-d.dy;
  o.position.set(b.x,b.z,b.y);o.rotation.set(0,th,0);o.scale.set(1,1,1);o.updateMatrix();bas.setMatrixAt(i,o.matrix);
  for(let j=0;j<3;j++){const z=b.z+0.31-j*0.31;
   o.position.set(b.x+fx*0.135,z,b.y+fy*0.135);o.updateMatrix();lamba.setMatrixAt(i*3+j,o.matrix);lamba.setColorAt(i*3+j,renk.setHex(R_OFF[j]));
   o.position.set(b.x+fx*0.22,z+0.12,b.y+fy*0.22);o.updateMatrix();siper.setMatrixAt(i*3+j,o.matrix);}
  b.son='';});
 for(const m of[direk,kol,bas,siper,lamba]){m.frustumCulled=false;m.instanceMatrix.needsUpdate=true;R3.scene.add(m);}
 direk.castShadow=bas.castShadow=kol.castShadow=true;
 M3={lamba};}
function boya3(){if(!M3)return;const L=M3.lamba,renk=new THREE.Color(),yan=((Date.now()/500)|0)%2===0,DS=new Map();let degisti=false;
 BAS.forEach((b,i)=>{const d=b.d;let st=DS.get(d.id);if(!st){st=durum(d);DS.set(d.id,st);}const k=st==='f'?(yan?'y':'-'):st;if(k===b.son)return;b.son=k;degisti=true;
  for(let j=0;j<3;j++)L.setColorAt(i*3+j,renk.setHex((k==='r'&&j===0)||(k==='y'&&j===1)||(k==='g'&&j===2)?R_ON[j]:R_OFF[j]));});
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
