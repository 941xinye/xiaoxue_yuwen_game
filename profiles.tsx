import React,{useState} from 'react'
import {Check,UserPlus,PencilLine,UserRound} from 'lucide-react'
import './profiles.css'

type Person={id:string,name:string}
export type Directory={active:string,people:Person[]}
export const indexKey='rabbit-garden-users'
export function readDirectory():Directory{
 try{
  const saved=JSON.parse(localStorage.getItem(indexKey)??'null')
  if(saved?.people?.some((p:Person)=>p.id===saved.active))return saved
 }catch{}
 // Keep the original save at its existing key. A rename never moves any data.
 return {active:'rabbit-garden-v1',people:[{id:'rabbit-garden-v1',name:'小兔同学'}]}
}
export function Profiles({directory,apply}:{directory:Directory,apply:(d:Directory)=>void}){
 const [editing,edit]=useState('')
 const [name,type]=useState('')
 const [error,warn]=useState('')
 const {active,people}=directory
 function change(id:string,value=''){edit(id);type(value);warn('')}
 function save(next:Directory){
  try{localStorage.setItem(indexKey,JSON.stringify(next))}
  catch{warn('设备无法保存用户名，请检查存储空间。');return}
  apply(next)
 }
 function submit(e:React.FormEvent){
  e.preventDefault()
  const value=name.normalize('NFKC').trim().replace(/\s+/g,' ')
  if(!value||Array.from(value).length>12||/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(value)){
   warn('请填写 1 到 12 个可见字符。');return
  }
  if(people.some(p=>p.id!==editing&&p.name.toLowerCase()===value.toLowerCase())){
   warn('这个名字已经用过了，请换一个。');return
  }
  if(editing==='new'){
   const id='student-'+Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
   save({people:[...people,{id,name:value}],active:id})
  }else save({active,people:people.map(p=>p.id===editing?{...p,name:value}:p)})
 }
 return <div className="profiles">
 <h2>切换用户</h2>
 <p>每个人有自己的花园、错题集和考试记录。</p>
 {people.map(p=><div className="person" key={p.id}>
 <button aria-pressed={active===p.id} onClick={()=>save({people,active:p.id})}>
 <UserRound/><span>{p.name}</span>{active===p.id&&<Check/>}</button>
 <button aria-label={'修改'+p.name+'的名字'} onClick={()=>change(p.id,p.name)}><PencilLine size={18}/>改名</button></div>)}
 {editing?<form onSubmit={submit}>
 <label>{editing==='new'?'新用户名称':'修改名称'}<input value={name} autoFocus autoComplete="off" placeholder="名字或昵称" onChange={e=>{type(e.target.value);warn('')}}/></label>
 <button type="button" onClick={()=>change('')}>取消</button>
 <button type="submit">{editing==='new'?'创建并切换':'保存名称'}</button>
 </form>:<button className="add" onClick={()=>change('new')}><UserPlus/>添加用户</button>}
 <div role="alert">{error}</div>
 <small>只保存在本机。共用平板的人都可以切换用户。</small>
 </div>
}
