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
 await p.screenshot({path:'qa/round9/'+name+'.png'})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name)
 if(await get('.lightStudio').count()&&width<=768&&!name.includes('fallback')){
 const rect=await btn('go4').boundingBox();if(rect.y+rect.height>845)failures.push(name+' primary at '+(rect.y+rect.height))
 }
 console.log(name)
 }
 const build=()=>new URL(p.url()).searchParams.get('c')
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const download=async (name,trigger)=>{
 const wait=p.waitForEvent('download');await trigger()
 const path='qa/round9/'+name;await (await wait).saveAs(path);return readFileSync(path)
 }
 const code='1.gt.rosso.aero.ink.cab-2-3.art-1-4'
 await p.goto(base+'/configure?c='+code);await get('#stage canvas').waitFor()
 await click('step3');await click('lamps')
 const clip=async()=>{
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300)
 return get('#stage canvas').screenshot()
 }
 const failures=[]
 const checkFrame=async(name,reference)=>{
 const output=await clip()
 if(await sameFrame(p,name,reference,output))return
 const {writeFileSync}=await import('node:fs')
 writeFileSync('qa/round9/'+name+'-initial.png',reference)
 writeFileSync('qa/round9/'+name+'-restored.png',output)
 failures.push(name)
 }
 await btn('tone5').press('Enter');await click('glow2')
 const day=await clip()
 await click('period1');await btn('tone1').tap();await btn('glow4').tap()
 const night=await clip()
 assert(!await sameFrame(p,'two periods',day,night));assert.equal(build(),code.replace('.cab','.lit-52-14.cab'))
 await click('glow0');assert(!await sameFrame(p,'off',night,await clip()))
 await click('undo');assert.match(build(),/lit-52-14/);await checkFrame('night',night)
 await click('cloneScene');assert.match(build(),/lit-14-14/);assert(await btn('cloneScene').isDisabled())
 await click('undo');await click('period0');assert.match(build(),/lit-52-14/);await checkFrame('day',day)
 await click('autoScene');assert.match(build(),/lit-xx-14/)
 await click('undo');await click('redo');await click('undo');await click('period1')
 for(const lang of ['','ar-']){
 if(lang)await click('lang')
 for(const [name,w] of [['desktop',1440],['mobile',390],['tablet',768],['small',360]])await shot(lang+name,w)
 }
 await click('lang');await click('twin')
 const slider=get('.divider input')
 await slider.press('ArrowRight');assert.equal(await slider.inputValue(),'51')
 await shot('feature');await shot('feature-mobile',390)
 const rect=await slider.boundingBox(),touch=await p.context().newCDPSession(p)
 for(const [type,f] of [['touchStart',.51],['touchMove',.75],['touchEnd',0]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:f?[{x:rect.x+rect.width*f,y:rect.y+rect.height*.62}]:[]})
 await p.waitForFunction(()=>Number(document.querySelector('.divider input').value)>55);assert.equal(await slider.inputValue(),'75','touch reveal')
 await click('angle5');await slider.fill('39');await shot('seat',1440)
 await click('lang');await click('angle3');await shot('arabic');await shot('compare-ar',360)
 await click('lang');await click('twin');await click('angle4')
 await click('go4');await click('share');const url=await get('dialog input').inputValue();await click('cancel')
 await p.goto(url);await get('#stage canvas').waitFor()
 assert.match(await get('aside').innerText(),/Reef/);assert.match(await get('.price').innerText(),/82,000/)
 await click('g-new');await submit('Estuary')
 const json=await download('scenes.json',()=>click('g-export-0'));assert.match(JSON.parse(json).build,/lit-52-14/)
 const chooser=p.waitForEvent('filechooser');await click('g-import')
 await(await chooser).setFiles({name:'lights.json',mimeType:'application/json',buffer:json});await submit('Estuary GT')
 await shot('garage');await click('g-lamps-0');assert.equal(await btn('tone1').getAttribute('aria-pressed'),'true')
 await click('tone3');await click('g-update');await submit('Blue GT')
 await p.reload();await click('g-lamps-0');assert.equal(await btn('tone3').getAttribute('aria-pressed'),'true')
 await click('period0');assert.equal(await btn('tone5').getAttribute('aria-pressed'),'true')
 await get('nav a').nth(5).click();await click('g-photo-0');await get('.imageFrame canvas').waitFor()
 await cam('angle6');await cam('light2');await shot('photo');await cam('sheet');await shot('result')
 await download('board.png',()=>cam('download'));await cam('back');await cam('exit')
 await p.goto(base+'/configure?c=2.x.fjord.orbit.slate&lang=ar')
 await get('#stage canvas').waitFor();await click('step3');await click('lamps')
 await click('tone4');await click('glow4');await click('period1');await click('tone2');await click('angle5')
 await shot('crossover-ar',390);await shot('crossover',1440)
 await click('materials');await click('fabric0');assert.match(build(),/lit-44-22.cab-0-3/)
 await click('lamps');await click('autoScene');await click('period0');await click('autoScene')
 assert.equal(build(),'2.x.fjord.orbit.slate.cab-0-3')
 await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await p.goto(url.replace('/spec','/configure'));await click('step3');await click('lamps');await click('twin')
 await get('.exposure.moon svg').waitFor();assert.equal(await get('.exposure svg').count(),2)
 await shot('fallback',390)
 await click('twin');await click('go4')
 const svg=await download('light.svg',()=>click('export'));assert.match(String(svg),/#1cf9db/)
 await p.goto(base+'/configure?c=1.gt.rosso.aero.ink.lit-00-90');await get('.notice').waitFor()
 assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);console.log('AMBIENT OK')
}finally{await browser?.close();await server.close()}
