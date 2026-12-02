# poster.html → 800×1455 PNG (headless Chrome).  먼저 tools\serve.ps1 을 실행해 두세요.
#   powershell -ExecutionPolicy Bypass -File tools\render-poster.ps1 -Issue 4
# 사이트는 posters/YRS_TopTopics_NN.png 를 '분석 대상과 방법' 맨 끝에 보여 줍니다.
# 직접 만든 포스터를 쓰려면 이 스크립트 대신 그 PNG를 같은 이름으로 posters/ 에 넣으면 됩니다.
param([int]$Issue = 4, [int]$Port = 8765, [int]$Height = 1455, [string]$OutDir = (Join-Path (Split-Path -Parent $PSScriptRoot) 'posters'))
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw 'Chrome/Edge를 찾을 수 없습니다.' }
New-Item -ItemType Directory -Force $OutDir | Out-Null
$png = Join-Path $OutDir ("YRS_TopTopics_{0:D2}.png" -f $Issue)
$profile = Join-Path $env:TEMP 'yrs-poster-chrome'
$args = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', "--window-size=800,$Height",
  '--virtual-time-budget=8000', "--user-data-dir=$profile", "--screenshot=$png", "http://localhost:$Port/poster.html?no=$Issue")
Start-Process -FilePath $chrome -ArgumentList $args -Wait -WindowStyle Hidden
if (-not (Test-Path $png)) { throw '렌더링 실패' }
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($png)
"저장: $png ($($img.Width)x$($img.Height))"
$img.Dispose()
