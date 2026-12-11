# مسبحتي على الحاسبة: يشغّل التطبيق من هذا المجلد (فلاش أو أي مكان) ويفتحه بنافذة لوحده.
# يخدم ملفات app\ على http://localhost:47615 (من نفس الجهاز فقط) ويوقف لما تنسد النافذة.
# البيانات (التسبيح والإعدادات) تنحفظ بمجلد data\ يم هذا الملف، فتمشي ويا الفلاش.
$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot 'app'
$data = Join-Path $PSScriptRoot 'data'
$url = 'http://localhost:47615/'
Add-Type -AssemblyName System.Windows.Forms

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json'; '.webmanifest' = 'application/manifest+json'; '.svg' = 'image/svg+xml'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.ico' = 'image/x-icon'; '.woff' = 'font/woff'; '.woff2' = 'font/woff2'
  '.mp3' = 'audio/mpeg'; '.ogg' = 'audio/ogg'; '.wav' = 'audio/wav'
}

# The browser: Edge (on every Windows 10/11), else Chrome, each in its own app window with its own data folder.
$browser = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
try { $listener.Start() } catch {
  # Already open from another window: just show it.
  if ($browser) { Start-Process $browser -ArgumentList "--app=$url", "--user-data-dir=`"$data`"" } else { Start-Process $url }
  exit
}

$flags = @("--app=$url", "--user-data-dir=`"$data`"", '--window-size=440,900', '--no-first-run', '--no-default-browser-check', '--lang=ar')
$window = if ($browser) { Start-Process $browser -ArgumentList $flags -PassThru } else { Start-Process $url; $null }
if (-not $window) {
  [System.Windows.Forms.MessageBox]::Show('مسبحتي مفتوحة بالمتصفح. دوس OK حتى تسدها.', 'مسبحتي') | Out-Null
}

$full = [System.IO.Path]::GetFullPath($root)
$pending = $listener.GetContextAsync()
try {
  while ($true) {
    if (-not $pending.Wait(400)) {
      if ($window -and $window.HasExited) { break }
      continue
    }
    $ctx = $pending.Result
    $pending = $listener.GetContextAsync()
    $res = $ctx.Response
    try {
      $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($path -eq '') { $path = 'index.html' }
      $file = [System.IO.Path]::GetFullPath((Join-Path $root $path))
      # Only files inside app\ (no ../ tricks); anything unknown falls back to the app's page.
      if (-not $file.StartsWith($full, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
        $file = Join-Path $root 'index.html'
      }
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $res.Headers.Add('Cache-Control', 'no-cache')
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      $res.StatusCode = 500
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
}
