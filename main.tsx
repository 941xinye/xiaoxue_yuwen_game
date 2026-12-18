import {Workbooks,type WorkbookProgress} from './Workbooks'
import {volume} from './curriculum'
import {GameContext,type Game} from './gift'
import {Mole} from './mole'
import {Flip} from './flip'
import React,{useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,Volume2,VolumeX,UsersRound,Play,Droplet,RotateCcw,ChevronRight,BookOpen,UserRound,ClipboardCheck,NotebookPen,PenLine} from 'lucide-react'
import {WordTrail} from './WordTrail'
import {Sling} from './sling'
import {Bunny,Meadow,Watering} from './art'
import chars from './characters.json'
import './style.css'
import './tablet.css'
import {Exam} from './exam'
import {collect,learn,type Exams} from './assessment'
import {Notebook,record,type Boards,type Log} from './practice'
import {Strokes} from './strokes'
import {Book,bookSummary,progress,type BookSave} from './book'

import {Pic,titles,type Extras} from './extras'

const flowers=['太阳花','小雏菊','牵牛花','郁金香','蒲公英','小荷花']
import {Profiles,readDirectory,type Directory} from './profiles'
const group=(l:number)=>chars.flatMap((c,i)=>c.level===l+1?[i]:[])
function shuffle(a:number[]){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function question(i:number){return {i,options:shuffle([i,...shuffle(group(chars[i].level-1).filter(j=>j!==i)).slice(0,2)])}}
function round(l:number,ids=group(l),review=false){return {l,review,learn:!review,pos:0,qs:shuffle(ids).map(question),wrong:[] as number[],score:0}}
export type Save={workbooks?:WorkbookProgress,exams?:Exams,log?:Log,boards?:Boards,book?:BookSave,extra?:Extras,done:number[],dates:Record<number,string[]>,session?:ReturnType<typeof round>,last?:string,mute?:boolean}
const blank:Save={done:[],dates:{}}
let temporary=false
function read(key:string):Save{try{
 const v:Save=JSON.parse(localStorage.getItem(key)||'null')||{...blank}
 if(!v.log){
  v.log=[]
  for(const id of v.book?.mistakes??[])v.log=record(v.log,'book','book/'+id)
  if(v.session?.wrong.length)v.log=record(v.log,'garden',chars[v.session.qs[v.session.pos].i].id)
 }
 collect(v);return v
}catch{temporary=true;return {...blank,workbooks:undefined,exams:{memory:{},history:[]}}}}
const player=new Audio()
window.addEventListener('gardenpause',()=>player.pause())
function Root(){
 const [directory,change]=useState(readDirectory)
 return <App key={directory.active} directory={directory} change={change}/>
}
function App({directory,change}:{directory:Directory,change:(d:Directory)=>void}){
 const key=directory.active
 const who=directory.people.find(p=>p.id===key)!.name
 const [save,set]=useState(()=>read(key))
 const [game,setGame]=useState<Game>()
 const stage=useRef<HTMLElement>(null)
 useLayoutEffect(()=>{
  if(game){window.scrollTo(0,0);return}
  const gift=stage.current?.querySelector('.gameGift[open]')
  gift?.querySelector('summary')?.focus({preventScroll:true})
  gift?.scrollIntoView({block:'center'})
 },[game])
 const [page,go]=useState<'workbooks'|'home'|'game'|'win'|'parents'|'book'|'notes'|'exam'|'profiles'|'strokes'>('home')
 const [letter,setLetter]=useState('水')
 const log=save.log??[]
 function onStroke(id:string){learn(save.exams!,'stroke',id);update({})}
 function write(c:string){player.pause();player.onended=null;setLetter(c);go('strokes')}
 const [feedback,show]=useState('')
 const [blocked,block]=useState(false)
 const [locked,lock]=useState(false)
 const [result,finish]=useState({l:0,review:false,score:0,count:5,fresh:false})
 const s=save.session, q=s?.qs[s.pos],id=s?.learn?group(s.l)[s.pos]:q?.i
 const c=chars[id??0],hint=!!s&&s.wrong.length>=2
 const today=new Date().toLocaleDateString('sv-SE')
 const due=Object.keys(save.dates).map(Number).filter(i=>save.dates[i].length<2&&!save.dates[i].includes(today)).sort((a,b)=>save.dates[a].length-save.dates[b].length)
 function update(p:Partial<Save>){const v={...save,...p};collect(v);try{localStorage.setItem(key,JSON.stringify(v))}catch{temporary=true}set(v)}
 function play(name:string,next?:string){
  player.pause();player.onended=null;block(false)
  if(save.mute)return
  player.src='./audio/'+name+'.wav'
  if(next)player.onended=()=>play(next)
  player.play().catch(e=>{if(e.name!=='AbortError')block(true)})
 }
 function sound(t:ReturnType<typeof round>){return chars[t.learn?group(t.l)[t.pos]:t.qs[t.pos].i].id+(t.learn?'learn':'')}
 function enter(t:ReturnType<typeof round>){if(t.learn)learn(save.exams!,"garden",sound(t).replace("learn",""));update({session:t});go('game');play(sound(t))}
 function home(){setGame(undefined);player.pause();player.onended=null;go('home');block(false);show('')}
 function select(i:number){
  if(!s||!q||locked||s.wrong.includes(i))return
  if(i!==q.i){update({log:record(log,'garden',c.id),session:{...s,wrong:[...s.wrong,i]}});play('again',c.id);return}
  lock(true);show(s.wrong.length?'你找到啦！':'答对啦！');play('good')
  const clean=!s.wrong.length&&!save.mute&&!blocked
  const dates={...save.dates,[i]:clean?[...new Set([...(save.dates[i]||[]),today])].slice(-2):[]}
  const score=s.score+Number(clean)
  const t={...s,pos:s.pos+1,wrong:[],score}
  const end=t.pos===s.qs.length
  const done=end&&!s.review?[...new Set([...save.done,s.l])]:save.done
  const last=end?'最近一轮独立认出 '+score+' / '+t.pos+' 个字，跟练或提示后完成 '+(t.pos-score)+' 个。':save.last
  const v={...save,log:clean?record(log,'garden',c.id,true):log,dates,done,last,session:end?undefined:t}
  collect(v);try{localStorage.setItem(key,JSON.stringify(v))}catch{temporary=true}
  setTimeout(()=>{set(v);lock(false);show('')
   if(end){finish({l:s.l,review:s.review,score,count:t.pos,fresh:done.length>save.done.length});go('win');if(!s.review)play('done')}
   else play(sound(t))
  },950)
 }
 const next=save.done.length%6
 const start=(l:number)=>{if(s&&l===s.l&&!s.review)return enter(s);if(s&&!confirm('放弃当前这一轮，开始新的练习吗？'))return;enter(round(l))}
 const garden=page==='home'
 function switchGame(next?:Game){
  player.pause();player.onended=null;setGame(next)
 }
 return <main>
 <Meadow/><div className="cloud"/><div className="cloud second"/>
 <header>{garden?<button className="who" onClick={()=>go('profiles')} aria-label={'切换用户，当前为'+who}><UserRound size={20}/><span>{who}</span><small>切换</small></button>:<button disabled={locked} onClick={home}><ArrowLeft/> 回首页</button>}
 {game&&<button onClick={()=>switchGame()}>返回礼包</button>}
 <aside>{!garden&&<b className="activeName">{who}</b>}{garden&&<button aria-label={save.mute?'开启声音':'静音'} onClick={()=>{player.pause();update({mute:!save.mute})}}>{save.mute?<VolumeX/>:<Volume2/>}</button>}
 {garden&&<button onClick={()=>go('parents')}><UsersRound/>家长</button>}</aside></header>
 {temporary&&<div>当前进度只能临时保存</div>}
 {garden?<><section className="hero"><div className="copy">
 <h1>小兔<span>识字</span>花园</h1>
 <p>每天认识 5 个字，种出一朵小花！</p>
 <button className="start" onClick={()=>s?enter(s):start(next)}><Play fill="currentColor"/>{s?'继续学习':save.done.length===6?'再玩一次':'开始学习'}</button>
 {due.length>0&&<button className="review" onClick={()=>{if(!s||confirm('结束当前一轮，开始复习吗？'))enter(round(0,due.slice(0,5),true))}}>💧 复习 {due.length} 字</button>}
 </div><div className="rabbit"><Bunny/></div></section>
 <section className="panel gardenPanel">
 <nav className="modes homeMenu">
 <button className="examEntry" onClick={()=>go('exam')}><ClipboardCheck/>识字考试{save.exams?.draft&&<i/>}</button>
 <button className="bookEntry" onClick={()=>go('book')}><BookOpen/>同步课本{save.book?.quiz&&<i/>}</button>
 <button onClick={()=>go('notes')}><NotebookPen/>错题集{log.some(m=>!m.fixed)&&<i/>}</button>
 <button onClick={()=>go('workbooks')}><PenLine/>习题册</button>
 </nav><LearningReport save={save}/></section></>:
 <GameContext.Provider value={switchGame}>
 {game&&(game==='mole'||game==='trail')&&(save.mute||blocked)&&<button onClick={()=>{update({mute:false});block(false)}}>开启声音后点“再听一次”</button>}
 {game==='flip'?<Flip play={play}/>:game==='trail'?<WordTrail play={play}/>:game==='sling'?<Sling play={play}/>:game==='mole'?<Mole play={play}/>:null}
 <section ref={stage} className="panel stage" style={game?{display:'none'}:undefined}>
 {page==='workbooks'?<Workbooks progress={save.workbooks??{}} save={workbooks=>update({workbooks})}/>:page==='profiles'?<Profiles directory={directory} apply={d=>{home();change(d)}}/>:page==='exam'?<Exam v={save} update={update} play={play} stop={()=>{player.pause();player.onended=null}} blocked={blocked} notes={()=>go('notes')}/>:page==='strokes'?<Strokes onLearn={onStroke} initial={letter}/>:page==='notes'?<Notebook log={log} silent={!!save.mute||blocked} play={play} save={(next,m)=>{
 const id=m.id.slice(5),book=save.book??{},fixed=next[0].fixed
 if(m.source==='daily'){
  const daily=new Set(book.daily)
  if(fixed)daily.add(m.id)
  else daily.delete(m.id)
  update({log:next,book:{...book,daily:[...daily]}})
  return
 }
 const dates={...save.dates}
 if(m.source==='garden'&&fixed)dates[chars.findIndex(c=>c.id===m.id)]=[today]
 update({log:next,dates,book:m.source==='book'?{...book,mistakes:fixed?(book.mistakes??[]).filter(x=>x!==id):[...new Set([...(book.mistakes??[]),id])]}:save.book})
 }}/>:
 page==='book'?<Book boards={save.boards} log={log} commitGame={(log,mode,id,board)=>{
  if(id)learn(save.exams!,mode,id)
  update({log,boards:board?{...save.boards,[mode]:board}:save.boards})
 }} onStroke={onStroke} onRead={id=>{learn(save.exams!,'book','book/'+id);update({})}} book={save.book??{}} save={(book,id,fixed)=>update({book,log:id?.startsWith('daily/')?record(log,'daily',id,fixed):id?record(log,'book','book/'+id,fixed):log})} play={play} silent={!!save.mute||blocked}/>:
 page==='parents'?<><h2>学习记录</h2><button onClick={()=>go('profiles')}><UserRound/>切换用户</button><p>{save.last||'完成第一轮后，在这里查看记录。'}</p>
 <p>已开花 {save.done.length} 朵　跨天复认 {Object.values(save.dates).filter(d=>d.length>=2).length} 字</p>
 <button onClick={()=>go('book')}>{(save.book?.unit??1)>8?'一下':'一上'}已练 {progress(save.book??{})} · 错字 {bookSummary(save.book??{}).mistakes}</button>
 <button onClick={()=>go('exam')}>考试记录 · {save.exams?.history.length??0} 次</button>
 <h3>今天可以复习</h3><div>{due.map(i=><button key={i} onClick={()=>play(chars[i].id+'learn')}>{chars[i].char}</button>)}{!due.length&&'暂无待练字'}</div>
 <p>仅保存在本机浏览器。静音时按拼音或字形跟练。</p><button onClick={()=>{if(confirm('仅清除「'+who+'」的学习进度、考试记录和花朵？')&&confirm('清除后无法恢复，确定吗？')){update({...blank,workbooks:undefined,exams:undefined,log:[],boards:undefined,book:undefined,extra:undefined,session:undefined,last:undefined,mute:false});home()}}}><RotateCcw/> 清空进度</button></>:
 page==='win'?<>{result.review?<div className="coach"><Bunny mode="happy"/></div>:<Watering level={result.l}/>} <h2>{result.review?'复习完成！':flowers[result.l]+(result.fresh?'开啦！':'又喝到水啦！')}</h2>
 <p>独立认出 {result.score} / {result.count} 个字</p><button className="start" onClick={home}>回首页</button></>:
 s&&q&&<><div className="row"><b>{s.review?'错字复习':titles[s.l]}</b><span>{s.pos+1} / {s.qs.length}</span></div>
 {s.learn?<><button className="learn" onClick={()=>play(c.id+'learn')}><em><Pic id={id!}/></em><div><span>{c.pinyin}</span><strong>{c.char}</strong></div><Volume2/></button>
 <button onClick={()=>write(c.char)}><PenLine size={18}/>看笔顺</button><h2>{c.word}</h2><p>{c.sentence}</p>
 <button className="start" onClick={()=>{if(s.pos===4){const t={...s,learn:false,pos:0};update({session:t});play('intro',sound(t))}else enter({...s,pos:s.pos+1})}}>{s.pos===4?'开始挑战':'下一个'}<ChevronRight/></button></>:
 <><div className="coach" key={s.pos+'-'+s.wrong.length+'-'+locked}><Bunny mode={locked?'happy':s.wrong.length?'retry':'listen'}/></div>
 <div className="drops" aria-label={'已完成 '+(s.pos+Number(locked))+' 题'}>{s.review?'复习进度 ':''}{s.qs.map((_,i)=><Droplet className={locked&&i===s.pos?'collected':''} key={i} fill={i<s.pos+Number(locked)?'#52bbef':'white'} color="#56b7e1"/>)}</div>
 <h2 className={locked?"praise":""} aria-live="polite">{feedback||(hint?'点一下亮起来的字':s.wrong.length?'再试一次吧！':save.mute||blocked?'跟着读，找一找':'听一听，点汉字')}</h2>
 <button disabled={locked} onClick={()=>play(c.id)}>{save.mute||blocked?c.pinyin+' · '+c.word:<><Volume2/>再听一次</>}</button>
 <div className="choices">{q.options.map(i=><button key={i} disabled={locked||s.wrong.includes(i)} className={(hint||locked)&&q.i===i?'lit':''} onClick={()=>select(i)}>{chars[i].char}</button>)}</div></>}
 {blocked&&<p>声音未能播放，请点卡片重试</p>}</>}
 </section></GameContext.Provider>}
 </main>
}
createRoot(document.getElementById('root')!).render(<Root/>)

function LearningReport({save}:{save:Save}){
 const book=bookSummary(save.book??{})
 const history=save.exams?.history??[],recent=history.slice(0,3)
 const pending=(save.log??[]).filter(m=>!m.fixed).length
 const percent=book.count===book.total?100:Math.floor(book.count*100/book.total)
 return <section className="learningReport">
  <div>
   <h3><BookOpen size={19}/>课本学习进度</h3>
   <small>{volume(save.book?.unit??1)}</small>
   <div className="reportCounts"><span>{book.count} / {book.total} 字</span><strong>{percent}%</strong></div>
   <progress aria-label="全册识字进度" value={book.count} max={book.total}/>
  </div>
  <div>
   <h3><ClipboardCheck size={19}/>近 3 次考试成绩</h3>
   {recent.length?<div className="recentScores">{recent.map((r,i)=>
    <div key={r.time}><small>第 {history.length-i} 次</small><strong>{r.score} 分</strong></div>)}</div>:<span>首次交卷后，这里会显示成绩。</span>}
  </div>
  <div>
   <h3><NotebookPen size={19}/>学习报告</h3>
   <div>已完成 {book.finished} / {book.lessons} 课 · 待订正 {pending} 题</div>
   <span>{pending?'建议先去错题集订正。':book.next?'接下来练习《'+book.next+'》。':'全册已完成，试试识字考试吧！'}</span>
  </div>
 </section>
}
