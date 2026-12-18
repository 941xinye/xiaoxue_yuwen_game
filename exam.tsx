import {volume,unitNumber} from './curriculum'
import {GameGift} from './gift'
import React,{useEffect,useState} from 'react'
import {ArrowLeft,ClipboardCheck,History,Volume2} from 'lucide-react'
import {cards,pieces,syllable} from './practice'
import {image} from './extras'
import {pool,makePaper,submit,points,nameOf,answer,type Question,type Report} from './assessment'
import type {Save} from './main'
import './exam.css'
import {FocusGames} from './focus'
import {bookUnits,unitPool,makeUnitPaper} from './assessment'

const unitName=(u:number)=>'一二三四五六七八'[unitNumber(u)-1]+'单元'
const scope=(units:number[])=>volume(units[0])+' · 第'+units.map(unitNumber).join('、')+'单元'
function UnitPicker({initial,back,start}:{initial:number,back:()=>void,start:(units:number[])=>void}){
 const [lower,switchVolume]=useState(initial>8)
 const [selected,select]=useState<number[]>([])
 const {size,chars}=unitPool(selected)
 return <div className="examIntro">
  <h2>选择课本单元</h2>
  <p>可多选，含所选单元的识字题和 3 道日积月累题，未学内容也可能考到。</p>
  <div className="volumes">{[1,9].map(n=><button key={n} aria-pressed={lower===(n>8)} onClick={()=>{if(lower!==(n>8)){switchVolume(n>8);select([])}}}>{volume(n)}</button>)}</div>
  <div className="unitPicker">{bookUnits.filter(u=>(u>8)===lower).map(u=>{
   const active=selected.includes(u)
   return <button key={u} aria-pressed={active} onClick={()=>select(active?selected.filter(n=>n!==u):[...selected,u].sort((a,b)=>a-b))}>{unitName(u)}</button>
  })}</div>
  <p aria-live="polite">{size?'已选 '+selected.length+' 个单元 · '+chars.length+' 字 · 出 '+size+' 题':'请至少选择一个单元'}</p>
  <button onClick={back}>取消</button>
  <button className="start" disabled={!size} onClick={()=>start(selected)}>开始考试</button>
 </div>
}

const date=(time:number)=>new Date(time).toLocaleString('zh-CN',{hour12:false})
type Props={v:Save,update:(p:Partial<Save>)=>void,play:(name:string)=>void,stop:()=>void,blocked:boolean,notes:()=>void}
export function Exam({v,update,play,stop,blocked,notes}:Props){
 const [page,view]=useState<'menu'|'paper'|'result'|'submitted'>('menu')
 const [review,inspect]=useState(0)
 const [custom,customize]=useState(false)
 const [confirming,confirm]=useState(false)
 const {history,draft}=v.exams!
 const q=draft?.questions[draft.index]
 const listening=q&&(q.source==='book'||q.source==='garden')
 useEffect(()=>{
  if(page==='paper'&&q&&listening&&!v.mute)play(q.id)
  return stop
 },[page,draft?.index,v.mute])
 function menu(){confirm(false);view('menu')}
 function result(i:number){inspect(i);view('result')}
 function store(p:Partial<NonNullable<typeof draft>>){
  update({exams:{...v.exams!,draft:{...draft!,...p}}})
 }
 if(page==='result'||page==='submitted')return <Review submitted={page==='submitted'} report={history[page==='submitted'?0:review]} back={menu} notes={notes} audio={{play,stop,muted:!!v.mute,blocked}}/>
 if(page==='paper'&&draft&&q){
  const {questions,index}=draft,c=cards[q.id]
  const count=questions.length,answered=questions.filter(x=>x.choice).length
  const move=(i:number)=>{confirm(false);store({index:i})}
  const choose=(choice:string)=>store({questions:questions.map((x,i)=>i===index?{...x,choice}:x)})
  const firstEmpty=questions.findIndex(x=>!x.choice)
  return <div className="exam">
   <div className="row"><button onClick={menu}>暂存退出</button><b>{nameOf(q.source)}</b><small>本题 {points(count,index)} 分</small></div>
   <progress value={answered} max={count}/>
   <div>第 {index+1} / {count} 题 · 已答 {answered} 题</div>
   <Task key={index} q={q} silent={!!v.mute||blocked} play={play} choose={ch=>{confirm(false);choose(ch)}}/>
   <div className="examNav"><button disabled={!index} onClick={()=>move(index-1)}>上一题</button>
   {index<count-1&&<button onClick={()=>move(index+1)}>下一题</button>}
   {index===count-1&&firstEmpty>=0&&<button onClick={()=>move(firstEmpty)}>去答第 {firstEmpty+1} 题</button>}
   {answered===count&&<button className="submit" onClick={()=>confirm(true)}>交卷</button>}</div>
   {confirming&&<div className="checkPaper">已答完 {count} 题，交卷后不能修改。
    <div><button onClick={()=>confirm(false)}>再检查</button><button className="submit" onClick={()=>{stop();update(submit(v));confirm(false);view('submitted')}}>确认交卷</button></div></div>}
   <div className="indexGrid">{questions.map((x,i)=><button key={i} aria-current={i===index} className={x.choice?'answered':''} onClick={()=>move(i)}>{i+1}</button>)}</div>
  </div>
 }
 if(custom)return <div className="exam"><UnitPicker initial={v.book?.unit??1} back={()=>customize(false)} start={units=>{
  if(draft&&!window.confirm('开始自定义考试将替换暂存的试卷，确定继续吗？'))return
  update({exams:{...v.exams!,draft:makeUnitPaper(units)}})
  customize(false);view('paper')
 }}/></div>
 const {size,items,known,kinds}=pool(v.exams!,v.log??[])
 const n=draft?.questions.length??size
 const num=(fn:(item:typeof items[number])=>boolean)=>new Set(items.filter(fn).map(x=>x.char)).size
 return <div className="exam">
 <div className="row"><b><ClipboardCheck/>识字考试</b><small>满分 100 分</small></div>
 <div className="examIntro">
 <h2>{n?(100%n?n+' 题 · 共 100 分':n+' 题 × '+100/n+' 分'):'先认识几个字吧'}</h2>
 {draft?.units?<p>自定义 · {scope(draft.units)}</p>:<><div className="examKinds">{(['garden','picture','pairs','sound','part','clear','stroke','daily'] as const).map(s=>
 <span key={s} className={kinds.includes(s)?'ready':''}>{nameOf(s)}{kinds.includes(s)?' ✓':' · 待练'}</span>)}</div>
 <p>已学 {known.length} 字 · 日积月累 {num(x=>x.source==='daily')} 题 · 待订正 {num(x=>!!x.wrong)} 项 · 到期 {num(x=>x.overdue&&!x.wrong)} 项</p></>}
 {n?<><p>{draft?'已答 '+draft.questions.filter(q=>q.choice).length+' 题，继续原来的试卷。':'优先考错题，再穿插已学内容。交卷前可以改答案。'}</p>
 <button className="start" onClick={()=>{if(!draft)store(makePaper(v.exams!,v.log??[]));view('paper')}}>{draft?'继续考试':'开始考试'}</button></>:
 <p>标准卷至少需要两道可出的已学题，也可以自定义课本范围。</p>}
 <button className="start submit" onClick={()=>customize(true)}>自定义</button>
 </div>
 <details className="rules"><summary>艾宾浩斯复习计划 · 怎么出题？</summary>
 <p>先抽待订正的错题，再抽到期的题，最后从学过的内容随机补足。先为每种已练且能出题的玩法留一题，再按错题和复习时间补齐。同一个字可以考不同技能。</p>
 <p>首次练习后隔 1 天复习。到期答对，间隔逐步延长到 2、4、7、15、30 天。答错就重新从 1 天开始。没到期就答对，不推迟原来的复习。</p>
 <p>标准卷 20 题，学过的字少时出短卷。试卷和成绩保存在本机。</p></details>
 <div className="row"><b><History/>考试记录</b><small>共 {history.length} 次</small></div>
 {!history.length&&<p>交卷后，可以在这里查看分数和每道题的答案。</p>}
 {history.map((r,i)=><button className="reportRow" key={r.time} onClick={()=>result(i)}><span>第 {history.length-i} 次 · {r.questions.length} 题{r.units&&<small>自定义 · {scope(r.units)}</small>}<small>{date(r.time)}</small></span><strong>{r.score} 分</strong></button>)}
 </div>
}
function Review({report:r,back,notes,audio,submitted}:{submitted:boolean,audio:React.ComponentProps<typeof FocusGames>["audio"],report:Report,back:()=>void,notes:()=>void}){
 const [only,filter]=useState(false)
 const [training,train]=useState(false)
 if(training)return <FocusGames audio={audio} back={()=>train(false)}/>
 const wrong=r.questions.filter(q=>q.choice!==answer(q)).length
 return <div className="exam">
 <div className="row"><button onClick={back}><ArrowLeft/>考试记录</button><small>{r.questions.length} 题</small></div>
 <div className="grade">{r.score} 分</div><div>{date(r.time)} · 答对 {r.questions.length-wrong} 题</div>
 {wrong?<><p>本次 {wrong} 道错题已收入错题集。</p>
 <button onClick={()=>filter(!only)}>{only?'显示全部':'只看错题'}</button><button onClick={notes}>去错题集</button></>:<h3>全部答对了！</h3>}
 {submitted&&r.score>80&&<GameGift/>}
 <div className="focusEntry"><button className="submit" onClick={()=>train(true)}>专注力训练</button></div>
 {r.questions.map((q,i)=>{
  const c=cards[q.id],right=answer(q)===q.choice
  if(only&&right)return null
  return <article key={i} className={'answerLine '+(right?'':'incorrect')}>
   <small>{i+1}. {nameOf(q.source)} · {q.reason}</small>
   {q.daily?<div>{volume(q.daily.unit)} · 第 {unitNumber(q.daily.unit)} 单元 · {q.daily.format} · {q.daily.prompt}</div>:<div>{q.step!==undefined?c.char+' 的第 '+(q.step+1)+' 笔':q.source==='part'?pieces[c.char].split('').join(' + ')+' = '+c.char:c.word}（{c.pinyin}）</div>}
   <div>你的答案 <b>{q.choice}</b>　正确答案 <b>{answer(q)}</b>　{right?'+'+points(r.questions.length,i):'0'} 分</div>
  </article>
 })}
 </div>
}
function Task({q,silent,play,choose}:{q:Question,silent:boolean,play:(id:string)=>void,choose:(ch:string)=>void}){
 const [first,pick]=useState('')
 const c=cards[q.id]
 if(q.daily)return <><h3>{volume(q.daily.unit)} · 第 {unitNumber(q.daily.unit)} 单元 · {q.daily.format}</h3>
  <div className="dailyPrompt">{q.daily.prompt}</div>
  <div className="dailyOptions">{q.options.map(v=><button key={v} aria-pressed={v===q.choice} onClick={()=>choose(v)}>{v}</button>)}</div></>
 if(q.tiles){
  function tap(tile:string){
   if(!first||tile[0]===first[0]){pick(first===tile?'':tile);return}
   choose((first[0]==='i'?first[1]+'＋'+tile[1]:tile[1]+'＋'+first[1]));pick('')
  }
  return <><h3>找出唯一一对图和字，点一点消掉它们</h3>
   <div className="examTiles">{q.tiles.map(tile=>{
    const hidden=q.choice?.split('＋')[tile[0]==='i'?0:1]===tile[1]
    return <button key={tile} className={hidden?'vanish':''} aria-pressed={first===tile} disabled={!!q.choice} onClick={()=>tap(tile)}>
    {tile[0]==='i'?image(tile[1]):tile[1]}</button>
   })}</div>
   {q.choice&&<button onClick={()=>choose('')}>重新选择</button>}</>
 }
 const listening=q.source==='garden'||q.source==='book'
 const sound=q.source==='sound',pictures=q.source==='pairs'&&q.pair
 const ask=listening?(silent?'看拼音，选汉字':q.source==='book'?'听词语，选第 '+(c.word.indexOf(c.char)+1)+' 个字':'听一听，选汉字'):
    q.step!==undefined?'第 '+(q.step+1)+' 笔是什么？':q.part?'先点左边的部件，再选一个部件合成目标字':
    pictures?'先点汉字，再点对应的图':sound?'点拼音听读音，再选汉字':q.source==='part'?'合起来是哪个字？':'看图选汉字'
 return <><h3>{ask}</h3>
 <div className="examPrompt">{listening?
   silent?<b>{c.pinyin}</b>:<button onClick={()=>play(q.id)}><Volume2/>再听一次</button>:
   q.step!==undefined?c.char:q.pair?<div className="pairClue">
   <button aria-pressed={!!first} onClick={()=>{pick('yes');if(sound)play(syllable(c.pinyin))}}>
   {q.part?pieces[c.char][0]:pictures?c.char:<>{c.pinyin}<Volume2/></>}</button>
   {q.part&&<span> + {q.choice||'？'} = {c.char}</span>}</div>:
   q.source==='part'?pieces[c.char].split('').join(' + '):sound?<button onClick={()=>play(syllable(c.pinyin))}>{c.pinyin}<Volume2/></button>:image(c.char)}</div>
 <div className={'choices '+(q.step!==undefined?'strokeAnswers':'')} style={{gridTemplateColumns:'repeat('+q.options.length+',1fr)'}}>{q.options.map(ch=>
  <button aria-pressed={ch===q.choice} disabled={!!q.pair&&!first&&!q.choice} onClick={()=>choose(ch)} key={ch}>{pictures?image(ch):ch}</button>)}</div>
 </>
}
