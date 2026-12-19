import assert from 'node:assert/strict'
export async function decisionEdges(browser,base){
 const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:960}})
 const a=await context.newPage(),b=await context.newPage()
 const act=(p,id)=>p.locator('[data-choice="'+id+'"]').click()
 const open=async p=>{await p.goto(base+'/decisions');await p.locator('.dvCar').first().waitFor()}
 const rows=()=>a.evaluate(()=>JSON.parse(localStorage['veloce-choices-v1']).rows)
 const failures=[]
 try{
 await open(a);await act(a,'pin0');await open(b);await act(a,'undoWrite');await act(b,'pin0')
 if((await rows()).length===0&&!(await b.locator('.dvStatus').innerText()).includes('Cannot save'))failures.push('stale confirmation')
 await act(a,'pin0')
 await a.locator('.dvCar summary').first().click()
 await act(a,'try0-1-ocean');await act(a,'third')
 const first=(await rows())[0]
 assert.equal(first.plan.pair[0],'1.gt.rosso.aero.ink')
 await act(a,'load'+first.id)
 if(!(await a.locator('.dvCar .dvVerdict').first().innerText()).includes('83,900'))failures.push('C missing')
 if(await a.locator('details').first().getAttribute('open')===null)await a.locator('summary').first().click()
 await act(a,'try0-1-ice');await act(a,'third')
 await act(a,'try0-1-ocean');await act(a,'third')
 if((await rows()).length!==2)failures.push('duplicate blue')
 if(await a.locator('[data-choice=undoTrial]').count()){
 await act(a,'undoTrial');assert.match(await a.locator('.dvCar .dvVerdict').first().innerText(),/82,000/)
 }
 await a.evaluate(()=>localStorage.setItem('veloce-garage-v1',JSON.stringify({version:1,cars:[{name:'First',build:'1.gt.rosso.aero.ink'},{name:'Second',build:'1.gt.rosso.aero.ink'},{name:'Third',build:'1.gt.rosso.blade.ink'}]})))
 await a.goto(base+'/garage')
 for(const id of ['g-pick-1','g-pick-2','go6'])await a.locator('[data-do="'+id+'"]').click()
 const label=await a.locator('#car0 option:checked').innerText()
 if(!label.includes('2 garage matches')&&!label.includes('Second'))failures.push('wrong name')
 assert.equal((await a.locator('#car1 option:checked').innerText()).includes('Third'),true)
 assert.doesNotMatch(JSON.stringify(await rows()),/First|Second|Third/)
 assert.deepEqual(failures,[])
 console.log('C restore, stale tabs, distinct alternatives and garage aliases PASS')
 }finally{await context.close()}
}
