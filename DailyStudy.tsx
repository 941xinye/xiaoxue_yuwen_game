import {unitNumber} from './curriculum'
import React,{useState} from 'react'
import {daily,formats,readings} from './daily'
import {mix} from './practice'
import {ChevronRight,BookOpen,CheckCircle2} from 'lucide-react'
import './daily.css'

type Props={unit:number,done:string[],mark:(id:string,correct:boolean)=>void,back:()=>void}
export function DailyStudy({unit,done,mark,back}:Props){
 const [title,lines]=readings[unit-1]
 const [mode,setMode]=useState('')
 const [index,next]=useState(0)
 const [wrong,miss]=useState<string[]>([])
 const [solved,solve]=useState(false)
 const [score,grade]=useState(0)
 const items=daily.filter(t=>t.unit===unit)
 const questions=items.filter(t=>t.format===mode),q=questions[index]
 const options=React.useMemo(()=>q?mix([q.answer,...mix(q.options.filter(x=>x!==q.answer)).slice(0,2)]):[],[q])
 function start(name:string){setMode(name);next(0);miss([]);solve(false);grade(0)}
 function choose(value:string){
  if(solved||wrong.includes(value))return
  if(value!==q.answer){
   if(!wrong.length)mark(q.id,false)
   miss([...wrong,value]);return
  }
  if(!wrong.length){grade(score+1);mark(q.id,true)}
  solve(true)
 }
 return <section className="dailyStudy">
  <div className="row"><button onClick={()=>mode?start(''):back()}><BookOpen size={17}/>{mode?'返回原文':'返回本课'}</button>
  <b>{mode||'日积月累'}</b><small>{mode?Math.min(index+1,questions.length)+' / '+questions.length:'第 '+unitNumber(unit)+' 单元'}</small></div>
  {!mode?<><article className="reading"><h2>{title}</h2>
   {lines.map(([line])=><div key={line}>{line}</div>)}</article>
   {formats.map((name,i)=>{
    const count=items.filter(t=>t.format===name&&done.includes(t.id)).length
    return <button className="dailyMode" key={name} onClick={()=>start(name)}>
     <span>{count===lines.length?<CheckCircle2 size={18}/>:i+1}</span>{name}
     <small>已掌握 {count}/{lines.length}</small><ChevronRight size={18}/></button>
   })}</>:q?<><progress max={questions.length} value={index+Number(solved)}/>
    <div className="dailyPrompt">{solved?q.prompt.replace('＿',q.answer):q.prompt}</div>
    <div role="status">{solved?'答对啦！'+q.answer:wrong.length?'再想想，换一个词试试':'选出正确的词语'}</div>
    <div className="dailyOptions">{options.map(v=><button key={v} aria-pressed={solved&&v===q.answer} disabled={solved||wrong.includes(v)} onClick={()=>choose(v)}>{v}</button>)}</div>
    {solved&&<button className="start" onClick={()=>{next(index+1);miss([]);solve(false)}}>{index+1===questions.length?'看成绩':'下一题'}</button>}
   </>:<div className="bookFinish"><h2>一次答对 {score} / {questions.length} 题</h2>
    <button onClick={()=>start(mode)}>再练一次</button><button onClick={()=>start('')}>换种练习</button></div>}
 </section>
}
