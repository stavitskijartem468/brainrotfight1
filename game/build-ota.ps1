param(
 [int]$VersionCode = 2,
 [string]$VersionName = '1.1.0',
 [string]$AndroidPlayer = 'E:/un/6000.6.9f1/Editor/Data/PlaybackEngines/AndroidPlayer'
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
 $env:JAVA_HOME = "$AndroidPlayer/OpenJDK"
 $tools = "$AndroidPlayer/SDK/build-tools/36.0.0"
 $jar = "$AndroidPlayer/SDK/platforms/android-34/android.jar"
 $build = New-Item -ItemType Directory -Force "out/ota-$VersionCode"
 function Run($exe,[string[]]$arguments) {
  & $exe @arguments
  if ($LASTEXITCODE -ne 0) { throw "$exe failed ($LASTEXITCODE)" }
 }
 [xml]$manifest=Get-Content AndroidManifest.xml -Raw
 $ns='http://schemas.android.com/apk/res/android'
 $manifest.DocumentElement.SetAttribute('versionCode',$ns,[string]$VersionCode)
 $manifest.DocumentElement.SetAttribute('versionName',$ns,$VersionName)
 $manifest.Save("$build/AndroidManifest.xml")
 $sources=@(Get-ChildItem src/*.java | ForEach-Object FullName)
 Run "$env:JAVA_HOME/bin/javac.exe" (@('-encoding','UTF-8','-source','8','-target','8','-classpath',$jar,'-d',"$build")+$sources)
 $classes=@(Get-ChildItem "$build/game" -Recurse -Filter *.class | ForEach-Object FullName)
 Run "$tools/d8.bat" (@('--lib',$jar,'--output',"$build")+$classes)
 Run "$tools/aapt.exe" @('package','-f','-M',"$build/AndroidManifest.xml",'-A','assets','-I',$jar,'-F',"$build/raw.apk")
 Push-Location $build
 try {Run "$tools/aapt.exe" @('add','raw.apk','classes.dex')} finally {Pop-Location}
 Run "$tools/zipalign.exe" @('-f','4',"$build/raw.apk","$build/aligned.apk")
 $apk=Join-Path $PWD "BrainrotArena-$VersionCode.apk"
 Run "$tools/apksigner.bat" @('sign','--ks','out/debug.jks','--ks-pass','pass:android','--out',$apk,"$build/aligned.apk")
 Run "$tools/apksigner.bat" @('verify','--print-certs',$apk)
} finally {Pop-Location}
