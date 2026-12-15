import {bays,pieces,pack,type Layout,unchanged,optimize,maxChecks,quickWithPins,firstFit,readLoad,fits,size,type Position} from './packing'
import {wordmark} from './brand'
import {initial,crossDefault} from './domain'
import {drawing} from './drawing'
import './cargo.css'

export function cargo(ar:boolean,m:number){
 const t=(en:string,arabic:string)=>ar?arabic:en
 const key='veloce-cargo-1',modal=document.createElement('dialog')
 const name=(i:number)=>pieces[i][ar?1:0],model=(j:number)=>j?'V02 '+t('Crossover','كروس أوفر'):'V01 '+t('Coupé','كوبيه')
 const total=()=>load.active.filter(Boolean).length
 let load=pack(),i=0,compare=false,msg=''
 const unavailable=()=>t('Storage unavailable','التخزين غير متاح')
 function restore(){
 try{
 const raw=localStorage.getItem(key),saved=readLoad(raw)
 if(saved){load=saved;msg=t('Saved layout restored','استعدنا الترتيب المحفوظ')}
 else if(raw!==null)msg=t('Invalid layout. Showing demo.','الترتيب غير صالح. نعرض المثال.')
 else msg=t('No saved layout','لا يوجد ترتيب محفوظ')
 }catch{msg=unavailable()}
 }
 restore()
 const title=()=>t('Luggage fit test','اختبار مساحة الأمتعة')
 modal.className='cargo';modal.setAttribute('aria-label',title())
 document.body.append(modal)
 const back=()=>modal.close()
 window.addEventListener('popstate',back)
 modal.onclose=()=>{cancelSearch();window.removeEventListener('popstate',back);modal.remove()}
 const btn=(id:string,label:string,props='')=>`<button data-pack="${id}" ${props}>${label}</button>`
 const count=(j:number)=>`<bdi>${load.layouts[j].filter(Boolean).length} / ${total()}</bdi>`
 const thumb=(j:number)=>drawing(j?crossDefault:initial,1.57,false,false,'cargo'+j)
 const dimensions=(i:number,turn=false)=>'<bdi>'+size(i,turn).map(x=>10*x).join(' × ')+'</bdi>'
 const free=()=>bays.map(()=>pieces.map(()=>false))
 let pins=free(),worker:Worker|null=null
 let proposal:ReturnType<typeof optimize>|null=null,signature='',undo:Layout|null=null
 const fingerprint=()=>JSON.stringify([m,load.active,load.layouts[m],pins[m]])
 function cancelSearch(){
 worker?.terminate();worker=null;proposal=null
 }
 function run(){
 cancelSearch()
 const token=signature=fingerprint()
 msg=t('Trying positions…','نجرب المواضع…')
 function fail(){cancelSearch();msg=t('Search failed. Your layout is unchanged.','تعذر البحث، لم يتغير ترتيبك.');render('best')}
 try{
 const current=worker=new Worker(new URL('./pack-worker.ts',import.meta.url),{type:'module'})
 current.onmessage=e=>{
 if(current!==worker||token!==fingerprint()||!modal.open)return
 current.terminate();worker=null;proposal=e.data;msg=''
 render(proposal?.layout.filter(Boolean).length===load.layouts[m].filter(Boolean).length?'dismiss':'apply')
 modal.scrollTop=0
 }
 current.onerror=()=>{if(worker===current)fail()}
 current.postMessage({model:m,active:load.active,layout:load.layouts[m],pins:pins[m]})
 render('cancelSearch')
 }catch{fail()}
 }
 function preview(){
 if(!proposal)return ''
 const {layout,checks,complete}=proposal,old=load.layouts[m]
 const plus=layout.filter(Boolean).length-old.filter(Boolean).length
 const changes=pieces.flatMap((_,k)=>{
 const a=old[k],b=layout[k]
 if(unchanged(a,b))return []
 const where=(p:Position|null)=>p?(p.x+1)+', '+(p.y+1):'—'
 const action=!a?t('Load','تحميل'):!b?t('Unload','إخراج'):a.turn!==b.turn?t('Rotate','تدوير'):t('Move','نقل')
 return ['<li><b style="background:'+pieces[k][4]+'">0'+(k+1)+'</b>'+name(k)+' · '+action+'<bdi dir="ltr">'+where(a)+' → '+where(b)+'</bdi></li>']
 })
 const pane=(r:Layout,after:boolean)=>{
 const outside=pieces.flatMap((_,k)=>load.active[k]&&!r[k]?[name(k)]:[])
 return `<div><div class="packTitle"><h2>${after?t('Proposed','المقترح'):t('Current','الحالي')}</h2><bdi>${r.filter(Boolean).length} / ${total()}</bdi></div>
 ${board(m,r,true)}<p>${t('Outside','بالخارج')} · ${outside.join(' · ')||'—'}</p></div>`
 }
 return `<section class="planPack">
 <div class="packTitle"><h2>${model(m)} · ${plus?'+'+plus+' '+t('inside','بالداخل'):complete?t('Maximum loaded','العدد الأقصى محمّل'):t('Search limit reached','بلغنا حد البحث')}</h2><div>${btn('language',ar?'EN':'العربية')}${btn('dismiss',t('Back ×','رجوع ×'))}</div></div>
 <div class="packViews">${pane(old,false)}${pane(layout,true)}</div>
 <ul>${changes.join('')}</ul>
 ${plus?'<p>'+t('Column, row from top left. Outlined bags change.','العمود ثم الصف من أعلى اليسار. الإطار يحدد القطع المتغيرة.')+'</p>':''}
 <div class="packEnd"><p>${complete?t('Optimum verified','تحققنا من أفضل نتيجة'):t('Incomplete search. A better fit may exist.','البحث غير مكتمل. قد يوجد ترتيب أفضل.')} · <bdi dir="ltr">${checks.toLocaleString('en-US')} / ${maxChecks.toLocaleString('en-US')}</bdi> ${t('checks','فحص')}</p>
 ${plus?btn('apply',t('Apply to V0','تطبيق على V0')+(m+1),'class="primary"'):''}</div></section>`
 }
 function board(j:number,row=load.layouts[j],proof=false){
 const [w,h]=bays[j]
 const missing=pieces.flatMap((_,k)=>load.active[k]&&!row[k]?[name(k)]:[])
 return `<section class="hold">
 ${compare?'<div class="bayHead">'+thumb(j)+'<h2><bdi>'+model(j)+'</bdi></h2>'+count(j)+'</div>':''}
 <div class="deck"><div class="bay" dir="ltr" style="--w:${w};--h:${h}">
 ${row.map((p,k)=>{
 if(!p)return ''
 const [a,b]=size(k,p.turn)
 const props=`class="bag ${pins[j][k]?'pinned':''} ${proof&&!unchanged(load.layouts[j][k],proposal!.layout[k])?'relocated':''}" style="--color:${pieces[k][4]};left:${100*p.x/w}%;top:${100*p.y/h}%;width:${100*a/w}%;height:${100*b/h}%" aria-label="${name(k)} ${p.x+1}, ${p.y+1}"`
 const tag='<b>0'+(k+1)+'</b>'
 return compare||proof?'<div '+props+'>'+tag+'</div>':btn('bag'+k,tag,props+' aria-pressed="'+(k===i)+'"')
 }).join('')}</div></div>
 <div class="scale"><span><bdi dir="ltr">${w*10} × ${h*10}</bdi> ${t('cm','سم')}</span><span>${t('1 square ≈ 10 cm','كل مربع ≈ 10 سم')}</span></div>
 ${compare?`<p>${t('Inside','بالداخل')} · ${pieces.flatMap((_,k)=>row[k]?[name(k)]:[]).join(t(', ','، '))||'—'}</p><strong>${t('Outside','بالخارج')} · ${missing.join(t(', ','، '))||'—'}</strong>${btn('model'+j,t('Edit layout','تعديل الترتيب'),'class="toggle"')}`:''}
 </section>`
 }
 const directions=['Left','Up','Down','Right']
 function render(focus=''){
 const row=load.layouts[m],p=row[i]
 modal.lang=ar?'ar':'en';modal.dir=ar?'rtl':'ltr';modal.setAttribute('aria-label',title())
 modal.innerHTML=`<div class="routeTop">${btn('close',t('← Garage','الجراج →'))}<b dir="ltr">${wordmark()}</b>${btn('save',t('Save layout','حفظ الترتيب'),'class="toggle"')}</div>
 <div class="packing ${proposal?'reviewPack':''}"><div class="packTitle"><h1>${title()}</h1>${btn('compare',compare?t('Back to layout','العودة للترتيب'):t('Compare both ↗','قارن الطرازين ↗'),'class="primary"')}</div>
 <p>${t('Illustrative 2D footprints only. No height, stacking or actual capacity.','نموذج ثنائي الأبعاد للتوضيح فقط، لا يحسب الارتفاع أو التكديس ولا يمثّل السعة الفعلية.')}</p>
 <div role="status"></div>
 ${!compare?preview():''}
 ${compare?'<div class="dual">'+board(0)+board(1)+'</div>':`
 <div class="editPack"><div><div class="pickBay">${bays.map((_,j)=>btn('model'+j,thumb(j)+'<bdi>'+model(j)+'</bdi>'+count(j),'aria-pressed="'+(m===j)+'"')).join('')}</div>
 <div class="packTools">${btn(worker?'cancelSearch':'best',worker?t('Cancel search','إلغاء البحث'):t('Find a better fit ↗','تحسين الترتيب ↗'),total()?'class="toggle"':'disabled')}
 ${undo?btn('undoPack',t('↶ Undo layout','↶ تراجع')):''}
 ${btn('pin',pins[m][i]?t('Unpin','إلغاء التثبيت'):t('Pin bag','تثبيت القطعة'),p?'aria-pressed="'+pins[m][i]+'"':'disabled')}
 ${proposal?'':btn('language',ar?'EN':'العربية')}</div>
 ${board(m)}
 <div class="steer"><strong>${name(i)} · ${dimensions(i,p?.turn)} ${t('cm','سم')}</strong>
 <div dir="ltr">${directions.map((d,k)=>btn(d,['←','↑','↓','→'][k],'aria-label="'+t(d,['يسار','أعلى','أسفل','يمين'][k])+'" '+(p&&!pins[m][i]?'':'disabled'))).join('')}</div>
 ${btn('rotate',t('↻ Rotate','↻ تدوير'),p&&!pins[m][i]?'':'disabled')}${btn('place',!load.active[i]?t('Add','أضف'):p?t('Unload','إخراج'):t('Load','تحميل'),pins[m][i]?'disabled':'class="toggle"')}</div>
 <p>${t('Drag a bag or use arrow keys. R rotates. Load tries both orientations in the first available space.','اسحب الحقيبة أو استخدم الأسهم. يدوّرها مفتاح R. يجرّب التحميل الاتجاهين في أول فراغ متاح.')}</p></div>
 <section class="inventory"><div class="packTitle"><h2>${t('Shared luggage','الأمتعة المشتركة')}</h2>${btn('auto',t('Repack both','رتّب الصندوقين'))}</div>
 ${pieces.map((piece,k)=>`<div class="item">${btn('pick'+k,'<b style="background:'+piece[4]+'">0'+(k+1)+'</b><span>'+name(k)+'<small>'+dimensions(k)+' '+t('cm','سم')+'</small></span><small>'+(!load.active[k]?t('Omitted','مستبعدة'):pins[m][k]?t('Pinned','مثبتة'):row[k]?t('Inside','بالداخل'):t('Outside','بالخارج'))+'</small>','aria-pressed="'+(k===i)+'"')}${btn('use'+k,load.active[k]?'−':'+','aria-label="'+(load.active[k]?t('Remove ','استبعاد '):t('Include ','إضافة '))+name(k)+'"')}</div>`).join('')}
 <p>${t('Add or remove from both models with + / −. Each model keeps its own layout.','أضف أو استبعد من الطرازين بعلامتي + و−. لكل طراز ترتيب مستقل.')}</p></section></div>`}
 <div class="utilities">${btn('reset',t('Reset demo','ضبط المثال'))}${btn('restore',t('Restore saved','استعادة المحفوظ'))}${btn('clear',t('Erase saved','مسح المحفوظ'))}</div></div>`
 modal.querySelector<HTMLElement>('[role=status]')!.textContent=msg
 modal.querySelector<HTMLButtonElement>('[data-pack="'+focus+'"]')?.focus({preventScroll:true})
 }
 function move(x:number,y:number,rotate=false){
 const row=load.layouts[m],p=row[i]
 if(!p||pins[m][i])return
 const next={x:p.x+x,y:p.y+y,turn:rotate?!p.turn:p.turn}
 if(fits(m,row,i,next)){if(!unchanged(p,next)){cancelSearch();undo=null};row[i]=next;msg=''}
 else msg=t('Blocked by a bag or the edge. Position unchanged.','تداخل مع قطعة أو تجاوز للحدود. بقيت القطعة في مكانها.')
 }
 function toggle(k:number){
 i=k;load.active[k]=!load.active[k]
 load.layouts.forEach((row,j)=>row[k]=load.active[k]?firstFit(j,row,k):null)
 }
 function act(a:string){
 msg=''
 const k=+a.slice(-1)
 if(a==='best'){run();return}
 if(a==='language'){ar=!ar;msg='';render(a);if(proposal)modal.scrollTop=0;return}
 if(a==='apply'){
 if(!proposal||signature!==fingerprint()||proposal.layout.filter(Boolean).length<=load.layouts[m].filter(Boolean).length)return
 undo=load.layouts[m];load.layouts[m]=proposal.layout
 cancelSearch();msg=t('Applied to this model only.','طُبّق على هذا الطراز وحده.')
 render('undoPack');modal.scrollTop=0;return
 }
 if(a==='undoPack'&&undo){load.layouts[m]=undo;undo=null}
 if(a==='dismiss'||a==='cancelSearch'){cancelSearch();render('best');modal.scrollTop=0;return}
 if(a==='pin'&&load.layouts[m][i]){
 pins[m][i]=!pins[m][i]
 if(pins[m][i])msg=t('Pinned for this session. Unpin before removing.','ثُبّتت لهذه الجلسة. ألغِ التثبيت قبل الاستبعاد.')
 }
 if(a.startsWith('use')&&pins.some(row=>row[k])){msg=t('Unpin this piece first.','ألغِ تثبيت القطعة أولًا.');render(a);return}
 if(a==='place'&&pins[m][i])return
 if(!['save','clear'].includes(a)&&!a.startsWith('pick')&&!a.startsWith('bag')){
 cancelSearch()
 if(!['undoPack','compare'].includes(a))undo=null
 }
 if(['restore','reset'].includes(a))pins=free()
 if(a==='close')return modal.close()
 if(a==='compare'){compare=!compare;modal.scrollTop=0}
 if(a.startsWith('model')){m=k;compare=false;modal.scrollTop=0}
 if(a.startsWith('pick')||a.startsWith('bag'))i=k
 if(a.startsWith('use'))toggle(k)
 if(a==='auto'){
 load.layouts=quickWithPins(load,pins)
 if(!load.active[i])i=load.active.findIndex(Boolean)<0?0:load.active.findIndex(Boolean)
 }
 if(a==='reset'){load=pack();i=0}
 if(a==='restore')restore()
 if(a==='save'||a==='clear')try{
 if(a==='save'){localStorage.setItem(key,JSON.stringify(load));msg=t('Both layouts saved locally','حُفظ الترتيبان محليًا')}
 else{localStorage.removeItem(key);msg=t('Saved layouts erased','مُسح الترتيبان المحفوظان')}
 }catch{msg=unavailable()}
 if(a==='place'){
 const row=load.layouts[m]
 if(!load.active[i])toggle(i)
 else if(row[i])row[i]=null
 else if(!(row[i]=firstFit(m,row,i)))msg=t('No clear space. Rearrange the bags.','لا يوجد فراغ مناسب. غيّر الترتيب.')
 }
 if(a==='rotate')move(0,0,true)
 if(directions.includes(a))move(Number(a==='Right')-Number(a==='Left'),Number(a==='Down')-Number(a==='Up'))
 if(!total()&&!msg)msg=t('Use + to include luggage','أضف الأمتعة بالضغط على +')
 render(a)
 if(a==='pick'+i&&matchMedia('(max-width:850px)').matches)modal.querySelector('[role=status]')?.scrollIntoView()
 if(['restore','clear','reset'].includes(a))modal.scrollTop=0
 }
 modal.onclick=e=>{e.stopPropagation();const a=(e.target as Element).closest('button')?.dataset.pack;if(a)act(a)}
 modal.onkeydown=e=>{
 if(compare||e.altKey||e.ctrlKey||e.metaKey)return
 const a=e.key==='r'||e.code==='KeyR'?'rotate':e.key.replace('Arrow','')
 if(directions.includes(a)||a==='rotate'){
 e.preventDefault()
 const focus=(e.target as HTMLElement).dataset.pack
 act(a)
 if(focus)modal.querySelector<HTMLButtonElement>('[data-pack="'+focus+'"]')?.focus({preventScroll:true})
 }
 }
 modal.onpointerdown=e=>{
 const bag=(e.target as Element).closest<HTMLButtonElement>('button.bag')
 if(!bag||!e.isPrimary||e.button!==0)return
 const index=Number(bag.dataset.pack!.slice(-1)),cell=bag.parentElement!.clientWidth/bays[m][0]
 const row=load.layouts[m],p=row[index] as Position
 if(pins[m][index])return
 bag.setPointerCapture(e.pointerId)
 let dx=0,dy=0
 bag.onpointermove=v=>{
 dx=Math.round((v.clientX-e.clientX)/cell);dy=Math.round((v.clientY-e.clientY)/cell)
 bag.style.transform='translate('+dx*cell+'px,'+dy*cell+'px)'
 bag.style.zIndex='4'
 bag.classList.toggle('blocked',!fits(m,row,index,{...p,x:p.x+dx,y:p.y+dy}))
 }
 bag.onpointercancel=()=>render()
 bag.onpointerup=()=>{
 i=index;move(dx,dy);render('bag'+i)
 }
 }
 render();modal.showModal()
}
