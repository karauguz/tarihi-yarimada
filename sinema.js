// Galata Köprüsü seyir sahnesi: arabanı köprünün Haliç'e bakan kenarındaki işaretli yere park edince
// 2 dakikalık sinematik başlar. Sen ve Defne arabadan inersiniz; bagajdan kamp sandalyelerini çıkarıp
// korkuluğun dibine kurarsın, oturup büyük bir sarma sarar, yakar, Haliç'e karşı içersin. Sözler altyazıyla akar.
// Kamera kendi çekimlerini yapar (camera3 sarılır), arayüz gizlenir, giriş kilitlenir. Esc / Enter / Space ya da
// "Sahneyi geç" düğmesi sahneyi bitirir. Polis peşine düşer ya da araçtan ayrılırsan sahne kesilir.
(()=>{
const SURE=120,KAPAN=117.4;
const S={hazir:false,V:null,n:null,t:null,M:null,D:12,P1:null,P2:null,akt:null,parkT:0,sonBitis:-1e9,ipucu:false,isaret:null,yuklendi:false};
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lerp=(a,b,k)=>a+(b-a)*k;

// ------------------------------------------------------------ yer: Galata Köprüsü'nün ortası, Haliç tarafı (batı)
function yerBul(){if(S.hazir||!window.KOPRU||!KOPRU.K.hazir)return;const c=KOPRU.K.kume.find(k=>k.ad==='Galata Köprüsü');if(!c||c.ax==null)return;S.hazir=true;
 const al=Math.hypot(c.ax,c.ay)||1,t=[c.ax/al,c.ay/al];let n=[-t[1],t[0]];if(n[0]>0)n=[-n[0],-n[1]];   // Haliç'in içine, Süleymaniye'ye bakar
 const A=c.kos.filter(k=>k.ana).sort((a,b)=>b.pts.length-a.pts.length)[0];if(!A){S.hazir=false;return;}const m=A.pts[(A.pts.length/2)|0];
 // güvertenin batı kenarı: yürünebilir ve yüksek son nokta
 let e=0;for(let d=0;d<45;d+=0.25){const x=m[0]+n[0]*d,y=m[1]+n[1]*d;if(walk(x,y)&&hAt(x,y)-hAt0(x,y)>4)e=d;}
 const V=[m[0]+n[0]*(e-2.1),m[1]+n[1]*(e-2.1)];
 // park yeri: kenardan içeri doğru ilk yol şeridinin 2 m içi
 let M=null;for(let d=0;d<32;d+=0.5){const x=V[0]-n[0]*d,y=V[1]-n[1]*d;if(mb(x,y)&2){M=[x-n[0]*2.2,y-n[1]*2.2];break;}}
 if(!M)M=[V[0]-n[0]*6,V[1]-n[1]*6];
 // bakış: Haliç'in içi ile Süleymaniye'nin arası (tepedeki cami kadraja girsin)
 const sv=P(41.01602,28.96397),sl=Math.hypot(sv[0]-V[0],sv[1]-V[1]),su_=[(sv[0]-V[0])/sl,(sv[1]-V[1])/sl];let g=n;
 if(su_[0]*n[0]+su_[1]*n[1]>0.3){const gx=n[0]*0.4+su_[0]*0.6,gy=n[1]*0.4+su_[1]*0.6,gl=Math.hypot(gx,gy);g=[gx/gl,gy/gl];}
 Object.assign(S,{V,n,t,M,g,D:hAt(V[0],V[1]),P1:[V[0]-t[0]*0.8,V[1]-t[1]*0.8],P2:[V[0]+t[0]*0.8,V[1]+t[1]*0.8]});}
const yer=(dn,dt_,h)=>[S.V[0]+S.n[0]*dn+S.t[0]*dt_,S.V[1]+S.n[1]*dn+S.t[1]*dt_,S.D+h];
const bak=(d,h)=>[S.V[0]+S.g[0]*d,S.V[1]+S.g[1]*d,S.D+h];

// ------------------------------------------------------------ altyazı: sözler (özgün, dizideki repliklerden alıntı değil)
const SOZ=[
 [18.5,'defne','Yine mi o kocaman sarmalardan?'],
 [22.6,'sen','Büyük düşünen, büyük sarar.'],
 [30,'sen','Bak şu suya. Bin yıldır aynı yerden akıyor; ne acele eder, ne geri döner.'],
 [38.5,'defne','Sen bunları nereden buluyorsun?'],
 [42,'sen','Bulmuyorum. Köprünün ortasında durunca kendileri geliyor.'],
 [51,'sen','Bu köprünün bir ucu Eminönü, bir ucu Karaköy. İnsan ömrü boyunca bir yakadan ötekine gider. Asıl mesele, ortada kiminle durduğu.'],
 [61.5,'defne','(gülümser)'],
 [65.5,'sen','Para dediğin martı gibidir. Simidin varken etrafında döner, bitince başka vapura konar.'],
 [75.5,'sen','Dost kalabalıkta belli olmaz, rüzgârda belli olur. Yakanı kaldırdığında kim yanında kalıyorsa odur.'],
 [85.7,'defne','Bir daha söyle şunu.'],
 [89.3,'sen','Söz bir kere söylenir güzelim. İkincisi tekrardır.'],
 [98,'sen','Gençken bu şehri fethetmek istedim. Şimdi bir sandalye, bir sigara, bir de sen. Fetih buymuş.'],
 [109,'sen','Hadi kalk. Manzara kaçmaz; biz kaçarız.']];
const KIM={sen:'Sen',defne:'Defne'};

// ------------------------------------------------------------ ses: Türkçe seslendirme ('konusma' bus'ı) (assets/sinema/sozNN.mp3, SOZ ile aynı sırada) ve arabanın radyosundan hüzünlü müzik ('muzik' bus'ı). Genel ses çekirdeği window.SES (ses/cekirdek.js);
// bu dosyanın kendi yükleme durumu SAHNE_SES.
// Sesler Higgsfield'da üretildi: sözler ElevenLabs v4 (iki hazır ses), müzik ElevenLabs Music v2.5 (bağlama ve piyano, sözsüz, 2 dk).
const SAHNE_SES={yuk:false,soz:[],muzik:null,kaynak:[],mg:null,mf:null};
function sesYukle(){if(SAHNE_SES.yuk)return;const a=audio();if(!a)return;SAHNE_SES.yuk=true;
 const al=(u,f)=>fetch(u).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>a.decodeAudioData(b)).then(f).catch(()=>{});
 SOZ.forEach((_,i)=>al('assets/sinema/soz'+String(i).padStart(2,'0')+'.mp3',b=>{SAHNE_SES.soz[i]=b;}));al('assets/sinema/muzik.mp3',b=>{SAHNE_SES.muzik=b;});}
function sesCal(b,hedef,kazanc,bas=0){const a=audio();if(!a||!b)return null;const s=a.createBufferSource(),g=a.createGain();s.buffer=b;g.gain.value=kazanc;s.connect(g);g.connect(hedef||window.SES.bus('konusma'));
 s.start(a.currentTime+0.02,bas);SAHNE_SES.kaynak.push(s);return{s,g};}
// müzik arabadan gelir: kapılar kapalıyken boğuk (alçak geçiren süzgeç), kamera arabaya yaklaştıkça yükselir, sessizce başlar ve biter
function muzikBasla(A){const a=audio();if(!a||!SAHNE_SES.muzik||A.muzik)return;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=1600;f.Q.value=0.4;
 const g=a.createGain();g.gain.value=0;f.connect(g);g.connect(window.SES.bus('muzik'));const m=sesCal(SAHNE_SES.muzik,f,1,Math.max(0,A.t-0.5));if(!m)return;A.muzik={f,g,m};}
function muzikAdim(A){const M=A.muzik;if(!M)return;const a=audio(),c=A.c,cam=R3.camera.position,d=Math.hypot(cam.x-c.x,cam.z-c.y);
 const yakin=clamp(1-(d-4)/60,0.25,1),acik=A.kapi||(A.t>1&&A.t<3.2)?1:0,son=clamp((SURE-0.5-A.t)/3,0,1),bas=clamp(A.t/2.5,0,1);
 M.g.gain.setTargetAtTime(0.2*yakin*son*bas,a.currentTime,0.25);M.f.frequency.setTargetAtTime(acik?5200:1700+900*(1-yakin),a.currentTime,0.3);}
function sesDur(){const a=audio();for(const s of SAHNE_SES.kaynak){try{s.stop(a?a.currentTime+0.05:0);}catch(e){}}SAHNE_SES.kaynak.length=0;}

// ------------------------------------------------------------ arayüz: sinema bantları, altyazı, sigara şeklinde süre çizgisi
const kok=document.createElement('div');kok.id='sinema';kok.hidden=true;
kok.innerHTML=`<div class="sn-vinyet"></div><div class="sn-bant sn-ust"><div class="sn-baslik"><b>Galata Köprüsü</b><span>Haliç'e karşı iki sandalye</span></div></div>
<div class="sn-bant sn-alt"><p class="sn-yazi" aria-live="polite"><b class="sn-kim"></b><span class="sn-soz"></span></p>
<div class="sn-sigara" aria-hidden="true"><i class="sn-kul"></i><i class="sn-kor"></i><i class="sn-kagit"></i></div>
<button class="sn-gec" type="button">Sahneyi geç <kbd>Esc</kbd></button></div><div class="sn-kara"></div>`;
const css=document.createElement('style');css.textContent=`
#sinema{position:fixed;inset:0;z-index:40;pointer-events:none;font-family:var(--fb,'Barlow Condensed','Arial Narrow',sans-serif)}
#sinema[hidden]{display:none}
body.sinema>*:not(#sinema):not(#c3):not(#osm):not(script):not(style){visibility:hidden!important}
.sn-bant{position:absolute;left:0;right:0;height:max(56px,12vh);background:#050507;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.sn-ust{top:0;transform:translateY(-100%)}.sn-alt{bottom:0;transform:translateY(100%)}
#sinema.acik .sn-ust,#sinema.acik .sn-alt{transform:none}
.sn-vinyet{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(20,8,0,.45) 100%);opacity:0;transition:opacity 1.2s}
#sinema.acik .sn-vinyet{opacity:1}
.sn-baslik{position:absolute;left:clamp(16px,4vw,56px);bottom:10px;display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .9s}
.sn-baslik.gor{opacity:1}
.sn-baslik b{font:400 clamp(15px,1.6vw,20px)/1 var(--fd,'Bungee',Impact,sans-serif);letter-spacing:.22em;text-transform:uppercase;color:#f5f1e8}
.sn-baslik span{font:italic 500 15px/1.2 var(--fb);color:#c9a77a;letter-spacing:.04em}
.sn-yazi{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;width:min(62ch,calc(100% - 300px));text-align:center;color:#f5f1e8;
 font:500 clamp(16px,2vw,23px)/1.32 var(--fb);letter-spacing:.01em;opacity:0;transition:opacity .35s}
.sn-yazi.gor{opacity:1}
.sn-kim{display:block;font:700 12px/1 var(--fb);letter-spacing:.24em;text-transform:uppercase;margin-bottom:5px}
.sn-kim.sen{color:#ffb35c}.sn-kim.defne{color:#ff9fb2}
.sn-soz.not{font-style:italic;color:#a9adb8}
.sn-sigara{position:absolute;left:clamp(16px,4vw,56px);top:50%;transform:translateY(-50%);display:flex;align-items:center;width:150px;height:6px}
.sn-sigara i{display:block;height:6px}
.sn-kul{width:14px;background:linear-gradient(90deg,rgba(120,118,114,0),#8d8a85);border-radius:3px 0 0 3px}
.sn-kor{width:7px;height:7px!important;border-radius:50%;background:#ff7a1a;box-shadow:0 0 6px 2px rgba(255,110,20,.8),0 0 14px 4px rgba(255,80,10,.35)}
.sn-kagit{flex:0 0 auto;width:125px;background:#efe9dc;border-radius:0 2px 2px 0}
.sn-gec{pointer-events:auto;position:absolute;right:clamp(16px,4vw,56px);top:50%;transform:translateY(-50%);min-height:44px;padding:0 14px;background:none;
 border:1px solid rgba(245,241,232,.3);border-radius:2px;color:#a9adb8;font:600 14px/1 var(--fb);letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
.sn-gec:hover{color:#f5f1e8;border-color:rgba(245,241,232,.7)}
.sn-gec:focus-visible{outline:2px solid var(--taksi,#ffc61a);outline-offset:3px}
.sn-gec kbd{font:600 11px var(--fb);background:none;border:1px solid rgba(245,241,232,.3);border-radius:2px;padding:1px 4px;margin-left:6px;color:inherit}
body.touch .sn-gec kbd{display:none}
.sn-kara{position:absolute;inset:0;background:#000;opacity:0}
@media (max-width:640px){.sn-yazi{width:calc(100% - 32px);top:42%}.sn-sigara{display:none}.sn-gec{top:auto;bottom:6px;transform:none;min-height:36px}}
@media (prefers-reduced-motion:reduce){.sn-bant,.sn-vinyet,.sn-baslik,.sn-yazi{transition:none}}`;
document.head.appendChild(css);document.body.appendChild(kok);
const $=s=>kok.querySelector(s),kara=$('.sn-kara'),yazi=$('.sn-yazi'),kimEl=$('.sn-kim'),sozEl=$('.sn-soz'),baslik=$('.sn-baslik'),kagit=$('.sn-kagit');
$('.sn-gec').addEventListener('click',e=>{e.stopPropagation();gec();});
$('.sn-gec').addEventListener('pointerdown',e=>e.stopPropagation());

// sahne sürerken klavyeyi ve dokunmayı oyuna bırakma
addEventListener('keydown',e=>{if(!S.akt)return;e.stopImmediatePropagation();if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();gec();}},true);
for(const ev of['pointerdown','wheel'])addEventListener(ev,e=>{if(!S.akt||e.target.closest&&e.target.closest('.sn-gec'))return;e.stopImmediatePropagation();},true);

// ------------------------------------------------------------ 3D: kamp sandalyesi, sarma, çay bardağı, duman
function sandalye(renk){const gr=new THREE.Group(),G=R3.G,kumas=new THREE.MeshLambertMaterial({color:renk}),demir=new THREE.MeshLambertMaterial({color:0x2b2d31});
 const kutu=(x,y,z,sx,sy,sz,rz=0)=>{const o=new THREE.Mesh(G.box,kumas);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;o.castShadow=true;gr.add(o);};
 const Y=new THREE.Vector3(0,1,0),cubuk=(a,b)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),o=new THREE.Mesh(G.cyl,demir);
  o.position.copy(A).add(B).multiplyScalar(0.5);o.scale.set(0.012,d.length(),0.012);o.quaternion.setFromUnitVectors(Y,d.normalize());o.castShadow=true;gr.add(o);};
 for(const z of[0.24,-0.24]){cubuk([0.24,0,z],[-0.22,0.45,z]);cubuk([-0.24,0,z],[0.22,0.45,z]);cubuk([-0.22,0.45,z],[-0.33,0.96,z]);
  cubuk([0.22,0.45,z],[0.24,0.63,z]);cubuk([0.24,0.63,z],[-0.27,0.66,z]);}
 cubuk([0.22,0.45,0.24],[0.22,0.45,-0.24]);cubuk([-0.22,0.45,0.24],[-0.22,0.45,-0.24]);
 kutu(0,0.44,0,0.46,0.035,0.47);kutu(-0.28,0.72,0,0.035,0.48,0.47,0.21);   // oturak ve sırt bezi
 kutu(-0.01,0.665,0.24,0.5,0.03,0.07);kutu(-0.01,0.665,-0.24,0.5,0.03,0.07); // kolçak bezi
 return gr;}
function sarmaMesh(){const gr=new THREE.Group();const g=new THREE.CylinderGeometry(0.0115,0.0085,0.13,10,1).rotateZ(-Math.PI/2);   // +x ucu (geniş) yanan uç
 const k=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:0xf1ece0}));gr.add(k);
 const kul=new THREE.Mesh(new THREE.CylinderGeometry(0.0116,0.0116,0.012,10).rotateZ(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x6e6b66}));kul.position.x=0.066;gr.add(kul);
 const kor=new THREE.Sprite(new THREE.SpriteMaterial({map:yumusak('rgba(255,230,170,1)','rgba(255,90,10,0.9)'),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
 kor.position.x=0.074;kor.scale.set(0.05,0.05,1);gr.add(kor);gr.userData={k,kul,kor};return gr;}
function bardak(){const p=[[0,0],[0.021,0],[0.023,0.008],[0.016,0.04],[0.019,0.07],[0.025,0.096],[0.024,0.098]].map(q=>new THREE.Vector2(q[0],q[1]));
 const gr=new THREE.Group();gr.add(new THREE.Mesh(new THREE.LatheGeometry(p,14),new THREE.MeshPhongMaterial({color:0x8e300c,transparent:true,opacity:0.88,shininess:90,specular:0xffffff})));
 const ta=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.032,0.004,16),new THREE.MeshLambertMaterial({color:0xe9e4da}));ta.position.y=-0.003;gr.add(ta);return gr;}
let _doku={};function yumusak(ic,dis){const k=ic+dis;if(_doku[k])return _doku[k];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,ic);gr.addColorStop(0.45,dis);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return _doku[k]=new THREE.CanvasTexture(c);}
const DUMAN=[];
function duman(x,y,z,vx,vy,vz,r,sure,op){let d=DUMAN.find(q=>q.t<=0);if(!d){if(DUMAN.length>=70)return;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:yumusak('rgba(235,235,232,0.9)','rgba(210,210,206,0.45)'),transparent:true,depthWrite:false}));R3.scene.add(s);d={s};DUMAN.push(d);}
 Object.assign(d,{x,y,z,vx,vy,vz,r,t:sure,max:sure,op});d.s.visible=true;}
function dumanAdim(dt){for(const d of DUMAN){if(d.t<=0)continue;d.t-=dt;if(d.t<=0){d.s.visible=false;continue;}const f=d.t/d.max;
 d.vx*=1-dt*0.8;d.vy*=1-dt*0.8;d.x+=(d.vx+RUZ[0])*dt;d.y+=(d.vy+RUZ[1])*dt;d.z+=d.vz*dt;d.s.position.set(d.x,d.z,d.y);const r=d.r*(1+2.6*(1-f));d.s.scale.set(r,r,1);
 d.s.material.opacity=d.op*f*Math.min(1,(1-f)*8);}}
const RUZ=[0.12,-0.05];

// ------------------------------------------------------------ iskelet yardımcıları
const _v=new THREE.Vector3(),_v2=new THREE.Vector3();
function kemik(o,ad){const K=o.userData.kr;if(!K)return null;const M=K.M;if(!M.ix){M.ix={};M.kemik.forEach((k,i)=>{M.ix[k.ad.replace('mixamorig:','')]=i;});}const i=M.ix[ad];return i==null?null:K.kem[i];}
function dunya(o,ad,v){const b=kemik(o,ad);if(!b)return null;return b.getWorldPosition(v);}
const karis=(a,b,k)=>{const H={};for(const ad in b){const x=a[ad]||b[ad],y=b[ad];H[ad]=[lerp(x[0],y[0],k),lerp(x[1],y[1],k),lerp(x[2],y[2],k)];}for(const ad in a)if(!H[ad])H[ad]=a[ad];return H;};
// duruşlar modelin çerçevesinde: +y baş, +z göğsün önü, +x karakterin solu
const IKI=f=>{const H={};for(const[s,ad]of[[1,'Left'],[-1,'Right']])f(H,s,ad);return H;};
const AYAKTA=IKI((H,s,ad)=>{H[ad+'Arm']=[s*0.14,-1,0.04];H[ad+'ForeArm']=[s*0.08,-1,0.14];H[ad+'UpLeg']=[s*0.08,-1,0];H[ad+'Leg']=[s*0.06,-1,-0.02];});
const OTUR=IKI((H,s,ad)=>{H[ad+'Arm']=[s*0.28,-0.9,0.2];H[ad+'ForeArm']=[s*0.12,-0.18,1];H[ad+'UpLeg']=[s*0.16,-0.12,1];H[ad+'Leg']=[s*0.07,-1,0.16];});
const SAR=IKI((H,s,ad)=>{H[ad+'Arm']=[s*0.22,-0.78,0.55];H[ad+'ForeArm']=[-s*0.5,0.22,0.85];});
const AGIZ={RightArm:[0.25,-0.35,0.9],RightForeArm:[0.4,0.79,-0.48]};   // dirsek göğsün önünde, el dudakta
const CAY={RightArm:[-0.2,-0.92,0.32],RightForeArm:[0.42,-0.05,0.95]};
const SEN_UZAT={RightArm:[-0.62,-0.45,0.62],RightForeArm:[-0.45,-0.12,0.88]};
const DEFNE_UZAT={LeftArm:[0.62,-0.45,0.62],LeftForeArm:[0.45,-0.12,0.88]};
const DEFNE_AGIZ={LeftArm:[-0.25,-0.35,0.9],LeftForeArm:[-0.4,0.79,-0.48]};
const TASI={RightArm:[-0.32,-1,0.02],RightForeArm:[-0.12,-1,0.2]};

// ------------------------------------------------------------ sahne
function aktor(isPlayer,p){const o=pedMesh(p,isPlayer);o.traverse(q=>{if(q.geometry===R3.G.ring)q.visible=false;});R3.scene.add(o);return{p,o,yol:null,hiz:1.4,bakA:null,otur:0,oturH:0};}
function git(a,h,sure){a.yol=h;a.hiz=clamp(Math.hypot(h[0]-a.p.x,h[1]-a.p.y)/sure,1.1,3.2);}
function baslat(c){const R=R3;if(!R)return;S.akt={t:0,c,olay:0,view:state.view,soz:-1,sigara:0,kor:0,cakmak:0,sunRenk:R.sun.color.clone()};
 if(state.view!=='3d')state.view='3d';if(document.pointerLockElement)document.exitPointerLock();
 c.vx=c.vy=0;document.body.classList.add('sinema');kok.hidden=false;requestAnimationFrame(()=>kok.classList.add('acik'));
 kara.style.opacity=1;tone([98,98],1.6,'sawtooth',0.02);sesYukle();
 if(typeof RADIO!=='undefined'){S.akt.radyo=RADIO.st;RADIO.st=-1;}}   // arabanın kendi radyosu susar, müzik sahneden gelir
function bitir(sessiz){const A=S.akt;if(!A)return;S.akt=null;S.sonBitis=T;S.parkT=0;const sc=R3.scene;
 for(const a of[A.sen,A.defne])if(a)sc.remove(a.o);for(const o of[A.s1,A.s2,A.sarma,A.bardak,A.alev])if(o)sc.remove(o);for(const d of DUMAN){d.t=0;d.s.visible=false;}
 R3.sun.color.copy(A.sunRenk);state.view=A.view;sesDur();if(A.radyo!=null&&typeof RADIO!=='undefined'&&RADIO.st<0)RADIO.st=A.radyo;document.body.classList.remove('sinema');kok.classList.remove('acik');yazi.classList.remove('gor');baslik.classList.remove('gor');
 kara.style.opacity=sessiz?0:1;setTimeout(()=>{kara.style.transition='opacity .8s';kara.style.opacity=0;setTimeout(()=>{kara.style.transition='';kok.hidden=true;},850);},60);
 if(!sessiz)toast('🚬 Sigara bitti, manzara cebinde. Defne arabada seni bekliyor.','good');}
function gec(){const A=S.akt;if(!A)return;if(A.t<KAPAN)A.t=KAPAN;}

const OLAY=[
 [1.0,A=>{A.kapi=1;}],
 [1.6,A=>{const c=A.c,[x1,y1]=doorPos(c,1),[x2,y2]=doorPos(c,-1);
  A.sen=aktor(true,{x:x1,y:y1,a:c.a+Math.PI/2,step:0,col:PLAYERLOOK.col,hair:PLAYERLOOK.hair,down:0});
  A.defne=aktor(false,{x:x2,y:y2,a:c.a-Math.PI/2,step:0,col:[132,34,58],hair:[38,22,14],down:0,kt:'genckadin'});
  const L=c.L||4.3;A.bagaj=[c.x-Math.cos(c.a)*(L/2+0.7),c.y-Math.sin(c.a)*(L/2+0.7)];
  git(A.sen,A.bagaj,3.3);git(A.defne,[S.P2[0]+S.n[0]*0.85,S.P2[1]+S.n[1]*0.85],5.5);A.defne.bakA=Math.atan2(S.g[1],S.g[0]);}],
 [3.0,A=>{A.kapi=0;}],
 [3.4,()=>{tone([98,98],2.2,'sawtooth',0.022);tone([131,131],2.2,'sawtooth',0.012);}],   // uzaktan vapur düdüğü
 [5.6,A=>{noise(0.12,0.12);A.sen.bakA=A.c.a;}],
 [6.4,A=>{A.tasi=1;A.s1=sandalye(0x2f5d3a);A.s2=sandalye(0x23406e);R3.scene.add(A.s1,A.s2);git(A.sen,yer(-0.7,0,0).slice(0,2),5.6);}],
 [12.2,A=>{A.tasi=0;A.ac1=0;A.ac2=-0.6;}],
 [13.4,A=>{git(A.sen,S.P1,1.2);git(A.defne,S.P2,1.6);}],
 [15.3,A=>{const a=Math.atan2(S.g[1],S.g[0]);A.sen.bakA=A.defne.bakA=a;A.sen.oturH=A.defne.oturH=1;}],
 [16.6,A=>{A.bardak=bardak();R3.scene.add(A.bardak);}],
 [17.2,A=>{A.sar=1;A.sarma=sarmaMesh();R3.scene.add(A.sarma);}],
 [23.4,A=>{A.sar=0;}],
 [24.6,A=>{A.cakmak=1;noise(0.05,0.15);A.alev=new THREE.Sprite(new THREE.SpriteMaterial({map:yumusak('rgba(255,250,220,1)','rgba(255,170,40,0.9)'),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));R3.scene.add(A.alev);}],
 [25.7,A=>{A.cakmak=0;A.kor=1;if(A.alev){R3.scene.remove(A.alev);A.alev=null;}}],
 [60,()=>{tone([98,98],2.4,'sawtooth',0.018);tone([131,131],2.4,'sawtooth',0.01);}]];

// içiş döngüsü: 9,5 sn'de bir; ağza götür, çek, indir, dumanı üfle
const tepe=(t,a,b,c,d)=>t<a||t>d?0:t<b?ease((t-a)/(b-a)):t<c?1:1-ease((t-c)/(d-c));
const DEFNE_FIRT=[78.9,87.6];   // bu arada sigara Defne'de: Sen'in içiş döngüsü durur
function defneFirt(t){return{senUzat:tepe(t,78.9,79.5,79.9,80.5)+tepe(t,85.8,86.4,86.8,87.4),uzat:tepe(t,79.2,79.6,79.9,80.5)+tepe(t,85.7,86.2,86.8,87.4),
 m:tepe(t,80.5,81.7,82.9,84),cek:t>81.7&&t<82.9?1:0,ufle:t>84.1&&t<85.7?t-84.1:-1,onda:t>=79.9&&t<86.8};}
function nefes(t){if(t>DEFNE_FIRT[0]&&t<DEFNE_FIRT[1])return{m:0,cek:0,ufle:-1};if(t<26)return{m:t>24.4&&t<26?ease((t-24.4)/0.7):0,cek:0,ufle:-1};const ph=(t-26)%9.5;
 const m=ph<1.4?ease(ph/1.4):ph<2.8?1:ph<4?1-ease((ph-2.8)/1.2):0;return{m,cek:ph>1.4&&ph<2.8?1:0,ufle:ph>3.3&&ph<5.3?ph-3.3:-1};}

// çekimler: [başlangıç, işlev(u, A) → [kx,ky,kz, bx,by,bz]]
const CEKIM=[
 [0,(u,A)=>{const c=A.c;return[...yer(40,-30+9*u,3),c.x,c.y,hAt(c.x,c.y)+1.1];}],
 [7.6,(u,A)=>{const p=A.sen.p,a=[p.x-S.n[0]*4.6+S.t[0]*2.6,p.y-S.n[1]*4.6+S.t[1]*2.6];return[a[0],a[1],S.D+2.4,p.x,p.y,S.D+1.2];}],
 [15,u=>[...yer(3.7-0.6*u,0,2.05),...yer(0,0,0.95)]],   // korkuluğun dışından, üst rayın üstünden
 [27,u=>[S.V[0]-S.g[0]*3.2+S.t[0]*(-0.7+1.4*u),S.V[1]-S.g[1]*3.2+S.t[1]*(-0.7+1.4*u),S.D+1.95,...bak(60,2)]],
 [44,u=>[...yer(0.6,-2.4-0.25*u,1.12),...yer(0,-0.8,0.98)]],
 [58,u=>[...yer(26,-14+10*u,7-S.D),...yer(0,0,1)]],
 [72,u=>[...yer(0.6,2.4+0.25*u,1.12),...yer(0,0.8,0.95)]],
 [86,u=>[S.V[0]-S.g[0]*(2.7-0.3*u),S.V[1]-S.g[1]*(2.7-0.3*u),S.D+1.3,...bak(20,2.5)]],
 [100,u=>{const e=ease(u),d=4+10*e;return[S.V[0]-S.g[0]*d,S.V[1]-S.g[1]*d,S.D+2+34*e,...bak(lerp(3,60,e*e),lerp(0.6,-2,e))];}]];
function cekim(t,A){let i=0;while(i+1<CEKIM.length&&t>=CEKIM[i+1][0])i++;const b=CEKIM[i][0],s=(i+1<CEKIM.length?CEKIM[i+1][0]:SURE)-b;return CEKIM[i][1](clamp((t-b)/s,0,1),A);}

const eskiKam=window.camera3;
window.camera3=function(dt){const A=S.akt;if(!A||!R3)return eskiKam(dt);const r=cekim(A.t,A),cam=R3.camera;
 cam.position.set(r[0],r[2],r[1]);cam.lookAt(r[3],r[5],r[4]);if(Math.abs(cam.fov-46)>0.1){cam.fov=46;cam.updateProjectionMatrix();}return[S.V[0],S.V[1]];};

// ------------------------------------------------------------ her kare: mantık
HOOK.tick.push(dt=>{yerBul();if(!S.hazir)return;const A=S.akt,pc=player.car;
 if(!A){if(!pc||MODE!=='world'){S.parkT=0;return;}const d=Math.hypot(pc.x-S.M[0],pc.y-S.M[1]);
  if(d<350&&!S.yuklendi&&window.KARAKTER){S.yuklendi=true;KARAKTER.yukle('genckadin');sesYukle();}
  if(d<90&&!S.ipucu&&T-S.sonBitis>20){S.ipucu=true;toast('🎬 Galata Köprüsü seyir noktası: arabayı sarı işaretin üstüne park et.','');}
  if(d>150)S.ipucu=false;
  const sp=Math.hypot(pc.vx,pc.vy);if(d<8&&sp<0.4&&pc.type!=='moto'&&wanted<1&&!player.anim&&T-S.sonBitis>45){S.parkT+=dt;if(S.parkT>1)baslat(pc);}else S.parkT=0;return;}
 // kesilme: polis, araçtan ayrılma, menü
 if(wanted>=1||player.car!==A.c||MODE!=='world'){bitir(true);return;}
 A.t+=dt;const t=A.t,c=A.c;c.vx=c.vy=0;for(const k in keys)keys[k]=false;if(typeof joy!=='undefined'){joy.x=joy.y=0;}
 if(A.kapi)c.door=1;
 while(A.olay<OLAY.length&&t>=OLAY[A.olay][0]){OLAY[A.olay][1](A);A.olay++;}
 for(const a of[A.sen,A.defne]){if(!a)continue;const p=a.p;
  if(a.yol){const dx=a.yol[0]-p.x,dy=a.yol[1]-p.y,d=Math.hypot(dx,dy);if(d<0.04)a.yol=null;else{const s=Math.min(d,a.hiz*dt);p.x+=dx/d*s;p.y+=dy/d*s;p.step+=s;if(d>0.3)p.a+=angDiff(Math.atan2(dy,dx),p.a)*Math.min(1,dt*9);}}
  else if(a.bakA!=null)p.a+=angDiff(a.bakA,p.a)*Math.min(1,dt*5);
  a.otur+=(a.oturH-a.otur)*Math.min(1,dt*2.6);}
 if(A.ac1!=null){A.ac1=Math.min(1,A.ac1+dt*1.5);A.ac2=Math.min(1,A.ac2+dt*1.5);}
 // altyazı
 let si=-1;for(let i=0;i<SOZ.length;i++)if(t>=SOZ[i][0])si=i;
 const goster=si>=0&&t<SOZ[si][0]+Math.max(SOZ[si][2].length>70?8:6.2,SAHNE_SES.soz[si]?SAHNE_SES.soz[si].duration+1:0)&&t<KAPAN;
 if(t>0.8&&!A.muzik)muzikBasla(A);muzikAdim(A);
 if(si!==A.soz&&si>=0){A.soz=si;if(t<SOZ[si][0]+1.5)sesCal(SAHNE_SES.soz[si],null,0.95);kimEl.textContent=KIM[SOZ[si][1]];kimEl.className='sn-kim '+SOZ[si][1];sozEl.textContent=SOZ[si][2];sozEl.classList.toggle('not',SOZ[si][2][0]==='(');}
 yazi.classList.toggle('gor',goster);baslik.classList.toggle('gor',t>1&&t<7);
 kagit.style.width=(125*(1-clamp(t/SURE,0,1)*0.82))+'px';
 kara.style.opacity=t<0.9?1-t/0.9:t>KAPAN?clamp((t-KAPAN)/1.8,0,1):0;
 dumanAdim(dt);A.nf=nefes(t);A.df=defneFirt(t);
 if(t>=KAPAN+2.2)bitir(false);});

// ------------------------------------------------------------ her kare: 3D yerleşim
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_h=new THREE.Vector3(),_e=new THREE.Vector3();
HOOK.sync3.push(sc=>{if(!S.hazir)return;const A=S.akt;
 // park yeri işareti
 if(!S.isaret){S.isaret=beam(0xffb347);sc.add(S.isaret);}
 const pc=player.car,yakin=pc&&!A&&Math.hypot(pc.x-S.M[0],pc.y-S.M[1])<500;S.isaret.visible=!!yakin&&T-S.sonBitis>45;
 if(S.isaret.visible){S.isaret.position.set(S.M[0],hAt(S.M[0],S.M[1]),S.M[1]);if(S.isaret.userData.arrow)S.isaret.userData.arrow.position.y=5+Math.sin(T*3)*0.4;}
 if(!A)return;const k=ease(Math.min(A.t/3,(SURE-A.t)/2));
 // altın saat: gök ve güneş sıcak tona kayar
 const sicak=new THREE.Color(0xffa257);sc.background.lerp(sicak,0.5*k);if(window.GOK)GOK.sicak(0.5*k);   // gök kubbesi de ısınsın (gokyuzu.js)   // sisin rengi aynı nesneR3.sun.color.copy(A.sunRenk).lerp(new THREE.Color(0xffc48a),0.7*k);
 const fA=Math.atan2(S.g[1],S.g[0]);let nf=A.nf||{m:0,cek:0,ufle:-1};
 for(const[s,o,P,ac]of[[1,A.s1,S.P1,A.ac1],[2,A.s2,S.P2,A.ac2]]){if(!o)continue;
  if(A.tasi){const b=dunya(A.sen.o,'RightHand',_a)||_a.set(A.sen.p.x,S.D+0.8,A.sen.p.y);o.position.set(b.x,b.y-0.5,b.z+(s===1?0.04:-0.04));o.rotation.set(0,-A.sen.p.a+Math.PI/2,0);o.scale.set(0.16,1,0.2);}
  else{const e=ease(ac||0);o.position.set(P[0],hAt(P[0],P[1]),P[1]);o.rotation.set(0,-fA,0);o.scale.set(lerp(0.16,1,e),1,lerp(0.2,1,e));}}
 for(const a of[A.sen,A.defne]){if(!a)continue;poseHuman(a.o,a.p);const o=a.o,ok=ease(a.otur);
  if(!o.userData.kr)continue;
  if(ok>0.001){o.position.y-=0.47*ok;o.position.x-=S.g[0]*0.06*ok;o.position.z-=S.g[1]*0.06*ok;}
  let H=ok>0.01?karis(AYAKTA,OTUR,ok):{};   // ayaktayken modelin kendi bekleme / yürüme animasyonu oynar
  if(a===A.sen){if(A.tasi)H=Object.assign({},TASI);
   if(A.sar)H=karis(H,SAR,ease(Math.min(1,(A.t-17.2)/0.8)));else if(A.t>23.4&&A.t<24.2)H=karis(SAR,H,ease((A.t-23.4)/0.8));
   if(nf.m>0)H=karis(H,Object.assign({},H,AGIZ),nf.m);
   if(A.df&&A.df.senUzat>0)H=karis(H,Object.assign({},H,SEN_UZAT),A.df.senUzat);}
  else{if(ok>0.5&&A.bardak)H=karis(H,Object.assign({},H,CAY),ok);const df=A.df;
   if(df&&df.uzat>0)H=karis(H,Object.assign({},H,DEFNE_UZAT),df.uzat);if(df&&df.m>0)H=karis(H,Object.assign({},H,DEFNE_AGIZ),df.m);}
  if(a.yol&&!(a===A.sen&&A.tasi)){for(const ad of['LeftUpLeg','LeftLeg','RightUpLeg','RightLeg','LeftArm','LeftForeArm','RightArm','RightForeArm'])delete H[ad];}
  else if(a.yol)for(const ad of['LeftUpLeg','LeftLeg','RightUpLeg','RightLeg','LeftArm','LeftForeArm'])delete H[ad];
  ULASIM.kemikYon(o,H);}
 // sarma: elde, içerken dudakta; yandıkça kısalır
 const df=A.df||{},dfnd=df.onda&&A.defne&&A.defne.o.userData.kr,sah=dfnd?A.defne:A.sen;   // sigara kimin elinde
 if(A.sarma&&sah&&sah.o.userData.kr){const o=sah.o,el=dunya(o,dfnd?'LeftHand':'RightHand',_a),bas=dunya(o,'Head',_h);
  const fx=Math.cos(sah.p.a),fy=Math.sin(sah.p.a);
  if(dfnd)nf={m:df.m,cek:df.cek,ufle:df.ufle};
  if(A.sar){const sol=dunya(o,'LeftHand',_b);el.lerp(sol,0.5);}
  const agiz=_e.set(bas.x+fx*(dfnd?0.09:0.1),bas.y+(dfnd?0.04:0.05),bas.z+fy*(dfnd?0.09:0.1));
  const m=A.sar?0:nf.m,dx=lerp(fx,fx,m),dz=lerp(fy,fy,m),dy=lerp(A.sar?0:-0.25,-0.18,m);
  const boy=1-0.55*clamp((A.t-26)/90,0,1),L=0.065*boy;A.sarma.scale.set(A.sar?ease((A.t-17.6)/4.5)*boy:boy,1,1);
  const cx=lerp(el.x+fx*0.04,agiz.x+dx*L,m),cy=lerp(el.y,agiz.y+dy*L,m),cz=lerp(el.z+fy*0.04,agiz.z+dz*L,m);
  A.sarma.position.set(cx,cy,cz);A.sarma.rotation.set(0,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz)),'YXZ');
  const u=A.sarma.userData,parla=A.kor?(nf.cek?1:0.45+0.08*Math.sin(T*7)):0;u.kor.visible=parla>0;u.kul.visible=A.t>30;u.kor.scale.setScalar(0.03+0.04*parla);
  // uçtan ince duman, çekişten sonra ağızdan üfleme
  A.sarma.updateMatrixWorld();const uc=_b.set(0.075,0,0).applyMatrix4(A.sarma.matrixWorld);
  if(A.kor&&Math.random()<0.5)duman(uc.x,uc.z,uc.y,0,0,0.32,0.035,2.6,0.32);
  if(nf.ufle>=0&&nf.ufle<1.6&&Math.random()<0.7)duman(agiz.x+fx*0.08,agiz.z+fy*0.08,agiz.y-0.02,fx*0.7*(1-nf.ufle/1.6)+(Math.random()-0.5)*0.1,fy*0.7*(1-nf.ufle/1.6),0.12,0.06,3.2,0.45);
  if(A.alev){A.alev.position.set(uc.x,uc.y+0.02,uc.z);A.alev.scale.set(0.035+Math.random()*0.01,0.06+Math.random()*0.02,1);}}
 if(A.bardak&&A.defne&&A.defne.o.userData.kr){const el=dunya(A.defne.o,'RightHand',_a);A.bardak.position.set(el.x,el.y+0.015,el.z);}});

// ------------------------------------------------------------ harita ve arama
HOOK.mini.push((P2,s)=>{if(!S.hazir)return;const[x,y]=P2(S.M[0],S.M[1]);if(x<-8||y<-8||x>s+8||y>s+8)return;const m=mg2;
 m.fillStyle='#ffb347';m.strokeStyle='#fff';m.lineWidth=1.5;m.beginPath();m.arc(x,y,6.5,0,TAU);m.fill();m.stroke();m.fillStyle='#1a1208';m.beginPath();m.moveTo(x-2,y-3.5);m.lineTo(x+3.8,y);m.lineTo(x-2,y+3.5);m.closePath();m.fill();});
HOOK.big.push(tp=>{if(!S.hazir)return;const[x,y]=tp(S.M[0],S.M[1]);g.fillStyle='#ffb347';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,9,0,TAU);g.fill();g.stroke();
 g.fillStyle='#1a1208';g.beginPath();g.moveTo(x-3,y-5);g.lineTo(x+5.5,y);g.lineTo(x-3,y+5);g.closePath();g.fill();
 g.font='bold 12px sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.85)';g.strokeText('Seyir noktası',x,y+24);g.fillStyle='#ffd9a8';g.fillText('Seyir noktası',x,y+24);});
const _ara=window.searchAddr;
window.searchAddr=function(q){const r=_ara(q);if(!S.hazir)return r;const toks=trn(q).split(' ').filter(t=>t.length>=3);
 if(!toks.some(t=>['seyir','manzara','sinema','sinematik','sigara','kamp','sandalye'].some(w=>w.startsWith(t))))return r;
 return[{n:'Galata Köprüsü seyir noktası',kind:'Sinematik sahne · park et',x:S.M[0],y:S.M[1]}].concat(r).slice(0,8);};

window.SINEMA={S,baslat:()=>player.car&&baslat(player.car),gec,bitir};
})();
