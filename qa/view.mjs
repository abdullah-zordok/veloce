// Optional interactive preview on Windows hosts that reserve port 4716.
import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
const base='http://127.0.0.1:4716'
const browser=await chromium.launch({headless:false,executablePath:existsSync(chromium.executablePath())?chromium.executablePath():process.env.LOCALAPPDATA+'/ms-playwright/chromium-1248/chrome-win64/chrome.exe'})
const context=await browser.newContext({viewport:null})
await context.route(base+'/**',route=>{
 const path=new URL(route.request().url()).pathname
 return route.fulfill({path:path.startsWith('/assets/')?'dist'+path:'dist/index.html'})
})
context.on('page',p=>p.on('close',()=>{if(!context.pages().length)browser.close()}))
const p=await context.newPage()
await p.goto(base)
