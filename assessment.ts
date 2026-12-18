import {daily,dailyById,formats} from './daily'
import chars from './characters.json'
import {chapters as lessons} from './curriculum'
import type {Save} from './main'
import {cards,mix,pieces,record,strokes,labels,type Source,type Log} from './practice'

type Entry={source:Source,id:string,level:number,due:number}
export type Question={daily?:{format:string,prompt:string,answer:string,unit:number},tiles?:string[],step?:number,part?:boolean,pair?:boolean,source:Source,id:string,options:string[],choice?:string,reason:'错题'|'到期'|'巩固'}
type Paper={questions:Question[],index:number,started:number,units?:number[]}
export type Report=Paper&{time:number,score:number}
export type Exams={memory:Record<string,Entry>,draft?:Paper,history:Report[]}

export const kind=(s:Source)=>s==='book'?'garden':s
export const nameOf=(s:Source)=>s==='part'?'偏旁配对':labels[kind(s)]
export function answer(q:Question){
 if(q.daily)return q.daily.answer
 const c=cards[q.id]
 if(q.step!==undefined)return strokes[c.char][q.step]
 if(q.part)return pieces[c.char][1]
 if(q.tiles)return c.char+'＋'+c.char
 return c.char
}
export const points=(n:number,i:number)=>Math.floor(100/n)+Number(i<100%n)
const day=86400000
const intervals=[1,2,4,7,15,30]
const key=(source:Source,id:string)=>source+':'+id
export const itemCount=(n:number)=>[20,10,5,4,2].find(size=>size<=n)??0
export function learn(exams:Exams,source:Source,id:string,when=Date.now()){
 if(!cards[id]&&!dailyById[id])return
 const k=key(source,id)
 exams.memory[k]??={source,id,level:0,due:when+day}
}

// Rebuild only from actual attempts. Unselected options and unplayed levels do not qualify.
export function collect(v:Save){
 const firstSeen=v.exams?Date.now():0
 const e:Exams=v.exams??{memory:{},history:[]}
 const garden=(i:number)=>learn(e,'garden',chars[i].id,v.exams?firstSeen:Date.parse(v.dates[i]?.slice(-1)[0]??'')||0)
 Object.keys(v.dates).forEach(i=>garden(Number(i)))
 v.done.forEach(l=>chars.forEach((c,i)=>{if(c.level===l+1)garden(i)}))
 for(const id of v.book?.daily??[])learn(e,'daily',id,firstSeen)
 for(const id of v.book?.done??[])learn(e,'book','book/'+id,firstSeen)
 for(const source of ['picture','pairs'] as const){
  for(const i of v.extra?.[source]?.matched??[])learn(e,source,chars[i].id)
  for(const win of v.extra?.wins??[]){
   if(win.startsWith(source))chars.filter(c=>c.level===Number(win.slice(source.length))+1).forEach(c=>learn(e,source,c.id,firstSeen))
  }
 }
 for(const source of ['part','sound','clear'] as const){
  const b=v.boards?.[source]
  if(source!=='part'||b?.combine)b?.gone.forEach(id=>learn(e,source,id))
 }
 for(const m of v.log??[])learn(e,m.source,m.id,firstSeen)
 v.exams=e
}

export function pool(exams:Exams,log:Log,now=Date.now()){
 const errors=new Map(log.filter(m=>!m.fixed).map(m=>[key(m.source,m.id),m.count]))
 const entries=Object.values(exams.memory).filter(e=>cards[e.id])
 const known=Array.from(new Set(entries.map(e=>cards[e.id].char)))
 const sounds=new Map<string,Set<string>>()
 for(const {id} of entries){
  const c=cards[id]
  if(!sounds.has(c.pinyin))sounds.set(c.pinyin,new Set())
  sounds.get(c.pinyin)!.add(c.char)
 }
 const images=new Set(entries.filter(e=>['picture','pairs','clear','garden'].includes(e.source)).map(e=>cards[e.id].char))
 const endings=new Set(entries.filter(e=>e.source==='part').map(e=>pieces[cards[e.id].char]?.[1]).filter(Boolean))
 const names=new Set(entries.filter(e=>e.source==='stroke').flatMap(e=>strokes[cards[e.id].char]))
 const items=entries.map(e=>{
  const c=cards[e.id]
  const distractors=e.source==='part'?[...endings].filter(x=>x!==pieces[c.char]?.[1]):
   e.source==='stroke'?(names.size>1?[...names]:[]):
   known.filter(ch=>ch!==c.char&&(!['pairs','clear'].includes(e.source)||images.has(ch))&&
   (!['sound','garden','book'].includes(e.source)||!sounds.get(c.pinyin)?.has(ch))&&
   (!['garden','book'].includes(e.source)||!c.word.includes(ch)))
  return {...e,char:c.char,distractors,wrong:errors.get(key(e.source,e.id))??0,overdue:e.due<=now}
 }).filter(e=>e.distractors.length>=(e.source==='clear'?2:1)&&(e.source!=='part'||pieces[e.char]))
 for(const e of Object.values(exams.memory)){
  const d=dailyById[e.id]
  if(d)items.push({...e,char:e.id,distractors:d.options.filter(x=>x!==d.answer),wrong:errors.get(key(e.source,e.id))??0,overdue:e.due<=now})
 }
 const kinds=new Set(items.map(e=>kind(e.source)))
 const size=Math.max(kinds.size,itemCount(new Set(items.map(e=>e.char)).size))
 return {items,known,kinds:[...kinds],size:size>=2?size:0}
}
export function makePaper(exams:Exams,log:Log,now=Date.now()):Paper{
 const {items,size,kinds}=pool(exams,log,now)
 if(!size)throw new Error('没有足够的已学内容')
 const used=new Set<string>()
 const chosen:Question[]=[]
 // Sample overdue items more often as the delay grows. Never duplicate a target character.
 const ranked=items.map(e=>({...e,priority:e.wrong?2:e.overdue?1:0,
  rank:-Math.log(1-Math.random())/(1+e.wrong+Math.min(6,Math.max(0,(now-e.due)/day)))
 })).sort((a,b)=>b.priority-a.priority||a.rank-b.rank)
 const selected:typeof ranked=[]
 // Reserve a slot per learned format, starting with formats having the fewest choices.
 const candidates=(s:Source)=>ranked.filter(e=>kind(e.source)===s)
 for(const s of mix(kinds).sort((a,b)=>candidates(a).length-candidates(b).length)){
  const pool=candidates(s)
  const e=pool.find(x=>x.wrong&&!used.has(x.char))??pool.find(x=>x.wrong)??pool.find(x=>!used.has(x.char))??pool[0]
  selected.push(e);used.add(e.char)
 }
 for(const e of ranked){
  if(selected.length>=size)break
  if(selected.includes(e)||(!e.wrong&&used.has(e.char)))continue
  selected.push(e);used.add(e.char)
 }
 for(const e of selected){
  const q:Question={source:e.source,id:e.id,reason:e.wrong?'错题':e.overdue?'到期':'巩固',options:[]}
  if(e.source==='daily')q.daily=snapshot(e.id)
  if(e.source==='part')q.part=true
  if(e.source==='stroke'){
   const prior=log.find(m=>m.source==='stroke'&&m.id===e.id&&!m.fixed)
   q.step=prior?.step??Math.floor(Math.random()*strokes[e.char].length)
  }
  if(e.source==='clear'){
   const [a,b]=mix(e.distractors)
   q.tiles=mix(['i'+e.char,'c'+e.char,'i'+a,'c'+b])
  }
  if(e.source==='pairs'||e.source==='sound'||e.source==='part')q.pair=true
  const correct=answer(q)
  q.options=mix([correct,...mix(e.distractors.filter(x=>x!==correct)).slice(0,2)])
  chosen.push(q)
 }
 const questions:Question[]=[]
 while(chosen.length){
  const counts=(s:Source)=>chosen.filter(q=>kind(q.source)===kind(s)).length
  const last=questions.length?kind(questions[questions.length-1].source):undefined
  const next=mix(chosen).sort((a,b)=>Number(kind(a.source)===last)-Number(kind(b.source)===last)||counts(b.source)-counts(a.source))[0]
  questions.push(next);chosen.splice(chosen.indexOf(next),1)
 }
 return {questions,index:0,started:now}
}

function snapshot(id:string){
 const {format,prompt,answer,unit}=dailyById[id]
 return {format,prompt,answer,unit}
}
export const bookUnits=[...new Set(lessons.map(l=>l.unit))]
export function unitPool(units:number[]){
 const groups=units.map(unit=>lessons.filter(l=>l.unit===unit).flatMap(l=>l.cards.map(c=>'book/'+c.id)))
 const chars=[...new Set(groups.flat().map(id=>cards[id].char))]
 return {groups,chars,size:Math.min(20,chars.length+(units.length?formats.length:0))}
}
export function makeUnitPaper(units:number[]):Paper{
 const {groups,chars,size}=unitPool(units)
 const queues=mix(groups.map(ids=>mix(ids)))
 const used=new Set<string>()
 const questions:Question[]=[]
 const order=mix(units)
 if(order.length)formats.forEach((format,i)=>{
  const unit=order[i%order.length]
  const d=mix(daily.filter(x=>x.unit===unit&&x.format===format))[0]
  questions.push({source:'daily',id:d.id,daily:snapshot(d.id),reason:'巩固',options:mix([d.answer,...mix(d.options.filter(x=>x!==d.answer)).slice(0,2)])})
 })
 // Take turns across units, skipping characters already tested in another unit.
 while(questions.length<size){
  for(const queue of queues){
   while(queue.length&&used.has(cards[queue[0]].char))queue.shift()
   if(!queue.length)continue
   const id=queue.shift()!,c=cards[id]
   used.add(c.char)
   const homophones=new Set(groups.flat().map(k=>cards[k]).filter(x=>x.pinyin===c.pinyin).map(x=>x.char))
   const others=chars.filter(ch=>!homophones.has(ch)&&!c.word.includes(ch))
   questions.push({source:'book',id,reason:'巩固',options:mix([c.char,...mix(others).slice(0,2)])})
   if(questions.length===size)break
  }
 }
 return {units,questions:mix(questions),index:0,started:Date.now()}
}

export function submit(v:Save,now=Date.now()):Partial<Save>{
 const e=v.exams!,draft=e.draft!
 if(!draft.questions.length||draft.questions.some(q=>!q.choice))throw new Error('请完成全部题目')
 const memory={...e.memory}
 let log=v.log??[],score=0
 const dailyDone=new Set(v.book?.daily)
 const bookErrors=new Set(v.book?.mistakes??[])
 for(const [i,q] of draft.questions.entries()){
  const {source,id}=q,k=key(source,id),old=memory[k]
  const right=q.choice===answer(q)
  if(right)score+=points(draft.questions.length,i)
  log=record(log,source,id,right,!right,q.step)
  if(source==='daily'){
   if(right)dailyDone.add(id)
   else dailyDone.delete(id)
  }
  if(source==='book'){
   if(right)bookErrors.delete(id.slice(5))
   else bookErrors.add(id.slice(5))
  }
  // Early retesting never pushes a pending review further into the future.
  if(!old||!right||old.due<=now){
   const level=right&&old?Math.min(old.level+1,intervals.length-1):0
   memory[k]={source,id,level,due:now+intervals[level]*day}
  }
 }
 const report={...draft,time:now,score}
 return {exams:{memory,history:[report,...e.history]},log,book:{...v.book,daily:[...dailyDone],mistakes:[...bookErrors]}}
}
