import {GameGift} from './gift'
import React,{useState} from 'react'
import {Award,BookHeart,Check,Flower2,Images,Puzzle,Sun,Volume2} from 'lucide-react'
import chars from './characters.json'
import {Bunny} from './art'
import './extras.css'

export const titles=['抬头看天','山间探险','走进竹林','动物朋友','认识自己','上学去']
export const pics=Array.from('🌞🌙⭐☁🌧⛰💧🟫🪨🔥🌺🌱🌳🍃🎋🐱🐶🐦🐟🐰🖐👣👄👂👀🚪🚗📖✏🎒')
export function Pic({id}:{id:number}){
 if(chars[id].char==='土')return <svg className="soil" viewBox="0 0 100 100" aria-label="一堆泥土">
 <ellipse cx="50" cy="78" rx="46" ry="7" fill="#dcd5b6"/>
 <path d="M6 75Q6 60 21 57Q23 37 37 39Q51 14 70 43Q84 43 86 60L96 75Z" fill="#c38450" stroke="#88502b" strokeWidth="4"/>
 <path d="M23 63l7-3m17-18 6-3m5 25 9 2m11-9-3-3M42 61l-3-3" stroke="#955229" strokeWidth="6" strokeLinecap="round"/></svg>
 return <span className="pic">{pics[id]}</span>
}

type Mode='picture'|'pairs'
type Round={level:number,images:number[],words:number[],choices:number[][],matched:number[],picked?:number,mistakes:number[],helped:number[]}
export type Extras={picture?:Round,pairs?:Round,wins?:string[]}
type Props={extra:Extras,flowers:number,save:(value:Extras,wrong?:number)=>void,play:(file:string)=>void}
const labels={picture:'看图识字',pairs:'汉字配对'}
function shuffle(ids:number[]){
 const a=[...ids]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function create(level:number):Round{
 const images=shuffle(chars.flatMap((c,i)=>c.level===level+1?[i]:[]))
 const words=shuffle(images)
 if(words.every((id,i)=>images[i]===id))words.push(words.shift()!)
 return {level,images,words,choices:images.map(id=>shuffle([id,...shuffle(images.filter(x=>x!==id)).slice(0,2)])),matched:[],mistakes:[],helped:[]}
}
function medals(flowers:number,wins:string[]=[]){
 const count=(mode:Mode)=>wins.filter(w=>w.startsWith(mode)).length
 return [
  {name:'初次开花',rule:'种出第一朵花',icon:Flower2,have:flowers,total:1},
  {name:'火眼金睛',rule:'完成一个看图主题',icon:Images,have:count('picture'),total:1},
  {name:'配对小能手',rule:'完成一个配对主题',icon:Puzzle,have:count('pairs'),total:1},
  {name:'阳光园丁',rule:'种出三朵花',icon:Sun,have:flowers,total:3},
  {name:'花园小能手',rule:'种齐六朵花',icon:Award,have:flowers,total:6},
  {name:'识字小达人',rule:'完成全部看图和配对',icon:BookHeart,have:wins.length,total:12}
 ].map(m=>({...m,earned:m.have>=m.total}))
}
export function Badges({flowers,extra}:Pick<Props,'flowers'|'extra'>){
 const list=medals(flowers,extra.wins)
 return <><div className="row"><b>我的勋章</b><small>已收集 {list.filter(m=>m.earned).length} / {list.length}</small></div>
 <div className="medals">{list.map(({name,rule,icon:Icon,earned,have,total})=>
 <article key={name} className={earned?'earned':''}><div className="coin"><Icon/></div><b>{name}</b>
 <small>{rule}</small><small>{earned?'✓ 已获得':have+' / '+total}</small></article>)}</div></>
}
export function ExtraGame({mode,extra,flowers,save,play}:Props&{mode:Mode}){
 const [result,finish]=useState<{level:number,score:number,medal?:string}>()
 const [notice,tell]=useState('')
 const active=extra[mode], wins=extra.wins??[], pairs=mode==='pairs'
 function begin(level:number){
  finish(undefined);tell('');save({...extra,[mode]:create(level)});play(mode)
 }
 if(result)return <div className="bonusWin"><div className="coach"><Bunny mode="happy"/></div>
 <h2>{titles[result.level]}完成啦！</h2>
 {result.medal&&<div className="newMedal"><Award/> 新勋章 · {result.medal}</div>}
 <p>独立完成 {result.score} / 5 {pairs?'对':'题'}</p><GameGift/>
 <button onClick={()=>finish(undefined)}>换个主题</button><button onClick={()=>begin(result.level)}>再玩一次</button></div>
 if(!active)return <><h2>{labels[mode]}</h2><p>选一个喜欢的主题吧！</p><div className="themes">{titles.map((title,i)=>
 <button key={i} onClick={()=>begin(i)}><Pic id={i*5}/><span>{title}</span>{wins.includes(mode+i)&&<Check/>}</button>)}</div></>
 const r=active
 const pos=r.matched.length
 const target=pairs?r.picked:r.images[pos]
 const hint=r.mistakes.length>=2
 function change(patch:Partial<Round>){save({...extra,[mode]:{...r,...patch}})}
 function pick(id:number){
  if(id===target)return
  tell('');change({picked:id,mistakes:[]})
 }
 function markHelp(id:number){return [...new Set([...r.helped,id])]}
 function answer(id:number){
  if(target===undefined||r.matched.includes(id)||r.mistakes.includes(id))return
  if(id!==target){
   save({...extra,[mode]:{...r,mistakes:[...r.mistakes,id],helped:markHelp(target)}},target)
   tell('再试一下！');play('more');return
  }
  if(pos<4){
   change({matched:[...r.matched,id],picked:undefined,mistakes:[]})
   tell('找对啦！');play(chars[id].id);return
  }
  const all=[...new Set([...wins,mode+r.level])]
  const old=medals(flowers,wins)
  const medal=medals(flowers,all).find((m,i)=>m.earned&&!old[i].earned)?.name
  save({...extra,[mode]:undefined,wins:all})
  finish({level:r.level,score:5-r.helped.length,medal});play('bonus')
 }
 return <div className="extraGame">
 <div className="row"><b>{titles[r.level]}</b><small>已完成 {pos} / 5</small></div>
 <h2>{pairs?'先点图片，再点汉字':'看图选出汉字'}</h2>
 {pairs?<div className="pairs">{r.images.map((id,i)=><button key={id} aria-label={'图片 '+(i+1)} aria-pressed={target===id} disabled={r.matched.includes(id)} onClick={()=>pick(id)}><Pic id={id}/>{r.matched.includes(id)&&<Check/>}</button>)}</div>
 :<div className="bigPic" key={pos}><Pic id={target!}/></div>}
 <div className="notice" aria-live="polite">{hint?'点亮起来的字':notice||(pairs&&target===undefined?'选一张图片吧':'找一找，它是哪一个字？')}</div>
 <div className={pairs?'pairs words':'choices'}>{(pairs?r.words:r.choices[pos]).map(id=>
 <button key={id} disabled={target===undefined||r.matched.includes(id)||r.mistakes.includes(id)} className={hint&&target===id?'lit':r.matched.includes(id)?'matched':r.mistakes.includes(id)?'miss':''} onClick={()=>answer(id)}>{chars[id].char}{r.matched.includes(id)&&<Check/>}</button>)}</div>
 <div className="tools"><button onClick={()=>{if(confirm('结束这轮练习，重新选择主题吗？'))save({...extra,[mode]:undefined})}}>换主题</button>
 {target!==undefined&&<button onClick={()=>{change({helped:markHelp(target)});play(chars[target].id);tell(chars[target].pinyin)}}><Volume2/>听提示</button>}</div>
 </div>
}
