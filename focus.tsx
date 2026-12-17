import {useState} from 'react'
import {ArrowLeft, Trophy, Volume2, VolumeX} from 'lucide-react'
import {mix} from './practice'
import voices from './focus-voice.json'
import './focus.css'

type Sound={play:(id:string)=>void,stop:()=>void,muted:boolean,blocked:boolean}
const clips:Record<string,string>=voices

const games=['舒尔特方格','找相同','找不同','分类','找组合','找颜色','图形堆叠空间','图形缺失补全'] as const
type Game=typeof games[number]
const icons=['🔢','🍒','🔎','🧺','🧩','🎨','📦','🔷']
const groups=[
 {name:'水果',items:[...'🍉🍎🍇🍌🍓🍐']},
 {name:'动物',items:[...'🐶🐱🐰🐸🐼🐵']},
 {name:'交通工具',items:[...'🚲🚗🚆🚢🚁🚀']}
]
const colors=['红色','蓝色','绿色','黄色','紫色','橙色']
const fills=['#e64142','#287ad9','#24a35b','#ffda25','#9749c4','#ff8924']
const range=(n:number)=>Array.from({length:n},(_,i)=>i)
type Puzzle={ask:string,tiles:string[],answers:string[],cols:number,example?:string,heights?:number[]}

function puzzle(game:Game,level:number):Puzzle{
 const symbols=mix(groups.flatMap(g=>g.items))
 const [a,b,c,d]=mix(['🔺','🔵','🟩','🔶','⭐','🟪'])
 const size=9+level*3
 switch(game){
  case '舒尔特方格':{
   const cols=3+level,answers=range(cols*cols).map(i=>String(i+1))
   return {ask:'从 1 开始，按顺序点到 '+answers.length,tiles:mix(answers),answers,cols}
  }
  case '找相同':
   return {ask:'点出两个相同的图案',tiles:mix([...symbols.slice(0,size-1),symbols[0]]),answers:[symbols[0],symbols[0]],cols:3}
  case '找不同':{
   const [common,odd]=mix(mix(['羊半','日目','土士','大太','人入','己已','木本','鸟乌'])[0].split(''))
   return {ask:'找出唯一不同的字',tiles:mix([...Array(size-1).fill(common),odd]),answers:[odd],cols:3}
  }
  case '分类':{
   const [group,...others]=mix(groups)
   const answers=mix(group.items).slice(0,3+level)
   return {ask:'点出所有的'+group.name,tiles:mix([...answers,...mix(others.flatMap(g=>g.items)).slice(0,size-answers.length)]),answers,cols:3}
  }
  case '找组合':{
   const example=[a,b,c,d].slice(0,2+level).join('')
   const variants=new Set<string>()
   for(const i of range(level+2)){
    const parts=[...example]
    parts[i]=mix([a,b,c,d].filter(x=>x!==parts[i]))[0]
    variants.add(parts.join(''))
   }
   variants.add([...example].reverse().join(''))
   return {ask:'找出和样板顺序一样的一组',example,tiles:mix([example,...variants]),answers:[example],cols:2}
  }
  case '找颜色':{
   const [color,...rest]=mix(colors)
   const answers=Array(3+level).fill(color)
   return {ask:'点出所有'+color+'的圆',tiles:mix([...answers,...range(size-answers.length).map(i=>rest[i%rest.length])]),answers,cols:3}
  }
  case '图形堆叠空间':{
   const heights=[2+level,...mix([1+level,1+Math.floor(Math.random()*(level+2))]),1]
   const total=heights.reduce((sum,h)=>sum+h,0)
   const tiles=mix([total,...mix([-2,-1,1,2]).slice(0,3).map(n=>total+n)]).map(String)
   return {ask:'每列都堆满了，一共有几个方块？',heights,tiles,answers:[String(total)],cols:2}
  }
  case '图形缺失补全':{
   const pattern=[[a,b],[a,b,c],[a,a,b,c]][level]
   const row=[...pattern,...pattern,...pattern]
   const index=mix(range(pattern.length))[0]+pattern.length
   const answers=row.splice(index,1,'？')
   return {ask:'观察重复的规律，补上问号处的图形',example:row.join(''),tiles:mix([a,b,c,d]),answers,cols:2}
  }
 }
}

function Blocks({heights}:{heights:number[]}){
 return <svg className="focusBlocks" viewBox="0 0 160 205" role="img" aria-label="四列紧密排列的积木">
  {heights.map((height,i)=>range(height).map(z=>
   <g key={i+'-'+z} transform={`translate(${[80,48,112,80][i]} ${[115,131,131,147][i]-32*z})`} stroke="#305d67" strokeWidth="1.6" strokeLinejoin="round">
    <path fill="#c7f5ee" d="M0 -16 32 0 0 16 -32 0Z"/>
    <path fill="#6cd5c9" d="M-32 0 0 16V48L-32 32Z"/>
    <path fill="#399ca6" d="M32 0 0 16V48L32 32Z"/>
   </g>))}
 </svg>
}

export function FocusGames({back,audio}:{back:()=>void,audio:Sound}){
 const [game,choose]=useState<Game>()
 if(game)return <Session audio={audio} game={game} exit={()=>{audio.stop();choose(undefined)}}/>
 return <div className="exam focus">
  <div className="row"><button onClick={back}><ArrowLeft/>返回成绩</button><b>专注力训练</b></div>
  <p>选一个小游戏，每次挑战三关</p>
  <div className="focusMenu">{games.map((name,i)=>
   <button key={name} onClick={()=>choose(name)}><span aria-hidden>{icons[i]}</span>{name}</button>)}</div>
 </div>
}

function Session({game,exit,audio}:{audio:Sound,game:Game,exit:()=>void}){
 const [level,setLevel]=useState(0)
 const [q,setPuzzle]=useState(()=>puzzle(game,0))
 const [picked,pick]=useState<number[]>([])
 const [mistakes,count]=useState(0)
 const [miss,mark]=useState(-1)
 const [start,restart]=useState(()=>Date.now())
 const [elapsed,finish]=useState<number>()
 const done=picked.length===q.answers.length
 const pair=game==='找相同'
 const ordered=game==='舒尔特方格'
 function play(i:number){
  const value=q.tiles[i]
  const correct=pair?(!picked.length||value===q.tiles[picked[0]]):
   ordered?value===q.answers[picked.length]:q.answers.includes(value)
  if(!correct){
   mark(i)
   count(mistakes+1)
   if(pair)pick([])
   return
  }
  mark(-1)
  pick([...picked,i])
  if(level===2&&picked.length+1===q.answers.length){audio.stop();finish(Math.round((Date.now()-start)/100)/10)}
 }
 function next(n:number){
  audio.stop()
  setLevel(n)
  setPuzzle(puzzle(game,n))
  pick([])
  mark(-1)
  if(!n){restart(Date.now());count(0);finish(undefined)}
 }
 return <div className="exam focus">
  <div className="row"><button onClick={exit}><ArrowLeft/>换游戏</button><b>{game}</b><small>{level+1} / 3</small></div>
  {elapsed!==undefined?<div className="examIntro">
   <Trophy size={56} color="#d68a14"/><h2>三关都完成啦！</h2>
   <p>用时 {elapsed} 秒 · 点错 {mistakes} 次</p>
   <button className="submit" onClick={()=>next(0)}>再玩一次</button><button onClick={exit}>训练菜单</button>
  </div>:<>
   <h3><button className="focusRead" disabled={audio.muted} onClick={()=>audio.play('focus/'+clips[q.ask])}>
    {audio.muted?<VolumeX aria-hidden/>:<Volume2 aria-hidden/>}{q.ask}
   </button></h3>
   {audio.muted?<small>已静音，回花园开启声音后可读题</small>:audio.blocked&&<small role="alert">播放失败，请再点一次题目</small>}
   {q.example&&<div className="focusSample">{q.example}</div>}
   {q.heights&&<Blocks heights={q.heights}/>}
   <div className="focusStatus" role="status">
    {done?<button className="submit" onClick={()=>next(level+1)}>答对啦，下一关</button>:
     miss>=0?<strong>再看一看，试一次吧！</strong>:
     ordered?'接下来点 '+q.answers[picked.length]:pair&&picked.length?'再找一个一样的':q.answers.length>1?'已找到 '+picked.length+' / '+q.answers.length:'选出正确答案'}
   </div>
   <div className="focusGrid" style={{gridTemplateColumns:'repeat('+q.cols+', minmax(0,1fr))'}} data-cols={q.cols}>
    {q.tiles.map((value,i)=><button key={level+'-'+i} disabled={done||picked.includes(i)} aria-pressed={picked.includes(i)}
     className={miss===i?'miss':''} onClick={()=>play(i)}>
     {game==='找颜色'?<span className="focusDot" role="img" aria-label={value} style={{background:fills[colors.indexOf(value)]}}/>:value}
    </button>)}
   </div>
  </>}
 </div>
}
