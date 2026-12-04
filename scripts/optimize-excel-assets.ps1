# Convert upscaled PNG product photos to JPEG for faster page loads.
# Keeps the same stem so MongoDB upload ids stay unchanged.
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"
$dir = Join-Path $PSScriptRoot "excel-assets"
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq "image/jpeg" }
$n = 0

Get-ChildItem $dir -File -Filter *.png | ForEach-Object {
  $src = [System.Drawing.Image]::FromFile($_.FullName)
  # Flatten onto white so JPEG has no transparency artifacts.
  $flat = New-Object System.Drawing.Bitmap $src.Width, $src.Height
  $g = [System.Drawing.Graphics]::FromImage($flat)
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($src, 0, 0, $src.Width, $src.Height)
  $g.Dispose()
  $src.Dispose()

  $out = [System.IO.Path]::ChangeExtension($_.FullName, ".jpg")
  $enc = New-Object System.Drawing.Imaging.EncoderParameters 1
  $enc.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter (
    [System.Drawing.Imaging.Encoder]::Quality, 82L)
  $flat.Save($out, $jpegCodec, $enc)
  $flat.Dispose()
  Remove-Item -Force $_.FullName
  Write-Host ("jpeg {0} -> {1} ({2:N0} KB)" -f $_.Name, (Split-Path $out -Leaf), ((Get-Item $out).Length/1KB))
  $script:n++
}
Write-Host "converted $n png files to jpeg"
