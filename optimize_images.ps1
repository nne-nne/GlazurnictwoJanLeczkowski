# Creates the missing _thumb and _large versions of every photo in images/albums.
# Requires System.Drawing to be available

Add-Type -AssemblyName System.Drawing

$albumsDir = Join-Path $PSScriptRoot "images\albums"
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }

# Phones store rotation in the EXIF orientation tag, which is lost on resize, so apply it to the pixels.
function Get-UprightImage([string]$FilePath) {
    $image = [System.Drawing.Bitmap]::FromFile($FilePath)
    if ($image.PropertyIdList -contains 274) {
        switch ($image.GetPropertyItem(274).Value[0]) {
            3 { $image.RotateFlip("Rotate180FlipNone") }
            6 { $image.RotateFlip("Rotate90FlipNone") }
            8 { $image.RotateFlip("Rotate270FlipNone") }
        }
    }
    return $image
}

function Save-Resized($Image, [double]$Ratio, [string]$Path) {
    $Ratio = [Math]::Min($Ratio, [double]1) # never upscale
    $width = [int]($Image.Width * $Ratio)
    $height = [int]($Image.Height * $Ratio)

    $newImage = New-Object System.Drawing.Bitmap $width, $height
    $graphics = [System.Drawing.Graphics]::FromImage($newImage)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.DrawImage($Image, 0, 0, $width, $height)

    $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]82)
    $newImage.Save($Path, $codec, $encoderParams)

    $graphics.Dispose()
    $newImage.Dispose()
    Write-Host "Created $Path"
}

Get-ChildItem -Path $albumsDir -Recurse -File -Filter "*.jpg" |
    Where-Object { $_.Name -notmatch "_(thumb|large)\.jpg$" } |
    ForEach-Object {
        $base = $_.FullName -replace "\.jpg$", ""
        $thumb = "${base}_thumb.jpg"
        $large = "${base}_large.jpg"
        if ((Test-Path -LiteralPath $thumb) -and (Test-Path -LiteralPath $large)) { return }

        $image = Get-UprightImage $_.FullName
        # Thumbnail: shorter side 600px, so cropped grid tiles stay sharp
        if (-not (Test-Path -LiteralPath $thumb)) {
            Save-Resized $image (600 / [Math]::Min($image.Width, $image.Height)) $thumb
        }
        # Large: fits within 1920x1080
        if (-not (Test-Path -LiteralPath $large)) {
            Save-Resized $image ([Math]::Min([double](1920 / $image.Width), [double](1080 / $image.Height))) $large
        }
        $image.Dispose()
    }

# Hero carousel photos: a 1920px wide version for desktops and a 960px one for phones.
Get-ChildItem -Path (Join-Path $PSScriptRoot "images\horizontal") -File -Filter "*.jpg" |
    Where-Object { $_.Name -match "^horizontal_\d+\.jpg$" } |
    ForEach-Object {
        $base = $_.FullName -replace "\.jpg$", ""
        $image = $null
        foreach ($width in 1920, 960) {
            $target = "${base}_${width}.jpg"
            if (Test-Path -LiteralPath $target) { continue }
            if (-not $image) { $image = Get-UprightImage $_.FullName }
            Save-Resized $image ($width / $image.Width) $target
        }
        if ($image) { $image.Dispose() }
    }
