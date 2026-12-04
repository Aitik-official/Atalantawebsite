# Upscale tiny Excel product thumbnails so card images look larger and sharper.
# Target: longest side = 800px. Overwrites files in scripts/excel-assets.
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"
$dir = Join-Path $PSScriptRoot "excel-assets"
$target = 800
$count = 0

Get-ChildItem $dir -File | Where-Object { $_.Extension -match '\.(png|jpe?g)$' } | ForEach-Object {
  $src = [System.Drawing.Image]::FromFile($_.FullName)
  $long = [Math]::Max($src.Width, $src.Height)
  if ($long -ge $target) {
    Write-Host ("skip {0} already {1}x{2}" -f $_.Name, $src.Width, $src.Height)
    $src.Dispose()
    return
  }
  $scale = $target / $long
  $nw = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
  $nh = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))
  $dst = New-Object System.Drawing.Bitmap $nw, $nh
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.DrawImage($src, 0, 0, $nw, $nh)
  $g.Dispose()
  $src.Dispose()

  $tmp = $_.FullName + ".tmp"
  $ext = $_.Extension.ToLowerInvariant()
  if ($ext -eq ".png") {
    $dst.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  } else {
    $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
      Where-Object { $_.MimeType -eq "image/jpeg" }
    $enc = New-Object System.Drawing.Imaging.EncoderParameters 1
    $enc.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter (
      [System.Drawing.Imaging.Encoder]::Quality, 88L)
    $dst.Save($tmp, $jpegCodec, $enc)
  }
  $dst.Dispose()
  Move-Item -Force $tmp $_.FullName
  Write-Host ("up {0} -> {1}x{2}" -f $_.Name, $nw, $nh)
  $script:count++
}
Write-Host "upscaled $count files"
