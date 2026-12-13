param(
 [Parameter(Mandatory=$true)][ValidateRange(2,2147483647)][int]$VersionCode,
 [Parameter(Mandatory=$true)][string]$VersionName,
 [Parameter(Mandatory=$true)][string]$ReleaseNotes,
 [switch]$AutoContent,
 [int]$MinShellVersion = 108
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$key="$root/.tmp/brainrot-release/id_ed25519"
$known="$root/.tmp/brainrot-known-hosts"
$hostName='brainrot-arena.oldpizzeria.ru'
$apk=Join-Path $PSScriptRoot "BrainrotArena-$VersionCode.apk"
$hash=(Get-FileHash $apk -Algorithm SHA256).Hash.ToLowerInvariant()
$url="https://$hostName/BrainrotArena-$VersionCode.apk"
function SendFile([string]$file,[string]$remoteCommand) {
 $process=New-Object Diagnostics.Process
 $process.StartInfo.FileName='ssh.exe'
 $process.StartInfo.Arguments="-o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=`"$known`" -i `"$key`" brainrot-release@217.197.114.212 `"$remoteCommand`""
 $process.StartInfo.UseShellExecute=$false
 $process.StartInfo.RedirectStandardInput=$true
 [void]$process.Start()
 $stream=[IO.File]::OpenRead($file)
 try {$stream.CopyTo($process.StandardInput.BaseStream)} finally {$stream.Dispose();$process.StandardInput.Close()}
 $process.WaitForExit()
 if($process.ExitCode -ne 0){throw "SSH upload failed ($($process.ExitCode))"}
}
try {$current=Invoke-RestMethod "https://$hostName/latest.json" -TimeoutSec 10}
catch {if(!$_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 404){throw}}
if($current -and $VersionCode -le [int]$current.versionCode){throw 'VersionCode must increase'}
$temp=New-TemporaryFile
$manifest=New-TemporaryFile
try {
 try {SendFile $apk "apk $VersionCode"} catch {Write-Warning 'Upload failed; checking whether the exact version already exists.'}
 Invoke-WebRequest $url -UseBasicParsing -OutFile $temp.FullName -TimeoutSec 180
 if((Get-FileHash $temp.FullName -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hash){throw 'Public APK hash mismatch'}
 $release=@{versionCode=$VersionCode;versionName=$VersionName;apkUrl=$url;sha256=$hash;releaseNotes=$ReleaseNotes}
 if($AutoContent) {
  $release.autoContent=$true
  $release.minShellVersion=$MinShellVersion
 }
 $json=$release|ConvertTo-Json
 [IO.File]::WriteAllText($manifest.FullName,$json)
 SendFile $manifest.FullName 'manifest'
 $published=Invoke-RestMethod "https://$hostName/latest.json" -TimeoutSec 15
 if($published.sha256 -ne $hash -or $published.versionCode -ne $VersionCode){throw 'Public manifest verification failed'}
}finally{$temp.Delete();$manifest.Delete()}
