$ErrorActionPreference = 'Stop'

$vbox = Join-Path $env:ProgramFiles 'Oracle\VirtualBox\VBoxManage.exe'
if (-not (Test-Path -LiteralPath $vbox -PathType Leaf)) {
    throw 'Installe VirtualBox avant de preparer le Lab Linux.'
}

$release = 'https://cloud-images.ubuntu.com/releases/noble/release/'
$imageName = 'ubuntu-24.04-server-cloudimg-amd64.vmdk'
$cache = Join-Path $env:LOCALAPPDATA 'AutoSecAcademy\linux'
$image = Join-Path $cache $imageName
$baseDisk = Join-Path $cache 'autosec-ubuntu-base.vdi'
$checksums = Join-Path $cache 'SHA256SUMS'
[void][IO.Directory]::CreateDirectory($cache)

function Get-ExpectedHash {
    if (Test-Path -LiteralPath $checksums -PathType Leaf) {
        $line = Get-Content -LiteralPath $checksums | Where-Object { $_ -match ('[* ]' + [regex]::Escape($imageName) + '$') }
        if ($line) { return ($line -split '\s+')[0] }
    }
}

$expected = Get-ExpectedHash
if (-not ($expected -and (Test-Path -LiteralPath $image) -and (Get-FileHash -LiteralPath $image).Hash -eq $expected)) {
    foreach ($name in @('SHA256SUMS', $imageName)) {
        curl.exe --fail --silent --show-error --location --proto '=https' --retry 2 --output (Join-Path $cache $name) ($release + $name)
        if ($LASTEXITCODE -ne 0) { throw ('Telechargement incomplet : ' + $name) }
    }
}

$expected = Get-ExpectedHash
if (-not $expected -or (Get-FileHash -LiteralPath $image).Hash -ne $expected) {
    throw 'Empreinte SHA-256 Ubuntu incorrecte.'
}

if (-not (Test-Path -LiteralPath $baseDisk)) {
    $registry = ((& $vbox list hdds) -join "`n") -split '\n\s*\n'
    $location = '^Location:\s+' + [regex]::Escape($image) + '\s*$'
    foreach ($entry in $registry) {
        if ($entry -match ('(?m)' + $location) -and $entry -match '(?m)^UUID:\s+([0-9a-f-]{36})\s*$') {
            & $vbox closemedium disk $Matches[1]
            if ($LASTEXITCODE -ne 0) { throw 'Impossible de preparer le disque Ubuntu de base.' }
        }
    }
    & $vbox clonemedium disk $image $baseDisk --format VDI
    if ($LASTEXITCODE -ne 0) { throw 'Conversion VirtualBox echouee.' }
}
'Disque Ubuntu local pret.'
