import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {checkDecision} from './decision.mjs'
import {mkdirSync} from 'node:fs'
const evidence=(process.env.VELOCE_QA_DIR||'qa/round5')+'/'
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
 const shot=async(name,width,atEnd=false)=>{
 await p.setViewportSize({width,height:width===1440?900:844})
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200)
 await get('.trip').evaluate((el,end)=>el.scrollTop=end==='map'?el.querySelector('.landscape').offsetTop-8:end?el.scrollHeight:0,atEnd)
 await p.waitForTimeout(150)
 await p.screenshot({path:evidence+name+'.png'})
 assert(await p.evaluate(()=>{const c=document.querySelector('.landscape canvas');return Math.abs(c.width/Math.min(2,devicePixelRatio)-c.clientWidth)<2}),name+' canvas scale')
 assert(await p.evaluate(()=>[document.documentElement,document.querySelector('.trip')].every(el=>el.scrollWidth<=el.clientWidth+1)),name)
 console.log(name)
 }
 await p.goto(base+'/garage')
 await garage('range');await get('.trip').waitFor()
 assert.equal(await get('.carSelect option').count(),4)
 await shot('samples',390);await p.keyboard.press('Escape')
 const original={version:1,cars:[{name:'Sprint RS',build:'1.rs.rosso.blade.fire.sport',shot:{scene:2,light:1,angle:3}},{name:'Alpine X',build:'2.x.fjord.orbit.slate'},{name:'Glacier GT',build:'1.gt.ice.aero.ink'}]}
 await p.evaluate(data=>localStorage.setItem('veloce-garage-v1',JSON.stringify(data)),original)
 await p.reload();await get('.garageLine canvas').first().waitFor()
 await garage('pick-0');await garage('pick-1');await garage('range')
 await shot('desktop',1440);await shot('mobile',390);await shot('tablet',768);await shot('small',360)
 await get('[data-route=road1]').tap();assert.equal(await get('#r-distance').inputValue(),'610')
 await set('distance',1450);await set('start',68);await set('reserve',19)
 assert((await get('.stopList button').count())>=6)
 const before=await get('#scrub').inputValue()
 await get('#scrub').press('ArrowRight');assert.equal(Number(await get('#scrub').inputValue()),+before+1)
 await get('.stopList button').first().click();assert.match(await get('#level0').innerText(),/80/)
 await shot('feature',1440);await shot('feature-mobile',390,'map');await shot('stops',390,true)
 await action('save');await action('reset');await action('load')
 assert.equal(await get('#r-distance').inputValue(),'1450')
 await action('exit');await p.reload();await get('.garageLine canvas').first().waitFor();await garage('range')
 assert.equal(await get('#r-reserve').inputValue(),'19')
 await get('[data-car="0"]').selectOption('2')
 await action('road0');await set('distance',290);await set('reserve',20);await set('start',70)
 assert.match(await get('.metrics article').first().innerText(),/20%/)
 assert.equal(await get('.stopList button').count(),0)
 assert.match(await get('.firstLeg').first().innerText(),/290/);await shot('boundary',1440)
 await set('start',22);assert.match(await get('.difference').innerText(),/reaches only/)
 await shot('insufficient',390,true)
 await action('swap');await action('road2');await set('start',88)
 await get('details summary').click();await shot('result',1440,true)
 await action('exit');await get('[data-do=lang]').click();await garage('range')
 await shot('arabic',1440);await shot('mobile-ar',390);await shot('tablet-ar',768);await shot('small-ar',360)
 await action('road2');await shot('result-ar',390,'map');await shot('stops-ar',360,true)
 await action('erase');assert.equal(await p.evaluate(()=>localStorage.getItem('veloce-route-1')),null)
 await action('edit0');await get('[data-do=g-update]').waitFor()
 assert.equal(new URL(p.url()).pathname,'/configure')
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('veloce-garage-v1'))),original)
 const q=await create()
 await q.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await q.goto(base+'/garage');await q.evaluate(()=>localStorage.setItem('veloce-route-1','broken'))
 await q.locator('[data-do=g-range]').click();await q.locator('.metrics svg').first().waitFor()
 assert.match(await q.locator('.routeMessage').innerText(),/Unreadable/)
 await q.screenshot({path:evidence+'fallback.png'})
 await q.keyboard.press('Escape')
 await q.evaluate(()=>localStorage.setItem('veloce-route-1',JSON.stringify({version:1,pair:['demo2','g:Removed'],settings:{route:2,distance:430,start:60,reserve:12}})))
 await q.locator('[data-do=g-range]').click();assert.match(await q.locator('.routeMessage').innerText(),/missing/)
 await checkDecision(browser,base,'trip')
assert.deepEqual(errors,[]);console.log('TRIP OK')
}finally{await browser?.close();await server.close()}
