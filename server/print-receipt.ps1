param(
  [Parameter(Mandatory = $true)]
  [string]$PayloadPath,
  [string]$OutFile = ""
)

$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$rawJson = Get-Content -Path $PayloadPath -Raw -Encoding UTF8
$payload = $rawJson | ConvertFrom-Json

$printerName = [string]$payload.printerName
$tx = $payload.transaction
$cfg = $payload.config

if ([string]::IsNullOrWhiteSpace($printerName)) {
  throw "Nama printer belum dipilih."
}

$doc = New-Object System.Drawing.Printing.PrintDocument
$doc.PrinterSettings.PrinterName = $printerName

if (-not $doc.PrinterSettings.IsValid) {
  throw "Printer '$printerName' tidak ditemukan atau tidak valid di Windows."
}

$doc.PrintController = New-Object System.Drawing.Printing.StandardPrintController
$doc.DocumentName = "Struk-$($tx.orderNumber)"

if (-not [string]::IsNullOrWhiteSpace($OutFile)) {
  $doc.PrinterSettings.PrintToFile = $true
  $doc.PrinterSettings.PrintFileName = $OutFile
}

$is80mm = ($cfg.paperWidth -eq "80mm")
$paperWidthHundredths = if ($is80mm) { 315 } else { 228 }
$printableWidthPx = if ($is80mm) { 276 } else { 188 }

function Format-Rupiah([double]$amount) {
  $rounded = [Math]::Round($amount)
  $culture = [System.Globalization.CultureInfo]::GetCultureInfo("id-ID")
  $absFormatted = ([Math]::Abs($rounded)).ToString("N0", $culture)
  if ($rounded -lt 0) { return "-Rp $absFormatted" }
  return "Rp $absFormatted"
}

function Format-ReceiptDate([string]$iso) {
  try {
    $dt = [DateTime]::Parse($iso).ToLocalTime()
  } catch {
    $dt = Get-Date
  }
  $culture = [System.Globalization.CultureInfo]::GetCultureInfo("id-ID")
  return $dt.ToString("dd MMM yyyy, HH.mm", $culture)
}

$fontTitle = New-Object System.Drawing.Font("Consolas", $(if ($is80mm) { 10.5 } else { 9.5 }), [System.Drawing.FontStyle]::Bold)
$fontBold = New-Object System.Drawing.Font("Consolas", $(if ($is80mm) { 8.5 } else { 8 }), [System.Drawing.FontStyle]::Bold)
$fontRegular = New-Object System.Drawing.Font("Consolas", $(if ($is80mm) { 8.5 } else { 7.5 }), [System.Drawing.FontStyle]::Regular)
$fontSmall = New-Object System.Drawing.Font("Consolas", $(if ($is80mm) { 7.5 } else { 7 }), [System.Drawing.FontStyle]::Regular)
$brush = [System.Drawing.Brushes]::Black

$centerFmt = New-Object System.Drawing.StringFormat
$centerFmt.Alignment = [System.Drawing.StringAlignment]::Center

$leftFmt = New-Object System.Drawing.StringFormat
$leftFmt.Alignment = [System.Drawing.StringAlignment]::Near

$rightFmt = New-Object System.Drawing.StringFormat
$rightFmt.Alignment = [System.Drawing.StringAlignment]::Far

function Render-Receipt([System.Drawing.Graphics]$g, [float]$maxWidth, [bool]$measureOnly) {
  [float]$x = 4.0
  $state = @{ y = [float]6.0 }

  $drawCenter = {
    param([string]$text, [System.Drawing.Font]$font)
    if ([string]::IsNullOrWhiteSpace($text)) { return }
    $size = $g.MeasureString($text, $font, [int]$maxWidth, $centerFmt)
    if (-not $measureOnly) {
      $rect = [System.Drawing.RectangleF]::new($x, [float]$state.y, $maxWidth, [float]($size.Height + 4))
      $g.DrawString($text, $font, $brush, $rect, $centerFmt)
    }
    $state.y = [float]($state.y + $size.Height + 1.5)
  }

  $drawRow = {
    param([string]$leftText, [string]$rightText, [System.Drawing.Font]$font)
    $rightSize = $g.MeasureString($rightText, $font)
    [float]$leftAvail = [Math]::Max(40, $maxWidth - $rightSize.Width - 4)
    $leftSize = $g.MeasureString($leftText, $font, [int]$leftAvail, $leftFmt)
    [float]$rowHeight = [Math]::Max($leftSize.Height, $rightSize.Height)
    if (-not $measureOnly) {
      $leftRect = [System.Drawing.RectangleF]::new($x, [float]$state.y, $leftAvail, [float]($rowHeight + 2))
      $rightRect = [System.Drawing.RectangleF]::new($x, [float]$state.y, $maxWidth, [float]($rowHeight + 2))
      $g.DrawString($leftText, $font, $brush, $leftRect, $leftFmt)
      $g.DrawString($rightText, $font, $brush, $rightRect, $rightFmt)
    }
    $state.y = [float]($state.y + $rowHeight + 1.5)
  }

  $drawDivider = {
    $state.y = [float]($state.y + 3)
    if (-not $measureOnly) {
      $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 1)
      $pen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
      $g.DrawLine($pen, $x, [float]$state.y, [float]($x + $maxWidth), [float]$state.y)
      $pen.Dispose()
    }
    $state.y = [float]($state.y + 5)
  }

  if ($cfg.showLogo) {
    & $drawCenter "[ KOPI ]" $fontSmall
  }
  & $drawCenter ([string]$cfg.shopName).ToUpper() $fontTitle
  & $drawCenter ([string]$cfg.tagline) $fontSmall
  & $drawCenter ([string]$cfg.address) $fontSmall
  $contactParts = @($cfg.phone, $cfg.socialMedia) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
  if ($contactParts.Count -gt 0) {
    & $drawCenter ($contactParts -join " | ") $fontSmall
  }

  & $drawDivider

  if ($cfg.showOrderNumber) { & $drawRow "No. Order" "#$($tx.orderNumber)" $fontSmall }
  if ($cfg.showDateTime) { & $drawRow "Waktu" (Format-ReceiptDate ([string]$tx.createdAt)) $fontSmall }
  if ($cfg.showCashier -and -not [string]::IsNullOrWhiteSpace($cfg.cashierName)) {
    & $drawRow "Kasir" ([string]$cfg.cashierName) $fontSmall
  }
  if ($cfg.showCustomerName -and -not [string]::IsNullOrWhiteSpace($tx.customerName)) {
    & $drawRow "Pelanggan" ([string]$tx.customerName) $fontSmall
  }
  if ($cfg.showTableNumber -and -not [string]::IsNullOrWhiteSpace($tx.tableNumber)) {
    & $drawRow "Meja" ([string]$tx.tableNumber) $fontSmall
  }

  & $drawDivider

  foreach ($item in $tx.items) {
    $lineTotal = [double]$item.price * [double]$item.qty
    & $drawRow ([string]$item.name) (Format-Rupiah $lineTotal) $fontRegular
    $qtyLine = "  $($item.qty) x $(Format-Rupiah ([double]$item.price))"
    $qtySize = $g.MeasureString($qtyLine, $fontSmall)
    if (-not $measureOnly) {
      $g.DrawString($qtyLine, $fontSmall, $brush, $x, [float]$state.y)
    }
    $state.y = [float]($state.y + $qtySize.Height + 1)
    if ($cfg.showItemNotes -and -not [string]::IsNullOrWhiteSpace($item.note)) {
      $noteLine = "  * $($item.note)"
      $noteSize = $g.MeasureString($noteLine, $fontSmall, [int]$maxWidth, $leftFmt)
      if (-not $measureOnly) {
        $noteRect = [System.Drawing.RectangleF]::new($x, [float]$state.y, $maxWidth, [float]($noteSize.Height + 2))
        $g.DrawString($noteLine, $fontSmall, $brush, $noteRect, $leftFmt)
      }
      $state.y = [float]($state.y + $noteSize.Height + 1)
    }
  }

  & $drawDivider

  & $drawRow "Subtotal" (Format-Rupiah ([double]$tx.subtotal)) $fontRegular
  if ([double]$tx.discountAmount -gt 0) {
    & $drawRow "Diskon" "-$(Format-Rupiah ([double]$tx.discountAmount))" $fontRegular
  }
  if ($cfg.showTax -and [double]$tx.taxAmount -gt 0) {
    & $drawRow "Pajak ($($tx.taxPercent)%)" (Format-Rupiah ([double]$tx.taxAmount)) $fontRegular
  }
  & $drawRow "TOTAL" (Format-Rupiah ([double]$tx.grandTotal)) $fontBold

  if ($cfg.showPaymentDetails) {
    & $drawDivider
    & $drawRow "Bayar ($($tx.paymentMethod))" (Format-Rupiah ([double]$tx.paidAmount)) $fontRegular
    if ($tx.paymentMethod -eq "Tunai") {
      & $drawRow "Kembali" (Format-Rupiah ([double]$tx.changeAmount)) $fontRegular
    }
  }

  $hasWifi = ($cfg.showWifi -and -not [string]::IsNullOrWhiteSpace($cfg.wifiInfo))
  $hasFooter = (-not [string]::IsNullOrWhiteSpace($cfg.footerMessage))
  if ($hasWifi -or $hasFooter) {
    & $drawDivider
    if ($hasWifi) {
      & $drawCenter ([string]$cfg.wifiInfo) $fontSmall
    }
    if ($hasFooter) {
      foreach ($line in ([string]$cfg.footerMessage -split "`r?`n")) {
        & $drawCenter $line $fontSmall
      }
    }
  }

  return [float]($state.y + 12)
}

$measureBmp = New-Object System.Drawing.Bitmap(1, 1)
$measureG = [System.Drawing.Graphics]::FromImage($measureBmp)
$measuredHeightPx = Render-Receipt -g $measureG -maxWidth $printableWidthPx -measureOnly $true
$measureG.Dispose()
$measureBmp.Dispose()

$paperHeightHundredths = [Math]::Max(150, [int][Math]::Ceiling(($measuredHeightPx / 96.0) * 100.0) + 30)
$doc.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize("ThermalReceipt", $paperWidthHundredths, $paperHeightHundredths)
$doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(4, 4, 4, 4)

$doc.add_PrintPage({
  param($sender, $e)
  $availWidth = [Math]::Min([float]$printableWidthPx, [float]($e.PageBounds.Width - 10))
  Render-Receipt -g $e.Graphics -maxWidth $availWidth -measureOnly $false | Out-Null
  $e.HasMorePages = $false
})

try {
  $doc.Print()
} finally {
  $fontTitle.Dispose()
  $fontBold.Dispose()
  $fontRegular.Dispose()
  $fontSmall.Dispose()
  $centerFmt.Dispose()
  $leftFmt.Dispose()
  $rightFmt.Dispose()
  $doc.Dispose()
}
