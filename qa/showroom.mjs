import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const base='http://127.0.0.1:14716',errors=[]
const server=await preview({preview:{host:'127.0.0.1',port:14716,strictPort:true}})
let browser
try{
 browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?chromium.executablePath():process.env.LOCALAPPDATA+'/ms-playwright/chromium-1248/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader']})
 const make=async()=>{
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 return p
 }
 const p=await make(),btn=a=>p.locator('[data-do="'+a+'"]'),click=a=>btn(a).click()
 const nav=async i=>{await p.locator('nav a').nth(i).click();await p.waitForLoadState('networkidle')}
 const shot=async(name,width=1440)=>{
 await p.setViewportSize({width,height:width===1440?900:844})
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(350)
 await p.screenshot({path:'qa/round3/'+name+'.png',fullPage:true})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name)
 if(['desktop','mobile','front','rear','tablet','small','custom','arabic'].includes(name)){
 const clear=await p.evaluate(()=>{
 const c=document.querySelector('canvas'),b=document.createElement('canvas')
 b.width=c.width;b.height=c.height
 const ctx=b.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0)
 return [[0,0,b.width,1],[0,b.height-1,b.width,1],[0,0,1,b.height],[b.width-1,0,1,b.height]].every(dim=>!ctx.getImageData(...dim).data.some((byte,i)=>i%4===3&&byte>220))
 })
 assert(clear,name+' clipped')
 }
 console.log(name)
 }
 const submit=async name=>{await p.locator('dialog input').fill(name);await p.locator('dialog .primary').click()}
 await p.goto(base+'/?c=1.gt.rosso.aero.ink');await p.locator('canvas').waitFor()
 await click('model1');assert.equal(new URL(p.url()).searchParams.get('view'),'980')
 await shot('desktop');await shot('mobile',390);await shot('tablet',768)
 await click('lang');await shot('arabic',390);await shot('small',360);await click('lang')
 await click('angle0');await shot('front');await click('angle2');await shot('rear',768)
 await click('angle1');await click('model0');assert.equal(new URL(p.url()).searchParams.get('view'),'1571')
 await click('model1');await click('go2');await click('step4');await click('pick0');await click('step0');await click('pick1');await click('confirm')
 await click('undo');assert.match(await p.locator('.price').innerText(),/70,400/)
 await click('redo');await click('step1');await click('pick2');await click('step2');await click('pick1')
 await shot('custom');await click('step3');await click('pick1');await shot('cabin')
 await click('step4');assert.match(await p.locator('.price').innerText(),/85,450/)
 await click('go4');const shared=p.url()
 assert.equal(new URL(shared).searchParams.get('c'),'2.xr.ember.ridge.pine.trail')
 await nav(0);await click('model0');await click('model1')
 assert.equal(new URL(p.url()).searchParams.get('c'),'2.xr.ember.ridge.pine.trail')
 await nav(4);await click('g-new');await submit('Highland XR')
 await nav(0);await click('model0');await nav(4);await click('g-new');await submit('Corsa GT')
 await click('g-copy-1');await submit('Weekend')
 await click('g-edit-0');await click('step1');await click('pick1');await click('g-update');await submit('Glacier XR')
 await p.reload();await p.locator('canvas').first().waitFor()
 const list=p.locator('.garageLine')
 assert.equal(await list.count(),3);assert.match(await list.nth(2).innerText(),/85,450/)
 await click('g-pick-1');await click('g-pick-2')
 await shot('feature');await shot('feature-mobile',390);await click('lang');await shot('garage-ar',360);await click('lang')
 await click('g-compare');assert.equal(await btn('mode').count(),0)
 await shot('result');await shot('mixed',360)
 await p.reload();await p.locator('.pair canvas').first().waitFor()
 assert.equal(await btn('mode').count(),0)
 await nav(5);await click('g-restore-0');assert.match(await p.locator('.price').innerText(),/85,150/)
 await nav(5);await click('g-rename-0');await submit('Corsa GT');await p.locator('dialog p').filter({hasText:'unique'}).waitFor();await click('cancel')
 const d=p.waitForEvent('download');await click('g-export-0');await (await d).saveAs('qa/round3/build.json')
 const data=readFileSync('qa/round3/build.json')
 await click('g-delete-0');await click('g-erase-0');assert.equal(await list.count(),2)
 const upload=async buffer=>{const picker=p.waitForEvent('filechooser');await click('g-import');await (await picker).setFiles({name:'build.json',mimeType:'application/json',buffer})}
 await upload(Buffer.from('bad'));await p.locator('.notice').filter({hasText:'Invalid'}).waitFor()
 await upload(data);await submit('Restored');await p.reload();await list.first().waitFor();assert.equal(await list.count(),3)
 const q=await make()
 await q.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await q.goto(shared+'&price=1');await q.reload();await q.locator('#stage svg').waitFor();assert.match(await q.locator('.price').innerText(),/85,450/)
 await q.screenshot({path:'qa/round3/fallback.png'})
 await q.evaluate(()=>localStorage.removeItem('veloce-garage-v1'))
 await q.evaluate(()=>localStorage.setItem('veloce-1',JSON.stringify(['1.gt.rosso.aero.ink','1.rs.ice.blade.fire.sport'])))
 await q.goto(base+'/garage');await q.locator('.garageLine').first().waitFor();assert.equal(await q.locator('.garageLine').count(),2)
 await q.reload();assert.equal(await q.locator('.garageLine').count(),2)
 await q.evaluate(()=>localStorage.setItem('veloce-garage-v1','broken'));await q.reload();await q.locator('[role=alert]').waitFor()
 assert.equal(await q.evaluate(()=>localStorage.getItem('veloce-garage-v1')),'broken')
 assert.deepEqual(errors,[]);console.log('SHOWROOM OK')
}finally{await browser?.close();await server.close()}
