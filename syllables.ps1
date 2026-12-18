$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Yaoyao")
$s.Rate=-3
$dir=New-Item -ItemType Directory -Force public/audio/syllable
$syllables=@{}
$cards=@(Get-Content characters.json -Raw -Encoding UTF8 | ConvertFrom-Json)+(Get-Content textbook.json -Raw -Encoding UTF8 | ConvertFrom-Json).cards+(Get-Content lower.json -Raw -Encoding UTF8 | ConvertFrom-Json).cards
foreach($card in $cards){$syllables[$card.pinyin]=$card.char}
# Use unambiguous homophones where a single character can have several readings.
$replacements=@{'hé'='河';'qī'='七';'xíng'='形';'cháng'='常';'shù'='树';'shǔ'='鼠';'zhī'='知';'zhǎng'='掌';'zháo'='着';'jǐ'='己';'méi'='梅';'zǐ'='紫';'shǎo'='少';'cān'='餐';'huì'='慧';'xiào'='笑';'bù'='步';'de'='的';'zhōng'='钟';'kōng'='空';'jiān'='尖';'hǎo'='好';'dāo'='刀';'yī'='衣';'jiě'='姐';'shí'='十';'lǜ'='绿';'yuè'='月';'dì'='弟';'shēng'='生';'dá'='达';'zhòng'='众';'shàng'='上'}
foreach($p in $replacements.Keys){$syllables[$p]=$replacements[$p]}
foreach($p in $syllables.Keys){
 $name=($p.ToCharArray() | ForEach-Object {([int]$_).ToString('x')}) -join '-'
 if(Test-Path -LiteralPath "$dir\$name.wav"){continue}
 $s.SetOutputToWaveFile("$dir\$name.wav")
 $s.Speak($syllables[$p]+'。')
 $s.SetOutputToNull()
}
$s.SetOutputToWaveFile((Join-Path $pwd 'public/audio/part.wav'))
$s.Speak('点上面一个部件，再点下面一个，拼出目标汉字吧！')
$s.Dispose()
