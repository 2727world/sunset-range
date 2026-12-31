# Build from a checkout with npm ci installed. All generated files stay inside
# exports/. Use fresh staging directories so a previous game DB cannot leak.
param([string]$NodeLicense)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$root=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
Push-Location -LiteralPath $root
try {
 $exe=(Get-Command -Name node.exe -CommandType Application | Select-Object -First 1).Source
 $sig=Get-AuthenticodeSignature -LiteralPath $exe
 if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'OpenJS Foundation'){throw 'Official Node.js signature required'}
 $v=(& $exe -p 'process.version').Trim()
 if((& $exe -p 'process.arch') -ne 'x64' -or $v -notmatch '^v\d+\.\d+\.\d+$'){throw 'Requires Windows x64 Node.js'}
 $stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
 $work=Join-Path $root "exports/windows-$stamp"
 $dest=Join-Path $work 'SunsetRange'
 $archive=Join-Path $root "exports/SunsetRange-$stamp-Windows-x64.zip"
 if((Test-Path -LiteralPath $work) -or (Test-Path -LiteralPath $archive)){throw 'Package path is occupied'}
 & npm.cmd run build:local
 if($LASTEXITCODE -ne 0){throw 'Site build failed'}
 foreach($dir in @('runtime','tools/windows','public/core','server','exports/site')){
  New-Item -Path (Join-Path $dest $dir) -ItemType Directory -Force | Out-Null
 }
 Copy-Item -LiteralPath $exe -Destination (Join-Path $dest 'runtime/node.exe')
 $lic=Join-Path $dest 'runtime/LICENSE.txt'
 if($NodeLicense){Copy-Item -LiteralPath $NodeLicense -Destination $lic}
 else{Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/nodejs/node/$v/LICENSE" -OutFile $lic -TimeoutSec 60}
 if(!(Select-String -LiteralPath $lic -Pattern 'Node.js is licensed' -Quiet)){throw 'Missing Node.js license'}
 foreach($name in @('CREDITS.md','package.json','package-lock.json','tools/windows/launch.mjs')){
  Copy-Item -LiteralPath $name -Destination (Join-Path $dest $name)
 }
 foreach($name in @('server','public/core')){
  Get-ChildItem -LiteralPath $name -File -Filter '*.js' | Copy-Item -Destination (Join-Path $dest $name)
 }
 # Include only released client assets, even when other files exist locally.
 $site=(Resolve-Path -LiteralPath 'exports/site').Path
 foreach($file in Get-ChildItem -LiteralPath $site -File -Recurse -Force){
  $rel=$file.FullName.Substring($site.Length+1).Replace('\','/')
  if($rel -notmatch '^(?:index\.html|licenses\.txt|voices/[a-z]+-[0-9a-f]{12}\.mp3|(?:game|piece|look)-[A-Z0-9]{8}\.(?:js|css)|(?:materials|models|fonts|posters)/[-\w.]+\.(?:glb|woff2|webp|svg|txt|png|jpg))$'){throw "Unexpected client file $rel"}
  $path=Join-Path $dest "exports/site/$rel"
  [System.IO.Directory]::CreateDirectory((Split-Path -Parent $path))|Out-Null
  Copy-Item -LiteralPath $file.FullName -Destination $path
 }
 foreach($name in @('Start.cmd','Stats.cmd','Guide.txt')){
  $content=[System.IO.File]::ReadAllText((Join-Path $PSScriptRoot $name)).Replace("`r",'').Replace("`n","`r`n")
  [System.IO.File]::WriteAllText((Join-Path $dest $name),$content)
 }
 Push-Location -LiteralPath $dest
 try{
  & npm.cmd ci --omit=dev --ignore-scripts --no-audit --no-fund
  if($LASTEXITCODE -ne 0){throw 'Dependency installation failed'}
 }finally{Pop-Location}
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 [System.IO.Compression.ZipFile]::CreateFromDirectory($dest,$archive,[System.IO.Compression.CompressionLevel]::Optimal,$true)
 Write-Output $archive
}finally{Pop-Location}
