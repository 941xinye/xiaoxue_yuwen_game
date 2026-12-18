import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const lessons=JSON.parse(readFileSync('textbook.json'))
test('首页及各单元的八种识字游戏',async({page})=>{
 test.setTimeout(120000)
 page.on('pageerror',e=>{throw e})
 page.on('dialog',d=>d.accept())
 await page.goto('/')
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await expect(page.locator('.homeMenu button')).toHaveText(['识字考试','同步课本','错题集'])
 await click('同步课本')
 await click('识字游戏')
 await expect(page.locator('.unitGames button')).toHaveCount(8)
 for(const [i,num] of [...'一二三四五六七八'].entries()){
  await click(num+'单元')
  const cards=lessons.filter(l=>l.unit===i+1).flatMap(l=>l.cards)
  const chars=new Set(cards.map(c=>c.char))
  for(const [name,selector] of Object.entries({'看图识字':'.choices button','汉字配对':'.tiles button:nth-child(n+5)','拼音配对':'.tiles button:nth-child(n+5)','偏旁配对':'.targets b','消消乐':'.tiles button:not(:has(.pic,.soil))','笔画笔顺':'.charStrip button'})){
   await click(name)
   const values=await page.locator(selector).allTextContents()
   expect(values.length,name+num).toBeGreaterThan(1)
   for(const v of values)expect(chars.has(v),name+num+v).toBe(true)
   await click('目录')
  }
  for(const [name,key] of [['组词游戏','words'],['拼音选词','phonics']]){
   await click(name)
   await expect(page.locator('.wordPlay')).toBeVisible()
   const ids=await page.evaluate(k=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).book[k].ids,key)
   expect(ids.sort()).toEqual(cards.map(c=>c.id).sort())
   await click('目录')
  }
 }
})
