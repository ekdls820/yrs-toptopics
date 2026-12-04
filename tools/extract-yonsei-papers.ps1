# SciVal 기관·국가 논문 CSV → data/issue-NN-<Key>-papers.json (전체 논문, FWCI 순, Scopus 링크용 EID)
#   연세대: powershell -ExecutionPolicy Bypass -File tools\extract-yonsei-papers.ps1 -Csv "C:\...\TC.431_연세대학교_2021_-_2025.csv" -Issue 4
#   국내:   powershell -ExecutionPolicy Bypass -File tools\extract-yonsei-papers.ps1 -Csv "C:\...\TC.431_SOUTH_KOREA_2021_-_2025.csv" -Issue 4 -Key korea
# 원본 CSV는 저장소에 올리지 않습니다. 제목·저자(앞 3명)·연도·저널·유형·FWCI·인용 수·EID만 골라 담습니다.
param([Parameter(Mandatory)][string]$Csv, [Parameter(Mandatory)][int]$Issue, [ValidateSet('yonsei','korea')][string]$Key = 'yonsei', [string]$OutDir)
$ErrorActionPreference = 'Stop'
if (-not $OutDir) { $OutDir = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..\data' }
$lines = [IO.File]::ReadAllLines($Csv, [Text.Encoding]::UTF8)
$start = 0; while ($start -lt $lines.Length -and -not $lines[$start].StartsWith('"Title"')) { $start++ }
if ($start -ge $lines.Length) { throw 'CSV에서 "Title" 머리글 줄을 찾지 못했습니다.' }
$rows = @($lines[$start..($lines.Length - 1)] | ConvertFrom-Csv | Where-Object { $_.Title -and $_.EID })
$inv = [Globalization.CultureInfo]::InvariantCulture
$papers = foreach ($r in $rows) {
  $f = 0.0; [void][double]::TryParse($r.'Field-Weighted Citation Impact', [Globalization.NumberStyles]::Float, $inv, [ref]$f)
  $c = 0; [void][int]::TryParse($r.Citations, [ref]$c)
  $au = @($r.Authors -split '\|' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  [ordered]@{ t = $r.Title; a = (($au | Select-Object -First 3) -join ', ') + $(if ($au.Count -gt 3) { ' 외' } else { '' })
    y = [int]$r.Year; s = $r.'Scopus Source title'; k = $r.'Publication type'; f = [math]::Round($f, 2); c = $c; e = $r.EID }
}
$out = [ordered]@{ output = $rows.Count; rank = 'FWCI'; papers = @($papers | Sort-Object { -$_.f }, { -$_.c }, { -$_.y }) }
$file = Join-Path $OutDir ('issue-{0:D2}-{1}-papers.json' -f $Issue, $Key)
[IO.File]::WriteAllText($file, ($out | ConvertTo-Json -Depth 5 -Compress), (New-Object Text.UTF8Encoding $false))
"논문 $($rows.Count)편 → 저장: $file ($([math]::Round((Get-Item $file).Length / 1KB, 1)) KB)"