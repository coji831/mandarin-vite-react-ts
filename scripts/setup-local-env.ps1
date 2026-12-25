# Fills .env.local with whatever is missing, using the CLIs you are signed in to.
# .env.example decides what is required: every uncommented NAME= line in it.
# Existing values are never replaced. Only names are printed, never values.
#
# Sign in once per machine:
#   gcloud auth login
#   neonctl auth
#   railway login
#   gh auth refresh -h github.com -s read:packages   (only if NPM_TOKEN is not set yet)
#
# Run from the repo root:  .\scripts\setup-local-env.ps1
param(
    [string]$EnvFile = (Join-Path $PSScriptRoot "..\.env.local"),
    [string]$Template = (Join-Path $PSScriptRoot "..\.env.example")
)
$ErrorActionPreference = "Stop"
$gcp = "pinyin-pal-nonprod"
$neonProject = "withered-cloud-38648847"                 # Neon pinyin-pal-nonprod
$railwayProject = "c48132e5-f465-471b-837a-aae5e94b00ce" # Railway pinyin-pal-nonprod
$keysDir = Join-Path $PSScriptRoot "..\keys"             # ignored by git
New-Item -ItemType Directory -Force $keysDir | Out-Null

$before = if (Test-Path $EnvFile) { [string](Get-Content $EnvFile -Raw) } else { "" }
$script:text = $before

# A value may be quoted and run over several lines; the last definition wins, as in dotenv.
function Find-Var($name) {
    [regex]::Matches($script:text, "(?m)^[ \t]*$name=('[^']*'|`"[^`"]*`"|[^\r\n]*)") | Select-Object -Last 1
}
function Get-Var($name) {
    $m = Find-Var $name
    if ($m) { $m.Groups[1].Value.Trim().Trim('"', "'") }
}
function Set-Var($name, $value) {
    $quote = if ($value.Contains('"')) { "'" } else { '"' }
    $line = "$name=$quote$value$quote"
    $m = Find-Var $name
    if ($m) { $script:text = $script:text.Remove($m.Index, $m.Length).Insert($m.Index, $line) }
    else {
        if ($script:text -and -not $script:text.EndsWith("`n")) { $script:text += "`n" }
        $script:text += "$line`n"
    }
}
function Test-Missing($value) { -not $value -or $value -match "your-|<password>|xxxx|\.\.\." }

function New-Secret {
    $bytes = [byte[]]::new(32)
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    ($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
}
function Get-NeonUrl($branch) {
    $url = neonctl connection-string $branch --project-id $neonProject --pooled
    if ($url -match "^postgres") { "$url" }
}
function New-ServiceAccountKey($account) {
    $file = Join-Path $keysDir "new-$account.json"
    try {
        gcloud iam service-accounts keys create $file --iam-account="$account@$gcp.iam.gserviceaccount.com" *> $null
        if (Test-Path $file) { Get-Content $file -Raw | ConvertFrom-Json | ConvertTo-Json -Compress }
    }
    finally { Remove-Item $file -ErrorAction SilentlyContinue }
}
# gcloud's own output is discarded because it can contain the key.
function Get-GeminiKey {
    $find = { gcloud services api-keys list --project=$gcp --filter="displayName=gemini-local" --format="value(name)" | Select-Object -First 1 }
    $key = & $find
    if (-not $key) {
        gcloud services api-keys create --project=$gcp --display-name=gemini-local `
            --service-account="gemini-service@$gcp.iam.gserviceaccount.com" `
            --api-target=service=generativelanguage.googleapis.com *> $null
        $key = & $find
    }
    if ($key) { gcloud services api-keys get-key-string $key --format="value(keyString)" }
}
# Staging uses the same non-production Redis database; REDIS_KEY_PREFIX keeps local keys apart.
function Get-RedisUrl {
    $vars = railway variable list -p $railwayProject -e staging -s app --json | ConvertFrom-Json
    $vars.REDIS_URL
}

# How to make each value that has no usable default in the template.
$generators = @{
    DATABASE_URL             = { Get-NeonUrl "dev" }
    TEST_DATABASE_URL        = { Get-NeonUrl "test" }
    JWT_ACCESS_SECRET        = { New-Secret }
    JWT_REFRESH_SECRET       = { New-Secret }
    GCS_SERVICE_ACCOUNT_JSON = { New-ServiceAccountKey "storage-service" }
    TTS_SERVICE_ACCOUNT_JSON = { New-ServiceAccountKey "tts-service" }
    GEMINI_API_KEY           = { Get-GeminiKey }
    REDIS_URL                = { Get-RedisUrl }
}

$missing = @()
foreach ($line in Get-Content $Template) {
    if ($line -notmatch "^([A-Z][A-Z0-9_]*)=(.*)$") { continue }
    $name = $Matches[1]
    $default = $Matches[2].Trim().Trim('"', "'")
    if (-not (Test-Missing (Get-Var $name))) { "{0,-26} present" -f $name; continue }
    $value = $null
    try {
        if ($generators.ContainsKey($name)) { $value = & $generators[$name] }
        elseif (-not (Test-Missing $default)) { $value = $default }
    }
    catch { $value = $null } # the message could echo a value, so report the name only
    if ($value) { Set-Var $name "$value"; "{0,-26} added" -f $name }
    else { $missing += $name; "{0,-26} MISSING" -f $name }
}

if ($script:text -cne $before) {
    if ($before) { Copy-Item $EnvFile (Join-Path $keysDir "env.local.bak") -Force }
    [System.IO.File]::WriteAllText([System.IO.Path]::GetFullPath($EnvFile), $script:text)
}

# npm reads NPM_TOKEN from the user environment, not from .env.local.
if ($env:NPM_TOKEN -or [Environment]::GetEnvironmentVariable("NPM_TOKEN", "User")) { "{0,-26} present (environment)" -f "NPM_TOKEN" }
else {
    $token = Get-Var "NPM_TOKEN"
    if (-not $token -and (gh auth status 2>&1 | Out-String) -match "read:packages") { $token = gh auth token }
    if ($token) {
        [Environment]::SetEnvironmentVariable("NPM_TOKEN", "$token", "User")
        "{0,-26} added to your user environment; open a new terminal" -f "NPM_TOKEN"
    }
    else { $missing += "NPM_TOKEN"; "{0,-26} MISSING" -f "NPM_TOKEN" }
}

if ($missing) { Write-Warning "Still missing: $($missing -join ', '). Check the sign-ins at the top of this script." }
