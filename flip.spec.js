import {test,expect} from '@playwright/test'
import {finishExam} from './exam-test-utils.js'
test('礼包翻牌、消除、换难度和重玩',async({page:p})=>{
 await p.setViewportSize({width:390,height:844})
 await finishExam(p,17)
 await p.getByText('游戏大礼包').click()
 await p.getByText('识字翻翻乐').click()
 const cards=p.locator('.flipGrid button')
 const flip=async i=>{
  const card=p.locator('.flipGrid > *').nth(i)
  await card.click()
  return card.getAttribute('aria-label')
 }
 await expect(cards).toHaveCount(8)
 await flip(0)
 await flip(1)
 await expect(p.locator('.flipGrid button:enabled')).toHaveCount(0)
 await p.getByText('6 对',{exact:true}).click()
 await expect(cards).toHaveCount(12)
 await p.getByText('4 对',{exact:true}).click()
 const seen=new Map()
 async function pair(i,j){
  const a=await flip(i),b=await flip(j)
  await expect(p.locator('.up')).toHaveCount(0)
  if(a!==b){
   for(const [c,k] of [[a,i],[b,j]]){
    if(seen.has(c))await pair(seen.get(c),k)
    else seen.set(c,k)
   }
  }
 }
 for(let i=0;i<8;i+=2)await pair(i,i+1)
 await expect(p.getByText('全部配对成功！')).toBeVisible()
 await p.getByText('再玩一轮').click()
 await expect(cards).toHaveCount(8)
 await expect(p.locator('.flipStats')).toContainText('尝试 0 次')
})
