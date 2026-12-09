# Kadıköy gece atlası: cephe.jpg'deki her karonun pencere dikdörtgenini yakar.
# Kadıköy karolarında camın arkası açık renk perde olduğu için binalar/cephe_atlas.ps1'in koyu cam aramasi işe yaramaz;
# pencere yerleri burada elle verilir (karo içinde 0..1 oranı: x0,y0,x1,y1).
# Kullanım: powershell -File tools/kadikoy/gece_maske.ps1 assets/kadikoy/cephe.jpg assets/kadikoy/cephe_gece.jpg
param([string]$Gunduz, [string]$Gece)
Add-Type -AssemblyName System.Drawing
$Pencere = @{
  0=@(0.32,0.18,0.68,0.88); 1=@(0.30,0.13,0.70,0.88); 2=@(0.33,0.23,0.66,0.72); 3=@(0.37,0.16,0.63,0.78)
  4=@(0.31,0.15,0.68,0.83); 5=@(0.16,0.26,0.84,0.75); 6=@(0.09,0.29,0.92,0.65); 7=@(0.11,0.17,0.89,0.66)
  8=@(0.21,0.25,0.79,0.79); 9=@(0.26,0.08,0.75,0.94)
}
$src = New-Object System.Drawing.Bitmap $Gunduz
$S = 1024; $k = $src.Width / $S              # gece atlası gündüzün yarısı
$out = New-Object System.Drawing.Bitmap $S, $S
$g = [System.Drawing.Graphics]::FromImage($out); $g.Clear([System.Drawing.Color]::Black); $g.Dispose()
$HC = $S/4; $PAD = $HC/16; $KT = $HC - 2*$PAD   # hücre 256: 16 px dolgu + 224 px karo
foreach ($c in $Pencere.Keys) {
  $r = $Pencere[$c]; $cx = ($c % 4) * $HC + $PAD; $cy = [math]::Floor($c / 4) * $HC + $PAD
  $x0 = [int]($cx + $r[0]*$KT); $x1 = [int]($cx + $r[2]*$KT); $y0 = [int]($cy + $r[1]*$KT); $y1 = [int]($cy + $r[3]*$KT)
  for ($y = $y0; $y -lt $y1; $y++) { for ($x = $x0; $x -lt $x1; $x++) {
    $px = $src.GetPixel([int]($x*$k), [int]($y*$k)); $l = ($px.R*0.3 + $px.G*0.59 + $px.B*0.11) / 255
    $v = 0.35 + 0.65*$l                          # perde açıksa daha parlak, kasa ve parmaklık koyu kalır
    if ($l -lt 0.22) { $v = 0.05 }               # demir korkuluk ve koyu kasa sönük
    if ($c -eq 1) { $v = 0.85 }                  # 1: koyu cam, perde yok; düz yanar
    $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb([int](255*$v), [int](205*$v), [int](150*$v)))
  } }
}
$src.Dispose()
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 80L
if (Test-Path $Gece) { Remove-Item $Gece }
$out.Save($Gece, $enc, $ep); $out.Dispose()
Write-Output "GECE ATLASI $Gece"
