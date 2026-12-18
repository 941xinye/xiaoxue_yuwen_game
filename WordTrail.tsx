import lessons from './textbook.json'
import {useEffect,useRef,useState} from 'react'
import {Pause,Play,RotateCcw,Star} from 'lucide-react'
import dictionary from './wordPinyin.json'
import './trail.css'

const py:Record<string,string>=dictionary
const audio=new Map(lessons.flatMap(l=>l.cards.map(c=>[c.word,'book/'+c.id] as const)))
const pool=[...audio.keys()].filter(w=>w.length===2)
const colors=['#ffac88','#8cdbff','#ffe079','#bda8ff','#99ecba','#ffa9c8']
const pick=(a:string[])=>a[Math.floor(Math.random()*a.length)]
function deal(){
 const words:string[]=[]
 while(words.length<8){
  const w=pick(pool)
  if(!words.some(x=>py[x]===py[w]))words.push(w)
 }
 return words
}

export function WordTrail({play}:{play:(name:string)=>void}){
 const [reverse,switchMode]=useState(false)
 const [round,restart]=useState(0)
 return <section className="trail">
  <div className="trailModes">{['听音选词组','听音选拼音'].map((label,i)=>
   <button key={label} aria-pressed={reverse===!!i} onClick={()=>switchMode(!!i)}>{label}</button>)}</div>
  <Track key={round+Number(reverse)*.5} reverse={reverse} restart={()=>restart(round+1)} play={play}/>
 </section>
}

function Track({reverse,restart,play}:{reverse:boolean,restart:()=>void,play:(name:string)=>void}){
 const [deck]=useState(deal)
 const [words,setWords]=useState(deck)
 const [ammo,load]=useState(()=>pick(deck))
 const [phase,setPhase]=useState<'ready'|'moving'|'paused'|'won'|'lost'>('ready')
 const [shot,fire]=useState('')
 const [message,tell]=useState('')
 const [streak,count]=useState(0)
 const [time,tick]=useState(0)
 const [portrait,resize]=useState(()=>innerWidth<innerHeight*.91)
 const w=portrait?510:1000,h=portrait?698:500
 const cx=w/2,cy=h-155,r=portrait?185:278
 const path=useRef<SVGPathElement>(null)
 const [length,measure]=useState(0)
 const moving=phase==='moving'
 const danger=time>=45000
 const replay=()=>play(audio.get(ammo)!)
 const covered=phase==='paused'||phase==='won'||phase==='lost'
 useEffect(()=>{if(!covered)replay()},[ammo,covered])
 useEffect(()=>{
  const adapt=()=>resize(innerWidth<innerHeight*.91)
  const hide=()=>{if(document.hidden)setPhase(p=>p==='moving'?'paused':p)}
  window.addEventListener('resize',adapt)
  document.addEventListener('visibilitychange',hide)
  return ()=>{window.removeEventListener('resize',adapt);document.removeEventListener('visibilitychange',hide)}
 },[])
 useEffect(()=>measure(path.current!.getTotalLength()),[portrait])
 useEffect(()=>{
  if(!moving||shot)return
  let prev=performance.now()
  const timer=setInterval(()=>{
   const now=performance.now()
   const elapsed=now-prev
   tick(t=>Math.min(60000,t+elapsed))
   prev=now
  },32)
  return ()=>clearInterval(timer)
 },[moving,shot])
 useEffect(()=>{if(time>=60000)setPhase('lost')},[time])
 useEffect(()=>{
  if(!shot)return
  const timer=setTimeout(()=>{
   fire('')
   if(shot!==ammo){
    count(0);tell(shot+' 读 '+py[shot]+'，再试试！');replay()
    return
   }
   const left=words.filter(x=>x!==shot)
   setWords(left);count(streak+1);tell(shot+' · '+py[shot]+'  ✓')
   if(!left.length)play('done')
   if(!left.length)setPhase('won')
   else {load(pick(left));tick(t=>Math.max(0,t-3000))}
  },320)
  return ()=>clearTimeout(timer)
 },[shot])
 function shoot(word:string){
  if(shot||time>=60000||(!moving&&phase!=='ready'))return
  setPhase('moving');fire(word);tell('')
 }
 // Keep the tail on the track as the chain shrinks.
 const initial=(words.length-1)*118
 const head=initial+(length-initial)*time/60000
 const points=words.map((_,i)=>path.current?.getPointAtLength(head-i*118)??{x:70,y:h-74})
 const target=points[words.indexOf(shot)]
 const angle=target?Math.atan2(target.y-cy,target.x-cx)*180/Math.PI+90:0
 const position=(x:number,y:number)=>({left:x/w*100+'%',top:y/h*100+'%'})
 return <>
  <div className="trailBar">
   <b><Star fill="#ffcf4a" color="#ea9726"/>{8-words.length} / 8</b>
   <span role="status">{danger&&moving?'快到终点啦！':message||'听读音，点对应的泡泡'}</span>
   <button aria-label={moving?'暂停':'开始'} disabled={!!shot||covered} onClick={()=>setPhase(moving?'paused':'moving')}>{moving?<Pause/>:<Play/>}</button>
   <button aria-label="重新开始" onClick={restart}><RotateCcw/></button>
  </div>
  <div className={'trailField '+(portrait?'tall':'wide')} style={{aspectRatio:w+'/'+h}}>
   <svg viewBox={'0 0 '+w+' '+h} width="100%" height="100%" aria-hidden="true">
    <defs>
     <path id="bubbleLane" ref={path} d={`M70 ${h-74} V${70+r} a${r} ${r} 0 0 1 ${r} ${-r} H${w-70-r} a${r} ${r} 0 0 1 ${r} ${r} V${h-74}`}/>
    </defs>
    <g fill="none" strokeLinecap="round">
     <use href="#bubbleLane" stroke="#82c7ae" strokeWidth="101"/>
     <use href="#bubbleLane" stroke="#fff5ca" strokeWidth="92"/>
     <use href="#bubbleLane" stroke="#e7c485" strokeWidth="7" strokeDasharray="12 22"/>
    </g>
    <g textAnchor="middle" fontWeight="bold">
     <circle cx={w-70} cy={h-74} r="50" stroke="#fff" strokeWidth="6" fill={danger?'#e84d43':'#935535'}/>
     <text x={w-70} y={h-65} fill="white" fontSize="28">终点</text>
     <text x={cx} y={cy-144} fill="#237364" fontSize="26">{streak>1?streak+' 连中！':'小兔泡泡炮'}</text>
    </g>
    <g transform={`translate(${cx} ${cy})`}>
     <ellipse cy="90" rx="109" ry="18" fill="#489e8244"/>
     <g stroke="#206477" strokeWidth="6">
      <g transform={`rotate(${angle})`}>
       <rect x="-35" y="-100" width="70" height="98" fill="#44bdbc"/>
       <rect x="-46" y="-114" rx="11" width="92" height="32" fill="#92ede0"/>
      </g>
      <circle r="79" fill="#38b4b1"/>
      <circle r="66" fill="#fff9e6"/>
      {[-1,1].map(i=><circle key={i} cx={i*61} cy="60" r="31" fill="#ffc75b"/>)}
     </g>
     <g fill="#fff" stroke="#946447" strokeWidth="4">
      <ellipse cx="-15" cy="31" rx="9" ry="23"/><ellipse cx="15" cy="31" rx="9" ry="23"/>
      <ellipse cy="62" rx="42" ry="33"/>
     </g>
     <g fill="#643c31"><circle cx="-16" cy="58" r="4"/><circle cx="16" cy="58" r="4"/><path d="M-5 65h10L0 71Z"/></g>
     <circle cx="-26" cy="69" r="6" fill="#ffac99"/><circle cx="26" cy="69" r="6" fill="#ffac99"/>
    </g>
   </svg>
   {words.map((word,i)=>{
    const p=points[i]
    return <button key={word} className={'trailBall '+(shot===word?(word===ammo?'pop':'miss'):'')} style={{...position(p.x,p.y),backgroundColor:colors[deck.indexOf(word)%6]}} onClick={()=>shoot(word)}>
     {reverse?py[word].split(' ').map((s,j)=><span key={j} style={s.length>5?{fontSize:"calc(2.25 * var(--unit))"}:undefined}>{s}</span>):word}
    </button>
   })}
   <button className="trailAmmo" disabled={!!shot||covered} onClick={replay} style={{...position(cx,cy-12),pointerEvents:"auto",margin:0}}>再听一次</button>
   {target&&<strong className="trailAmmo flying" style={{...position(target.x,target.y),'--dx':(cx-target.x)/w*100+'cqw','--dy':(cy-12-target.y)/w*100+'cqw'} as React.CSSProperties}>●</strong>}
   {covered&&<div className="trailCover">
    <h2>{phase==='paused'?'已暂停':phase==='won'?'全部消除啦！':'泡泡到终点啦'}</h2>
    <div>本轮消除 {8-words.length} 个词组</div>
    <button onClick={phase==='paused'?()=>setPhase('moving'):restart}>{phase==='paused'?'继续游戏':'再玩一局'}</button>
   </div>}
  </div>
 </>
}
