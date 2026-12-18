import {test,expect} from '@playwright/test'
import {daily,readings,formats} from './daily'
test('十六个园地三种题型均可作答',()=>{
 for(const [i,[,lines]] of readings.entries()){
  for(const format of formats){
   const group=daily.filter(q=>q.unit===i+1&&q.format===format)
   expect(group).toHaveLength(lines.length)
   for(const q of group){
    expect(q.options.filter(v=>v===q.answer)).toHaveLength(1)
    if(format==='选词填空')expect(lines.map(x=>x[0])).toContain(q.prompt.replace('＿',q.answer))
    if(format==='选词填句')expect(q.prompt).toContain('＿')
   }
  }
 }
})
test('日积月累学习、标准卷、交卷回顾和订正',async({page})=>{
 test.setTimeout(75000)
 await page.setViewportSize({width:360,height:780})
 await page.goto('/')
 const click=t=>page.getByText(t,{exact:true}).click()
 await click('同步课本');await click('语文园地一');await click('日积月累')
 await expect(page.locator('.reading')).toContainText('白毛浮绿水')
 await page.screenshot({path:'test-results/reading.png'})
 for(const [i,format] of formats.entries()){
  await page.locator('.dailyMode').nth(i).click()
  const q=daily.find(t=>t.unit===1&&t.format===format)
  await expect(page.locator('.dailyPrompt')).toHaveText(q.prompt)
  await page.locator('.dailyOptions').getByText(q.answer,{exact:true}).click()
  await click('下一题')
  await click('返回原文')
 }
 await click('回首页');await click('识字考试');await click('开始考试')
 const paper=await page.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).exams.draft)
 for(const [i,q] of paper.questions.entries()){
  expect(q.source).toBe('daily')
  await page.locator('.dailyOptions button').nth(q.options.findIndex(x=>i?x===q.daily.answer:x!==q.daily.answer)).click()
  if(i+1<paper.questions.length)await click('下一题')
 }
 await click('交卷');await click('确认交卷')
 await expect(page.locator('.answerLine').first()).toContainText(paper.questions[0].daily.prompt)
 await click('去错题集');await click('开始订正')
 await page.locator('.dailyOptions').getByText(paper.questions[0].daily.answer,{exact:true}).click()
 await expect(page.getByText('已订正 1')).toBeVisible()
})
