# Yol boyası atlası: Higgsfield'ın "asfalt üstünde yatay beyaz çizgi" karelerinden saydam, uzunlamasına dikişsiz şeritler.
# Her kare için: çizgi bandı satır parlaklığından bulunur, üstüne ve altına pay bırakılarak kırpılır; asfalt saydam olur
# (alfa = parlaklığın asfalt ile boya arasındaki yeri); renk boya beyazı, kirli yerlerde hafif koyulaşır.
# Sonra en x boy hücresine küçültülür (uzunlamasına sıkışma: aşınma lekeleri çizgi boyunca uzar, doğal durur) ve
# uçları çapraz geçişle birleştirilir (u yönünde tekrarlanabilir). Kareler alt alta tek PNG'ye dizilir.
# assets/zemin/cizgi.png için kareler (Higgsfield, gpt_image_2_6, quality max, 2k, 3:2; kare başına 7 kredi):
#  1 çizgi: "Top-down orthographic close-up photograph of a single straight white thermoplastic road marking line painted
#    on dark grey asphalt. The white line runs perfectly horizontally across the entire image ..., centered vertically, its
#    thickness exactly one third of the image height, constant width. Realistic light wear: slightly rough chipped edges,
#    fine hairline cracks, ... faint grey tire grime. Uniform flat overcast lighting, no shadows, no perspective, no text"
#  2 zebra: aynı komut, "a single straight white road paint stripe of a pedestrian zebra crossing ..., heavily worn by
#    car tires ... many small patches where the paint is worn off ..., grey tire grime streaks along the stripe"
# Kullanım: powershell -File tools/zemin/cizgi.ps1 <çıktı.png> <kare1.png> [kare2.png ...] [-En 1024] [-Boy 128]
param([Parameter(Mandatory, Position = 0)][string]$Cikti, [Parameter(Mandatory, Position = 1, ValueFromRemainingArguments)][string[]]$Kareler, [int]$En = 1024, [int]$Boy = 128)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Cizgi {
  static byte[] Oku(Bitmap b, out int s){ var v=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
    s=v.Stride; var a=new byte[s*b.Height]; Marshal.Copy(v.Scan0,a,0,a.Length); b.UnlockBits(v); return a; }
  public static Bitmap Serit(Bitmap k, int en, int boy, out string bilgi){
    int W=k.Width,H=k.Height,s; var a=Oku(k,out s);
    Func<int,int,double> L=(x,y)=>{int i=y*s+x*4; return (a[i]+a[i+1]+a[i+2])/3.0;};
    // satır ortalamaları; çizgi bandı = eşiğin üstündeki en uzun satır dizisi
    var R=new double[H]; double mn=999,mx=0;
    for(int y=0;y<H;y++){double t=0; for(int x=0;x<W;x+=2)t+=L(x,y); R[y]=t/((W+1)/2); mn=Math.Min(mn,R[y]); mx=Math.Max(mx,R[y]);}
    double e=(mn+mx)/2; int bu=0,bb=0,cu=-1;
    for(int y=0;y<=H;y++){ bool ust=y<H&&R[y]>e; if(ust&&cu<0)cu=y; if(!ust&&cu>=0){ if(y-cu>bb-bu){bu=cu;bb=y;} cu=-1; } }
    int bant=bb-bu, pay=(int)(bant*0.3), y0=Math.Max(0,bu-pay), y1=Math.Min(H,bb+pay);
    // asfalt ve boya düzeyi: bant dışı satırların ortalaması, bant içi parlaklığın %90'lık dilimi
    double A=0; int na=0; for(int y=0;y<H;y++) if(y<bu-pay/2||y>=bb+pay/2){A+=R[y];na++;} A=na>0?A/na:mn;
    var hist=new int[256]; int nb=0; for(int y=bu;y<bb;y++)for(int x=0;x<W;x+=2){hist[(int)L(x,y)]++;nb++;}
    int top=0,P=255; for(int v=255;v>=0;v--){top+=hist[v]; if(top>=nb*0.10){P=v;break;}}
    bilgi=string.Format("bant {0}-{1} ({2} px) asfalt {3:0} boya {4}",bu,bb,bant,A,P);
    int h=y1-y0; var o=new Bitmap(W,h,PixelFormat.Format32bppArgb); int so; var ob=Oku(o,out so);
    for(int y=0;y<h;y++)for(int x=0;x<W;x++){
      double l=L(x,y+y0), t=(l-A-12)/Math.Max(20,P-A-24); t=Math.Min(1,Math.Max(0,t)); t=t*t*(3-2*t); if(t<0.12)t=0;
      double k2=Math.Min(1,Math.Max(0.78,l/P)); int j=y*so+x*4;
      ob[j]=(byte)(226*k2); ob[j+1]=(byte)(236*k2); ob[j+2]=(byte)(240*k2); ob[j+3]=(byte)(255*t); }
    var vv=o.LockBits(new Rectangle(0,0,W,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb); Marshal.Copy(ob,0,vv.Scan0,ob.Length); o.UnlockBits(vv);
    // küçült (geçiş payı kadar geniş), sonra uçları çapraz geçişle birleştir
    int F=en/6; var b=new Bitmap(en+F,boy,PixelFormat.Format32bppArgb);
    using(var g=Graphics.FromImage(b)){ g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
      using(var ia=new ImageAttributes()){ ia.SetWrapMode(System.Drawing.Drawing2D.WrapMode.TileFlipXY); g.DrawImage(o,new Rectangle(0,0,en+F,boy),0,0,W,h,GraphicsUnit.Pixel,ia);} }
    int sb; var bb2=Oku(b,out sb); var c=new Bitmap(en,boy,PixelFormat.Format32bppArgb); int sc; var cb=Oku(c,out sc);
    for(int y=0;y<boy;y++)for(int x=0;x<en;x++){ double w=x<F?(x+0.5)/F:1; int i=y*sb+x*4, j=y*sb+(x+en)*4, q=y*sc+x*4;
      for(int ch=0;ch<4;ch++){ double p=bb2[i+ch]*w+(x<F?bb2[j+ch]*(1-w):0); cb[q+ch]=(byte)Math.Round(p); } }
    var vc=c.LockBits(new Rectangle(0,0,en,boy),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb); Marshal.Copy(cb,0,vc.Scan0,cb.Length); c.UnlockBits(vc);
    o.Dispose(); b.Dispose(); return c;
  }
}
'@
$atlas = New-Object System.Drawing.Bitmap $En, ($Boy * $Kareler.Count), ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($atlas); $g.CompositingMode = 'SourceCopy'
for ($i = 0; $i -lt $Kareler.Count; $i++) {
  $k = New-Object System.Drawing.Bitmap $Kareler[$i]; $bilgi = ''
  $s = [Cizgi]::Serit($k, $En, $Boy, [ref]$bilgi); "$($Kareler[$i]): $bilgi"
  $g.DrawImage($s, 0, $i * $Boy, $En, $Boy); $s.Dispose(); $k.Dispose()
}
$g.Dispose()
$gecici = [System.IO.Path]::GetTempFileName() + '.png'
$atlas.Save($gecici, [System.Drawing.Imaging.ImageFormat]::Png); $atlas.Dispose()
Copy-Item $gecici $Cikti -Force; Remove-Item $gecici
"CIZGI $Cikti $En x $($Boy * $Kareler.Count)"
