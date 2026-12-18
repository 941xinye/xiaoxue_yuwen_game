import {test,expect} from '@playwright/test'
import {unlockGift} from './exam-test-utils.js'

test('考试高分后打地鼠、纠错、重玩和返回礼包',async({page})=>{
 await page.setViewportSize({width:360,height:667})
 await unlockGift(page)
 await page.getByText('游戏大礼包').click()
 await page.getByText('拼音打地鼠').click()
 const cue=page.locator('.moleCue button')
 const holes=page.locator('.burrows')
 await expect(holes.locator('button')).toHaveCount(4)
 await expect(holes).toBeInViewport({ratio:1})
 await page.getByText('混合',{exact:true}).click()
 await page.getByText('韵母',{exact:true}).click()
 for(const [width,height] of [[1173,708],[320,568],[360,667]]){
  await page.setViewportSize({width,height})
  await expect.soft(holes).toBeInViewport({ratio:1,timeout:1200})
 }
 await page.screenshot({path:test.info().outputPath('mole.png')})
 for(let i=0;i<10;i++){
  await expect(page.locator('.moleCue')).toContainText('第 '+(i+1)+' /')
  const target=await page.evaluate(()=>window.lastCue)
  if(i===0){
   await holes.locator('button:not([aria-label="'+target+'"])').first().click()
   await expect(page.getByRole('status')).toContainText('再听一遍')
  }
  await holes.getByRole('button',{name:target,exact:true}).click()
 }
 await expect(page.getByText('一次敲对 9 / 10 题')).toBeVisible()
 await page.getByRole('button',{name:'再玩一轮'}).click()
 await expect(cue).toBeVisible()
 await page.setViewportSize({width:640,height:360})
 await page.getByText('返回礼包').click()
 await expect(page.getByText('拼音打地鼠')).toBeVisible()
 await expect(page.locator('.gameGift .flipEntry')).toBeInViewport({ratio:1})
 await expect(page.getByText('85 分')).toBeVisible()
})
