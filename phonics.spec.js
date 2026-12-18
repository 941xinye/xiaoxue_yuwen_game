import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const cards=JSON.parse(readFileSync('textbook.json')).flatMap(l=>l.cards)
const sounds=JSON.parse(readFileSync('wordPinyin.json'))
test('识字表每字都有对应音节',()=>{
 for(const c of cards)expect(sounds[c.word]?.split(' '),c.word).toHaveLength(c.word.length)
})
test('拼音选词续玩和重练',async({page:p})=>{
 await p.setViewportSize({width:360,height:740})
 const click=t=>p.getByText(t,{exact:true}).click()
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('rabbit-garden-v1')).book.phonics)
 await p.goto('/')
 await click('同步课本')
 await click('天地人')
 await click('拼音选词')
 const initial=await state()
 await p.locator('.phraseChoices button').nth(initial.choices.findIndex(k=>k!==initial.ids[0])).click()
 await p.reload()
 await click('同步课本')
 await click('天地人')
 await click('拼音选词')
 await expect(p.locator('.phraseChoices button:disabled')).toHaveCount(1)
 for(let j=0;j<6;j++){
  const w=await state()
  const word=cards.find(c=>c.id===w.ids[j]).word
  await expect(p.locator('.syllables span')).toHaveText(sounds[word].split(' '))
  const choices=await p.locator('.phraseChoices button').allTextContents()
  expect(new Set(choices.map(c=>sounds[c])).size).toBe(3)
  await click(word)
  await expect(p.locator('.syllables strong')).toHaveText([...word])
  expect(await p.locator('.phonics').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy()
  await click(j===5?'看成绩':'下一题')
 }
 await expect(p.locator('.bookFinish')).toContainText('一次答对 5 / 6')
 await click('重练错题（1）')
 expect((await state()).ids).toEqual([initial.ids[0]])
})
