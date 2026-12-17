import {captureCar} from './photos'
import {backdrop} from './backdrop'
import {items,pairSummary,printRows,specs} from './domain'
import {wordmark} from './brand'
import './pair-board.css'

type Renderer=ReturnType<typeof import('./model').studio>
export function pairBoard(saved:string[][],names:string[],ar:boolean,source:HTMLCanvasElement,draw?:Renderer){
 const pair=saved.map(x=>x.slice())
 if(!pairSummary(pair,true))return
 const t=(en:string,arabic:string)=>ar?arabic:en
 const trigger=document.activeElement as HTMLElement
 const modal=document.createElement('dialog')
 modal.className='duo'
 modal.setAttribute('aria-labelledby','duoTitle')
 document.body.append(modal)
 const sheet=document.createElement('canvas'),tile=document.createElement('canvas')
 sheet.width=2560;sheet.height=1740;tile.width=1200;tile.height=675
 const ctx=sheet.getContext('2d')!,car=tile.getContext('2d',{willReadFrequently:true})!
 const mark=new Image();mark.src='/brand/inverse.svg'
 let prices=true,named=false,angle=draw?1:2,light=0,version=0,zoom=0,ready=false,busy=false,timer=0
 const el=<E extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<E>(s)!
 const btn=(id:string,txt:string,on=false,disabled=false)=>`<button data-duo="${id}" aria-pressed="${on}" ${disabled?'disabled':''}>${txt}</button>`
 const views=()=>[t('Front','أمام'),t('Three-quarter','مائل'),t('Side','جانب'),t('Rear','خلف'),t('Cabin','المقصورة')]
 const lights=()=>[t('Day','نهار'),t('Sunset','غروب'),t('Night','ليل')]
 const status=(s:string)=>el('[role=status]').textContent=s
 const download=()=>el<HTMLButtonElement>('[data-duo=download]')
 function layout(focus=''){
 modal.dir=ar?'rtl':'ltr';modal.lang=ar?'ar':'en'
 modal.innerHTML=`<header><span class="logo" dir="ltr">${wordmark()}</span>${btn('language',ar?'EN':'العربية')}${btn('exit',t('Close ×','إغلاق ×'))}</header>
 <main><section class="proofArea">

 <div class="duoZoom" dir="ltr">${btn('z0',t('Full board','اللوحة كاملة'),zoom===0)}${btn('z1','A +',zoom===1)}${btn('z2','B +',zoom===2)}</div>
 <div class="duoWindow" dir="ltr"></div><div class="boardTotal" aria-hidden="true"></div>
 </section><section class="duoPanel">
 <small>PNG · 2560 × 1740</small><h1 id="duoTitle">${t('Photo comparison','لوحة المقارنة')}</h1>
 <h2>${t('Shared angle','زاوية موحّدة')}</h2>
 <div>${views().map((s,i)=>(!draw&&i===1?'':btn('v'+i,s,angle===i))).join('')}</div>
 <h2>${t('Lighting','الإضاءة')}</h2><div>${lights().map((s,i)=>btn('l'+i,s,light===i)).join('')}</div>
 <h2>${t('Include in image','محتوى الصورة')}</h2>
 <div>${btn('prices',t('Prices','الأسعار'),prices)}${btn('names',t('Garage names','أسماء النسخ'),named,!names.every(Boolean))}</div>
 <p>${!names.every(Boolean)?t('Choose two named builds in the garage to include names.','اختر نسختين مسمّاتين من الجراج لإظهار الاسمين.'):named?t('Both private names will appear.','سيظهر الاسمان الخاصان في الصورة.'):t('Garage names are hidden.','أسماء النسخ مخفية.')}</p>
 <button class="primary" data-duo="download" disabled>${t('Download PNG ↓','تنزيل PNG ↓')}</button>
 <p role="status"></p></section></main>`
 const pending=document.createElement('div')
 pending.className='boardProgress';pending.dir=modal.dir;pending.setAttribute('aria-hidden','true')
 pending.append(document.createElement('span'))
 el('.duoWindow').append(sheet,pending)
 const footer=document.createElement('div')
 footer.className='zoomCaption';footer.dir=modal.dir;footer.setAttribute('aria-hidden','true')
 el('.duoWindow').append(footer)
 sheet.setAttribute('role','img')
 sheet.style.width=zoom?'200%':'100%'
 sheet.style.marginLeft=zoom===2?'-100%':'0'
 if(!modal.open)modal.showModal()
 if(focus)el('[data-duo="'+focus+'"]')?.focus({preventScroll:true})
 }
 const number=(x:number)=>x.toLocaleString(ar?'ar-EG':'en-US')
 const money=(x:number)=>'\u2066$'+number(x)+'\u2069'
 function text(s:string,x:number,y:number,size:number,color:string,right:boolean|'center'=false,width=1160,display=false){
 ctx.fillStyle=color;ctx.direction=ar?'rtl':'ltr';ctx.textAlign=right==='center'?'center':right?'right':'left'
 ctx.font=display?'italic 700 '+size+'px "Barlow Condensed",Arial':'600 '+size+'px Cairo,Arial'
 ctx.fillText(s,x,y,width)
 }
 function rect(x:number,y:number,w:number,h:number,color:string){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 async function compose(epoch:number){
 await Promise.all([document.fonts.ready,mark.decode()])
 if(epoch!==version)return
 const report=pairSummary(pair,prices)!
 const rows=pair.map(ids=>[...printRows(ids,ar),number(specs(ids)[0])+t(' kW',' ك.و')+'   /   '+number(specs(ids)[2])+t(' km',' كم')])
 const labels=ar?['الطلاء','العجلات','المقصورة','التشطيب','الحزمة','الرسومات','نهار / ليل','القدرة / المدى']:['Paint','Wheels','Cabin','Finish','Pack','Graphics','Day / night','Power / range']
 const fg='#10181e',sub='#415460',white='#f6f9fb'
 rect(0,0,2560,1740,white);rect(0,0,2560,130,fg)
 ctx.drawImage(mark,60,26,84,78)
 text('VÉLOCE',165,92,76,white,false,500,true)
 text([t('Concept comparison','مقارنة تصورية'),views()[angle],lights()[light],...(!draw?['2D']:[])].join('   /   '),2496,84,41,white,true,1750)
 for(let i=0;i<2;i++){
 if(epoch!==version)return
 const ids=pair[i],x=60+i*1240,model=items(ids)[0].en,accent=i?'#006878':'#be2019'
 const view=[0,1,2,4,5][angle]
 car.clearRect(0,0,1200,675)
 await captureCar(tile,view,ids,{angle:view,light,scene:2},source,draw)
 if(epoch!==version)return
 // Validate foreground before laying it over an opaque background.
 const pixels=car.getImageData(0,0,1200,675).data
 let visible=0,min=255,max=0
 for(let k=0;k<pixels.length;k+=68)if(pixels[k+3]>30){
 visible++;min=Math.min(min,pixels[k]);max=Math.max(max,pixels[k])
 }
 if(visible<150||max-min<5)throw Error('Blank vehicle')
 rect(x,166,80,80,accent)
 text('AB'[i],x+20,227,57,white)
 text(model,x+109,232,76,fg,false,350,true)
 if(named)text(t('Build · ','النسخة · ')+names[i],x+1196,222,36,sub,true,720)
 ctx.save();ctx.beginPath();ctx.rect(x,275,1200,675);ctx.clip();ctx.translate(x,275);ctx.scale(1200/2560,675/1740);backdrop(ctx,2,light);ctx.restore()
 ctx.drawImage(tile,x,275)
 rect(x,950,1200,8,accent)
 rows[i].forEach((s,index)=>{
 const y=976+index*76
 rect(x,y+74,1200,2,'#d0dbe1')
 if(s!==rows[1-i][index])rect(x+(ar?1193:0),y+12,7,48,accent)
 text(labels[index],x+(ar?1170:30),y+49,33,sub,ar,300)
 text(s,x+(ar?14:1186),y+50,36,fg,!ar,856)
 })
 }
 rect(0,1610,2560,130,fg)
 const desc=report.prices?report.more?(ar?'سعر '+report.more+' أعلى بمقدار ':report.more+' costs more by ')+money(report.difference!):t('Equal prices','السعران متساويان'):t('VÉLOCE  /  Concept vehicles','VÉLOCE  /  سيارات تصورية')
 if(report.prices){
 text(money(report.prices[0]),62,1698,60,white)
 text(money(report.prices[1]),2498,1698,60,white,true)
 }
 description=desc
 text(desc,1280,1691,40,white,'center',1200)
 sheet.setAttribute('aria-label',pair.map((ids,i)=>'AB'[i]+' '+items(ids)[0].en+' · '+rows[i].join(' · ')+(named?' · '+names[i]:'')+(report.prices?' · '+money(report.prices[i]):'')).join(' / ')+' · '+desc)
 }

 function zoomLabel(){
 const footer=el('.zoomCaption')
 const total=el('.boardTotal')
 total.replaceChildren()
 if(ready&&!zoom&&prices){
   const values=pairSummary(pair,true)!.prices!
   for(const i of [0,1]){
     const label=document.createElement('bdi')
     label.dir='ltr';label.textContent='AB'[i]+' · '+money(values[i]);total.append(label)
   }
   const diff=document.createElement('span')
   diff.dir=modal.dir;diff.textContent=description;total.append(diff)
 }
 footer.hidden=!zoom||!ready
 footer.replaceChildren()
 if(footer.hidden)return
 const report=pairSummary(pair,prices)!
 if(report.prices){
 const price=document.createElement('bdi')
 price.dir='ltr';price.textContent=money(report.prices[zoom-1]);footer.append(price)
 }
 const desc=document.createElement('span')
 desc.textContent=description
 footer.append(desc)
 }
 let description=''
 function schedule(){
 const epoch=++version
 clearTimeout(timer);ready=false;zoomLabel()
 sheet.style.visibility='hidden'
 sheet.removeAttribute('aria-label')
 download().disabled=true
 const progress=el('.boardProgress')
 progress.hidden=false
 status(el('.boardProgress span').textContent=t('Preparing both images…','جارٍ تجهيز الصورتين…'))
 timer=window.setTimeout(async()=>{
 try{
 await compose(epoch)
 if(epoch!==version)return
 progress.hidden=true;sheet.style.visibility='visible';ready=true;zoomLabel();download().disabled=busy
 status(draw?t('Local preview · Concept demo','معاينة محلية · تجربة تصورية'):t('2D illustration · WebGL unavailable','رسم ثنائي · WebGL غير متاح'))
 }catch{if(epoch===version)status(el('.boardProgress span').textContent=t('Incomplete image. Select a view to retry.','الصورة غير مكتملة. اختر زاوية لإعادة المحاولة.'))}
 },90)
 }
 modal.onclick=e=>{
 e.stopPropagation()
 const a=(e.target as HTMLElement).closest('button')?.dataset.duo
 if(!a)return
 if(a==='exit'){modal.close();return}
 if(a==='download'){
 if(!ready||busy)return
 const epoch=version
 busy=true;download().disabled=true
 sheet.toBlob(blob=>{
 busy=false
 if(!modal.open)return
 download().disabled=!ready
 if(epoch!==version)return
 if(!blob?.size){status(t('Export failed. Retry.','تعذّر التصدير. أعد المحاولة.'));return}
 const link=document.createElement('a')
 link.download='veloce-A-B.png';link.href=URL.createObjectURL(blob);link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 },'image/png')
 return
 }
 if(a.startsWith('z')){
 zoom=+a[1];sheet.style.width=zoom?'200%':'100%';sheet.style.marginLeft=zoom===2?'-100%':'0'
 zoomLabel()
 modal.scrollTop=0
 modal.querySelectorAll('.duoZoom button').forEach((b,i)=>b.setAttribute('aria-pressed',String(zoom===i)))
 return
 }
 if(a==='prices')prices=!prices
 else if(a==='names')named=!named&&names.every(Boolean)
 else if(a==='language')ar=!ar
 else if(a.startsWith('v'))angle=+a[1]
 else if(a.startsWith('l'))light=+a[1]
 layout(a);schedule()
 }
 const close=()=>modal.close()
 window.addEventListener('popstate',close)
 modal.onclose=()=>{
 ++version;clearTimeout(timer);window.removeEventListener('popstate',close)
 sheet.width=tile.width=1;modal.remove()
 trigger.focus({preventScroll:true})
 }
 layout();schedule()
}

