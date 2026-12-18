import React,{useState} from 'react'
import {BookOpen,Check,ChevronRight,Volume2,Star} from 'lucide-react'
import {Match,Picture,type UnitProps} from './practice'
import chapters from './textbook.json'
import readings from './wordPinyin.json'
import './book.css'
import './words.css'
import {Strokes} from './strokes'

const pronunciation:Record<string,string>=readings
const cards=chapters.flatMap(l=>l.cards)
const byId=Object.fromEntries(cards.map(c=>[c.id,c]))
const units=['一','二','三','四','五','六','七','八']
const lessons=[...chapters,...units.map((n,i)=>({title:'第'+n+'单元',unit:i+1,cards:chapters.filter(l=>l.unit===i+1).flatMap(l=>l.cards)}))]
const games={picture:'看图识字',pairs:'汉字配对',sound:'拼音配对',part:'偏旁配对',clear:'消消乐',strokes:'笔画笔顺',words:'组词游戏',phonics:'拼音选词'}
const total=new Set(cards.map(c=>c.char)).size
type Quiz={lesson:number,ids:string[],pos:number,choices:string[],wrong:string[],score:number}
type WordRound=Omit<Quiz,"score">&{missed:string[],solved:boolean}
export type BookSave={phonics?:WordRound,words?:WordRound,unit?:number,done?:string[],mistakes?:string[],quiz?:Quiz}
type Props={boards?:UnitProps['boards'],log:UnitProps['log'],commitGame:UnitProps['commitGame'],onStroke:(id:string)=>void,onRead:(id:string)=>void,book:BookSave,save:(b:BookSave,id?:string,fixed?:boolean)=>void,play:(name:string,next?:string)=>void,silent:boolean}
export function progress(book:BookSave){
 return new Set((book.done??[]).map(id=>byId[id].char)).size+' / '+total+' 字'
}
function shuffle<T,>(input:T[]){
 const a=input.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}
 return a
}
function options(id:string,lesson:number){
 const target=byId[id],seen=new Set([target.pinyin])
 const pool=[...shuffle(lessons[lesson]?.cards??[]),...shuffle(cards)]
 const choices=[id]
 for(const c of pool){
  if(target.word.includes(c.char)||seen.has(c.pinyin)||choices.some(x=>byId[x].char===c.char))continue
  choices.push(c.id);seen.add(c.pinyin)
  if(choices.length===3)break
 }
 return shuffle(choices)
}
export function Book({boards,log,commitGame,onStroke,onRead,book,save,play,silent}:Props){
 const [menu,toggle]=useState(false)
 const [active,select]=useState<keyof typeof games>()
 const phonics=active==='phonics'
 const [screen,setScreen]=useState<'list'|'words'|'read'|'quiz'|'finish'>('list')
 const [lesson,choose]=useState(0)
 const [focus,point]=useState('')
 const [stroke,write]=useState('')
 const [result,finish]=useState({score:0,n:0})
 const unit=book.unit??1,done=book.done??[],mistakes=book.mistakes??[],q=book.quiz
 const say=(id:string)=>play('book/'+id)
 const title=(i:number)=>i===-1?'课本错字':lessons[i].title
 function open(i:number){choose(i);setScreen('read');point('')}
 function resume(t:Quiz){choose(t.lesson);setScreen('quiz');say(t.ids[t.pos])}
 function start(i:number,ids:string[]){
  if(q&&!confirm('结束之前的课本挑战？已经答过的字会保留。'))return
  const order=shuffle(ids)
  const quiz={lesson:i,ids:order,pos:0,choices:options(order[0],i),wrong:[],score:0}
  save({...book,quiz});resume(quiz)
 }
 function answer(id:string){
  if(!q||q.wrong.includes(id))return
  const target=q.ids[q.pos]
  if(target!==id){
   save({...book,mistakes:[...new Set([...mistakes,target])],quiz:{...q,wrong:[...q.wrong,id]}},target)
   play('more');return
  }
  const independent=!q.wrong.length&&!silent
  const score=q.score+Number(independent),pos=q.pos+1
  const next=q.ids[pos]
  save({...book,done:[...new Set([...done,id])],mistakes:independent?mistakes.filter(x=>x!==id):mistakes,
   quiz:next?{...q,pos,score,wrong:[],choices:options(next,lesson)}:undefined},independent?id:undefined,true)
  if(next)play('good','book/'+next)
  else{finish({score,n:pos});setScreen('finish');play('bonus')}
 }
 const unitIndex=chapters.length+unit-1
 const unitCards=lessons[unitIndex].cards
 const game=phonics?'phonics':'words'
 const w=book[game]
 function wordOptions(id:string,i:number,bySound=phonics){
  if(!bySound)return options(id,i)
  const choices=[id],seen=new Set([pronunciation[byId[id].word]])
  for(const c of [...shuffle(lessons[i].cards),...shuffle(cards)]){
   const sound=pronunciation[c.word]
   if(seen.has(sound))continue
   seen.add(sound)
   choices.push(c.id)
   if(choices.length===3)break
  }
  return shuffle(choices)
 }
 function startWords(i:number,ids=lessons[i].cards.map(c=>c.id),gameKey:'words'|'phonics'=game){
  const w=book[gameKey],phonics=gameKey==='phonics'
  if(w&&w.pos<w.ids.length&&!confirm('重新开始'+games[gameKey]+'？当前进度会被替换。'))return
  const order=shuffle(ids)
  save({...book,unit:lessons[i].unit,[gameKey]:{lesson:i,ids:order,pos:0,choices:wordOptions(order[0],i,phonics),wrong:[],missed:[],solved:false}})
  select(gameKey);setScreen('words');if(!phonics)say(order[0])
 }
 function resumeWords(key:typeof game=game){
  const w=book[key],phonics=key==='phonics'
  select(key)
  if(!w)return
  setScreen('words')
  if(w.pos<w.ids.length&&(!phonics||w.solved))say(w.ids[w.pos])
 }
 const back=<button className="toc" onClick={()=>{select(undefined);setScreen('list')}}><BookOpen size={18}/>目录</button>
 if(screen==='words'&&w){
  const {lesson:i,pos,ids,wrong,missed,solved}=w
  const id=ids[pos],card=byId[id]
  if(!card)return <div className="bookFinish"><Star size={72} fill="#ffda54" color="#df971e"/>
   <h2>《{title(i)}》{phonics?'选词':'组词'}完成！</h2><p>一次答对 {ids.length-missed.length} / {ids.length} 题</p>
   <div className="wordRecap">{ids.map(k=><button key={k} className={missed.includes(k)?'retryWord':''} onClick={()=>say(k)}>{phonics&&<small>{pronunciation[byId[k].word]}</small>}{byId[k].word}</button>)}</div>
   {missed.length>0&&<button className="continueBook" onClick={()=>startWords(i,missed)}>重练错题（{missed.length}）</button>}
   <button onClick={()=>startWords(i)}>{i>=chapters.length?'再玩本单元':'再玩本课'}</button>
   {chapters[i+1]&&<button onClick={()=>startWords(i+1)}>下一课<ChevronRight/></button>}{back}</div>
  function pick(k:string){
   if(solved||wrong.includes(k))return
   if(k===id){
    save({...book,[game]:{...w!,solved:true}})
    say(id)
   }else{
    save({...book,[game]:{...w!,wrong:[...wrong,k],missed:wrong.length?missed:[...missed,id]}})
    play('more')
   }
  }
  function advance(){
   const next=ids[pos+1]
   save({...book,[game]:{...w!,pos:pos+1,wrong:[],solved:false,choices:next?wordOptions(next,i):[]}})
   if(next){if(!phonics)say(next)}
   else play('bonus')
  }
  if(phonics)return <div className="wordPlay phonics">
   <div className="row">{back}<b>{title(i)}</b><small>{pos+1} / {ids.length}</small></div>
   <div className="wordTrack">{ids.map((k,j)=><span key={k} className={j<pos||j===pos&&solved?'filled':''}/>)}</div>
   <h2 aria-live="polite">{solved?'答对啦！':wrong.length===2?'点亮起来的词语':wrong.length?'再拼一遍，试试看！':'读拼音，选词语'}</h2>
   <div className="syllables">{pronunciation[card.word].split(' ').map((sound,j)=><span key={j}>{sound}{solved&&<strong>{card.word[j]}</strong>}</span>)}</div>
   <div className="phraseChoices" key={pos}>{w.choices.map(k=><button key={k} disabled={solved||wrong.includes(k)} className={(solved||wrong.length===2)&&k===id?'filled':''} onClick={()=>pick(k)}>{byId[k].word}</button>)}</div>
   {solved&&<>{!silent&&<button className="listenWord" onClick={()=>say(id)}><Volume2 size={20}/>再听一次</button>}<button className="start" onClick={advance}>{pos+1===ids.length?'看成绩':'下一题'}<ChevronRight/></button></>}
  </div>
  return <div className="wordPlay">
   <div className="row">{back}<b>{title(i)}</b><small>{pos+1} / {ids.length}</small></div>
   <div className="wordTrack">{ids.map((k,j)=><span key={k} className={j<pos||j===pos&&solved?'filled':''}/>)}</div>
   <h2 aria-live="polite">{solved?'组对啦！':wrong.length===2?'选亮起来的字':wrong.length?'再试一次吧！':'选一个字，组成词语'}</h2>
   <div className="wordSlots">{Array.from(card.word).map((ch,j)=>j===card.word.indexOf(card.char)?
    <strong key={j} className={solved?'filled':'blank'}><span>{card.pinyin}</span>{solved?ch:'?'}</strong>:<strong key={j}>{ch}</strong>)}</div>
   {!silent&&<button className="listenWord" onClick={()=>say(id)}><Volume2 size={20}/>再听一次</button>}
   <div className="wordPicks" key={pos}>{w.choices.map(k=><button key={k} disabled={solved||wrong.includes(k)} className={(solved||wrong.length===2)&&k===id?'filled':''} onClick={()=>pick(k)}>{byId[k].char}</button>)}</div>
   {solved&&<button className="start" onClick={advance}>{pos+1===ids.length?'看成绩':'下一题'}<ChevronRight/></button>}
  </div>
 }
 if(screen==='quiz'&&q){
  const c=byId[q.ids[q.pos]]
  return <div className="bookGame"><div className="row">{back}<b>{title(lesson)}</b><small>{q.pos+1} / {q.ids.length}</small></div>
  <h2 aria-live="polite">{q.wrong.length===2?'点亮起来的字':q.wrong.length?'再试一次吧！':silent?'跟着词语找汉字':'听词语，找汉字'}</h2>
  <p>找第 {c.word.indexOf(c.char)+1} 个字</p>
  <button className="prompt" onClick={()=>say(c.id)}>{silent?c.word:<><Volume2/>再听一次</>}</button>
  <div className="choices" key={q.pos}>{q.choices.map(id=><button key={id} className={q.wrong.length===2&&id===c.id?'lit':''} disabled={q.wrong.includes(id)} onClick={()=>answer(id)}>{byId[id].char}</button>)}</div>
  <small>本轮独立认出 {q.score} 字</small></div>
 }
 if(screen==='finish')return <div className="bookFinish"><Star size={86} color="#e5a124" fill="#ffda54"/><h2>{title(lesson)}练完啦！</h2>
 <p>独立认出 {result.score} / {result.n} 字</p>
 {mistakes.length>0&&<button onClick={()=>start(-1,mistakes.slice(0,5))}>复习错字</button>}
 {back}{lesson>=0&&lesson+1<chapters.length&&<button onClick={()=>{save({...book,unit:lessons[lesson+1].unit});open(lesson+1)}}>下一课<ChevronRight/></button>}</div>
 if(stroke)return <><button onClick={()=>write('')}>返回本课</button><Strokes onLearn={onStroke} initial={stroke}/></>
 if(screen==='read'){
  const items=lessons[lesson].cards
  return <div className="bookRead"><div className="row">{back}<b>{title(lesson)}</b><small>{items.length} 字</small></div>
  <div className="wordGrid">{items.map(c=><button key={c.id} aria-pressed={focus===c.id} onClick={()=>{point(c.id);onRead(c.id);say(c.id)}}>
  <small>{c.pinyin}</small><strong>{c.char}</strong><span>{c.word}</span>{done.includes(c.id)&&<Check size={16}/>}</button>)}</div>
  {focus&&<button onClick={()=>write(byId[focus].char)}>查看「{byId[focus].char}」笔顺</button>}
  {(['words','phonics'] as const).map(key=>{
   const saved=book[key]
   return <button key={key} className="continueBook" onClick={()=>saved?.lesson===lesson&&saved.pos<saved.ids.length?resumeWords(key):startWords(lesson,undefined,key)}>{games[key]}</button>
  })}
  <button className="start" onClick={()=>q?.lesson===lesson?resume(q):start(lesson,items.map(c=>c.id))}>{q?.lesson===lesson?'继续挑战':'听词挑战'}</button></div>
 }
 if(active&&active!=='words'&&active!=='phonics'){
  const scope=unitCards.map(c=>'book/'+c.id)
  const props={scope,boards,log,commitGame,play}
  return <><div className="row">{back}<b>{title(unitIndex)} · {games[active]}</b></div>
   {active==='strokes'?<Strokes initial={unitCards[0].char} scope={[...new Set(unitCards.map(c=>c.char))]} onLearn={onStroke}/>:
    active==='picture'?<Picture {...props}/>:<Match {...props} mode={active}/>}</>
 }
 function launch(key:keyof typeof games){
  if(key==='words'||key==='phonics'){
   const saved=book[key]
   if(saved?.lesson===unitIndex&&saved.pos<saved.ids.length)resumeWords(key)
   else startWords(unitIndex,undefined,key)
  }else select(key)
 }
 return <div className="bookList"><div className="row"><b>一年级上册</b><small>已练 {progress(book)}</small></div>
 <div className="edition">统编语文 · 2024 秋版 · 识字表</div>
 {q&&<button className="continueBook" onClick={()=>resume(q)}>继续《{title(q.lesson)}》 {q.pos+1}/{q.ids.length}</button>}
 {mistakes.length>0&&<button onClick={()=>start(-1,mistakes.slice(0,5))}>复习错字（{mistakes.length}）</button>}
 <div className="units">{units.map((n,i)=><button key={n} aria-pressed={unit===i+1} onClick={()=>save({...book,unit:i+1})}>{n}单元</button>)}</div>
 <button className="continueBook" aria-expanded={menu} onClick={()=>toggle(!menu)}>识字游戏</button>
 {menu&&<div className="unitGames">{(Object.keys(games) as (keyof typeof games)[]).map(key=>
  <button key={key} onClick={()=>launch(key)}>{games[key]}</button>)}</div>}
 {chapters.map((l,i)=>l.unit===unit&&<button className="lesson" key={i} onClick={()=>open(i)}>
 <span><b>{l.title}</b><small>{l.cards.map(c=>c.char).join(' ')}</small></span>
 <small>{l.cards.filter(c=>done.includes(c.id)).length}/{l.cards.length}</small><ChevronRight size={18}/></button>)}
 <small>多音字分课练习，全册进度按汉字去重。</small></div>
}
