param([string]$src, [string]$out, [int]$hucre = 384, [int]$pay = 8)
# Higgsfield'ın 3×3 iç mekân doku sayfasını oyunun iç mekân atlasına çevirir (bkz. docs/araclar.md, "İç mekân").
#   ./ic_kes.ps1 <sayfa.png> <assets/araclar/ic.jpg> [384] [8]
# Sayfa dokuz eşit kare hücre: her hücre kenarından $pay px içeriden kırpılır (komşu hücreyle karışan kenar atılır),
# $hucre px'e ölçeklenip aynı sırayla yerleştirilir. Hücreler soldan sağa, yukarıdan aşağı 0-8 (araclar.js IC_HUCRE).
Add-Type -AssemblyName System.Drawing
$b = [System.Drawing.Bitmap]::FromFile((Resolve-Path $src))
$o = New-Object System.Drawing.Bitmap ($hucre * 3), ($hucre * 3), ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($o)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$W = $b.Width / 3.0; $H = $b.Height / 3.0
for ($r = 0; $r -lt 3; $r++) { for ($c = 0; $c -lt 3; $c++) {
  $kaynak = New-Object System.Drawing.RectangleF ([float]($c * $W + $pay)), ([float]($r * $H + $pay)), ([float]($W - 2 * $pay)), ([float]($H - 2 * $pay))
  $hedef = New-Object System.Drawing.RectangleF ([float]($c * $hucre)), ([float]($r * $hucre)), ([float]$hucre), ([float]$hucre)
  $g.DrawImage($b, $hedef, $kaynak, [System.Drawing.GraphicsUnit]::Pixel)
} }
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$p = New-Object System.Drawing.Imaging.EncoderParameters 1
$p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]84)
$o.Save($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($out), $enc, $p)
$g.Dispose(); $o.Dispose(); $b.Dispose()
Write-Output ("yazildi: " + $out + " " + (Get-Item $out).Length + " bayt")

