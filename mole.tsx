import {useEffect,useState} from 'react'
import {Volume2,Star} from 'lucide-react'
import {mix} from './practice'
import './mole.css'

const initials='b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ')
const finals='a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ')
const groups={声母:initials,韵母:finals,混合:[...initials,...finals]}
type Mode=keyof typeof groups
function round(mode:Mode){
 return mix(groups[mode]).slice(0,10).map(target=>{
  const pool=initials.includes(target)?initials:finals
  return {target,holes:mix([target,...mix(pool.filter(x=>x!==target)).slice(0,3),'',''])}
 })
}

function Head({label}:{label:string}){
 return <svg viewBox="0 0 160 144" aria-hidden="true">
  <g fill="#955435" stroke="#653922" strokeWidth="4">
   <circle cx="31" cy="36" r="17"/><circle cx="129" cy="36" r="17"/>
   <path d="M16 134V77Q16 9 80 9T144 77V134Q80 146 16 134Z"/>
  </g>
  <rect x="29" y="23" width="102" height="51" rx="23" fill="#fff3d5"/>
  <text x="80" y="59" textAnchor="middle" fill="#432616" fontFamily="Arial" fontWeight="bold" fontSize="37">{label}</text>
  <ellipse cx="80" cy="116" rx="44" ry="23" fill="#ffdbac"/>
  {[48,112].map(x=><g key={x}>
   <circle cx={x} cy="89" r="8" fill="#302021"/><circle cx={x-2} cy="86" r="3" fill="white"/>
   <ellipse cx={x+(x-80)*.4} cy="105" rx="10" ry="5" fill="#ff957b"/>
  </g>)}
  <ellipse cx="80" cy="102" rx="13" ry="8" fill="#472926"/>
  <path d="M67 115Q80 129 93 115" stroke="#472926" strokeWidth="4" strokeLinecap="round" fill="none"/>
 </svg>
}

export function Mole({play}:{play:(name:string)=>void}){
 const [mode,setMode]=useState<Mode>('声母')
 const [questions,setQuestions]=useState(()=>round('声母'))
 const [index,setIndex]=useState(0)
 const [score,setScore]=useState(0)
 const [wrong,setWrong]=useState<string[]>([])
 const [hit,setHit]=useState(false)
 const q=questions[index]
 const replay=()=>play('mole/'+q.target)
 useEffect(()=>{if(q)replay()},[q])
 useEffect(()=>{
  if(!hit)return
  const timer=setTimeout(()=>{setHit(false);setWrong([]);setIndex(i=>i+1)},540)
  return ()=>clearTimeout(timer)
 },[hit,questions])
 function restart(m:Mode){
  setMode(m);setQuestions(round(m));setIndex(0);setScore(0);setWrong([]);setHit(false)
 }
 function tap(value:string){
  if(hit||wrong.includes(value))return
  if(value!==q.target){setWrong([...wrong,value]);replay();return}
  setHit(true)
  if(!wrong.length)setScore(score+1)
  play(index===questions.length-1?'bonus':'good')
 }
 return <section className="moleGame">
  <h2><Volume2/>拼音打地鼠</h2>
  <div>{(Object.keys(groups) as Mode[]).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{if(m!==mode)restart(m)}}>{m}</button>)}</div>
  {q?<><div className="moleCue">
   <span>第 {index+1} / 10 题</span>
   <button disabled={hit} onClick={replay}><Volume2/>再听一次</button>
   <span><Star fill="#ffd54a" color="#b77519"/> {score}</span>
  </div>
  <div role="status">{hit?'敲对啦！':wrong.length?'再听一遍，换一只地鼠试试！':'听读音，敲对应的地鼠'} </div>
  <div className="burrows" key={index+mode}>{q.holes.map((v,i)=>
   <div key={i}>{v&&<button aria-label={v} disabled={hit||wrong.includes(v)} className={hit&&v===q.target?'bonk':wrong.includes(v)?'missed':''} onClick={()=>tap(v)}><Head label={v}/></button>}</div>
  )}</div></>:<div className="moleEnd"><Star size={72} fill="#ffd54a" color="#b77519"/>
   <h2>找到全部地鼠啦！</h2><p>一次敲对 {score} / 10 题</p>
   <button onClick={()=>restart(mode)}>再玩一轮</button></div>}
 </section>
}
