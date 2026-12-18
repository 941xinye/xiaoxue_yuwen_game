import wordCards from './wordCards26.json'
import {SentencePage,sentenceBook,fallBook,type PageState} from './SentencePage'
import {useState} from 'react'
import {Library,Import,ChevronRight} from 'lucide-react'
import lessons from './textbook.json'
import strokes from './strokeNames.json'
import {Handwriting} from './handwriting'
import target from './workbook-9787572298127.json'
import sample from './workbook-template.json'
import './workbook.css'

type Question={prompt:string,answer:string,choices?:string[],examples?:string}
type Sheet={unit:string,title:string,questions:Question[]}
type Workbook={title:string,edition?:string,isbn?:string,sheets:Sheet[]}
export type WorkbookProgress=Record<string,PageState>
const wordsBook:Workbook={
 title:'一年级上 · 生字组词课课贴',edition:'26新版 · 看拼音补字 · 100 个生字',
 sheets:wordCards.map(({unit,title,questions})=>({unit,title,
  questions:questions.map(({answer,pinyin,words})=>({
   answer,prompt:pinyin,examples:words.join('　')
  }))
 }))
}

function WordTable({index}:{index:number}){
 const [large,zoom]=useState(false)
 const lesson=wordCards[index]
 return <details className="wordTable">
  <summary>查看原表 · 组词与笔顺</summary>
  <button onClick={()=>zoom(!large)}>{large?'还原原表':'放大原表'}</button>
  <div><img style={{minWidth:large?1024:0}} src={'./wordCards26/page-'+lesson.id+'.webp'} alt={lesson.title+'生字表'}/></div>
 </details>
}
const starter:Workbook={
 title:'一年级上 · 教材同步默写',edition:'自编练习 · 根据花园课本生成',
 sheets:lessons.map(l=>({unit:'第'+l.unit+'单元',title:l.title,
  questions:l.cards.map(c=>({prompt:c.pinyin+'　'+c.word.split(c.char).join('□'),answer:c.char}))}))
}
const storage='garden.workbooks.v1'
const valid=(s:unknown)=>typeof s==='string'&&!!s.trim()
function parseBook(b:Workbook,stored=false){
 if(!valid(b?.title)||!Array.isArray(b.sheets)||!b.sheets.length||
    [b.edition,b.isbn].some(v=>v!==undefined&&!valid(v)))throw Error('请检查书名、版本、书号和练习列表')
 b.sheets.forEach((s,i)=>{
  if(!valid(s?.unit)||!valid(s.title)||!Array.isArray(s.questions)||!s.questions.length)
   throw Error('第'+(i+1)+'练缺少单元、标题或题目')
  s.questions.forEach((q,j)=>{
   if(q?.examples!==undefined&&typeof q.examples!=='string'){
    // Older releases ignored this optional field in imported workbooks.
    if(stored)delete q.examples
    else throw Error('第'+(i+1)+'练第'+(j+1)+'题的组词提示必须是文本')
   }
   const a=q?.choices
   if(!valid(q?.prompt)||!valid(q.answer)||q.answer!==q.answer.trim()||
     (a!==undefined&&(!Array.isArray(a)||a.length<2||!a.every(valid)||new Set(a).size!==a.length||!a.includes(q.answer))))
    throw Error('第'+(i+1)+'练第'+(j+1)+'题有误，请检查题干、答案和选项')
  })
 })
 return b
}
type Entry={id:string,book:Workbook}
function load():Entry[]{
 try{return JSON.parse(localStorage.getItem(storage)??'[]').map((e:Entry)=>({id:e.id,book:parseBook(e.book,true)}))}
 catch{return []}
}

export function Workbooks({progress,save}:{progress:WorkbookProgress,save:(p:WorkbookProgress)=>void}){
 const [books,setBooks]=useState(load)
 const [selected,select]=useState(0)
 const [unit,pick]=useState('')
 const [index,open]=useState(-1)
 const [draft,edit]=useState<string>()
 const [error,warn]=useState('')
 const shelf:Entry[]=[...books,{id:'sentences26',book:fallBook},{id:'sentences53',book:sentenceBook},{id:'wordCards26',book:wordsBook},{id:'starter1',book:starter}]
 const {book,id}=shelf[selected]
 const original=[fallBook,sentenceBook].find(b=>b===book)
 const units=[...new Set(book.sheets.map(s=>s.unit))]
 const sheet=book.sheets[index]
 const key=id+'/'+index
 const state:PageState=progress[key]??{next:0,wrong:[]}
 const q=sheet?.questions[state.next]
 function changeSheet(i:number){open(i);window.scrollTo(0,0)}
 function record(correct:boolean){
  save({...progress,[key]:{next:state.next+1,wrong:correct?state.wrong:[...state.wrong,state.next]}})
 }
 function importBook(){
  try{
   const book=parseBook(JSON.parse(draft!))
   if(books.some(e=>JSON.stringify(e.book)===JSON.stringify(book)))throw Error('这份习题册已经导入')
   const list=[{id:crypto.getRandomValues(new Uint32Array(4)).join('-'),book},...books]
   localStorage.setItem(storage,JSON.stringify(list))
   setBooks(list);select(0);pick('');edit(undefined);warn('')
  }catch(e){warn(e instanceof SyntaxError?'JSON 格式有误，请对照示例检查':e instanceof DOMException?'本机存储空间不足':(e as Error).message)}
 }
 if(draft!==undefined)return <div className="workbooks">
  <h2>导入习题册</h2>
  <small>选择 UTF-8 JSON 文件，或粘贴内容。导入后本机用户共享题目，进度独立。</small>
  <input aria-label="选择习题册" type="file" accept=".json,application/json" onChange={async e=>{
   const file=e.target.files?.[0]
   if(!file)return
   e.target.value=''
   try{edit(await file.text());warn('')}catch{warn('无法读取文件')}
  }}/>
  {!draft&&<button onClick={()=>edit(JSON.stringify(target,null,2))}>使用《{target.title}》空模板</button>}
  <textarea aria-label="习题册 JSON" rows={10} value={draft} onChange={e=>edit(e.target.value)}/>
  {error&&<div role="alert">{error}</div>}
  <button onClick={()=>edit(undefined)}>取消</button>
  <button onClick={()=>edit(JSON.stringify(sample,null,2))}>填入示例</button>
  <button className="primary" onClick={importBook}>确认导入</button>
 </div>
 if(original&&sheet)return <SentencePage book={original} key={index} index={index} state={state} save={v=>save({...progress,[key]:v})} go={i=>{if(i>=0)pick(book.sheets[i].unit);changeSheet(i)}}/>
 if(!sheet)return <div className="workbooks">
  <div className="row"><h2><Library/> 习题册</h2><button onClick={()=>{warn('');edit('')}}><Import/>导入习题册</button></div>
  <select aria-label="切换习题册" value={selected} onChange={e=>{select(+e.target.value);pick('')}}>
   {shelf.map(({id,book},i)=><option key={id} value={i}>{book.title}</option>)}
  </select>
  <small>{book.edition} {book.isbn&&'ISBN '+book.isbn} · 共 {book.sheets.length} 练</small>
  <div className="units">{units.map(u=><button key={u} aria-pressed={(unit||units[0])===u} onClick={()=>pick(u)}>{u}</button>)}</div>
  {book.sheets.map((s,i)=>{
   const p=progress[id+'/'+i]
   return s.unit===(unit||units[0])&&<button className="sheet" key={i} onClick={()=>changeSheet(i)}>
    <span>{s.title}</span><small>{original?(p?.next?'已完成':p?.ink?.length||p?.text?'继续练习':'开始练习'):<>{p?.next===s.questions.length?'完成 · 对 '+(p.next-p.wrong.length):p?.next||0} / {s.questions.length}</>}</small><ChevronRight/>
   </button>
  })}
 </div>
 return <div className="workbooks dictation">
  <b>{sheet.unit} · {sheet.title}</b>
  {book===wordsBook&&<WordTable key={index} index={index}/>}
  {q?<><div>第 {state.next+1} / {sheet.questions.length} 题</div>
   <Exercise key={state.next} q={q} back={()=>changeSheet(-1)} record={record}/></>:
   <><h2>完成啦！答对 {state.next-state.wrong.length} / {state.next} 题</h2>
    {state.wrong.map(i=><div key={i}>{sheet.questions[i].prompt}　<strong>{sheet.questions[i].answer}</strong></div>)}
    <button onClick={()=>changeSheet(-1)}>返回目录</button>
    <button onClick={()=>save({...progress,[key]:{next:0,wrong:[]}})}>再练一次</button>
    {book.sheets[index+1]&&<button className="primary" onClick={()=>{pick(book.sheets[index+1].unit);changeSheet(index+1)}}>下一练</button>}</>}
 </div>
}

function Exercise({q,back,record}:{q:Question,back:()=>void,record:(ok:boolean)=>void}){
 const [value,set]=useState('')
 const [checked,check]=useState(false)
 if(!q.choices&&/^\p{Script=Han}$/u.test(q.answer))return <Handwriting char={q.answer} back={back}
  prompt={{pinyin:q.prompt,word:q.examples??'',strokeCount:strokes[q.answer as keyof typeof strokes]?.length??0,
   last:false,next:()=>record(true),exit:'返回目录',grade:record}}/>
 return <><h2>{q.prompt}</h2>
 {checked?<><p>{value===q.answer?'答对啦！':'你的答案是「'+value+'」，正确答案是「'+q.answer+'」'}</p>
  <button className="primary" onClick={()=>record(value===q.answer)}>继续</button></>:
  <><button onClick={back}>返回目录</button>
  {q.choices?q.choices.map(c=><button key={c} onClick={()=>{set(c);check(true)}}>{c}</button>):
  <form onSubmit={e=>{e.preventDefault();set(value.trim());check(true)}}>
   <input aria-label="答案" value={value} onChange={e=>set(e.target.value)}/>
   <button className="primary" disabled={!value.trim()}>核对答案</button></form>}</>}
 </>
}
