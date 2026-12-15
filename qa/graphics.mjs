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
 const cam=async a=>{await get('[data-camera="'+a+'"]').click();if(a!=='exit')await get('.imageFrame canvas').waitFor()}
 const shot=async(name,width=1440)=>{
 await p.setViewportSize({width,height:width===1440?900:844})
 await p.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});await p.waitForTimeout(240)
 await p.screenshot({path:'qa/round7/'+name+'.png'})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name)
 if(await get('.artHeader').count()&&width<=768&&!name.includes('fallback')){
 const rect=await btn('next').boundingBox();assert(rect.y+rect.height<=845,name+' primary cropped')
 }
 console.log(name)
 }
 const build=()=>new URL(p.url()).searchParams.get('c')
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const download=async (name,trigger)=>{
 const wait=p.waitForEvent('download');await trigger()
 const path='qa/round7/'+name;await (await wait).saveAs(path);return readFileSync(path)
 }
 await p.goto(base+'/configure?c=1.gt.rosso.aero.ink')
 await get('#stage canvas').waitFor()
 await click('step5');assert(await btn('ink1').isDisabled())
 const original=await p.screenshot({clip:{x:20,y:280,width:925,height:420}})
 await btn('pattern0').press('Enter')
 const designed=await p.screenshot({clip:{x:20,y:280,width:925,height:420}})
 assert(!await sameFrame(p,'design distinct',original,designed))
 await click('original')
 assert(await sameFrame(p,'original',original,await p.screenshot({clip:{x:20,y:280,width:925,height:420}})),'before restores the plain material')
 await click('finished')
 assert(await sameFrame(p,'designed',designed,await p.screenshot({clip:{x:20,y:280,width:925,height:420}})),'after restores the design')
 await shot('desktop');await shot('mobile',390);await shot('tablet',768);await shot('small',360)
 await btn('fold').tap();assert.equal(await get('.patterns').count(),0);await shot('folded',360)
 await btn('fold').tap();await btn('pattern1').tap();await btn('ink4').tap()
 assert.equal(build(),'1.gt.rosso.aero.ink.art-1-4')
 await click('clearArt');assert.equal(build(),'1.gt.rosso.aero.ink')
 await click('undo');await click('redo');await click('undo')
 await click('original');await shot('before');assert.match(build(),/art-1-4/)
 await click('finished');await click('angle1');await shot('feature')
 await get('#stage').press('ArrowLeft');await click('night');await shot('feature-mobile',390)
 await click('night');await click('angle2');await shot('rear-en');await click('angle0');await shot('front-en')
 await click('angle1');await click('next');await click('share')
 const url=await get('dialog input').inputValue()
 await click('cancel');await p.goto(url);await get('#stage canvas').waitFor()
 assert.match(await get('aside').innerText(),/Prism/);assert.match(await get('.price').innerText(),/82,000/)
 await download('card.png',()=>click('export'))
 await click('g-new');await submit('Riviera');await get('.garageLine canvas').first().waitFor()
 const json=await download('graphic.json',()=>click('g-export-0'))
 assert.match(JSON.parse(json).build,/art-1-4/)
 const chooser=p.waitForEvent('filechooser');await click('g-import')
 await (await chooser).setFiles({name:'test.json',mimeType:'application/json',buffer:json});await submit('Replay')
 await click('g-edit-0');await click('step5');assert.equal(await btn('ink4').getAttribute('aria-pressed'),'true')
 await p.goto(base+'/garage');await get('.garageLine canvas').first().waitFor()
 await shot('garage');await click('g-photo-0');await get('.imageFrame canvas').waitFor()
 await cam('scene1');await cam('angle1');await cam('sheet');await shot('result')
 const board=await download('board.png',()=>cam('download'))
 assert.equal(board.readUInt32BE(16),2400);await cam('back');await cam('exit')
 await p.goto(base+'/configure?c=2.xr.fjord.ridge.slate.trail&lang=ar')
 await get('#stage canvas').waitFor();await click('step5');await click('pattern2');await click('ink3')
 await shot('arabic');await shot('mobile-ar',390);await shot('tablet-ar',768);await shot('small-ar',360)
 await click('angle0');await shot('front-ar');await click('angle2');await shot('rear-ar')
 await click('angle1');await click('night');await shot('night-ar',390)
 await click('original');await click('finished');await click('g-new');await submit('مسار')
 await click('g-photo-0');await get('.imageFrame canvas').waitFor();await cam('angle1');await shot('photo-ar',390);await cam('exit')
 await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await p.goto(url);await get('#stage svg [data-graphic="1"]').waitFor()
 const svg=await download('light.svg',()=>click('export'));assert.match(String(svg),/data-graphic="1"/)
 await shot('fallback')
 await p.goto(base+'/configure?c=2.xr.fjord.ridge.slate.trail.art-2-3&lang=ar')
 await click('step5');await get('#stage svg [data-graphic="2"]').waitFor();await shot('fallback-ar',390)
 await p.goto(base+'/configure?c=1.gt.rosso.aero.ink.art-5-2')
 await get('.notice').waitFor()
 assert.deepEqual(errors,[]);console.log('GRAPHICS OK')
}finally{await browser?.close();await server.close()}
