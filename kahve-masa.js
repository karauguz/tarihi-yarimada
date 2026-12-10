'use strict';
// =============================================================== kahvehane masaları: 2D çizim ve dokunma (tavla, batak, 101 okey)
// Her oyun için bir çizer: ciz(g, w, h, v, S, t) tuvali çizer, tik(x, y, v, S, tip) tıklamayı hamleye çevirir,
// olay(o, v, S, t) yeni olaylarda animasyon ve ses kurar, butonlar(v, S) alt çubuktaki düğmeleri, katman(v, S) ihale gibi
// açılır panelleri verir. v: koltuğun gördüğü durum (kahve-kural.js gorunum), S: masanın istemci durumu (seçim, animasyon,
// okey ıstakası). Görseller assets/kahve/ altında; yüklenmeden önce düz renkle çizilir.
(()=>{
const K=window.KAHVE_KURAL;if(!K)return;
const TAU=Math.PI*2,INK='#0d0e12',SEDEF='#efe6d2',BORDO='#7d1a1a',TAKSI='#ffc61a',AK='#f5f1e8';
const IMG={};
function resim(ad){if(!IMG[ad]){const i=new Image();i.decoding='async';i.src='assets/kahve/'+ad;IMG[ad]=i;}const i=IMG[ad];return i.complete&&i.naturalWidth?i:null;}
['ceviz.jpg','cuha.jpg','kart-sirt.jpg'].forEach(resim);
function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3),lerp=(a,b,t)=>a+(b-a)*t;
const AZALT=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const sure=ms=>AZALT?1:ms;
function ses(tur){const T=window.tone;if(typeof T!=='function')return;try{
 if(tur==='zar'){for(let i=0;i<4;i++)setTimeout(()=>T([150+Math.random()*90],0.04,'square',0.035),i*55);}
 else if(tur==='pul')T([260,200],0.07,'triangle',0.07);
 else if(tur==='kart')T([1100,700],0.045,'triangle',0.035);
 else if(tur==='tas')T([520,380],0.05,'square',0.03);
 else if(tur==='sira')T([660,990],0.14,'sine',0.05);
 else if(tur==='el')T([523,659,784],0.25,'triangle',0.05);
 else if(tur==='hata')T([220,180],0.12,'sawtooth',0.03);}catch(e){}}
function cuhaZemin(g,w,h){const im=resim('cuha.jpg');g.fillStyle=im?g.createPattern(im,'repeat'):'#145a3a';g.fillRect(0,0,w,h);
 const v=g.createRadialGradient(w/2,h*0.45,Math.min(w,h)*0.2,w/2,h*0.45,Math.max(w,h)*0.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.62)');g.fillStyle=v;g.fillRect(0,0,w,h);}
function nazar(g,x,y,r){const c=[['#16307a',1],[AK,0.66],['#7cc8ff',0.46],[INK,0.24]];for(const[f,k]of c){g.beginPath();g.arc(x,y,r*k,0,TAU);g.fillStyle=f;g.fill();}
 g.beginPath();g.arc(x,y,r,0,TAU);g.lineWidth=1.5;g.strokeStyle=INK;g.stroke();g.beginPath();g.arc(x-r*0.38,y-r*0.42,r*0.16,0,TAU);g.fillStyle='rgba(255,255,255,.75)';g.fill();}
function nabiz(g,x,y,r,t,renk=TAKSI,nokta=true){const k=(t%900)/900;g.save();g.beginPath();g.arc(x,y,r*(0.75+k*0.5),0,TAU);g.strokeStyle=renk;g.globalAlpha=1-k;g.lineWidth=3;g.stroke();
 if(nokta){g.globalAlpha=0.9;g.beginPath();g.arc(x,y,r*0.32,0,TAU);g.fillStyle=renk;g.fill();}g.restore();}
function etiket(g,x,y,yazi,o={}){g.save();g.font=(o.font||'700 13px "Barlow Condensed",sans-serif');g.textAlign='center';g.textBaseline='middle';const w=g.measureText(yazi).width+14;
 rr(g,x-w/2,y-11,w,22,4);g.fillStyle=o.zemin||'rgba(13,14,18,.82)';g.fill();g.fillStyle=o.renk||AK;g.fillText(yazi,x,y+1);g.restore();}
const rel=(k,S)=>(k-(S.ben>=0?S.ben:0)+S.n)%S.n;

// =============================================================== TAVLA
const TVC={
 geo(w,h){const pay=Math.max(58,h*0.1),bw=Math.min(w*0.97,(h-pay*2)*1.55),bh=bw/1.55,x=(w-bw)/2,y=(h-bh)/2;
  const f=bw*0.034,tep=bw*0.072,bar=bw*0.06,ix=x+f,iy=y+f,iw=bw-2*f-tep,ih=bh-2*f,cw=(iw-bar)/12;
  return{x,y,bw,bh,f,tep,bar,ix,iy,iw,ih,cw,ph:ih*0.41,r:Math.min(cw*0.46,ih*0.082),tx:ix+iw,bx:ix+cw*6};},
 kolon(G,p){const alt=p<=12,c=alt?12-p:p-13;return{x:G.ix+c*G.cw+(c>=6?G.bar:0)+G.cw/2,alt};},
 pulYer(G,p,i,n){const k=TVC.kolon(G,p),ar=Math.min(G.r*2,(G.ph+G.r*0.8-G.r*2)/Math.max(1,n-1));return[k.x,k.alt?G.iy+G.ih-G.r-i*ar:G.iy+G.r+i*ar];},
 barYer(G,benim,i){const x=G.bx+G.bar/2,a=Math.min(G.r*1.7,(G.ih*0.42)/5);return[x,benim?G.iy+G.ih/2+G.r*1.4+i*a:G.iy+G.ih/2-G.r*1.4-i*a];},
 tepsiYer(G,benim,i){const sh=Math.min(G.r*0.42,(G.ih*0.46)/15);return[G.tx+G.tep/2,benim?G.iy+G.ih-sh*0.7-i*sh:G.iy+sh*0.7+i*sh,sh];},
 // benim gözümden tahta yeri: k koltuğunun p uzaklığı
 yer(G,v,S,k,p,i,n){const benim=k===(S.ben>=0?S.ben:0);if(p===25)return TVC.barYer(G,benim,i);if(p===0)return TVC.tepsiYer(G,benim,i);return TVC.pulYer(G,benim?p:25-p,i,n);},
 noktaAt(G,x,y){if(x<G.x||x>G.x+G.bw||y<G.y||y>G.y+G.bh)return null;if(x>=G.bx&&x<=G.bx+G.bar)return 25;if(x>=G.tx)return 0;if(x<G.ix)return null;
  let dx=x-G.ix;if(x>G.bx+G.bar)dx-=G.bar;const c=Math.max(0,Math.min(11,Math.floor(dx/G.cw)));return y>G.iy+G.ih/2?12-c:13+c;},
 tahta(g,G){const ce=resim('ceviz.jpg');g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=30;g.shadowOffsetY=12;rr(g,G.x,G.y,G.bw,G.bh,G.f*0.7);g.fillStyle='#3b2216';g.fill();g.restore();
  g.save();rr(g,G.x,G.y,G.bw,G.bh,G.f*0.7);g.clip();if(ce)g.drawImage(ce,G.x,G.y,G.bw,G.bh);
  g.fillStyle='rgba(12,6,3,.5)';g.fillRect(G.ix,G.iy,G.iw,G.ih);g.fillRect(G.tx+G.f*0.25,G.iy,G.tep-G.f*0.5,G.ih);g.restore();
  g.fillStyle=SEDEF;const kak=(x0,y0,x1,y1)=>{const L=Math.hypot(x1-x0,y1-y0),n=Math.max(2,Math.floor(L/(G.f*0.95))),s=G.f*0.2;
   for(let i=0;i<=n;i++){const t=i/n,x=lerp(x0,x1,t),y=lerp(y0,y1,t);g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s,y);g.lineTo(x,y+s);g.lineTo(x-s,y);g.closePath();g.fill();}};
  kak(G.x+G.f*1.5,G.y+G.f/2,G.x+G.bw-G.f*1.5,G.y+G.f/2);kak(G.x+G.f*1.5,G.y+G.bh-G.f/2,G.x+G.bw-G.f*1.5,G.y+G.bh-G.f/2);
  for(let p=1;p<=24;p++){const k=TVC.kolon(G,p),y0=k.alt?G.iy+G.ih:G.iy,y1=k.alt?y0-G.ph:y0+G.ph;
   g.beginPath();g.moveTo(k.x-G.cw/2+1.5,y0);g.lineTo(k.x+G.cw/2-1.5,y0);g.lineTo(k.x,y1);g.closePath();g.fillStyle=p%2?SEDEF:BORDO;g.fill();g.lineWidth=1.6;g.strokeStyle=INK;g.stroke();}
  g.fillStyle='#24130b';g.fillRect(G.bx,G.iy,G.bar,G.ih);g.lineWidth=2;g.strokeStyle=INK;g.strokeRect(G.bx,G.iy,G.bar,G.ih);
  nazar(g,G.bx+G.bar/2,G.iy+G.ih/2,G.bar*0.3);
  g.lineWidth=3;g.strokeStyle=INK;rr(g,G.x,G.y,G.bw,G.bh,G.f*0.7);g.stroke();g.lineWidth=2;g.strokeRect(G.ix,G.iy,G.iw,G.ih);},
 pul(g,x,y,r,renk,o={}){g.save();if(o.alfa!=null)g.globalAlpha=o.alfa;g.beginPath();g.arc(x,y+r*0.12,r,0,TAU);g.fillStyle='rgba(0,0,0,.4)';g.fill();
  g.beginPath();g.arc(x,y,r,0,TAU);const gr=g.createRadialGradient(x-r*0.3,y-r*0.35,r*0.1,x,y,r);
  if(renk===0){gr.addColorStop(0,'#fffaf0');gr.addColorStop(1,'#d4c6a8');}else{gr.addColorStop(0,'#e0442f');gr.addColorStop(1,'#78120c');}
  g.fillStyle=gr;g.fill();g.lineWidth=2;g.strokeStyle=INK;g.stroke();g.beginPath();g.arc(x,y,r*0.6,0,TAU);g.strokeStyle=renk===0?'rgba(110,90,60,.6)':'rgba(255,210,190,.4)';g.lineWidth=1.6;g.stroke();
  if(o.sec){g.beginPath();g.arc(x,y,r+3.5,0,TAU);g.strokeStyle=TAKSI;g.lineWidth=3.5;g.stroke();}g.restore();},
 dilim(g,x,y,w,h,renk){rr(g,x-w/2,y-h/2,w,h,h*0.45);g.fillStyle=renk===0?'#efe3c8':'#a3261a';g.fill();g.lineWidth=1.2;g.strokeStyle=INK;g.stroke();},
 zar(g,x,y,s,d,o={}){g.save();g.translate(x,y);if(o.rot)g.rotate(o.rot);if(o.alfa!=null)g.globalAlpha=o.alfa;rr(g,-s/2,-s/2,s,s,s*0.18);g.fillStyle='#fbf6ea';g.fill();g.lineWidth=2.2;g.strokeStyle=INK;g.stroke();
  const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[d]||[];
  g.fillStyle=d===1?'#c8102e':INK;for(const[a,b]of P){g.beginPath();g.arc(a*s*0.26,b*s*0.26,s*0.085,0,TAU);g.fill();}g.restore();},
 ciz(g,w,h,v,S,t){const G=S.G=TVC.geo(w,h),ben=S.ben>=0?S.ben:0;const g2=g;g2.clearRect(0,0,w,h);
  const zem=g.createLinearGradient(0,0,0,h);zem.addColorStop(0,'#12141c');zem.addColorStop(1,'#07080c');g.fillStyle=zem;g.fillRect(0,0,w,h);
  TVC.tahta(g,G);const A=S.anim&&t-S.anim.t0<S.anim.d?S.anim:null,benimSira=v.sira===S.ben&&v.faz==='oyna'&&!v.bitti,yasal=benimSira?v.yasal||[]:[];
  const kaynak=new Set(yasal.map(m=>m.p));
  for(const k of[0,1]){const b=v.b[k],renk=k;
   for(let p=1;p<=24;p++){let n=b[p];if(A&&A.k===k&&A.h===p)n--;if(n<=0)continue;
    for(let i=0;i<n;i++){const[x,y]=TVC.yer(G,v,S,k,p,i,b[p]);TVC.pul(g,x,y,G.r,renk,{sec:k===S.ben&&S.sec===p&&i===n-1});}
    const[x,y]=TVC.yer(G,v,S,k,p,n-1,b[p]);if(b[p]>5){g.save();g.font='800 '+Math.round(G.r*0.95)+'px "Barlow Condensed",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=renk===0?INK:AK;g.fillText(b[p],x,y+1);g.restore();}
    if(k===S.ben&&kaynak.has(p)&&S.sec!==p){g.beginPath();g.arc(x,y,G.r+2.5,0,TAU);g.strokeStyle='rgba(255,198,26,.6)';g.lineWidth=2.5;g.stroke();}}
   let nb=b[25];if(A&&A.k===k&&A.h===25)nb--;for(let i=0;i<nb;i++){const[x,y]=TVC.yer(G,v,S,k,25,i);TVC.pul(g,x,y,G.r*0.92,renk,{sec:k===S.ben&&S.sec===25&&i===nb-1});
    if(k===S.ben&&kaynak.has(25)&&S.sec!==25&&i===nb-1){g.beginPath();g.arc(x,y,G.r+2,0,TAU);g.strokeStyle='rgba(255,198,26,.7)';g.lineWidth=2.5;g.stroke();}}
   let no=b[0];if(A&&A.k===k&&A.h===0)no--;for(let i=0;i<no;i++){const[x,y,sh]=TVC.yer(G,v,S,k,0,i);TVC.dilim(g,x,y,G.tep*0.66,sh*0.86,renk);}}
  if(S.sec!=null)for(const m of yasal.filter(m=>m.p===S.sec)){const[x,y]=TVC.hedef(G,v,S,m.h);nabiz(g,x,y,G.r,t);}
  if(A){const e=ease((t-A.t0)/A.d),x=lerp(A.a[0],A.b[0],e),y=lerp(A.a[1],A.b[1],e)-Math.sin(e*Math.PI)*G.r*1.3;
   if(A.h===0){const[,, sh]=TVC.tepsiYer(G,true,0);if(e>0.85)TVC.dilim(g,A.b[0],A.b[1],G.tep*0.66,sh*0.86,A.k);else TVC.pul(g,x,y,G.r,A.k);}else TVC.pul(g,x,y,G.r,A.k);}
  TVC.zarlar(g,G,v,S,t);},
 hedef(G,v,S,h){const ben=S.ben>=0?S.ben:0,b=v.b[ben];if(h===0)return TVC.tepsiYer(G,true,b[0]);return TVC.pulYer(G,h,b[h],b[h]+1);},
 zarlar(g,G,v,S,t){if(!v.zar||v.zar.length<2||v.faz!=='oyna'&&!(S.zarAnim&&t-S.zarAnim.t0<700))return;
  const sag=rel(v.sira,S)===0,cx=sag?G.bx+G.bar+G.cw*3:G.ix+G.cw*3,cy=G.iy+G.ih/2,s=Math.min(G.cw*0.9,G.ih*0.11),anim=S.zarAnim&&t-S.zarAnim.t0<sure(520);
  const cift=v.zar[0]===v.zar[1],kalan=v.kalan||[],kul=[...v.zar].map(()=>false);
  if(!cift){const k=kalan.slice();v.zar.forEach((d,i)=>{const j=k.indexOf(d);if(j>=0)k.splice(j,1);else kul[i]=true;});}
  v.zar.forEach((d,i)=>{const x=cx+(i?s*0.7:-s*0.7),y=cy+(i?s*0.12:-s*0.12);
   if(anim){const r=Math.floor((t/60+i*3))%6+1;TVC.zar(g,x+Math.sin(t/37+i)*s*0.2,y+Math.cos(t/41+i)*s*0.2,s,r,{rot:Math.sin(t/50+i)*0.6});}
   else TVC.zar(g,x,y,s,d,{rot:i?0.12:-0.08,alfa:kul[i]?0.35:1});});
  if(cift&&!anim&&v.faz==='oyna')etiket(g,cx,cy+s*1.05,'×'+kalan.length+' hamle',{font:'800 13px "Barlow Condensed",sans-serif',renk:TAKSI});},
 tik(x,y,v,S,tip){const G=S.G;if(!G||v.bitti||v.sira!==S.ben||v.faz!=='oyna')return null;const yasal=v.yasal||[];
  if(S.sec!=null)for(const m of yasal.filter(m=>m.p===S.sec)){const[hx,hy]=TVC.hedef(G,v,S,m.h),p=TVC.noktaAt(G,x,y);
   if(Math.hypot(x-hx,y-hy)<G.r*1.5||p===m.h){S.sec=null;return{t:'oyna',p:m.p,d:m.d};}}
  const p=TVC.noktaAt(G,x,y);
  if(p!=null&&yasal.some(m=>m.p===p)){if(tip==='cift'){const m=yasal.filter(m=>m.p===p).sort((a,b)=>b.d-a.d)[0];S.sec=null;return{t:'oyna',p:m.p,d:m.d};}S.sec=S.sec===p?null:p;return'ciz';}
  S.sec=null;return'ciz';},
 olay(o,v,S,t){if(o.t==='zar'){S.zarAnim={t0:t};ses('zar');}
  else if(o.t==='pul'&&S.G){const G=S.G,b=v.b[o.k];const a=TVC.yer(G,v,S,o.k,o.p,o.p===25||o.p===0?b[o.p]:b[o.p],b[o.p]+1),
   hb=o.h===0?TVC.yer(G,v,S,o.k,0,b[0]-1):TVC.yer(G,v,S,o.k,o.h,b[o.h]-1,b[o.h]);S.anim={k:o.k,p:o.p,h:o.h,a,b:hb,t0:t,d:sure(300)};setTimeout(()=>ses('pul'),AZALT?0:260);}
  else if(o.t==='acilis'){S.zarAnim={t0:t};ses('zar');}},
 butonlar(v,S){if(v.bitti||v.sira!==S.ben)return[];if(v.faz==='zar')return[{ad:'ZAR AT',h:{t:'zar'},birincil:true,tus:'Space'}];
  return v.geriVar?[{ad:'GERİ AL',h:{t:'geri'},tus:'KeyZ'}]:[];},
 ipucu(v,S){if(v.bitti)return'';if(v.sira!==S.ben)return S.ben>=0?'Rakip oynuyor…':'';if(v.faz==='zar')return'Zar at.';
  return S.sec!=null?'Sarı halkaya dokun ya da pulu bırak. Çift tık: büyük zarla oynar.':'Oynayacağın pulu seç.';},
 oturak(v,k){return v.puan[k]+' / '+v.hedef+' sayı';},
 baslik:v=>'TAVLA · '+v.el+'. el · '+v.hedef+' sayıya'
};

// =============================================================== BATAK
const SY={M:'♠',K:'♥',S:'♣',R:'♦'},DEG={14:'A',13:'P',12:'K',11:'V'},kirmizi=r=>r==='K'||r==='R';
function kart(g,x,y,w,h,c,o={}){g.save();if(o.alfa!=null)g.globalAlpha=o.alfa;if(o.rot){g.translate(x+w/2,y+h/2);g.rotate(o.rot);x=-w/2;y=-h/2;}
 g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=6;g.shadowOffsetY=2;rr(g,x,y,w,h,w*0.09);g.fillStyle='#f7f1e3';g.fill();g.restore();
 rr(g,x,y,w,h,w*0.09);g.lineWidth=Math.max(1.4,w*0.022);g.strokeStyle=INK;g.stroke();
 const r=c[0],d=+c.slice(1),renk=kirmizi(r)?'#c8102e':'#14161c',ad=DEG[d]||String(d);g.fillStyle=renk;g.textAlign='center';g.textBaseline='middle';
 const kose=(cx,cy)=>{g.font='800 '+Math.round(w*0.27)+'px "Barlow Condensed",sans-serif';g.fillText(ad,cx,cy);g.font=Math.round(w*0.2)+'px "Segoe UI Symbol",serif';g.fillText(SY[r],cx,cy+w*0.24);};
 kose(x+w*0.16,y+w*0.18);g.save();g.translate(x+w*0.84,y+h-w*0.18);g.rotate(Math.PI);kose(0,0);g.restore();
 if(d>=11&&d<=13){rr(g,x+w*0.27,y+h*0.2,w*0.46,h*0.6,w*0.06);g.fillStyle=kirmizi(r)?'rgba(200,16,46,.1)':'rgba(31,79,224,.1)';g.fill();g.lineWidth=1.4;g.strokeStyle=renk;g.stroke();
  g.fillStyle=renk;g.font=Math.round(w*0.34)+'px Bungee,sans-serif';g.fillText(ad,x+w/2,y+h*0.43);g.font=Math.round(w*0.26)+'px "Segoe UI Symbol",serif';g.fillText(SY[r],x+w/2,y+h*0.64);}
 else{g.font=Math.round(w*(d===14?0.66:0.46))+'px "Segoe UI Symbol",serif';g.fillText(SY[r],x+w/2,y+h*0.53);}
 if(o.dim){rr(g,x,y,w,h,w*0.09);g.fillStyle='rgba(13,14,18,.5)';g.fill();}
 if(o.sec){rr(g,x-2.5,y-2.5,w+5,h+5,w*0.11);g.strokeStyle=TAKSI;g.lineWidth=3.5;g.stroke();}
 g.restore();}
function arka(g,x,y,w,h,rot){g.save();g.translate(x+w/2,y+h/2);if(rot)g.rotate(rot);const im=resim('kart-sirt.jpg');rr(g,-w/2,-h/2,w,h,w*0.09);
 if(im){g.save();g.clip();g.drawImage(im,-w/2,-h/2,w,h);g.restore();}else{g.fillStyle='#a3161c';g.fill();}rr(g,-w/2,-h/2,w,h,w*0.09);g.lineWidth=1.5;g.strokeStyle=INK;g.stroke();g.restore();}
const BTC={
 // dik telefonda el iki sıra: kartlar büyük kalır, üst sıranın köşeleri görünür
 dik:(w,h)=>w<560&&h>w*1.25,
 olcu(w,h){const kh=BTC.dik(w,h)?Math.min(h*0.14,(w*0.94)/4.72*1.45,150):Math.min(h*0.21,(w*0.92)/9*1.45,150),kw=kh/1.45;return{kw,kh};},
 elDuzen(w,h,n,kw,kh){const max=w*0.94,taban=h-kh-Math.max(10,h*0.025),iki=BTC.dik(w,h)&&n>7,m1=iki?Math.ceil(n/2):n;
  return i=>{const r=i<m1?0:1,j=r?i-m1:i,mr=r?n-m1:m1,ara=mr>1?Math.min(kw*0.7,(max-kw)/(mr-1)):0,x0=(w-(ara*(mr-1)+kw))/2,y=taban-(iki&&r===0?kh*0.42:0);
   return{x:x0+j*ara,y:y+Math.pow((j-(mr-1)/2)/Math.max(1,mr/2),2)*kh*0.07,rot:mr>1?((j-(mr-1)/2)/mr)*0.1:0,ara,son:j===mr-1};};},
 yerKonum(w,h,r,kw,kh){const cx=w/2-kw/2,cy=h*0.43-kh/2,d=[[0,kh*0.42],[kw*0.95,0],[0,-kh*0.42],[-kw*0.95,0]][r];return[cx+d[0],cy+d[1]];},
 koltukKonum(w,h,r,kw,kh){return[[w/2-kw/2,h+kh],[w+kw,h*0.43-kh/2],[w/2-kw/2,-kh*1.2],[-kw*2,h*0.43-kh/2]][r];},
 ciz(g,w,h,v,S,t){cuhaZemin(g,w,h);const{kw,kh}=BTC.olcu(w,h);S.kw=kw;S.kh=kh;const ben=S.ben>=0?S.ben:0;
  // rakip elleri: sırtlar
  for(let k=0;k<4;k++){const r=rel(k,S);if(r===0&&S.ben>=0)continue;const n=v.sayi[k];if(!n)continue;const sw=kw*0.62,sh=kh*0.62,ara=Math.min(sw*0.28,(h*0.42)/Math.max(1,n));
   for(let i=0;i<n;i++){if(r===2){const top=ara*(n-1);arka(g,w/2-top/2+i*ara-sw/2,-sh*0.42,sw,sh,0);}
    else if(r===1){const top=ara*(n-1);arka(g,w-sw*0.62,h*0.4-top/2+i*ara-sh/2,sw,sh,Math.PI/2);}
    else if(r===3){const top=ara*(n-1);arka(g,-sw*0.38,h*0.4-top/2+i*ara-sh/2,sw,sh,Math.PI/2);}
    else{const top=ara*(n-1);arka(g,w/2-top/2+i*ara-sw/2,h-sh*0.6,sw,sh,0);}}}
  // yerdeki kartlar ve el toplama animasyonu
  const U=S.ucan&&t-S.ucan.t0<S.ucan.d?S.ucan:null;
  const sp=S.supur;if(sp){const dt=t-sp.t0,bek=sure(950),git=sure(380);
   if(dt<bek+git){const e=ease((dt-bek)/git);for(let i=0;i<sp.yer.length;i++){const y=sp.yer[i],r=rel(y.k,S),[x0,y0]=BTC.yerKonum(w,h,r,kw,kh),[x1,y1]=BTC.koltukKonum(w,h,rel(sp.k,S),kw,kh);
     kart(g,lerp(x0,x1,dt>bek?e:0),lerp(y0,y1,dt>bek?e:0),kw,kh,y.c,{rot:(r-1.5)*0.05,alfa:dt>bek?1-e*0.6:1,sec:dt<bek&&y.k===sp.k&&i===sp.yer.findIndex(q=>q.k===sp.k)});}}
   else S.supur=null;}
  for(const y of v.yer){if(U&&U.c===y.c)continue;const r=rel(y.k,S),[x,yy]=BTC.yerKonum(w,h,r,kw,kh);kart(g,x,yy,kw,kh,y.c,{rot:(r-1.5)*0.05});}
  if(U){const e=ease((t-U.t0)/U.d);kart(g,lerp(U.a[0],U.b[0],e),lerp(U.a[1],U.b[1],e),kw,kh,U.c,{rot:(1-e)*0.5});}
  // koz rozeti
  if(v.koz){const x=w-58,y=104;g.save();rr(g,x-40,y-34,80,72,8);g.fillStyle='rgba(13,14,18,.8)';g.fill();g.lineWidth=2;g.strokeStyle=TAKSI;g.stroke();
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=kirmizi(v.koz)?'#ff5a5a':AK;g.font='34px "Segoe UI Symbol",serif';g.fillText(SY[v.koz],x,y-6);
   g.fillStyle=TAKSI;g.font='12px Bungee,sans-serif';g.fillText('KOZ',x,y+24);g.restore();
   if(!v.kozKirik)etiket(g,x,y+50,'kırılmadı',{font:'600 12px "Barlow Condensed",sans-serif',renk:'#a9adb8'});}
  // elim
  if(v.elim){const n=v.elim.length,D=BTC.elDuzen(w,h,n,kw,kh),benimSira=v.sira===S.ben&&v.faz==='oyun'&&!v.bitti,gec=new Set(v.gecerli||[]);S.elD=D;S.elN=n;S.elUst=h-D(0).y+kh*0.16;
   for(let i=0;i<n;i++){const c=v.elim[i],p=D(i),ust=(S.hover===i&&benimSira&&gec.has(c))||S.sec===c?kh*0.14:0;
    kart(g,p.x,p.y-ust,kw,kh,c,{rot:p.rot,dim:benimSira&&!gec.has(c),sec:S.sec===c});}}},
 kartAt(x,y,v,S){if(!v.elim||!S.elD)return-1;const n=v.elim.length;for(let i=n-1;i>=0;i--){const p=S.elD(i),gen=p.son?S.kw:p.ara;if(x>=p.x&&x<=p.x+gen&&y>=p.y-S.kh*0.16&&y<=p.y+S.kh)return i;}return-1;},
 tik(x,y,v,S,tip){if(v.bitti||v.sira!==S.ben||v.faz!=='oyun')return null;const i=BTC.kartAt(x,y,v,S);if(i<0){S.sec=null;return'ciz';}
  const c=v.elim[i];if(!(v.gecerli||[]).includes(c)){ses('hata');return{uyari:BTC.neden(v,S,c)};}
  if(tip==='dokun'&&S.sec!==c){S.sec=c;return'ciz';}S.sec=null;return{t:'kart',c};},
 neden(v,S,c){const yer=v.yer;if(!yer.length)return'Koz kırılmadan kozla açamazsın.';const L=yer[0].c[0];
  if(v.elim.some(x=>x[0]===L))return c[0]===L?'Yerdeki kartı geçmek zorundasın.':K.RENK_AD[L]+' varken başka renk atılmaz.';
  return c[0]===v.koz?'Yerdeki kozun üstüne çıkmak zorundasın.':K.RENK_AD[L]+' yoksa koz çakmak zorundasın.';},
 hover(x,y,v,S){const i=BTC.kartAt(x,y,v,S);if(i!==S.hover){S.hover=i;return true;}return false;},
 olay(o,v,S,t,w,h){const kw=S.kw||60,kh=S.kh||87;
  if(o.t==='kart'){const r=rel(o.k,S);S.ucan={c:o.c,a:BTC.koltukKonum(w,h,r,kw,kh),b:BTC.yerKonum(w,h,r,kw,kh),t0:t,d:sure(260)};if(r===0&&S.ben>=0)S.ucan.a=[w/2-kw/2,h-kh];ses('kart');}
  else if(o.t==='el_aldi'){S.supur={yer:o.yer,k:o.k,t0:t};}
  else if(o.t==='dagit')ses('kart');},
 butonlar(v,S){return[];},
 katman(v,S){if(v.bitti||v.sira!==S.ben)return null;const I=v.ihale;
  if(v.faz==='ihale'){const en=Math.max(K.BT.enAz,I.en+1),b=[];for(let i=en;i<=13;i++)b.push(`<button class="kh-sayi" data-h='{"t":"ihale","v":${i}}'>${i}</button>`);
   const kim=I.kim>=0?`En yüksek: <b>${I.en}</b> · ${S.adlar[I.kim]}`:'Henüz kimse ihale demedi';
   return{anahtar:'ihale'+I.en+v.zorunlu,html:`<h3>İhale</h3><p>${kim}. Kaç el alırsın?</p><div class="kh-sayilar">${b.join('')}</div>
    <button class="kh-btn ikincil" data-h='{"t":"ihale","v":0}' ${v.zorunlu?'disabled':''}>${v.zorunlu?'Herkes pas dedi, ihale sende':'PAS'}</button>`};}
  if(v.faz==='koz')return{anahtar:'koz',html:`<h3>Kozu seç</h3><p>İhale ${I.en} ile sende. Koz hangisi olsun?</p><div class="kh-kozlar">${K.RENK.map(r=>
   `<button class="kh-koz ${kirmizi(r)?'kirmizi':''}" data-h='{"t":"koz","r":"${r}"}'><span>${SY[r]}</span>${K.RENK_AD[r]}</button>`).join('')}</div>`};
  return null;},
 ipucu(v,S){if(v.bitti)return'';const I=v.ihale;if(v.faz==='ihale')return v.sira===S.ben?'':S.adlar[v.sira]+' ihale düşünüyor…';
  if(v.faz==='koz')return v.sira===S.ben?'':S.adlar[v.sira]+' kozu seçiyor…';
  if(v.sira!==S.ben)return S.ben>=0?S.adlar[v.sira]+' oynuyor…':'';return v.yer.length?'Rengi izle, geçebiliyorsan geç.':'Eli sen açıyorsun.';},
 oturak(v,k){const I=v.ihale;if(v.faz==='ihale'){const s=I.soz[k];return s==null?'—':s==='pas'?'pas':'ihale '+s;}
  return(k===I.kim?'ihale '+I.en+' · ':'')+v.alinan[k]+' el · '+v.puan[k]+' puan';},
 baslik:v=>'BATAK · '+v.el+'/'+v.elSayisi+'. el'+(v.ihale&&v.ihale.kim>=0&&v.faz!=='ihale'?' · ihale '+v.ihale.en:'')
};

// =============================================================== 101 OKEY
const OKC=['#d08c00','#1f4fe0','#14161c','#d62828'];
function tas(g,x,y,w,h,t,ok,o={}){g.save();if(o.alfa!=null)g.globalAlpha=o.alfa;
 g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=4;g.shadowOffsetY=2;rr(g,x,y,w,h,w*0.13);g.fillStyle='#efe5cc';g.fill();g.restore();
 rr(g,x,y,w,h,w*0.13);const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#fbf5e6');gr.addColorStop(0.85,'#ece0c3');gr.addColorStop(1,'#cdbf9e');g.fillStyle=gr;g.fill();
 g.lineWidth=Math.max(1.2,w*0.04);g.strokeStyle=INK;g.stroke();
 if(t==null||t<0){rr(g,x+w*0.18,y+h*0.16,w*0.64,h*0.68,w*0.1);g.strokeStyle='rgba(13,14,18,.25)';g.lineWidth=1.2;g.stroke();}
 else if(t>=104){g.fillStyle='#14161c';g.textAlign='center';g.textBaseline='middle';g.font=Math.round(h*0.46)+'px "Segoe UI Symbol",serif';g.fillText('✤',x+w/2,y+h*0.44);
  g.font='700 '+Math.round(h*0.15)+'px "Barlow Condensed",sans-serif';g.fillText('SAHTE',x+w/2,y+h*0.82);}
 else{const r=K.OK.renk(t),s=K.OK.sayi(t);g.fillStyle=OKC[r];g.textAlign='center';g.textBaseline='middle';g.font='800 '+Math.round(h*0.52)+'px "Barlow Condensed",sans-serif';
  g.fillText(s,x+w/2,y+h*0.4);g.beginPath();g.arc(x+w/2,y+h*0.77,w*0.1,0,TAU);g.fill();}
 if(t!=null&&t>=0&&ok&&K.OK.joker(t,ok)){g.beginPath();const sx=x+w*0.8,sy=y+h*0.14,sr=w*0.14;for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr_=i%2?sr*0.45:sr;g.lineTo(sx+Math.cos(a)*rr_,sy+Math.sin(a)*rr_);}g.closePath();g.fillStyle=TAKSI;g.fill();g.lineWidth=1;g.strokeStyle=INK;g.stroke();}
 if(o.dim){rr(g,x,y,w,h,w*0.13);g.fillStyle='rgba(13,14,18,.45)';g.fill();}
 if(o.sec){rr(g,x-2,y-2,w+4,h+4,w*0.16);g.strokeStyle=TAKSI;g.lineWidth=3;g.stroke();}
 if(o.isik){rr(g,x-3,y-3,w+6,h+6,w*0.17);g.strokeStyle='#6fdc8c';g.lineWidth=3;g.stroke();}
 g.restore();}
const OKC_={
 // dik telefonda ıstaka 3×10, başka her yerde 2×15
 geo(w,h){const dik=w<560&&h>w*1.25,sut=dik?10:15,sat=30/sut;
  const tw=Math.min((w*0.94)/(sut+0.6),h*(dik?0.06:0.07),58),th=tw*1.38,pad=tw*0.16,rw=tw*sut+pad*2,rh=th*sat+pad*(sat+1),rx=(w-rw)/2,ry=h-rh-Math.max(6,h*0.012);
  const mt=Math.min(tw*0.62,34),mh=mt*1.38;
  return{tw,th,pad,rw,rh,rx,ry,mt,mh,sut,sat,
   deste:[w/2-tw*1.6,h*0.36],gost:[w/2+tw*0.5,h*0.36],
   yigin:[[w-tw*2.4,ry-th*1.55-52],[w-tw*2.4,h*0.17],[tw*1.2,h*0.17],[tw*1.2,ry-th*1.55-52]],
   masa:{x0:tw*3.9,x1:w-tw*3.9,y0:h*0.36+th+30,y1:ry-th*0.35}};},
 slot(G,i){const row=Math.floor(i/G.sut),col=i%G.sut;return[G.rx+G.pad+col*G.tw,G.ry+G.pad+row*(G.th+G.pad)];},
 rafEsitle(v,S){if(!v.elim){S.raf=null;return;}const el=v.elim;
  if(!S.raf||S.rafEl!==v.el){S.raf=Array(30).fill(null);S.rafEl=v.el;OKC_.diz(v,S,'seri');return;}
  const var_=new Set(el);for(let i=0;i<30;i++)if(S.raf[i]!=null&&!var_.has(S.raf[i]))S.raf[i]=null;
  const rafta=new Set(S.raf.filter(x=>x!=null));for(const t of el)if(!rafta.has(t)){let i=-1;for(let j=29;j>=0;j--)if(S.raf[j]==null){i=j;break;}if(i<0)i=S.raf.indexOf(null);S.raf[i]=t;}
  if(S.secili)for(const t of[...S.secili])if(!var_.has(t))S.secili.delete(t);},
 diz(v,S,tur){const el=v.elim.slice(),ok=v.okey,out=[],N=(S.G&&S.G.sut)||15;let gruplar;
  if(tur==='cift'){const C=K.OK.ciftler(el,ok);gruplar=C;}else gruplar=K.OK.dizilim(el,ok,12000).gruplar;
  const kul=new Set();for(const gr of gruplar){if(out.length&&out.length%N!==0)out.push(null);for(const t of gr){out.push(t);kul.add(t);}}
  const kalan=el.filter(t=>!kul.has(t)).sort((a,b)=>{const x=K.OK.ef(a,ok),y=K.OK.ef(b,ok);return(K.OK.joker(a,ok)-K.OK.joker(b,ok))||(x.r-y.r)||(x.s-y.s);});
  if(out.length&&kalan.length)out.push(null);for(const t of kalan)out.push(t);
  const raf=Array(30).fill(null);let j=0;for(const t of out){if(j>=30)break;if(t==null&&(j%N===0))continue;raf[j++]=t;}
  const yer=new Set(raf.filter(x=>x!=null));for(const t of el)if(!yer.has(t)){const i=raf.indexOf(null);raf[i]=t;}S.raf=raf;},
 // elin en iyi dizilimi (önbellekli): "EL AÇ" düğmesi ve ipucu için
 dizilim(v,S){const key=v.elim.slice().sort((a,b)=>a-b).join();if(S.dzKey!==key){S.dzKey=key;S.dz=K.OK.dizilim(v.elim,v.okey,12000);S.cf=K.OK.ciftler(v.elim,v.okey);}return S.dz;},
 ciz(g,w,h,v,S,t){cuhaZemin(g,w,h);const G=S.G=OKC_.geo(w,h),ok=v.okey,ben=S.ben>=0?S.ben:0;OKC_.rafEsitle(v,S);
  // rakip ıstakaları
  for(let k=0;k<4;k++){const r=rel(k,S);if(r===0&&S.ben>=0)continue;const n=v.sayi[k],sw=G.tw*0.5,sh=sw*1.38;
   const say=Math.min(n,22);if(r===2){const x0=w/2-(say*sw*0.62)/2;for(let i=0;i<say;i++)tas(g,x0+i*sw*0.62,4,sw,sh,-1);}
   else{const x=r===1?w-sh-4:4,y0=h*0.3;g.save();for(let i=0;i<say;i++){g.save();g.translate(x+sh/2,y0+i*sw*0.42);g.rotate(Math.PI/2);tas(g,-sw/2,-sh/2,sw,sh,-1);g.restore();}g.restore();}}
  // deste ve gösterge
  const[dx,dy]=G.deste;for(let i=Math.min(4,Math.ceil(v.deste/5));i>0;i--)tas(g,dx-i*1.5,dy-i*2.5,G.tw,G.th,-1);
  if(v.deste)etiket(g,dx+G.tw/2,dy+G.th+14,v.deste+' taş',{font:'700 12px "Barlow Condensed",sans-serif'});
  const benimCek=v.sira===S.ben&&v.faz==='cek'&&!v.bitti;if(benimCek&&v.deste)nabiz(g,dx+G.tw/2,dy+G.th/2,G.tw*0.9,t);
  const[gx,gy]=G.gost;tas(g,gx,gy,G.tw,G.th,v.gosterge,null);etiket(g,gx+G.tw/2,gy+G.th+14,'GÖSTERGE',{font:'700 11px "Barlow Condensed",sans-serif',renk:TAKSI});
  // atılan taş yığınları: her koltuğun yığını sağındaki oyuncuya bakan köşede
  for(let k=0;k<4;k++){const r=rel(k,S),[x,y]=G.yigin[r],Y=v.atilan[k],top=Y[Y.length-1],U=S.ucan&&S.ucan.k===k&&t-S.ucan.t0<S.ucan.d;
   rr(g,x-4,y-4,G.tw+8,G.th+8,6);g.strokeStyle='rgba(245,241,232,.18)';g.lineWidth=1.5;g.setLineDash([4,4]);g.stroke();g.setLineDash([]);
   const goster=U?Y[Y.length-2]:top;if(goster!=null)tas(g,x,y,G.tw,G.th,goster,ok);
   const alinir=benimCek&&r===3&&top!=null&&!v.yanYasak;if(alinir)nabiz(g,x+G.tw/2,y+G.th/2,G.tw*0.9,t,'#6fdc8c',false);
   if(r===0&&S.ben>=0&&v.sira===S.ben&&v.faz==='at'&&S.surukle&&S.surukle.basladi){rr(g,x-6,y-6,G.tw+12,G.th+12,8);g.strokeStyle=TAKSI;g.lineWidth=3;g.stroke();}}
  // masadaki perler
  OKC_.perler(g,w,h,v,S,t);
  // uçan taş
  if(S.ucan&&t-S.ucan.t0<S.ucan.d){const U=S.ucan,e=ease((t-U.t0)/U.d);tas(g,lerp(U.a[0],U.b[0],e),lerp(U.a[1],U.b[1],e),G.tw,G.th,U.tas,ok);}
  // ıstaka
  if(S.raf){const ce=resim('ceviz.jpg');g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=16;g.shadowOffsetY=6;rr(g,G.rx,G.ry,G.rw,G.rh,10);g.fillStyle='#4a2a18';g.fill();g.restore();
   g.save();rr(g,G.rx,G.ry,G.rw,G.rh,10);g.clip();if(ce)g.drawImage(ce,G.rx,G.ry,G.rw,G.rw);g.fillStyle='rgba(0,0,0,.18)';for(let r=1;r<G.sat;r++)g.fillRect(G.rx,G.ry+r*(G.th+G.pad)+G.pad*0.2,G.rw,G.pad*0.6);g.restore();
   rr(g,G.rx,G.ry,G.rw,G.rh,10);g.lineWidth=2.5;g.strokeStyle=INK;g.stroke();
   const sur=S.surukle&&S.surukle.basladi?S.surukle:null,isle=new Set();
   for(let i=0;i<30;i++){const tt=S.raf[i];if(tt==null||(sur&&sur.t===tt))continue;const[x,y]=OKC_.slot(G,i);tas(g,x+1,y,G.tw-2,G.th,tt,ok,{sec:S.secili&&S.secili.has(tt),isik:v.yandan===tt});}
   if(sur){const[x,y]=OKC_.slot(G,OKC_.slotAt(G,sur.x,sur.y)??sur.from);rr(g,x,y,G.tw,G.th,5);g.strokeStyle='rgba(255,198,26,.7)';g.lineWidth=2;g.stroke();tas(g,sur.x-G.tw/2,sur.y-G.th/2,G.tw,G.th,sur.t,ok,{sec:true});}}},
 perler(g,w,h,v,S,t){const G=S.G,M=G.masa,ok=v.okey;let x=M.x0,y=M.y0;S.perRect=[];const sur=S.surukle&&S.surukle.basladi?S.surukle:null;
  v.masa.forEach((gr,gi)=>{const n=gr.dizi.length,gw=n*G.mt+8;if(x+gw>M.x1){x=M.x0;y+=G.mh+12;}if(y+G.mh>M.y1+G.mh*0.6)return;
   const renk=['#ffc61a','#7cc8ff','#f5f1e8','#ff8a8a'][rel(gr.k,S)];rr(g,x-3,y-3,gw-2,G.mh+6,5);g.fillStyle='rgba(13,14,18,.38)';g.fill();g.fillStyle=renk;g.fillRect(x-3,y+G.mh+1,gw-2,2);
   gr.dizi.forEach((tt,i)=>tas(g,x+i*G.mt,y,G.mt-1,G.mh,tt,ok));
   if(sur&&sur.x>x-3&&sur.x<x+gw&&sur.y>y-3&&sur.y<y+G.mh+3){rr(g,x-5,y-5,gw+2,G.mh+10,6);g.strokeStyle=TAKSI;g.lineWidth=3;g.stroke();}
   S.perRect.push([gi,x-3,y-3,gw,G.mh+6]);x+=gw+6;});
  if(!v.masa.length&&v.el){g.save();g.fillStyle='rgba(245,241,232,.22)';g.font='600 15px "Barlow Condensed",sans-serif';g.textAlign='center';g.fillText('Açılan perler buraya iner. Açmak için 101 ya da 5 çift.',(M.x0+M.x1)/2,M.y0+G.mh/2);g.restore();}},
 slotAt(G,x,y){if(x<G.rx||x>G.rx+G.rw||y<G.ry-G.th*0.4||y>G.ry+G.rh)return null;const col=Math.max(0,Math.min(G.sut-1,Math.floor((x-G.rx-G.pad)/G.tw))),row=Math.max(0,Math.min(G.sat-1,Math.floor((y-G.ry-G.pad/2)/(G.th+G.pad))));return row*G.sut+col;},
 tasAt(G,S,x,y){const i=OKC_.slotAt(G,x,y);if(i==null)return null;const[sx,sy]=OKC_.slot(G,i);if(x<sx||x>sx+G.tw||y<sy||y>sy+G.th)return null;return S.raf&&S.raf[i]!=null?i:null;},
 perAt(S,x,y){for(const[gi,px,py,pw,ph]of S.perRect||[])if(x>=px&&x<=px+pw&&y>=py&&y<=py+ph)return gi;return null;},
 icinde(x,y,[px,py],G,pay=6){return x>=px-pay&&x<=px+G.tw+pay&&y>=py-pay&&y<=py+G.th+pay;},
 // sürükle-bırak: ıstakada yer değiştir, kendi yığınına at, masadaki pere işle
 bas(x,y,v,S){const G=S.G;if(!G||!S.raf)return false;const i=OKC_.tasAt(G,S,x,y);if(i==null)return false;S.surukle={t:S.raf[i],from:i,x,y,x0:x,y0:y,basladi:false};return true;},
 surukle(x,y,v,S){const D=S.surukle;if(!D)return false;D.x=x;D.y=y;if(!D.basladi&&Math.hypot(x-D.x0,y-D.y0)>7)D.basladi=true;return D.basladi;},
 birak(x,y,v,S){const D=S.surukle;S.surukle=null;if(!D)return null;const G=S.G;
  if(!D.basladi){if(!S.secili)S.secili=new Set();S.secili.has(D.t)?S.secili.delete(D.t):S.secili.add(D.t);return'ciz';}
  const benim=v.sira===S.ben&&!v.bitti;
  if(benim&&v.faz==='at'&&OKC_.icinde(x,y,G.yigin[0],G,18)){S.secili&&S.secili.delete(D.t);return{t:'at',tas:D.t};}
  const gi=OKC_.perAt(S,x,y);if(gi!=null){if(benim&&v.faz==='at')return{t:'isle',tas:D.t,g:gi};return{uyari:'İşlemek için sıranı bekle.'};}
  const j=OKC_.slotAt(G,x,y);if(j!=null&&j!==D.from){const a=S.raf[j];S.raf[j]=D.t;S.raf[D.from]=a;}return'ciz';},
 tik(x,y,v,S){const G=S.G;if(!G)return null;const benimCek=v.sira===S.ben&&v.faz==='cek'&&!v.bitti;
  if(benimCek&&OKC_.icinde(x,y,G.deste,G,12))return{t:'deste'};
  if(benimCek&&OKC_.icinde(x,y,G.yigin[3],G,12))return{t:'yan'};
  return null;},
 olay(o,v,S,t,w,h){const G=S.G||OKC_.geo(w,h);
  if(o.t==='atti'){const r=rel(o.k,S),kaynak=r===0?[w/2-G.tw/2,G.ry]:r===1?[w-G.tw*1.5,h*0.4]:r===2?[w/2-G.tw/2,10]:[G.tw*0.5,h*0.4];S.ucan={k:o.k,tas:o.tas,a:kaynak,b:G.yigin[r],t0:t,d:sure(300)};ses('tas');}
  else if(o.t==='cekti'||o.t==='isledi'||o.t==='acti'||o.t==='birakti')ses('tas');
  else if(o.t==='dagit'){S.raf=null;S.secili=new Set();}},
 butonlar(v,S){const b=[];if(!v.elim||v.bitti)return b;b.push({ad:'SERİ DİZ',yerel:'seri'},{ad:'ÇİFT DİZ',yerel:'cift'});
  const benim=v.sira===S.ben,acik=v.acik[S.ben],sec=S.secili?[...S.secili]:[];
  if(benim&&v.faz==='at'){
   if(!acik){const D=OKC_.dizilim(v,S),C=S.cf||[];
    b.push({ad:'EL AÇ · '+D.deger,h:D.deger>=K.OK.acma?{t:'ac',gruplar:K.OK.sigdir(D.gruplar,v.elim)||[]}:null,birincil:D.deger>=K.OK.acma,devre:D.deger<K.OK.acma,bilgi:'Seri ve perlerin toplamı en az 101 olmalı.'});
    if(C.length>=5)b.push({ad:'ÇİFT AÇ · '+C.length,h:{t:'cift',ciftler:C.slice(0,Math.min(C.length,Math.floor((v.elim.length-1)/2)))}});}
   else if(acik==='seri'&&sec.length>=3)b.push({ad:'PER İNDİR',h:{t:'ac',gruplar:[sec]},birincil:true});
   else if(acik==='cift'&&sec.length===2)b.push({ad:'ÇİFT İNDİR',h:{t:'cift',ciftler:[sec]},birincil:true});
   if(sec.length===1)b.push({ad:'AT',h:{t:'at',tas:sec[0]},birincil:!b.some(x=>x.birincil)});
   if(v.yandan!=null&&v.elim.includes(v.yandan))b.push({ad:'GERİ BIRAK',h:{t:'birak'}});}
  return b;},
 ipucu(v,S){if(v.bitti||!v.elim&&S.ben>=0)return'';const benim=v.sira===S.ben;
  if(!benim)return S.ben>=0?S.adlar[v.sira]+(v.faz==='cek'?' taş çekiyor…':' düşünüyor…'):'';
  if(v.faz==='cek')return'Ortadan çek ya da soldakinin attığını al (yeşil halka).';
  if(v.yandan!=null&&v.elim.includes(v.yandan))return'Yandan aldığın taşı bu el kullanmalısın: aç ya da işle. Kullanmayacaksan geri bırak.';
  return v.acik[S.ben]?'Taşı masadaki pere sürükleyip işle, sonra sağ alttaki yığına sürükleyip at.':'Atmak için taşı sağ alttaki yığına sürükle ya da seçip AT’a bas.';},
 oturak(v,k){const a=v.acik[k];return(a==='seri'?'açtı · ':a==='cift'?'çiftten açtı · ':'')+v.sayi[k]+' taş · '+v.puan[k]+(v.ceza[k]?' (+'+v.ceza[k]+' ceza)':'');},
 baslik:v=>'101 OKEY · '+v.el+'/'+v.elSayisi+'. el · okey: '+K.OKR[v.okey.r].toLocaleUpperCase('tr')+' '+v.okey.s
};

window.KAHVE_CIZ={tavla:TVC,batak:BTC,okey:OKC_,kart,tas,ses,resim};
})();
