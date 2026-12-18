import {readFileSync} from 'node:fs'
const lessons=JSON.parse(readFileSync('textbook.json'))
export const firstUnit=lessons.filter(l=>l.unit===1).flatMap(l=>l.cards.map(c=>c.id))
export async function completeBook(page,done=firstUnit,mistakes=[]){
 await page.evaluate(book=>{
  const key='rabbit-garden-v1'
  const save=JSON.parse(localStorage.getItem(key))??{done:[],dates:{}}
  localStorage.setItem(key,JSON.stringify({...save,book}))
 },{done,mistakes})
 await page.reload()
}
