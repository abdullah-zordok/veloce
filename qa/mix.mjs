import {sameFrame} from './pixels.mjs'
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
 const {readFileSync}=await import('node:fs')
 const btn=a=>get('[data-do="'+a+'"]'),click=a=>btn(a).click()

 const shot=async(name,fullPage=false)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);await p.screenshot({path:'qa/round10/'+name+'.png',fullPage})}
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const nav=async i=>{await get('nav a').nth(i).click();await p.waitForLoadState('networkidle')}
 await p.goto(base);await get('#stage canvas').waitFor()
 await click('go2');await click('step1');await click('pick2');await click('g-new');await submit('Atlantic GT')
 await nav(0);await click('model1');await click('go2');await click('step1');await click('pick1');await click('step2');await click('pick1')
 await click('g-new');await submit('Glacier X')
 await click('g-pick-1');await click('g-pick-0');await click('g-compare')
const edge=process.argv[2]==='edge'
 const state=()=>p.evaluate(()=>[localStorage['veloce-1'],JSON.parse(localStorage['veloce-garage-v1']).cars])
 const old=await state()
 assert.deepEqual(JSON.parse(old[0]),['1.gt.ocean.aero.ink','2.x.ice.ridge.slate'])
 await p.setViewportSize({width:360,height:800})
 const tap=a=>btn(a).tap()
 await tap('mix');assert(await btn('mixPick2').isDisabled())
 await tap('mixPick1');await tap('lang');await p.reload()
 await get('.trial canvas').waitFor()
 assert.equal(await btn('mixPick1').getAttribute('aria-pressed'),'true')
 await p.evaluate(()=>scrollTo(0,0))
 await shot(edge?'edge':'after')
 assert(await btn('mixPick1').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 console.log('width',await p.evaluate(()=>document.documentElement.scrollWidth))
 await tap('mixUndo');assert(await btn('mixSave').isDisabled())
 await tap('mixAll');await tap('mixSave');await submit('Glacier X')
 assert(await get('dialog p').innerText())
 await click('cancel');await tap('mixCancel')
 assert.deepEqual(await state(),old)
 await tap('mix');await tap('mixAll');await p.goBack();await btn('mix').waitFor()
 assert.deepEqual(await state(),old)
 await p.goForward();await btn('mixSave').waitFor()
 await tap('mixSave');await submit('ن'.repeat(40));await btn('g-pick-0').waitFor()
 const [key,cars]=await state()
 assert.equal(key,old[0]);assert.deepEqual(cars.slice(1),old[1])
 assert.equal(cars[0].build,'1.gt.ice.aero.ink')
 await p.reload();await btn('g-pick-0').waitFor();assert.deepEqual(await state(),[key,cars])
 await get('.garageLine canvas').nth(2).waitFor()
 assert.equal(await get('.garageLine canvas').count(),3)
 assert.deepEqual(errors,[])
 console.log('edge passed')
if(!edge){
 const demo=['1.gt.carbon.aero.ink','1.rs.rosso.blade.fire.sport.lit-12-54.cab-2-3.art-0-0']
 const load=async pair=>{
 await p.evaluate(v=>localStorage.setItem('veloce-1',JSON.stringify(v)),pair)
 await p.goto(base+'/compare?c=1.gt.rosso.aero.ink');await click('mix')
 }
 await load(demo)
 await btn('mixAll').press('Enter')
 await get('.trial canvas').waitFor()
 assert.match(await get('.mixPrice').innerText(),/87,600/)
 assert(await btn('mixPick4').isDisabled())
 const trial=await get('.trial canvas').screenshot()
 await click('mixOriginal')
 assert(!trial.equals(await get('.trial canvas').screenshot()))
 await click('mixOriginal')
 const matrix=async prefix=>{
 for(const [w,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await p.setViewportSize({width:w,height:w===1440?900:844})
 await p.evaluate(()=>scrollTo(0,0));await shot(prefix+name)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert(await get('.optionDelta').evaluateAll(nodes=>nodes.every(el=>{
 const rect=el.getBoundingClientRect(),row=el.parentElement.getBoundingClientRect()
 return el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1&&rect.left>=row.left&&rect.right<=row.right
 })))
 }
 }
 await matrix('');await click('lang');await matrix('ar-')
 await click('mixView');await click('night');await shot('cabin-ar')
 await click('mixCancel')
 await load([demo[0],demo[0]])
 assert(await btn('mixSave').isDisabled());assert.equal(await btn('mixAll').count(),0)
 await load(demo);await click('mixAll');await click('mixSave');await submit('Sprint')
 const [pair,final]=await state()
 assert.deepEqual(JSON.parse(pair),demo)
 assert.equal(final[0].build,'1.gt.rosso.blade.fire.lit-12-54.cab-2-3.art-0-0')
 await p.setViewportSize({width:1440,height:900});await shot('result')
 await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await load(demo);await click('mixPick2');await get('.trial svg').waitFor();await shot('fallback')
 await click('mixSave');await submit('Offline')
 assert.equal((await state())[1][0].build,'1.gt.carbon.blade.ink')
}
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
