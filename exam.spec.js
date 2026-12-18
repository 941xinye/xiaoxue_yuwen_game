import {firstUnit} from './book-test-utils.js'
import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const garden=JSON.parse(readFileSync('characters.json'))
const textbook=JSON.parse(readFileSync('textbook.json')).flatMap(l=>l.cards.map(c=>({...c,id:'book/'+c.id,unit:l.unit})))
const byId=Object.fromEntries([...garden,...textbook].map(c=>[c.id,c]))
const key='rabbit-garden-v1'
async function setup(p,save){
 await p.goto('/')
 if(save){
  await p.evaluate(([key,v])=>localStorage.setItem(key,JSON.stringify(v)),[key,save])
  await p.reload()
 }
 await p.getByText('识字考试',{exact:true}).click()
}
const state=p=>p.evaluate(k=>{
 const active=JSON.parse(localStorage.getItem('rabbit-garden-users'))?.active??k
 return JSON.parse(localStorage.getItem(active))??{done:[]}
},key)
test('自定义卷按所选课本单元出题，支持新用户暂存和交卷',async({page:p})=>{
 await p.setViewportSize({width:360,height:780})
 const click=t=>p.getByText(t,{exact:true}).click()
 await setup(p)
 await click('自定义')
 await expect(p.getByText('开始考试')).toBeDisabled()
 await click('二单元')
 await expect(p.getByText(/出 17 题/)).toBeVisible()
 await click('三单元')
 await click('开始考试')
 const {questions}= (await state(p)).exams.draft
 expect(questions).toHaveLength(20)
 const allowed=textbook.filter(c=>[2,3].includes(c.unit)).map(c=>c.char)
 const literacy=questions.filter(q=>!q.daily)
 const tasks=questions.filter(q=>q.daily)
 expect(tasks.map(q=>q.daily.format).sort()).toEqual(['选词填空','选词填句','拼音选词'].sort())
 for(const q of tasks)expect([2,3]).toContain(q.daily.unit)
 expect(new Set(literacy.map(q=>byId[q.id].unit))).toEqual(new Set([2,3]))
 expect(new Set(literacy.map(q=>byId[q.id].char)).size).toBe(17)
 for(const q of literacy)expect(q.options.every(ch=>allowed.includes(ch))).toBeTruthy()
 await click('暂存退出')
 await click('自定义')
 await click('一单元')
 await click('开始考试') // Playwright dismisses the replacement confirmation.
 await click('取消')
 await click('继续考试')
 for(const [i,q] of questions.entries()){
  if(i)await click('下一题')
  await solve(p,q)
 }
 await click('交卷');await click('确认交卷')
 const exams=(await state(p)).exams
 expect(exams.history[0]).toMatchObject({score:100,units:[2,3]})
 expect(Object.keys(exams.memory)).toHaveLength(20)
})
async function solve(p,q){
 if(q.daily)return p.locator(".dailyOptions button").nth(q.options.indexOf(q.daily.answer)).click()
 const char=byId[q.id].char
 if(q.tiles){
  for(const t of ['i'+char,'c'+char])await p.locator('.examTiles button').nth(q.tiles.indexOf(t)).click()
  return
 }
 if(q.pair)await p.locator('.pairClue button').click()
 const target=q.step!==undefined?JSON.parse(readFileSync('strokeNames.json'))[char][q.step]:q.part?({秋:'火',明:'月',好:'子',林:'木'})[char]:char
 await p.locator('.choices button').nth(q.options.indexOf(target)).click()
}
test('空字库不出题，只考已学，暂存、打分、订正、历史快照',async({page:p})=>{
 await p.setViewportSize({width:360,height:780})
 const click=t=>p.getByText(t,{exact:true}).click()
 await setup(p)
 await expect(p.getByText('开始考试')).toHaveCount(0)
 await click('回首页');await click('开始学习')
 for(let i=0;i<4;i++)await click('下一个')
 await click('回首页');await click('识字考试')
 await click('开始考试')
 const draft=(await state(p)).exams.draft
 expect(draft.questions.length).toBe(5)
 const known= garden.slice(0,5).map(c=>c.char)
 for(const [i,q] of draft.questions.entries()){
  expect(q.options.every(o=>known.includes(o))).toBeTruthy()
  const answer=byId[q.id].char
  await click(i===0?q.options.find(c=>c!==answer):answer)
  if(i===0){
   await p.reload();await click('识字考试');await click('继续考试')
   await expect(p.locator('.choices [aria-pressed=true]')).toHaveCount(1)
  }
  if(i<4)await click('下一题')
 }
 await click('交卷');await click('确认交卷')
 await expect(p.locator('.grade')).toHaveText('80 分')
 await p.screenshot({path:'exam-result.png',fullPage:true})
 const result=(await state(p)).exams.history[0]
 await click('去错题集')
 await p.locator('select').selectOption('exam')
 await expect(p.locator('.item')).toHaveCount(1)
 await click('开始订正');await click(byId[draft.questions[0].id].char)
 await click('回首页');await click('识字考试')
 await p.locator('.reportRow').click()
 await expect(p.locator('.grade')).toHaveText('80 分')
 expect((await state(p)).exams.history).toEqual([result])
})
test('标准卷优先错题、到期优先、交错题型、满分、二次考试',async({page:p})=>{
 test.setTimeout(60000)
 const click=t=>p.getByText(t,{exact:true}).click()
 const source={done:[0,1],dates:{},extra:{wins:['picture2','pairs3']},book:{done:['u1_1','u1_2','u1_3','u1_4','u1_5','u1_6']},log:[{source:'book',id:'book/u1_4',count:3,fixed:false}]}
 await setup(p,source)
 await click('开始考试')
 const draft=(await state(p)).exams.draft
 expect(draft.questions).toHaveLength(20)
 expect(draft.questions.some(q=>q.reason==='错题'&&q.id==='book/u1_4')).toBeTruthy()
 expect(new Set(draft.questions.map(q=>byId[q.id].char)).size).toBe(20)
 expect(draft.questions.filter((q,i)=>i&&q.source!==draft.questions[i-1].source).length).toBeGreaterThanOrEqual(15)
 await p.screenshot({path:'exam-paper.png'})
 for(const [i,q] of draft.questions.entries()){
  await solve(p,q)
  if(i<19)await click('下一题')
 }
 await click('交卷');await click('确认交卷')
 await expect(p.locator('.grade')).toHaveText('100 分')
 const first=(await state(p)).exams
 expect(first.memory['book:book/u1_4'].level).toBe(1)
 await click('考试记录');await click('开始考试')
 const second=(await state(p)).exams.draft
 expect(second.questions.filter(q=>q.reason==='到期').length).toBe(6)
 expect(second.questions).not.toEqual(draft.questions)
})
test('按名称切换，旧存档改名、试卷和成绩互不影响',async({page:p})=>{
 test.setTimeout(60000)
 await p.setViewportSize({width:768,height:1100})
 const click=t=>p.getByText(t,{exact:true}).click()
 const who=()=>p.locator('.who').click()
 await setup(p,{done:[0],dates:{},log:[{source:'garden',id: garden[0].id,count:2,fixed:false}]})
 await click('开始考试')
 const q=(await state(p)).exams.draft.questions[0]
 await click(byId[q.id].char)
 await click('回首页')
 await who();await click('改名')
 await p.getByRole('textbox').fill('乐乐')
 await click('保存名称');await who()
 await click('添加用户')
 await p.getByRole('textbox').fill(' 乐乐 ')
 await click('创建并切换')
 await expect(p.getByRole('alert')).toContainText('已经用过')
 await p.getByRole('textbox').fill('小满')
 await click('创建并切换')
 await p.reload()
 await expect(p.locator('.who')).toContainText('小满')
 expect((await state(p)).done).toHaveLength(0)
 await click('错题集');await expect(p.locator('.item')).toHaveCount(0)
 await click('回首页');await click('识字考试')
 await expect(p.getByText('继续考试')).toHaveCount(0)
 await click('回首页');await click('开始学习');await click('下一个');await click('回首页')
 await click('识字考试');await click('开始考试')
 await p.locator('.choices button').first().click()
 await click('下一题')
 await p.locator('.choices button').first().click()
 await click('交卷');await click('确认交卷')
 await click('回首页');await who()
 await p.screenshot({path:'users.png'})
 await p.locator('.person').filter({hasText:'乐乐'}).locator('button').first().click()
 expect((await state(p)).done).toHaveLength(1)
 await click('识字考试')
 await expect(p.locator('.reportRow')).toHaveCount(0)
 await click('继续考试')
 await expect(p.locator('.choices button[aria-pressed=true]')).toHaveText(byId[q.id].char)
 await click('回首页');await who()
 await p.locator('.person').filter({hasText:'小满'}).locator('button').first().click()
 await click('识字考试')
 await expect(p.locator('.reportRow')).toHaveCount(1)
})
test('七类同卷、笔顺错题订正及消消乐重选',async({page:p})=>{
 test.setTimeout(65000)
 const click=t=>p.getByText(t,{exact:true}).click()
 const byChar=char=>Object.values(byId).find(c=>c.char===char).id
 const cards=str=>Array.from(str,byChar)
 const source={done:[0],dates:{},book:{done:firstUnit},extra:{wins:['picture1','pairs2']},
 boards:{part:{combine:true,gone:cards('秋明好林')},sound:{gone:cards('猫狗兔鱼')},clear:{gone:cards('足手耳目口')}}}
 await setup(p,source)
 await click('回首页');await click('同步课本');await click('识字游戏');await click('笔画笔顺')
 await p.locator('.steps button').last().click()
 await click('回首页');await click('识字考试')
 await expect(p.locator('.examKinds .ready')).toHaveCount(7)
 await click('开始考试')
 const qs=(await state(p)).exams.draft.questions
 expect(new Set(qs.map(q=>q.source==='book'?'garden':q.source)).size).toBe(7)
 let step
 for(const [i,q] of qs.entries()){
  if(q.source==='stroke'){
   step=q.step
   const value=JSON.parse(readFileSync('strokeNames.json'))['天'][step]
   await p.locator('.choices button').nth(q.options.findIndex(x=>x!==value)).click()
  }else{
   await solve(p,q)
   if(q.tiles){await click('重新选择');await solve(p,q)}
  }
  if(i<qs.length-1)await click('下一题')
 }
 await click('交卷');await click('确认交卷')
 await expect(p.locator('.grade')).toHaveText('95 分')
 await click('去错题集');await click('开始订正')
 await expect(p.locator('.stepLabel')).toContainText('第 '+(step+1)+' 笔')
 await click(JSON.parse(readFileSync('strokeNames.json'))['天'][step])
 await expect(p.getByText('已订正 1')).toBeVisible()
})

test('交卷后完成八种专注力训练，返回原成绩',async({page:p})=>{
 test.setTimeout(120000)
 await p.setViewportSize({width:360,height:780})
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await p.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){
   const src=this.src
   const result=play.call(this)
   result.then(()=>window.lastPlayed=src,()=>{})
   return result
  }
 })
 await setup(p,{done:[0,1],dates:{}})
 await click('开始考试')
 await expect(p.getByText('专注力训练')).toHaveCount(0)
 const questions=(await state(p)).exams.draft.questions
 for(const [i,q] of questions.entries()){
  await solve(p,q)
  if(i<questions.length-1)await click('下一题')
 }
 await click('交卷');await click('确认交卷')
 const saved=await state(p)
 await click('专注力训练')
 await expect(p.locator('.focusMenu button')).toHaveCount(8)
 for(let game=0;game<8;game++){
  await p.locator('.focusMenu button').nth(game).click()
  for(let level=0;level<3;level++){
   const tiles=p.locator('.focusGrid button')
   const values=await tiles.allTextContents()
   const ask=await p.locator('.focus h3').innerText()
   const clip=JSON.parse(readFileSync('focus-voice.json','utf8'))[ask]
   expect(clip).toBeTruthy()
   await p.evaluate(()=>window.lastPlayed='')
   await p.locator('.focusRead').click()
   await expect.poll(()=>p.evaluate(()=>window.lastPlayed)).toContain('/audio/focus/'+clip+'.wav')
   const sample=await p.locator('.focusSample').allTextContents()
   const labels=await tiles.evaluateAll(nodes=>nodes.map(n=>n.firstChild.getAttribute?.('aria-label')))
   const count=await p.locator('.focusBlocks g').count()
   const parts=Array.from(sample[0]??'')
   const category=['水果','动物','交通工具'].findIndex(s=>ask.includes(s))
   const order=values.map((_,i)=>i)
   if(game===0){
    await click('2')
    await expect(p.locator('.focusGrid .miss')).toHaveCount(1)
    order.sort((i,j)=>Number(values[i])-Number(values[j]))
   }
   for(const i of order){
    const v=values[i],copies=values.filter(x=>x===v).length
    const correct=[true,copies===2,copies===1,
     ['🍉🍎🍇🍌🍓🍐','🐶🐱🐰🐸🐼🐵','🚲🚗🚆🚢🚁🚀'][category]?.includes(v),
     v===sample[0],ask.includes(labels[i]),Number(v)===count,
     v===parts[parts.indexOf('？')-parts.length/3]][game]
    if(correct)await tiles.nth(i).click()
   }
   if(level<2)await p.getByText('答对啦，下一关').click({timeout:5000})
  }
  await expect(p.locator('.examIntro p')).toContainText('点错 '+(game===0?3:0)+' 次')
  await click('训练菜单')
 }
 await click('返回成绩')
 await expect(p.locator('.grade')).toHaveText('100 分')
 expect((await state(p)).exams).toEqual(saved.exams)
})
