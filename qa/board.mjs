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

 const shot=async(name,fullPage=false)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);await p.screenshot({path:'qa/round13/'+name+'.png',fullPage})}
 const submit=async name=>{await get('dialog input').fill(name);await get('dialog .primary').click()}
 const nav=async i=>{await get('nav a').nth(i).click();await p.waitForLoadState('networkidle')}
 await p.goto(base);await get('#stage canvas').waitFor()
 await click('go2');await click('step1');await click('pick2');await click('g-new');await submit('Atlantic GT')
 await nav(0);await click('model1');await click('go2');await click('step1');await click('pick1');await click('step2');await click('pick1')
 await click('g-new');await submit('Glacier X')
 await click('g-pick-1');await click('g-pick-0');await click('g-compare')
const edge=process.argv[2]==='edge'
 const key=()=>p.evaluate(()=>[localStorage['veloce-1'],localStorage['veloce-garage-v1']])
 const start=await key()
 const duo=a=>get('[data-duo="'+a+'"]'),tap=a=>duo(a).tap()
 const ready=()=>get('.duo [data-duo=download]:enabled').waitFor({timeout:25000})
 const canvas=get('.duoWindow canvas'),desc=()=>canvas.getAttribute('aria-label')
 const download=async name=>{
 await ready()
 const event=p.waitForEvent('download')
 await tap('download')
 const file=await event,path='qa/round13/'+name+'.png'
 await file.saveAs(path)
 const data=readFileSync(path)
 assert.equal(data.readUInt32BE(16),2560);assert.equal(data.readUInt32BE(20),1740)
 assert(await canvas.evaluate(async(c,url)=>{
 const img=new Image();img.src='data:image/png;base64,'+url;await img.decode()
 const dest=document.createElement('canvas');dest.width=img.width;dest.height=img.height
 dest.getContext('2d').drawImage(img,0,0)
 return c.toDataURL()===dest.toDataURL()
 },data.toString('base64')))
 return data
 }
 await p.setViewportSize({width:360,height:820})
 const measured=Date.now()
 await click('board');await ready()
 console.log('360 open through ready ms',Date.now()-measured)
 assert(!/Atlantic GT|Glacier X/.test(await desc()))
 await tap('names');await tap('language');await tap('prices')
 await ready();assert.match(await desc(),/Atlantic GT/);assert.doesNotMatch(await desc(),/\$/)
 const fits=()=>canvas.evaluate(c=>{const box=c.getBoundingClientRect(),wrap=c.parentElement.getBoundingClientRect();return Math.abs(box.width-wrap.width)<1&&box.bottom<=document.querySelector('.duoZoom').getBoundingClientRect().top&&document.querySelector('.duo').scrollWidth<=innerWidth})
 assert(await fits())
 await shot(edge?'fixed':'after')
 await tap('z2');assert(await canvas.evaluate(c=>Math.abs(c.getBoundingClientRect().right-c.parentElement.getBoundingClientRect().right)<1));await tap('z0')
 await tap('exit');await p.reload();await click('board');await ready()
 assert(!/Atlantic GT/.test(await desc()))
 await p.goBack();await get('.duo').waitFor({state:'detached'})
 await p.goForward();await click('board');await ready()
 const original=await download(edge?'sample':'board-en')
 await get('.duo').evaluate(el=>{for(const id of ['v0','l2','v4','l1','v3','v1','l0'])el.querySelector('[data-duo="'+id+'"]').click()})
 const again=await download(edge?'again-edge':'again')
 assert(original.equals(again))
 await tap('exit')
 assert.deepEqual(await key(),start)
 console.log('edge OK')
if(!edge){
 const {writeFileSync}=await import('node:fs')
 const check=async name=>{
 const data=await download(name)
 const thumb=await p.evaluate(async encoded=>{
 const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode()
 const preview=document.createElement('canvas');preview.width=1024;preview.height=696
 const ctx=preview.getContext('2d');ctx.drawImage(img,0,0,1024,696)
 return preview.toDataURL().split(',')[1]
 },data.toString('base64'))
 writeFileSync('qa/round13/'+name+'-check.png',Buffer.from(thumb,'base64'))
 }
 const crops=()=>canvas.evaluate(c=>{
 const ctx=c.getContext('2d')
 return [60,1300].map(x=>{
 const p=ctx.getImageData(x,275,1200,675).data
 let h=0;for(let i=0;i<p.length;i+=41)h=Math.imul(h,31)+p[i]|0
 return h
 })
 })
 await click('board');await ready()
 const first=await crops()
 assert.match(await desc(),/A costs more by/)
 assert(await canvas.evaluate(c=>{
 const a=c.getContext('2d').getImageData(1261,275,38,675).data
 return a.every((s,i)=>s===[246,249,251,255][i%4])
 }))
 for(const prefix of ['','ar-']){
 if(prefix){await duo('language').press('Enter');await ready();await check('board-ar')}
 for(const [width,name] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[360,'small']]){
 await p.setViewportSize({width,height:width===1440?940:844})
 await get('.duo').evaluate(el=>el.scrollTop=0)
 await shot(prefix+name);assert(await fits())
 }
 }
 await tap('exit');await click('swap');await click('board');await ready()
 assert.match(await desc(),/B costs more by/)
 assert.deepEqual(await crops(),first.slice().reverse())
 await check('swapped')
 await tap('exit');await click('swap')
 assert.deepEqual(await key(),start)
 const cars=[{name:'A'.repeat(40),build:'1.gt.rosso.aero.ink.cab-0-1.art-0-0',shot:{angle:2,scene:1,light:2}},{name:'اسم خاص طويل '.repeat(3).trim(),build:'1.gt.rosso.aero.ink.lit-10-44.cab-2-4.art-2-4'}]
 await p.evaluate(cars=>{
 localStorage['veloce-1']=JSON.stringify(cars.map(x=>x.build))
 localStorage['veloce-garage-v1']=JSON.stringify({version:1,cars})
 },cars)
 await p.reload();const before=await key();await click('board');await ready()
 assert.match(await desc(),/Equal prices/);assert(!(await desc()).includes(cars[0].name))
 await tap('names');await tap('v4');await tap('l2');await ready()
 assert((await desc()).includes(cars[0].name));await check('tie')
 await tap('prices');await tap('language');await tap('v2');await tap('l1');await ready()
 assert.doesNotMatch(await desc(),/\$/);assert((await desc()).includes(cars[1].name));await check('named-private')
 await tap('exit');assert.deepEqual(await key(),before)
 await p.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:ctx.call(this,k,...args)}})
 await p.reload();await click('board');await ready()
 assert.equal(await duo('v1').count(),0)
 assert.equal(await duo('v2').getAttribute('aria-pressed'),'true')
 await check('two-d')
 await p.evaluate(()=>{CanvasRenderingContext2D.prototype.drawImage=function(){}})
 await tap('v0');await get('.duo [role=status]').filter({hasText:'Incomplete'}).waitFor()
 assert(await duo('download').isDisabled())
 await tap('exit')
 await p.evaluate(()=>localStorage['veloce-1']='[]');await p.reload();assert.equal(await btn('board').count(),0)
 console.log('matrix, privacy, order, same model, fallback, empty OK')
}
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
