$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice=$s.GetInstalledVoices() | Where-Object {$_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'zh-CN'} | Select-Object -First 1
 if(!$voice){throw 'No zh-CN voice'}
 $voice.VoiceInfo.Name
 $s.SelectVoice($voice.VoiceInfo.Name)
 $s.Rate=-2
 $dir=New-Item -ItemType Directory -Force "$PSScriptRoot/public/audio/focus"
 $lines=Get-Content "$PSScriptRoot/focus-voice.json" -Raw -Encoding UTF8 | ConvertFrom-Json
 foreach($line in $lines.PSObject.Properties){
  $s.SetOutputToWaveFile("$dir\$($line.Value).wav")
  $s.Speak($line.Name.Replace(' ',''))
  $s.SetOutputToNull()
 }
}finally{$s.Dispose()}
