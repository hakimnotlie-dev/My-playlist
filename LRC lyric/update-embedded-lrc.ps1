$ErrorActionPreference = "Stop"
$directory = Split-Path -Parent $MyInvocation.MyCommand.Path
$files = @(Get-ChildItem -LiteralPath $directory -Filter "mysong*.lrc" -File | Sort-Object Name)

if ($files.Count -eq 0) {
  throw "No mysong*.lrc files were found in $directory."
}

$entries = foreach ($file in $files) {
  $encoded = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($file.FullName))
  '  "' + $file.Name + '": "' + $encoded + '"'
}

$content = "window.embeddedLyricLrc = {" + [Environment]::NewLine +
  ($entries -join ("," + [Environment]::NewLine)) + [Environment]::NewLine + "};" + [Environment]::NewLine
$outputPath = Join-Path $directory "embedded-lrc.js"
$encoding = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($outputPath, $content, $encoding)
Write-Output "Updated $outputPath from $($files.Count) LRC files."
