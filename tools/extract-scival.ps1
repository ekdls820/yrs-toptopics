<#
  SciVal export workbook -> data/issue-NN.json  (원본 엑셀은 저장소에 올리지 않습니다)

  사용 예:
    powershell -ExecutionPolicy Bypass -File tools\extract-scival.ps1 `
      -Xlsx "C:\...\Scival 자료 추출(TC.431).xlsx" -Issue 4 `
      -Description "블록체인 기술을 에너지 거래 및 보안·추적 시스템에 응용하는 연구를 중심으로, ..." `
      -YonseiDocTypes "Article & Review=42;Conference paper=12;Books & book chapters=2"

  시트 이름이 아니라 SciVal 'Data set' 이름으로 표를 찾습니다:
    Summary metrics / Publications by Subject Area / Keyphrase analysis /
    Publications by CiteScore quartile / Top 100 countries & regions /
    Top 100 Scopus sources / Topics within Topic Cluster /
    All Topics by Scholarly Output (국가 · 기관) /
    Scholarly Output vs Field-Weighted Citation Impact vs ... (전세계·국가·기관 요약) /
    Multiple Metrics (연도별 논문수·FWCI)
#>
param(
  [Parameter(Mandatory = $true)][string]$Xlsx,
  [Parameter(Mandatory = $true)][int]$Issue,
  [string]$Description = '',
  [string]$YonseiDocTypes = '',
  [string]$Country = 'SOUTH KOREA',
  [string]$CountryRowName = 'South Korea',
  [string]$Institution = '연세대학교',
  [string]$SiteRoot = (Split-Path -Parent $PSScriptRoot)
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

# --- read workbook (works even while it is open in Excel) ---
$tmp = [System.IO.Path]::GetTempFileName()
$in = [System.IO.File]::Open($Xlsx, 'Open', 'Read', 'ReadWrite')
$outS = [System.IO.File]::Create($tmp); $in.CopyTo($outS); $outS.Close(); $in.Close()
$zip = [System.IO.Compression.ZipFile]::OpenRead($tmp)
function Read-Xml($name) {
  $e = $zip.GetEntry($name); if (-not $e) { return $null }
  $sr = New-Object System.IO.StreamReader($e.Open(), [System.Text.Encoding]::UTF8)
  $t = $sr.ReadToEnd(); $sr.Close(); return [xml]$t
}
$shared = @()
$sx = Read-Xml 'xl/sharedStrings.xml'
if ($sx) { foreach ($si in $sx.sst.si) { $shared += $si.InnerText } }
$wb = Read-Xml 'xl/workbook.xml'
$rels = Read-Xml 'xl/_rels/workbook.xml.rels'
$relMap = @{}; foreach ($r in $rels.Relationships.Relationship) { $relMap[$r.Id] = $r.Target }
$nsR = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

# every row of every sheet: list of @{ n=rowNumber; c=@{ 'A'='..'; 'B'='..' } }
$sheets = @()
foreach ($s in $wb.workbook.sheets.sheet) {
  $target = $relMap[$s.GetAttribute('id', $nsR)] -replace '^/?xl/', ''
  $doc = Read-Xml ('xl/' + $target)
  $rows = New-Object System.Collections.Generic.List[object]
  foreach ($row in $doc.worksheet.sheetData.row) {
    $cells = @{}
    foreach ($c in $row.c) {
      $v = $c.v
      if ($c.t -eq 's') { $v = $shared[[int]$v] } elseif ($c.t -eq 'inlineStr') { $v = $c.is.InnerText }
      if ($null -ne $v) { $cells[($c.r -replace '\d', '')] = ([string]$v).Trim([char]0xFEFF, ' ') }
    }
    $rows.Add(@{ n = [int]$row.r; c = $cells })
  }
  $sheets += , @{ name = $s.name; rows = $rows }
}
$zip.Dispose(); Remove-Item $tmp

# --- split into SciVal blocks (each starts with 'Data set') ---
$blocks = @()
foreach ($sh in $sheets) {
  $cur = $null
  foreach ($r in $sh.rows) {
    if ($r.c['A'] -eq 'Data set') {
      $cur = @{ dataset = $r.c['B']; sheet = $sh.name; meta = @{}; rows = New-Object System.Collections.Generic.List[object] }
      $blocks += , $cur; continue
    }
    if ($null -eq $cur) { continue }
    $cur.rows.Add($r)
  }
}
foreach ($b in $blocks) {
  foreach ($r in $b.rows) {
    $k = $r.c['A']
    if ($k -in 'Entity', 'Entities', 'Year range', 'Date exported', 'Date last updated' -and $r.c['B'] -and -not $b.meta[$k]) { $b.meta[$k] = $r.c['B'] }
    if ($k -match '^Entit' -and $r.c['C']) { $b.meta.Remove($k) }   # header row, not metadata
  }
}
function Find-Block([string]$prefix, [string]$entityLike = $null) {
  foreach ($b in $blocks) {
    if ($b.dataset -like "$prefix*") {
      $ent = '' + $b.meta['Entity'] + $b.meta['Entities']
      if (-not $entityLike -or $ent -like "*$entityLike*") { return $b }
    }
  }
  return $null
}
# table under a header row whose column A equals $headerA -> list of ordered dicts keyed by header text
function Get-Table($block, [string]$headerA) {
  $out = New-Object System.Collections.Generic.List[object]
  if (-not $block) { return $out }
  $hdr = $null
  foreach ($r in $block.rows) {
    if (-not $hdr) {
      if ($r.c['A'] -eq $headerA) {
        $hdr = [ordered]@{}
        foreach ($col in ($r.c.Keys | Sort-Object { $_.Length }, { $_ })) {
          $name = $r.c[$col]; $i = 2
          while ($hdr.Values -contains $name) { $name = $r.c[$col] + " #$i"; $i++ }
          $hdr[$col] = $name
        }
        $prev = $r.n
      }
      continue
    }
    $a = $r.c['A']
    if (-not $a -or $a -like '©*' -or $r.n -ne $prev + 1) { break }
    $prev = $r.n
    $o = [ordered]@{}
    foreach ($col in $hdr.Keys) { $o[$hdr[$col]] = $r.c[$col] }
    $out.Add($o)
  }
  return $out
}
function Num($v) { if ($null -eq $v -or $v -eq '' -or $v -eq '-') { return $null }; return [double]::Parse($v, [Globalization.CultureInfo]::InvariantCulture) }
function Rnd($v, [int]$d = 2) { $n = Num $v; if ($null -eq $n) { return $null }; return [math]::Round($n, $d) }
function ExcelDate($v) { if (-not $v) { return $null }; return [DateTime]::FromOADate([double]$v).ToString('yyyy-MM-dd') }
$warn = New-Object System.Collections.Generic.List[string]

# --- Summary metrics (cluster overview) ---
$sumB = Find-Block 'Summary metrics'
$sum = @{}
if ($sumB) { foreach ($r in $sumB.rows) { if ($r.c['A'] -and $r.c['B']) { $sum[$r.c['A']] = $r.c['B'] } } } else { $warn.Add('Summary metrics 없음') }
$entity = $sumB.meta['Entity']
$tc = if ($entity -match '\((TC\.\d+)\)') { $Matches[1] } else { '' }
$title = ($entity -replace '\s*\(TC\.\d+\)\s*$', '').Trim()
$yr = $sumB.meta['Year range'] -split ' to '

# --- comparison summary (world / country / institution) ---
$cmpB = Find-Block 'Scholarly Output vs'
$cmp = Get-Table $cmpB 'Entity'
function Pick-Entity($like) { foreach ($e in $cmp) { if ($e['Entity'] -like "*$like*") { return $e } }; return $null }
$cW = $null; foreach ($e in $cmp) { if ($e['Entity'] -notlike "*$Country*" -and $e['Entity'] -notlike "*$Institution*") { $cW = $e } }
$cK = Pick-Entity $Country; $cY = Pick-Entity $Institution
if (-not $cmpB) { $warn.Add('전세계·국가·기관 비교 요약(Scholarly Output vs ...) 없음') }

# --- yearly output / FWCI ---
$mmB = Find-Block 'Multiple Metrics'
$mmRows = @(); $years = @()
if ($mmB) {
  foreach ($r in $mmB.rows) {
    if ($r.c['A'] -eq 'Entity') { foreach ($col in 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O') { if ($r.c[$col] -match '^\d{4}$') { $years += @{ col = $col; y = [int]$r.c[$col] } } }; continue }
    if ($r.c['C'] -in 'Scholarly Output', 'Field-Weighted Citation Impact') { $mmRows += , $r }
  }
} else { $warn.Add('연도별 Multiple Metrics 없음') }
function Series($entLike, $metric, $notLike = $null) {
  foreach ($r in $mmRows) {
    $e = $r.c['A']
    $ok = if ($notLike) { ($e -notlike "*$Country*" -and $e -notlike "*$Institution*") } else { $e -like "*$entLike*" }
    if ($ok -and $r.c['C'] -eq $metric) { return @($years | ForEach-Object { Rnd $r.c[$_.col] }) }
  }
  return @()
}
$yearList = @($years | ForEach-Object { $_.y })

# --- subject areas ---
$subjRows = Get-Table (Find-Block 'Publications by Subject Area') 'Subject Area'
$worldOut = Num $sum['Scholarly Output']
$subjects = @()
foreach ($s in $subjRows) {
  if ($s['Subcategory'] -ne '-') { continue }
  $o = Num $s['Scholarly Output']
  $subjects += [ordered]@{ name = $s['Subject Area']; output = $o; share = [math]::Round($o / $worldOut * 100, 1); citations = Num $s['Citations']; fwci = Rnd $s['Field-weighted Citation Impact'] }
}
$subjects = @($subjects | Sort-Object { - $_.output })

# --- CiteScore quartiles ---
$jq = Get-Table (Find-Block 'Publications by CiteScore quartile') 'CiteScore quartile'
$jqOut = [ordered]@{}
foreach ($q in $jq) {
  $k = ($q['CiteScore quartile'] -split ' ')[0]
  if ($k -notmatch '^Q\d') { continue }
  $jqOut[$k] = @($yearList | ForEach-Object { Num $q["$_"] })
}

# --- countries, sources, topics, keyphrases ---
$countries = @()
$rank = 0; $koreaRank = $null
foreach ($c in (Get-Table (Find-Block 'Top 100 countries') 'Country/Region')) {
  $rank++
  if ($c['Country/Region'] -eq $CountryRowName) { $koreaRank = $rank }
  $countries += [ordered]@{ rank = $rank; name = $c['Country/Region']; output = Num $c['Scholarly Output']; fwci = Rnd $c['Field-Weighted Citation Impact']; citations = Num $c['Citation Count'] }
}
$sources = @()
foreach ($s in (Get-Table (Find-Block 'Top 100 Scopus sources') 'Source ID' | Select-Object -First 20)) {
  $sources += [ordered]@{ id = $s['Source ID']; name = $s['Scopus Source']; type = $s['Source type']; output = Num $s['Scholarly Output']; fwci = Rnd $s['Field-Weighted Citation Impact']; citations = Num $s['Citation Count'] }
}
$topicRows = Get-Table (Find-Block 'Topics within Topic Cluster') 'Topics'
$topics = @()
foreach ($t in ($topicRows | Select-Object -First 20)) {
  $topics += [ordered]@{ name = $t['Topics']; id = $t['Topic Number']; output = Num $t['Scholarly Output']; fwci = Rnd $t['Field-Weighted Citation Impact']; pp = Rnd $t['Prominence percentile'] 3 }
}
$keys = @()
foreach ($k in (Get-Table (Find-Block 'Keyphrase analysis') 'Keyphrase' | Select-Object -First 50)) {
  $keys += [ordered]@{ name = $k['Keyphrase']; relevance = Rnd $k['Relevance (max value = 1.00)']; growth = Rnd ($k[@($k.Keys)[2]]) 1 }
}
function Entity-Topics($like, [int]$n) {
  $res = @()
  foreach ($t in (Get-Table (Find-Block 'All Topics by Scholarly Output' $like) 'Topic' | Select-Object -First $n)) {
    $res += [pscustomobject]@{ name = $t['Topic']; id = $t['Topic Number']; output = Num $t['Scholarly Output']; fwci = Rnd $t['Field-Weighted Citation Impact']; pp = Rnd $t['Prominence percentile'] 3 }
  }
  return , $res
}

function Entity-Summary($row, $outKey) {
  if (-not $row) { return $null }
  return [ordered]@{
    output = Num $row['Scholarly Output']; fwci = Rnd $row['Field-Weighted Citation Impact']; citations = Num $row['Citation Count']
    top10Pct = Rnd $row['Output in Top 10% Citation Percentiles (%)'] 1
    topJournal25Pct = Rnd $row['Publications in Top 25% Journal Percentiles by CiteScore Percentile (%)'] 1
    intlCollabPct = Rnd $row['International Collaboration (%)'] 1
  }
}

$exportDates = @($blocks | ForEach-Object { $_.meta['Date exported'] } | Where-Object { $_ } | ForEach-Object { [double]$_ })
$world = Entity-Summary $cW
if (-not $world) { $world = [ordered]@{ output = $worldOut; fwci = Rnd $sum['Field-Weighted Citation Impact (Mean)']; citations = Num $sum['Citation Count'] } }
$world['intlCollab'] = Num $sum['International Collaboration']
$world['pp'] = Rnd $sum['Topic Prominence percentile'] 3
$world['outputByYear'] = Series '' 'Scholarly Output' $true
$world['fwciByYear'] = Series '' 'Field-Weighted Citation Impact' $true
$world['subjects'] = $subjects
$world['journalQuartiles'] = $jqOut
$world['sources'] = $sources
$world['countries'] = @($countries | Select-Object -First 20)
$world['topicCount'] = $topicRows.Count
$world['topics'] = $topics
$world['keyphrases'] = $keys

$korea = Entity-Summary $cK
if ($korea) {
  $korea['rank'] = $koreaRank
  $korea['outputByYear'] = Series $Country 'Scholarly Output'
  $korea['fwciByYear'] = Series $Country 'Field-Weighted Citation Impact'
  $korea['topics'] = Entity-Topics $Country 20
} else { $warn.Add("국가($Country) 요약 없음") }
if ($koreaRank) { $kc = $countries[$koreaRank - 1]; $world['koreaRow'] = $kc }

$yon = Entity-Summary $cY
if ($yon) {
  $yon['outputByYear'] = Series $Institution 'Scholarly Output'
  $yon['fwciByYear'] = Series $Institution 'Field-Weighted Citation Impact'
  $yon['topics'] = Entity-Topics $Institution 10
  if ($YonseiDocTypes) {
    $dt = [ordered]@{}
    foreach ($p in ($YonseiDocTypes -split ';')) { $kv = $p -split '='; if ($kv.Count -eq 2) { $dt[$kv[0].Trim()] = [int]$kv[1] } }
    $yon['docTypes'] = $dt
  }
} else { $warn.Add("기관($Institution) 요약 없음") }

$data = [ordered]@{
  issue = $Issue; tc = $tc; title = $title; description = $Description
  period = [ordered]@{ from = [int]$yr[0]; to = [int]$yr[1] }
  extracted = if ($exportDates.Count) { ExcelDate ($exportDates | Measure-Object -Maximum).Maximum } else { $null }
  years = $yearList
  world = $world; korea = $korea; yonsei = $yon
}

$dataDir = Join-Path $SiteRoot 'data'
New-Item -ItemType Directory -Force $dataDir | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)
$file = Join-Path $dataDir ('issue-{0:D2}.json' -f $Issue)
[System.IO.File]::WriteAllText($file, ($data | ConvertTo-Json -Depth 12), $utf8)

# issues.json index (newest first)
$idxFile = Join-Path $dataDir 'issues.json'
$list = @()
if (Test-Path $idxFile) { $list = @([System.IO.File]::ReadAllText($idxFile, $utf8) | ConvertFrom-Json) | Where-Object { $_.issue -ne $Issue } }
$list += [pscustomobject]@{ issue = $Issue; tc = $tc; title = $title; description = $Description; period = "$($yr[0])-$($yr[1])"; extracted = $data.extracted; output = $world.output; fwci = $world.fwci; pp = $world.pp }
$list = @($list | Sort-Object { - $_.issue })
[System.IO.File]::WriteAllText($idxFile, (ConvertTo-Json -InputObject $list -Depth 4), $utf8)

# 호별 주소 폴더(no.N/index.html): 페이지는 폴더 이름에서 호수를 읽으므로 기존 호의 index.html을 그대로 복사
$pageDir = Join-Path $SiteRoot ('no.{0}' -f $Issue)
$tpl = Get-ChildItem $SiteRoot -Directory -Filter 'no.*' | Where-Object { Test-Path (Join-Path $_.FullName 'index.html') } | Select-Object -First 1
if (-not (Test-Path (Join-Path $pageDir 'index.html')) -and $tpl) {
  New-Item -ItemType Directory -Force $pageDir | Out-Null
  Copy-Item (Join-Path $tpl.FullName 'index.html') (Join-Path $pageDir 'index.html')
}
"페이지: no.$Issue/index.html (업로드 위치: 저장소의 no.$Issue 폴더)"
"저장: $file"
"#$Issue $tc $title | 논문 $($world.output), FWCI $($world.fwci), PP $($world.pp), 추출일 $($data.extracted)"
"한국: $($korea.output)건 (국가순위 $($korea.rank)위) / 연세대: $($yon.output)건"
if ($warn.Count) { '확인 필요:'; $warn | ForEach-Object { " - $_" } }
