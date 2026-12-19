import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {checkDecision} from './decision.mjs'
import {mkdirSync} from 'node:fs'
const evidence=(process.env.VELOCE_QA_DIR||'qa/round11')+'/'
mkdirSync(evidence,{recursive:true})
const port=Number(process.env.VELOCE_QA_PORT||14716)
const base='http://127.0.0.1:'+port,errors=[]
const server=await preview({preview:{host:'127.0.0.1',port,strictPort:true}})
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
 await p.screenshot({path:evidence+name+'.png'})
 assert(await get('.trip').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await p.goto(base);await get('#stage canvas').waitFor()
 await get('nav a').nth(5).click();await garage('range')
 const edge=process.argv[2]==='edge'
 await p.setViewportSize({width:360,height:820})
 const tap=a=>control(a).tap()
 const active=()=>get('.site.shut').count()
 await tap('jump');await tap('station200')
 assert.equal(await active(),1)
 await tap('station100')
 assert.match(await get('.impact').innerText(),/290.7/)
 assert.equal(await get('.metrics .totals').first().locator('bdi').last().innerText(),'—')
 await tap('language');await shot(edge?'edge':'after')
 await tap('save');await tap('exit');await p.reload();await garage('range')
 assert.equal(await active(),2)
 await get('.rescue').first().tap()
 assert.equal(await active(),1);assert.equal(await get('.rescue').count(),0)
 await tap('undoSite');assert.equal(await active(),2)
 await tap('allOff');assert.equal(await active(),8)
 assert.equal(await get('.rescue').count(),0)
 await set('distance',100);assert.equal(await get('.site').count(),0)
 await set('distance',1800);assert.equal(await active(),0)
 await tap('allOff');await tap('road1');assert.equal(await active(),0)
 await tap('load');assert.equal(await active(),2)
 await tap('exit');await p.goBack();await get('#stage canvas').waitFor()
 await p.goForward();await garage('range');assert.equal(await active(),2)
 console.log('360 OK')
if(!edge){
 const lang=async code=>{if((await get('.trip').getAttribute('dir'))!==(code==='ar'?'rtl':'ltr'))await action('language')}
 for(const l of ['en','ar']){
 await lang(l)
 await action('reset')
 await control('station200').press('Enter')
 assert.equal(await active(),1)
 assert.match(await get('.closedCount').innerText(),l==='ar'?/١ مغلقة من ٨/:/1 closed of 8/)
 assert.match(await get('.impact article').first().innerText(),l==='ar'?/أُضيفت/:/Added/)
 assert.equal(await get('.impact article small').count(),2)
 for(const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await p.setViewportSize({width,height:width===1440?960:844})
 await shot((l==='ar'?'ar-':'')+name,width===1440?'.routeGrid':'.landscape')
 }
 }
 await action('exit')
 await p.evaluate(()=>{
 localStorage['veloce-1']=JSON.stringify(['1.gt.ocean.aero.ink','2.x.ice.ridge.slate'])
 localStorage['veloce-route-1']=JSON.stringify({version:1,pair:['demo1','demo2'],settings:{route:0,distance:290,start:70,reserve:20}})
 })
 await p.goto(base+'/compare?c=1.gt.rosso.aero.ink')
 const click=a=>get('[data-do="'+a+'"]').click()
 await click('mix');await click('mixPick1');await click('mixSave')
 await get('dialog input').fill('Glacier copy');await get('dialog .primary').click()
 await garage('range')
 assert.equal(await active(),0)
 await get('[data-car="0"]').selectOption('0')
 assert.equal(await get('.metrics article').first().locator('.totals bdi').first().innerText(),'20%')
 await tap('allOff');assert.equal(await get('.metrics article').first().locator('.totals bdi').first().innerText(),'20%')
 const car=await p.evaluate(()=>localStorage['veloce-garage-v1'])
 await tap('save');await tap('exit')
 await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
 await p.reload();await garage('range');await get('.metrics svg').first().waitFor()
 assert.equal(await active(),2);assert.equal(await get('[data-car="0"]').inputValue(),'0')
 await set('distance',820);await tap('allOff')
 await shot('fallback')
 await tap('allOn');assert.equal(await active(),0)
 assert.equal(await p.evaluate(()=>localStorage['veloce-garage-v1']),car)
 console.log('legacy, new garage build, reserve and fallback OK')
}
await checkDecision(browser,base,'outages')
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
