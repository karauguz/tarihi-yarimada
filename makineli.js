// Helikopterin sabit ağır makinelisi. Pilot koltuğundayken sol tık ya da F basılı tuttukça burnun iki yanındaki namlular sırayla
// ateş eder (dakikada ≈700 atım, cephane sınırsız). Namlular gövdeye sabittir: nişanı helikopteri çevirerek ve burnu indirerek alırsın
// (ileri uçarken burun eğilir, atışlar önündeki yere iner). Ekrandaki halka mermilerin gideceği yeri gösterir.
// Mermi yayayı tek atışta, askeri iki atışta düşürür; arabayı birkaç saniyede tutuşturup patlatır; helikopteri ≈1 sn'de düşürür.
// Ateş eden helikopter suç sayılır (aranma).
(()=>{
const M={ates:false,cool:0,sira:0,flas:0,sucT:0,nisan:null,yer:null,ipucu:false};
const U=()=>ULASIM.U;
const pilot=()=>{const h=window.ULASIM&&ULASIM.U&&ULASIM.U.arac;return h&&h.tur==='heli'&&!h.dusuyor&&!h.batiyor&&!h.olu&&h.rot>0.6?h:null;};
const _v=new THREE.Vector3(),_d=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler();
// namlu ucu ve atış yönü (helikopterin yerel ekseninde: burun +x, sağ-sol z); boresight 3° aşağı
function namlu(h,yan){_e.set(h.yat||0,-h.a,h.egim||0,'YXZ');_q.setFromEuler(_e);
 const p=_v.set(2.45,0.78,yan*0.98).applyQuaternion(_q).add({x:h.x,y:h.z,z:h.y});const d=_d.set(Math.cos(0.052),-Math.sin(0.052),0).applyQuaternion(_q);
 return{x:p.x,y:p.z,z:p.y,dx:d.x,dy:d.z,dz:d.y};}
// ışın: yer, bina, ağaç; yaya, araba, helikopter
function isin(o,h){let t=280;
 for(let s=1;s<280;s+=s<60?0.8:1.6){const x=o.x+o.dx*s,y=o.y+o.dy*s,z=o.z+o.dz*s;if(x<1||y<1||x>WX-1||y>WY-1){t=s;break;}if(z<=ULASIM.zemin(x,y)){t=s;break;}}
 let ped=null,car=null,heli=null;
 // yaya: ayaktan başa dikey gövde (yarıçap 0,5 m); ışının bu yükseklik aralığındaki kısmına en yakın yatay uzaklık
 const h2=o.dx*o.dx+o.dy*o.dy;
 for(const p of peds){if(p.olu||Math.abs(p.x-o.x)>t+2||Math.abs(p.y-o.y)>t+2)continue;const g=hAt(p.x,p.y),top=g+(p.down>0?0.5:1.8),cx=p.x-o.x,cy=p.y-o.y;
  let ua=0.5,ub=t;if(Math.abs(o.dz)>1e-4){const u1=(top-o.z)/o.dz,u2=(g-o.z)/o.dz;ua=Math.max(ua,Math.min(u1,u2));ub=Math.min(ub,Math.max(u1,u2));}else if(o.z<g||o.z>top)continue;
  if(ua>ub||h2<1e-6)continue;const u=clamp((cx*o.dx+cy*o.dy)/h2,ua,ub);if(Math.hypot(cx-o.dx*u,cy-o.dy*u)<0.5){t=u;ped=p;}}
 for(const c of cars){if(c.wreck&&c.hp<=0&&c.burn>99)continue;if(Math.abs(c.x-o.x)>t+6||Math.abs(c.y-o.y)>t+6)continue;const g=hAt(c.x,c.y),cx=c.x-o.x,cy=c.y-o.y,cz=g+0.8-o.z,u=cx*o.dx+cy*o.dy+cz*o.dz;
  if(u<0.5||u>t+3)continue;for(const k of[-1.2,-0.5,0,0.5,1.2]){const uu=u+k;if(uu<0.5||uu>t)continue;const x=o.x+o.dx*uu-c.x,y=o.y+o.dy*uu-c.y,z=o.z+o.dz*uu-g;
   const ca=Math.cos(c.a),sa=Math.sin(c.a),lx=x*ca+y*sa,ly=-x*sa+y*ca;if(Math.abs(lx)<c.L/2&&Math.abs(ly)<c.Wd/2&&z>0&&z<1.7){t=uu;car=c;ped=null;break;}}}
 for(const q of U().heli){if(q===h||q.olu||q.batiyor)continue;const cx=q.x-o.x,cy=q.y-o.y,cz=q.z+1.4-o.z,u=cx*o.dx+cy*o.dy+cz*o.dz;if(u<1||u>t)continue;
  const px=cx-o.dx*u,py=cy-o.dy*u,pz=cz-o.dz*u;if(px*px+py*py+pz*pz<2.6*2.6){t=u;heli=q;ped=null;car=null;}}
 return{t,ped,car,heli,x:o.x+o.dx*t,y:o.y+o.dy*t,z:o.z+o.dz*t};}
function atis(h){M.sira^=1;const yan=M.sira?1:-1,o=namlu(h,yan);
 // namlular nişan noktasında kesişir (merkez ışının değdiği yer); yakın hedefte de iki namlu aynı yere vurur
 const m=M.yer||isin(namlu(h,0),h);if(m&&m.t<279){const dx=m.x-o.x,dy=m.y-o.y,dz=m.z-o.z,L=Math.hypot(dx,dy,dz);if(L>1){o.dx=dx/L;o.dy=dy/L;o.dz=dz/L;}}
 const r=isin(o,h);
 SILAH.IZ.push({x0:o.x,z0:o.z,y0:o.y,x1:r.x,z1:r.z,y1:r.y,t:0.06});M.flas=0.045;M.flYan=yan;
 noise(0.07,0.3);tone([62,44],0.07,'square',0.05);shake=Math.max(shake,0.12);
 const a=Math.atan2(o.dy,o.dx);
 if(r.ped)SILAH.vur(r.ped,r.ped.asker?80:95,'oyuncu',a);
 else if(r.car){SILAH.kivilcim(r.x,r.y,r.z);SILAH.aracHasar(r.car,11);if(r.car.ai)r.car.ai.v=0;}
 else if(r.heli){SILAH.kivilcim(r.x,r.y,r.z);if(window.ASKER)ASKER.heliHasar(r.heli,10,'oyuncu');}
 else if(r.t<279){SILAH.kivilcim(r.x,r.y,r.z+0.05);if(Math.random()<0.45)emit(r.x,r.y,r.z+0.2,'smoke');
  for(const p of peds)if(!p.olu&&!p.cop&&!(p.down>0)&&Math.abs(p.x-r.x)<14&&Math.abs(p.y-r.y)<14){if(p.cocuk)p.flee=6;else p.flee=Math.max(p.flee||0,6);}}
 if(M.sucT<=0){M.sucT=20;crime(2,'Helikopterden ağır makineliyle ateş açtın!',true);}}

HOOK.tick.push(dt=>{M.cool-=dt;M.flas-=dt;M.sucT-=dt;const h=pilot();
 if(!h){M.ates=false;M.yer=null;return;}
 if(!M.ipucu){M.ipucu=true;setTimeout(()=>toast(isTouch?'🔫 Helikopterde ağır makineli var: ATEŞ düğmesi. Nişan için helikopteri çevir, ileri uçup burnu indir.':'🔫 Helikopterde ağır makineli var: sol tık ya da F basılı tut. Nişan için helikopteri çevir, ileri uçup burnu indir.'),2600);}
 if((M.ates||keys.KeyF)&&MODE==='world'){while(M.cool<=0){atis(h);M.cool+=0.085;}}else M.cool=Math.max(M.cool,0);
 // nişan noktası: ışının değdiği yer (ekrandaki halka)
 const o=namlu(h,0),r=isin(o,h);M.yer=r;});

// helikopterdeyken F kavga başlatmasın
const eskiKavga=window.tryFight;window.tryFight=function(){if(window.ULASIM&&ULASIM.U&&ULASIM.U.arac)return;return eskiKavga.apply(this,arguments);};
// fare: sol tık basılı tutulduğu sürece ateş (imleç kilidi istenmişse ilk tık kilitler)
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0||!pilot()||e.target!==cv)return;if(window.FARE&&FARE.uygun()&&!FARE.kilit())return;M.ates=true;});
addEventListener('pointerup',e=>{if(e.button===0&&e.pointerType!=='touch')M.ates=false;});
addEventListener('blur',()=>{M.ates=false;});

// ---------------------------------------------------------------- 3D: namlular, ağız alevi, nişan halkası
const _w=new THREE.Vector3();
HOOK.sync3.push(sc=>{
 for(const h of U().heli){const o=h.o;if(!o||o.userData.mg)continue;const G=R3.G,metal=new THREE.MeshPhongMaterial({color:0x2b2d30,shininess:50,specular:0x333333});
  const fl=new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.95,depthWrite:false});const flas=[];
  for(const s of[1,-1]){const kut=new THREE.Mesh(G.box,metal);kut.scale.set(0.95,0.26,0.24);kut.position.set(1.55,0.8,s*0.98);kut.castShadow=true;o.add(kut);
   const nm=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.05,1.1,8).rotateZ(Math.PI/2),metal);nm.position.set(2.0,0.78,s*0.98);o.add(nm);
   const ag=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.22,8).rotateZ(Math.PI/2),metal);ag.position.set(2.45,0.78,s*0.98);o.add(ag);
   const kol=new THREE.Mesh(G.box,metal);kol.scale.set(0.4,0.32,0.08);kol.position.set(1.45,0.98,s*0.86);o.add(kol);
   const f=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.7,7).rotateZ(-Math.PI/2),fl);f.position.set(2.9,0.78,s*0.98);f.visible=false;o.add(f);flas.push(f);}
  o.userData.mg=flas;}
 const h=pilot();
 for(const q of U().heli)if(q.o&&q.o.userData.mg){const f=q.o.userData.mg;const on=q===h&&M.flas>0;f[0].visible=on&&M.flYan===1;f[1].visible=on&&M.flYan===-1;if(on){const k=0.8+Math.random()*0.5;for(const x of f)x.scale.set(k,k,k);}}
 const el=M.nisan||(M.nisan=(()=>{const d=document.createElement('div');d.id='mgNisan';d.setAttribute('aria-hidden','true');document.body.appendChild(d);
  const css=document.createElement('style');css.textContent=`#mgNisan{position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid rgba(255,214,74,.92);border-radius:50%;pointer-events:none;z-index:6;display:none;box-shadow:0 0 0 1px rgba(0,0,0,.45),inset 0 0 0 1px rgba(0,0,0,.35)}
#mgNisan::before,#mgNisan::after{content:'';position:absolute;background:rgba(255,214,74,.92);box-shadow:0 0 0 1px rgba(0,0,0,.35)}#mgNisan::before{left:15px;top:-9px;width:2px;height:50px}#mgNisan::after{top:15px;left:-9px;height:2px;width:50px}
#mgNisan.vur{border-color:#ff5a4a}#mgNisan.vur::before,#mgNisan.vur::after{background:#ff5a4a}
body.touch.helide #tbMG{display:flex}#tbMG{display:none;right:calc(268px + env(safe-area-inset-right,0px));bottom:calc(58px + env(safe-area-inset-bottom,0px));width:64px;height:64px;font-size:12px}#tbMG.on{background:#ff5a4a;color:#111}`;
  document.head.appendChild(css);return d;})());
 if(!h||!M.yer||state.view!=='3d'){el.style.display='none';return;}
 _w.set(M.yer.x,M.yer.z,M.yer.y).project(R3.camera);if(_w.z>1){el.style.display='none';return;}
 const rc=cv.getBoundingClientRect();el.style.display='block';el.style.transform=`translate(${rc.left+(_w.x+1)/2*rc.width}px,${rc.top+(1-_w.y)/2*rc.height}px)`;
 el.classList.toggle('vur',!!(M.yer.ped||M.yer.car||M.yer.heli));});

// dokunmatik: ATEŞ düğmesi (helikopterdeyken)
{const d=document.createElement('div');d.className='tb';d.id='tbMG';d.textContent='ATEŞ';d.setAttribute('role','button');d.setAttribute('aria-label','Makineliyle ateş');document.body.appendChild(d);
 d.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();M.ates=true;d.classList.add('on');try{d.setPointerCapture(e.pointerId);}catch(_){}});
 const bit=()=>{M.ates=false;d.classList.remove('on');};d.addEventListener('pointerup',bit);d.addEventListener('pointercancel',bit);}

window.MAKINELI={M,namlu,isin};
})();
