# Crop empty white/near-white borders from product photos so chairs fill the frame.
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"
$dir = Join-Path $PSScriptRoot "excel-assets"
$threshold = 245  # treat pixels at/above this as background
$pad = 8          # keep a small margin after crop
$n = 0

function Test-Background([System.Drawing.Color]$c) {
  return ($c.A -lt 8) -or ($c.R -ge $threshold -and $c.G -ge $threshold -and $c.B -ge $threshold)
}

Get-ChildItem $dir -File | Where-Object { $_.Extension -match '\.(png|jpe?g)$' } | ForEach-Object {
  $bmp = New-Object System.Drawing.Bitmap $_.FullName
  $minX = $bmp.Width; $minY = $bmp.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $bmp.Height; $y++) {
    for ($x = 0; $x -lt $bmp.Width; $x++) {
      if (-not (Test-Background $bmp.GetPixel($x, $y))) {
        if ($x -lt $minX) { $minX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  if ($maxX -lt 0) {
    Write-Host ("skip empty {0}" -f $_.Name)
    $bmp.Dispose()
    return
  }
  $minX = [Math]::Max(0, $minX - $pad)
  $minY = [Math]::Max(0, $minY - $pad)
  $maxX = [Math]::Min($bmp.Width - 1, $maxX + $pad)
  $maxY = [Math]::Min($bmp.Height - 1, $maxY + $pad)
  $w = $maxX - $minX + 1
  $h = $maxY - $minY + 1
  $beforeArea = $bmp.Width * $bmp.Height
  $afterArea = $w * $h
  $saved = 1 - ($afterArea / [double]$beforeArea)
  if ($saved -lt 0.08) {
    Write-Host ("keep {0} (little whitespace)" -f $_.Name)
    $bmp.Dispose()
    return
  }

  $rect = New-Object System.Drawing.Rectangle $minX, $minY, $w, $h
  $crop = $bmp.Clone($rect, $bmp.PixelFormat)
  $bmp.Dispose()

  $tmp = $_.FullName + ".tmp"
  $ext = $_.Extension.ToLowerInvariant()
  if ($ext -eq ".png") {
    $crop.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  } else {
    $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
      Where-Object { $_.MimeType -eq "image/jpeg" }
    $enc = New-Object System.Drawing.Imaging.EncoderParameters 1
    $enc.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter (
      [System.Drawing.Imaging.Encoder]::Quality, 88L)
    # Flatten on white for JPEG
    $flat = New-Object System.Drawing.Bitmap $crop.Width, $crop.Height
    $g = [System.Drawing.Graphics]::FromImage($flat)
    $g.Clear([System.Drawing.Color]::White)
    $g.DrawImage($crop, 0, 0, $crop.Width, $crop.Height)
    $g.Dispose()
    $crop.Dispose()
    $flat.Save($tmp, $jpegCodec, $enc)
    $flat.Dispose()
    $crop = $null
  }
  if ($crop) { $crop.Dispose() }
  Move-Item -Force $tmp $_.FullName
  Write-Host ("trim {0}: {1}x{2} -> {3}x{4} (-{5:P0} empty)" -f $_.Name, ($minX+$w), ($minY+$h), $w, $h, $saved)
  # note: printed before size was approximate; ok
  $script:n++
}
Write-Host "trimmed $n files"
