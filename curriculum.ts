import upper from './textbook.json'
import lower from './lower.json'

// Stable unit keys 1–8 and 9–16 keep existing upper-volume records intact.
export const chapters=[...upper,...lower]
export const units=[...'一二三四五六七八']
export const volume=(unit:number)=>unit>8?'一年级下册':'一年级上册'
export const unitNumber=(unit:number)=>(unit-1)%8+1
export const unitTitle=(unit:number)=>'第'+units[unitNumber(unit)-1]+'单元'
function grouped(list:typeof chapters,offset:number){
 return units.map((_,i)=>{
  const unit=offset+i+1
  return {title:unitTitle(unit),unit,cards:list.filter(l=>l.unit===unit).flatMap(l=>l.cards)}
 })
}
// The upper-volume word games already store lesson indices after the chapters.
export const lessons=[...upper,...grouped(upper,0),...lower,...grouped(lower,8)]
export const unitIndexOf=(unit:number)=>(unit>8?upper.length+8+lower.length:upper.length)+unitNumber(unit)-1
export const isChapter=(i:number)=>chapters.includes(lessons[i])
