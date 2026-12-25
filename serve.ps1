$ErrorActionPreference = 'Stop'

$root = [System.IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$port = 8000
$stateDirectory = Join-Path $env:LOCALAPPDATA 'MiniLigue'
$statePath = Join-Path $stateDirectory 'shared-state.json'
New-Item -ItemType Directory -Path $stateDirectory -Force | Out-Null

function Read-HttpLine([System.IO.Stream]$Stream) {
  $bytes = New-Object System.Collections.Generic.List[byte]
  while ($true) {
    $value = $Stream.ReadByte()
    if ($value -lt 0 -or $value -eq 10) { break }
    if ($value -ne 13) { $bytes.Add([byte]$value) }
  }
  return [System.Text.Encoding]::ASCII.GetString($bytes.ToArray())
}

function Write-HttpResponse([System.IO.Stream]$Stream, [int]$Status, [string]$Reason, [string]$ContentType, [byte[]]$Body) {
  $headers = [System.Text.Encoding]::ASCII.GetBytes(
    "HTTP/1.1 $Status $Reason`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
  )
  $Stream.Write($headers, 0, $headers.Length)
  if ($Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
  $Stream.Flush()
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $port)
try {
  $listener.Start()
} catch {
  Write-Host "Port $port is already in use. Close the other Mini-Ligue server, then run this script again." -ForegroundColor Red
  exit 1
}

try {
  $rule = Get-NetFirewallRule -DisplayName 'Mini-Ligue LAN (TCP 8000)' -ErrorAction SilentlyContinue
  if (-not $rule) {
    New-NetFirewallRule -DisplayName 'Mini-Ligue LAN (TCP 8000)' -Direction Inbound -Protocol TCP -LocalPort $port -Action Allow -Profile Private | Out-Null
  }
} catch {
  Write-Host "Could not update Windows Firewall automatically. Allow port $port for Private networks." -ForegroundColor Yellow
}

Write-Host "Mini-Ligue server started on port $port."
Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
  ForEach-Object { Write-Host "Open http://$($_.IPAddress):$port on devices using the same Wi-Fi." }
Write-Host 'Keep this PowerShell window open during the match. Press Ctrl+C to stop.'

while ($true) {
  $client = $listener.AcceptTcpClient()
  $stream = $client.GetStream()
  try {
    $requestLine = Read-HttpLine $stream
    if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
    $requestParts = $requestLine.Split(' ')
    if ($requestParts.Length -lt 2) { continue }

    $headers = @{}
    while ($true) {
      $line = Read-HttpLine $stream
      if ([string]::IsNullOrEmpty($line)) { break }
      $separator = $line.IndexOf(':')
      if ($separator -gt 0) { $headers[$line.Substring(0, $separator).Trim().ToLowerInvariant()] = $line.Substring($separator + 1).Trim() }
    }

    $method = $requestParts[0].ToUpperInvariant()
    $requestPath = [System.Uri]::UnescapeDataString(($requestParts[1] -split '\?', 2)[0])

    if ($requestPath -eq '/api/state' -and $method -eq 'GET') {
      if (Test-Path -LiteralPath $statePath -PathType Leaf) {
        $body = [System.IO.File]::ReadAllBytes($statePath)
        Write-HttpResponse $stream 200 'OK' 'application/json; charset=utf-8' $body
      } else {
        Write-HttpResponse $stream 204 'No Content' 'application/json; charset=utf-8' ([byte[]]@())
      }
      continue
    }

    if ($requestPath -eq '/api/state' -and $method -eq 'PUT') {
      $contentLength = 0
      if ($headers.ContainsKey('content-length')) { $contentLength = [int]$headers['content-length'] }
      if ($contentLength -le 0 -or $contentLength -gt 10485760) {
        $body = [System.Text.Encoding]::UTF8.GetBytes('Invalid request body.')
        Write-HttpResponse $stream 400 'Bad Request' 'text/plain; charset=utf-8' $body
        continue
      }
      $body = New-Object byte[] $contentLength
      $received = 0
      while ($received -lt $contentLength) {
        $count = $stream.Read($body, $received, $contentLength - $received)
        if ($count -le 0) { throw 'Request body ended unexpectedly.' }
        $received += $count
      }
      $json = [System.Text.Encoding]::UTF8.GetString($body)
      $payload = ConvertFrom-Json -InputObject $json -ErrorAction Stop
      if ($null -eq $payload.teams -or $null -eq $payload.matches) {
        $body = [System.Text.Encoding]::UTF8.GetBytes('State must include teams and matches.')
        Write-HttpResponse $stream 400 'Bad Request' 'text/plain; charset=utf-8' $body
        continue
      }
      [System.IO.File]::WriteAllBytes($statePath, $body)
      Write-HttpResponse $stream 204 'No Content' 'application/json; charset=utf-8' ([byte[]]@())
      continue
    }

    if ($method -ne 'GET' -and $method -ne 'HEAD') {
      $body = [System.Text.Encoding]::UTF8.GetBytes('Method not allowed.')
      Write-HttpResponse $stream 405 'Method Not Allowed' 'text/plain; charset=utf-8' $body
      continue
    }

    if ($requestPath -eq '/') { $requestPath = '/index.html' }
    $relativePath = $requestPath.TrimStart('/').Replace('/', '\')
    $filePath = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($root, $relativePath))
    if (-not $filePath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -or
        -not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
      $body = [System.Text.Encoding]::UTF8.GetBytes('Not Found.')
      Write-HttpResponse $stream 404 'Not Found' 'text/plain; charset=utf-8' $body
      continue
    }

    $contentType = switch ([System.IO.Path]::GetExtension($filePath).ToLowerInvariant()) {
      '.html' { 'text/html; charset=utf-8' }
      '.css' { 'text/css; charset=utf-8' }
      '.js' { 'application/javascript; charset=utf-8' }
      '.jpg' { 'image/jpeg' }
      '.jpeg' { 'image/jpeg' }
      '.png' { 'image/png' }
      '.svg' { 'image/svg+xml' }
      '.webmanifest' { 'application/manifest+json' }
      default { 'application/octet-stream' }
    }
    $body = [System.IO.File]::ReadAllBytes($filePath)
    if ($method -eq 'HEAD') { $body = [byte[]]@() }
    Write-HttpResponse $stream 200 'OK' $contentType $body
  } catch {
    Write-Host "Request failed: $($_.Exception.Message)"
  } finally {
    $stream.Dispose()
    $client.Dispose()
  }
}
