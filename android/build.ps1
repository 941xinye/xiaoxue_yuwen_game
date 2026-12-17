$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
Set-Location $root
$tools="$env:LOCALAPPDATA\BunnyBuild"
$bin="$tools\android-15"
$jar="$tools\android-35\android.jar"
$java="$tools\jdk17.0.21_1\bin"
$out=Join-Path $tools ("out-"+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force "$out\classes","$root\release" | Out-Null
function Invoke-CheckedProgram($programPath){
 & $programPath @args
 if($LASTEXITCODE -ne 0){throw "$programPath returned $LASTEXITCODE"}
}
Invoke-CheckedProgram node node_modules/typescript/bin/tsc --noEmit
Invoke-CheckedProgram node node_modules/vite/bin/vite.js build --target chrome80
Invoke-CheckedProgram "$bin\aapt2.exe" compile --dir android/res -o "$out\res.zip"
Invoke-CheckedProgram "$bin\aapt2.exe" link -I $jar --manifest android/AndroidManifest.xml -o "$out\base.apk" "$out\res.zip"
Invoke-CheckedProgram "$java\javac.exe" -encoding UTF-8 --release 8 -classpath $jar -d "$out\classes" android/GardenActivity.java
Invoke-CheckedProgram "$java\jar.exe" cf "$out\app.jar" -C "$out\classes" .
Invoke-CheckedProgram "$java\java.exe" -cp "$bin\lib\d8.jar" com.android.tools.r8.D8 --min-api 24 --lib $jar --output $out "$out\app.jar"
Invoke-CheckedProgram python android/assets.py $out
Invoke-CheckedProgram "$bin\zipalign.exe" 4 "$out\base.apk" "$out\aligned.apk"
$store="$tools\garden.p12"
$password="$tools\key.dpapi"
if(!(Test-Path $password)){
 $secret=[guid]::NewGuid().ToString('N')
 ConvertTo-SecureString $secret -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $password
}
$env:GARDEN_PASSWORD=[Net.NetworkCredential]::new('',(Get-Content $password | ConvertTo-SecureString)).Password
try {
 if(!(Test-Path $store)){
  Invoke-CheckedProgram "$java\keytool.exe" -genkeypair -keystore $store -storetype PKCS12 '-storepass:env' GARDEN_PASSWORD -alias garden -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Bunny Garden'
 }
 $apk="$root\release\BunnyGarden-1.5.0.apk"
 Invoke-CheckedProgram "$java\java.exe" -jar "$bin\lib\apksigner.jar" sign --ks $store --ks-pass env:GARDEN_PASSWORD --out $apk "$out\aligned.apk"
 Invoke-CheckedProgram "$java\java.exe" -jar "$bin\lib\apksigner.jar" verify --verbose $apk
 Invoke-CheckedProgram "$bin\zipalign.exe" -c 4 $apk
 Get-FileHash $apk
}finally{Remove-Item Env:GARDEN_PASSWORD}
