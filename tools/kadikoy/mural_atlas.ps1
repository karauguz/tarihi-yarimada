# Mural atlası: 12 Higgsfield mural görselini (00.png … 11.png, 2:3 dikey) 2048×2048 atlasa dizer.
# 4 sütun × 3 satır, hücre 512×682. Hücrenin oranı (0,75) görselinkinden (0,67) geniş olduğu için
# görsel yukarıdan ve aşağıdan eşit kırpılır, yatayda gerilmez.
# Kullanım: powershell -File tools/kadikoy/mural_atlas.ps1 <görsel klasörü> assets/kadikoy/mural.jpg
param([string]$Klasor, [string]$Cikti)
Add-Type -AssemblyName System.Drawing
$A = 2048; $HW = 512; $HH = [int][math]::Floor($A / 3)
$atlas = New-Object System.Drawing.Bitmap $A, $A
$g = [System.Drawing.Graphics]::FromImage($atlas)
$g.Clear([System.Drawing.Color]::FromArgb(200, 198, 192))
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
for ($i = 0; $i -lt 12; $i++) {
  $yol = Join-Path $Klasor ('{0:D2}.png' -f $i); if (-not (Test-Path $yol)) { Write-Output "EKSIK $yol"; continue }
  $im = [System.Drawing.Image]::FromFile($yol)
  $kh = [int]($im.Width * $HH / $HW); $ky = [int](($im.Height - $kh) / 2)        # kırpma yüksekliği ve başı
  $hedef = New-Object System.Drawing.Rectangle (($i % 4) * $HW), ([math]::Floor($i / 4) * $HH), $HW, $HH
  $g.DrawImage($im, $hedef, (New-Object System.Drawing.Rectangle 0, $ky, $im.Width, $kh), [System.Drawing.GraphicsUnit]::Pixel)
  $im.Dispose()
}
$g.Dispose()
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 84L
if (Test-Path $Cikti) { Remove-Item $Cikti }
$atlas.Save($Cikti, $enc, $ep); $atlas.Dispose()
Write-Output "MURAL ATLASI $Cikti"
