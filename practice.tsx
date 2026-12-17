import {GameGift} from './gift'
import React,{useState} from 'react'
import {Check,RotateCcw,Star,Volume2} from 'lucide-react'
import chars from './characters.json'
import lessons from './textbook.json'
import {Pic} from './extras'
import './practice.css'

import strokeNames from './strokeNames.json'
export const strokes:Record<string,string[]>=strokeNames
export const labels={stroke:'笔画笔顺',garden:'听音识字',picture:'看图识字',pairs:'汉字配对',book:'同步课本',sound:'拼音配对',part:'偏旁合字',clear:'消消乐'}
export type Mode='sound'|'part'|'clear'
export type Source=keyof typeof labels
type Mistake={source:Source,id:string,count:number,fixed:boolean,exam?:boolean,step?:number}
export type Log=Mistake[]
type Board={combine?:boolean,ids:string[],tiles:string[],gone:string[],pick?:string,errors:number,miss?:string}
export type Boards=Partial<Record<Mode,Board>>
const radicals=['亻单人旁作件','氵三点水江流','门门字框闪问','宀宝盖头家它','女女字旁奶妹','讠言字旁说语','纟绞丝旁绿红','木木字旁树桥','日日字旁晚明','扌提手旁把打','艹草字头莲花','口口字旁叶喝','禾禾字旁秋和','囗国字框国回','犭反犬旁狗','灬四点底点','穴穴字头空','辶走之底进这','土提土旁地','月月字旁朋','阝双耳旁院']
const parts:Record<string,string>={}
for(const row of radicals)for(const c of row.slice(4))parts[c]=row.slice(0,4)
export const library=[...chars,...lessons.flatMap(l=>l.cards.map(c=>({...c,id:'book/'+c.id})))]
export const cards=Object.fromEntries(library.map(c=>[c.id,c]))
const ids=library.map(c=>c.id)
const sets=[
 ['禾火秋','日月明','女子好','木木林'],
 ['亻牛件','氵工江','讠兑说','扌丁打'],
 ['女未妹','日免晚','艹化花','木兆桃'],
 ['纟工红','扌巴把','犭句狗','口十叶'],
 ['土也地','氵青清','讠吾语','月月朋'],
 ['门口问','宀玉宝','艹早草','木乔桥'],
 ['禾口和','亻乍作','女乃奶','⺮毛笔'],
 ['门人闪','宀豕家','囗玉国','艹连莲']
]
export const pieces:Record<string,string>={}
for(const set of sets)for(const row of set)pieces[row[2]]=row.slice(0,2)
export const syllable=(p:string)=>'syllable/'+Array.from(p,x=>x.charCodeAt(0).toString(16)).join('-')
const garden=chars.map(c=>c.id)
const img=(id:string)=> <Pic id={garden.indexOf(id)}/>
export function mix<T,>(a:T[]){
 const copy=a.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy
}
export function record(log:Log=[],source:Source,id:string,fixed=false,exam=false,step?:number){
 const previous=log.find(m=>m.source===source&&m.id===id)
 if(fixed&&!previous)return log
 return [{source,id,count:(previous?.count??0)+Number(!fixed),fixed,exam:exam||previous?.exam,step:step??previous?.step},...log.filter(m=>m!==previous)]
}
const pool=(mode:Mode)=>mode==='clear'?garden:ids.filter(id=>mode==='part'?parts[cards[id].char]:!['长','地','数','着','行','只','好','没','的','了','空','间','少','看','还','更','和','几','中','乐','参','谁','处','会','为','觉','答','得','大','不','种','分','干'].includes(cards[id].char))
function create(mode:Mode,previous?:Board):Board{
 if(mode==='part'){
  const next=previous?mix(sets.filter(set=>!previous.ids.some(id=>set.some(row=>row[2]===cards[id].char))))[0]:sets[0]
  const ids=next.map(row=>library.find(c=>c.char===row[2])!.id)
  const a=mix(ids),b=mix(ids)
  if(a.every((id,i)=>id===b[i]))b.push(b.shift()!)
  return {combine:true,ids,tiles:[...a.map(id=>'a'+id),...b.map(id=>'b'+id)],gone:[],errors:0}
 }
 const group:string[]=[]
 for(const id of mix(pool(mode))){
  const c=cards[id]

  if(group.some(x=>cards[x].char===c.char||(mode==='sound'&&cards[x].pinyin===c.pinyin)))continue
  group.push(id)
  if(group.length===(mode==='clear'?6:4))break
 }
 const a=group.map(id=>'a'+id),b=mix(group.map(id=>'b'+id))
 return {ids:group,tiles:mode==='clear'?mix([...a,...b]):[...a,...b],gone:[],errors:0}
}
function clue(mode:Mode,id:string){
 const c=cards[id]
 if(mode==='clear')return img(id)
 if(mode==='sound')return <span className="syllable">{c.pinyin}</span>
 const part=parts[c.char]
 return <span className="rad">{part[0]}<small>{part.slice(1)}</small></span>
}
type Props={log:Log,play:(name:string,next?:string)=>void}
function Results({gone}:{gone:string[]}){
 return <div className="equations" aria-live="polite">{gone.map(id=>{
 const c=cards[id],pair=pieces[c.char]
 return <span key={id}>{pair[0]} + {pair[1]} = <strong>{c.char}</strong></span>
 })}</div>
}
export function Match({mode,board,log,commit,play}:Props&{mode:Mode,board:Board,commit:(b:Board,l:Log)=>void}){
 const {ids,tiles,gone,pick,miss}=board
 const clear=mode==='clear',combine=mode==='part'
 const pronounce=(tile:string,next?:string)=>{
  const c=cards[tile.slice(1)]
  if(mode==='sound'&&tile[0]==='a')play(syllable(c.pinyin),next)
  else if(next)play(next)
 }
 const [tip,hint]=useState(false)
 const picked=pick?.slice(1)
 function tap(tile:string){
  const id=tile.slice(1)
  if(gone.includes(id)){pronounce(tile);return}
  hint(false)
  if(!pick||pick[0]===tile[0]){
   pronounce(tile)
   commit({...board,pick:pick===tile?undefined:tile,miss:undefined},log);return
  }
  if(picked!==id){
   pronounce(tile,'more')
   commit({...board,errors:board.errors+1,miss:tile},record(log,mode,picked!));return
  }
  const solved=[...gone,id]
  if(combine)play(id,solved.length===ids.length?'bonus':undefined)
  else if(mode==='sound')play(syllable(cards[id].pinyin),solved.length===ids.length?'bonus':'good')
  else play(solved.length===ids.length?'bonus':id)
  commit({...board,gone:solved,pick:undefined,miss:undefined},log)
 }
 function again(){hint(false);commit(create(mode,board),log)}
 if(gone.length===ids.length)return <div className="bookFinish"><Star fill="#ffce45" color="#ed9827" size={84}/><h2>{clear?'全部消掉啦！':combine?'四个字都拼出来啦！':'全部配对成功！'}</h2>{combine&&<Results gone={gone}/>}<p>完成 {ids.length} 对 · {board.errors?'再试了 '+board.errors+' 次':'一次全对！'}</p><GameGift/>
 <button className="start" onClick={again}>再玩一轮</button></div>
 return <div className="match"><div className="row"><b>{labels[mode]}</b><small>{gone.length} / {ids.length} 对</small></div>
 <h3 aria-live="polite">{miss?'再找找，换一张试试':clear?'点图片和对应的字，消掉它们':combine?'上下各选一张，拼出目标字':'把拼音和汉字配成对'}</h3>
 {combine&&<div className="targets">目标字 {ids.map(id=><b key={id} className={gone.includes(id)?'made':''}>{cards[id].char}</b>)}</div>}
 <div className={'tiles '+mode}>{tiles.map(t=>{
 const id=t.slice(1),done=gone.includes(id)
 return <button key={t} aria-pressed={pick===t} disabled={done&&!(mode==='sound'&&t[0]==='a')} className={done?'gone':miss===t?'miss':tip&&id===(picked??ids.find(x=>!gone.includes(x)))?'hint':''} onClick={()=>tap(t)}>
 {combine?pieces[cards[id].char][t[0]==='a'?0:1]:t[0]==='a'?clue(mode,id):cards[id].char}{done&&!clear&&<Check size={18}/>}</button>
 })}</div>
 {combine&&<Results gone={gone}/>}
 <div className="tools"><button onClick={()=>hint(!tip)}>{tip?'收起提示':'提示一对'}</button><button onClick={again}><RotateCcw size={17}/>换一轮</button></div></div>
}
export {create as newBoard}
function choices(m:Mistake){
 const c=cards[m.id], part=m.source==='part'
 if(part&&pieces[c.char]){
  const row=sets.find(set=>set.some(x=>x[2]===c.char))!
  return mix([c.char,...mix(row.map(x=>x[2]).filter(x=>x!==c.char)).slice(0,2)])
 }
 if(m.source==='stroke'){
  const names=strokes[c.char],target=names[m.step??0]
  const others=mix([...new Set([...names,'横','竖','撇','捺','点'])].filter(x=>x!==target))
  return mix([target,...others.slice(0,2)])
 }
 const values=part?radicals.map(r=>r.slice(0,4)):ids.map(i=>cards[i].char)
 const target=part?parts[c.char]:c.char
 const others=mix([...new Set(values)]).filter(v=>v!==target&&(part?!(v[0]==='口'||v[0]==='囗'):!c.word.includes(v)&&!library.some(x=>x.char===v&&x.pinyin===c.pinyin)))
 return mix([target,...others.slice(0,2)])
}
export function Notebook({log,play,save,silent}:Props&{save:(l:Log,m:Mistake)=>void,silent:boolean}){
 const [fixed,tab]=useState(false)
 const [source,filter]=useState('')
 const [task,start]=useState<{m:Mistake,options:string[],wrong:string[]}>()
 const [message,say]=useState('')
 const list=log.filter(m=>m.fixed===fixed&&(!source||source===m.source||source==='exam'&&m.exam))
 function begin(m:Mistake){
  say('');start({m,options:choices(m),wrong:[]})
  if(m.source==='book'||m.source==='garden')play(m.id)
 }
 if(task){
  const {m,options,wrong}=task,c=cards[m.id],part=m.source==='part'&&!pieces[c.char]
  const answer=m.source==='stroke'?strokes[c.char][m.step??0]:part?parts[c.char]:c.char
  function select(v:string){
   if(v===answer){
    const ok=!wrong.length
    if(ok)save(record(log,m.source,m.id,true),m)
    say(ok?'已订正 · '+c.char:'再独立试一次吧');start(undefined);play('good')
   }else{
    save(record(log,m.source,m.id),m);start({m,options,wrong:[...wrong,v]});play('more')
   }
  }
  return <div><h2>{labels[m.source]} · 订正</h2>
  <div className="testClue">{m.source==='stroke'?<span className="stepLabel">{c.char} 的第 {(m.step??0)+1} 笔</span>:part?c.char:m.source==='part'?<span className="equation">{pieces[c.char].split('').join(' + ')}</span>:m.source==='sound'?<button className="readSound" onClick={()=>play(syllable(c.pinyin))}>{c.pinyin}<Volume2/></button>:['picture','pairs','clear'].includes(m.source)?img(m.id):silent?c.pinyin:<button onClick={()=>play(m.id)}><Volume2/>再听一次</button>}</div>
  <div>{wrong.length===2?'选亮起来的答案':wrong.length?'再想一想':part?'找出这个字的偏旁':m.source==='stroke'?'选出正确的笔画':'选出对应的字'}</div>
  <div className={m.source==='stroke'?'choices strokeAnswers':'choices'}>{options.map(v=><button key={v} disabled={wrong.includes(v)} className={wrong.length===2&&v===answer?'lit':''} onClick={()=>select(v)}>{part?<span className="rad">{v[0]}<small>{v.slice(1)}</small></span>:v}</button>)}</div>
  <button onClick={()=>start(undefined)}>返回错题集</button></div>
 }
 return <div className="notes"><div className="row"><b>错题集</b><select aria-label="题目来源" value={source} onChange={e=>filter(e.target.value)}><option value="">全部来源</option><option value="exam">考试错题</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
 {[false,true].map(x=><button key={String(x)} aria-pressed={x===fixed} onClick={()=>{tab(x);say('')}}>{x?'已订正':'待订正'} {log.filter(m=>m.fixed===x&&(!source||m.source===source||source==='exam'&&m.exam)).length}</button>)}
 <div role="status">{message}</div>{message.startsWith('已订正')&&<GameGift/>}
 {!list.length?<p>{fixed?'还没有订正记录':'这里没有待订正的题啦！'}</p>:<>
 <button className="practiceNow" onClick={()=>begin(list[list.length-1])}>{fixed?'再练一次':'开始订正'}</button>
 {list.map(m=>{const c=cards[m.id];return <div className="item" key={m.source+m.id}>
 <button onClick={()=>play(c.id)}>{c.char}<Volume2 size={16}/></button>
 <span>{c.pinyin} · {m.source==='stroke'?'第 '+((m.step??0)+1)+' 笔':m.source==='part'?(pieces[c.char]?.split('').join(' + ')??parts[c.char].slice(1)):c.word}<small>{m.exam?'考试 · ':''}{labels[m.source]} · 错 {m.count} 次</small></span>
 <button onClick={()=>begin(m)}>练习</button></div>})}</>}
 </div>
}
