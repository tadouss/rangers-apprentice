<#
.SYNOPSIS
  Runs the Shadow of Redmont Forest syntax checks and automated unit/static test suite.
.DESCRIPTION
  Uses Node.js (`node tests/run-tests.mjs`) when available on PATH; otherwise falls back to
  a zero-dependency local .NET TcpListener + headless Chrome/Edge running /tests/index.html.
#>
param(
  [int]$TimeoutSeconds = 45
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($nodeCmd) {
  Write-Host "Running test suite with Node.js ($($nodeCmd.Source))..."
  & $nodeCmd.Source (Join-Path $RepoRoot "tests\run-tests.mjs")
  exit $LASTEXITCODE
}

$browserPath = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
  "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browserPath) {
  throw "Neither Node.js nor Chrome/Edge was found. Install Node.js 20+ or open /tests/index.html over HTTP."
}

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
}

$tcpListener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$tcpListener.Start()
$port = $tcpListener.LocalEndpoint.Port
$prefix = "http://127.0.0.1:$port/"

function Send-HttpResponse {
  param($Stream, [int]$StatusCode, [string]$StatusText, [string]$ContentType, [byte[]]$BodyBytes)
  $header = "HTTP/1.1 $StatusCode $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($BodyBytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($BodyBytes.Length -gt 0) { $Stream.Write($BodyBytes, 0, $BodyBytes.Length) }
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
  $pathOnly = (($parts[1] -split "\?")[0])
  $contentLength = 0
  foreach ($line in $lines[1..($lines.Length - 1)]) {
    if ($line -match "^Content-Length:\s*(\d+)") { $contentLength = [int]$Matches[1] }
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
  $body = if ($contentLength -gt 0 -and $finalBytes.Length -ge ($bodyStart + $contentLength)) {
    [System.Text.Encoding]::UTF8.GetString($finalBytes, $bodyStart, $contentLength)
  } else { "" }
  return @{ Method = $method; Path = $pathOnly; Body = $body }
}

$tempProfile = Join-Path ([System.IO.Path]::GetTempPath()) ("rangers-tests-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempProfile -Force | Out-Null

$browserArgs = @(
  "--headless=new",
  "--user-data-dir=$tempProfile",
  "--no-first-run",
  "--no-default-browser-check",
  "${prefix}tests/index.html?report=1"
)

Write-Host "Node.js not found on PATH; running ES-module test suite via headless $([System.IO.Path]::GetFileName($browserPath))..."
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
      if ($req.Method -eq "POST" -and $req.Path -eq "/__test_result") {
        $resultJson = $req.Body
        $ok = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
        Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType "application/json" -BodyBytes $ok
        break
      }
      $rel = $req.Path.TrimStart("/")
      if ([string]::IsNullOrWhiteSpace($rel)) { $rel = "index.html" }
      $safeRel = $rel -replace "\.\.", ""
      $fp = Join-Path $RepoRoot ($safeRel -replace "/", "\")
      if (Test-Path $fp -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fp).ToLowerInvariant()
        $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($fp)
        Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType $ct -BodyBytes $bytes
      } else {
        $nf = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
        Send-HttpResponse -Stream $stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain" -BodyBytes $nf
      }
    } catch {} finally { $client.Close() }
  }
}
finally {
  try { $tcpListener.Stop() } catch {}
  try { if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } } catch {}
  Start-Sleep -Milliseconds 250
  try { Remove-Item -Recurse -Force $tempProfile -ErrorAction SilentlyContinue } catch {}
}

if (-not $resultJson) {
  throw "Test suite timed out after ${TimeoutSeconds}s without receiving results."
}

$summary = $resultJson | ConvertFrom-Json
if ($summary.PSObject.Properties.Name -contains "error" -and $summary.error) {
  Write-Error "Test runner error:`n$($summary.error)"
  exit 1
}

Write-Host "Modules parsed & imported: $($summary.modulesChecked)/$($summary.modulesChecked)"
foreach ($r in $summary.results) {
  if ($r.passed) {
    Write-Host "  PASS  $($r.name)" -ForegroundColor Green
  } else {
    Write-Host "  FAIL  $($r.name)`n        $($r.error)" -ForegroundColor Red
  }
}
Write-Host ""
Write-Host "Tests: $($summary.passed)/$($summary.total) passed, $($summary.failed) failed"
if ($summary.failed -gt 0) { exit 1 }
exit 0
