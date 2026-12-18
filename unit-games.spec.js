import {completeBook,firstUnit} from './book-test-utils.js'
import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const lessons=JSON.parse(readFileSync('textbook.json'))
test('首页及各单元的七种识字游戏',async({page})=>{
 test.setTimeout(120000)
 page.on('pageerror',e=>{throw e})
 page.on('dialog',d=>d.accept())
 await page.goto('/')
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await expect(page.locator('.homeMenu button')).toHaveText(['识字考试','同步课本','错题集','习题册'])
 await completeBook(page,lessons.flatMap(l=>l.cards.map(c=>c.id)))
 await click('同步课本')
 for(const [i,num] of [...'一二三四五六七八'].entries()){
  await click(num+'单元')
  await click('识字游戏')
  await expect(page.locator('.unitGames button')).toHaveCount(7)
  const cards=lessons.filter(l=>l.unit===i+1).flatMap(l=>l.cards)
  await click('拼音写字')
  await expect(page.locator('.dictation small')).toHaveText('1 / '+cards.length)
  await expect(page.locator('.writePrompt')).toHaveText(cards[0].pinyin)
  await click('目录')
  const chars=new Set(cards.map(c=>c.char))
  for(const [name,selector] of Object.entries({'拼音配对':'.tiles button:nth-child(n+5)','偏旁配对':'.targets b','消消乐':'.tiles button:not(:has(.pic,.soil))','笔画笔顺':'.charStrip button'})){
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

test('按单元解锁，完成度和合格度分别显示',async({page})=>{
 await page.setViewportSize({width:360,height:780})
 await page.goto('/')
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await completeBook(page,firstUnit,[firstUnit[0]])
 await click('同步课本')
 const unit=page.locator('.units button').first(),lesson=page.locator('.lesson').first()
 for(const item of [unit,lesson]){
  await expect(item).toHaveCSS('background-color','rgb(25, 104, 181)')
  await expect(item.locator('progress')).toHaveJSProperty('position',1)
 }
 await expect(lesson).toContainText('合格度 83%')
 await click('识字游戏')
 await expect(page.locator('.unitGames button')).toHaveCount(7)
 await click('二单元')
 await expect(page.locator('.unitGames')).toHaveCount(0)
 const dialog=page.waitForEvent('dialog')
 const attempt=click('识字游戏')
 const prompt=await dialog
 expect(prompt.message()).toContain('第二单元')
 await prompt.accept()
 await attempt
 await expect(page.locator('.unitGames')).toHaveCount(0)
 await expect(page.locator('.lesson progress').first()).toHaveJSProperty('position',0)
})
