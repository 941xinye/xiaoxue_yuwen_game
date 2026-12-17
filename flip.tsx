import {useEffect,useState} from 'react'
import {Flower2,RotateCcw,Trophy} from 'lucide-react'
import chars from './characters.json'
import './flip.css'

function shuffle(cards:typeof chars){
 for(let i=cards.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[cards[i],cards[j]]=[cards[j],cards[i]]
 }
 return cards
}
function deal(size:number){
 const pairs=shuffle([...chars]).slice(0,size)
 return shuffle([...pairs,...pairs])
}
type Props={play:(name:string)=>void}
export function Flip({play}:Props){
 const [size,resize]=useState(4)
 const [round,restart]=useState(0)
 return <section className="flipGame" data-size={size}>
  <div className="flipHead"><strong>识字翻翻乐</strong>
   {[4,6,10,16].map(n=><button key={n} aria-pressed={size===n} onClick={()=>resize(n)}>{n} 对</button>)}
   <button aria-label="重新发牌" onClick={()=>restart(r=>r+1)}><RotateCcw size={19}/></button>
  </div>
  <Board key={size+'-'+round} size={size} play={play} again={()=>restart(r=>r+1)}/>
 </section>
}
function Board({size,play,again}:Props & {size:number,again:()=>void}){
 const [cards]=useState(()=>deal(size))
 const [seconds,setSeconds]=useState(5)
 const preview=seconds>0
 useEffect(()=>{
  if(!preview)return
  const timer=setInterval(()=>setSeconds(s=>Math.max(0,s-1)),1000)
  return ()=>clearInterval(timer)
 },[preview])
 const [open,turn]=useState<number[]>([])
 const [found,collect]=useState<typeof chars>([])
 const [moves,count]=useState(0)
 const [a,b]=open
 const busy=open.length===2
 const hit=busy&&cards[a]===cards[b]
 useEffect(()=>{
  if(!busy)return
  const timer=setTimeout(()=>{
   if(hit)collect(prev=>[...prev,cards[a]])
   turn([])
  },hit?650:1100)
  return ()=>clearTimeout(timer)
 },[busy,hit,cards,a])
 function reveal(i:number){
  play(cards[i].id)
  if(open.length)count(m=>m+1)
  turn([...open,i])
 }
 return <>
  {preview?<div className="flipPreview">
   <span role="status">记住位置，{seconds} 秒后盖牌</span>
   <button onClick={()=>setSeconds(0)}>开始</button>
  </div>:<div className="flipStats">已消除 {found.length} / {size} 对　·　尝试 {moves} 次</div>}
  {found.length===size?<div className="flipWin">
   <Trophy size={56} color="#e99016"/><strong>全部配对成功！</strong>
   <div>{found.map(c=><button key={c.id} onClick={()=>play(c.id+'learn')}>{c.word}</button>)}</div>
   <button onClick={again}>再玩一轮</button>
  </div>:<>
   {!preview&&<div className="flipHint" role="status">{busy?hit?'配对成功！'+cards[a].word:'记住位置，再试试':open.length?'再翻一张，找找「'+cards[a].char+'」':'翻开两张相同的汉字牌就能消除'}</div>}
   <div className="flipGrid">{cards.map((c,i)=>{
    if(found.includes(c))return <span key={i}/>
    const up=preview||open.includes(i)
    return <button key={i} className={up?hit?'up hit':'up':''} disabled={busy||up} aria-label={up?c.char:'翻开第'+(i+1)+'张牌'} onClick={()=>reveal(i)}>
     {up?<><small>{c.pinyin}</small>{c.char}</>:<Flower2/>}
    </button>
   })}</div>
  </>}
 </>
}
