$ErrorActionPreference = "Stop"
$directory = Split-Path -Parent $MyInvocation.MyCommand.Path
$updateScript = Join-Path $directory "update-embedded-lrc.ps1"

if (-not (Test-Path -LiteralPath $updateScript -PathType Leaf)) {
  throw "Could not find $updateScript."
}

& $updateScript

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $directory
$watcher.Filter = "mysong*.lrc"
$watcher.NotifyFilter = [System.IO.NotifyFilters]"FileName, LastWrite, Size"
$watcher.IncludeSubdirectories = $false
$watcher.EnableRaisingEvents = $true

Write-Output "Watching mysong*.lrc files. Keep this window open; press Ctrl+C to stop."

try {
  while ($true) {
    $change = $watcher.WaitForChanged([System.IO.WatcherChangeTypes]::All)
    if ($change.TimedOut) {
      continue
    }

    do {
      Start-Sleep -Milliseconds 350
      $change = $watcher.WaitForChanged([System.IO.WatcherChangeTypes]::All, 250)
    } while (-not $change.TimedOut)

    & $updateScript
  }
}
finally {
  $watcher.Dispose()
}
