// Ses uyarlayıcısı (docs/tasarim/ses-plani.md, S1): oyunun 18 dosyada ~140 kez kullandığı eski adları
// (AC, audio, tone, noise) aynı imzayla kurar ve ses çekirdeğine (ses/cekirdek.js) yönlendirir.
// Oyunun global değişkenlerine bağlı ses kodu yalnız bu dosyada toplanır; çekirdek oyundan habersizdir.
// index.html'deki ana betikten önce yüklenir: eski adlar oyun kodu çalışmadan önce hazır olur.

// Ses bağlamı: ilk kullanıcı etkileşimine kadar null. Motor, siren ve radyo kodu "AC yoksa ses yok" diye buna bakar.
let AC = null;
SES.hazir(a => { AC = a; });

// Bağlamı açar ya da askıdaysa sürdürür (tuş, dokunma, tıklama işleyicileri çağırır).
function audio() { return SES.baglam(); }
// Kısa ton ve gürültü; bus verilmezse 'efekt'.
function tone(freqs, dur, type = 'square', vol = 0.08, bus) { SES.tone(freqs, dur, type, vol, bus); }
function noise(dur, vol = 0.3, bus) { SES.noise(dur, vol, bus); }

// ---------------------------------------------------------------- konumsal ses (S3): oyundan okunan her şey burada
// Oyun koordinatı (x, y) ve yükseklik → Web Audio (x, yükseklik, y): three.js sahnesiyle aynı eksenler.
const yer = (x, y) => (typeof hAt === 'function' ? hAt(x, y) : 0);
const _bakis = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const mesafe2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Dinleyici: 3D'de kamera (konum ve bakış yönü); 2D haritada oyuncunun biraz üstü.
function sesDinleyici() {
  if (typeof V3 === 'function' && V3() && typeof R3 !== 'undefined' && R3 && R3.camera && _bakis) {
    const c = R3.camera; c.getWorldDirection(_bakis);
    SES.konum.dinleyici(c.position.x, c.position.y, c.position.z, _bakis.x, _bakis.y, _bakis.z);
  } else SES.konum.dinleyici(player.x, yer(player.x, player.y) + 8, player.y, 0, 0, -1);
}

// Sirenler: her polis aracının kendi sireni (SIRENLER: bu karede siren çalan araçlar). En yakın birkaçı duyulur
// (kalite kademesine göre 1–3), uzaktaki boğuk ve kısık gelir, geçerken Doppler'le perdesi kayar.
// Kovalamaca şarkısı çalarken polislerin sireni susar, oyuncunun kendi sireni (polis aracındaysa) çalar.
const SIREN = { ses: [] };
function sirenSound() {
  const a = AC; if (!a) return;
  if (!SIREN.ses.length) for (let i = 0; i < 3; i++) {
    const k = new SES.konum.Kaynak({ ref: 15, bus: 'dunya' }), o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle'; g.gain.value = 0; o.connect(g); g.connect(k.giris); o.start();
    SIREN.ses.push({ k, o, g, sahip: null, faz: i * 0.37 });
  }
  const t = a.currentTime, song = chaseSongPlaying();
  const aday = MODE === 'world' ? SIRENLER.filter(c => !c.wreck && !(song && c !== player.car)) : [];
  const sec = SES_HESAP.enOnemliler(aday, SES.konum.tavan().siren, c => -mesafe2(c, player));
  for (const v of SIREN.ses) if (v.sahip && !sec.includes(v.sahip)) v.sahip = null;
  for (const c of sec) if (!SIREN.ses.some(v => v.sahip === c)) { const v = SIREN.ses.find(v => !v.sahip); if (v) { v.sahip = c; v.k.ilk = true; v.k.d = null; v.k.oran = 1; } }
  for (const v of SIREN.ses) {
    const c = v.sahip;
    if (!c) { v.g.gain.setTargetAtTime(0, t, 0.12); continue; }
    const oran = v.k.konum(c.x, yer(c.x, c.y) + 1.6, c.y);
    v.g.gain.setTargetAtTime(0.022, t, 0.12);
    v.o.frequency.setTargetAtTime((((T * 1.6 + v.faz) | 0) % 2 ? 960 : 720) * oran, t, 0.03);
  }
}

// Helikopter pervanesi: sürekli ses. Gürültü bant geçirenden geçer, pervane kanadı geçiş hızında (devirle 6–20 Hz)
// genliği dövülür; üstüne türbin ıslığı. Uçan helikopterlerden en yakın 1–2 tanesi duyulur.
const HELI = { ses: [] };
function heliSesi() {
  const a = AC, U = window.ULASIM && ULASIM.U; if (!a || !U) return;
  const t = a.currentTime, tv = SES.konum.tavan();
  const aday = MODE === 'world' ? U.heli.filter(h => !h.olu && h.rot > 0.05) : [];
  const sec = SES_HESAP.enOnemliler(aday, tv.heli, h => h.rot / (1 + mesafe2(h, player)));
  while (HELI.ses.length < sec.length) {
    const k = new SES.konum.Kaynak({ ref: 30, bus: 'dunya' }), g = a.createGain(); g.gain.value = 0; g.connect(k.giris);
    const ns = a.createBufferSource(); ns.buffer = SES.gurultuTamponu(); ns.loop = true;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.9;
    const am = a.createGain(); am.gain.value = 0.55;
    const lfo = a.createOscillator(); lfo.type = 'sawtooth'; const derin = a.createGain(); derin.gain.value = 0.5; lfo.connect(derin); derin.connect(am.gain);
    const gum = a.createOscillator(); gum.type = 'sine'; gum.frequency.value = 58; const gg = a.createGain(); gg.gain.value = 0.6; gum.connect(gg); gg.connect(am);
    const tur = a.createOscillator(); tur.type = 'sine'; const tg = a.createGain(); tg.gain.value = 0.02; tur.connect(tg); tg.connect(g);
    ns.connect(bp); bp.connect(am); am.connect(g); ns.start(); lfo.start(); gum.start(); tur.start();
    HELI.ses.push({ k, g, ns, lfo, tur, sahip: null });
  }
  for (const v of HELI.ses) if (v.sahip && !sec.includes(v.sahip)) v.sahip = null;
  for (const h of sec) if (!HELI.ses.some(v => v.sahip === h)) { const v = HELI.ses.find(v => !v.sahip); if (v) { v.sahip = h; v.k.ilk = true; v.k.d = null; v.k.oran = 1; } }
  for (const v of HELI.ses) {
    const h = v.sahip;
    if (!h) { v.g.gain.setTargetAtTime(0, t, 0.2); continue; }
    const oran = v.k.konum(h.x, h.z + 1.5, h.y), r = Math.min(1, h.rot);
    v.g.gain.setTargetAtTime(0.13 * r, t, 0.15);
    v.lfo.frequency.setTargetAtTime((6 + 14 * r) * oran, t, 0.1);
    v.tur.frequency.setTargetAtTime((1300 + 1100 * r) * oran, t, 0.1);
    v.ns.playbackRate.setTargetAtTime(oran, t, 0.1);
  }
}

// Vapurlar: hareket ederken alçak dizel uğultusu (en yakın 1–2), iskeleden kalkarken düdük (uzaktan duyulur).
const VAPUR = { ses: [], bekliyordu: new Map() };
function vapurDudugu(f) {
  SES.konum.tekSefer(f.x, 6, f.y, (h, a) => {
    const t = a.currentTime, g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.08); g.gain.setValueAtTime(0.07, t + 1.9); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.5);
    for (const [f0, v] of [[98, 1], [131, 0.6], [196, 0.25]]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f0; const og = a.createGain(); og.gain.value = v; o.connect(og); og.connect(lp); o.start(t); o.stop(t + 2.6); }
    lp.connect(g); g.connect(h);
  }, { ref: 60, rolloff: 0.7, bus: 'dunya', sure: 2.6 });
}
function vapurSesi() {
  const a = AC; if (!a || typeof ferries === 'undefined') return;
  const t = a.currentTime;
  for (const f of ferries) {
    const once = VAPUR.bekliyordu.get(f), simdi = f.wait > 0;
    if (once && !simdi && MODE === 'world' && mesafe2(f, player) < 1500) vapurDudugu(f);
    VAPUR.bekliyordu.set(f, simdi);
  }
  const aday = MODE === 'world' ? ferries.filter(f => mesafe2(f, player) < 700) : [];
  const sec = SES_HESAP.enOnemliler(aday, SES.konum.tavan().vapur, f => -mesafe2(f, player));
  while (VAPUR.ses.length < sec.length) {
    const k = new SES.konum.Kaynak({ ref: 25, bus: 'dunya' }), g = a.createGain(); g.gain.value = 0;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(g); g.connect(k.giris);
    const o1 = a.createOscillator(), o2 = a.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 41; o2.frequency.value = 82.6;
    o1.connect(lp); o2.connect(lp); o1.start(); o2.start();
    VAPUR.ses.push({ k, g, o1, o2, sahip: null });
  }
  for (const v of VAPUR.ses) if (v.sahip && !sec.includes(v.sahip)) v.sahip = null;
  for (const f of sec) if (!VAPUR.ses.some(v => v.sahip === f)) { const v = VAPUR.ses.find(v => !v.sahip); if (v) { v.sahip = f; v.k.ilk = true; v.k.d = null; } }
  for (const v of VAPUR.ses) {
    const f = v.sahip;
    if (!f) { v.g.gain.setTargetAtTime(0, t, 0.4); continue; }
    const oran = v.k.konum(f.x, 3, f.y);
    v.g.gain.setTargetAtTime(f.wait > 0 ? 0.03 : 0.07, t, 0.5);
    v.o1.frequency.setTargetAtTime((f.wait > 0 ? 34 : 41) * oran, t, 0.5); v.o2.frequency.setTargetAtTime((f.wait > 0 ? 68.5 : 82.6) * oran, t, 0.5);
  }
}

// Trafik (S4): oyuncunun çevresindeki hareketli araçlar, kendi motor tarifinin pişirilmiş döngüsüyle (ses/trafik.js).
// Devir sürüş fiziğinden gelmediği için hızdan kestirilir; AI araçları gaz değeri tutmuyorsa orta gaz sayılır.
const TRAFIK_MENZIL = 90;
function trafikSesi() {
  if (!AC || !SES.trafik) return;
  const aday = [];
  if (MODE === 'world' && typeof cars !== 'undefined') for (const c of cars) {
    if (c === player.car || c.wreck || !c.m) continue;
    const dx = c.x - player.x, dy = c.y - player.y; if (Math.abs(dx) > TRAFIK_MENZIL || Math.abs(dy) > TRAFIK_MENZIL) continue;
    const hiz = Math.hypot(c.vx, c.vy); if (hiz < 0.8) continue;
    const mesafe = Math.hypot(dx, dy); if (mesafe > TRAFIK_MENZIL) continue;
    aday.push({
      sahip: c, x: c.x, y: yer(c.x, c.y) + 0.6, z: c.y, mesafe,
      tarif: SES_MOTOR.tarifAdi(c.mk, c.m), oran: Math.min(0.9, 0.1 + 0.75 * hiz / (c.m.vmax || 20)), gaz: c.thr > 0 ? c.thr : 0.35,
    });
  }
  SES.trafik.guncelle(aday);
}

// Yankı bölgesi (S6): [bölge, şiddet]. Tünel geçişi > viyadük ya da köprü altı > bina arası (dar sokak) > açık alan.
// Dar sokak: 8 yönde 18 m'ye kadar çarpışma ızgarasına (binalar) yoklama atılır; karşılıklı iki yönün ikisi de kapalıysa
// o eksen "duvarlı" sayılır. En az iki duvarlı eksen sokak demektir, şiddet duvarlı eksen sayısıyla artar.
function yankiBolgesi() {
  const x = player.x, y = player.y;
  if (window.TUNEL && TUNEL.gecis && TUNEL.gecis()) return ['tunel', 1];
  // Üstte güverte: viyadük (oyuncu viyadük katında değilken) ya da köprü (oyuncu suda: tekne, jet ski, yüzme;
  // karada hAt köprü güvertesini zaten zemin sayar, köprü altında yürünmez). Galata Köprüsü'nün alt katının
  // önü de bu yoldan sayılır.
  if (typeof hAt0 === 'function') {
    const h0 = hAt0(x, y), o = window.ULASIM && ULASIM.U && ULASIM.U.arac, suda = !!o && (o.tur === 'tekne' || o.tur === 'yuzme');
    let ust = 0;
    if (typeof VIYAH === 'function' && !(player.kat | 0)) ust = VIYAH(x, y, h0) - h0;
    if (suda && typeof KOPRUH === 'function' && KOPRUH) ust = Math.max(ust, KOPRUH(x, y, h0) - h0);
    if (ust > 3 && ust < 30) return ['koprualti', 1];
  }
  if (typeof pushCircle !== 'function') return ['acik', 0];
  const kapali = [];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, cx = Math.cos(a), cy = Math.sin(a); let d = 0;
    for (const s of [5, 10, 18]) { const q = pushCircle(x + cx * s, y + cy * s, 1.5); if (Math.abs(q[0]) + Math.abs(q[1]) > 1e-3) { d = s; break; } }
    kapali.push(d);
  }
  let eksen = 0; for (let k = 0; k < 4; k++) if (kapali[k] && kapali[k + 4]) eksen++;
  return eksen >= 2 ? ['sokak', Math.min(1, eksen / 3)] : ['acik', 0];
}
const YANKI = { son: -1 };
function yankiSesi(zorla) {
  if (!AC || !SES.yanki) return;
  const t = AC.currentTime; if (!zorla && t - YANKI.son < 0.25) return; YANKI.son = t;
  if (!SES.konum.tavan().yanki || MODE !== 'world') { SES.yanki.bolge('acik'); return; }
  const [b, s] = yankiBolgesi(); SES.yanki.bolge(b, s);
}

// Ortam (S7, sentez): deniz kıyıya yakınlıkla, şehir uğultusu karada, rüzgâr yükseklikle ve denizde, cırcır gece.
// Deniz: oyuncunun çevresinde üç halkada 8'er nokta; su olanların ağırlıklı payı (yakın halka daha ağır).
// Su: ulaşım katmanı kurulduysa onun su sınaması (maske biti 8, kara + iskele, yoksa su; harita kenarı su sayılmaz),
// kurulmadıysa kara biti 1 yoksa su.
function denizPayi(x, y) {
  const U = window.ULASIM, suMu = U && U.U && U.U.kur && U.su ? U.su : (px, py) => px > 8 && py > 8 && !(mb(px, py) & 1);
  let top = 0, su = 0;
  for (const [r, w] of [[25, 3], [60, 2], [130, 1]]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + r; top += w; if (suMu(x + Math.cos(a) * r, y + Math.sin(a) * r)) su += w;
  }
  return su / top;
}
const ORTAM = { son: -1 };
function ortamSesi(zorla) {
  if (!AC || !SES.ortam) return;
  const t = AC.currentTime; if (!zorla && t - ORTAM.son < 0.5) return; ORTAM.son = t;
  if (MODE !== 'world') { SES.ortam.guncelle({}); return; }
  const deniz = denizPayi(player.x, player.y), gece = Math.max(0, Math.min(1, (DARK - 0.3) / 0.7));
  const yuks = yer(player.x, player.y), c = player.car;
  SES.ortam.guncelle({
    deniz,
    sehir: (1 - 0.7 * deniz) * (1 - 0.4 * gece),
    ruzgar: Math.min(1, 0.2 + 0.4 * deniz + 0.4 * Math.max(0, Math.min(1, (yuks - 20) / 60))),
    gece: gece * (1 - 0.6 * deniz),
    kabin: c && player.hidden && c.type !== 'moto' ? 1 : 0,
  });
}

// Her karede bir kez (index.html döngüsü): kalite kademesi, dinleyici ve sürekli konumlu sesler.
// Engelleme: dinleyici ile kaynak arasındaki doğruda bina içinde kalan uzunluk, çarpışma ızgarasından (pushCircle; binalar
// dolu çokgen/kutu) en çok 32 noktayla örneklenir. ENGEL_TAM metre bina tam engel sayılır. Uçlardaki 3 m sayılmaz (kaynak
// duvara yaslı olabilir, kamera duvara girebilir). Doğru o noktada yerden ENGEL_UST metreden yüksekse bina aşılmış sayılır
// (helikopter, viyadük); bina yükseklikleri ızgarada yok, bu ortalama kat yüksekliğine göre bir kestirim.
// Koordinatlar Web Audio düzeninde: [x, yükseklik, oyunun y'si].
const ENGEL_TAM = 12, ENGEL_UST = 18, ENGEL_NOKTA = 32;
function engelPayi(a, b) {
  if (typeof pushCircle !== 'function' || MODE !== 'world') return 0;
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz); if (L < 8) return 0;
  const n = Math.min(ENGEL_NOKTA, Math.ceil((L - 6) / 3)), adim = (L - 6) / n;
  let ic = 0;
  for (let i = 0; i <= n; i++) {
    const u = (3 + i * adim) / L, x = a[0] + dx * u, y = a[2] + dz * u, h = a[1] + (b[1] - a[1]) * u;
    if (h - yer(x, y) > ENGEL_UST) continue;
    const q = pushCircle(x, y, 0.1); if (q[0] || q[1]) ic += adim;
  }
  return Math.min(1, ic / ENGEL_TAM);
}

// Zemin malzemesi (lastik sesi için): zemin dokusunun ağırlık haritalarını çizen katmanların aynısı (zemin.js ZEMIN.malzeme),
// döşemenin Path2D'leri üstünde, çizim sırasının tersinden ilk tutan katman (sonra çizilen üstte kalır). Dönüş: 'asfalt',
// 'kilit', 'arnavut', 'cim', 'tas', 'beton' (hiçbir katman yoksa karada beton; suda ve köprü/viyadük güvertesinde asfalt).
// Sorgu ≈ 0,03 ms (en kötü ≈ 0,3 ms); aynı noktada 1,5 m ve 0,1 sn içinde önbellekten.
const ZEMIN_ADLARI = ['asfalt', 'kilit', 'arnavut', 'cim', 'tas', 'beton'];
function zeminTuru(x, y, kat) {
  if ((kat | 0) > 0 || typeof TILES === 'undefined' || !window.ZEMIN || typeof LAYERS === 'undefined') return 'asfalt';
  const Z = zeminTuru, t = AC ? AC.currentTime : 0;
  if (Z.son && Math.abs(Z.son.x - x) < 1.5 && Math.abs(Z.son.y - y) < 1.5 && t - Z.son.t < 0.1) return Z.son.z;
  if (!Z.cx || Z.katman !== LAYERS.length) {
    Z.cx = Z.cx || document.createElement('canvas').getContext('2d'); Z.cx.lineCap = Z.cx.lineJoin = 'round';
    Z.malzeme = LAYERS.map(L => ZEMIN.malzeme(L)); Z.katman = LAYERS.length;
  }
  let z = null;
  const i = Math.floor(x / TS), j = Math.floor(y / TS), d = i >= 0 && j >= 0 && i < TW ? TILES[j * TW + i] : null;
  if (d) for (let k = LAYERS.length - 1; k >= 0 && !z; k--) {
    const m = Z.malzeme[k], L = LAYERS[k], p = m >= 0 && d[L.key]; if (!p) continue;
    let tut; if (L.kind === 'fill') tut = Z.cx.isPointInPath(p, x, y); else { Z.cx.lineWidth = L.w; tut = Z.cx.isPointInStroke(p, x, y); }
    if (tut) z = ZEMIN_ADLARI[m];
  }
  if (!z) z = d && (mb(x, y) & 1) ? 'beton' : 'asfalt';
  if (z === 'beton' && typeof KOPRUH === 'function' && typeof hAt0 === 'function') { const h0 = hAt0(x, y); if (KOPRUH(x, y, h0) - h0 > 2) z = 'asfalt'; }   // köprü güvertesi (seki değil)
  Z.son = { x, y, t, z };
  return z;
}

function sesKaresi() {
  if (!AC) return;
  try {
    if (!sesKaresi.engel && SES.konum) { SES.konum.engel(engelPayi); sesKaresi.engel = true; }
    if (window.KALITE && KALITE.etkin) SES.konum.kalite(KALITE.etkin());
    sesDinleyici(); sirenSound(); heliSesi(); vapurSesi(); trafikSesi(); yankiSesi(); ortamSesi();
  } catch (e) { console.error(e); }
}

// Konumlu tek seferlik ses (silah, patlama, zil): oyun koordinatında. Bağlam yoksa ya da tavan doluysa çalmaz.
function konumluSes(x, y, yukseklik, kur, o) { return !!AC && SES.konum.tekSefer(x, yer(x, y) + (yukseklik || 1.5), y, kur, o); }
