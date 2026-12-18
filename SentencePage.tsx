import fallPages from './sentence26.json'
import {useRef,useState} from 'react'

const series=(name:string,count:number)=>Array.from('一二三四五六七八九'.slice(0,count),n=>name+'（'+n+'）')
const topics:[string,number,string[]][]=[
 ['把句子说完整',1,[...series('连词成句',3),...series('综合练习',2),'补充语气词','补充句子']],
 ['把句子说具体',8,series('扩句',5)],
 ['造句',13,['先选词再造句','先组词再造句']],
 ['仿写',15,['“是”“有”','“在”“从”','“会”“学会”','“爱”“把”','“正忙着”“为什么”']],
 ['把句子说生动',37,series('比喻',2)],
 ['把句子连成段',39,['按事情发展顺序排序','按时间顺序排序']],
 ['把标点用准确',41,['逗号、句号','问号、感叹号',...series('综合练习',2)]],
 ['写话',45,series('看图写话',9)]
]
export const sentenceBook={
 title:'一年级 · 53句式训练大全',edition:'原页练习 · 所附 PDF 缺第 20–36 练',
 sheets:topics.flatMap(([unit,start,titles])=>titles.map((t,i)=>({
  unit,title:'第'+(start+i)+'练 · '+t,number:start+i,questions:[]
 }))).map((sheet,i)=>({...sheet,image:'./sentence53/'+(i+2)+'.webp',answerImage:'./sentence53/answer'+sheet.number+'.webp'}))
}

export const fallBook:typeof sentenceBook={
 title:'26秋 · 53句式训练大全 · 一年级上',edition:'单元同步练、专题归类练、情境综合练',
 sheets:fallPages.map(({id,unit,title})=>({
  unit,title:'第'+id+'练 · '+title,number:Number(id),questions:[],
  image:'./sentence26/page-'+id+'.webp',answerImage:'./sentence26/answer-'+id+'.webp'
 }))
}

export type PageState={next:number,wrong:number[],ink?:string[],text?:string}
type Props={book:typeof sentenceBook,index:number,state:PageState,save:(p:PageState)=>void,go:(i:number)=>void}
export function SentencePage({book,index,state,save,go}:Props){
 const [writing,pen]=useState(false)
 const [zoom,scale]=useState(1)
 const [answer,reveal]=useState(false)
 const active=useRef<number|null>(null)
 const line=useRef<SVGPathElement>(null)
 const sheet=book.sheets[index],next=book.sheets[index+1]
 const ink=state.ink??[]
 function point(e:React.PointerEvent<SVGSVGElement>){
  const b=e.currentTarget.getBoundingClientRect()
  return Math.round((e.clientX-b.left)*1000/b.width)+' '+Math.round((e.clientY-b.top)*1400/b.height)
 }
 function start(e:React.PointerEvent<SVGSVGElement>){
  if(!writing||active.current!==null||e.button!==0)return
  active.current=e.pointerId
  e.currentTarget.setPointerCapture(e.pointerId)
  line.current!.setAttribute('d','M'+point(e)+'l0 0')
 }
 function move(e:React.PointerEvent<SVGSVGElement>){
  if(active.current!==e.pointerId)return
  const path=line.current!,d=path.getAttribute('d')!,p=point(e)
  if(!d.endsWith('L'+p))path.setAttribute('d',d+'L'+p)
 }
 function end(e:React.PointerEvent<SVGSVGElement>){
  if(active.current!==e.pointerId)return
  active.current=null
  const d=line.current!.getAttribute('d')!
  line.current!.removeAttribute('d')
  if(e.type!=='pointercancel')save({...state,next:0,ink:[...ink,d]})
 }
 return <div className="workbooks sentencePage">
  <b>{sheet.title}</b>
  <div className="pageTools">
   <button onClick={()=>go(-1)}>目录</button>
   <button aria-pressed={writing} onClick={()=>pen(!writing)}>{writing?'切换移动':'开启手写'}</button>
   <button disabled={!ink.length} onClick={()=>save({...state,next:0,ink:ink.slice(0,-1)})}>撤销</button>
   <button onClick={()=>scale(zoom===1?1.6:zoom===1.6?2.3:1)}>{zoom===2.3?'还原':'放大'}</button>
   <button onClick={()=>reveal(!answer)}>{answer?'收起答案':'看答案'}</button>
  </div>
  {answer&&<details open className="sentenceAnswer"><summary>第{sheet.number}练参考答案 · 开放题可有不同写法</summary>
   <img src={sheet.answerImage} alt="参考答案"/></details>}
  <small>{writing?'直接在原页上写字，切换移动后可拖动页面':'可滑动查看原页，开启手写或在下方输入答案'}</small>
  <div className="pageViewport">
   <div style={{width:zoom*100+'%',position:'relative'}}>
    <img draggable={false} src={sheet.image} alt={sheet.title}/>
    <svg aria-label="原页手写区" viewBox="0 0 1000 1400" preserveAspectRatio="none"
     style={{touchAction:writing?'none':'auto',cursor:writing?'crosshair':'auto'}}
     onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
     <g fill="none" stroke="#134cb2" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
      {ink.map((d,i)=><path key={i} d={d}/>)}<path ref={line}/>
     </g>
    </svg>
   </div>
  </div>
  <textarea aria-label="分题作答" placeholder="也可以按题号分行输入答案…" rows={3} value={state.text??''} onChange={e=>save({...state,next:0,text:e.target.value})}/>
  <button onClick={()=>save({...state,next:state.next?0:1})}>{state.next?'已完成 · 取消标记':'标记完成'}</button>
  <button className="primary" onClick={()=>go(next?index+1:-1)}>{next?'去第'+next.number+'练':'返回目录'}</button>
 </div>
}
