$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Yaoyao")
$s.Rate = -2
$dir = New-Item -ItemType Directory -Force public/audio/book
foreach($lesson in @((Get-Content textbook.json -Raw -Encoding UTF8 | ConvertFrom-Json)) + @((Get-Content lower.json -Raw -Encoding UTF8 | ConvertFrom-Json))){
 foreach($card in $lesson.cards){
  if(Test-Path -LiteralPath "$dir\$($card.id).wav"){continue}
  $s.SetOutputToWaveFile("$dir\$($card.id).wav")
  $s.Speak($card.word+"。")
  $s.SetOutputToNull()
 }
}
$s.Dispose()
