// Fiziksel modelli motor sesi, MODEL 1 (ilk sürüm; yalnız karşılaştırma için tutulur, yeni geliştirme motor-islemci.js'de).
// Oyundan bağımsızdır; tools/ses/motor-deneme.html yükler. Onaylanırsa ses/arac-islemci.js olur.
//
// Model (4 zamanlı motor, kayıt yok, her şey hesaplanır):
//   - Krank fazı devirle ilerler; bir çevrim 2 tur (720°). Her silindir çevrimin kendi açısında ateşlenir.
//   - Egzoz supabı açılınca silindir manifolduna kısa bir basınç darbesi gönderir. Darbenin gücü yük (gaz) ile,
//     çevrimden çevrime küçük rastgele farklarla değişir (yanma hiçbir zaman iki kez aynı olmaz).
//   - Manifold borusu, bank toplayıcısı ve ana egzoz borusu gecikme hatlı rezonatörlerdir (waveguide/tarak süzgeci):
//     boru boyu = gidiş-dönüş gecikmesi, uç yansıması = geri besleme, borudaki kayıp = döngüdeki alçak geçiren.
//     V8'in "gurultusu" iki bankın toplayıcısına düzensiz aralıklarla darbe gelmesinden kendiliğinden çıkar.
//   - Susturucu: iki kademe alçak geçiren + kısa bir rezonans odası. "Açık egzoz" ham boru sesini karıştırır.
//   - Emme: emme zamanında açılan, gazla artan süzülmüş gürültü. Mekanik: supap tıkırtıları ve dişli hışırtısı.
//   - Dizel tıkırtısı (sıkıştırma sonunda sert yanma), turbo ıslığı ve gaz kesince boşaltma (blow-off).
//   - Gaz kesilip devir yüksekken yanma zayıflar, arada egzozda patlama olur. Devir kesicide ateşleme atlanır.
//
// Girdiler: AudioParam 'devir' (d/dk) ve 'gaz' (0..1). Motor tarifi port üzerinden gelir: {ayar:{...}}.

const BORU_UZ = 8192, BORU_MASKE = BORU_UZ - 1;
const C_EGZOZ = 450; // sıcak egzoz gazında ses hızı, m/sn (yaklaşık)

class Boru {
  constructor() { this.b = new Float32Array(BORU_UZ); this.i = 0; this.n = 64; this.r = 0; this.k = 0.5; this.lp = 0; }
  ayar(boy, yansima, sonum) {
    this.n = Math.max(2, Math.min(BORU_UZ - 2, Math.round(2 * boy / C_EGZOZ * sampleRate)));
    this.r = Math.max(-0.95, Math.min(0.95, yansima));
    this.k = sonum;
  }
  adim(x) {
    let j = this.i - this.n; if (j < 0) j += BORU_UZ;
    this.lp += (this.b[j] - this.lp) * this.k;           // borudaki kayıp: dönen dalga yumuşar
    const y = x + this.r * this.lp;
    this.b[this.i] = y; this.i = (this.i + 1) & BORU_MASKE;
    return y;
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
  manifold: 0.45, manifoldYansima: -0.45, toplayici: 0.3, toplayiciYansima: 0.3, ana: 2.2, anaYansima: -0.55, borusonum: 0.55,
  darbe: 0.12, rolantiYuk: 0.25, duzensiz: 0.08, patlama: 0.1,
  susturucu: 900, oda: 0.25, acikEgzoz: 0.1,
  emme: 0.4, mekanik: 0.25, dizel: 0, turbo: 0, kazanc: 1,
};

class MotorIslemci extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'devir', defaultValue: 850, minValue: 0, maxValue: 16000, automationRate: 'k-rate' },
      { name: 'gaz', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor(secenek) {
    super();
    this.manifold = Array.from({ length: 12 }, () => new Boru());
    this.toplayici = [new Boru(), new Boru()];
    this.ana = new Boru(); this.oda = new Boru(); this.emmeBoru = new Boru();
    this.onceki = new Float32Array(12); this.genlik = new Float32Array(12); this.kayma = new Float32Array(12);
    this.tik = new Float32Array(12); this.dzl = new Float32Array(12);
    this.faz = 0; this.rpm = 850; this.gaz = 0; this.gazYavas = 0;
    this.s1 = 0; this.s2 = 0; this.e1 = 0; this.e2 = 0; this.m1 = 0; this.d1 = 0;
    this.dcx = 0; this.dcy = 0; this.pop = 0; this.boost = 0; this.bov = 0; this.tfaz = 0; this.kesik = false;
    this.aR = kat(25); this.aG = kat(18); this.aB = kat(1.2);
    this.ayarla((secenek && secenek.processorOptions && secenek.processorOptions.ayar) || VARSAYILAN);   // tarif kurulumda gelir, sonra port ile değişir
    this.port.onmessage = e => { if (e.data && e.data.ayar) this.ayarla(e.data.ayar); };
  }
  ayarla(a) {
    const A = Object.assign({}, VARSAYILAN, a);
    A.silindir = Math.max(1, Math.min(12, A.silindir | 0));
    const n = A.silindir;
    if (!Array.isArray(A.atesleme) || A.atesleme.length !== n) A.atesleme = Array.from({ length: n }, (_, i) => i / n);
    if (!Array.isArray(A.bank) || A.bank.length !== n) A.bank = Array.from({ length: n }, () => 0);
    if (!Array.isArray(A.manifoldOran) || A.manifoldOran.length !== n) A.manifoldOran = Array.from({ length: n }, () => 1);
    for (let c = 0; c < n; c++) this.manifold[c].ayar(A.manifold * A.manifoldOran[c], A.manifoldYansima, A.borusonum);
    this.toplayici[0].ayar(A.toplayici, A.toplayiciYansima, A.borusonum);
    this.toplayici[1].ayar(A.toplayici * 1.07, A.toplayiciYansima, A.borusonum);
    this.ana.ayar(A.ana, A.anaYansima, A.borusonum * 0.8);
    this.oda.ayar(0.18, 0.5, 0.35);
    this.emmeBoru.ayar(0.35, -0.5, 0.5);
    this.kS = kat(A.susturucu);
    this.olcek = A.kazanc * 1.0 / Math.pow(n, 0.6);   // çok silindirli motor daha gür, ama doğrusal değil
    this.A = A;
  }
  yeniCevrim(c, rpm, gaz) {
    const A = this.A;
    const geriVites = gaz < 0.05 && rpm > A.rolanti * 1.8;   // gaz kesik, motor freni
    let g = geriVites ? 0.1 : A.rolantiYuk + (1 - A.rolantiYuk) * gaz;
    const dz = A.duzensiz * (rpm < A.rolanti * 1.4 ? 1.8 : 1);   // rölantide yanma daha düzensiz
    g *= 1 + dz * gur();
    if (this.kesik && rnd() < 0.75) { g = 0; if (rnd() < A.patlama) this.pop = 1; }
    if (geriVites && rnd() < A.patlama * 0.12) this.pop = 0.6 + rnd() * 0.6;
    this.genlik[c] = Math.max(0, g);
    this.kayma[c] = dz * 0.004 * gur();   // ateşleme zamanı da biraz oynar
  }
  process(_, outputs, params) {
    const out = outputs[0] && outputs[0][0]; if (!out) return true;
    const A = this.A, n = A.silindir, N = out.length;
    const rpmH = params.devir[0], gazH = params.gaz[0];
    const kE1 = kat(220), kE2 = kat(2400), kM = kat(2500), kD = kat(3500);
    for (let s = 0; s < N; s++) {
      this.rpm += (rpmH - this.rpm) * this.aR;
      const gOnce = this.gaz; this.gaz += (gazH - this.gaz) * this.aG;
      const rpm = Math.max(0, this.rpm), gaz = this.gaz;
      if (rpm >= A.kesme) this.kesik = true; else if (rpm < A.kesme - 120) this.kesik = false;
      this.faz += rpm / 120 / sampleRate; if (this.faz >= 1) this.faz -= 1;

      let b0 = 0, b1 = 0, emmeP = 0, tik = 0, dzl = 0;
      for (let c = 0; c < n; c++) {
        let p = this.faz + A.atesleme[c] + this.kayma[c]; p -= Math.floor(p);
        const o = this.onceki[c];
        if (p < o) this.yeniCevrim(c, rpm, gaz);              // yeni çevrim başladı
        if (o < 0.25 && p >= 0.25) this.tik[c] = 1;            // egzoz supabı kapandı
        if (o < 0.5 && p >= 0.5) this.tik[c] = 0.7;            // emme supabı kapandı
        if (o < 0.75 && p >= 0.75) this.dzl[c] = this.genlik[c]; // sıkıştırma sonu: dizelde sert yanma
        this.onceki[c] = p;
        let e = 0;
        if (p < A.darbe) { const u = p / A.darbe, w = Math.sin(Math.PI * u); e = w * w * (1 - 0.6 * u) * this.genlik[c]; }
        const h = this.manifold[c].adim(e);
        if (A.bank[c]) b1 += h; else b0 += h;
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
      let y = sus * (1 - A.acikEgzoz) + ana * A.acikEgzoz * 0.6;
      // emme: bant geçiren gürültü
      const em = this.emmeBoru.adim(gur() * emmeP * (0.15 + gaz) * A.emme * 0.5);
      this.e1 += (em - this.e1) * kE2; this.e2 += (this.e1 - this.e2) * kE1;
      y += (this.e1 - this.e2) * 0.8;
      // mekanik: supap tıkırtısı + dişli hışırtısı (yüksek geçiren gürültü)
      const mg = gur() * (tik * 0.25 + 0.04 + rpm / A.kesme * 0.06) * A.mekanik;
      this.m1 += (mg - this.m1) * kM; y += (mg - this.m1) * 0.35;
      // dizel tıkırtısı
      if (A.dizel > 0) { const dg = gur() * dzl * A.dizel; this.d1 += (dg - this.d1) * kD; y += (dg - this.d1) * 0.6; }
      // turbo: basınç yük ve devirle yavaş dolar; gaz kesilince boşaltma vanası öter
      if (A.turbo > 0) {
        const hedef = gaz * Math.min(1, rpm / (A.kesme * 0.6));
        this.boost += (hedef - this.boost) * this.aB;
        if (gOnce - gaz > 0.0015 && this.boost > 0.35 && this.bov < 0.1) this.bov = this.boost;
        this.tfaz += (1800 + this.boost * 7000) / sampleRate; if (this.tfaz > 1) this.tfaz -= 1;
        y += Math.sin(2 * Math.PI * this.tfaz) * this.boost * this.boost * A.turbo * 0.03;
        if (this.bov > 0.001) { y += gur() * this.bov * A.turbo * 0.12; this.bov *= 0.99985; if (gaz > 0.3) this.bov *= 0.99; }
      }
      // DC engeli ve yumuşak doyum
      const x = y * this.olcek;
      this.dcy = x - this.dcx + 0.995 * this.dcy; this.dcx = x;
      out[s] = Math.tanh(this.dcy * 1.6) * 0.8;
    }
    for (let k = 1; k < outputs[0].length; k++) outputs[0][k].set(out);
    return true;
  }
}

registerProcessor('motor-islemci-1', MotorIslemci);
