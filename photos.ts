import {boardAngles,items,parse,type Entry,type Shot} from './domain'
import {drawing} from './drawing'
import {backdrop} from './backdrop'
import './photos.css'

type Renderer=ReturnType<typeof import('./model').studio>
type Translate=(en:string,ar:string)=>string
const lenses=[0,.93,Math.PI/2,2.36,Math.PI,0,0,0]
const fresh=():Shot=>({scene:0,light:0,angle:1})
function surface(w:number,h:number){
 const el=document.createElement('canvas');el.width=w;el.height=h
 return el
}

export async function captureCar(dest:HTMLCanvasElement,index:number,ids:string[],shot:Shot,source:HTMLCanvasElement,draw?:Renderer){
 const c=dest.getContext('2d')!,inside=index>=5,detail=index===7?'seat':index===6
 if(draw){
 const ratio=Math.min(devicePixelRatio,1.6)
 draw(ids,lenses[index],shot.light===2,inside,detail,dest.width/ratio,dest.height/ratio,false,shot.light)
 c.drawImage(source,0,0,dest.width,dest.height)
 }else{
 const img=new Image()
 const svg=drawing(ids,lenses[index],shot.light===2,inside,'car',detail).replace('<svg ','<svg width="1600" height="700" ')
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 await img.decode()
 const w=dest.width*.88,h=w*700/1600
 if(index===3){c.save();c.translate(dest.width,0);c.scale(-1,1)}
 c.drawImage(img,(dest.width-w)/2,(dest.height-h)/2,w,h)
 if(index===3)c.restore()
 }
 }

export function photos(record:Entry,arabic:boolean,source:HTMLCanvasElement,renderer:()=>Renderer|undefined,save:(shot:Shot)=>boolean){
 const ids=parse(record.build)!,car=items(ids)
 const t:Translate=(a,b)=>arabic?b:a
 const scenes=[t('Alpine lake','بحيرة جبلية'),t('Pit lane','حلبة السباق'),t('Soundstage','الاستوديو')]
 const lights=[t('Daylight','نهار'),t('Sunset','غروب'),t('Moonlight','ضوء القمر')]
 const views=[t('Front','أمام'),t('Front ¾','أمامي مائل'),t('Side','جانب'),t('Rear ¾','خلفي مائل'),t('Rear','خلف'),t('Cockpit','المقصورة'),t('Dash','اللوحة'),t('Seat','المقعد')]
 let shot={...record.shot||fresh()},mode:'edit'|'clean'|'sheet'='edit',revision=0
 const trigger=document.activeElement as HTMLElement|null
 const modal=document.createElement('dialog')
 modal.className='shoot';modal.setAttribute('aria-label',t('Photo studio','استوديو التصوير'))
 document.body.append(modal)
 const action=(id:string,text:string,cls='')=>`<button data-camera="${id}" class="${cls}">${text}</button>`
 const choices=(kind:keyof Shot,titles:string[])=>titles.map((title,i)=>`<button data-camera="${kind}${i}" aria-pressed="${shot[kind]===i}">${kind==='scene'?'<canvas width="288" height="162"></canvas>':kind==='light'?'<i></i>':'<span dir="ltr">0'+(i+1)+'</span>'}<bdi>${title}</bdi></button>`).join('')
 const hero=surface(1600,900),sheet=surface(2400,1960)
 const context=(el:HTMLCanvasElement)=>el.getContext('2d')!
 const fallback=()=>!renderer()
 async function expose(dest:HTMLCanvasElement,index:number){
 backdrop(context(dest),shot.scene,shot.light)
 await captureCar(dest,index,ids,shot,source,renderer())
 }
 async function makeSheet(epoch:number){
 const c=context(sheet)
 c.fillStyle='#0c1013';c.fillRect(0,0,2400,1960)
 c.fillStyle='#f4f7f9';c.textAlign='left';c.direction='ltr';c.font='italic 700 75px "Barlow Condensed", Arial'
 c.fillText('VÉLOCE   /   '+car[0].en,54,96)
 c.font='600 36px Cairo,Arial';c.textAlign='right';c.direction=arabic?'rtl':'ltr'
 c.fillText(scenes[shot.scene]+'   /   '+lights[shot.light]+'   /   '+t('Concept','تصوري')+(fallback()?'   /   2D':''),2346,89)
 const angles=fallback()?[shot.angle,...[0,4,5,2].filter(i=>i!==shot.angle)].slice(0,4):boardAngles(shot.angle)
 for(let i=0;i<angles.length;i++){
 if(epoch!==revision)return
 const tile=surface(i?752:2292,i?423:1289)
 await expose(tile,angles[i])
 if(epoch!==revision)return
 c.drawImage(tile,i?54+(i-1)*770:54,i?1444:137)
 if(i){
 c.fillStyle='#f4f7f9';c.textAlign='center';c.font='600 31px Cairo,Arial'
 c.fillText(views[angles[i]],430+(i-1)*770,1924)
 }
 }
 }
 function inform(s:string){const msg=modal.querySelector('[role=status]');if(msg)msg.textContent=s}
 async function show(focus=''){
 const epoch=++revision
 const editing=mode==='edit',board=mode==='sheet'
 modal.dataset.mode=mode
 modal.innerHTML=`<div class="shootBar">${action(editing?'exit':'back',t('←  Back','رجوع  →'))}<bdi></bdi><span dir="ltr">${wordmark(!editing||document.body.classList.contains("dark"))}</span></div>
 <div class="photoLayout">
 <section class="negative"><div class="imageFrame"></div>
 <div class="under"><span>${fallback()?t('2D illustration · WebGL unavailable','رسم ثنائي الأبعاد · WebGL غير متاح'):board?'PNG  /  2400 × 1960':car[0].en+'   /   '+views[shot.angle]}</span>
 ${editing?action('clean',t('Full preview  ↗','معاينة كاملة  ↗')):board?action('download',t('Download PNG ↓','تنزيل PNG ↓'),'primary'):''}</div>
 </section>
 ${editing?`<section class="editor"><div class="row"><h1>${t('Photo studio','استوديو التصوير')}</h1>${action('reset',t('Reset','ضبط'))}</div>
 <h2>${t('Scene','المشهد')}</h2><div class="places">${choices('scene',scenes)}</div>
 <h2>${t('Lighting','الإضاءة')}</h2><div class="lamps">${choices('light',lights)}</div>
 <h2>${t('Camera','الكاميرا')}</h2><div class="lenses">${choices('angle',views)}</div>
 <div class="photoActions">${action('save',t('Save settings','حفظ الإعدادات'),'toggle')}${action('sheet',t('4-shot board  ↗','لوحة ٤ صور  ↗'),'primary')}</div>
 <small>${t('Your angle leads the board. Three other views complete it.','تتصدّر لقطتك اللوحة، وتكتمل بثلاث زوايا أخرى.')}</small></section>`:''}
 </div><div role="status" aria-live="polite"></div>`
 modal.querySelector('.shootBar bdi')!.textContent=record.name
 modal.querySelectorAll<HTMLCanvasElement>('.places canvas').forEach((el,i)=>backdrop(context(el),i,shot.light))
 const current=board?sheet:hero
 current.setAttribute('role','img');current.setAttribute('aria-label',car[0].en+' · '+scenes[shot.scene]+' · '+(board?t('Photo board','لوحة الصور'):views[shot.angle]))
 const box=modal.querySelector('.imageFrame')!
 const download=modal.querySelector<HTMLButtonElement>('[data-camera=download]')
 if(download)download.disabled=true
 if(focus)modal.querySelector<HTMLElement>('[data-camera="'+focus+'"]')?.focus({preventScroll:true})
 if(!modal.open)modal.showModal()
 if(mode!=='edit')modal.scrollTop=0
 else if(focus==='sheet'||focus==='clean')modal.querySelector<HTMLElement>('[data-camera="'+focus+'"]')?.scrollIntoView({block:'nearest'})
 try{
 if(board)await makeSheet(epoch)
 else await expose(hero,shot.angle)
 if(revision!==epoch)return
 box.replaceChildren(current)
 if(download)download.disabled=false
 }catch{inform(t('Could not render. Try another view.','تعذّر عرض الصورة. جرّب زاوية أخرى.'))}
 }
 modal.onclick=e=>{
 e.stopPropagation()
 const a=(e.target as HTMLElement).closest('button')?.dataset.camera
 if(!a)return
 if(a==='exit'){modal.close();return}
 if(a==='save'){
 const ok=save({...shot})
 inform(ok?t('Settings saved with this car.','حُفظت الإعدادات مع السيارة.'):t('Session only. Export your build before closing.','الحفظ مؤقت. صدّر النسخة قبل الإغلاق.'))
 return
 }
 if(a==='download'){
 sheet.toBlob(blob=>{
 if(!blob){inform(t('Download failed. Retry.','تعذّر التنزيل. أعد المحاولة.'));return}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=car[0].en.slice(0,3)+'-studio.png';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),4000)
 });return
 }
 if(a==='back'){const previous=mode;mode='edit';show(previous);return}
 if(a==='sheet'||a==='clean'){mode=a;show('back');modal.scrollTop=0;return}
 if(a==='reset')shot=fresh()
 else if(/^(angle|light|scene)\d$/.test(a))shot[a.slice(0,-1) as keyof Shot]=+a.at(-1)!
 show(a)
 }
 modal.oncancel=e=>{if(mode!=='edit'){e.preventDefault();const previous=mode;mode='edit';show(previous)}}
 modal.onclose=()=>{revision++;modal.remove();hero.width=sheet.width=1;trigger?.focus({preventScroll:true})}
 show()
}
import {wordmark} from './brand'
