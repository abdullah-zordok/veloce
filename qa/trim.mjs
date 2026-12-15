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
 await p.screenshot({path:'qa/round8/'+name+'.png'})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name)
 if(await get('.trimStudio').count()&&width<=768&&!name.includes('fallback')){
 const rect=await btn('next').boundingBox();assert(rect.y+rect.height<=845,name+' primary cropped')
 }
 console.log(name)
 }
 const build=()=>new URL(p.url()).searchParams.get('c')
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const download=async (name,trigger)=>{
 const wait=p.waitForEvent('download');await trigger()
 const path='qa/round8/'+name;await (await wait).saveAs(path);return readFileSync(path)
 }
 const code='1.gt.rosso.aero.ink.art-1-4'
 await p.goto(base+'/configure?c='+code)
 await get('#stage canvas').waitFor()
 const region=()=>p.screenshot({clip:{x:24,y:145,width:915,height:552}})
 const paint=await region()
 await click('step3');assert(await btn('lamps').isEnabled())
 await btn('fabric0').press('Enter');await click('angle4')
 await click('lamps');await click('glow0');const off=await region()
 await btn('glow4').tap();assert(!await sameFrame(p,'on/off',off,await region()))
 assert.equal(build(),'1.gt.rosso.aero.ink.lit-14-xx.cab-0-3.art-1-4')
 await click('autoScene');await click('materials')
 await click('factory');assert.equal(build(),code)
 await click('undo');await click('redo');await click('undo')
 await click('night')
 for(const lang of ['','ar-']){
 if(lang)await click('lang')
 for(const [name,w] of [['desktop',1440],['mobile',390],['tablet',768],['small',360]])await shot(lang+name,w)
 }
 await click('lang');await click('angle5');await click('night');await click('fabric1')
 await shot('feature');await shot('feature-mobile',390)
 await click('fabric2');await shot('diamond')
 await click('night');await shot('seat-night')
 await click('angle3');await shot('wide')
 await click('night');await click('angle1');await get('#stage').press('ArrowLeft')
 await p.goto(base+'/configure?view=980&c='+build());await get('#stage canvas').waitFor();assert(await sameFrame(p,'paint',paint,await region()))
 await click('step3');await click('angle5');await click('pick1');await click('save')
 await click('fabric0');await click('save');await click('go4');await click('go3');await click('angle5');await shot('compare')
 await click('mode');await shot('wipe',390)
 await p.goto(base+'/configure?c=1.gt.rosso.aero.fire.cab-1-3.art-1-4&view=seat');await get('#stage canvas').waitFor()
 await click('go4');await click('share');const url=await get('dialog input').inputValue();await click('cancel')
 await p.goto(url);await get('#stage canvas').waitFor();assert.match(await get('aside').innerText(),/Ember/);assert.match(await get('.price').innerText(),/84,400/)
 await click('g-new');await submit('Copper')
 const json=await download('finish.json',()=>click('g-export-0'));assert.match(JSON.parse(json).build,/cab-1-3/)
 const chooser=p.waitForEvent('filechooser');await click('g-import');await(await chooser).setFiles({name:'cab.json',mimeType:'application/json',buffer:json});await submit('Copper GT')
 await click('g-photo-0');await get('.imageFrame canvas').waitFor();await cam('angle7');await cam('save');await cam('sheet');await shot('result')
 await download('board.png',()=>cam('download'));await cam('back');await cam('exit')
 await p.reload();await click('g-photo-0');await get('.imageFrame canvas').waitFor()
 assert.equal(await get('[data-camera=angle7]').getAttribute('aria-pressed'),'true');await cam('exit')
 await click('g-edit-0');await click('step3');assert.equal(await btn('fabric1').getAttribute('aria-pressed'),'true')
 await get('nav a').first().click();await click('model1');await click('go2');await click('step3')
 await click('lang');await click('fabric2');await click('angle5');await click('night')
 await shot('arabic');await shot('x-mobile',360);await click('angle4');await shot('dash-ar',390)
 await click('night');await shot('day-ar');await click('angle5');await shot('seat-ar',768)
 await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}})
 await p.goto(url);await get('#stage svg pattern').waitFor({state:'attached'});await get('#stage svg rect[fill="url(#vcloth)"]').first().waitFor();await shot('fallback')
 await click('angle4');await shot('fallback-mobile',390)
 await p.goto(base+'/configure?c='+code+'.cab-9-9');await get('.notice').waitFor()
 assert.deepEqual(errors,[]);console.log('TRIM OK')
}finally{await browser?.close();await server.close()}
