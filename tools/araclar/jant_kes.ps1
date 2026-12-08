param([string]$src, [string]$out, [int]$hucre = 384)
# Higgsfield'ın 3×3 jant sayfasını (saydam PNG) oyunun jant atlasına çevirir (bkz. docs/araclar.md, "Tekerlekler").
#   ./jant_kes.ps1 <sayfa.png> <assets/araclar/jant.jpg> [384]
# Jantlar opak (alfa >= 160), çevrelerindeki parıltı yarı saydam. Her hücrede opak bölgenin sınırından dairenin merkezi ve
# yarıçapı bulunur; jant hedef hücreyi tam dolduracak biçimde (yarıçapın %99'u) kırpılıp ölçeklenir. Higgsfield jantları
# dikeyde ~%4 uzun çizdi: en ve boy ayrı ölçeklenir, elips tam daireye döner. Böylece oyundaki
# CircleGeometry'nin UV'si (dairenin kendisi) jantın kenarına tam oturur.
# Kare köşelerinde kalan parıltı oyunda örneklenmez (UV dairenin içinde). Çıktı: (3×hucre)² JPEG, hücreler soldan sağa, yukarıdan aşağı 0-8 (araclar.js JANT tablosu).
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices; using System.Text;
public static class Jant {
  public static string Kes(string src,string outp,int H){
    var b=new Bitmap(src); int W=b.Width,Hh=b.Height;
    var d=b.LockBits(new Rectangle(0,0,W,Hh),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb); var a=new byte[d.Stride*Hh]; Marshal.Copy(d.Scan0,a,0,a.Length); b.UnlockBits(d); int st=d.Stride;
    var o=new Bitmap(H*3,H*3,PixelFormat.Format24bppRgb); var g=Graphics.FromImage(o); g.Clear(Color.FromArgb(42,43,46));
    g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
    var rap=new StringBuilder();
    for(int r=0;r<3;r++)for(int c=0;c<3;c++){
      int x0=c*W/3,x1=(c+1)*W/3,y0=r*Hh/3,y1=(r+1)*Hh/3; int bx0=int.MaxValue,by0=int.MaxValue,bx1=-1,by1=-1;
      for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++) if(a[y*st+x*4+3]>=160){ if(x<bx0)bx0=x; if(x>bx1)bx1=x; if(y<by0)by0=y; if(y>by1)by1=y; }
      double cx=(bx0+bx1+1)/2.0, cy=(by0+by1+1)/2.0, rx=(bx1-bx0+1)/2.0*0.99, ry=(by1-by0+1)/2.0*0.99;
      rap.AppendFormat("{0}: merkez {1:0},{2:0} en {3} boy {4}  ",r*3+c,cx,cy,bx1-bx0+1,by1-by0+1);
      // kaynaktan alfayı atıp (parıltı kenara karışmasın) daireyi hedef hücreye çiz, sonra daire dışını sil
      var kare=new Bitmap(H,H,PixelFormat.Format32bppArgb); var kg=Graphics.FromImage(kare);
      kg.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; kg.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
      kg.DrawImage(b,new RectangleF(0,0,H,H),new RectangleF((float)(cx-rx),(float)(cy-ry),(float)(2*rx),(float)(2*ry)),GraphicsUnit.Pixel);
      var kd=kare.LockBits(new Rectangle(0,0,kare.Width,kare.Height),ImageLockMode.ReadWrite,PixelFormat.Format32bppArgb); var ka=new byte[kd.Stride*kare.Height]; Marshal.Copy(kd.Scan0,ka,0,ka.Length);
      for(int i=3;i<ka.Length;i+=4) ka[i]=255; Marshal.Copy(ka,0,kd.Scan0,ka.Length); kare.UnlockBits(kd);
      g.DrawImage(kare,new Rectangle(c*H,r*H,H,H));
    }
    var e=ImageCodecInfo.GetImageEncoders(); ImageCodecInfo j=null; foreach(var k in e) if(k.MimeType=="image/jpeg") j=k;
    var ep=new EncoderParameters(1); ep.Param[0]=new EncoderParameter(System.Drawing.Imaging.Encoder.Quality,90L); o.Save(outp,j,ep);
    return rap.ToString(); }
}
"@
[Jant]::Kes($src, $out, $hucre)
