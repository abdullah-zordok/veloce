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
 await p.screenshot({path:'qa/round12/'+name+'.png'})
 assert(await get('.trip').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await p.goto(base);await get('#stage canvas').waitFor()
 await get('nav a').nth(5).click();await garage('range')
const edge=process.argv[2]==='edge'
 await p.setViewportSize({width:360,height:820})
 const tap=a=>control(a).tap()
 const count=()=>get('.site.shut').count()
 const proposed=()=>get('.planSites b').count()
 await tap('allOff');assert.equal(await count(),8);assert.equal(await proposed(),3)
 await tap('language');await shot(edge?'edge':'after')
 await tap('save');await tap('applyPlan');assert.equal(await count(),5)
 await tap('undoPlan');assert.equal(await count(),8)
 await tap('applyPlan');await tap('exit');await p.reload();await garage('range')
 assert.equal(await count(),8)
 await tap('applyPlan');await tap('save');await tap('exit')
 await p.goBack();await get('#stage canvas').waitFor()
 await p.goForward();await garage('range');assert.equal(await count(),5)
 await tap('road1');await set('distance',1800)
 const elapsed=await p.evaluate(()=>{
 const start=performance.now()
 document.querySelector('[data-route=allOff]').click()
 return performance.now()-start
 })
 console.log('1800km click ms',elapsed);assert(elapsed<500)
 assert.equal(await count(),21);assert((await proposed())>2);assert(await control('applyPlan').evaluate(el=>el===document.activeElement))
 await shot(edge?'long-edge':'long')
 await set('start',0);assert.equal(await proposed(),0)
 assert.equal(await control('applyPlan').count(),0)
 await tap('focusStart');assert(await get('#r-start').evaluate(el=>el===document.activeElement))
 await set('start',75);assert((await proposed())>2)
 await tap('applyPlan');await tap('undoSite');assert.equal(await count(),21)
 await tap('reset');assert.equal(await count(),0)
 console.log('edge passed')
if(!edge){
 const language=async l=>{if(await get('.trip').getAttribute('dir')!==(l==='ar'?'rtl':'ltr'))await tap('language')}
 await language('en')
 await tap('allOff')
 await control('jump').press('Enter')
 assert(await control('applyPlan').evaluate(el=>el===document.activeElement))
 await control('applyPlan').press('Space');assert.equal(await count(),5)
 await control('undoPlan').press('Enter');assert.equal(await count(),8)
 await set('start',15);assert.match(await get('.sharedPlan').innerText(),/36%/)
 await set('start',75)
 await tap('allOn');await tap('station100');await tap('station200')
 assert.equal(await proposed(),1);assert.match(await get('.planGrid article').last().innerText(),/10 h 15 min/)
 await shot('one')
 await tap('allOff')
 for(const l of ['en','ar']){
 await language(l)
 for(const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await p.setViewportSize({width,height:width===1440?980:844})
 await shot((l==='ar'?'ar-':'')+name,width===1440?'.routeGrid':'.landscape')
 assert(await get('.planSites b').evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height<=40)))
 }
 }
 await tap('exit')
 await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
 await p.evaluate(()=>{
 localStorage['veloce-garage-v1']=JSON.stringify({version:1,cars:[{name:'Original',build:'1.gt.ice.aero.ink'}]})
 localStorage['veloce-route-1']=JSON.stringify({version:1,pair:['g:Original','demo2'],settings:{route:0,distance:290,start:70,reserve:20}})
 })
 await p.reload();await garage('range');await get('.metrics svg').first().waitFor()
 assert.equal(await count(),0);await tap('allOff');assert.equal(await proposed(),0)
 await set('distance',820);await tap('allOff')
 const first=await get('.planSites').innerText()
 await get('[data-car="0"]').selectOption('1')
 assert.notEqual(await get('.planSites').innerText(),first)
 await shot('fallback');await tap('applyPlan')
 assert.equal(await proposed(),0)
 console.log('keyboard, single failure, languages, legacy, changing car and fallback OK')
}
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
