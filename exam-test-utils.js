import {expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
export async function finishExam(page,correct){
 const cards=JSON.parse(readFileSync('characters.json')).slice(0,20)
 const memory={},questions=cards.map(({id,char},i)=>{
  memory['garden:'+id]={id,source:'garden',level:0,due:0}
  const other=cards[(i+1)%20].char
  return {id,source:'garden',options:[char,other],choice:i<correct?char:other,reason:'巩固'}
 })
 const exams={memory,history:[],draft:{questions,index:0,started:Date.now()}}
 await page.addInitScript(data=>localStorage.setItem('rabbit-garden-v1',JSON.stringify(data)),{done:[],dates:{},mute:false,exams})
 await page.goto('/')
 await page.getByText('识字考试',{exact:true}).waitFor()
 await expect(page.getByText('弹弓识字')).toHaveCount(0)
 await expect(page.getByText('泡泡消词')).toHaveCount(0)
 await page.getByText('识字考试',{exact:true}).click()
 for(const name of ['继续考试','交卷','确认交卷'])await page.getByRole('button',{name,exact:true}).click()
 await expect(page.locator('.grade')).toHaveText(correct*5+' 分')
}

export async function unlockGift(page){
 await page.addInitScript(()=>{
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){
   if(/\/audio\/(mole|book)\//.test(this.src))window.lastCue=decodeURIComponent(this.src.split('/').pop().slice(0,-4))
   return play.call(this)
  }
 })
 await finishExam(page,17)
}
