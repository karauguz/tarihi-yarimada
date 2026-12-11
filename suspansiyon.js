// Süspansiyon: oyuncunun arabası Rapier fizik motorunun ray-cast araç denetleyicisiyle (DynamicRayCastVehicleController) zemine oturur.
// Rapier (dimforge, @dimforge/rapier3d-compat) three.js ile en çok kullanılan fizik motoru; wasm'ı içinde gömülü ES modülü,
// oyun başladıktan sonra CDN'den tembel yüklenir (sıkıştırılmış ~600 KB). Yüklenemezse araç eskisi gibi eğime oturur (slopeSet).
//
// Sürüş hissi değişmez: aracın yatay hareketi (x, y, yön, hız) hâlâ oyunun kendi carPhys'inde. Rapier yalnız düşey ekseni çözer:
// dört tekerlekten aşağı ışın atar, her tekerleğe yay + sönüm kuvveti uygular; gövdenin yüksekliği, yunuslaması (pitch) ve yan
// yatışı (roll) bu kuvvetlerden çıkar. Virajda ve frende gövdeye eylemsizlik momenti (kütle × ivme × ağırlık merkezi yüksekliği)
// verilir: gövde virajda dışa yatar, frende burnunu indirir, sonra yaylar üzerinde sönerek toparlanır. Tekerlekler süspansiyon
// boyuna göre aşağı yukarı oynar, yani dördü de yere değer.
//
// Zemin: aracın çevresinde 60 m'lik bir üçgen ağı (hAt'ten 2 m aralıkla); araç merkezden 18 m uzaklaşınca yeniden kurulur.
(function(){
const SURUM='0.19.3',ADRES='https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@'+SURUM+'/rapier.mjs';
const ADIM=1/60,ZN=30,ZA=2;            // fizik adımı; zemin ağı 31×31 köşe, 2 m aralık
const K=32,SIK=2.6,GEV=3.2,YOL=0.32,GEZ=0.22; // yay sertliği (1/s², kütleyle çarpılır), sıkışma ve gevşeme sönümü, yay boyu, en çok yol
// Yatış sınırı: gövdenin yukarı ekseni, tekerleklerin altındaki zeminin normalinden en çok 7° ayrılabilir. Fizik her adımdan sonra
// bu sınırı uygular (fazlasını geri döndürür, sınırı aşan açısal hızı siler). Çarpışmada ya da sert virajda araç tek tekerleğe kalkıp
// devrilmez, sonradan "kendiliğinden düzelme" (gövdeyi yeniden yerleştirme) de gerekmez.
const MAXD=7*Math.PI/180;
const S={durum:'bekliyor',hata:null,sifir:{}};window.SUSP=S;
let zK=0,RAP=null,dunya=null,zemin=null,zM=null,aktif=null,govde=null,arac=null,tek=null,sonT=null,biriken=0,onceki=null,fwOnce=0,HX=1.2,HZ=0.7;
const V=()=>new THREE.Vector3(),u=V(),f=V(),z=V(),w=V(),nz=V(),ek=V(),mx=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion();
// tekerleklerin bastığı dört noktadan zemin normali (aracın boyu ve eni boyunca eğim)
function normal(x,y,a,out){const c=Math.cos(a),s=Math.sin(a),hf=hAt(x+c*HX,y+s*HX),hb=hAt(x-c*HX,y-s*HX),hr=hAt(x-s*HZ,y+c*HZ),hl=hAt(x+s*HZ,y-c*HZ);
 f.set(c*2*HX,hf-hb,s*2*HX);ek.set(-s*2*HZ,hr-hl,c*2*HZ);return out.crossVectors(ek,f).normalize();}
// gövdeyi zemin normalinin en çok MAXD açısı içinde tut
function sinir(x,y,a){const r=govde.rotation();q.set(r.x,r.y,r.z,r.w);u.set(0,1,0).applyQuaternion(q);normal(x,y,a,nz);
 const d=Math.acos(clamp(u.dot(nz),-1,1));if(d<=MAXD)return;
 ek.crossVectors(u,nz);if(ek.lengthSq()<1e-10)return;ek.normalize();
 q2.setFromAxisAngle(ek,d-MAXD);q.premultiply(q2);govde.setRotation({x:q.x,y:q.y,z:q.z,w:q.w},false);
 const av=govde.angvel();w.set(av.x,av.y,av.z);const k=w.dot(ek);if(k<0){w.addScaledVector(ek,-k);govde.setAngvel({x:w.x,y:w.y,z:w.z},true);}}

async function yukle(){S.durum='yukleniyor';
 try{const m=await import(ADRES);RAP=m.default||m;await RAP.init();dunya=new RAP.World({x:0,y:-9.81,z:0});dunya.timestep=ADIM;S.durum='hazir';}
 catch(e){S.durum='yok';S.hata=String(e);console.warn('Süspansiyon: Rapier yüklenemedi, araç eski yöntemle eğime oturuyor.',e);}}

function zeminKur(x,y){if(zemin)dunya.removeCollider(zemin,false);const k0=KAT;KAT=aktif?aktif.kat|0:0;zK=KAT;   // viyadük katı (viyadukler.js)
 const n=ZN+1,P=new Float32Array(n*n*3),I=new Uint32Array(ZN*ZN*6),x0=Math.round(x/ZA)*ZA-ZN*ZA/2,y0=Math.round(y/ZA)*ZA-ZN*ZA/2;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*3,px=x0+i*ZA,py=y0+j*ZA;P[k]=px;P[k+1]=hAt(px,py);P[k+2]=py;}
 let t=0;for(let j=0;j<ZN;j++)for(let i=0;i<ZN;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;I[t++]=a;I[t++]=c;I[t++]=b;I[t++]=b;I[t++]=c;I[t++]=d;}
 zemin=dunya.createCollider(RAP.ColliderDesc.trimesh(P,I).setFriction(0.6));zM=[x,y];KAT=k0;}

function birak(){if(arac){dunya.removeVehicleController(arac);arac=null;}if(govde){dunya.removeRigidBody(govde);govde=null;}
 if(tek)for(const t of tek)t.pv.position.y=t.y;aktif=null;tek=null;}

// gövdenin yukarı vektörünü koruyup yönü oyunun açısına çevir (yatay dönüşün sahibi carPhys)
function yonlu(a,up,out){f.set(Math.cos(a),0,Math.sin(a));f.addScaledVector(up,-up.dot(f)).normalize();z.crossVectors(f,up);
 mx.makeBasis(f,up,z);return out.setFromRotationMatrix(mx);}

function kur(c,o){birak();const ud=o.userData;tek=ud.tekerler;aktif=c;HX=Math.max(...tek.map(t=>Math.abs(t.x)));HZ=Math.max(...tek.map(t=>Math.abs(t.z)));
 const yuk=9.81/(4*K); // dinlenmede yayın çökmesi (yük dört tekerleğe eşit)
 slopeSet(o,c.x,c.y,c.a,Math.max(1.4,c.L*0.8),c.Wd/2);
 const bd=RAP.RigidBodyDesc.dynamic().setTranslation(c.x,o.position.y+0.02,c.y).setRotation({x:o.quaternion.x,y:o.quaternion.y,z:o.quaternion.z,w:o.quaternion.w})
  .setLinearDamping(0.05).setAngularDamping(0.8).setCanSleep(false);
 govde=dunya.createRigidBody(bd);
 const yuk2=c.L>8?9000:c.L>5.5?2600:1300; // kütle: otobüs, uzun araç, binek
 dunya.createCollider(RAP.ColliderDesc.cuboid(c.L*0.45,0.28,c.Wd*0.42).setTranslation(0,0.78,0).setMass(yuk2).setFriction(0).setRestitution(0).setCollisionGroups(0x00020000),govde); // zeminle çarpışmaz: dik zemin üçgenine (köprü kenarı) çarpıp fırlamasın, yere yalnız tekerlek ışınları değer
 arac=dunya.createVehicleController(govde);
 for(const t of tek){arac.addWheel({x:t.x,y:t.y+YOL-yuk,z:t.z},{x:0,y:-1,z:0},{x:0,y:0,z:1},YOL,t.R);const i=arac.numWheels()-1;
  arac.setWheelSuspensionStiffness(i,K);arac.setWheelSuspensionCompression(i,SIK);arac.setWheelSuspensionRelaxation(i,GEV);
  arac.setWheelMaxSuspensionTravel(i,GEZ);arac.setWheelMaxSuspensionForce(i,1e6);arac.setWheelFrictionSlip(i,0);arac.setWheelSideFrictionStiffness(i,0);}
 onceki={x:c.x,y:c.y,a:c.a};fwOnce=c.fw||0;biriken=0;}

function adim(c,k,n,h){const t=govde.translation(),r=govde.rotation(),v=govde.linvel(),av=govde.angvel();
 const s=(k+1)/n,x=onceki.x+(c.x-onceki.x)*s,y=onceki.y+(c.y-onceki.y)*s;let da=c.a-onceki.a;da=Math.atan2(Math.sin(da),Math.cos(da));const a=onceki.a+da*s;
 // yatay konum ve hız oyunundan; düşey konum, hız ve eğim fizikten
 q.set(r.x,r.y,r.z,r.w);u.set(0,1,0).applyQuaternion(q);yonlu(a,u,q);
 // Düşey hız zemine göre sınırlı. Zemin 16 m'lik ızgaradan doğrusal geçtiği için tepede eğim birden değişir: 200 km/s'te aracı
 // metrelerce fırlatırdı. Zeminin bu hızdaki düşey hızına (eğim · yatay hız) göre en çok +2 m/s yukarı (küçük bir sıçrama),
 // −8 m/s aşağı. Gövde zemine çarpışmadığından sert inişte zeminin altına batmasın diye 0,12 m'de tampon (bump stop) var.
 const h0=hAt(x,y),gv=((hAt(x+1,y)-hAt(x-1,y))*c.vx+(hAt(x,y+1)-hAt(x,y-1))*c.vy)/2;let ty=t.y,vy=v.y;
 if(ty-h0<1.5)vy=clamp(vy,gv-8,gv+2);if(ty<h0-0.12){ty=h0-0.12;vy=Math.max(vy,gv);}
 govde.setTranslation({x,y:ty,z:y},false);govde.setRotation({x:q.x,y:q.y,z:q.z,w:q.w},false);govde.setLinvel({x:c.vx,y:vy,z:c.vy},false);
 w.set(av.x,av.y,av.z);w.addScaledVector(u,-u.dot(w)-(c.yr||0));govde.setAngvel({x:w.x,y:w.y,z:w.z},true);
 // eylemsizlik: zeminden ağırlık merkezine (0,78 m) uzanan kolla τ = −h·m·(u × a).
 // Oyunun dönüşü gerçekte olamayacak kadar keskin (95 km/s'te ~38 m/s² yanal ivme); o ivmeyle gövde içteki tekerlekleri kaldırıp
 // devrilir (ağırlık merkezi 0,78 m, iz yarısı ~0,75 m: ~9 m/s²'de teker kalkar). Yanal ivme %35'e ölçeklenip 4 m/s²'de kesilir
 // (en çok ~3° yatış), fren/gaz −6…4 m/s². Çarpışmada hız bir karede birden düşer: o ivme gövdeye verilmez (yalnız sınırlı bir sarsıntı).
 const fw=c.fw||0,dv=fw-fwOnce,al=Math.abs(dv)>4?clamp(dv,-1,1)*3:clamp(dv/(h*n),-6,4),at=clamp(fw*(c.yr||0)*0.35,-3.5,3.5);fwOnce+=dv/n;
 f.set(Math.cos(a),0,Math.sin(a));z.set(-Math.sin(a),0,Math.cos(a));w.copy(f).multiplyScalar(al).addScaledVector(z,at);
 const m=govde.mass(),tq=u.clone().cross(w).multiplyScalar(-0.78*m*h*(S.tork??1));govde.applyTorqueImpulse({x:tq.x,y:tq.y,z:tq.z},true);
 for(let i=0;i<tek.length;i++)arac.setWheelSteering(i,tek[i].x>0?-(c.steer||0)*0.45:0);
 arac.updateVehicle(h);dunya.step();sinir(x,y,a);}

HOOK.sync3.push(()=>{const c=player.car;
 if(!c||!TOPO3||c.m.type==='moto'||c.wreck||c.devrik){if(aktif)birak();sonT=null;return;}   // devrik araç: gövdeyi sync3 çevirir (surus.js devrilme)
 if(S.durum==='bekliyor'){yukle();return;}if(S.durum!=='hazir')return;
 const o=R3.dyn.get(c);if(!o||!o.userData.tekerler||o.userData.tekerler.length<4){if(aktif)birak();return;}
 if(aktif!==c||o.userData.tekerler!==tek)kur(c,o);
 const dt=sonT==null?0:Math.min(0.1,Math.max(0,T-sonT));sonT=T;
 // ışınlanma (araç değişti, kurtarma, yeniden doğma) ya da zeminden 4 m kopma: gövdeyi yeniden yerleştir (sürüşte olmaz)
 {const r=govde.rotation();q.set(r.x,r.y,r.z,r.w);u.set(0,1,0).applyQuaternion(q);
  const neden=Math.hypot(c.x-onceki.x,c.y-onceki.y)>12?'isin':Math.abs(govde.translation().y-hAt(c.x,c.y))>4?'kopma':null;
  if(neden){S.sifir[neden]=(S.sifir[neden]||0)+1;kur(c,o);}}
 if(!zM||Math.hypot(c.x-zM[0],c.y-zM[1])>18||zK!==(c.kat|0))zeminKur(c.x,c.y);
 biriken+=dt;let n=Math.min(4,Math.floor(biriken/ADIM));biriken-=n*ADIM;if(n===4)biriken=0;
 for(let k=0;k<n;k++)adim(c,k,n,ADIM);
 if(n)onceki={x:c.x,y:c.y,a:c.a};
 // görünüm: yatayda oyunun konumu, düşeyde ve eğimde fizik
 const t=govde.translation(),r=govde.rotation();q.set(r.x,r.y,r.z,r.w);u.set(0,1,0).applyQuaternion(q);
 o.position.set(c.x,t.y,c.y);yonlu(c.a,u,o.quaternion);
 for(let i=0;i<tek.length;i++){const L=arac.wheelSuspensionLength(i),tt=tek[i];if(L!=null)tt.pv.position.y=tt.y+YOL-9.81/(4*K)-L;}
 S.son={y:t.y,zemin:hAt(c.x,c.y),yay:tek.map((_,i)=>+(arac.wheelSuspensionLength(i)||0).toFixed(3)),temas:tek.map((_,i)=>arac.wheelIsInContact(i))};});
})();
