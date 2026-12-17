import {createContext,useContext} from 'react'
import {Gift} from 'lucide-react'
import './gift.css'

const games={mole:'拼音打地鼠',trail:'泡泡消词',sling:'弹弓识字',flip:'识字翻翻乐'}
export type Game=keyof typeof games
export const GameContext=createContext<((game:Game)=>void)|null>(null)

export function GameGift(){
 const open=useContext(GameContext)
 if(!open)return null
 return <details className="gameGift">
  <summary><Gift size={24}/>游戏大礼包</summary>
  {(Object.keys(games) as Game[]).map(id=>
   <button key={id} className={id+'Entry'} onClick={()=>open(id)}>{games[id]}</button>)}
 </details>
}
