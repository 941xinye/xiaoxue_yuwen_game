Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Yaoyao")
$s.Rate=-2
$dir=New-Item -ItemType Directory -Force public/audio
function Write-VoiceFile($name,$line){
 $s.SetOutputToWaveFile("$dir\$name.wav")
 $s.Speak($line)
 $s.SetOutputToNull()
}
foreach($row in (Get-Content characters.json -Raw -Encoding UTF8 | ConvertFrom-Json)){
 $phrase=$row.char+"，"+$row.word+"。"
 Write-VoiceFile $row.id $phrase
 Write-VoiceFile ($row.id+"learn") ($phrase+$row.sentence)
}
Write-VoiceFile good "找对啦！"
Write-VoiceFile again "再听一次。"
Write-VoiceFile done "花儿开啦！你真棒！"
Write-VoiceFile intro "听一听，点一下我读的字。"
Write-VoiceFile picture "看一看图片，点出对应的汉字。"
Write-VoiceFile pairs "先点上面的图片，再点下面的汉字，把它们配成一对。"
Write-VoiceFile more "再试试，你可以的！"
Write-VoiceFile bonus "全部完成啦！真棒！"
Write-VoiceFile sound "点一个拼音，再点对应的汉字。"
Write-VoiceFile part "点上面一个部件，再点下面一个，拼出目标汉字吧！"
Write-VoiceFile clear "找出匹配的图和字，点一点，消掉它们！"
$s.Dispose()
