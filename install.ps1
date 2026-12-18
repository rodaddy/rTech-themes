param(
  [string[]]$Theme = @(),
  [string]$Dir = "",
  [switch]$List,
  [switch]$Uninstall
)

$ErrorActionPreference = "Stop"

$HomeDir = if ($env:USERPROFILE) { $env:USERPROFILE } else { [Environment]::GetFolderPath("UserProfile") }
$DirProvided = -not [string]::IsNullOrWhiteSpace($Dir)
if (-not $DirProvided) {
  $Dir = Join-Path $HomeDir ".t3\userdata\themes"
}

$Ref = if ($env:RTECH_THEMES_REF) { $env:RTECH_THEMES_REF } else { "main" }
$RawBase = "https://raw.githubusercontent.com/rodaddy/rTech-themes/$Ref/themes"

$AllThemes = @(
  "rtech-light",
  "rtech-space-teal",
  "rtech-space-violet",
  "rtech-space-amber",
  "rtech-space-rose",
  "rtech-magma",
  "rtech-bioluminescence",
  "rtech-noir",
  "rtech-abyssal-bio",
  "rtech-neon-noir",
  "rtech-city-rain",
  "rtech-diwali",
  "rtech-fall",
  "rtech-halloween",
  "rtech-thanksgiving",
  "rtech-christmas",
  "rtech-winter",
  "rtech-ufo-abduction",
  "rtech-ufo-area51",
  "rtech-ufo-mothership",
  "rtech-ufo-roswell",
  "rtech-genesis",
  "rtech-prairie",
  "rtech-obsidian"
)

if ($List) {
  if ($Uninstall -or $Theme.Count -gt 0 -or $DirProvided) {
    throw "-List cannot be combined with -Uninstall, -Theme, or -Dir."
  }
  $AllThemes | ForEach-Object { Write-Output $_ }
  return
}

if ($Theme.Count -gt 0) {
  foreach ($id in $Theme) {
    if ($AllThemes -notcontains $id) {
      throw "Unknown theme ID '$id'. Run with -List to see valid IDs."
    }
  }
  $Selected = $Theme
} else {
  $Selected = $AllThemes
}

if ($Uninstall) {
  $removed = 0
  foreach ($id in $Selected) {
    $target = Join-Path $Dir "$id.json"
    if (Test-Path -LiteralPath $target -PathType Container) {
      throw "Refusing to remove directory '$target'."
    }
    if (Test-Path -LiteralPath $target -PathType Leaf) {
      Remove-Item -LiteralPath $target
      $removed++
    }
  }
  Write-Host "Removed $removed rTech theme(s) from $Dir."
  return
}

if (Test-Path -LiteralPath $Dir -PathType Leaf) {
  throw "Target path '$Dir' exists and is a file, not a directory."
}
New-Item -ItemType Directory -Force -Path $Dir | Out-Null

$LocalThemesDir = if ($PSScriptRoot) { Join-Path $PSScriptRoot "themes" } else { "" }

$installed = 0
foreach ($id in $Selected) {
  $dest = Join-Path $Dir "$id.json"
  $destItem = $null
  $destIsReparse = $false
  try {
    $destItem = Get-Item -LiteralPath $dest -Force -ErrorAction Stop
    $destIsReparse = (($destItem.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0)
  } catch [System.Management.Automation.ItemNotFoundException] {
    $destItem = $null
  }

  if ($null -ne $destItem -and $destItem.PSIsContainer -and -not $destIsReparse) {
    throw "Destination '$dest' is a directory; cannot overwrite."
  }

  $tmp = Join-Path $Dir "__rtech-tmp-$id-$([Guid]::NewGuid().ToString('N')).tmp"
  try {
    $localSrc = if ($LocalThemesDir) { Join-Path $LocalThemesDir "$id.json" } else { "" }
    if ($localSrc -and (Test-Path -LiteralPath $localSrc -PathType Leaf)) {
      Copy-Item -LiteralPath $localSrc -Destination $tmp -Force
    } else {
      Invoke-WebRequest -UseBasicParsing -Uri "$RawBase/$id.json" -OutFile $tmp
    }

    if ((Get-Item -LiteralPath $tmp -Force).Length -le 0) {
      throw "Downloaded/copied theme '$id' is empty."
    }

    # Replace existing file atomically; unlink symlinks/reparse points directly so we never follow them
    if ($destIsReparse) {
      if ($destItem.PSIsContainer) {
        [System.IO.Directory]::Delete($dest)
      } else {
        [System.IO.File]::Delete($dest)
      }
      [System.IO.File]::Move($tmp, $dest)
    } elseif ($null -ne $destItem) {
      [System.IO.File]::Replace($tmp, $dest, [NullString]::Value)
    } else {
      [System.IO.File]::Move($tmp, $dest)
    }
    $installed++
  } finally {
    if (Test-Path -LiteralPath $tmp -PathType Leaf) {
      Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
    }
  }
}

$total = (Get-ChildItem -LiteralPath $Dir -Filter "*.json" -File -ErrorAction SilentlyContinue).Count
Write-Host "Installed $installed rTech theme(s) into $Dir."
if ($total -gt 32) {
  Write-Warning "$Dir has $total theme files; T3 Code loads up to 32."
}
Write-Host "Select a theme in T3 Code (Settings -> Appearance) or run:"
Write-Host "  t3 theme set rtech-obsidian"
