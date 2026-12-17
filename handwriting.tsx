import {GameGift} from './gift'
import React,{useRef,useState} from 'react'
import {Eye,EyeOff,Undo2,Eraser,Check,PenLine} from 'lucide-react'

type Props={char:string,strokes:string[],back:()=>void}
export function Handwriting({char,strokes,back}:Props){
 const [guide,setGuide]=useState(true)
 const [lines,setLines]=useState<string[]>([])
 const [finished,finish]=useState(false)
 const draft=useRef<SVGPathElement>(null)
 const active=useRef<number|null>(null)
 function point(e:React.PointerEvent<SVGSVGElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  return [Math.round((e.clientX-rect.left)*1024/rect.width),Math.round((e.clientY-rect.top)*1024/rect.height)].join(' ')
 }
 function start(e:React.PointerEvent<SVGSVGElement>){
  if(finished||active.current!==null||e.button!==0)return
  active.current=e.pointerId
  e.currentTarget.setPointerCapture(e.pointerId)
  draft.current!.setAttribute('d','M'+point(e)+'l0.1 0')
 }
 function draw(e:React.PointerEvent<SVGSVGElement>){
  if(active.current!==e.pointerId)return
  const d=draft.current!
  d.setAttribute('d',d.getAttribute('d')+'L'+point(e))
 }
 function end(e:React.PointerEvent<SVGSVGElement>){
  if(active.current!==e.pointerId)return
  active.current=null
  const d=draft.current!.getAttribute('d')!
  if(e.type!=='pointercancel')setLines(old=>[...old,d])
  draft.current!.removeAttribute('d')
 }
 function reset(){finish(false);setLines([])}
 return <section className="hand">
 <div className="row"><button onClick={back}>返回笔顺</button><b>写一写 · {char}</b>
 <button onClick={()=>setGuide(!guide)}>{guide?<EyeOff/>:<Eye/>}{guide?'藏字':'显字'}</button></div>
 <div className="paper"><svg aria-label={char+'的手写田字格'} viewBox="0 0 1024 1024" onPointerDown={start} onPointerMove={draw} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
 <path d="M512 0V1024M0 512H1024" stroke="#dfafa2" strokeWidth="4" strokeDasharray="16 14"/>
 {guide&&<g transform="translate(0 900) scale(1 -1)" fill="#e2e8de">{strokes.map((d,i)=><path key={i} d={d}/>)}</g>}
 <g className="penLines" stroke="#215a48" strokeWidth="33" fill="none" strokeLinecap="round" strokeLinejoin="round">
 {lines.map((d,i)=><path key={i} d={d}/>)}<path ref={draft}/></g>
 </svg></div>
 <div aria-live="polite">{finished?'写完啦！对照范字看一看吧':lines.length?'已写 '+lines.length+' 笔 · 范字 '+strokes.length+' 笔':'用手指或手写笔在田字格里写字'}</div>
 <div className="handTools">
 <button disabled={!lines.length} onClick={()=>{setLines(lines.slice(0,-1));finish(false)}}><Undo2/>撤销</button>
 <button disabled={!lines.length} onClick={reset}><Eraser/>清空</button>
 {finished?<button onClick={reset}><PenLine/>再写一次</button>:<button disabled={!lines.length} onClick={()=>{finish(true);setGuide(true)}}><Check/>写完了</button>}</div>{finished&&<GameGift/>}
 </section>
}
