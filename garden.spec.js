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
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).done)).toEqual([0])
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
 await p.getByText('家长').click()
 await expect(p.locator('.stage')).toContainText('已开花 1 朵')
})
test('单元看图识字错选提示和语音提示',async({page:p})=>{
 await p.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){window.sound=this.src;return play.call(this)}
 })
 await p.goto('/')
 for(const name of ['同步课本','识字游戏','看图识字'])await p.getByText(name,{exact:true}).click()
 const cards=JSON.parse(readFileSync('textbook.json')).flatMap(l=>l.cards)
 for(let i=0;i<5;i++){
  await p.getByText('听提示').click()
  const sound=await p.evaluate(()=>window.sound)
  const c=cards.find(c=>sound.endsWith('/book/'+c.id+'.wav'))
  const buttons=p.locator('.choices button')
  if(!i){
   await buttons.filter({hasNotText:c.char}).first().click()
   await expect(p.getByRole('status')).toContainText('再试')
   await expect(p.locator('.choices button:disabled')).toHaveCount(1)
  }
  await p.locator('.choices').getByText(c.char,{exact:true}).click()
 }
 await expect(p.locator('.bookFinish')).toContainText('看图识字完成')
 await p.getByText('回首页').click()
 await p.getByText('错题集').click()
 await expect(p.locator('.item')).toHaveCount(1)
})
test('单元汉字配对答错续玩、完成后记录已学字',async({page:p})=>{
 const enter=async()=>{
  await p.goto('/')
  for(const name of ['同步课本','识字游戏','汉字配对'])await p.getByText(name,{exact:true}).click()
 }
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')))
 await enter()
 const {tiles,ids}=(await read()).boards.pairs
 const tap=t=>p.locator('.tiles button').nth(tiles.indexOf(t)).click()
 await tap('a'+ids[0]);await tap('b'+ids[1])
 await enter()
 await expect(p.locator('.tiles [aria-pressed=true]')).toHaveCount(1)
 for(const id of ids){
  if(id!==ids[0])await tap('a'+id)
  await tap('b'+id)
 }
 await expect(p.locator('.bookFinish')).toContainText('再试了 1 次')
 const save=await read()
 for(const id of ids)expect(save.exams.memory['pairs:'+id]).toBeDefined()
})
