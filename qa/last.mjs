import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const base='http://127.0.0.1:14716',errors=[]
const server=await preview({preview:{host:'127.0.0.1',port:14716,strictPort:true}})
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?chromium.executablePath():process.env.LOCALAPPDATA+'/ms-playwright/chromium-1248/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader']})
 async function create(touch=false){
 const p=await browser.newPage({viewport:{width:1440,height:900},hasTouch:touch,reducedMotion:'reduce'})
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 return p
 }
 const p=await create(true),get=s=>p.locator(s)
 const garage=a=>get('[data-do="g-'+a+'"]').click()
 const action=a=>get('[data-route="'+a+'"]').click()
 const set=(name,value)=>get('#r-'+name).fill(String(value))

 const control=a=>get('[data-route="'+a+'"]')
 const shot=async(name,at='.landscape')=>{
 await p.evaluate(()=>document.fonts.ready)
 await get('.trip').evaluate((el,s)=>el.scrollTop=el.querySelector(s).getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-10,at)
 await p.waitForTimeout(250)
 await p.screenshot({path:'qa/round16/'+name+'.png'})
 assert(await get('.trip').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await p.addInitScript(()=>{
 const draw=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...args){
 if(this.canvas.closest('.landscape')&&/^[AB]$/.test(label))this.canvas.dataset[label.toLowerCase()]=String(y)
 return draw.call(this,label,x,y,...args)
 }
 })
 await p.goto(base);await get('#stage canvas').waitFor()
 await get('nav a').nth(5).click();await garage('range')
const edge=process.argv[2]==='edge'
const tap=a=>control(a).tap(),read=()=>get('.lastGrid').innerText()
const saved=()=>p.evaluate(()=>localStorage.getItem('veloce-route-1'))
await p.setViewportSize({width:360,height:844})
await tap('save');const initial=await saved()
await tap('last');assert.match(await read(),/19.2%/);assert.match(await read(),/34.4%/)
await tap('language');await shot(edge?'edge':'after')
assert.equal(await get('.lastValues bdi').first().evaluate(el=>getComputedStyle(el).textAlign),'center')
assert(await get('.landscape').evaluate(el=>Math.abs(el.getBoundingClientRect().top)<15))
await set('distance',10);assert.equal(await get('.lastBars').count(),0)
await set('distance',820);await tap('allOff');assert(await control('applyPlan').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));assert.equal(await get('.lastBars').count(),0)
await tap('allOn');await tap('station800');assert.doesNotMatch(await read(),/٨٠٠ كم/)
await tap('station800');await tap('swap');await tap('language')
assert.match(await get('.lastGrid article').first().innerText(),/700 km/)
await tap('baseline');assert.match(await get('.stopList').innerText(),/80%/)
assert.equal(await saved(),initial)
await tap('last');await tap('exit');await p.reload();await garage('range')
assert.equal(await get('.lastGrid').count(),0);assert.equal(await saved(),initial)
await tap('last');await p.goBack();await p.goForward();await garage('range')
assert.equal(await saved(),initial)
console.log('touch and persistence OK')
if(!edge){
await control('last').press('Enter')
for(const prefix of ['','ar-']){
 if(prefix)await tap('language')
 for(const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await p.setViewportSize({width,height:width===1440?940:844})
 await shot(prefix+name,width===1440?'.routeGrid':'.landscape')
 assert(await get('.landscape canvas').evaluate(el=>{
 const top=el.parentElement.querySelector('small').getBoundingClientRect().bottom-el.getBoundingClientRect().top
 return [el.dataset.a,el.dataset.b].every(y=>Number(y)-11>top)
 }))
 assert(await get('.lastSaving').first().evaluate(el=>el.clientHeight<65))
 }
}
await tap('language')
await set('distance',702)
assert.match(await get('.lastGrid article').last().innerText(),/No time saved/)
await set('distance',372)
assert.equal(await get('.lastBars').count(),1)
await set('distance',820)
await tap('language')
await control('stop800').first().press('Enter')
assert.equal(await get('#scrub').inputValue(),'800')
assert.match(await get('#level0').innerText(),/١٩٫٢/)
await tap('exit')
await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
await p.evaluate(()=>localStorage['veloce-garage-v1']=JSON.stringify({version:1,cars:[{name:'Legacy',build:'1.gt.ice.aero.ink'}]}))
await p.reload();await garage('range');await tap('last')
await get('.metrics svg').first().waitFor()
await get('[data-car="0"]').selectOption('0')
assert.match(await read(),/V01 GT/)
await tap('baseline')
assert.equal(await saved(),initial)
}
assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
