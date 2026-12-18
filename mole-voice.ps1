$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice("Microsoft Huihui Desktop")
$s.Rate=-3
$dir=New-Item -ItemType Directory -Force public/audio/mole
$keys='b p m f d t n l g k h j q x zh ch sh r z c s y w a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.Split(' ')
$reads='波 坡 摸 佛 德 特 讷 勒 哥 科 喝 鸡 七 西 知 吃 诗 日 资 疵 丝 衣 乌 啊 哦 鹅 衣 乌 鱼 哀 诶 归的韵母 凹 欧 秋的韵母 耶 约 儿 安 恩 因 春的韵母 云 昂 灯的韵母 英 东的韵母'.Split(' ')
for($i=0;$i -lt $keys.Length;$i++){
 $s.SetOutputToWaveFile("$dir\$($keys[$i]).wav")
 $s.Speak($reads[$i]+'。')
 $s.SetOutputToNull()
}
$s.Dispose()
