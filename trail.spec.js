import {unlockGift,finishExam} from './exam-test-utils.js'
import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const py=JSON.parse(readFileSync('wordPinyin.json'))
for(const reverse of [false,true])test(reverse?'听音选拼音':'听音选词组',async({page})=>{
 if(reverse)await page.setViewportSize({width:375,height:812})
 await openGift(page)
 if(reverse)await page.getByText('听音选拼音',{exact:true}).click()
 const balls=page.locator('.trailBall')
 await expect(balls).toHaveCount(8)
 await page.screenshot({path:test.info().outputPath('game.png')})
 for(let i=8;i;i--){
  const audio=await page.evaluate(()=>window.lastCue)
  const label=JSON.parse(readFileSync('textbook.json')).flatMap(l=>l.cards).find(c=>c.id===audio).word
  const answers=await balls.allInnerTexts()
  const index=answers.findIndex(t=>reverse?py[label]===t.replace('\n',' '):t===label)
  expect(index).toBeGreaterThanOrEqual(0)
  if(i===8){
   await balls.nth((index+1)%8).click()
   await expect(page.getByRole('status')).toContainText('再试试')
   await page.getByLabel('暂停').click()
   await page.getByText('继续游戏').click()
  }
  await balls.nth(index).click({force:true})
  await expect(balls).toHaveCount(i-1)
 }
 await page.getByText('再玩一局').click()
 await expect(balls).toHaveCount(8)
})
test('到达终点',async({page})=>{
 await page.clock.install()
 await openGift(page)
 await page.getByRole('button',{name:'开始',exact:true}).click()
 await expect(page.getByLabel('暂停')).toBeVisible()
 await page.clock.fastForward(61000)
 await expect(page.getByText('泡泡到终点啦')).toBeVisible()
})

async function openGift(page){
 await unlockGift(page)
 await page.getByText('游戏大礼包').click()
 await page.getByText('泡泡消词').click()
}
test('80 分及以下没有礼包',async({page})=>{
 await finishExam(page,16)
 await expect(page.locator('.gameGift')).toHaveCount(0)
})
test('历史高分没有礼包',async({page})=>{
 await finishExam(page,20)
 await expect(page.locator('.gameGift')).toHaveCount(1)
 await page.getByRole('button',{name:'考试记录'}).click()
 await page.locator('.reportRow').first().click()
 await expect(page.locator('.grade')).toHaveText('100 分')
 await expect(page.locator('.gameGift')).toHaveCount(0)
})
