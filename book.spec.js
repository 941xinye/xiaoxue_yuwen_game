import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const lessons=JSON.parse(readFileSync('textbook.json'))
const cards=lessons.flatMap(l=>l.cards)
const ids=Object.fromEntries(cards.map(c=>[c.id,c]))
test('核对识字条目、词语、音频和多音字',()=>{
 expect(cards.length).toBe(284)
 expect(Object.keys(ids)).toHaveLength(284)
 expect(new Set(cards.map(c=>c.char)).size).toBe(280)
 for(const c of cards){
  expect(c.word).toContain(c.char)
  const wav=readFileSync('public/audio/book/'+c.id+'.wav')
  expect(wav.toString('ascii',0,4)).toBe('RIFF')
  expect(wav.length).toBeGreaterThan(10000)
 }
 for(const [char,readings] of Object.entries({地:['dì','de'],数:['shù','shǔ'],着:['zhe','zháo'],长:['cháng','zhǎng']})){
  expect(cards.filter(c=>c.char===char).map(c=>c.pinyin)).toEqual(readings)
 }
})
test('按课练习、错字、续玩、跨课和家长记录',async({page:p})=>{
 await p.setViewportSize({width:360,height:780})
 await p.goto('/')
 const click=t=>p.getByText(t,{exact:true}).click()
 const book=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).book)
 const correct=async()=>{
  const q=(await book()).quiz
  const c=ids[q.ids[q.pos]]
  expect(q.choices.filter(i=>c.word.includes(ids[i].char))).toEqual([c.id])
  await click(c.char)
 }
 await click('同步课本')
 await p.screenshot({path:'book.png'})
 await click('天地人')
 await p.locator('.wordGrid button').first().click()
 await p.screenshot({path:'lesson.png'})
 await click('笔画笔顺')
 await expect(p.locator('.charStrip button')).toHaveText(lessons[0].cards.map(c=>c.char))
 await click('返回本课')
 await click('听词挑战')
 const q=(await book()).quiz
 await click(ids[q.choices.find(i=>i!==q.ids[0])].char)
 await p.reload()
 await click('同步课本')
 await p.getByRole('button',{name:/继续《天地人》/}).click()
 await expect(p.locator('.choices button:disabled')).toHaveCount(1)
 for(let i=0;i<6;i++)await correct()
 await expect(p.locator('.bookFinish')).toContainText('独立认出 5 / 6')
 await click('复习错字')
 await correct()
 expect((await book()).mistakes).toHaveLength(0)
 await click('目录')
 await click('二单元')
 await click('拼音3·bpmf')
 await click('听词挑战')
 await correct();await correct()
 await click('下一课')
 await expect(p.locator('.wordGrid button')).toHaveCount(4)
 await click('回首页')
 await click('家长')
 await expect(p.locator('main')).toContainText('一上已练 8 / 280')
})

test('本课拼音写字，手写后核对并换字',async({page})=>{
 await page.setViewportSize({width:360,height:780})
 await page.goto('/')
 const click=t=>page.getByText(t,{exact:true}).click()
 await click('同步课本');await click('天地人');await click('拼音写字')
 await expect(page.locator('.writePrompt')).toHaveText('tiān')
 await expect(page.locator('.dictation')).toContainText('□空')
 await expect(page.locator('.dictation small')).toHaveText('1 / 6')
 await expect(page.getByText('写完了')).toBeDisabled()
 const paper=page.locator('.paper svg')
 await paper.scrollIntoViewIfNeeded()
 const {x,y}=await paper.boundingBox()
 await page.mouse.move(x+20,y+60);await page.mouse.down()
 await page.mouse.move(x+180,y+60);await page.mouse.up()
 await click('写完了')
 await expect(page.locator('.writeSample')).toHaveText('天')
 await click('下一字')
 await expect(page.locator('.writePrompt')).toHaveText('dì')
 await expect(page.getByText('写完了')).toBeDisabled()
 await click('返回本课')
 await expect(page.locator('.wordGrid button')).toHaveCount(6)
})
test('首页进度和报告只列最近三次交卷',async({page})=>{
 await page.goto('/')
 await expect(page.locator('.learningReport')).toContainText('首次交卷')
 await page.evaluate(done=>localStorage.setItem('rabbit-garden-v1',JSON.stringify({
  done:[],dates:{},book:{done,mistakes:[done[0]]},
  exams:{memory:{},history:[95,80,85,70].map((score,i)=>({time:10000-i,score,questions:[]}))}
 })),lessons[0].cards.map(c=>c.id))
 await page.reload()
 await expect(page.locator('.recentScores strong')).toHaveText(['95 分','80 分','85 分'])
 await expect(page.locator('.learningReport')).toContainText('6 / 280 字')
 await expect(page.locator('.learningReport')).toContainText('已完成 1 / '+lessons.length+' 课 · 待订正 1 题')
})
