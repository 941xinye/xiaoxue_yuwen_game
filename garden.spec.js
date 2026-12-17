import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('characters.json'))
test('认字、答错续玩、奖励和复习',async({page:p})=>{
 await p.addInitScript(()=>window.Audio=class extends Audio{constructor(){super();this.onplaying=()=>window.heard=true}})
 await p.goto('/')
 const click=t=>p.getByText(t,{exact:true}).click()
 await p.locator('.hero').waitFor()
 await p.screenshot({path:'desktop.png'})
 await p.setViewportSize({width:360,height:780})
 await p.screenshot({path:'mobile.png'})
 await click('开始学习')
 await p.waitForFunction(()=>window.heard,{},{timeout:4000})
 for(let i=0;i<4;i++)await click('下一个')
 await click('开始挑战')
 for(let i=0;i<5;i++){
 await p.locator('.choices button:enabled').first().waitFor()
 const q=await p.evaluate(i=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).session.qs[i],i)
 const wrong=q.options.filter(x=>x!==q.i)
 if(!i){
 await click(data[wrong[0]].char)
 await expect(p.locator('.coach .retry')).toBeVisible()
 await p.reload()
 await click('继续学习')
 await expect(p.getByText(data[wrong[0]].char,{exact:true})).toBeDisabled()
 await click(data[wrong[1]].char)
 await expect(p.locator('.lit')).toHaveText(data[q.i].char)
 }
 await p.getByText(data[q.i].char,{exact:true}).evaluate(el=>{el.click();el.click()})
 await expect(p.locator('.coach .happy')).toBeVisible()
 await expect(p.locator('.collected')).toHaveCount(1)
 await p.waitForTimeout(1050)
 }
 await expect(p.locator('main')).toContainText('独立认出 4 / 5')
 await expect(p.locator('.rain')).toHaveCount(5)
 await p.waitForTimeout(2500)
 await p.screenshot({path:'reward.png'})
 await p.locator('.stage .start').click()
 await expect(p.locator('.levels button').nth(1)).toBeEnabled()
 await p.locator('.review').click()
 await expect(p.locator('.choices button')).toHaveCount(3)
})
test('减少动态效果时重玩仍能看到花，且不重复发奖',async({page:p})=>{
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.goto('/')
 await p.evaluate(()=>localStorage.setItem('rabbit-garden-v1',JSON.stringify({
  done:[0],dates:{},session:{l:0,review:false,learn:false,pos:4,wrong:[],score:4,
  qs:Array.from({length:5},(_,i)=>({i,options:[4,1,2]}))}
 })))
 await p.reload()
 await p.getByText('继续学习').click()
 await p.getByText('雨',{exact:true}).click()
 await expect(p.locator('.grow')).toHaveCSS('animation-name','none')
 await expect(p.locator('.grow')).toBeVisible()
 await p.locator('.stage .start').click()
 await expect(p.locator('.row small')).toContainText('1 / 6')
})
test('看图、配对、错选提示、续玩及勋章',async({page:p})=>{
 await p.setViewportSize({width:360,height:780})
 await p.goto('/')
 const click=t=>p.getByText(t,{exact:true}).click()
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')))
 await click('开始学习')
 await click('下一个')
 await click('回花园')
 await click('看图识字')
 await click('抬头看天')
 const first=(await read()).extra.picture
 await p.locator('.choices button').filter({hasNotText:data[first.images[0]].char}).first().click()
 await p.reload()
 await click('看图识字')
 await expect(p.locator('.choices button:disabled')).toHaveCount(1)
 for(const id of first.images)await click(data[id].char)
 await expect(p.locator('.newMedal')).toContainText('火眼金睛')
 await expect(p.locator('.bonusWin')).toContainText('独立完成 4')
 await click('回花园')
 await click('汉字配对')
 await click('动物朋友')
 const pairs=(await read()).extra.pairs
 for(const [i,id] of pairs.images.entries()){
  await p.locator('.pairs:not(.words) button').nth(i).click()
  if(i===0){
   await click(data[pairs.images[1]].char)
   await click(data[pairs.images[2]].char)
   await expect(p.locator('.lit')).toHaveText(data[id].char)
   await p.screenshot({path:'pair.png'})
  }
  await click(data[id].char)
 }
 await expect(p.locator('.newMedal')).toContainText('配对小能手')
 await click('回花园')
 await click('我的勋章')
 await expect(p.locator('.earned')).toHaveCount(2)
 await p.screenshot({path:'medals.png'})
 await click('回花园')
 await click('继续学习')
 await expect(p.locator('.learn strong')).toHaveText('月')
})
test('全部十二组练习解锁最终勋章，重玩不重复计数',async({page:p})=>{
 test.slow() // 完整走完 14 轮，包含两轮重复挑战
 await p.goto('/')
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).extra)
 for(const mode of ['picture','pairs']){
  await p.getByText(mode==='picture'?'看图识字':'汉字配对').click()
  for(let i=0;i<7;i++){
   await p.locator('.themes button').nth(i%6).click()
   const r=(await read())[mode]
   for(const [index,id] of r.images.entries()){
    if(mode==='pairs')await p.locator('.pairs:not(.words) button').nth(index).click()
    await p.getByText(data[id].char,{exact:true}).click()
   }
   if(i===6)await expect(p.locator('.newMedal')).toHaveCount(0)
   if(i===5&&mode==='pairs')await expect(p.locator('.newMedal')).toContainText('识字小达人')
   await p.getByText('换个主题').click()
  }
  await p.getByText('回花园').click()
 }
 expect((await read()).wins).toHaveLength(12)
})
