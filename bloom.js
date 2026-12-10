'use strict';
// =============================================================== bloom: akşam ve gece ışıklar parlar (3D)
// Sahne çok örnekli (MSAA) bir hedefe çizilir. Parlak kısımlar yarım çözünürlükte ayıklanır, beş kademe küçültülüp
// geri büyütülerek (dual filter) bulanıklaştırılır ve sahnenin üstüne eklenir. Işık penceresi, far, siren, sokak lambası
// gibi parlak yerler hale kazanır; karanlık sokak etkilenmez.
// Gücü karanlıkla (DARK) artar. Gündüz sahne eskisi gibi doğrudan çizilir, ek maliyet yoktur.
// Ayar: menü → GÖRÜNTÜ (KAPALI / HAFİF / GÜÇLÜ, bu cihaza kaydedilir). Dokunmatik cihazlarda varsayılan KAPALI.
// three 0.149, global THREE. Oyunda renk yönetimi ve ton eşleme kapalı (outputEncoding doğrusal), bu yüzden
// son geçiş renkleri olduğu gibi toplar.
(function(){
if(typeof THREE==='undefined')return;
const KEY='istanbulmaca_goruntu',SEV=[{n:'KAPALI',g:0},{n:'HAFİF',g:2.4},{n:'GÜÇLÜ',g:4.2}],KADEME=5;
let ayar=null;try{ayar=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
if(!ayar||!(ayar.bloom>=0&&ayar.bloom<SEV.length))ayar={bloom:isTouch?0:1};
const kaydet=()=>{try{localStorage.setItem(KEY,JSON.stringify(ayar));}catch(e){}};

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
// Parlaklık süzgeci: en parlak kanal eşiğin üstündeyse geçer, eşik çevresinde yumuşak diz. Aynı anda 4 örnekle yarıya küçültür.
const M_SUZ=mat(`uniform sampler2D t;uniform vec2 px;uniform float esik,diz;varying vec2 vUv;
 vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;float b=max(c.r,max(c.g,c.b));float k=clamp(b-esik+diz,0.,2.*diz);k=k*k/(4.*diz+1e-4);return c*max(k,b-esik)/max(b,1e-4);}
 void main(){gl_FragColor=vec4((s(vec2(-.5,-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5,.5)))*.25,1.);}`,
 {t:{value:null},px:{value:new THREE.Vector2()},esik:{value:0.55},diz:{value:0.22}});
// Küçültme (dual filter): ortadan 4, köşelerden 1'er pay.
const M_KUC=mat(`uniform sampler2D t;uniform vec2 px;varying vec2 vUv;
 void main(){vec2 h=px*.5;vec3 c=texture2D(t,vUv).rgb*4.+texture2D(t,vUv-h).rgb+texture2D(t,vUv+h).rgb+texture2D(t,vUv+vec2(h.x,-h.y)).rgb+texture2D(t,vUv-vec2(h.x,-h.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`,
 {t:{value:null},px:{value:new THREE.Vector2()}});
// Büyütme (dual filter, 8 örnek) ve aynı boydaki küçültme kademesini ekleme: her kademe farklı genişlikte bir hale verir.
const M_BUY=mat(`uniform sampler2D t,ek;uniform vec2 px;varying vec2 vUv;
 void main(){vec2 h=px*.5;vec3 c=texture2D(t,vUv+vec2(-h.x*2.,0.)).rgb+texture2D(t,vUv+vec2(-h.x,h.y)).rgb*2.+texture2D(t,vUv+vec2(0.,h.y*2.)).rgb+texture2D(t,vUv+vec2(h.x,h.y)).rgb*2.
  +texture2D(t,vUv+vec2(h.x*2.,0.)).rgb+texture2D(t,vUv+vec2(h.x,-h.y)).rgb*2.+texture2D(t,vUv+vec2(0.,-h.y*2.)).rgb+texture2D(t,vUv+vec2(-h.x,-h.y)).rgb*2.;
  gl_FragColor=vec4(c/12.+texture2D(ek,vUv).rgb,1.);}`,
 {t:{value:null},ek:{value:null},px:{value:new THREE.Vector2()}});
// Birleştirme: sahne + hale. Hale kademe sayısına bölünür, güç ayar × karanlıkla çarpılır.
const M_BIR=mat(`uniform sampler2D sahne,hale;uniform float guc;varying vec2 vUv;
 void main(){gl_FragColor=vec4(texture2D(sahne,vUv).rgb+texture2D(hale,vUv).rgb*guc,1.);}`,
 {sahne:{value:null},hale:{value:null},guc:{value:0}});

const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),M_BIR);quad.frustumCulled=false;
const qs=new THREE.Scene();qs.add(quad);const qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false};
let rS=null,dn=[],up=[],w0=0,h0=0,destek=null;
const boyut=new THREE.Vector2();

function hazirla(r){
 if(destek===null)destek=!!r.capabilities.isWebGL2;   // WebGL1'de çok örnekli hedef yok: bloom hiç açılmaz, kenarlar tırtıklanmasın
 if(!destek)return false;
 r.getDrawingBufferSize(boyut);const w=boyut.x|0,h=boyut.y|0;if(w===w0&&h===h0&&rS)return true;
 w0=w;h0=h;
 if(!rS)rS=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,samples:4});else rS.setSize(w,h);
 for(let i=0;i<KADEME;i++){const kw=Math.max(1,w>>(i+1)),kh=Math.max(1,h>>(i+1));
  if(!dn[i]){dn[i]=new THREE.WebGLRenderTarget(kw,kh,opt);up[i]=new THREE.WebGLRenderTarget(kw,kh,opt);}else{dn[i].setSize(kw,kh);up[i].setSize(kw,kh);}}
 return true;}
function gec(r,m,hedef){quad.material=m;r.setRenderTarget(hedef);r.render(qs,qc);}

// index.html render3d çağırır. Bloom çizdiyse true döner; false dönerse sahne her zamanki gibi doğrudan çizilir.
function ciz(r,scene,camera){
 const g=SEV[ayar.bloom].g*Math.min(1,Math.max(0,(DARK-0.05)/0.6));
 BLOOM.son=false;if(g<=0.01||!hazirla(r))return false;
 // renderer.info her render() çağrısında sıfırlanmasın: karenin toplamını göstersin (testler çizim sayısına bakar)
 const otoTemiz=r.autoClear,otoInfo=r.info.autoReset;r.autoClear=true;r.info.autoReset=false;r.info.reset();
 r.setRenderTarget(rS);r.render(scene,camera);
 M_SUZ.uniforms.t.value=rS.texture;M_SUZ.uniforms.px.value.set(1/w0,1/h0);gec(r,M_SUZ,dn[0]);
 for(let i=1;i<KADEME;i++){M_KUC.uniforms.t.value=dn[i-1].texture;M_KUC.uniforms.px.value.set(1/dn[i-1].width,1/dn[i-1].height);gec(r,M_KUC,dn[i]);}
 let alt=dn[KADEME-1];
 for(let i=KADEME-2;i>=0;i--){M_BUY.uniforms.t.value=alt.texture;M_BUY.uniforms.ek.value=dn[i].texture;M_BUY.uniforms.px.value.set(1/alt.width,1/alt.height);gec(r,M_BUY,up[i]);alt=up[i];}
 M_BIR.uniforms.sahne.value=rS.texture;M_BIR.uniforms.hale.value=up[0].texture;M_BIR.uniforms.guc.value=g/KADEME;gec(r,M_BIR,null);
 r.autoClear=otoTemiz;r.info.autoReset=otoInfo;BLOOM.son=true;return true;}

window.BLOOM={ciz,son:false,ayar:()=>ayar.bloom,
 sec(i){i=Math.max(0,Math.min(SEV.length-1,i|0));ayar.bloom=i;kaydet();}};

// ---- menü: GÖRÜNTÜ sekmesi
HOOK.tabs.push(['goruntu','GÖRÜNTÜ']);
HOOK.tab.goruntu=()=>{const row=(a,b)=>`<div class="row"><span>${a}</span><span>${b}</span></div>`;
 let ust='';
 // kalite profili (kalite.js): çözünürlük, gölge, görüş mesafesi ve kalabalık tek seçimde
 if(window.KALITE){const s=KALITE.ayar(),P=KALITE.PROF,e=KALITE.etkin();
  const kd=[['OTOMATİK',-1],...P.map((p,i)=>[p.ad,i])].map(([n,i])=>`<button class="btn ${i===s?'':'dark'}" data-act="kaliteSec" data-s="${i}" aria-pressed="${i===s}">${n}</button>`).join('');
  ust=row(`<b>Grafik kalitesi</b><br><small style="color:#aab">Çözünürlüğü, gölgeleri, görüş mesafesini ve çizilen kalabalığı birlikte ayarlar. Oyun kasıyorsa DÜŞÜK seç.${s<0?' Şu an bu cihaz için seçilen: <b style="color:#ffd84a">'+P[e].ad+'</b>.':''}</small>`,kd);
  if(KALITE.yenidenAcilis())ust+='<p style="color:#ffd84a;font-size:13px;margin:6px 0">Kenar yumuşatma ve gölge yumuşaklığı oyunu yeniden açınca değişir; gerisi hemen uygulandı.</p>';}
 const dugme=SEV.map((s,i)=>`<button class="btn ${i===ayar.bloom?'':'dark'}" data-act="bloomSev" data-s="${i}" aria-pressed="${i===ayar.bloom}">${s.n}</button>`).join('');
 let h=ust+row('<b>Işık parlaması (bloom)</b><br><small style="color:#aab">Akşam ve gece farlar, pencereler, sirenler ve lambalar parlar. Gündüz etkisi yoktur. Telefonda kare hızını düşürebilir.</small>',dugme);
 if(destek===false)h+='<p style="color:#ff8c1e">Bu tarayıcı WebGL2 desteklemediği için ışık parlaması çalışmıyor.</p>';
 else if(typeof R3==='undefined'||!R3)h+='<p style="color:#aab">Işık parlaması yalnız 3D görünümde çalışır.</p>';
 return h;};
ACTS.bloomSev=b=>{BLOOM.sec(+b.dataset.s);openMenu('goruntu');};
ACTS.kaliteSec=b=>{if(window.KALITE)KALITE.sec(+b.dataset.s);openMenu('goruntu');};
})();
