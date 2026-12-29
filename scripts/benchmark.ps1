<#
.SYNOPSIS
  Runs the desktop WebGL performance benchmark for Shadow of Redmont Forest.
.DESCRIPTION
  Starts a temporary local static HTTP server using .NET TcpListener (zero external dependencies,
  no Node/Python/admin rights required), launches Chrome or Edge at /?bench=1&report=1, captures
  the JSON metrics posted back, prints a formatted table, and optionally saves or compares against
  a baseline JSON file.
.EXAMPLE
  .\scripts\benchmark.ps1 -SaveBaseline
  .\scripts\benchmark.ps1 -CompareBaseline
  .\scripts\benchmark.ps1 -Headless
#>
param(
  [int]$Port = 0,
  [int]$Frames = 60,
  [switch]$Headless,
  [switch]$SaveBaseline,
  [switch]$CompareBaseline,
  [string]$BaselinePath = "scripts\perf-baseline.json",
  [string]$ShowcaseOut = "",
  [int]$TimeoutSeconds = 120
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$FullBaselinePath = if ([System.IO.Path]::IsPathRooted($BaselinePath)) { $BaselinePath } else { Join-Path $RepoRoot $BaselinePath }

# Find Chrome or Edge
$browserPath = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browserPath) {
  throw "Could not locate Chrome or Microsoft Edge. Serve the folder over HTTP and open /?bench=1 manually."
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
}

$tcpListener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$tcpListener.Start()
$Port = $tcpListener.LocalEndpoint.Port
$prefix = "http://127.0.0.1:$Port/"

function Send-HttpResponse {
  param($Stream, [int]$StatusCode, [string]$StatusText, [string]$ContentType, [byte[]]$BodyBytes)
  $header = "HTTP/1.1 $StatusCode $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($BodyBytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($BodyBytes.Length -gt 0) {
    $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
  }
  $Stream.Flush()
}

function Read-HttpRequest {
  param($Stream)
  $Stream.ReadTimeout = 750
  $ms = New-Object System.IO.MemoryStream
  $buf = New-Object byte[] 4096
  $headerEnd = -1
  while ($headerEnd -lt 0) {
    $n = $Stream.Read($buf, 0, $buf.Length)
    if ($n -le 0) { break }
    $ms.Write($buf, 0, $n)
    $raw = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
    $headerEnd = $raw.IndexOf("`r`n`r`n")
  }
  if ($headerEnd -lt 0) { return $null }

  $allBytes = $ms.ToArray()
  $headerText = [System.Text.Encoding]::ASCII.GetString($allBytes, 0, $headerEnd)
  $lines = $headerText -split "`r`n"
  $parts = $lines[0] -split " "
  $method = $parts[0]
  $rawUrl = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
  $pathOnly = ($rawUrl -split "\?")[0]

  $contentLength = 0
  foreach ($line in $lines[1..($lines.Length - 1)]) {
    if ($line -match "^Content-Length:\s*(\d+)") {
      $contentLength = [int]$Matches[1]
    }
  }

  $bodyStart = $headerEnd + 4
  $alreadyRead = $allBytes.Length - $bodyStart
  while ($alreadyRead -lt $contentLength) {
    $n = $Stream.Read($buf, 0, [Math]::Min($buf.Length, $contentLength - $alreadyRead))
    if ($n -le 0) { break }
    $ms.Write($buf, 0, $n)
    $alreadyRead += $n
  }

  $finalBytes = $ms.ToArray()
  $body = ""
  if ($contentLength -gt 0 -and $finalBytes.Length -ge ($bodyStart + $contentLength)) {
    $body = [System.Text.Encoding]::UTF8.GetString($finalBytes, $bodyStart, $contentLength)
  }

  return @{
    Method = $method
    Path   = $pathOnly
    Body   = $body
  }
}

$tempProfile = Join-Path ([System.IO.Path]::GetTempPath()) ("rangers-bench-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempProfile -Force | Out-Null

$benchUrl = if ($ShowcaseOut) { "${prefix}?bench=1&report=1&showcase=1" } else { "${prefix}?bench=1&report=1&frames=$Frames" }
$browserArgs = @(
  "--user-data-dir=$tempProfile",
  "--no-first-run",
  "--no-default-browser-check",
  "--window-size=1280,720",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--disable-features=CalculateNativeWinOcclusion"
)
if ($Headless) {
  $browserArgs += @("--headless=new", "--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist")
}
$browserArgs += $benchUrl

$modeLabel = if ($Headless) { "headless" } else { "desktop window" }
Write-Host "Starting benchmark server on $prefix"
Write-Host "Launching $([System.IO.Path]::GetFileName($browserPath)) ($modeLabel)..."

$proc = Start-Process -FilePath $browserPath -ArgumentList $browserArgs -PassThru
$resultJson = $null
$deadline = (Get-Date).AddSeconds($TimeoutSeconds)

try {
  while ((Get-Date) -lt $deadline -and -not $resultJson) {
    if (-not $tcpListener.Pending()) {
      if ($proc.HasExited -and -not $resultJson) { break }
      Start-Sleep -Milliseconds 15
      continue
    }

    $client = $tcpListener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $req = Read-HttpRequest -Stream $stream
      if (-not $req) { continue }

      if ($req.Method -eq "POST" -and $req.Path -eq "/__bench_result") {
        $resultJson = $req.Body
        $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
        Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType "application/json" -BodyBytes $okBytes
        break
      }

      $relPath = $req.Path.TrimStart("/")
      if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = "index.html" }
      $safeRel = $relPath -replace "\.\.", ""
      $filePath = Join-Path $RepoRoot ($safeRel -replace "/", "\")

      if (Test-Path $filePath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
        $ctype = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType $ctype -BodyBytes $bytes
      } else {
        $notFound = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        Send-HttpResponse -Stream $stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain" -BodyBytes $notFound
      }
    }
    catch {}
    finally {
      $client.Close()
    }
  }
}
finally {
  try { $tcpListener.Stop() } catch {}
  try { if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } } catch {}
  Start-Sleep -Milliseconds 300
  try { Remove-Item -Recurse -Force $tempProfile -ErrorAction SilentlyContinue } catch {}
}

if (-not $resultJson) {
  throw "Benchmark timed out after ${TimeoutSeconds}s without receiving results."
}

$report = $resultJson | ConvertFrom-Json
if ($report.PSObject.Properties.Name -contains "error" -and $report.error) {
  throw "Browser benchmark reported error:`n$($report.error)"
}
if ($ShowcaseOut -and $report.PSObject.Properties.Name -contains "screenshot" -and $report.screenshot) {
  $b64 = $report.screenshot -replace "^data:image/png;base64,", ""
  $dir = Split-Path -Parent $ShowcaseOut
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  [System.IO.File]::WriteAllBytes($ShowcaseOut, [Convert]::FromBase64String($b64))
  Write-Host "Saved showcase screenshot to $ShowcaseOut" -ForegroundColor Cyan
  exit 0
}
Write-Host ""
Write-Host "=== Desktop Performance Benchmark ===" -ForegroundColor Green
Write-Host "Viewport : $($report.viewport.width)x$($report.viewport.height) @ $($report.viewport.dpr)x | Quality: $($report.quality)"
Write-Host "GPU      : $($report.gpu)"
Write-Host ""

$report.scenarios | Select-Object `
  @{N="Scene";E={$_.id}},
  @{N="FPS";E={$_.fpsAvg}},
  @{N="MaxFPS";E={$_.maxFps}},
  @{N="GpuMs";E={$_.gpuMsAvg}},
  @{N="FrameMs";E={$_.frameMsAvg}},
  @{N="CpuMs";E={$_.cpuMsAvg}},
  @{N="Calls";E={$_.drawCalls}},
  @{N="Tris";E={$_.triangles}},
  @{N="Geos";E={$_.geometries}} | Format-Table -AutoSize

if ($SaveBaseline) {
  $dir = Split-Path -Parent $FullBaselinePath
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  $resultJson | Set-Content -Path $FullBaselinePath -Encoding UTF8
  Write-Host "Saved baseline to $FullBaselinePath" -ForegroundColor Cyan
}

if ($CompareBaseline) {
  if (-not (Test-Path $FullBaselinePath)) {
    Write-Warning "No baseline file found at $FullBaselinePath. Run with -SaveBaseline first."
  } else {
    $base = Get-Content -Path $FullBaselinePath -Raw | ConvertFrom-Json
    Write-Host "=== Comparison vs Baseline ===" -ForegroundColor Yellow
    $rows = foreach ($cur in $report.scenarios) {
      $old = $base.scenarios | Where-Object { $_.id -eq $cur.id } | Select-Object -First 1
      if ($old) {
        [PSCustomObject]@{
          Scene      = $cur.id
          FPS        = "$($old.fpsAvg) -> $($cur.fpsAvg)"
          GpuMs      = if ($old.gpuMsAvg) { "$($old.gpuMsAvg) -> $($cur.gpuMsAvg)" } else { "$($cur.gpuMsAvg)" }
          MaxFPS     = if ($old.maxFps) { "$($old.maxFps) -> $($cur.maxFps)" } else { "$($cur.maxFps)" }
          DrawCalls  = "$($old.drawCalls) -> $($cur.drawCalls)"
          Triangles  = "$($old.triangles) -> $($cur.triangles)"
        }
      }
    }
    $rows | Format-Table -AutoSize
  }
}
