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
console.log(await get('.inventory').innerText());await shot('before',1440);assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
