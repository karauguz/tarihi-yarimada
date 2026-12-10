'use strict';
// =============================================================== gökyüzü, güneş yayı, atmosfer ve ton eğrisi (3D)
// Eskiden gök tek düz renkti, güneş bütün gün aynı açıdan vuruyordu ve parlak yüzeyler beyaza yanıyordu.
// Bu dosya dört şeyi birlikte yönetir; index.html render3d her karede GOK.kare çağırır:
//  1) Gök kubbesi: ufuktan tepeye renk geçişi, güneşe bakan ufukta sıcak hale, güneş diski; gece ay ve yıldızlar.
//     Tek küre, tek çizim; en son çizilir (yalnız boş kalan pikseller boyanır).
//  2) Güneş yayı: güneş doğudan doğar, güneyden geçer, batıdan batar (dünya +x doğu, +z güney). Gölgeler saatle döner
//     ve uzar; alçak güneşte ışık altın sarısına, batarken turuncuya kayar. Gece yön ışığı ay olur.
//  3) Atmosfer: sis rengi ufkun rengine bağlıdır; uzak binalar göğe karışır (kısa görüş mesafesini de gizler).
//  4) Ton eğrisi: oyunun renkleri ekran uzayında yazıldı (renk yönetimi kapalı, 150'den çok malzeme buna göre ayarlı).
//     O düzeni bozmadan three'nin CustomToneMapping kancasına ekran uzayında çalışan filmik bir eğri konur:
//     orta tonlar yerinde kalır, 0,62'nin üstü yumuşak bir omuzla 1'e yaklaşır (beyaza yanma biter), gölgeler bir
//     tık derinleşir, doygunluk %8 artar. Ek geçiş yoktur; her malzemenin kendi gölgelendiricisinde çalışır.
// Güneşin yüksekliği oyun saatinden (state.min), karanlık DARK'tan gelir. three 0.149, global THREE.
// sinema.js kendi altın saatini GOK.sicak(k) ile bildirir. Dosya yoksa render3d eski düz göğe düşer.
(()=>{
if(typeof THREE==='undefined')return;

// ---- 4) ton eğrisi
const TON=`vec3 CustomToneMapping( vec3 color ) {
	color = max( color * toneMappingExposure, vec3( 0.0 ) );
	float l = dot( color, vec3( 0.299, 0.587, 0.114 ) );
	color = max( mix( vec3( l ), color, 1.08 ), vec3( 0.0 ) );
	vec3 omuz = 0.62 + 0.38 * ( 1.0 - exp( - max( color - 0.62, vec3( 0.0 ) ) / 0.38 ) );
	color = mix( color, omuz, step( vec3( 0.62 ), color ) );
	return mix( color, color * color * ( 3.0 - 2.0 * color ), 0.14 );
}`;
const BOS='vec3 CustomToneMapping( vec3 color ) { return color; }';
const tonVar=THREE.ShaderChunk.tonemapping_pars_fragment.includes(BOS);
if(tonVar)THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace(BOS,TON);

// ---- renk anahtarları: s = güneş yüksekliğinin sinüsü (gece < 0 < gündüz)
const C=h=>new THREE.Color(h);
const S_=[-0.28,-0.12,0,0.13,0.45];                                   // gece, alacakaranlık, batış, altın saat, gündüz
const ZEN =[C(0x050816),C(0x1a2458),C(0x34488c),C(0x3f6fb6),C(0x2f78d2)];   // tepe
const UFUK=[C(0x10183a),C(0x9a5a7c),C(0xff9a5c),C(0xffcf96),C(0xb4d9f2)];   // güneşe bakan ufuk
const KARSI=[C(0x0c1230),C(0x3c3f78),C(0x8a7fae),C(0xa9bfdc),C(0xa6cfee)];  // güneşin karşısındaki ufuk
const HEMI=[C(0x8296dc),C(0xb4a2d6),C(0xffd2b0),C(0xffe6c8),C(0xdfeaff)];   // gökten gelen dolgu ışığı
const YER =[C(0x343a52),C(0x5a5062),C(0x8a735e),C(0x8a7c66),C(0x8a7f6a)];   // yerden yansıyan dolgu
const GS_=[0,0.15,0.45],GUN=[C(0xff8a4a),C(0xffc68c),C(0xfff2dc)];          // güneş ışığının rengi
const AY=C(0x9db4ff),SICAK=C(0xffa257);
function anahtar(S,K,s,cik){const n=S.length;if(s<=S[0])return cik.copy(K[0]);if(s>=S[n-1])return cik.copy(K[n-1]);
 let i=1;while(s>S[i])i++;return cik.copy(K[i-1]).lerp(K[i],(s-S[i-1])/(S[i]-S[i-1]));}

// ---- 1) kubbe
const U={uZen:{value:C(0)},uUfuk:{value:C(0)},uKarsi:{value:C(0)},uAlt:{value:C(0)},uGunes:{value:new THREE.Vector3(0,1,0)},uGunesRenk:{value:C(0xffffff)},
 uAy:{value:new THREE.Vector3(-0.42,0.6,0.68).normalize()},uGece:{value:0},uGunduz:{value:1},uAlcak:{value:0}};
const VS=`varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;}`;
const FS=`uniform vec3 uZen,uUfuk,uKarsi,uAlt,uGunes,uGunesRenk,uAy;uniform float uGece,uGunduz,uAlcak;varying vec3 vDir;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec3 d=normalize(vDir);float y=d.y;
 // ufuk rengi güneşe bakan yanda sıcak, karşı yanda serin
 vec2 gy=normalize(uGunes.xz+vec2(1e-4));float yan=dot(normalize(d.xz+vec2(1e-4)),gy)*.5+.5;
 vec3 uf=mix(uKarsi,uUfuk,yan*yan);
 vec3 c=mix(uf,uZen,pow(clamp(y,0.,1.),.45));
 c=mix(c,uAlt,smoothstep(.02,-.06,y));
 float sd=max(dot(d,uGunes),0.);
 // hale: alçak güneşte geniş ve belirgin; disk: keskin kenarlı
 c+=uGunesRenk*uGunduz*(pow(sd,6.)*.16*uAlcak+pow(sd,48.)*.22+pow(sd,700.)*.5+smoothstep(.99955,.99975,sd)*1.2)*smoothstep(-.06,.02,y);
 if(uGece>.02){
  float ad=max(dot(d,uAy),0.);
  c+=vec3(.62,.7,1.)*uGece*(pow(ad,90.)*.2+smoothstep(.99972,.99986,ad)*1.1);
  if(y>.015){vec2 q=d.xz/(y+.42)*46.;vec2 g=floor(q),f=fract(q)-.5;float r=h1(g);
   vec2 o=(vec2(h1(g+11.3),h1(g+27.1))-.5)*.6;float p=smoothstep(.16,.02,length(f-o));
   c+=vec3(.9,.94,1.)*p*step(.93,r)*(.35+.65*h1(g+3.7))*uGece*smoothstep(.015,.22,y);}}
 gl_FragColor=vec4(c,1.);}`;
let kubbe=null;
function kubbeKur(){const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false});
 kubbe=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),m);kubbe.name='gokKubbe';kubbe.frustumCulled=false;kubbe.renderOrder=900;   // opak nesnelerin sonunda
 kubbe.matrixAutoUpdate=true;R3.scene.add(kubbe);
 if(tonVar)R3.renderer.toneMapping=THREE.CustomToneMapping;}

// ---- kare başı: kalıcı nesneler (çöp üretmesin)
const sis=C(0),gDir=new THREE.Vector3(),isik=new THREE.Vector3();
const G={s:0,alcak:0,dir:gDir,sicakK:0};
const GUN0=5.9,GUN1=19.7,TEPE=0.88;   // doğuş, batış (saat) ve öğlen yüksekliğinin sinüsü (≈62°)

function kare(tx,ty,sh){if(!R3)return;if(!kubbe)kubbeKur();
 const hr=(((state.min%1440)+1440)%1440)/60,t=(hr-GUN0)/(GUN1-GUN0),a=Math.PI*t;
 const s=Math.sin(a)*TEPE,day=1-DARK;G.s=s;
 // güneşin yönü: doğu (+x) → güney (+z) → batı (−x)
 const ys=Math.max(-0.3,s),yat=Math.sqrt(Math.max(0,1-ys*ys));let gx=Math.cos(a),gz=0.55*Math.max(0.15,Math.sin(a));const gl=Math.hypot(gx,gz)||1;
 gDir.set(gx/gl*yat,ys,gz/gl*yat);
 const alcak=G.alcak=s>0?1-Math.min(1,s/0.5):Math.max(0,1+s/0.2);   // güneş ufka ne kadar yakın (0..1)
 // palet
 anahtar(S_,ZEN,s,U.uZen.value);anahtar(S_,UFUK,s,U.uUfuk.value);anahtar(S_,KARSI,s,U.uKarsi.value);
 const sk=G.sicakK;G.sicakK=0;if(sk>0){U.uUfuk.value.lerp(SICAK,sk);U.uKarsi.value.lerp(SICAK,sk*0.6);U.uZen.value.lerp(SICAK,sk*0.3);}
 sis.copy(U.uKarsi.value).lerp(U.uUfuk.value,0.4).lerp(U.uZen.value,0.22);U.uAlt.value.copy(sis);
 R3.scene.background=sis;R3.scene.fog.color=sis;   // sinema.js ve simgeler.js bu nesneyi okur
 U.uGunes.value.copy(gDir);anahtar(GS_,GUN,s,U.uGunesRenk.value);
 U.uGece.value=Math.max(0,Math.min(1,(DARK-0.55)/0.4));U.uGunduz.value=Math.max(0,Math.min(1,(s+0.1)/0.16));U.uAlcak.value=alcak;
 const cam=R3.camera;kubbe.position.copy(cam.position);kubbe.scale.setScalar(cam.far*0.95);
 // 2) yön ışığı: gündüz güneş, gece ay. Arada (DARK 0,72–0,8) ışık sıfıra iner; yön o sırada değişir, sıçrama görünmez.
 const sun=R3.sun,hemi=R3.hemi,gunK=Math.max(0,1-DARK/0.72),ayK=Math.max(0,Math.min(1,(DARK-0.8)/0.2));
 if(ayK>0){isik.copy(U.uAy.value);sun.color.copy(AY);sun.intensity=0.11*ayK;}
 else{const ey=Math.max(0.26,gDir.y),ex=Math.sqrt(Math.max(0,1-ey*ey)),el=Math.hypot(gDir.x,gDir.z)||1;   // gölge sonsuza uzamasın: en az ≈15°
  isik.set(gDir.x/el*ex,ey,gDir.z/el*ex);sun.color.copy(U.uGunesRenk.value);sun.intensity=0.87*gunK;}
 sun.position.set(tx+isik.x*180,sh+isik.y*180,ty+isik.z*180);sun.target.position.set(tx,sh,ty);
 // dolgu: alacakaranlıkta güneşin bıraktığı boşluğu gök doldurur (sahne birden kararmasın)
 anahtar(S_,HEMI,s,hemi.color);anahtar(S_,YER,s,hemi.groundColor);hemi.intensity=0.27+0.55*day+0.2*4*DARK*(1-DARK)+0.07*ayK;
 R3.renderer.toneMappingExposure=1.02+0.1*DARK;}

window.GOK={kare,TON,ton:tonVar,
 // sinema.js: altın saat sahnesi gökyüzünü k (0..1) kadar sıcak tona çeker; her karede yeniden bildirilir
 sicak(k){G.sicakK=Math.max(0,Math.min(1,k));},
 // öteki modüller için: güneşin yönü (dünya), yüksekliğinin sinüsü, ufka yakınlığı
 gunes:()=>G};
})();
