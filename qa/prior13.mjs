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
await shot('before',true);console.log(await get('main').innerText());assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server.close()}


