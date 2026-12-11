// Fiziksel modelli motor sesi, MODEL 2: AudioWorklet işlemcisi (docs/tasarim/ses-plani.md S5).
// Oyunda ses/arac.js yükler (oyuncunun aracı); dinleme sayfası tools/ses/motor-deneme.html de bunu kullanır.
// Model 1 (tools/ses/motor-islemci-1.js) yalnız karşılaştırma için durur.
//
// Model (4 zamanlı motor, kayıt yok, her şey hesaplanır):
//   - Krank fazı devirle ilerler; bir çevrim 2 tur (720°). Her silindir çevrimin kendi açısında ateşlenir.
//   - Egzoz supabı açılınca silindir manifolduna bir basınç darbesi gider: hızlı yükselen, üstel sönen bir dalga
//     ve içinde türbülans gürültüsü. Yük arttıkça darbe sertleşir (tını parlaklaşır), gaz kesilince yumuşar.
//     Yanma çevrimden çevrime değişir; ayrıca yavaş bir dalgalanma motoru "canlı" tutar (rölantide devir de oynar).
//   - Manifold, bank toplayıcısı ve ana egzoz borusu gecikme hatlı rezonatörlerdir: boru boyu = gidiş-dönüş
//     gecikmesi, uç yansıması = geri besleme, borudaki kayıp = döngüdeki alçak geçiren, dağılım = döngüdeki tüm
//     geçiren süzgeç (rezonansları hafifçe kaydırır, madeni çınlamayı kırar).
//     V8'in "gurultusu" iki bankın toplayıcısına düzensiz aralıklarla darbe gelmesinden kendiliğinden çıkar.
//   - Motor bloğu ve kaporta: ateşleme darbeleriyle uyarılan iki rezonans (alt frekans dolgunluğu).
//   - Susturucu: iki kademe alçak geçiren + rezonans odası. "Açık egzoz" ham boru sesini karıştırır.
//   - Emme, mekanik (supap tıkırtısı, dişli), dizel tıkırtısı, turbo ıslığı ve boşaltma vanası.
//   - Gaz kesilip devir yüksekken yanma zayıflar: arada kısmi yanma çıtırtıları ve egzoz patlamaları.
//   - Dinleme yeri: 0 = aracın dışında, arkada (egzoz baskın); 1 = kabin içi (egzoz boğuk, gövde ve emme öne çıkar).
//   - Çıkış iki kanallıdır: yoldan yansıyan sesin sağ ve sola farklı gecikmesi sese genişlik verir.
//   - Elektrikli araç (tarifte elektrik: true): yanma yok; motor ve dişli uğultusu, evirici (inverter) ıslığı.
//   - Kapalıyken ({acik:false}) ses 50 ms'de kısılır, sonra işlemci hesap yapmadan sessizlik verir.
//
// Girdiler: AudioParam 'devir' (d/dk), 'gaz' (0..1), 'konum' (0..1). Motor tarifi kurulumda (processorOptions.ayar)
// ve sonra port üzerinden gelir: {ayar:{...}}.

const BORU_UZ = 8192, BORU_MASKE = BORU_UZ - 1;
const C_EGZOZ = 450; // sıcak egzoz gazında ses hızı, m/sn (yaklaşık)

class Boru {
  constructor() { this.b = new Float32Array(BORU_UZ); this.i = 0; this.n = 64; this.r = 0; this.k = 0.5; this.a = 0; this.lp = 0; this.ax = 0; this.ay = 0; }
  ayar(boy, yansima, sonum, dagilim) {
    this.n = Math.max(2, Math.min(BORU_UZ - 2, Math.round(2 * boy / C_EGZOZ * sampleRate)));
    this.r = Math.max(-0.95, Math.min(0.95, yansima));
    this.k = sonum; this.a = dagilim || 0;
  }
  adim(x) {
    let j = this.i - this.n; if (j < 0) j += BORU_UZ;
    this.lp += (this.b[j] - this.lp) * this.k;                  // borudaki kayıp: dönen dalga yumuşar
    const ap = this.a * this.lp + this.ax - this.a * this.ay;   // dağılım: yüksek frekanslar biraz geç döner
    this.ax = this.lp; this.ay = ap;
    const y = x + this.r * ap;
    this.b[this.i] = y; this.i = (this.i + 1) & BORU_MASKE;
    return y;
  }
}

// durum değişkenli süzgeç (TPT): bant geçiren ve alçak geçiren çıkışlar
class Suzgec {
  constructor() { this.s1 = 0; this.s2 = 0; this.ayar(100, 1); }
  ayar(hz, q) { const g = Math.tan(Math.PI * Math.min(hz, sampleRate * 0.45) / sampleRate), k = 1 / q; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  adim(x) {
    const v3 = x - this.s2, v1 = this.a1 * this.s1 + this.a2 * v3, v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1; this.s2 = 2 * v2 - this.s2; this.bp = v1; return v2;
  }
}

// hızlı rastgele (xorshift32), -1..1 ve 0..1
let tohum = 0x9e3779b9;
const rnd = () => { tohum ^= tohum << 13; tohum ^= tohum >>> 17; tohum ^= tohum << 5; return (tohum >>> 0) / 4294967296; };
const gur = () => rnd() * 2 - 1;
const kat = hz => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);   // tek kutuplu süzgeç katsayısı

const VARSAYILAN = {
  ad: 'binek', silindir: 4, atesleme: [0, 0.25, 0.5, 0.75], bank: [0, 0, 0, 0], manifoldOran: [1, 1, 1, 1],
  rolanti: 850, kesme: 6500,
  manifold: 0.45, manifoldYansima: -0.45, toplayici: 0.3, toplayiciYansima: 0.3, ana: 2.2, anaYansima: -0.55, borusonum: 0.55, dagilim: 0.35,
  darbe: 0.12, turbulans: 0.35, rolantiYuk: 0.25, duzensiz: 0.08, dalgalanma: 0.3, patlama: 0.1,
  susturucu: 900, oda: 0.25, acikEgzoz: 0.1,
  govde: 0.5, blokHz: 95,
  emme: 0.4, mekanik: 0.25, dizel: 0, turbo: 0, kazanc: 1,
  elektrik: false, kutup: 4,
};

class MotorIslemci extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'devir', defaultValue: 850, minValue: 0, maxValue: 16000, automationRate: 'k-rate' },
      { name: 'gaz', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'konum', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor(secenek) {
    super();
    this.manifold = Array.from({ length: 12 }, () => new Boru());
    this.toplayici = [new Boru(), new Boru()];
    this.ana = new Boru(); this.oda = new Boru(); this.emmeBoru = new Boru();
    this.blok = new Suzgec(); this.kaporta = new Suzgec(); this.kabin = new Suzgec(); this.kabinBum = new Suzgec(); this.duvar = new Suzgec();
    this.onceki = new Float32Array(12); this.genlik = new Float32Array(12); this.kayma = new Float32Array(12); this.sertlik = new Float32Array(12);
    this.tik = new Float32Array(12); this.dzl = new Float32Array(12);
    this.faz = 0; this.rpm = 850; this.gaz = 0; this.konum = 0;
    this.s1 = 0; this.s2 = 0; this.e1 = 0; this.e2 = 0; this.m1 = 0; this.d1 = 0;
    this.dcx = 0; this.dcy = [0, 0]; this.dcxx = [0, 0]; this.pop = 0; this.boost = 0; this.bov = 0; this.tfaz = 0; this.kesik = false;
    this.dalga = 0; this.dalgaH = 0; this.dalgaT = 0;
    this.yan = [new Float32Array(256), new Float32Array(256)]; this.yi = 0;    // yol yansıması için kısa gecikme
    this.yanN = [Math.round(sampleRate * 0.0011), Math.round(sampleRate * 0.0017)];
    this.aR = kat(25); this.aG = kat(18); this.aB = kat(1.2); this.aK = kat(4);
    this.kabin.ayar(650, 0.6); this.kabinBum.ayar(52, 2.5); this.duvar.ayar(1400, 0.7);
    this.ayarla((secenek && secenek.processorOptions && secenek.processorOptions.ayar) || VARSAYILAN);
    this.acik = 1; this.acG = 1; this.eFaz = [0, 0, 0];
    this.port.onmessage = e => { const d = e.data || {}; if (d.ayar) this.ayarla(d.ayar); if ('acik' in d) this.acik = d.acik ? 1 : 0; };
  }
  ayarla(a) {
    const A = Object.assign({}, VARSAYILAN, a);
    A.silindir = Math.max(1, Math.min(12, A.silindir | 0));
    const n = A.silindir;
    if (!Array.isArray(A.atesleme) || A.atesleme.length !== n) A.atesleme = Array.from({ length: n }, (_, i) => i / n);
    if (!Array.isArray(A.bank) || A.bank.length !== n) A.bank = Array.from({ length: n }, () => 0);
    if (!Array.isArray(A.manifoldOran) || A.manifoldOran.length !== n) A.manifoldOran = Array.from({ length: n }, () => 1);
    for (let c = 0; c < n; c++) this.manifold[c].ayar(A.manifold * A.manifoldOran[c], A.manifoldYansima, A.borusonum, A.dagilim);
    this.toplayici[0].ayar(A.toplayici, A.toplayiciYansima, A.borusonum, A.dagilim);
    this.toplayici[1].ayar(A.toplayici * 1.07, A.toplayiciYansima, A.borusonum, A.dagilim);
    this.ana.ayar(A.ana, A.anaYansima, A.borusonum * 0.8, A.dagilim);
    this.oda.ayar(0.18, 0.5, 0.35, 0.2);
    this.emmeBoru.ayar(0.35, -0.5, 0.5, 0.2);
    this.blok.ayar(A.blokHz, 3); this.kaporta.ayar(A.blokHz * 1.9, 2);
    this.kS = kat(A.susturucu);
    this.olcek = A.kazanc * 1.0 / Math.pow(n, 0.6);   // çok silindirli motor daha gür, ama doğrusal değil
    this.A = A;
  }
  yeniCevrim(c, rpm, gaz) {
    const A = this.A;
    const geriVites = gaz < 0.05 && rpm > A.rolanti * 1.8;   // gaz kesik, motor freni
    let g = geriVites ? 0.1 : A.rolantiYuk + (1 - A.rolantiYuk) * gaz;
    const dz = A.duzensiz * (rpm < A.rolanti * 1.4 ? 1.8 : 1);   // rölantide yanma daha düzensiz
    g *= 1 + dz * gur() + this.dalga * A.dalgalanma * 0.25;
    g *= 0.75 + 0.45 * Math.min(1, rpm / A.kesme);            // yüksek devirde darbeler daha enerjik
    if (this.kesik && rnd() < 0.75) { g = 0; if (rnd() < A.patlama) this.pop = 1; }
    if (geriVites) {
      if (rnd() < A.patlama * 0.12) this.pop = 0.6 + rnd() * 0.6;     // egzozda patlama
      else if (rnd() < A.patlama * 0.35) g = 0.15 + rnd() * 0.35;      // kısmi yanma çıtırtısı
    }
    this.genlik[c] = Math.max(0, g);
    this.sertlik[c] = geriVites ? 0.25 : 0.06 + 0.12 * (1 - gaz);     // yükselme süresi (darbenin payı): yükte sert, boşta yumuşak
    this.kayma[c] = dz * 0.004 * gur();   // ateşleme zamanı da biraz oynar
  }
  process(_, outputs, params) {
    const cikis = outputs[0]; if (!cikis || !cikis[0]) return true;
    const L = cikis[0], R = cikis[1] || cikis[0], N = L.length;
    const A = this.A, n = A.silindir;
    const rpmH = params.devir[0], gazH = params.gaz[0], konumH = params.konum[0];
    if (!this.acik && this.acG < 1e-4) { L.fill(0); if (R !== L) R.fill(0); this.rpm = rpmH; return true; }   // kapalı: hesap yok
    const kAc = kat(20);
    if (A.elektrik) return this.elektrik(L, R, N, rpmH, gazH, kAc);
    const kE1 = kat(220), kE2 = kat(2400), kM = kat(2500), kD = kat(3500);
    // yavaş dalgalanma: her ~0,4 sn'de yeni rastgele hedef, yumuşak geçiş
    this.dalgaT -= N / sampleRate; if (this.dalgaT <= 0) { this.dalgaH = gur(); this.dalgaT = 0.25 + rnd() * 0.3; }
    const yanG = 0.32;
    for (let s = 0; s < N; s++) {
      this.dalga += (this.dalgaH - this.dalga) * 0.00012;
      const avla = (this.rpm < A.rolanti * 1.3 ? 0.015 : 0.004) * A.dalgalanma;   // rölantide devir avlanır
      this.rpm += (rpmH * (1 + this.dalga * avla) - this.rpm) * this.aR;
      const gOnce = this.gaz; this.gaz += (gazH - this.gaz) * this.aG;
      this.konum += (konumH - this.konum) * this.aK;
      const rpm = Math.max(0, this.rpm), gaz = this.gaz, kn = this.konum;
      if (rpm >= A.kesme) this.kesik = true; else if (rpm < A.kesme - 120) this.kesik = false;
      this.faz += rpm / 120 / sampleRate; if (this.faz >= 1) this.faz -= 1;

      let b0 = 0, b1 = 0, emmeP = 0, tik = 0, dzl = 0, ham = 0;
      for (let c = 0; c < n; c++) {
        let p = this.faz + A.atesleme[c] + this.kayma[c]; p -= Math.floor(p);
        const o = this.onceki[c];
        if (p < o) this.yeniCevrim(c, rpm, gaz);              // yeni çevrim başladı
        if (o < 0.25 && p >= 0.25) this.tik[c] = 1;            // egzoz supabı kapandı
        if (o < 0.5 && p >= 0.5) this.tik[c] = 0.7;            // emme supabı kapandı
        if (o < 0.75 && p >= 0.75) this.dzl[c] = this.genlik[c]; // sıkıştırma sonu: dizelde sert yanma
        this.onceki[c] = p;
        let e = 0;
        if (p < A.darbe) {
          const u = p / A.darbe, h = this.sertlik[c];
          const zarf = u < h ? Math.sin(0.5 * Math.PI * u / h) : Math.exp(-4.5 * (u - h) / (1 - h));
          e = (zarf + gur() * zarf * A.turbulans) * this.genlik[c];   // basınç dalgası + türbülans
        }
        ham += e;
        const hm = this.manifold[c].adim(e);
        if (A.bank[c]) b1 += hm; else b0 += hm;
        if (p > 0.25 && p < 0.5) emmeP += Math.sin(Math.PI * (p - 0.25) * 4);
        tik += this.tik[c]; this.tik[c] *= 0.985;
        dzl += this.dzl[c]; this.dzl[c] *= 0.93;
      }
      // patlama: ana boruya gürültülü sert darbe
      let pe = 0; if (this.pop > 0.001) { pe = gur() * this.pop * 2.2; this.pop *= 0.992; }
      const ana = this.ana.adim(this.toplayici[0].adim(b0) + this.toplayici[1].adim(b1) + pe);
      // susturucu
      this.s1 += (ana - this.s1) * this.kS; this.s2 += (this.s1 - this.s2) * this.kS;
      const sus = this.s2 + A.oda * this.oda.adim(this.s2) * 0.5;
      const egzoz = sus * (1 - A.acikEgzoz) + ana * A.acikEgzoz * 0.6;
      // motor bloğu ve kaporta: ham darbelerle uyarılan alt frekans rezonansları
      this.blok.adim(ham); this.kaporta.adim(ham);
      const govde = (this.blok.bp * 1.0 + this.kaporta.bp * 0.5) * A.govde;
      // emme: bant geçiren gürültü
      const em = this.emmeBoru.adim(gur() * emmeP * (0.15 + gaz) * A.emme * 0.5);
      this.e1 += (em - this.e1) * kE2; this.e2 += (this.e1 - this.e2) * kE1;
      const emme = (this.e1 - this.e2) * 0.8;
      // mekanik: supap tıkırtısı + dişli hışırtısı (yüksek geçiren gürültü)
      const mg = gur() * (tik * 0.25 + 0.04 + rpm / A.kesme * 0.06) * A.mekanik;
      this.m1 += (mg - this.m1) * kM; let mek = (mg - this.m1) * 0.35;
      // dizel tıkırtısı
      if (A.dizel > 0) { const dg = gur() * dzl * A.dizel; this.d1 += (dg - this.d1) * kD; mek += (dg - this.d1) * 0.6; }
      // turbo: basınç yük ve devirle yavaş dolar; gaz kesilince boşaltma vanası öter
      let tur = 0;
      if (A.turbo > 0) {
        const hedef = gaz * Math.min(1, rpm / (A.kesme * 0.6));
        this.boost += (hedef - this.boost) * this.aB;
        if (gOnce - gaz > 0.0015 && this.boost > 0.35 && this.bov < 0.1) this.bov = this.boost;
        this.tfaz += (1800 + this.boost * 7000) / sampleRate; if (this.tfaz > 1) this.tfaz -= 1;
        tur = Math.sin(2 * Math.PI * this.tfaz) * this.boost * this.boost * A.turbo * 0.03;
        if (this.bov > 0.001) { tur += gur() * this.bov * A.turbo * 0.12; this.bov *= 0.99985; if (gaz > 0.3) this.bov *= 0.99; }
      }
      // dinleme yeri: dışarıda egzoz baskın; kabinde egzoz boğuk, motor bölmesi (emme, mekanik, turbo) duvardan süzülür, gövde uğultusu artar
      const disari = egzoz + emme * 0.6 + mek * 0.6 + tur + govde * 0.5;
      const motorBolmesi = this.duvar.adim(emme + mek + tur * 1.5);
      const kabinEgzoz = this.kabin.adim(egzoz);
      this.kabinBum.adim(ham);
      const iceri = kabinEgzoz * 0.9 + motorBolmesi * 0.9 + govde * 1.1 + this.kabinBum.bp * A.govde * 0.6;
      const x = (disari * (1 - kn) + iceri * kn) * this.olcek;
      // DC engeli, yol yansıması (dışarıdayken), yumuşak doyum
      const yi = this.yi, yanK = yanG * (1 - kn);
      for (let k = 0; k < 2; k++) {
        const buf = this.yan[k]; let j = yi - this.yanN[k]; if (j < 0) j += 256;
        const v = x + buf[j] * yanK; buf[yi] = x;
        const y = v - this.dcxx[k] + 0.995 * this.dcy[k]; this.dcxx[k] = v; this.dcy[k] = y;
        (k ? R : L)[s] = Math.tanh(y * 1.6) * 0.8 * this.acG;
      }
      this.yi = (yi + 1) & 255;
      this.acG += (this.acik - this.acG) * kAc;
    }
    for (let k = 2; k < cikis.length; k++) cikis[k].set(L);
    return true;
  }
  // Elektrik motoru: devirle yükselen uğultu (kutup çifti sayısıyla), dişli kutusu ıslığı, evirici ıslığı ve yol/rüzgâr hışırtısı.
  // Yükte (gaz) belirginleşir, boşta neredeyse sessizdir.
  elektrik(L, R, N, rpmH, gazH, kAc) {
    const A = this.A, kH = kat(1800);
    for (let s = 0; s < N; s++) {
      this.rpm += (rpmH - this.rpm) * this.aR; this.gaz += (gazH - this.gaz) * this.aG;
      const rpm = Math.max(0, this.rpm), gaz = this.gaz, x = Math.min(1, rpm / A.kesme);
      const f = rpm / 60 * A.kutup, fs = [f, f * 3.7, 900 + x * 5200];
      let y = 0;
      for (let k = 0; k < 3; k++) { this.eFaz[k] += fs[k] / sampleRate; if (this.eFaz[k] > 1) this.eFaz[k] -= 1; }
      const yuk = 0.15 + 0.85 * gaz, var_ = Math.min(1, rpm / 300);
      y += Math.sin(2 * Math.PI * this.eFaz[0]) * 0.5 * yuk * var_;
      y += Math.sin(4 * Math.PI * this.eFaz[0]) * 0.15 * yuk * var_;
      y += Math.sin(2 * Math.PI * this.eFaz[1]) * 0.12 * x * var_;
      y += Math.sin(2 * Math.PI * this.eFaz[2]) * 0.05 * gaz * var_;
      const g = gur() * (0.04 + 0.25 * x) * A.mekanik; this.m1 += (g - this.m1) * kH; y += this.m1;
      const v = Math.tanh(y * this.olcek * 1.4) * 0.8 * this.acG;
      L[s] = v; if (R !== L) R[s] = v;
      this.acG += (this.acik - this.acG) * kAc;
    }
    return true;
  }
}

registerProcessor('arac-motoru', MotorIslemci);
