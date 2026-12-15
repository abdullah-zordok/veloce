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
 const garage=a=>get('[data-do="g-'+a+'"]').click()
 const action=a=>get('[data-route="'+a+'"]').click()
 const set=(name,value)=>get('#r-'+name).fill(String(value))

 const control=a=>get('[data-route="'+a+'"]')
 const shot=async(name,at='.landscape')=>{
 await p.evaluate(()=>document.fonts.ready)
 await get('.trip').evaluate((el,s)=>el.scrollTop=el.querySelector(s).getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-10,at)
 await p.waitForTimeout(250)
 await p.screenshot({path:'qa/round11/'+name+'.png'})
 assert(await get('.trip').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await p.goto(base);await get('#stage canvas').waitFor()
 await get('nav a').nth(5).click();await garage('range')
const first=get('.stopList button').first()
 console.log(await get('.stopList').innerText());await first.click();console.log(await get('#scrub').inputValue())
 await shot('before','.metrics')
 assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}
