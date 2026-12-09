# Cephe atlası: 16 Higgsfield cephe karosunu (00.png … 15.png; her biri 1 pencere aralığı × 1 kat) tek atlasa dizer.
#  · Her karo yatay ve dikey yönde dikişsiz yapılır: kenardan M piksellik şerit, karşı kenarın devamıyla çapraz geçişle
#    harmanlanır (ortadaki pencereye dokunulmaz; kenarlar düz duvar olduğu için hayalet pencere oluşmaz).
#  · 4×4 hücre, hücre 512 px: içinde 448 px karo + her yanda 32 px sarmal dolgu (mip seviyelerinde komşu hücre sızmaz).
#  · Gece atlası: cam rengine yakın pikseller sıcak ışık olur (yarım çözünürlük).
# Kullanım: powershell -File tools/binalar/cephe_atlas.ps1 <karo klasörü> <assets/binalar>
param([string]$Klasor, [string]$Cikti)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Cephe {
  static byte[] Oku(Bitmap b, out int s){ var v=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadOnly,PixelFormat.Format24bppRgb); s=v.Stride; var a=new byte[s*b.Height]; Marshal.Copy(v.Scan0,a,0,a.Length); b.UnlockBits(v); return a; }
  static Bitmap Yaz(byte[] a,int w,int h,int s){ var b=new Bitmap(w,h,PixelFormat.Format24bppRgb); var v=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format24bppRgb);
    for(int y=0;y<h;y++)Marshal.Copy(a,y*s,v.Scan0+y*v.Stride,w*3); b.UnlockBits(v); return b; }
  // kenar harmanı: genişlik n'den n-m'ye iner; ilk m sütun A(n'+x) ile A(x) arasında geçer → sarmalda kesintisiz
  public static Bitmap Dikissiz(Bitmap k, int m){
    int s; var a=Oku(k,out s); int W=k.Width,H=k.Height,w=W-m,h=H-m; var o=new byte[w*3*h]; int os=w*3;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){
      double tx=x<m?(double)x/m:1, ty=y<m?(double)y/m:1;
      for(int c=0;c<3;c++){
        Func<int,int,double> A=(xx,yy)=>a[yy*s+xx*3+c];
        double r0=A(x,y)*tx+(x<m?A(w+x,y):0)*(1-tx);
        double r1=y<m?(A(x,h+y)*tx+(x<m?A(w+x,h+y):0)*(1-tx)):0;
        double p=r0*ty+r1*(1-ty);
        o[y*os+x*3+c]=(byte)Math.Max(0,Math.Min(255,Math.Round(p)));}}
    return Yaz(o,w,h,os);
  }
  static double[] Suz(double[] t,int W,int H,int r,bool en){ var u=new double[W*H]; var o=new double[W*H];
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){double m=en?1:0; for(int k=-r;k<=r;k++){double q=t[y*W+((x+k+W)%W)]; m=en?Math.Min(m,q):Math.Max(m,q);} u[y*W+x]=m;}
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){double m=en?1:0; for(int k=-r;k<=r;k++){double q=u[((y+k+H)%H)*W+x]; m=en?Math.Min(m,q):Math.Max(m,q);} o[y*W+x]=m;}
    return o; }
  // cam maskesi: cam rengine (karonun koyu-mavimsi piksellerinin ortalaması) yakın pikseller
  public static Bitmap Gece(Bitmap k){
    int s; var a=Oku(k,out s); int W=k.Width,H=k.Height; double R=0,G=0,B=0; int n=0;
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*s+x*3; int b=a[i],g=a[i+1],r=a[i+2]; double l=(r+g+b)/3.0; if(l<110&&b>r+6){R+=r;G+=g;B+=b;n++;}}
    if(n>0){R/=n;G/=n;B/=n;}
    // aday: cam rengine yakın ve mavi ≥ yeşil (yeşil kepenk, kırmızı tuğla elenir)
    var t=new double[W*H];
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*s+x*3; double d=Math.Sqrt(Math.Pow(a[i]-B,2)+Math.Pow(a[i+1]-G,2)+Math.Pow(a[i+2]-R,2));
      t[y*W+x]=(n>0&&a[i]>=a[i+1]-2)?Math.Max(0,Math.Min(1,(46-d)/18.0)):0;}
    // açma (aşındır + genişlet, 3 px): demir korkuluk, çerçeve kenarı gibi ince çizgiler söner, cam kalır
    t=Suz(Suz(t,W,H,3,true),W,H,3,false);
    var o=new byte[W*3*H]; int os=W*3;
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){double v=0.75+0.25*((double)y/H),q=t[y*W+x]; // cam altı biraz daha parlak
      int j=y*os+x*3; o[j]=(byte)(q*150*v); o[j+1]=(byte)(q*205*v); o[j+2]=(byte)(q*255*v);}  // BGR: sıcak sarı
    return Yaz(o,W,H,os);
  }
}
'@
function Kaydet($bmp,$yol,$q){ $enc=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'}
  $p=New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality,[long]$q); $bmp.Save($yol,$enc,$p) }
# Not: PowerShell değişken adlarında büyük-küçük harf ayrımı yok ($t ile $T aynı değişken)
function Hucre($g,$bmp,$i,$HB,$KB){ # karoyu hücreye sarmal dolguyla çiz
  $x0=($i%4)*$HB; $y0=[math]::Floor($i/4)*$HB; $P=($HB-$KB)/2
  for($dy=-1;$dy -le 1;$dy++){for($dx=-1;$dx -le 1;$dx++){
    $g.SetClip((New-Object System.Drawing.Rectangle $x0,$y0,$HB,$HB)); $g.DrawImage($bmp,[int]($x0+$P+$dx*$KB),[int]($y0+$P+$dy*$KB),$KB,$KB)}}
  $g.ResetClip() }
$HC=512; $KT=448
$gun=New-Object System.Drawing.Bitmap ($HC*4),($HC*4); $gg=[System.Drawing.Graphics]::FromImage($gun); $gg.InterpolationMode='HighQualityBicubic'; $gg.Clear([System.Drawing.Color]::White)
$gec=New-Object System.Drawing.Bitmap ($HC*2),($HC*2); $ge=[System.Drawing.Graphics]::FromImage($gec); $ge.InterpolationMode='HighQualityBicubic'; $ge.Clear([System.Drawing.Color]::Black)
for($i=0;$i -lt 16;$i++){
  $yol=Join-Path $Klasor ('{0:D2}.png' -f $i); if(-not (Test-Path $yol)){ Write-Output "EKSIK $yol"; continue }
  $k=[System.Drawing.Bitmap]::FromFile($yol); $kk=New-Object System.Drawing.Bitmap $k,1024,1024; $k.Dispose()
  $d=[Cephe]::Dikissiz($kk,32); $kk.Dispose()
  $kr=New-Object System.Drawing.Bitmap $d,$KT,$KT; $d.Dispose()
  Hucre $gg $kr $i $HC $KT
  $n=[Cephe]::Gece($kr); $ns=New-Object System.Drawing.Bitmap $n,($KT/2),($KT/2); Hucre $ge $ns $i ($HC/2) ($KT/2); $n.Dispose(); $ns.Dispose(); $kr.Dispose()
}
$gg.Dispose(); $ge.Dispose()
Kaydet $gun (Join-Path $Cikti 'cephe.jpg') 84; Kaydet $gec (Join-Path $Cikti 'cephe_gece.jpg') 80
Write-Output "CEPHE ATLASI $Cikti"
