import {completeBook} from './book-test-utils.js'
import {test,expect} from '@playwright/test'
test('MatePad 横竖屏首页和旋转续玩',async({browser})=>{
 const p=await browser.newPage({viewport:{width:1173,height:708},hasTouch:true,isMobile:true})
 await p.goto('http://localhost:5173/')
 await completeBook(p)
 for(const [width,height] of [[1173,708],[768,1113]]){
  await p.setViewportSize({width,height})
  await p.locator('.modes').waitFor()
  await p.screenshot({path:'tablet-'+width+'.png'})
  const sizes=await p.locator('.modes button').evaluateAll(items=>items.map(i=>{const r=i.getBoundingClientRect();return [r.x,r.right,r.bottom,r.height]}))
  for(const [left,right,bottom,h] of sizes){expect(left).toBeGreaterThanOrEqual(0);expect(right).toBeLessThanOrEqual(width);expect(bottom).toBeLessThan(height);expect(h).toBeGreaterThanOrEqual(46)}
 }
 await p.getByText('同步课本').tap()
 await p.getByText('识字游戏').tap()
 await p.getByText('拼音配对',{exact:true}).tap()
 await p.locator('.tiles button').first().tap()
 await p.setViewportSize({width:1173,height:708})
 await expect(p.locator('.tiles [aria-pressed=true]')).toHaveCount(1)
 await p.close()
})
