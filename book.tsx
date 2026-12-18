import {DailyStudy} from './DailyStudy'
import {readings} from './daily'
import React,{useState} from 'react'
import {LockKeyhole,Gamepad2,BookOpen,Check,ChevronRight,Volume2,Star} from 'lucide-react'
import {Handwriting} from './handwriting'
import {Match,strokes,type UnitProps} from './practice'
import {chapters,lessons,units,volume,unitNumber,unitIndexOf,isChapter} from './curriculum'
import lowerPinyin from './lowerPinyin.json'
import wordReadings from './wordPinyin.json'
import './book.css'
import './words.css'
import {Strokes} from './strokes'

const pronunciation:Record<string,string>={...wordReadings,...lowerPinyin}
const cards=chapters.flatMap(l=>l.cards)
const unitById=Object.fromEntries(chapters.flatMap(l=>l.cards.map(c=>[c.id,l.unit])))
const sameVolume=(id:string,unit:number)=>volume(unitById[id])===volume(unit)
const distractors=(id:string)=>shuffle(cards.filter(c=>sameVolume(c.id,unitById[id])))
const byId=Object.fromEntries(cards.map(c=>[c.id,c]))
const games={sound:'拼音配对',part:'偏旁配对',clear:'消消乐',strokes:'笔画笔顺',dictation:'拼音写字',words:'组词游戏',phonics:'拼音选词'}
type Quiz={lesson:number,ids:string[],pos:number,choices:string[],wrong:string[],score:number}
type WordRound=Omit<Quiz,"score">&{missed:string[],solved:boolean}
type Sessions={unit?:number,quiz?:Quiz,words?:WordRound,phonics?:WordRound}
export type BookSave=Sessions&{other?:Sessions,daily?:string[],done?:string[],mistakes?:string[]}
type Props={boards?:UnitProps['boards'],log:UnitProps['log'],commitGame:UnitProps['commitGame'],onStroke:(id:string)=>void,onRead:(id:string)=>void,book:BookSave,save:(b:BookSave,id?:string,fixed?:boolean)=>void,play:(name:string,next?:string)=>void,silent:boolean}
export function bookSummary(book:BookSave){
 const done=new Set(book.done)
 const list=chapters.filter(l=>volume(l.unit)===volume(book.unit??1))
 const total=new Set(list.flatMap(l=>l.cards.map(c=>c.char))).size
 const remaining=list.filter(l=>l.cards.some(c=>!done.has(c.id)))
 return {mistakes:(book.mistakes??[]).filter(id=>sameVolume(id,book.unit??1)).length,count:new Set(list.flatMap(l=>l.cards.filter(c=>done.has(c.id)).map(c=>c.char))).size,total,finished:list.length-remaining.length,lessons:list.length,next:remaining[0]?.title}
}
export function progress(book:BookSave){
 const {count,total}=bookSummary(book)
 return count+' / '+total+' 字'
}
function shuffle<T,>(input:T[]){
 const a=input.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}
 return a
}
function options(id:string,lesson:number){
 const target=byId[id],seen=new Set([target.pinyin])
 const pool=[...shuffle(lessons[lesson]?.cards??[]),...distractors(id)]
 const choices=[id]
 for(const c of pool){
  if(target.word.includes(c.char)||seen.has(c.pinyin)||choices.some(x=>byId[x].char===c.char))continue
  choices.push(c.id);seen.add(c.pinyin)
  if(choices.length===3)break
 }
 return shuffle(choices)
}
export function Book({boards,log,commitGame,onStroke,onRead,book,save,play,silent}:Props){
 const [studying,study]=useState(false)
 const [menu,toggle]=useState(false)
 const [active,select]=useState<keyof typeof games>()
 const phonics=active==='phonics'
 const [screen,setScreen]=useState<'list'|'words'|'read'|'quiz'|'finish'>('list')
 const [lesson,choose]=useState(0)
 const [focus,point]=useState('')
 const [stroke,write]=useState('')
 const [result,finish]=useState({score:0,n:0})
 const unit=book.unit??1,done=book.done??[],mistakes=book.mistakes??[],q=book.quiz
 const review=mistakes.filter(id=>sameVolume(id,unit))
 function switchBook(n:number){
  if(volume(unit)===volume(n))return
  toggle(false)
  const other={unit,quiz:q,words:book.words,phonics:book.phonics}
  save({...book,other,unit:book.other?.unit??n,quiz:book.other?.quiz,words:book.other?.words,phonics:book.other?.phonics})
 }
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
 const offset=unit>8?8:0
 const unitIndex=unitIndexOf(unit)
 const unitCards=lessons[unitIndex].cards
 const game=phonics?'phonics':'words'
 const w=book[game]
 function wordOptions(id:string,i:number,bySound=phonics){
  if(!bySound)return options(id,i)
  const choices=[id],seen=new Set([pronunciation[byId[id].word]])
  for(const c of [...shuffle(lessons[i].cards),...distractors(id)]){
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
   <button onClick={()=>startWords(i)}>{!isChapter(i)?'再玩本单元':'再玩本课'}</button>
   {isChapter(i)&&isChapter(i+1)&&<button onClick={()=>startWords(i+1)}>下一课<ChevronRight/></button>}{back}</div>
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
 {review.length>0&&<button onClick={()=>start(-1,review.slice(0,5))}>复习错字</button>}
 {back}{lesson>=0&&isChapter(lesson+1)&&<button onClick={()=>{save({...book,unit:lessons[lesson+1].unit});open(lesson+1)}}>下一课<ChevronRight/></button>}</div>
 if(stroke)return <><button onClick={()=>write('')}>返回本课</button><Strokes onLearn={onStroke} initial={stroke} scope={[...new Set(lessons[lesson].cards.map(c=>c.char))]}/></>
 if(active==='dictation'){
  const inLesson=screen==='read'
  return <Dictation lesson={lessons[inLesson?lesson:unitIndex]} inLesson={inLesson} exit={()=>select(undefined)}/>
 }
 if(studying)return <DailyStudy unit={lessons[lesson].unit} done={book.daily??[]} back={()=>study(false)}
  mark={(id,correct)=>{
   const learned=new Set(book.daily)
   if(correct)learned.add(id)
   else learned.delete(id)
   save({...book,daily:[...learned]},id,correct)
  }}/>
 if(screen==='read'){
  const items=lessons[lesson].cards
  return <div className="bookRead"><div className="row">{back}<b>{title(lesson)}</b><small>{items.length} 字</small></div>
  {title(lesson).startsWith('语文园地')&&<button className="dailyEntry" onClick={()=>study(true)}>
   <BookOpen/><b>日积月累</b><small>{readings[lessons[lesson].unit-1][0].split(' · ')[0]}</small><ChevronRight/></button>}
  <div className="wordGrid">{items.map(c=><button key={c.id} aria-pressed={focus===c.id} onClick={()=>{point(c.id);onRead(c.id);say(c.id)}}>
  <small>{c.pinyin}</small><strong>{c.char}</strong><span>{c.word}</span>{done.includes(c.id)&&<Check size={16}/>}</button>)}</div>
  {focus&&<button onClick={()=>write(byId[focus].char)}>查看「{byId[focus].char}」笔顺</button>}
  <div className="lessonPractice">
  {(['words','phonics'] as const).map(key=>{
   const saved=book[key]
   return <button key={key} className="continueBook" onClick={()=>saved?.lesson===lesson&&saved.pos<saved.ids.length?resumeWords(key):startWords(lesson,undefined,key)}>{games[key]}</button>
  })}
  <button className="continueBook" onClick={()=>write(focus?byId[focus].char:items[0].char)}>笔画笔顺</button>
  <button className="continueBook" onClick={()=>select('dictation')}>拼音写字</button>
  </div>
  <button className="start" onClick={()=>q?.lesson===lesson?resume(q):start(lesson,items.map(c=>c.id))}>{q?.lesson===lesson?'继续挑战':'听词挑战'}</button></div>
 }
 if(active&&active!=='words'&&active!=='phonics'){
  const scope=unitCards.map(c=>'book/'+c.id)
  const props={scope,boards,log,commitGame,play}
  return <><div className="row">{back}<b>{title(unitIndex)} · {games[active]}</b></div>
   {active==='strokes'?<Strokes initial={unitCards[0].char} scope={[...new Set(unitCards.map(c=>c.char))]} onLearn={onStroke}/>:
    <Match {...props} mode={active}/>}</>
 }
 const completed=new Set(done),pending=new Set(mistakes)
 function stats(items:typeof cards){
  const count=items.filter(c=>completed.has(c.id)).length
  const passed=items.filter(c=>completed.has(c.id)&&!pending.has(c.id)).length
  return {count,total:items.length,complete:count===items.length,rate:Math.round(100*passed/items.length)}
 }
 const unitStats=units.map((_,i)=>stats(lessons[unitIndexOf(offset+i+1)].cards))
 const current=unitStats[unitNumber(unit)-1]
 function toggleGames(){
  if(!current.complete){
   alert('请先完成第'+units[unitNumber(unit)-1]+'单元所有课的听词挑战，还有 '+(current.total-current.count)+' 个字未完成。')
   return
  }
  toggle(!menu)
 }
 function launch(key:keyof typeof games){
  if(key==='words'||key==='phonics'){
   const saved=book[key]
   if(saved?.lesson===unitIndex&&saved.pos<saved.ids.length)resumeWords(key)
   else startWords(unitIndex,undefined,key)
  }else select(key)
 }
 return <div className="bookList"><div className="row"><div className="volumes">{[1,9].map(n=><button key={n} aria-pressed={offset===n-1} onClick={()=>switchBook(n)}>{volume(n)}</button>)}</div><small>已练 {progress(book)}</small></div>
 <div className="edition">统编语文 · {offset?'2025 春版':'2024 秋版'} · 识字表</div>
 {q&&<button className="continueBook" onClick={()=>resume(q)}>继续《{title(q.lesson)}》 {q.pos+1}/{q.ids.length}</button>}
 {review.length>0&&<button onClick={()=>start(-1,review.slice(0,5))}>复习错字（{review.length}）</button>}
 <div className="units">{units.map((n,i)=>{
  const info=unitStats[i]
  return <button key={n} aria-label={n+'单元'} className={info.complete?'completed':''} aria-pressed={unit===offset+i+1}
   onClick={()=>{if(unit!==offset+i+1)toggle(false);save({...book,unit:offset+i+1})}}>
   <b>{n}单元</b><BookMeter {...info}/>
  </button>
 })}</div>
 <button className="continueBook gameGate" aria-label="识字游戏" aria-expanded={menu&&current.complete} onClick={toggleGames}>
  {current.complete?<Gamepad2/>:<LockKeyhole size={19}/>}<b>识字游戏</b>
  <small>{current.complete?menu?'收起游戏':'已解锁 · 7 种玩法':'还差 '+(current.total-current.count)+' 字'}</small>
 </button>
 {menu&&current.complete&&<div className="unitGames">{(Object.keys(games) as (keyof typeof games)[]).map(key=>
  <button key={key} onClick={()=>launch(key)}>{games[key]}</button>)}</div>}
 <div className="lessonHeader"><b>第{units[unitNumber(unit)-1]}单元</b><span>已完成 {current.count} / {current.total} 字</span></div>
 {lessons.map((l,i)=>{
  if(l.unit!==unit||!isChapter(i))return null
  const info=stats(l.cards)
  return <button className={'lesson'+(info.complete?' completed':'')} key={i} onClick={()=>open(i)}>
   <span><b>{l.title}</b>{l.title.startsWith('语文园地')&&<em className="dailyBadge">日积月累</em>}<small>{l.cards.map(c=>c.char).join(' ')}</small></span>
   <BookMeter {...info}/><ChevronRight size={18}/>
  </button>
 })}
 <small>听词挑战答对即完成，已完成且无待订正错题的字计入合格度。<br/>多音字分课练习，全册进度按汉字去重。</small></div>
}

function BookMeter({count,total,rate}:{count:number,total:number,rate:number}){
 return <span className="bookMeter">
  <span>{count}/{total}</span>
  <progress aria-label="完成度" value={count} max={total}/>
  <span>合格度 {rate}%</span>
 </span>
}

function Dictation({lesson,inLesson,exit}:{lesson:typeof lessons[number],inLesson:boolean,exit:()=>void}){
 const [index,advance]=useState(0)
 const card=lesson.cards[index],count=lesson.cards.length
 const label=inLesson?'返回本课':'目录'
 if(!card)return <div className="bookFinish"><h2>写完 {count} 个字啦！</h2>
  <button onClick={()=>advance(0)}>再写一轮</button><button onClick={exit}>{label}</button></div>
 return <div className="dictation">
  <div className="row"><b>{lesson.title} · 拼音写字</b><small>{index+1} / {count}</small></div>
  <Handwriting key={card.id} char={card.char} back={exit}
   prompt={{strokeCount:strokes[card.char].length,pinyin:card.pinyin,word:card.word,last:index+1===count,next:()=>advance(index+1),exit:label}}/>
 </div>
}
