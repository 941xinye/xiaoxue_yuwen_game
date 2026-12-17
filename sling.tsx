import {useEffect,useRef,useState} from 'react'
import {Crosshair,RotateCcw,Star} from 'lucide-react'
import words from './wordPinyin.json'
import './sling.css'

const modes=['拼音打词组','词组打拼音','组词']
const dict:Record<string,string>=words
const pool=Object.keys(dict).filter(w=>w.length===2)
// 前两个字为答案，后两个字为该题专用干扰项
const combos='天空齿伞 耳朵瓜桥 足球云纸 火车齿奶 学校伞瓜 铅笔鸡云 书包蛙齿 西瓜笔奶 雪花牙棋 飞机奶齿 牙齿云草 青蛙伞奶 森林笔鸟 贝壳云棋 医生瓜船 朋友雨笔 牛奶棋伞 雨伞牙鸡 兔子棋云 拼音草鱼 音乐瓜伞 桌子蛙云'.split(' ')
function shuffle<T>(items:T[]){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function deck(mode:number){
 return shuffle(mode===2?combos:pool).slice(0,5).map(item=>{
  const word=item.slice(0,2)
  const label=(w:string)=>mode===1?dict[w]:w
  const answer=mode===2?word[1]:label(word)
  const others=mode===2?[...item.slice(2)]:shuffle([...new Set(pool.filter(w=>dict[w]!==dict[word]).map(label))]).slice(0,2)
  return {word,answer,choices:shuffle([answer,...others]),prompt:[dict[word],word,word[0]+' □'][mode]}
 })
}
export function Sling({play}:{play:(name:string)=>void}){
 const [mode,setMode]=useState(0)
 return <section className="sling panel">
  <div className="slingTabs">{modes.map((m,i)=><button key={m} aria-pressed={mode===i} onClick={()=>setMode(i)}>{m}</button>)}</div>
  <Round key={mode} mode={mode} play={play}/>
 </section>
}
type Point={x:number,y:number}
function Round({mode,play}:{mode:number,play:(name:string)=>void}){
 const [cards,deal]=useState(()=>deck(mode))
 const [index,next]=useState(0),[score,points]=useState(0)
 const [misses,miss]=useState<number[]>([])
 const [hit,setHit]=useState(-1)
 const [pull,aim]=useState<Point|null>(null),[flight,move]=useState<Point|null>(null)
 const field=useRef<SVGSVGElement>(null)
 const drag=useRef<(Point & {id:number})|null>(null)
 const [small,resize]=useState(innerWidth<720)
 const frame=useRef(0),timer=useRef(0)
 useEffect(()=>{
  const observer=new ResizeObserver(([e])=>resize(e.contentRect.width<620))
  observer.observe(field.current!)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame.current);clearTimeout(timer.current)}
 },[])
 const done=index===cards.length,q=cards[Math.min(index,cards.length-1)]
 const W=small?550:1000,H=small?640:480,X=small?125:208,Y=H-151
 const targetX=W-(small?142:195),rows=[H*.21,H*.47,H*.73]
 const busy=done||!!flight||hit>=0&&q.choices[hit]===q.answer
 const ball=flight??pull??{x:X,y:Y}
 // 拉得越低，落点越高。固定横向射程，便于低年级孩子控制。
 function landing(p:Point){return Y+64-(p.y-Y)*(small?6:4.6)}
 function arc(p:Point,end:number,t:number){
  return {x:p.x+(targetX-p.x)*t,y:p.y+(end-p.y)*t-4*105*t*(1-t)}
 }
 function nearest(y:number){return rows.findIndex(r=>Math.abs(y-r)<H*.117)}
 function shoot(p:Point,end:number){
  if(busy)return
  aim(null);setHit(-1);move(p)
  const start=performance.now()
  function tick(now:number){
   const t=Math.min(1,(now-start)/550)
   move(arc(p,end,t))
   if(t<1){frame.current=requestAnimationFrame(tick);return}
   const i=nearest(end)
   move(null);setHit(i===-1?-2:i)
   if(q.choices[i]!==q.answer){
    if(i!==-1)miss(a=>[...a,i])
    return
   }
   play('good')
   if(!misses.length)points(n=>n+1)
   timer.current=window.setTimeout(()=>{setHit(-1);miss([]);next(n=>n+1)},1200)
  }
  frame.current=requestAnimationFrame(tick)
 }
 function point(e:React.PointerEvent){
  return new DOMPoint(e.clientX,e.clientY).matrixTransform(field.current!.getScreenCTM()!.inverse())
 }
 function stretch(e:React.PointerEvent){
  const p=point(e),d=drag.current!
  return {x:Math.max(42,Math.min(X,X+p.x-d.x)),y:Y+Math.max(-20,Math.min(100,p.y-d.y))}
 }
 const correct=hit>=0&&q.choices[hit]===q.answer
 return <>
 <div className="slingInfo"><b>{Math.min(index+1,5)} / 5</b>{done&&<strong>挑战完成</strong>}<b><Star fill="#ffc836" color="#df9226"/>{score}</b></div>
 <div className="range">
 <svg ref={field} viewBox={`0 0 ${W} ${H}`} aria-label="拖动小兔瞄准"
 onPointerMove={e=>{if(drag.current?.id===e.pointerId)aim(stretch(e))}}
 onPointerCancel={()=>{drag.current=null;aim(null)}}
 onPointerUp={e=>{
  if(drag.current?.id!==e.pointerId)return
  const p=stretch(e);drag.current=null;aim(null)
  if(Math.hypot(X-p.x,Y-p.y)>12)shoot(p,landing(p))
 }}>
 <defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#72cef6"/><stop offset="1" stopColor="#fffdd8"/></linearGradient>
  <g id="mist" fill="#fff" opacity=".8"><rect width="150" height="34" rx="17"/><circle cx="48" r="30"/><circle cx="92" r="42"/></g>
  <g id="pine"><path stroke="#956743" strokeWidth="13" d="M0 0v-75"/><path fill="#369c78" d="M0-150Q-8-145-48-37Q0-20 48-37Z"/><path fill="#5fbd79" d="M0-150L-34-73Q0-60 34-73Z"/></g>
 </defs>
 <rect width={W} height={H} fill="url(#sky)"/>
 <circle cx="78" cy="78" r="42" fill="#ffe882" stroke="#fff5bc" strokeWidth="9"/>
 <use href="#mist" x="102" y="95"/><use href="#mist" x={W*.48} y="64"/>
 <ellipse cx={W*.63} cy={H} rx={W*.59} ry={H*.49} fill="#80d5ad"/>
 <ellipse cx="50" cy={H} rx={W*.6} ry={H*.41} fill="#a3df86"/>
 {[12,W*.42,W*.48,W-18].map((x,i)=><use key={i} href="#pine" transform={`translate(${x} ${H-52}) scale(${[1.3,.65,.92,1.6][i]})`}/>)}
 <ellipse cx={W/2} cy={H+45} rx={W} ry="117" fill="#82cf53" stroke="#c5ef6b" strokeWidth="14"/>
 {Array.from({length:16},(_,i)=><g key={i} transform={`translate(${(i*173)%W} ${H-13-i%3*17})`}><circle r="8" fill={i%2?'white':'#ffaba0'}/><circle r="4" fill="#ffcb31"/></g>)}
 <g transform={`translate(${X} ${Y})`}>
 <ellipse cy="108" rx="75" ry="13" fill="#4c922e" opacity=".4"/>
 {['#763f25','#e49746','#ffbf68'].map((color,i)=><path key={color} d="M-51 -6Q-44 46 0 51L3 100M0 51Q42 45 51 -6" stroke={color} strokeWidth={[32,23,6][i]} strokeLinecap="round" fill="none"/>)}
 </g>
 {!flight&&<path d={`M${X-52} ${Y}L${ball.x} ${ball.y+10}L${X+52} ${Y}`} stroke="#673739" strokeWidth="11" fill="none"/>}
 {pull&&Array.from({length:19},(_,i)=>{
  const p=arc(pull,landing(pull),(i+1)/20)
  return <circle key={i} cx={p.x} cy={p.y} r="5" fill="white" stroke="#459bb2"/>
 })}
 <g transform={`translate(${ball.x} ${ball.y}) rotate(${flight?18:0})`} style={{cursor:pull?'grabbing':'grab'}}
 onPointerDown={e=>{
  if(busy||drag.current)return
  const p=point(e);drag.current={x:p.x,y:p.y,id:e.pointerId}
  field.current!.setPointerCapture(e.pointerId);setHit(-1);aim({x:X,y:Y})
 }}>
 <circle r="58" fill="transparent"/>
 {[-1,1].map(n=><g key={n} transform={`rotate(${n*17})`}><ellipse cy="-39" rx="12" ry="29" stroke="#733f32" strokeWidth="4" fill="white"/><ellipse cy="-42" rx="6" ry="19" fill="#ffafad"/></g>)}
 <ellipse rx="40" ry="35" fill="#fffdf4" stroke="#733f32" strokeWidth="4"/>
 {[-1,1].map(n=><g key={n}><circle cx={n*15+4} cy="-4" r="5" fill="#512d22"/><ellipse cx={n*25} cy="9" rx="8" ry="5" fill="#ffaca3"/></g>)}
 <path d="M-5 7q5 8 10 0q5 8 10 0" stroke="#653723" strokeWidth="3" fill="none"/>
 <path d="M-25 26Q0 39 24 26L27 37Q0 51-29 37L-52 48L-44 34L-54 24Z" fill="#ff643f" stroke="#b74329" strokeWidth="3"/>
 </g>
 </svg>
 {!done&&<strong className="slingPrompt" style={{left:X/W*100+'%',bottom:(H-Y+90)/H*100+'%'}}>{q.prompt}</strong>}
 {!done&&q.choices.map((a,i)=><button key={i} disabled={busy||!!pull} className={'bull '+(hit===i?(correct?'pop':'oops'):pull&&nearest(landing(pull))===i?'aimed':'')} style={{left:targetX/W*100+'%',top:rows[i]/H*100+'%',fontSize:(mode===1?Math.min(38,322/a.length):44)/W*100+'cqw'}} onClick={()=>shoot({x:X,y:Y},rows[i])}>{a}</button>)}
 {done&&<div className="slingEnd"><Crosshair size={48}/><strong>一次答对 {score} / 5</strong>{cards.map(c=><div key={c.word}>{c.word}　{dict[c.word]}</div>)}<button onClick={()=>{deal(deck(mode));points(0);next(0)}}><RotateCcw/>再玩一轮</button></div>}
 </div>
 <div className="slingTip" aria-live="polite">{done?'本轮的词都会读了吗？':correct?'答对啦！ '+q.word+'　'+dict[q.word]:hit===-2?'差一点，再瞄准试试！':hit>=0?'再想想，试试别的靶子！':'向左下拉小兔，松手发射，也可以直接点靶子'}</div>
 </>
}
