param(
  [string]$Tools = "$env:ANDROID_HOME\build-tools\35.0.0",
  [string]$Platform = "$env:ANDROID_HOME\platforms\android-35",
  [string]$Key = "$PSScriptRoot\build\debug.keystore"
)
$ErrorActionPreference='Stop'
function run($exe, [string[]]$params) {
  & $exe @params
  if ($LASTEXITCODE -ne 0) { throw "$exe failed ($LASTEXITCODE)" }
}
$root=Split-Path $PSScriptRoot
$java="$env:JAVA_HOME\bin"
$jar="$Platform\android.jar"
$dir="$PSScriptRoot\build\$([guid]::NewGuid().ToString('N'))"
foreach($sub in 'classes','assets','res\drawable-nodpi','dex') {
  New-Item -ItemType Directory -Force -Path "$dir\$sub" | Out-Null
}
Copy-Item "$root\dist\Zachetka.html" "$dir\assets"
Copy-Item "$root\icon192.png" "$dir\res\drawable-nodpi\icon.png"
Copy-Item "$PSScriptRoot\AndroidManifest.xml" "$dir\AndroidManifest.xml"
Copy-Item $jar "$dir\android.jar"
Push-Location $dir
try {
run "$Tools\aapt2.exe" @('compile','--dir',"res",'-o',"res.zip")
run "$Tools\aapt2.exe" @('link','-o',"base.apk",'-I',"android.jar",'--manifest',"AndroidManifest.xml",'-A',"assets","res.zip")
} finally { Pop-Location }
run "$java\javac.exe" @('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',"$Tools\core-lambda-stubs.jar;$jar",'-d',"$dir\classes","$PSScriptRoot\MainActivity.java")
run "$java\jar.exe" @('cf',"$dir\classes.jar",'-C',"$dir\classes",'.')
run "$java\java.exe" @('-cp',"$Tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$jar,'--output',"$dir\dex","$dir\classes.jar")
run "$java\jar.exe" @('uf',"$dir\base.apk",'-C',"$dir\dex",'classes.dex')
Push-Location $dir
try { run "$Tools\zipalign.exe" @('-f','4',"base.apk","aligned.apk") } finally { Pop-Location }
if (!(Test-Path $Key)) {
  run "$java\keytool.exe" @('-genkeypair','-keystore',$Key,'-storepass','android','-keypass','android','-alias','androiddebugkey','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=Android Debug,O=Android,C=US')
}
$apk="$root\dist\Zachetka.apk"
run "$java\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'sign','--ks',$Key,'--ks-pass','pass:android','--out',$apk,"$dir\aligned.apk")
run "$java\java.exe" @('-jar',"$Tools\lib\apksigner.jar",'verify','--verbose',$apk)
Push-Location "$root\dist"
try { run "$Tools\zipalign.exe" @('-c','4',"Zachetka.apk") } finally { Pop-Location }



