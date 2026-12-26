# Tworzy pomniejszone kopie obrazków do niskich ustawień grafiki: src/assets/low/...
# (ta sama ścieżka co oryginał; bez przezroczystości zapisuje JPG, z przezroczystością PNG).
# Uruchom z katalogu projektu po dodaniu albo zmianie obrazków:
#   powershell -ExecutionPolicy Bypass -File scripts/make-low-images.ps1

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName PresentationCore

# Pliki, których System.Drawing nie czyta (np. WebP z rozszerzeniem .jpg): przez WIC Windowsa
function Save-ViaWic($source, $target, $max) {
  $stream = [IO.File]::OpenRead($source)
  $decoder = [System.Windows.Media.Imaging.BitmapDecoder]::Create($stream, [System.Windows.Media.Imaging.BitmapCreateOptions]::None, [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad)
  $stream.Close()
  $frame = $decoder.Frames[0]
  $scale = [Math]::Min(1.0, [double]$max / [Math]::Max($frame.PixelWidth, $frame.PixelHeight))
  $scaled = [System.Windows.Media.Imaging.TransformedBitmap]::new($frame, [System.Windows.Media.ScaleTransform]::new($scale, $scale))
  $encoder = [System.Windows.Media.Imaging.JpegBitmapEncoder]::new()
  $encoder.QualityLevel = 55
  $encoder.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($scaled))
  New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
  $file = [IO.File]::Create($target)
  $encoder.Save($file)
  $file.Close()
}

$root = Join-Path $PSScriptRoot "..\src\assets" | Resolve-Path
$out = Join-Path $root "low"

# folder -> największy bok w pikselach
$sizes = @{
  "inventions" = 300
  "inventors"  = 200
  "icons"      = 128
  "menu"       = 960
  "emotes"     = 140
}

$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$params = [System.Drawing.Imaging.EncoderParameters]::new(1)
$params.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, [long]55)

foreach ($folder in $sizes.Keys) {
  $max = $sizes[$folder]
  Get-ChildItem (Join-Path $root $folder) -Recurse -Include *.png, *.jpg | ForEach-Object {
    $source = $_.FullName
    $relative = $source.Substring($root.Path.Length + 1)
    try { $image = [System.Drawing.Image]::FromFile($_.FullName) }
    catch {
      Save-ViaWic $source (Join-Path $out ([IO.Path]::ChangeExtension($relative, ".jpg"))) $max
      Write-Output "$relative -> (WIC)"
      return
    }
    # przezroczystość tylko wtedy, gdy rogi obrazka naprawdę są przezroczyste
    $alpha = $false
    if ([System.Drawing.Image]::IsAlphaPixelFormat($image.PixelFormat)) {
      $probe = [System.Drawing.Bitmap]$image
      foreach ($corner in @(@(0, 0), @(($image.Width - 1), 0), @(0, ($image.Height - 1)), @(($image.Width - 1), ($image.Height - 1)))) {
        if ($probe.GetPixel($corner[0], $corner[1]).A -lt 250) { $alpha = $true }
      }
    }
    $scale = [Math]::Min(1.0, [double]$max / [Math]::Max($image.Width, $image.Height))
    $width = [int][Math]::Round($image.Width * $scale)
    $height = [int][Math]::Round($image.Height * $scale)

    $bitmap = [System.Drawing.Bitmap]::new($width, $height)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.DrawImage($image, 0, 0, $width, $height)

    $target = Join-Path $out ([IO.Path]::ChangeExtension($relative, $(if ($alpha) { ".png" } else { ".jpg" })))
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    if ($alpha) { $bitmap.Save($target, [System.Drawing.Imaging.ImageFormat]::Png) }
    else { $bitmap.Save($target, $jpeg, $params) }

    $graphics.Dispose(); $bitmap.Dispose(); $image.Dispose()
    Write-Output "$relative -> ${width}x${height}"
  }
}
