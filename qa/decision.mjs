import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
export async function checkDecision(browser,base,test){
 const p=await browser.newPage({viewport:{width:360,height:780},hasTouch:true,reducedMotion:'reduce'})
 try{
 const path={price:'/decision',trip:'/decisions',outages:'/scenarios'}[test]
 const rules=JSON.parse(readFileSync('vercel.json','utf8')).rewrites
 assert(rules.some(r=>r.destination==='/index.html'&&new RegExp('^'+r.source+'$').test(path)))
 await p.goto(base+path)
 await p.reload()
 const car=i=>p.locator('.dvCar').nth(i),act=id=>p.locator('[data-choice="'+id+'"]').tap()
 await car(0).waitFor()
 if(test==='price'){
 assert.match(await car(0).textContent(),/82,000.*Meets limits/)
 assert.match(await car(1).textContent(),/85,200.*1,200.*Stops 1 \/ 0.*580 km.*551 km/s)
 await car(0).locator('summary').tap()
 await act('lock0-2')
 assert.equal(await p.locator('[data-choice=try0-2-blade]').count(),0)
 await act('lock0-2');await act('try0-2-blade');await act('undoTrial')
 assert.match(await car(0).textContent(),/82,000/)
 }else if(test==='trip'){
 await p.fill('#use','20')
 assert.doesNotMatch(await p.locator('.dvStations output').innerText(),/\$/)
 await p.fill('#rate','0.5');await p.fill('#distance','360')
 assert.equal(await p.locator('.dvStations output').innerText(),'$36')
 await act('pin0');await act('pin0')
 assert.equal(await p.locator('.dvSnapshot').count(),1)
 await p.reload();await p.locator('.dvSnapshot').waitFor()
 }else{
 for(const k of [100,200,300])await act('stop'+k)
 assert.match(await car(1).textContent(),/330\.6 km.*No arrival/s)
 await act('stop300');assert.match(await car(1).textContent(),/261 min/)
 await act('saveRoute')
 }
 console.log(test,'decision PASS')
 }finally{await p.close()}
}
