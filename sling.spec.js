import {finishMatch} from './exam-test-utils.js'
import {test,expect} from '@playwright/test'
import dict from './wordPinyin.json' with {type:'json'}
test('弹弓拖动、重试、结算和切换玩法',async({page:p})=>{
 await p.setViewportSize({width:390,height:844})
 await finishMatch(p)
 await p.getByText('游戏大礼包').click()
 await p.locator('.slingEntry').click()
 const prompt=p.locator('.slingPrompt')
 const targets=p.locator('.bull')
 const box=await p.locator('.range svg').boundingBox()
 const label=await prompt.boundingBox()
 const scale=box.width/550
 expect(Math.abs(label.x+label.width/2-box.x-125*scale)).toBeLessThan(1)
 expect(label.y+label.height).toBeLessThan(box.y+420*scale)
 await p.mouse.move(box.x+125*scale,box.y+489*scale)
 await p.mouse.down()
 await p.mouse.move(box.x+60*scale,box.y+531*scale,{steps:6})
 await expect(p.locator('.aimed')).toHaveCount(1)
 await p.mouse.up()
 await expect(p.locator('.oops,.pop')).toHaveCount(1)
 if(await p.locator('.pop').count())await expect(p.locator('.pop')).toHaveCount(0)
 await p.getByText('词组打拼音',{exact:true}).click()
 await p.setViewportSize({width:1173,height:708})
 for(let i=0;i<5;i++){
  await expect(p.locator('.slingInfo b').first()).toHaveText((i+1)+' / 5')
  const answer=dict[await prompt.innerText()]
  if(!i){
   await targets.filter({hasNotText:answer}).first().click()
   await expect(p.locator('.oops')).toBeVisible()
  }
  await p.getByRole('button',{name:answer,exact:true}).click()
 }
 await expect(p.locator('.slingEnd strong')).toHaveText('一次答对 4 / 5')
 await p.getByRole('button',{name:'再玩一轮'}).click()
 await p.getByText('组词',{exact:true}).click()
 const first=(await prompt.innerText())[0]
 const options=(await targets.allInnerTexts()).filter(c=>dict[first+c])
 expect(options).toHaveLength(1)
 await p.getByRole('button',{name:options[0],exact:true}).click()
 await expect(p.locator('.pop')).toBeVisible()
})
