import {GameGift} from './gift'
import React,{useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,Pause,Play,Search} from 'lucide-react'
import {Handwriting} from './handwriting'
import {library} from './practice'
type Data={names:string[],strokes:string[],medians:number[][][]}
const all=Array.from(new Set(library.map(c=>c.char)))
export function Strokes({initial='水',onLearn}:{initial?:string,onLearn:(id:string)=>void}){
 const [char,pick]=useState(initial)
 const [query,type]=useState('')
 const [data,load]=useState<Data>()
 const [writing,write]=useState(false)
 const [step,show]=useState(0)
 const [auto,run]=useState(false)
 const [anim,animate]=useState(false)
 const [speed,delay]=useState(1300)
 const [fail,error]=useState(false)
 useEffect(()=>{
  const abort=new AbortController()
  load(undefined);error(false);show(0);run(false);animate(false)
  fetch('./strokes/'+char+'.json',{signal:abort.signal}).then(r=>r.json()).then(d=>{if(!abort.signal.aborted)load(d)}).catch(()=>{if(!abort.signal.aborted)error(true)})
  return ()=>abort.abort()
 },[char])
 useEffect(()=>{
  if(!auto||!data)return
  const t=setTimeout(()=>step+1<data.names.length?show(step+1):(run(false),animate(false)),speed)
  return ()=>clearTimeout(t)
 },[auto,step,speed,data])
 useEffect(()=>{
  if(data&&!auto&&(writing||step===data.names.length-1)){
   const card=library.find(item=>item.char===char)
   if(card)onLearn(card.id)
  }
 },[data,step,auto,writing])
 function go(n:number){show(n);run(false);animate(false)}
 if(writing&&data)return <Handwriting char={char} strokes={data.strokes} back={()=>write(false)}/>
 const hits=query?all.filter(c=>query.includes(c)||library.some(x=>x.char===c&&x.pinyin.normalize('NFD').replace(/\p{M}/gu,'').startsWith(query.toLowerCase()))):all
 return <div className="strokes"><div className="row"><b>笔画笔顺</b><label><Search size={17}/><input value={query} onChange={e=>type(e.target.value.trim())} placeholder="搜汉字或拼音" aria-label="搜汉字或拼音"/></label></div>
 <div className="charStrip">{hits.map(c=><button key={c} aria-pressed={char===c} onClick={()=>{pick(c);go(0)}}>{c}</button>)}{!hits.length&&'字库中还没有这个字'}</div>
 {data?<><div className="writing"><svg viewBox="0 0 1024 1024" aria-label={char+'的笔顺'}>
 <path d="M512 0V1024M0 512H1024" stroke="#dba894" strokeWidth="5" strokeDasharray="20 15"/>
 <g transform="translate(0 900) scale(1 -1)">
 {data.strokes.map((d,i)=><path key={i} d={d} fill={i<step?'#294938':'#e4e7dc'}/>)}
 <clipPath id="strokeClip"><path d={data.strokes[step]}/></clipPath>
 <path key={char+step} className={anim?"ink":""} style={{animationDuration:speed*.77+'ms',animationPlayState:auto?'running':'paused'}} d={'M'+data.medians[step].map(p=>p.join(' ')).join(' L')} fill="none" stroke="#eb6435" strokeWidth="182" strokeLinecap="round" strokeLinejoin="round" clipPath="url(#strokeClip)" pathLength="1"/>
 </g></svg></div>
 <b aria-live="polite">{char} · 第 {step+1} / {data.names.length} 笔　{data.names[step]}</b>
 <div className="transport"><button disabled={!step} onClick={()=>go(step-1)}><ChevronLeft/>上一步</button>
 <button aria-pressed={auto} onClick={()=>{if(!anim&&step===data.names.length-1)show(0);animate(true);run(!auto)}}>{auto?<><Pause/>暂停</>:<><Play/>播放</>}</button>
 <button disabled={step===data.names.length-1} onClick={()=>go(step+1)}>下一步<ChevronRight/></button></div>
 <button className="tryWriting" onClick={()=>{go(step);write(true)}}>{step===data.names.length-1&&!auto?'学完啦，动手写一写':'手写练习'}</button>{step===data.names.length-1&&!auto&&<GameGift/>}
 <div className="steps">{data.names.map((name,i)=><button key={i} aria-pressed={i===step} onClick={()=>go(i)}>{i+1} {name}</button>)}</div>
 <button onClick={()=>delay(speed===1300?2200:1300)}>{speed===1300?'切换慢速':'恢复常速'}</button>
 </>:fail?'未能加载笔顺，请重新选字':'加载中…'}
 <details><summary>笔顺数据与许可</summary>Hanzi Writer Data 2.0.1 / Make Me a Hanzi · <a href="./strokes/ARPHICPL.TXT" target="_blank">Arphic Public License</a> · <a href="./strokes/cnchar-license.txt" target="_blank">cnchar-order MIT</a></details>
 </div>
}
