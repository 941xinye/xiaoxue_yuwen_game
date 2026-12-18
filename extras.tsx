import chars from './characters.json'
import './extras.css'

export const titles=['抬头看天','山间探险','走进竹林','动物朋友','认识自己','上学去']
export const pics=Array.from('🌞🌙⭐☁🌧⛰💧🟫🪨🔥🌺🌱🌳🍃🎋🐱🐶🐦🐟🐰🖐👣👄👂👀🚪🚗📖✏🎒')
export function Pic({id}:{id:number}){
 if(chars[id].char==='土')return <svg className="soil" viewBox="0 0 100 100" aria-label="一堆泥土">
 <ellipse cx="50" cy="78" rx="46" ry="7" fill="#dcd5b6"/>
 <path d="M6 75Q6 60 21 57Q23 37 37 39Q51 14 70 43Q84 43 86 60L96 75Z" fill="#c38450" stroke="#88502b" strokeWidth="4"/>
 <path d="M23 63l7-3m17-18 6-3m5 25 9 2m11-9-3-3M42 61l-3-3" stroke="#955229" strokeWidth="6" strokeLinecap="round"/></svg>
 return <span className="pic">{pics[id]}</span>
}

type Mode='picture'|'pairs'
type Round={level:number,images:number[],words:number[],choices:number[][],matched:number[],picked?:number,mistakes:number[],helped:number[]}
export type Extras={picture?:Round,pairs?:Round,wins?:string[]}

const symbols:Record<string,string>={
 弓:'🏹',河:'🏞️',晴:'☀️',眼:'👁️',苗:'🌱',吃:'🍽️',唱:'🎤',
 热:'🥵',爱:'❤️',阳:'🌞',抱:'🤗',城:'🏰',走:'🚶',圈:'⭕',
 哭:'😭',听:'👂',跳:'🤸',绳:'🪢',羽:'🪶',球:'⚽',轮:'🛞',
 床:'🛏️',窗:'🪟',笑:'😄',睡:'😴',粽:'🍙',米:'🍚',肉:'🥩',衣:'👕',裤:'👖',
 蚂:'🐜',网:'🕸️',圆:'🔴',寒:'🥶',跑:'🏃',铃:'🔔',饭:'🍚',茶:'🍵',泡:'🫧',
 浪:'🌊',泪:'💧',虾:'🦐',篮:'🧺',豆:'🫘',汤:'🍲',蚊:'🦟',椅:'🪑',
 铅:'✏️',钟:'⏰',灯:'💡',虎:'🐯',熊:'🐻',舌:'👅',猴:'🐒',皂:'🧼',
 病:'🤒',燕:'🐦',湖:'🏞️',鹿:'🦌',象:'🐘',票:'🎫',父:'👨',
 天:'🌌',人:'🧍',一:'1️⃣',二:'2️⃣',三:'3️⃣',四:'4️⃣',五:'5️⃣',上:'⬆️',下:'⬇️',田:'🌾',川:'🏞️',
 爸:'👨',妈:'👩',马:'🐴',路:'🛣️',校:'🏫',王:'🤴',
 画:'🎨',棋:'♟️',木:'🪵',纸:'📄',鸭:'🦆',鸦:'🐦‍⬛',写:'✍️',
 菜:'🥬',瓜:'🍉',果:'🍎',桥:'🌉',雪:'❄️',夜:'🌃',草:'🌿',冰:'🧊',蓝:'🔵',
 秋:'🍂',树:'🌳',黄:'🟡',飞:'🛫',家:'🏠',鸡:'🐔',牙:'🦷',蛙:'🐸',冬:'⛄',男:'👦',女:'👧',
 风:'🌬️',虫:'🐛',绿:'🟢',桃:'🍑',红:'🔴',心:'❤️',包:'👜',尺:'📏',刀:'🔪',旗:'🚩',工:'👷',
 船:'⛵',头:'🙂',黑:'⚫',左:'⬅️',右:'➡️',爷:'👴',奶:'👵',友:'🧑‍🤝‍🧑',
 伞:'☂️',牛:'🐮',羊:'🐑',爪:'🐾',彩:'🌈',问:'❓',音:'🎵'
}
export const hasImage=(char:string)=>!!symbols[char]||chars.some(c=>c.char===char)
export function image(char:string){
 const id=chars.findIndex(c=>c.char===char)
 return id>=0?<Pic id={id}/>:<span className="pic">{symbols[char]}</span>
}
