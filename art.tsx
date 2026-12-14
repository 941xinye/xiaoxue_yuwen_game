import React from 'react'
export const colors=['#ffbc32','#ff8997','#b998ee','#ff7652','#57bdec','#ff91c9']
export function Flower({n=0}){return <g>
<path d="M0 5Q-6 35 1 65" stroke="#539947" strokeWidth="6" fill="none"/>
<path d="M0 54Q-30 57 -34 31Q-6 31 0 54M0 43Q5 17 32 22Q25 44 0 43" fill="#66b64b"/>
{Array.from({length:8},(_,i)=><ellipse key={i} transform={'rotate('+i*45+')'} cy="-20" rx="12" ry="17" fill={colors[n]}/>)}
<circle r="17" fill="#fff194"/><path d="M-6 -3v3M6 -3v3M-3 5q3 3 6 0" stroke="#865633" strokeWidth="3" fill="none" strokeLinecap="round"/></g>}
export function Bunny({mode='home'}:{mode?:'home'|'pour'|'listen'|'retry'|'happy'}){
const portrait=mode!=='home'&&mode!=='pour'
return <svg className={'bunny '+mode} viewBox={portrait?'110 -24 330 320':'0 0 500 420'} aria-hidden="true">
<ellipse cx="253" cy="381" rx="178" ry="21" fill="#689f3b" opacity=".26"/>
<g stroke="#835334" strokeWidth="5" strokeLinejoin="round" fill="#fffdf4">
{!portrait&&<><circle cx="383" cy="316" r="33"/>
<ellipse cx="289" cy="290" rx="93" ry="90"/>
<path d="M211 256Q293 290 361 239Q400 301 372 343Q307 389 210 348Z" fill="#53c6aa"/>
<path d="M239 240l-6 49m90-49 12 46" stroke="#288f82" strokeWidth="23"/>
<circle cx="232" cy="285" r="7" fill="#ffcd49"/><circle cx="335" cy="282" r="7" fill="#ffcd49"/>
<ellipse cx="233" cy="361" rx="40" ry="24"/><ellipse cx="346" cy="359" rx="40" ry="25"/>
</>}<g className="head"><g transform="rotate(8 282 171)">
{[213,334].map((x,i)=><g key={i} transform={'rotate('+(i?17:-18)+' '+x+' 117)'}><g className="ear"><ellipse cx={x} cy="91" rx="34" ry="82"/><ellipse cx={x} cy="86" rx="16" ry="56" fill="#ffb4a9" stroke="none"/></g></g>)}
<path d="M151 180C155 53 384 47 404 171C430 267 318 275 257 274C178 271 125 241 151 180Z"/>
{[205,312].map((x,i)=><g key={x} stroke="none">{mode==='happy'?<path d={'M'+(x-13)+' 188q13-22 26 0'} stroke="#503226" strokeWidth="8" strokeLinecap="round"/>:<g className="eye"><ellipse cx={x} cy="185" rx="11" ry="15" fill="#503226"/><circle cx={x-3} cy="179" r="4" fill="white"/></g>}<ellipse cx={x+(i?24:-23)} cy="210" rx="21" ry="12" fill="#ffb4af"/></g>)}
<path d="M241 207q17 45 33 0" fill="#ff8b81"/><path d="M232 201q11 15 25-1q13 16 25 0" fill="#fffdf4" strokeLinecap="round"/>
<path d="M250 192q8-4 14 0l-7 7Z" fill="#71432c"/>
<g transform="translate(365 114) scale(.72)"><Flower n={1}/></g></g>
</g>
{!portrait&&<g className="can"><path d="M217 259q-52-26-58 14t62 28"/>
<g transform="rotate(-17 170 319)" fill="#ffbd42">
<path d="M131 310L65 254 49 273l78 75M221 293q85-26 54 40l-52 13" strokeWidth="14" stroke="#93562e"/>
<path d="M131 310L65 254 49 273l78 75M221 293q85-26 54 40l-52 13" stroke="#ffbd42" strokeWidth="7"/>
<rect x="115" y="275" width="125" height="93" rx="21"/><rect x="108" y="270" width="138" height="19" rx="9" fill="#ffe37a"/>
<path d="M177 346C126 318 168 299 177 317C189 296 226 320 177 346" fill="#fff4d3" stroke="none"/>
<rect x="38" y="238" width="26" height="49" rx="10" transform="rotate(42 51 262)" fill="#ff923a"/></g>
<ellipse cx="279" cy="301" rx="41" ry="25" transform="rotate(-34 279 301)"/></g>}
</g>
{mode==='home'&&<><path d="M68 316l-12 12m34 1-5 12m-44-35-17 7" stroke="#50bcea" strokeWidth="9" strokeLinecap="round"/>
<g transform="translate(49 362) scale(.73)"><Flower/></g>
<g transform="translate(436 321)"><Flower n={1}/></g></>}
</svg>}
export function Meadow(){return <svg className="meadow" viewBox="0 0 1440 340" preserveAspectRatio="none" aria-hidden="true">
<path fill="#a0d984" d="M0 40Q200 0 525 176Q840 277 1200 80Q1340 11 1440 33V340H0"/>
<path fill="#84c87a" d="M0 155Q358 29 832 159T1440 92V340H0"/>
{[0,1110].map(x=><g key={x} transform={'translate('+x+' 82)'} fill="#fff6da"><rect y="39" width="335" height="16"/>{Array.from({length:8},(_,i)=><rect x={i*46} y="6" key={i} rx="12" width="26" height="100"/>)}</g>)}
<path d="M0 146Q320 100 759 155T1440 138V340H0" fill="#bde66e"/>
{Array.from({length:37},(_,i)=><g key={i} transform={'translate('+i*41+' '+(165+i*37%125)+') scale(.32)'}>{i%3?<path stroke="#94cd58" strokeWidth="10" fill="none" d="M-17 0l17 18 15-30"/>:<Flower n={i%5}/>}</g>)}</svg>}
export function Watering({level}:{level:number}){
 return <div className="watering">
 <svg viewBox="0 0 610 480" role="img" aria-label="小兔用五滴水浇开了花">
 <ellipse cx="306" cy="405" rx="290" ry="48" fill="#e5f3bf"/>
 <svg x="96" y="7" width="500" height="420"><Bunny mode="pour"/></svg>
 {Array.from({length:5},(_,i)=><g key={i} transform={'translate('+(130+i*4)+' 309)'}>
 <path className="rain" style={{animationDelay:(0.45+i*.16)+'s'}} d="M0 -14Q-17 4 -6 10Q4 16 8 6Q11 1 0 -14" fill="#48bdf5" stroke="#239ed9" strokeWidth="2"/></g>)}
 <g transform="translate(99 391)"><g className="grow"><g transform="translate(0 -101) scale(1.65)"><Flower n={level}/></g></g></g>
 <path d="M37 388H161L145 449Q142 456 134 456H64Q56 456 53 449Z" fill="#ef8b55" stroke="#b56037" strokeWidth="5"/>
 <rect x="27" y="374" width="144" height="28" rx="10" fill="#ffb575" stroke="#b56037" strokeWidth="5"/>
 <path fill="#fff2b2" d="M99 443C64 419 95 409 99 423C104 409 134 419 99 443"/>
 {[[46,213],[168,237],[214,147],[538,117],[571,269],[107,154],[301,61]].map(([x,y],i)=>
 <g key={i} transform={'translate('+x+' '+y+')'}><path className="glint" style={{animationDelay:(1.48+i*.06)+'s'}} fill={i%2?'#ffa379':'#ffbf21'} d="M0-25Q3-3 20 0Q3 3 0 25Q-3 3-20 0Q-3-3 0-25"/></g>)}
 </svg></div>
}
