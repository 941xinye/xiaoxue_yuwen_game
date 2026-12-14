$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Yaoyao")
$s.Rate = -2
$dir = New-Item -ItemType Directory -Force public/audio/book
foreach($lesson in (Get-Content textbook.json -Raw -Encoding UTF8 | ConvertFrom-Json)){
 foreach($card in $lesson.cards){
  $s.SetOutputToWaveFile("$dir\$($card.id).wav")
  $s.Speak($card.word+"。")
  $s.SetOutputToNull()
 }
}
$s.Dispose()
