import {budgetAmount,budgetPlan,items,total,encode,artwork,finishChoice,hasScenes} from './domain'
import {wordmark} from './brand'
import {drawing} from './drawing'
import './budget.css'
type Renderer=ReturnType<typeof import('./model').studio>

export function budget(ids:string[],ar:boolean,night:boolean,source:HTMLCanvasElement,draw:Renderer|undefined,finish:(next?:string[])=>void){
 const modal=document.createElement('dialog'),trigger=document.activeElement as HTMLElement
 const base=total(ids),current=items(ids)
 const fixed=current[0].included
 let raw=String(base),original=false,cabin=false,frame=0,last=''
 const pins=new Set<number>()
 const t=(en:string,arabic:string)=>ar?arabic:en
 const amount=(n:number)=>'<bdi dir="ltr">$'+n.toLocaleString(ar?'ar-EG':'en-US')+'</bdi>'
 const el=<T extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<T>(s)!
 const cap=()=>budgetAmount(raw)
 const plan=()=>budgetPlan(ids,cap()??base,[...pins])
 const btn=(id:string,name:string,on=false,disabled=false)=>`<button type="button" data-limit="${id}" aria-pressed="${on}" ${disabled?'disabled':''}>${name}</button>`
 modal.className='budget'
 modal.setAttribute('aria-labelledby','limitTitle')
 document.body.append(modal)
 function layout(){
 modal.dir=ar?'rtl':'ltr';modal.lang=ar?'ar':'en'
 modal.innerHTML=`<header><span class="logo" dir="ltr">${wordmark()}</span>${btn('lang',ar?'EN':'العربية')}${btn('exit',t('Cancel ×','إلغاء ×'))}</header>
 <main>
 <section class="costView">
 <div class="costHeading"><h1 id="limitTitle">${t('Set a budget','ضبط الميزانية')}</h1><bdi dir="ltr">${current[0].en}</bdi></div>
 <div class="costStage" role="img"></div>
 <div class="costViews"></div>
 <div class="costFigures" aria-live="polite"></div>
 <p class="kept">${t('Fixed trim · Concept prices in USD','الفئة ثابتة · أسعار تصورية بالدولار')}${artwork(ids)||finishChoice(ids)||hasScenes(ids)?t(' · Graphics, finishes and lighting preserved',' · الرسومات والتشطيب والإضاءة محفوظة'):''}</p>
 </section>
 <section class="costPanel">
 <div class="costHeading"><label for="limitInput">${t('Spending limit','سقف السعر')}</label>${btn('min',t('Use minimum','استخدم الحد الأدنى'))}</div>
 <div class="capBox" dir="ltr"><span>$</span><input id="limitInput" inputmode="numeric" type="text" autocomplete="off" aria-describedby="costNote"></div>
 <p id="costNote" role="status"></p>
 <h2>${t('Keep your favourites','ثبّت اختياراتك المفضلة')}</h2>
 <p>${t('Select an item to keep it. Only lower-priced changes are considered.','اختر بندًا لتثبيته. تُقترح بدائل أقل تكلفة فقط.')}</p>
 <div class="costOptions"></div>
 <div class="limitEnd"></div>
 </section></main>`
 el<HTMLInputElement>('#limitInput').value=raw
 last=''
 refresh()
 }
 function preview(){
 const result=plan().best
 const shown=!original&&result?result.ids:ids
 const stage=el('.costStage')
 const token=[encode(shown),night,cabin,stage.clientWidth,stage.clientHeight].join('/')
 if(token===last)return
 last=token
 stage.setAttribute('aria-label',items(shown).map(x=>x[ar?'ar':'en']).join(' · '))
 if(!draw){stage.innerHTML=drawing(shown,1.04,night,cabin,'cost');return}
 draw(shown,1.04,night,cabin,false,stage.clientWidth,stage.clientHeight)
 const image=stage.querySelector('canvas')??document.createElement('canvas')
 image.width=source.width;image.height=source.height
 image.getContext('2d')!.drawImage(source,0,0)
 if(!image.parentElement)stage.replaceChildren(image)
 }
 function refresh(){
 const {best,minimum,shortfall}=plan(),valid=cap()!==null
 const changed=valid&&!!best?.changes.length
 const value=(k:number)=>items(best?.ids??ids)[k]
 const lang=ar?'ar':'en'
 const names=ar?['','الطلاء','العجلات','المقصورة','الحزمة']:['','Paint','Wheels','Cabin','Pack']
 const title=(k:number)=>current[k]?.[lang]??t('Standard','أساسي')
 const stats=(name:string,n:number)=>'<div><small>'+name+'</small>'+amount(n)+'</div>'
 el('.costFigures').classList.toggle('over',valid&&!best)
 el('.costFigures').innerHTML=stats(t('Current','الحالي'),base)+(valid&&best?stats(t('Proposed','المقترح'),best.cost)+stats(t('You save','التوفير'),base-best.cost):stats(t('Minimum','الحد الأدنى'),minimum)+(valid?stats(t('Over limit','العجز'),shortfall):''))
 el('#limitInput').setAttribute('aria-invalid',String(!valid))
 el('#costNote').textContent=''
 el('#costNote').classList.toggle('over',!valid||!best)
 el('#costNote').innerHTML=!valid?t('Enter whole dollars from 0 to 999,999,999.','أدخل دولارات صحيحة من ٠ إلى ٩٩٩٬٩٩٩٬٩٩٩.'):!best?t('Minimum with these choices ','الحد الأدنى بهذه الاختيارات ')+amount(minimum)+t(' · Short by ',' · ينقصك ')+amount(shortfall):!changed?t('Already within budget.','السعر ضمن الميزانية بالفعل.'):t('Changes · ','عدد التغييرات · ')+best.changes.length+t('   /   Below limit by ','   /   المتبقي ')+amount(cap()!-best.cost)
 el('.costOptions').innerHTML=[1,2,3,4].map(k=>{
 const pin=pins.has(k),locked=k===4&&!!fixed,now=current[k]?.cost??0,next=value(k)
 const change=changed&&best!.changes.includes(k)
 const unlock=pin&&!best?minimum-budgetPlan(ids,0,[...pins].filter(x=>x!==k)).minimum:0
 const note=locked?t('Included with trim','مشمولة بالفئة'):pin?t('Pinned','مثبّت'):now?t('Pin','تثبيت'):t('Included','مشمول')
 return btn('pin'+k,`<span><small>${names[k]} · ${now?amount(now):t('Included','مشمول')}</small> <strong>${title(k)}</strong>
 ${change?'<span class="costNew">'+(ar?'← ':'→ ')+(next?.[lang]??t('Standard','أساسي'))+'  ·  −'+amount(now-(next?.cost??0))+'</span>':''}
 ${unlock?'<span class="costNew">'+t('Unpin to lower minimum by ','فك التثبيت يخفض الحد الأدنى ')+amount(unlock)+'</span>':''}</span><span>${pin?'✓ ':''}${note}</span>`,pin||locked,!now)
 }).join('')
 el('.costViews').innerHTML=btn('before',t('Original','الأصل'),original||!changed,!changed)+btn('after',t('Proposal','المقترح'),changed&&!original,!changed)+btn('cabin',cabin?t('Exterior','الهيكل'):t('Cabin','المقصورة'))+btn('light',night?t('Day','نهار'):t('Night','ليل'))
 el('.limitEnd').innerHTML=`<button class="primary" data-limit="apply" ${changed?'':'disabled'}>${t('Apply changes','تطبيق التغييرات')}${changed?amount(best!.cost):''}</button>`
 cancelAnimationFrame(frame);frame=requestAnimationFrame(preview)
 }
 modal.oninput=event=>{
 const input=event.target as HTMLInputElement
 if(input.id==='limitInput'){raw=input.value;original=false;refresh()}
 }
 modal.onclick=e=>{
 e.stopPropagation()
 const a=(e.target as HTMLElement).closest('button')?.dataset.limit
 if(!a)return
 if(a==='exit'){modal.close();return}
 if(a==='apply'){
 const best=plan().best
 if(cap()!==null&&best?.changes.length){modal.close();finish(best.ids)}
 return
 }
 if(a==='lang'){ar=!ar;layout()}
 else{
 if(a.startsWith('pin')){
 const k=+a.slice(-1)
 if(pins.has(k))pins.delete(k);else pins.add(k)
 original=false
 }
 if(a==='min'){raw=String(plan().minimum);el<HTMLInputElement>('#limitInput').value=raw;original=false}
 if(a==='cabin')cabin=!cabin
 if(a==='light')night=!night
 if(a==='before'||a==='after')original=a==='before'
 refresh()
 }
 el('[data-limit="'+a+'"]')?.focus({preventScroll:true})
 }
 const close=()=>modal.close()
 const observer=new ResizeObserver(()=>{if(modal.open)preview()})
 window.addEventListener('popstate',close)
 modal.onclose=()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('popstate',close);modal.remove();finish();(trigger.isConnected?trigger:document.querySelector<HTMLElement>('[data-do=budget]'))?.focus({preventScroll:true})}
 layout();modal.showModal();observer.observe(modal);observer.observe(el('.costStage'))
}

