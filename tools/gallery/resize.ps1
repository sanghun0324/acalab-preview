# Run after adding photos to assets/img/gallery (Windows):
#   powershell -ExecutionPolicy Bypass -File tools/gallery/resize.ps1
# Shrinks photos to 1920px in place, and writes card-size copies to thumb/ and 3840px copies for zooming to large/.
# Re-encoding also drops GPS tags.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$dir = Resolve-Path (Join-Path $PSScriptRoot "..\..\assets\img\gallery")
$thumbs = (New-Item -ItemType Directory -Force (Join-Path $dir "thumb")).FullName
$larges = (New-Item -ItemType Directory -Force (Join-Path $dir "large")).FullName
$jpeg = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq "image/jpeg"
$opts = New-Object Drawing.Imaging.EncoderParameters 1
$opts.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), 82L

function Save-Scaled($img, [double]$scale, $path) {
  $w = [int][Math]::Round($img.Width * $scale); $h = [int][Math]::Round($img.Height * $scale)
  $out = New-Object Drawing.Bitmap $w, $h, ([Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [Drawing.Graphics]::FromImage($out)
  $attr = New-Object Drawing.Imaging.ImageAttributes
  try {
    $g.InterpolationMode = "HighQualityBicubic"; $g.PixelOffsetMode = "HighQuality"
    $attr.SetWrapMode("TileFlipXY")  # avoids a pale line on the edges
    $g.DrawImage($img, (New-Object Drawing.Rectangle 0, 0, $w, $h), 0, 0, $img.Width, $img.Height, "Pixel", $attr)
    $out.Save("$path.tmp", $jpeg, $opts)
  } finally { $attr.Dispose(); $g.Dispose(); $out.Dispose() }
  Move-Item -Force -LiteralPath "$path.tmp" $path
}

Get-ChildItem $dir -File | Where-Object Extension -match '^\.jpe?g$' | ForEach-Object {
  $img = New-Object Drawing.Bitmap $_.FullName, $true  # $true: convert the photo's color profile to sRGB
  try {
    if ($img.PropertyIdList -contains 274) {
      switch ($img.GetPropertyItem(274).Value[0]) { 3 { $img.RotateFlip("Rotate180FlipNone") } 6 { $img.RotateFlip("Rotate90FlipNone") } 8 { $img.RotateFlip("Rotate270FlipNone") } }
    }
    $long = [Math]::Max($img.Width, $img.Height)
    $thumb = Join-Path $thumbs $_.Name
    if ($long -gt 1920 -or -not (Test-Path -LiteralPath $thumb)) {
      # Cards crop to about 400x230, so cover 800x534 for sharp screens.
      Save-Scaled $img ([Math]::Min(1.0, [Math]::Max(800 / $img.Width, 534 / $img.Height))) $thumb
    }
    if ($long -gt 1920) {
      Save-Scaled $img ([Math]::Min(1.0, 3840 / $long)) (Join-Path $larges $_.Name)
      Save-Scaled $img (1920 / $long) "$($_.FullName).new"
    }
  } finally { $img.Dispose() }
  if (Test-Path -LiteralPath "$($_.FullName).new") { Move-Item -Force -LiteralPath "$($_.FullName).new" $_.FullName }
}
