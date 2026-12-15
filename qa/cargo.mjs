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
 await p.screenshot({path:'qa/round6/'+name+'.png'})
 assert(await p.evaluate(()=>[document.documentElement,document.querySelector('.cargo')].every(el=>!el||el.scrollWidth<=el.clientWidth+1)),name)
 console.log(name)
 }
 await p.goto(base);await get('#stage canvas').waitFor()
 assert.equal(await get('link[rel=icon]').getAttribute('href'),'/brand/favicon.svg')
 assert.equal(await p.getByRole('link',{name:'VÉLOCE',exact:true}).count(),1)
 for(const lang of ['en','ar']){
 if(lang==='ar')await click('lang')
 for(const w of [1440,768,390,360]){
 await shot(lang==='en'&&w===1440?'desktop':lang==='en'&&w===390?'mobile':'logo-'+lang+w,w)
 assert(await get('.logo img').evaluate(img=>img.complete&&img.naturalWidth>0&&img.clientWidth>=24&&getComputedStyle(img).transform==='none'))
 }
 await click('model1');await click('night')
 await shot('dark-'+lang,1440);await shot('dark-phone-'+lang,360)
 assert.match(await get('.logo img').getAttribute('src'),/inverse/)
 await click('night');await click('model0')
 }
 await p.goto(base+'/garage')
 await click('g-cargo')
 const pos=()=>item('bag0').getAttribute('style')
 const before=await pos()
 await act('Right');assert.equal(await pos(),before)
 await act('rotate');assert.match(await get('.cargo [role=status]').innerText(),/Blocked/)
 await act('pick2');await act('place');await act('pick0');await item('rotate').tap()
 assert.notEqual(await pos(),before)
 await p.keyboard.press('r');assert.equal(await pos(),before)
 await item('bag0').press('ArrowDown');assert.notEqual(await pos(),before)
 const box=await item('bag0').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-box.width/6,{steps:5});await p.mouse.up()
 assert.equal(await pos(),before)
 const touch=await p.context().newCDPSession(p)
 for(const [type,offset] of [['touchStart',0],['touchMove',1],['touchEnd',2]])await touch.send('Input.dispatchTouchEvent',{type,touchPoints:offset===2?[]:[{x,y:y+offset*box.width/6}]})
 assert.notEqual(await pos(),before)
 await act('save');await act('reset');await act('restore');assert.equal(await item('bag2').count(),0)
 await p.keyboard.press('Escape');await p.reload();await click('g-cargo');assert.equal(await item('bag2').count(),0)
 await act('clear');assert.equal(await p.evaluate(()=>localStorage.getItem('veloce-cargo-1')),null)
 for(let i=0;i<6;i++)await act('use'+i)
 assert.equal(await get('.bag').count(),0);await act('use0');await act('auto')
 await act('reset');await act('pick0')
 for(const lang of ['en','ar']){
 if(lang==='ar'){await act('close');await click('lang');await click('g-cargo')}
 for(const w of [1440,768,390,360]){
 await p.setViewportSize({width:w,height:844});await act('model1');await act('model0')
 await shot(w===1440?(lang==='en'?'feature':'arabic'):w===390&&lang==='en'?'feature-mobile':'layout-'+lang+w,w)
 }
 await act('compare')
 assert.deepEqual(await get('.bay').evaluateAll(els=>els.map(e=>e.children.length)),[4,6])
 await shot('result-'+lang,390)
 assert(await p.evaluate(()=>[...document.querySelectorAll('.bay')].every(b=>b.parentElement.clientHeight-b.clientHeight>=25)))
 assert.equal(await get('.scale bdi').first().evaluate(el=>getComputedStyle(el).direction),'ltr')
 await shot(lang==='en'?'result':'comparison-ar',1440)
 await act('model1');await shot('crossover-'+lang,1440)
 }
 await act('close')
 await p.evaluate(()=>localStorage.setItem('veloce-cargo-1','bad'))
 await click('g-cargo');assert.match(await get('.cargo [role=status]').innerText(),/غير صالح/)
 await act('close')
 await p.evaluate(()=>{Storage.prototype.setItem=function(){throw Error('quota')}})
 await click('g-cargo');await act('save');assert.match(await get('.cargo [role=status]').innerText(),/غير متاح/)
 await act('close')
 assert.deepEqual(errors,[]);console.log('CARGO OK')
}finally{await browser?.close();await server.close()}
