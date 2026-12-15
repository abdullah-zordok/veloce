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
 const click=a=>get('[data-do="'+a+'"]').click(),item=a=>get('[data-pack="'+a+'"]'),act=a=>item(a).click()
 const shot=async(name,width)=>{
 await p.setViewportSize({width,height:width===1440?900:844})
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(240)
 await p.screenshot({path:'qa/round14/'+name+'.png'})
 assert(await p.evaluate(()=>[document.documentElement,document.querySelector('.cargo')].every(el=>!el||el.scrollWidth<=el.clientWidth+1)),name)
 console.log(name)
 }
 await p.goto(base);await get('#stage canvas').waitFor()
 await get('nav a').nth(5).click();await click('g-cargo')
 await act('use1');await act('auto')
 assert.equal(await get('.bay .bag').count(),4)
 const edge=process.argv[2]==='edge'
 const tap=a=>item(a).tap()
 await p.setViewportSize({width:360,height:844})
 const state=()=>p.evaluate(()=>JSON.parse(localStorage['veloce-cargo-1']))
 await tap('save');const original=await state()
 await tap('best');await item('apply').waitFor()
 await tap('language');await shot(edge?'fixed':'after',360)
 assert(await get('.packViews').evaluate(el=>el.getBoundingClientRect().top>=0&&el.getBoundingClientRect().bottom<=innerHeight))
 assert(await item('apply').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
 await tap('apply');await tap('save')
 const next=await state()
 assert.equal(next.layouts[0].filter(Boolean).length,5);assert.deepEqual(next.layouts[1],original.layouts[1])
 await tap('undoPack');await tap('save');assert.deepEqual(await state(),original)
 await tap('best');await item('apply').waitFor();await tap('model1')
 assert.equal(await item('apply').count(),0);await tap('model0')
 await tap('best');await item('apply').waitFor();await tap('use1');assert.equal(await item('apply').count(),0)
 await tap('restore');await tap('pick0');await tap('best');await item('apply').waitFor();await tap('pin')
 assert.equal(await item('apply').count(),0)
 assert(await item('rotate').isDisabled())
 await tap('auto');await tap('save');assert.deepEqual((await state()).layouts[0][0],original.layouts[0][0])
 await tap('close');await p.reload();await click('g-cargo')
 await tap('best');await item('apply').waitFor()
 await p.goBack();await get('.cargo').waitFor({state:'detached'})
 await p.goForward();await click('g-cargo')
 assert.equal(await get('.bay .bag').count(),4)
 console.log('touch edge passed')
 if(!edge){
 await item('best').press('Enter');await item('apply').waitFor()
 for(const prefix of ['','ar-']){
 if(prefix)await tap('language')
 for(const [width,n] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await shot(prefix+n,width)
 assert.deepEqual(await get('.packViews .bay').evaluateAll(els=>els.map(e=>e.children.length)),[4,5])
 assert.equal(await get('.packViews .relocated').count(),3)
 }
 }
 await tap('dismiss');await tap('pick0');await tap('pin')
 await tap('best');await item('apply').waitFor()
 assert.equal(await get('.packViews .pinned').count(),2)
 await item('apply').press('Enter');await tap('save')
 assert.deepEqual((await state()).layouts[0][0],original.layouts[0][0])
 await tap('undoPack');await tap('save');assert.deepEqual(await state(),original)
 await tap('best');await item('apply').waitFor();await tap('pin')
 assert.equal(await item('apply').count(),0)
 await tap('model1');await tap('best');await get('.planPack').waitFor()
 assert.equal(await item('apply').count(),0)
 await tap('dismiss');await tap('model0')
 await get('.cargo').evaluate(el=>{el.querySelector('[data-pack=best]').click();el.querySelector('[data-pack=model1]').click()})
 await p.waitForTimeout(300);assert.equal(await item('apply').count(),0)
 await tap('close')
 await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
 await p.reload();await click('g-cargo');await tap('best');await item('apply').waitFor()
 await shot('fallback',390);await tap('apply');await tap('save')
 assert.deepEqual(await state(),next)
 console.log('pinned, stale, keyboard, legacy and fallback OK')
 }
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
