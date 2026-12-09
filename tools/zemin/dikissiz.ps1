# Zemin dokusunu dikişsiz (tekrarlanabilir) yapar ve küçültür.
# Yöntem: görüntü yarım kaydırılır (dikiş ortaya gelir, kenarlar kesintisiz olur); orta bölgede özgün görüntü,
# kenarlara doğru kaydırılmış kopya kullanılır. Ayrıca iri ölçekli parlaklık dalgası bastırılır (tekrar izi azalır).
# Kullanım: powershell -File tools/zemin/dikissiz.ps1 <girdi.png> <çıktı.jpg> [boyut=512] [kalite=86]
# Atlas: -Izgara 4 her hücreyi ayrı ayrı dikişsiz yapar; -Atla '13' verilen hücreleri olduğu gibi bırakır (nesne resmi).
param([string]$Girdi, [string]$Cikti, [int]$Boyut = 512, [int]$Kalite = 86, [int]$Izgara = 1, [string]$Atla = '')
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Dikissiz {
  static double Agir(double u){ double d=Math.Abs(u-0.5)*2; double t=Math.Min(1,Math.Max(0,(d-0.35)/0.6)); return t*t*(3-2*t); }
  public static Bitmap Yap(Bitmap kaynak, int n){
    var b=new Bitmap(n,n,PixelFormat.Format24bppRgb);
    using(var g=Graphics.FromImage(b)){ g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.DrawImage(kaynak,0,0,n,n); }
    var r=new Rectangle(0,0,n,n); var v=b.LockBits(r,ImageLockMode.ReadWrite,PixelFormat.Format24bppRgb);
    int s=v.Stride; var a=new byte[s*n]; Marshal.Copy(v.Scan0,a,0,a.Length);
    // iri ölçekli parlaklık: n/4'lük kutu ortalaması, genel ortalamaya çekilir
    double[] L=new double[n*n]; double top=0;
    for(int y=0;y<n;y++)for(int x=0;x<n;x++){int i=y*s+x*3; double l=(a[i]+a[i+1]+a[i+2])/3.0; L[y*n+x]=l; top+=l;}
    double ort=top/(n*n); int R=n/8; double[] M=Bulanik(L,n,R);
    var o=new byte[a.Length];
    for(int y=0;y<n;y++)for(int x=0;x<n;x++){
      int x2=(x+n/2)%n, y2=(y+n/2)%n; double w=Math.Max(Agir((x+0.5)/n),Agir((y+0.5)/n));
      int i=y*s+x*3, j=y2*s+x2*3; double k1=ort/Math.Max(8,M[y*n+x]), k2=ort/Math.Max(8,M[y2*n+x2]);
      k1=1+(k1-1)*0.8; k2=1+(k2-1)*0.8;
      for(int c=0;c<3;c++){ double p=a[i+c]*k1*(1-w)+a[j+c]*k2*w; o[i+c]=(byte)Math.Max(0,Math.Min(255,Math.Round(p))); }
    }
    Marshal.Copy(o,0,v.Scan0,o.Length); b.UnlockBits(v); return b;
  }
  static double[] Bulanik(double[] L,int n,int R){ // sarmal kutu bulanıklığı (iki geçiş)
    var t=new double[n*n]; var u=new double[n*n];
    for(int y=0;y<n;y++){double s=0; for(int k=-R;k<=R;k++)s+=L[y*n+((k%n)+n)%n]; for(int x=0;x<n;x++){t[y*n+x]=s/(2*R+1); s+=L[y*n+(x+R+1)%n]-L[y*n+((x-R)%n+n)%n];}}
    for(int x=0;x<n;x++){double s=0; for(int k=-R;k<=R;k++)s+=t[(((k%n)+n)%n)*n+x]; for(int y=0;y<n;y++){u[y*n+x]=s/(2*R+1); s+=t[((y+R+1)%n)*n+x]-t[(((y-R)%n+n)%n)*n+x];}}
    return u;
  }
}
'@
$k = [System.Drawing.Image]::FromFile((Resolve-Path $Girdi))
if ($Izgara -le 1) { $b = [Dikissiz]::Yap($k, $Boyut) }
else {
  $atla = @($Atla -split ',' | Where-Object { $_ -ne '' } | ForEach-Object { [int]$_ })
  $b = New-Object System.Drawing.Bitmap $Boyut, $Boyut; $g = [System.Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode = 'HighQualityBicubic'
  $hk = $k.Width / $Izgara; $hc = [int]($Boyut / $Izgara)
  for ($h = 0; $h -lt $Izgara * $Izgara; $h++) {
    $i = $h % $Izgara; $j = [math]::Floor($h / $Izgara)
    $r = New-Object System.Drawing.Rectangle ([int]($i * $hk)), ([int]($j * $hk)), ([int]$hk), ([int]$hk)
    $parca = ([System.Drawing.Bitmap]$k).Clone($r, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    if ($atla -contains $h) { $g.DrawImage($parca, $i * $hc, $j * $hc, $hc, $hc) }
    else { $d = [Dikissiz]::Yap($parca, $hc); $g.DrawImage($d, $i * $hc, $j * $hc, $hc, $hc); $d.Dispose() }
    $parca.Dispose()
  }
  $g.Dispose()
}
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Kalite)
$b.Save($Cikti, $enc, $p); $k.Dispose(); $b.Dispose()
Write-Output "DIKISSIZ $Cikti $Boyut"
