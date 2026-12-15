import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const server=await preview({preview:{port:14716,strictPort:true,host:'127.0.0.1'}})
const base='http://127.0.0.1:14716',errors=[]
let browser
try{
browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?chromium.executablePath():process.env.LOCALAPPDATA+'/ms-playwright/chromium-1248/chrome-win64/chrome.exe',args:['--enable-unsafe-swiftshader']})
const watch=async p=>{p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});p.setDefaultTimeout(7000)}
const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});await watch(p)
await p.addInitScript(()=>{window.stats={cls:0};new PerformanceObserver(l=>{for(let x of l.getEntries())if(!x.hadRecentInput)stats.cls+=x.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>stats.lcp=l.getEntries().at(-1).startTime).observe({type:'largest-contentful-paint',buffered:true})})
const click=a=>p.locator('[data-do="'+a+'"]').click()
const shot=async name=>{await p.screenshot({path:'qa/'+name+'.png',fullPage:true});console.log(name,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,!!document.querySelector('canvas'),window.stats]));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
await p.goto(base);await p.waitForTimeout(1300);await shot('home')
await p.locator('canvas').waitFor()
await click('go2');await p.goBack();assert.equal(new URL(p.url()).pathname,'/');await p.goForward();await click('angle0');await shot('front');await p.locator('#stage').press('ArrowRight');assert.equal(new URL(p.url()).searchParams.get('view'),'300');await click('angle1');await click('step1');await click('pick2');await shot('paint')
await click('pick0');assert.match(await p.locator('.price').innerText(),/82,000/)
await click('pick2');await click('step2');await click('pick1');await click('night');await shot('night')
await click('step3');await click('pick1');await shot('cabin');await click('angle4');await shot('detail');await click('angle3');await click('step4');await click('pick0');await click('save')
await click('step0');await click('pick1');await click('confirm');await click('undo')
assert.match(await p.locator('.price').innerText(),/91,600/)
await click('redo');await click('save');await click('go4');const download=p.waitForEvent('download');await click('export');await (await download).saveAs('qa/card.png');const png=readFileSync('qa/card.png');assert.equal(png.readUInt32BE(16),2400);assert.equal(png.readUInt32BE(20),1600);await click('share')
const url=await p.locator('input').inputValue()
await click('cancel')
const q=await browser.newPage({viewport:{width:390,height:844}});await watch(q)
await q.addInitScript(()=>{const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl2'?null:ctx.call(this,t,...args)}})
await q.goto(url+'&price=1');await q.reload();await q.waitForTimeout(500)
assert.match(await q.locator('.price').innerText(),/107,000/)
assert.equal(new URL(url).searchParams.get('c'),'1.rs.ocean.blade.fire.sport')
await q.pdf({path:'qa/print.pdf'});const light=q.waitForEvent('download');await q.locator('[data-do=export]').click();await (await light).saveAs('qa/card.svg');await q.screenshot({path:'qa/fallback.png',fullPage:true})
await q.goto(base+'/spec?c=bad');await q.locator('.notice').waitFor()
await click('go3');await shot('compare');await click('edit0');await click('step1');await click('pick0');await click('go4');await click('go3');assert.match(await p.locator('article').first().innerText(),/91,600/)
await click('edit0');await click('step1');await click('pick0');await click('step2');await click('pick0');await click('step3');await click('pick0');await click('step4');await click('save');await click('slot0');await click('go4');await click('go3')
await click('night');await shot('compare');await click('mode')
const slider=p.locator('.wipe input')
await slider.press('ArrowRight');assert.equal(await slider.inputValue(),'51')
await click('swap');await p.reload();await p.locator('.wipe canvas').first().waitFor();assert.equal(await slider.inputValue(),'51')
assert.match(await p.locator('article').first().innerText(),/107,000/)
await shot('studio');await click('angle3');await click('night');await shot('studio-cabin')
await click('angle4');await shot('studio-detail');await click('angle1');await click('night');await click('mode')
await p.goto(base);await p.waitForTimeout(500);await click('lang');await shot('desktop-ar');await click('lang')
for(const width of [390,768,360]){
 await p.setViewportSize({width,height:844})
 for(const lang of ['en','ar']){
 await shot('home-'+width+lang);await click('go2');await click('step1');await shot('config-'+width+lang);await click('go4');await shot('spec-'+width+lang);await click('go3');await shot('compare-'+width+lang);if(lang==='ar'){await click('mode');await shot('studio-'+width+lang);await click('angle4');await shot('detail-'+width+lang);await click('mode');await click('angle1')}
 await p.locator('nav a').nth(1).click();await p.locator('canvas').waitFor();await p.waitForTimeout(350);await shot('design-'+width+lang);if(lang==='ar'){await click('angle2');assert(await p.locator('.d0').isHidden());await click('angle0');assert(await p.locator('.d0').isVisible());await click('angle1');assert(await p.locator('.d2').isVisible());assert(await p.locator('.d1').isVisible())}
 await p.goto(base+'/?lang='+lang);await p.waitForTimeout(350);await click('lang')
 }}
await p.goto(base+'/configure?view=detail&lang=ar');await p.locator('canvas').waitFor();await shot('mobile-detail');await p.goto(base+'/compare');await click('remove1');await click('remove0');await p.reload();assert.equal(await p.locator('.preview').count(),0);await shot('empty')
await p.emulateMedia({reducedMotion:'no-preference'})
await p.setViewportSize({width:390,height:844});await p.goto(base+'/design');await p.locator('canvas').waitFor()
await p.waitForTimeout(700);await shot('markers')
await click('angle0');await p.waitForFunction(()=>new URL(location.href).searchParams.get('view')==='0')
await p.mouse.move(45,215);await p.mouse.down();await p.mouse.move(331,215,{steps:10});await p.mouse.up()
await p.waitForTimeout(250);assert(Number(new URL(p.url()).searchParams.get('view'))>2300)
await shot('dragged')
await p.emulateMedia({reducedMotion:'reduce'})
await p.goto(base+'/?lang=ar');await p.locator('canvas').waitFor();await p.waitForTimeout(900);await shot('mobile-perf')
for(let n=0;n<11;n++){
 await p.locator('#stage').press('ArrowRight')
 const clipped=await p.evaluate(()=>{
 const canvas=document.querySelector('canvas'),copy=document.createElement('canvas')
 copy.width=canvas.width;copy.height=canvas.height
 const ctx=copy.getContext('2d');ctx.drawImage(canvas,0,0)
 return [0,copy.width-1].some(x=>ctx.getImageData(x,0,1,copy.height).data.some((byte,i)=>i%4===3&&byte>220))
 })
 assert(!clipped,'car clipped at '+p.url())
}
assert.deepEqual(errors,[]);console.log('OK')
}finally{await browser?.close();await server?.close()}
