# SciVal 'Publications in ...' CSV → data/issue-NN-papers.json (학문분야별 FWCI 상위 50편, Scopus 링크용 EID)
#   powershell -ExecutionPolicy Bypass -File tools\extract-papers.ps1 -Csv "C:\...\Publications_in_..._TC.431_2021_-_2025.csv" -Issue 4 [-Top 20]
# 원본 CSV는 저장소에 올리지 않습니다. 제목·저자(앞 3명)·연도·저널·유형·FWCI·EID만 골라 담습니다.
param([Parameter(Mandatory)][string]$Csv, [Parameter(Mandatory)][int]$Issue, [int]$Top = 50,
      [string]$OutDir)
$ErrorActionPreference = 'Stop'
if (-not $OutDir) { $OutDir = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..\data' }
$AREA = @{ '10'='Multidisciplinary'; '11'='Agricultural and Biological Sciences'; '12'='Arts and Humanities';
  '13'='Biochemistry, Genetics and Molecular Biology'; '14'='Business, Management and Accounting'; '15'='Chemical Engineering';
  '16'='Chemistry'; '17'='Computer Science'; '18'='Decision Sciences'; '19'='Earth and Planetary Sciences';
  '20'='Economics, Econometrics and Finance'; '21'='Energy'; '22'='Engineering'; '23'='Environmental Science';
  '24'='Immunology and Microbiology'; '25'='Materials Science'; '26'='Mathematics'; '27'='Medicine'; '28'='Neuroscience';
  '29'='Nursing'; '30'='Pharmacology, Toxicology and Pharmaceutics'; '31'='Physics and Astronomy'; '32'='Psychology';
  '33'='Social Sciences'; '34'='Veterinary'; '35'='Dentistry'; '36'='Health Professions' }

# 머리말(데이터 설명) 줄을 건너뛰고 "Title", 로 시작하는 줄부터 읽기
$lines = [IO.File]::ReadAllLines($Csv, [Text.Encoding]::UTF8)
$start = 0; while ($start -lt $lines.Length -and -not $lines[$start].StartsWith('"Title"')) { $start++ }
if ($start -ge $lines.Length) { throw 'CSV에서 "Title" 머리글 줄을 찾지 못했습니다.' }
$rows = $lines[$start..($lines.Length - 1)] | ConvertFrom-Csv
"논문 $($rows.Count)편 읽음"

$by = @{}; $count = @{}
foreach ($r in $rows) {
  $f = 0.0; [void][double]::TryParse($r.'Field-Weighted Citation Impact', [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$f)
  $areas = @($r.'All Science Journal Classification (ASJC) code' -split '\|' | % { $_.Trim() } | ? { $_ -match '^\d{4}$' } | % { $AREA[$_.Substring(0, 2)] } | ? { $_ } | Select-Object -Unique)
  if (-not $areas.Count) { continue }
  $au = @($r.Authors -split '\|' | % { $_.Trim() } | ? { $_ })
  $p = [ordered]@{ t = $r.Title; a = (($au | Select-Object -First 3) -join ', ') + $(if ($au.Count -gt 3) { ' 외' } else { '' })
    y = [int]$r.Year; s = $r.'Scopus Source title'; k = $r.'Publication type'; f = [math]::Round($f, 2); e = $r.EID }
  foreach ($a in $areas) {
    $count[$a] = 1 + [int]$count[$a]
    if (-not $by[$a]) { $by[$a] = New-Object System.Collections.Generic.List[object] }
    $by[$a].Add($p)
  }
}
$out = [ordered]@{ top = $Top; rank = 'FWCI'; fields = [ordered]@{} }
foreach ($a in ($count.Keys | Sort-Object { -$count[$_] })) {
  $out.fields[$a] = [ordered]@{ output = $count[$a]; papers = @($by[$a] | Sort-Object { -$_.f }, { -$_.y } | Select-Object -First $Top) }
  "{0,-48} {1,6}" -f $a, $count[$a]
}
$file = Join-Path $OutDir ('issue-{0:D2}-papers.json' -f $Issue)
[IO.File]::WriteAllText($file, ($out | ConvertTo-Json -Depth 6 -Compress), (New-Object Text.UTF8Encoding $false))
"저장: $file ($([math]::Round((Get-Item $file).Length / 1KB)) KB)"
