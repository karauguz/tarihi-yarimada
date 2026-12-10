# Kahvehane görsellerini Higgsfield çıktısından oyuna hazırlar (Windows PowerShell, System.Drawing).
# Kullanım: ./tools/kahve/gorsel_isle.ps1 <ham klasör> [assets/kahve]
# Ham klasörde şu adlar beklenir: salon.png tavla.png batak.png okey.png portre.png logo.png simge.png ceviz.png cuha.png kartsirt.png
param([Parameter(Mandatory)][string]$Ham,[string]$Cikis = "assets/kahve")
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $Cikis | Out-Null
$jpg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
function Kaydet-Jpg($bmp, $yol, $q) { $p = New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$q); $bmp.Save($yol, $jpg, $p) }
function Yeni-Tuval($w, $h) { $b = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb); $g = [System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'; $g.SmoothingMode = 'HighQuality'; return @($b, $g) }
# kaynaktan (x,y,w,h) bölgesini hedef boyuta çizer
function Get-Kirpik($kaynak, $x, $y, $w, $h, $hw, $hh) { $t = Yeni-Tuval $hw $hh; $t[1].DrawImage($kaynak, (New-Object System.Drawing.Rectangle 0, 0, $hw, $hh), (New-Object System.Drawing.Rectangle $x, $y, $w, $h), 'Pixel'); $t[1].Dispose(); return $t[0] }
function Open-HamGorsel($ad) { return [System.Drawing.Image]::FromFile((Resolve-Path (Join-Path $Ham $ad)).Path) }
# saydam görselin dolu sınırı
function Dolu-Sinir($bmp) { $x0 = $bmp.Width; $y0 = $bmp.Height; $x1 = 0; $y1 = 0
  for ($y = 0; $y -lt $bmp.Height; $y += 2) { for ($x = 0; $x -lt $bmp.Width; $x += 2) { if ($bmp.GetPixel($x, $y).A -gt 12) { if ($x -lt $x0) { $x0 = $x }; if ($x -gt $x1) { $x1 = $x }; if ($y -lt $y0) { $y0 = $y }; if ($y -gt $y1) { $y1 = $y } } } }
  return @([Math]::Max(0, $x0 - 4), [Math]::Max(0, $y0 - 4), [Math]::Min($bmp.Width - 1, $x1 + 4), [Math]::Min($bmp.Height - 1, $y1 + 4)) }

# --- sahneler
foreach ($s in @(@('salon', 1920, 0), @('tavla', 1600, 0), @('okey', 1600, 0), @('batak', 1600, 0.022))) {
  $img = Open-HamGorsel ($s[0] + '.png'); $k = [int]($img.Width * $s[2]); $ky = [int]($img.Height * $s[2])
  $w = $img.Width - 2 * $k; $h = $img.Height - 2 * $ky; $hw = $s[1]; $hh = [int]($h * $hw / $w)
  $b = Get-Kirpik $img $k $ky $w $h $hw $hh; Kaydet-Jpg $b (Join-Path $Cikis ($s[0] + '.jpg')) 80; $b.Dispose(); $img.Dispose() }

# --- portreler: 3×2 ızgaradaki daireler, 256'lık 6 kare yan yana
$img = Open-HamGorsel 'portre.png'; $cw = $img.Width / 3; $ch = $img.Height / 2; $kare = [int]($ch * 0.90)
$t = Yeni-Tuval (256 * 6) 256
for ($i = 0; $i -lt 6; $i++) { $cx = ($i % 3) * $cw + $cw / 2; $cy = [Math]::Floor($i / 3) * $ch + $ch / 2
  $t[1].DrawImage($img, (New-Object System.Drawing.Rectangle ($i * 256), 0, 256, 256), (New-Object System.Drawing.Rectangle ([int]($cx - $kare / 2)), ([int]($cy - $kare / 2)), $kare, $kare), 'Pixel') }
$t[1].Dispose(); Kaydet-Jpg $t[0] (Join-Path $Cikis 'mudavimler.jpg') 84; $t[0].Dispose(); $img.Dispose()

# --- logo: dolu sınırına kırp, 720 genişlik
$img = New-Object System.Drawing.Bitmap (Join-Path $Ham 'logo.png'); $s = Dolu-Sinir $img; $w = $s[2] - $s[0]; $h = $s[3] - $s[1]
$b = Get-Kirpik $img $s[0] $s[1] $w $h 720 ([int]($h * 720 / $w)); $b.Save((Join-Path $Cikis 'logo.png'), [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose(); $img.Dispose()

# --- simgeler: 4×2 ızgara, her hücre 128 (512×256), CSS maskesi
$img = Open-HamGorsel 'simge.png'; $cw = $img.Width / 4; $ch = $img.Height / 2; $kare = [Math]::Min($cw, $ch)
$t = Yeni-Tuval 512 256
for ($i = 0; $i -lt 8; $i++) { $cx = ($i % 4) * $cw + $cw / 2; $cy = [Math]::Floor($i / 4) * $ch + $ch / 2
  $t[1].DrawImage($img, (New-Object System.Drawing.Rectangle (($i % 4) * 128), ([Math]::Floor($i / 4) * 128), 128, 128), (New-Object System.Drawing.Rectangle ([int]($cx - $kare / 2)), ([int]($cy - $kare / 2)), ([int]$kare), ([int]$kare)), 'Pixel') }
$t[1].Dispose(); $t[0].Save((Join-Path $Cikis 'simgeler.png'), [System.Drawing.Imaging.ImageFormat]::Png); $t[0].Dispose(); $img.Dispose()

# --- dokular ve kart sırtı
$img = Open-HamGorsel 'ceviz.png'; $b = Get-Kirpik $img 0 0 $img.Width $img.Height 1024 1024; Kaydet-Jpg $b (Join-Path $Cikis 'ceviz.jpg') 82; $b.Dispose(); $img.Dispose()
$img = Open-HamGorsel 'cuha.png'; $b = Get-Kirpik $img 0 0 $img.Width $img.Height 512 512; Kaydet-Jpg $b (Join-Path $Cikis 'cuha.jpg') 80; $b.Dispose(); $img.Dispose()
$img = Open-HamGorsel 'kartsirt.png'; $b = Get-Kirpik $img 0 0 $img.Width $img.Height 240 360; Kaydet-Jpg $b (Join-Path $Cikis 'kart-sirt.jpg') 86; $b.Dispose(); $img.Dispose()
Get-ChildItem $Cikis | ForEach-Object { '{0,-16} {1,8:N0} bayt' -f $_.Name, $_.Length }
