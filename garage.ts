import {finishChoice,fabricName,artName,artwork,type Shot,type Entry,entry,loadGarage,parse,encode,unpack,items,total} from './domain'

import {lightSummary} from './ambient'
const storageKey='veloce-garage-v1'
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a:string,s:string,cls='')=>`<button data-do="g-${a}" class="${cls}">${s}</button>`
type Translate=(en:string,ar:string)=>string
export function garage(t:Translate,money:(n:number)=>string,legacy:string[][],dialog:HTMLDialogElement){
 let cars:Entry[]=[],picked:number[]=[],editing:Entry|undefined,raw:string|null=null,blocked=false
 const pickLabel=(chosen:number)=>chosen<0?t('+ Compare','+ مقارنة'):chosen?'✓ B':'✓ A'
 function write(){
 if(blocked)return
 try{
 if(localStorage.getItem(storageKey)!==raw){blocked=true;return}
 const next=JSON.stringify({version:1,cars})
 localStorage.setItem(storageKey,next);raw=next
 }catch{blocked=true}
 }
 try{
 raw=localStorage.getItem(storageKey)
 const initial=loadGarage(raw,legacy)
 if(!initial)blocked=true
 else{cars=initial;if(raw===null)write()}
 }catch{blocked=true}
 const warning=()=>blocked?t('Session only. Stored data unavailable or changed. Export before closing.','الحفظ مؤقت. البيانات المحلية غير متاحة أو تغيّرت. صدّر نسختك قبل الإغلاق.'):''
 function form(build:string,name:string,replace?:number,shot?:Shot){
 dialog.innerHTML=`<form><h2>${replace===undefined?t('Save to garage','حفظ في الجراج'):t('Update build','تحديث النسخة')}</h2><label>${t('Build name','اسم النسخة')}<input name="title" dir="auto" required maxlength="40" autocomplete="off" value="${escape(name)}"></label><p role="alert" id="name-error"></p><button class="primary">${replace===undefined?t('Save','حفظ'):t('Update','تحديث')}</button><button type="button" data-do="cancel">${t('Cancel','إلغاء')}</button></form>`
 dialog.showModal()
 const input=dialog.querySelector('input')!;input.select()
 input.setAttribute('aria-describedby','name-error')
 input.oninput=()=>{input.removeAttribute('aria-invalid');dialog.querySelector('p')!.textContent=''}
 dialog.querySelector('form')!.onsubmit=e=>{
 e.preventDefault()
 const car=entry({name:input.value,build,shot:replace===undefined?shot:cars[replace].shot})
 if(!car||cars.some((x,i)=>replace!==i&&x.name.toLowerCase()===car.name.toLowerCase())){
 dialog.querySelector('p')!.textContent=car?t('That name is taken. Choose another.','هذا الاسم مستخدم. اختر اسمًا آخر.'):t('Enter a valid name.','أدخل اسمًا صالحًا.')
 input.setAttribute('aria-invalid','true');input.focus();input.select();return}
 if(replace===undefined)cars.unshift(car);else cars[replace]=car
 editing=undefined;picked=[];write();dialog.close();api.done()
 }
 }
 const api={
 done:()=>{},warning,
 records:()=>cars.slice(),selected:()=>picked.slice(),
 photo:(i:number)=>({...cars[i]}),
 setPhoto:(i:number,shot:Shot)=>{cars[i].shot={...shot};write();return !blocked},
 clear:()=>{editing=undefined},
 open:(ids:string[])=>form(encode(ids),items(ids)[0].en+' · '+(cars.length+1)),
 update:(ids:string[])=>{if(editing&&cars.includes(editing))form(encode(ids),editing.name,cars.indexOf(editing))},
 editButton:()=>editing?btn('update',t('Update ','تحديث ')+'<bdi>'+escape(editing.name)+'</bdi>','update'):'',
 get:(i:number)=>parse(cars[i].build)!,
 edit:(i:number)=>{editing=cars[i];return api.get(i)},
 compare:()=>picked.map(i=>api.get(i)),
 async import(file:File){
 try{
 const record=file.size<8192?unpack(await file.text()):null
 if(record){form(record.build,record.name,undefined,record.shot);return true}
 }catch{}
 return false
 },
 action(a:string,i:number){
 const car=cars[i]
 if(a==='pick'){
 const previous=picked
 picked=picked.includes(i)?picked.filter(k=>k!==i):[...picked.slice(-1),i]
 // Only these two or three controls change. Keep the preview nodes and focus.
 for(const index of new Set([...previous,...picked])){
 const control=document.querySelector<HTMLButtonElement>(`[data-do="g-pick-${index}"]`)
 if(!control)continue
 const slot=picked.indexOf(index)
 control.textContent=pickLabel(slot)
 control.setAttribute('aria-pressed',String(slot>=0))
 control.closest('.garageLine')?.classList.toggle('chosen',slot>=0)
 }
 const compare=document.querySelector<HTMLButtonElement>('[data-do="g-compare"]')
 if(compare){
 compare.disabled=picked.length!==2
 compare.querySelector('bdi')!.textContent=picked.length+' / 2'
 }
 }else if(a==='copy')form(car.build,car.name.slice(0,33)+t(' copy',' نسخة'),undefined,car.shot)
 else if(a==='rename')form(car.build,car.name,i)
 else if(a==='delete'){
 dialog.innerHTML='<h2>'+t('Delete build?','حذف النسخة؟')+'</h2><p dir="auto">'+escape(car.name)+'</p>'+btn('erase-'+i,t('Delete','حذف'),'primary')+'<button data-do="cancel">'+t('Cancel','إلغاء')+'</button>'
 dialog.showModal()
 dialog.querySelector<HTMLButtonElement>('[data-do=cancel]')!.focus()
 }else if(a==='erase'){
 dialog.close();cars.splice(i,1);picked=[];write()
 }else if(a==='export'){
 const file=new Blob([JSON.stringify({version:1,...car},null,2)],{type:'application/json'})
 const link=document.createElement('a');link.download='veloce-'+api.get(i)[0]+'.json'
 link.href=URL.createObjectURL(file);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000)
 }
 },
 html(){
 return `<main class="garage"><div class="row"><h1>${t('My garage','جراجي')}</h1><div>${btn('import',t('Import JSON','استيراد ملف'))}<input hidden id="upload" type="file" accept=".json,application/json">${btn('new',t('Save current','حفظ الحالية'),'primary')}</div></div>
 <p>${t('Stored in this browser. Select two builds to compare.','النسخ محفوظة في هذا المتصفح. اختر نسختين للمقارنة.')}</p>
 <div class="routeEntry"><button class="decLink" data-do="go6">${t('Check budget & trip','فحص الميزانية والرحلة')} ↗</button>${btn('range',t('Compare trip range ↗','قارن مدى الرحلة ↗'),'toggle')}${btn('cargo',t('Test luggage fit ↗','اختبار الأمتعة ↗'),'toggle')}</div>
 ${cars.length?'<div class="actions"><button class="toggle" data-do="g-compare" '+(picked.length===2?'':'disabled')+'>'+t('Compare','قارن')+' <bdi>'+picked.length+' / 2</bdi></button></div>':'<h2>'+t('No saved builds yet','لا توجد نسخ محفوظة بعد')+'</h2><button data-do="go0">'+t('Visit showroom','زيارة المعرض')+' ↗</button>'}
 ${cars.map((car,i)=>{
 const ids=api.get(i),spec=items(ids),chosen=picked.indexOf(i)
 return `<article class="garageLine ${chosen>=0?'chosen':''}"><div class="preview" data-index="${i}" role="img" aria-label="${spec[0].en}"></div>
 <div class="summary"><small>${spec[0].en}</small><h2 class="${car.name.length>18?'longName':''}"><bdi>${escape(car.name)}</bdi></h2>
 <p>${spec.slice(1).map(s=>t(s.en,s.ar)).join(' · ')}${finishChoice(ids)?' · '+fabricName(ids,t('en','ar')==='ar'):''}${artwork(ids)?' · '+artName(ids,t('en','ar')==='ar'):''}</p><strong>${money(total(ids))}</strong><button class="openLights" data-do="g-lamps-${i}"><strong>${t('Lighting','الإضاءة')} ↗</strong>${lightSummary(ids,t('en','ar')==='ar')}</button></div>
 <div class="tools"><button data-do="g-pick-${i}" aria-pressed="${chosen>=0}">${pickLabel(chosen)}</button>
 ${btn('restore-'+i,t('Open','فتح'),'toggle')}${btn('photo-'+i,t('Photos','تصوير'),'photoLink')}${btn('edit-'+i,t('Edit','تعديل'))}${btn('copy-'+i,t('Duplicate','نسخ'))}${btn('rename-'+i,t('Rename','تسمية'))}${btn('export-'+i,t('Export JSON','تصدير ملف'))}${btn('delete-'+i,t('Delete','حذف'))}</div></article>`
 }).join('')}</main>`
 }
 }
 return api
}

