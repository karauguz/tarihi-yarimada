param([string]$cmd, [string]$src, [string]$outPng, [string]$outJson, [int]$hedef = 360)
# Higgsfield'ın 4×3 dövüşçü sprite sayfasını (saydam PNG) oyunun atlasına çevirir (bkz. docs/dovus.md).
#   ./sprite_kes.ps1 alfa <sayfa.png>                              alfa dağılımı
#   ./sprite_kes.ps1 kes  <sayfa.png> <atlas.png> <kareler.json> [360]
# Sayfa saydamlıktan bağlı parçalara bölünür (ızgaraya güvenilmez: tekme hücre sınırını aşabilir).
# 12 parça çıkmazsa satır sınırlarında en ince yerden kesilip yeniden denenir. Parçalar satır/sütun
# sırasıyla tek sıra atlasa dizilir; ölçek, ilk karenin (duruş) boyu 360 px olacak biçimde hepsine aynı.
# Alfası 56'nın altındaki parıltı silinir. Çapa: ayakların (alt %8) yatay ortası, taban çizgisi;
# yerde yatan karede (10.) kutunun ortası. JSON: {olcek, kare:[[x,y,genişlik,yükseklik,çapaX,çapaY]×12], boy}.
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Imaging; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text; using System.Linq;
public static class Spr {
  public static byte[] Px(Bitmap b){ var d=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb); var a=new byte[d.Stride*b.Height]; Marshal.Copy(d.Scan0,a,0,a.Length); b.UnlockBits(d); return a; }
  public static string Alfa(string p){ var b=new Bitmap(p); var a=Px(b); int[] h=new int[5]; for(int i=3;i<a.Length;i+=4){int v=a[i]; h[v==0?0:v<64?1:v<192?2:v<255?3:4]++;} return "0:"+h[0]+" <64:"+h[1]+" <192:"+h[2]+" <255:"+h[3]+" 255:"+h[4]; }
  public class Par { public int x0,y0,x1,y1,n; public double cx,cy; }
  public static List<Par> Parcala(byte[] a,int W,int H,int esik,int blok,bool satirKes){
    int gw=(W+blok-1)/blok, gh=(H+blok-1)/blok; var g=new bool[gw*gh];
    for(int y=0;y<H;y++)for(int x=0;x<W;x++) if(a[(y*W+x)*4+3]>=esik) g[(y/blok)*gw+x/blok]=true;
    // genişlet (kopuk el/ayak birleşsin)
    var g2=new bool[gw*gh]; for(int y=0;y<gh;y++)for(int x=0;x<gw;x++) if(g[y*gw+x]) for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int xx=x+dx,yy=y+dy; if(xx>=0&&yy>=0&&xx<gw&&yy<gh) g2[yy*gw+xx]=true;}
    // yedek: satır sınırları çevresinde (H/3, 2H/3 ±%12) en az dolu ızgara satırını boşalt
    if(satirKes) for(int r=1;r<3;r++){ int m=gh*r/3, d=gh*12/100, en=-1, enN=int.MaxValue; for(int y=m-d;y<=m+d;y++){int n=0; for(int x=0;x<gw;x++) if(g2[y*gw+x]) n++; if(n<enN){enN=n;en=y;}} for(int x=0;x<gw;x++){g2[en*gw+x]=false; g[en*gw+x]=false;} }
    var lab=new int[gw*gh]; var L=new List<Par>(); int id=0; var st=new Stack<int>();
    for(int i=0;i<gw*gh;i++){ if(!g2[i]||lab[i]!=0) continue; id++; var p=new Par{x0=int.MaxValue,y0=int.MaxValue,x1=-1,y1=-1}; st.Push(i); lab[i]=id;
      while(st.Count>0){int k=st.Pop(),x=k%gw,y=k/gw; if(g[k]){p.n++; p.cx+=x; p.cy+=y; p.x0=Math.Min(p.x0,x);p.y0=Math.Min(p.y0,y);p.x1=Math.Max(p.x1,x);p.y1=Math.Max(p.y1,y);}
        foreach(int q in new[]{k-1,k+1,k-gw,k+gw}){ if(q<0||q>=gw*gh) continue; if((q==k-1&&x==0)||(q==k+1&&x==gw-1)) continue; if(g2[q]&&lab[q]==0){lab[q]=id; st.Push(q);} } }
      if(p.n>0){p.cx/=p.n;p.cy/=p.n; p.x0*=blok;p.y0*=blok;p.x1=Math.Min(W-1,p.x1*blok+blok-1);p.y1=Math.Min(H-1,p.y1*blok+blok-1); L.Add(p);} }
    return L; }
  public static string Kes(string src,string outPng,int hedef){
    var b=new Bitmap(src); int W=b.Width,H=b.Height; var a=Px(b);
    var L=Parcala(a,W,H,128,4,false); int enb=L.Max(p=>p.n); L=L.Where(p=>p.n>enb*0.12).ToList();
    if(L.Count!=12){ L=Parcala(a,W,H,128,4,true); enb=L.Max(p=>p.n); L=L.Where(p=>p.n>enb*0.12).ToList(); }
    var sb=new StringBuilder(); if(L.Count!=12){ sb.Append("PARCA "+L.Count+": "); foreach(var p in L) sb.Append("["+p.x0+","+p.y0+","+p.x1+","+p.y1+" n"+p.n+"] "); return "HATA "+sb; }
    // satırlara ayır: merkez y'ye göre sırala, 4'erli grupla, her grubu x'e göre sırala
    var sir=L.OrderBy(p=>p.y1).ToList(); var son=new List<Par>(); for(int r=0;r<3;r++) son.AddRange(sir.Skip(r*4).Take(4).OrderBy(p=>p.cx));
    // ölçek: ilk karenin (duruş) boyu hedef piksele
    double s=(double)hedef/(son[0].y1-son[0].y0+1);
    int pad=4; var rects=new List<Rectangle>(); int ax=0,maxH=0; var cer=new List<int[]>();
    foreach(var p in son){ int w=(int)Math.Ceiling((p.x1-p.x0+1)*s)+pad*2, h=(int)Math.Ceiling((p.y1-p.y0+1)*s)+pad*2; rects.Add(new Rectangle(ax,0,w,h)); ax+=w; maxH=Math.Max(maxH,h); }
    var o=new Bitmap(ax,maxH,PixelFormat.Format32bppArgb); var gr=Graphics.FromImage(o); gr.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; gr.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality; gr.CompositingMode=System.Drawing.Drawing2D.CompositingMode.SourceCopy;
    var js=new StringBuilder("{\"olcek\":"+s.ToString("0.####",System.Globalization.CultureInfo.InvariantCulture)+",\"kare\":[");
    for(int i=0;i<12;i++){ var p=son[i]; var r=rects[i];
      // yalnız bu parçanın pikselleri (komşu parçadan taşan olmasın): maske kopyası
      var c=new Bitmap(p.x1-p.x0+1,p.y1-p.y0+1,PixelFormat.Format32bppArgb); var cd=c.LockBits(new Rectangle(0,0,c.Width,c.Height),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb); var ca=new byte[cd.Stride*c.Height];
      for(int y=0;y<c.Height;y++)for(int x=0;x<c.Width;x++){int si=((p.y0+y)*W+p.x0+x)*4,di=y*cd.Stride+x*4; if(a[si+3]<56) continue; for(int k=0;k<4;k++) ca[di+k]=a[si+k];}
      Marshal.Copy(ca,0,cd.Scan0,ca.Length); c.UnlockBits(cd);
      int top0=maxH-r.Height; gr.DrawImage(c,new Rectangle(r.X+pad,top0+pad,r.Width-pad*2,r.Height-pad*2));
      // çapa: alt %8'deki opak piksellerin x ortası
      int yb=p.y1-(int)((p.y1-p.y0)*0.08); double sx=0; int sn=0; for(int y=yb;y<=p.y1;y++)for(int x=p.x0;x<=p.x1;x++) if(a[(y*W+x)*4+3]>=128){sx+=x;sn++;}
      double fx= (i==9)? (p.x0+p.x1)/2.0 : (sn>0? sx/sn : (p.x0+p.x1)/2.0);
      int cx=(int)Math.Round(r.X+pad+(fx-p.x0)*s); int top=maxH-r.Height;
      js.Append((i>0?",":"")+"["+r.X+","+top+","+r.Width+","+r.Height+","+(cx-r.X)+","+(r.Height-pad)+"]"); }
    js.Append("],\"boy\":"+(int)Math.Round((son[0].y1-son[0].y0+1)*s)+"}");
    o.Save(outPng,ImageFormat.Png); return js.ToString(); }
}
"@
if ($cmd -eq 'alfa') { [Spr]::Alfa($src) }
elseif ($cmd -eq 'kes') { $j = [Spr]::Kes($src, $outPng, $hedef); if ($j.StartsWith('HATA')) { $j } else { [IO.File]::WriteAllText($outJson, $j); $j } }

