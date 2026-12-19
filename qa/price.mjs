import {sameFrame} from './pixels.mjs'
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {decisionEdges} from './decision-edges.mjs'
import {checkDecision} from './decision.mjs'
import {mkdirSync} from 'node:fs'
const evidence=(process.env.VELOCE_QA_DIR||'qa/round15')+'/'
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
 const {readFileSync}=await import('node:fs')
 const btn=a=>get('[data-do="'+a+'"]'),click=a=>btn(a).click()

 const shot=async(name,fullPage=false)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);await p.screenshot({path:evidence+name+'.png',fullPage})}
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const nav=async i=>{await get('nav a').nth(i).click();await p.waitForLoadState('networkidle')}
 await p.goto(base);await get('#stage canvas').waitFor()
 await click('go2');await click('step1');await click('pick2');await click('step2');await click('pick1')
 await click('step3');await click('pick1');await click('step4');await click('pick0');await click('go4')
 const edge=process.argv[2]==='edge'
 const a=id=>get('[data-limit="'+id+'"]'),tap=id=>a(id).tap(),input=get('#limitInput')
 const code=()=>new URL(p.url()).searchParams.get('c')
 const state=()=>p.evaluate(()=>[localStorage['veloce-1'],localStorage['veloce-garage-v1']])
 const start=await state(),initial=code()
 const snap=async(name,width)=>{
 await p.setViewportSize({width,height:width===1440?940:844})
 await get('.budget').evaluate(el=>el.scrollTop=0);await p.waitForTimeout(200)
 await p.screenshot({path:evidence+name+'.png'})
 assert(await get('.budget').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await p.setViewportSize({width:360,height:844})
 await btn('budget').tap()
 assert(await a('apply').isDisabled())
 await input.fill('90,0');assert(await a('apply').isDisabled())
 await input.fill('٨٩٬٠٠٠');await tap('pin1');await tap('pin2')
 await tap('lang');await snap(edge?'fixed':'after',360)
 assert(await a('pin4').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.limitEnd').getBoundingClientRect().top))
 assert.equal(await input.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px')
 await input.fill('٨٧٠٠٠');assert(await a('apply').isDisabled())
 await tap('min');assert.equal(await input.inputValue(),'87100')
 await tap('before');await tap('after');await tap('cabin')
 assert.equal(code(),initial)
 await tap('exit');assert.equal(code(),initial)
 await click('budget');await input.fill('89000');await tap('pin1');await tap('pin2');await tap('apply')
 assert.equal(code(),'1.gt.ocean.blade.ink')
 assert.match(await get('.price').innerText(),/87,100/)
 await click('undo');assert.equal(code(),initial)
 await click('redo');const changed=p.url();await p.reload();assert.equal(p.url(),changed);assert.match(await get('.price').innerText(),/87,100/)
 await click('budget');await input.fill('0');await p.goBack()
 await get('.budget').waitFor({state:'detached'});await p.goForward();assert.equal(code(),'1.gt.ocean.blade.ink')
 assert.deepEqual(await state(),start)
 console.log('edge passed')
if(!edge){
 const extra='.lit-42-53.cab-1-3.art-1-0'
 const open=async(c,path='spec')=>{
 await p.goto(base+'/'+path+'?c='+c)
 await get('#stage canvas').waitFor()
 await btn('budget').press('Enter')
 }
 await open(initial)
 await input.fill('89,000');await a('pin1').press('Space');await tap('pin2')
 for(const prefix of ['','ar-']){
 if(prefix)await tap('lang')
 for(const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await snap(prefix+name,width)
 assert(await get('.costOptions').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 }
 await input.fill('٨٧٠٠٠');await snap('over',390)
 assert.match(await get('.costOptions').innerText(),/فك التثبيت/)
 await tap('exit')
 await open('1.rs.ocean.blade.fire.sport'+extra,'configure')
 assert(await a('pin4').isDisabled());await input.fill('99500');await tap('apply')
 assert.equal(code(),'1.rs.rosso.aero.ink.sport'+extra)
 await click('undo');assert.equal(code(),'1.rs.ocean.blade.fire.sport'+extra)
 await open('2.xr.ember.ridge.pine.trail'+extra)
 assert(await a('pin4').isDisabled())
 await input.fill('83,000');await get('.costStage canvas').waitFor()
 await p.waitForTimeout(220)
 const after=await get('.costStage canvas').screenshot()
 await tap('before');await p.waitForTimeout(160)
 assert(!after.equals(await get('.costStage canvas').screenshot()))
 await tap('after');await tap('apply')
 assert.equal(code(),'2.xr.ember.orbit.pine.trail'+extra)
 await click('share')
 const url=await get('dialog input').inputValue()
 await p.goto(url);assert.match(await get('.price').innerText(),/82,800/)
 await open('2.x.ember.ridge.pine.sky'+extra)
 await input.fill('0');await tap('min');assert.equal(await input.inputValue(),'68500')
 await tap('apply');assert.equal(code(),'2.x.fjord.orbit.slate'+extra)
 await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
 await p.goto(base+'/spec?c='+initial);await click('budget')
 await input.fill('89500');await get('.costStage svg').waitFor();await snap('fallback',390)
 await tap('apply');assert.equal(code(),'1.gt.ocean.blade.fire')
 assert.deepEqual(await state(),start)
 console.log('matrix, keyboard, trims, restore, share, fallback OK')
}
await checkDecision(browser,base,'price')
await decisionEdges(browser,base)
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
