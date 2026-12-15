import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const base='http://127.0.0.1:14716',errors=[]
const server=await preview({preview:{host:'127.0.0.1',port:14716,strictPort:true}})
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?chromium.executablePath():process.env.LOCALAPPDATA+'/ms-playwright/chromium-1248/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const click=a=>p.locator('[data-do="'+a+'"]').click()
 const cam=a=>p.locator('[data-camera="'+a+'"]')
 const set=async a=>{await cam(a).click();await p.locator('.imageFrame canvas').waitFor()}
 const shot=async(name,width)=>{
 await p.setViewportSize({width,height:width===1440?900:844})
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200)
 await p.screenshot({path:'qa/round4/'+name+'.png'})
 assert(await p.evaluate(()=>[document.documentElement,document.querySelector('.shoot')].every(el=>!el||el.scrollWidth<=el.clientWidth+1)),name)
 if(['mobile','feature-mobile','small-ar','mobile-ar','interior','tablet-ar'].includes(name)){
 const rect=await cam('sheet').boundingBox();assert(rect.y>=0&&rect.y+rect.height<=845,name+' actions cropped')
 }
 console.log(name)
 }
 const download=async name=>{
 const d=p.waitForEvent('download');await cam('download').click();const file=await d
 assert.match(file.suggestedFilename(),/-studio.png$/)
 await file.saveAs('qa/round4/'+name+'.png')
 const data=readFileSync('qa/round4/'+name+'.png')
 assert.equal(data.readUInt32BE(16),2400);assert.equal(data.readUInt32BE(20),1960)
 assert(await p.locator('.imageFrame canvas').evaluate(el=>{
 const ctx=el.getContext('2d')
 const parts=[54,824,1594].map(x=>{
 const data=ctx.getImageData(x+80,1510,590,300).data
 return data.reduce((s,n)=>s+n,0)
 })
 return new Set(parts).size===3
 }))
 }
 const open=async i=>{await click('g-photo-'+i);await p.locator('.imageFrame canvas').waitFor()}
 const close=async()=>{await cam('exit').click();await p.locator('.shoot').waitFor({state:'detached'})}
 await p.goto(base+'/garage')
 await p.evaluate(()=>localStorage.setItem('veloce-garage-v1',JSON.stringify({version:1,cars:[{name:'Corsa GT',build:'1.gt.rosso.blade.fire'},{name:'Highland XR',build:'2.xr.ember.ridge.pine.trail'}]})))
 await p.reload();await p.locator('.garageLine canvas').first().waitFor()
 await open(0);await shot('desktop',1440);await shot('mobile',390)
 const center=()=>p.locator('.imageFrame canvas').evaluate(el=>el.getContext('2d').getImageData(700,410,210,110).data.reduce((sum,v)=>sum+v,0))
 const day=await center();await set('light1');assert.notEqual(await center(),day)
 await set('scene1');await set('angle3');await shot('feature',1440)
 await cam('save').click()
 await set('clean');await shot('clean',1440);await p.keyboard.press('Escape');await cam('sheet').waitFor()
 await set('sheet');await shot('board',1440);await download('result');await set('back');await close()
 await p.reload();await p.locator('.garageLine canvas').first().waitFor();await open(0)
 for(const a of ['scene1','light1','angle3'])assert.equal(await cam(a).getAttribute('aria-pressed'),'true')
 await set('angle2');await set('reset');await close()
 await click('g-copy-0');await p.locator('dialog form .primary').click()
 await open(0);assert.equal(await cam('angle3').getAttribute('aria-pressed'),'true')
 await set('angle0');await cam('save').click();await close()
 await open(1);assert.equal(await cam('angle3').getAttribute('aria-pressed'),'true');await close()
 const d=p.waitForEvent('download');await click('g-export-1')
 const file=await d;const data=readFileSync(await file.path())
 assert.deepEqual(JSON.parse(data).shot,{angle:3,scene:1,light:1})
 const picker=p.waitForEvent('filechooser');await click('g-import');await (await picker).setFiles({name:'image.json',mimeType:'application/json',buffer:data})
 await p.locator('dialog input').fill('Import');await p.locator('dialog form .primary').click()
 await open(0);assert.equal(await cam('scene1').getAttribute('aria-pressed'),'true');await close()
 await open(3);await set('scene2');await set('light2');await set('angle1');await shot('feature-mobile',390)
 await set('angle5');await shot('interior',768);await set('angle4');await shot('small',360)
 await set('angle1');await set('scene0');await set('light0');await cam('save').click();await close()
 await click('lang');await open(3)
 await shot('arabic',1440);await shot('tablet-ar',768);await shot('mobile-ar',390);await shot('small-ar',360)
 await set('sheet');await download('xr-ar');await set('back');await close()
 await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await p.reload();await p.locator('.garageLine svg').first().waitFor();await open(3)
 await p.locator('.under').filter({hasText:'WebGL'}).waitFor()
 await shot('fallback',390);await set('sheet');await download('illustrated');await set('back');await close()
 assert.deepEqual(errors,[]);console.log('PHOTOS OK')
}finally{await browser?.close();await server.close()}
