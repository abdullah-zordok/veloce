import '@fontsource/barlow-condensed/latin-700-italic.css'
import '@fontsource/cairo/arabic-600.css'
import './style.css'
import './mix.css'
// Some tool styles also apply to the showroom. Keep their original cascade.
import './cargo.css'
import './trip.css'
import './budget.css'
import './photos.css'
import './pair-board.css'
import {fields,transfer} from './domain'
import {downloadCard} from './card'
import {wordmark} from './brand'
import {garage} from './garage'
import {cross,crossDefault,catalogue,specs,initial,items,select,total,parse,encode} from './domain'
import {artwork,artName,inks,motifs,plain,decorate} from './domain'
import './graphics.css'
import './trim.css'
import {ambient,hasScenes,lightName,tune} from './domain'
import {illuminatePair,studioPanel,lightSummary} from './ambient'
import {fabrics,finishChoice,fabricName,upholster} from './domain'
import {drawing,wheelGraphic} from './drawing'
const root=document.querySelector('#app')!,dialog=document.querySelector('dialog')!
const canvas=document.createElement('canvas')
let draw:ReturnType<typeof import('./model').studio>|undefined,failed=false
let lamps=false,twin=false,divider=50
let before=false,fold=false
let reveal=false,split=50,detail:boolean|'seat'=false
let ar=false,night=false,inside=false,angle=.98,step=0,feature=0,notice='',ids=initial,saved:string[][]=[],past:string[][]=[],future:string[][]=[]
const t=(en:string,arabic:string)=>ar?arabic:en
const money=(n:number)=>'\u2066$'+n.toLocaleString(ar?'ar-EG':'en-US')+'\u2069'
const pages=['/','/design','/configure','/compare','/spec','/garage','/decision','/scenarios','/decisions']
const page=()=>Math.max(0,pages.indexOf(location.pathname))
const link=(p:number,x=ids)=>pages[p]+'?'+new URLSearchParams({c:encode(x),lang:ar?'ar':'en',light:night?'night':'day',view:inside?(detail==='seat'?'seat':detail?'detail':'inside'):String(Math.round(angle*1000)),...(p===3&&reveal?{split:String(split)}:{})})
function read(){
 const q=new URLSearchParams(location.search)
 ar=q.get('lang')==='ar';night=q.get('light')==='night';detail=q.get('view')==='seat'?'seat':q.get('view')==='detail';inside=!!detail||q.get('view')==='inside'
 reveal=q.has('split');split=Math.min(98,Math.max(2,Number(q.get('split'))||50))
 angle=/^-?\d{1,5}$/.test(q.get('view')||'')?Number(q.get('view'))/1000:.98
 const value=parse(q.get('c'));ids=value||initial
 notice=q.has('c')&&!value?t('Invalid build. GT defaults restored.','رابط غير صالح. استعدنا خيارات GT الأساسية.'):''
 past=[];future=[];step=0;before=fold=lamps=twin=false
}
const key='veloce-1'
try{const list=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(list))saved=list.slice(0,2).map(parse).filter(x=>x!==null)}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(saved.map(encode)))}catch{notice=t('Memory only. Copy a link before closing.','الحفظ مؤقت. انسخ الرابط قبل الإغلاق.')}}
read()
let selectedNames:string[]=[]
const fleet=garage(t,money,saved,dialog)
const drafts=[initial,crossDefault]
try{
 for(let i=0;i<2;i++){const draft=parse(sessionStorage.getItem('veloce-draft-'+i));if(draft&&+cross(draft)===i)drafts[i]=draft}
}catch{}
function remember(){
 const i=+cross(ids)
 drafts[i]=ids
 try{sessionStorage.setItem('veloce-draft-'+i,encode(ids))}catch{}
}
fleet.done=()=>{notice=fleet.warning()?'':t('Saved to garage','حُفظت النسخة في الجراج');if(page()!==5)go(5);sync();render()}
const button=(action:string,label:string,active=false,cls='',disabled=false)=>`<button data-do="${action}" class="${cls}" aria-pressed="${active}" ${disabled?'disabled':''}>${label}</button>`
const arrow='<span class="arrow">↗</span>'
const names=()=>[t('Showroom','المعرض'),t('Design','التصميم'),t('Configure','التخصيص'),t('Compare','المقارنة'),t('My build','تكويني'),t('Garage','الجراج')]
const steps=()=>[t('Trim','الفئة'),t('Paint','الطلاء'),t('Wheels','العجلات'),t('Cabin','المقصورة'),t('Packs','الحزم'),t('Graphics','الرسومات')]
function priceBar(review:boolean){
 const final=step===5||step===3&&lamps
 const action=review?'share':step===3&&lamps?'go4':'next'
 const text=review?t('Share link','رابط المشاركة'):final?t('Review build','مراجعة التكوين'):steps()[step+1]
 return `<div class="row buildPrice">
 <button data-do="budget" class="price"><span>${review?t('Final price','السعر النهائي'):t('Build total','الإجمالي')}</span><bdi dir="ltr">${money(total(ids))}</bdi><small>${t('Budget ↗','الميزانية ↗')}</small></button>
 ${button(action,text+(final||review?arrow:ar?' ←':' →'),false,'primary')}</div>`
}
const label=(i:number,x=ids)=>i===5?artName(x,ar):items(x)[i]?.[ar?'ar':'en']||t('Standard','أساسي')
const views=()=>[t('Front','الأمام'),t('Profile','الجانب'),t('Rear','الخلف'),t('Cabin','المقصورة'),t('Dash','اللوحة'),...(inside||page()===2&&step===3?[t('Seat','المقعد')]:[])]
const angles=[0,Math.PI/2,Math.PI]
function controls(){return `<div class="controls"><div class="angles">${views().map((v,i)=>button('angle'+i,v,inside?i===(detail==='seat'?5:detail?4:3):Math.cos(angle-angles[i])>.999)).join('')}</div>${button('night',night?t('☼ Day','☼ نهار'):t('☾ Night','☾ ليل'),night,'night')}</div>`}
function scene(){
 const paired=lamps&&twin&&inside&&page()===2&&step===3
 const studio=page()===2&&step===5&&!inside
 const chosen=artwork(ids)
 return `<section style="--divide:${divider}%" class="studio ${paired?'twilight':''} ${inside?'inside':''}"><div id="stage" role="img" aria-label="${label(0)} · ${label(1)} · ${label(2)} · ${label(3)} · ${fabricName(ids,ar)} · ${studio&&before?artName(plain(ids),ar):artName(ids,ar)} · ${t('Arrow keys to rotate','استخدم الأسهم للدوران')}" tabindex="0"></div>
${paired?`<div class="divider" dir="ltr"><span>${t("Day","نهار")}</span><span>${t("Night","ليل")}</span><i></i><input type="range" aria-label="${t("Reveal daylight","إظهار النهار")}" min="3" max="97" value="${divider}"></div>`:""}
${page()===1&&!inside?[0,1,2].map((j)=>button('feature'+j,'<span aria-label="'+features()[j][0]+'">+</span>',feature===j,'dot d'+j)).join(''):''}
 ${studio&&chosen?'<div class="proof">'+button('original',t('Before','قبل'),before)+button('finished',t('After','بعد'),!before)+'</div>':''}
<div class="hint">${failed?button('retry',t('2D · Retry 3D','عرض مسطح · أعد المحاولة')):inside?'':t('↔  Drag to rotate','↔  اسحب للتدوير')}</div>${controls()}</section>`}
function features(){if(cross(ids))return [
 [t('Twin beams','مصابيح مزدوجة'),t('Vertical lamps meet a continuous light bar above the front intake.','تلتقي المصابيح الرأسية بشريط إضاءة متصل فوق فتحة الهواء.')],
 [t('Long roof','السقف الممتد'),t('A high roof spans two rows. Choose panoramic glass on X or a carrier on XR.','يمتد السقف المرتفع فوق صفّين. اختر زجاجًا بانوراميًا في X أو حاملًا في XR.')],
 [t('Wheel arches','أقواس العجلات'),t('Wide cladding frames six-spoke Orbit wheels or split-spoke Ridge wheels.','تحيط الحواف الداكنة بعجلات أوربت السداسية أو ريدج مزدوجة الأذرع.')]]
 return [[t('Light signature','بصمة الضوء'),t('Two narrow light blades trace the front fenders. Try the night setting.','يمتد شريطان ضوئيان فوق الرفارف الأمامية. جرّب الإضاءة الليلية.')],[t('Silhouette','خط الهيكل'),t('A short nose flows into a low roof and a raised rear shoulder.','تنساب المقدمة القصيرة إلى سقف منخفض وكتف خلفي مرتفع.')],[t('Materials','الخامات'),t('Dark glazing and satin wheel faces frame the metallic paint.','يبرز الزجاج الداكن وسطح العجلات الحريري لون الطلاء المعدني.')]]}
function panel(){
 const heading=`<div class="row"><h1>${t('Configure','التخصيص')}</h1><div>${button('undo',t('Undo','تراجع'),false,'',!past.length)}${button('redo',t('Redo','إعادة'),false,'',!future.length)}</div></div>
 <div class="steps">${steps().map((s,i)=>button('step'+i,s,i===step)).join('')}</div>`
 if(step===5){
 const art=artwork(ids),lang=ar?'ar':'en'
 const ink=art?.ink??(ids[1]==='ice'?1:0)
 return heading+`<div class="row artHeader"><h2>${t('Body graphics','رسومات الهيكل')}</h2><button data-do="fold" aria-expanded="${!fold}">${fold?t('Show tools ＋','عرض الأدوات ＋'):t('Hide tools −','طي الأدوات −')}</button></div>
 ${fold?'':`<div class="patterns">${motifs.map((pattern,k)=>button('pattern'+k,'<svg aria-hidden="true" viewBox="0 0 240 90"><path fill="currentColor" d="'+pattern.path+'"/></svg>'+pattern[lang],art?.pattern===k)).join('')}</div>
 <div class="row inkLabel" data-chosen="${!!art}"><strong>${t('Accent','التباين')}</strong><span>${art?inks[ink][lang]:t('Choose a graphic first','اختر رسمًا أولًا')}</span></div>
 <div class="inks">${inks.map((color,k)=>button('ink'+k,'<i style="background:'+color.hex+'"></i><span>'+color[lang]+'</span>',art?.ink===k,'',!art)).join('')}</div>`}
 <div class="row artState"><span role="status">${artName(ids,ar)}</span>${button('clearArt',t('Remove','إزالة'),false,'',!art)}</div>
 ${garageTools()}<div class="row">${button('save',t('Add to A/B','أضف للمقارنة'))}${button('reset',t('Reset','ضبط'))}</div>`
 }

 const options=catalogue(ids)[step].map((o,j)=>{
 const locked=!!(o.requires&&ids[0]!==o.requires||o.excludes===ids[0])
 const note=locked?cross(ids)?(o.requires==='x'?t('X only','لفئة X فقط'):t('XR only','لفئة XR فقط')):(o.requires?t('RS only','لفئة RS فقط'):t('GT only','لفئة GT فقط')):o.cost?(step?'+ ':'')+money(o.cost):t('Included','مشمول')
 return button('pick'+j,`${step===2?'<svg aria-hidden="true" viewBox="-60 174 120 120">'+wheelGraphic(o.id)+'</svg>':o.color?'<i style="background:'+o.color+'"></i>':''}<bdi>${ar?o.ar:o.en}</bdi><small><bdi dir="ltr">${note}</bdi></small>`,ids.includes(o.id),'option',locked||o.id==='sport'||o.id==='trail')
 }).join('')
 if(step===3){
 if(lamps)return heading+`<section class="trimStudio">${studioPanel(ids,night,twin,ar)}
 ${garageTools()}</section>`
 const current=finishChoice(ids),index=current?.fabric
 return heading+`<section class="trimStudio">
 <div class="row"><h2>${t('Cabin finishes','تشطيبات المقصورة')}</h2>${button('factory',t('Original','استعادة الأصل'),false,'',!current)}</div>
 <div class="baseTrim">${options}</div>
 <div class="row"><strong>${t('Inserts & stitching','التنجيد والخياطة')}</strong><small>${t('Included','مشمول')}</small></div>
 <div class="fabrics">${fabrics.map((f,k)=>button('fabric'+k,`<i aria-hidden="true" style="--fabric:${f.surface};--thread:${f.thread}"></i>${ar?f.ar:f.en}`,index===k)).join('')}</div>
 <p role="status">${index===undefined?t('Original upholstery · lighting available.','التنجيد الأصلي · الإضاءة متاحة.'):ar?fabrics[index].arabic:fabrics[index].note}</p>
 <button class="openLights" data-do="lamps"><strong>${t('Lighting','الإضاءة')} ↗</strong>${lightSummary(ids,ar)}</button>
 ${garageTools()}<div class="row">${button('save',t('Add to A/B','أضف للمقارنة'))}${button('go4',names()[4]+arrow)}${button('reset',t('Reset','ضبط'))}</div></section>`
 }
 return heading+`
 <h2>${steps()[step]}</h2><div class="choices choices-${step}">${options}</div>
 <div class="row">${button('save',t('Add to A/B','أضف للمقارنة'))}${button('go4',names()[4]+arrow)}${button('reset',t('Reset','ضبط'))}</div>${garageTools()}`
}
function garageTools(){return '<div class="garageTools">'+button('g-new',t('Save to garage','حفظ في الجراج')+arrow,false,'toggle')+fleet.editButton()+'</div>'}
function rows(x:string[],other?:string[]){
 const lights=hasScenes(x)||other&&hasScenes(other)?[false,true].map(n=>`<div class="row detail ${other&&lightName(x,n,ar)!==lightName(other,n,ar)?'diff':''}"><small>${n?t('Night','ليل'):t('Day','نهار')}</small><bdi>${lightName(x,n,ar)}</bdi><bdi class="cost">${t('Included','مشمول')}</bdi></div>`).join(''):''
 const extra=finishChoice(x)||other&&finishChoice(other)?`<div class="row detail ${other&&fabricName(other,ar)!==fabricName(x,ar)?'diff':''}"><small>${t('Finish','التشطيب')}</small><bdi>${fabricName(x,ar)}</bdi><bdi class="cost">${t('Included','مشمول')}</bdi></div>`:''
 return steps().slice(0,artwork(x)||other&&artwork(other)?6:5).map((s,i)=>`<div class="row detail ${other&&label(i,other)!==label(i,x)?'diff':''}"><small>${s}</small><bdi>${label(i,x)}</bdi><bdi class="cost" dir="ltr">${items(x)[i]?.cost?money(items(x)[i].cost):t('Included','مشمول')}</bdi></div>`).join('')+extra+lights}
type Draft={pair:string,picks:number[],undo:number[][],cabin:boolean,original:boolean}
let draft:Draft|null=null
const fingerprint=()=>saved.map(encode).join('/')
function resume(){
 const state=history.state
 draft=page()===3&&saved.length===2&&state?.pair===fingerprint()&&Array.isArray(state.picks)&&Array.isArray(state.undo)?state:null
}
resume()
const candidate=()=>transfer(saved[0],saved[1],draft!.picks)
function options(){
 const [a,b]=saved
 const {blocked}=candidate()
 return fields.filter(k=>!blocked.includes(k)&&encode(transfer(a,b,[k]).ids)!==encode(a))
}
function mixAction(action:string,k:number){
 if(saved.length!==2)return
 if(action==='mix'){
 draft={pair:fingerprint(),picks:[],undo:[],cabin:false,original:false}
 history.pushState(draft,'',location.href)
 window.scrollTo(0,0)
 }else if(draft){
 const d=draft
 if(action==='mixSave'){
 if(encode(candidate().ids)!==encode(saved[0]))fleet.open(candidate().ids)
 return
 }
 if(action==='mixCancel'){draft=null;window.scrollTo(0,0)}
 if(action==='mixOriginal')d.original=!d.original
 if(action==='mixView')d.cabin=!d.cabin
 if(action==='mixUndo'){d.picks=d.undo.pop()??[];d.original=false}
 if(action==='mixAll'||action.startsWith('mixPick')&&options().includes(k)){
 d.undo=[...d.undo.slice(-29),d.picks]
 d.picks=action==='mixAll'?options():d.picks.includes(k)?d.picks.filter(x=>x!==k):[...d.picks,k]
 d.original=false
 if(action!=='mixAll')d.cabin=[3,6,7].includes(k)
 }
 }
 sync();render()
}
function mixUI(){
 const d=draft!,[a,b]=saved,{ids:x,delta,blocked}=candidate(),available=options()
 const title=[...steps(),t('Finish','التشطيب'),t('Day / night','النهار والليل')]
 const value=(k:number,v:string[])=>k===6?fabricName(v,ar):k===7?[false,true].map(n=>lightName(v,n,ar)).join(' / '):label(k,v)
 const priceDiff=(n:number)=>'<bdi dir="ltr">'+(n<0?'−':n>0?'+':'')+money(Math.abs(n))+'</bdi>'
 const same=encode(a)===encode(x)
 return `<main class="blend">
 <section class="trial">
 <div class="row"><strong dir="ltr">A &nbsp; / &nbsp; ${label(0,a)}</strong>${button('mixCancel',t('Cancel ×','إلغاء ×'))}</div>
 <h1>${t('Build a copy','تجربة نسخة جديدة')}</h1>
 <div class="preview" data-trial role="img" aria-label="${value(d.cabin?3:1,d.original?a:x)}"></div>
 <div class="mixTools">${button('mixOriginal',d.original?t('Show copy','عرض النسخة'):t('View original','عرض الأصل'),d.original,'',same)}
 ${button('mixView',d.cabin?t('Exterior','الهيكل'):t('Cabin','المقصورة'))}${button('night',night?t('☀ Day','☀ نهار'):t('☾ Night','☾ ليل'))}</div>
 <div class="mixPrice" aria-live="polite"><div>${t('Copy price','سعر النسخة')}<strong>${money(total(x))}</strong></div><div>${t('Change vs A','الفرق عن A')}<strong>${priceDiff(delta)}</strong></div>
 ${button('mixSave',t('Save new copy','حفظ نسخة جديدة'),false,'primary',same)}</div>
 </section>
 <section class="donor">
 <div class="row"><strong dir="ltr">B &nbsp; / &nbsp; ${label(0,b)}</strong>${button('mixUndo',t('↶ Undo','↶ تراجع'),false,'',!d.undo.length)}</div>
 <h2>${t('Take options from B','اختر من تجهيزات B')}</h2>
 <p class="safety">${t('Start with A. Both originals stay in your garage.','ابدأ من A. تبقى النسختان الأصليتان في الجراج.')}</p>
 ${available.length?button('mixAll',t('Select all compatible','اختيار كل المتوافق')+' · '+available.length,false,'toggle',available.every(k=>d.picks.includes(k))):'<p>'+t('No compatible differences.','لا توجد فروق متوافقة.')+'</p>'}
 ${fields.map(k=>{
 const on=d.picks.includes(k),locked=blocked.includes(k),ok=available.includes(k)
 const text=locked?t('Unavailable for','غير متاح لفئة')+' '+label(0,a):!ok?t('Same','مطابق'):priceDiff(transfer(a,b,[k]).delta)
 return button('mixPick'+k,'<i>'+(on?'✓':ok?'+':'−')+'</i><span><small>'+title[k]+'</small>'+value(k,b)+'</span><span class="optionDelta">'+text+'</span>',on,'mixLine',!ok)
 }).join('')}
 </section></main>`
}
function compareStart(){
 const same=saved.length>0&&encode(saved[0])===encode(ids)
 const current=t('Current build','التكوين الحالي')
 const title=saved.length?t('Choose version B','اختيار النسخة B'):t('Start with version A','ابدأ بالنسخة A')
 return `<section class="compareStart">
 ${saved.length?'':'<div class="compareCar" data-index="-1" role="img" aria-label="'+label(0)+' · '+label(1)+'"></div>'}
 <div><small>${current} · <bdi>${label(0)}</bdi></small>
 <h2>${title}</h2>
 <strong>${label(1)} · <bdi>${money(total(ids))}</bdi></strong>
 <p>${same?t('This matches A. Change a detail to compare the difference.','هذا التكوين يطابق A. غيّر أحد الخيارات لترى الفرق.'):saved.length?t('Save this build in B to see both versions together.','احفظ هذا التكوين في B لعرض النسختين معًا.'):t('Save your first build here, or select two saved builds in the garage.','احفظ التكوين الأول هنا أو اختر نسختين محفوظتين من الجراج.')}</p>
 <div class="startActions">${button('go2',t('Configure','تخصيص')+arrow,false,'toggle')}${button('go5',t('Open garage','فتح الجراج'))}</div>
 </div></section>`
}
function compare(){
 if(draft)return mixUI()
 const full=saved.length===2,mixed=full&&cross(saved[0])!==cross(saved[1]),studio=full&&!mixed&&reveal
 const frame=(i:number)=>`<div role="img" aria-label="${label(0,saved[i])} · ${label(1,saved[i])} · ${label(2,saved[i])}" class="preview" data-index="${i}"></div>`
 const diff=full?total(saved[1])-total(saved[0]):0
 return `<main class="compare"><button class="decLink" data-do="go6">${t('Check budget & trip','فحص الميزانية والرحلة')} ↗</button><div class="row"><h1>${names()[3]}</h1>${full?button('mix',t('Build a copy','تجربة نسخة')+arrow,false,'primary'):button('save',saved.length?(encode(saved[0])===encode(ids)?t('Copy A to B','نسخ A إلى B'):t('Save as B','حفظ في B')):t('Save as A','حفظ في A'),false,'primary')}</div>
 ${full?`<div class="modes" style="flex-wrap:wrap">${button('board',t('Photo comparison','لوحة المقارنة')+arrow,false,'toggle')}${button('save',t('Save current','حفظ الحالية'))}${mixed?'<span>'+t('Two body styles · side by side','هيكلان مختلفان · عرض متجاور')+'</span>':button('mode',studio?t('Side by side','جنبًا إلى جنب'):t('Studio mode','وضع الاستوديو'),false,'toggle')}${button('swap',t('⇄ Swap A / B','⇄ تبديل النسختين'))}</div>`:''}
 ${!saved.length?compareStart():controls()}
 ${studio?`<section class="wipe" dir="ltr" style="--cut:${split}%">
 ${frame(0)}${frame(1)}
 <span>A</span><span>B</span><i></i>
 <input type="range" min="2" max="98" value="${split}" aria-label="${t('Reveal version A','إظهار النسخة A')}"></section>
 <p class="caption">${t('Drag the divider or use the arrow keys','اسحب الفاصل أو استخدم مفاتيح الأسهم')}</p>`:''}
 ${full?`<div class="delta"><span>${t('Price difference','فرق السعر')}</span><strong dir="ltr">${money(Math.abs(diff))}</strong><span>${diff?(diff>0?'B':'A')+t(' costs more',' أغلى'):t('Equal price','السعر متساوٍ')}</span></div>`:''}
 <div class="pair ${full?'':'partial'}">${(saved.length?[0,1]:[]).map(i=>{const x=saved[i];if(!x)return `<article dir="${ar?'rtl':'ltr'}">${compareStart()}</article>`;return `<article dir="${ar?'rtl':'ltr'}"><h2 dir="ltr">${i?'B':'A'} / ${label(0,x)}</h2>${(studio?'':frame(i))+'<div class="tech">'+specs(x).map((n,k)=>'<span><small>'+[t('Power','القدرة'),t('0–100','٠–١٠٠'),t('Range','المدى')][k]+'</small>'+n.toLocaleString(ar?'ar-EG':'en')+' '+[t('kW','ك.و'),t('s','ث'),t('km','كم')][k]+'</span>').join('')+'</div>'+rows(x,saved[1-i])+'<h2>'+money(total(x))+'</h2>'+button('edit'+i,t('Edit copy','تعديل نسخة'),false,'primary')+button('remove'+i,t('Remove','حذف'))}</article>`}).join('')}</div></main>`
}

const thumbnailCache=new Map<string,HTMLCanvasElement>()
let garageObserver:IntersectionObserver|undefined
function paintPreview(el:HTMLElement){
 const i=Number(el.dataset.index),trial=el.hasAttribute('data-trial')?draft:null
 const garage=page()===5
 const x=i===-1?ids:trial?(trial.original?saved[0]:candidate().ids):garage?fleet.get(i):saved[i]
 const a=i===-1||garage||trial ? .98 : angle,cabin=trial?trial.cabin:i!==-1&&!garage&&inside
 if(!draw){el.innerHTML=drawing(x,a,night,cabin,'pair'+i,detail);return}
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const key=[encode(x),night,w,h].join('/')
 const cached=garage&&thumbnailCache.get(key)
 if(cached){
 thumbnailCache.delete(key)
 thumbnailCache.set(key,cached)
 if(cached.parentNode===el)return
 if(!cached.isConnected){el.replaceChildren(cached);return}
 // Duplicate builds can both be on screen. Never move a visible canvas.
 const copy=cached.cloneNode() as HTMLCanvasElement
 copy.getContext('2d')!.drawImage(cached,0,0);el.replaceChildren(copy);return
 }
 draw(x,a,night,cabin,detail,w,h)
 const dest=el.querySelector('canvas')||document.createElement('canvas')
 dest.width=canvas.width;dest.height=canvas.height
 dest.getContext('2d')!.drawImage(canvas,0,0)
 if(!dest.parentNode)el.replaceChildren(dest)
 if(garage){
 thumbnailCache.set(key,dest)
 if(thumbnailCache.size>12)thumbnailCache.delete(thumbnailCache.keys().next().value!)
 }
}
function paintPair(){
 garageObserver?.disconnect()
 const previews=document.querySelectorAll<HTMLElement>('.preview,.compareCar')
 if(page()!==5||previews.length<=3||!('IntersectionObserver' in window)){
 previews.forEach(paintPreview)
 return
 }
 // Render near the viewport, including one extra row for touch scrolling.
 garageObserver=new IntersectionObserver((entries,observer)=>{
 if(observer!==garageObserver||page()!==5)return
 for(const entry of entries){
 const el=entry.target as HTMLElement
 if(!el.isConnected)continue
 if(entry.isIntersecting)paintPreview(el)
 else el.replaceChildren()
 }
 },{rootMargin:'420px 0px'})
 previews.forEach(el=>garageObserver!.observe(el))
}
window.addEventListener('beforeprint',()=>{
 if(page()===5)document.querySelectorAll<HTMLElement>('.garageLine .preview').forEach(paintPreview)
})
window.addEventListener('afterprint',()=>{if(page()===5)paintPair()})
let nextFocus=""
let getDecisionView:(()=>import('./decision').DecisionView)|undefined
function render(){
 garageObserver?.disconnect()
 garageObserver=undefined
 // Cached canvases must not keep an entire detached garage tree alive.
 for(const image of thumbnailCache.values())image.remove()
 cancelAnimationFrame(frame)
 const focus=(document.activeElement as HTMLElement)?.dataset.do
 const p=page()
 remember()
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr'
 document.body.className=night?'dark':''
 document.title='VÉLOCE / '+(names()[p]??t('Decision','القرار'))
 root.innerHTML=`<header><a class="logo" href="${link(0)}" dir="ltr">${wordmark()}</a><nav>${names().map((s,i)=>`<a href="${link(i)}" class="${p===i?'active':''}">${s}</a>`).join('')}</nav>${button('lang',ar?'EN':'العربية')}</header>
 ${notice?'<div class="notice" role="status">'+notice+button('close','×')+'</div>':''}
 ${fleet.warning()?'<p role="alert" class="caption">'+fleet.warning()+'</p>':''}
 ${p>=6?'<main class="dv"></main>':p===5?fleet.html():p===3?compare():p===0?`<main class="home"><div class="models">${button('model0',drawing(initial,1.57,night,false,'m0')+'<bdi>V01</bdi> '+t('Coupé','كوبيه'),!cross(ids))}${button('model1',drawing(crossDefault,1.57,night,false,'m1')+'<bdi>V02</bdi> '+t('Crossover','كروس أوفر'),cross(ids))}</div><div class="title"><div><small>${cross(ids)?t('Electric crossover / Concept','كروس أوفر كهربائية / تصورية'):t('Electric coupé  /  Concept','كوبيه كهربائية  /  تصورية')}</small><h1 dir="ltr">${label(0)}</h1><bdi class="heroPrice">${money(total(ids))}</bdi></div>${button('go2',t('Configure yours','خصّص سيارتك')+arrow,false,'primary')}</div>${scene()}
 <footer>${[[specs(ids)[0],t('kW','ك.و'),t('Peak power','القدرة القصوى')],[specs(ids)[1],t('s','ث'),t('0–100 km/h','٠–١٠٠ كم/س')],[specs(ids)[2],t('km','كم'),t('Range','المدى')]].map(([n,u,s])=>'<div><bdi>'+Number(n).toLocaleString(ar?'ar-SA':'en')+' <sub>'+u+'</sub></bdi><small>'+s+'</small></div>').join('')}${button('go1',t('Explore design','استكشف التصميم')+arrow)}</footer></main>`:
 `<main class="split">${scene()}<aside>${p===2||p===4?priceBar(p===4):''}${p===2?panel():p===1?`<h1>${names()[1]}</h1>${features().map(([s,d],i)=>button('feature'+i,'0'+(i+1)+' / '+s,feature===i,'option')+(i===feature?'<p>'+d+'</p>':'')).join('')}${button('go2',names()[2]+arrow,false,'primary')}`:`
 <div class="row costReview"><h1>${names()[4]}</h1><div>${button('undo',t('Undo','تراجع'),false,'',!past.length)}${button('redo',t('Redo','إعادة'),false,'',!future.length)}</div></div>
 <div class="print">${drawing(ids,angle,night,inside,'v',detail)}</div>${rows(ids)}
 ${button('export',draw?t('Save PNG','حفظ PNG'):t('Download SVG','تنزيل SVG'))}${button('print',t('Print','طباعة'))}
 <div>${button('go2',t('Edit','تعديل'))}${button('save',t('Add to A/B','أضف للمقارنة'))}${button('go3',names()[3])}</div>${garageTools()}`}</aside></main>`}
 <div class="legal">${t('VÉLOCE / Concept demo · All specifications and prices are illustrative.','VÉLOCE / عرض تجريبي · جميع المواصفات والأسعار تصورية.')}</div>`
 if(p>=6){
 const host=root.querySelector<HTMLElement>('.dv')!
 import('./decision').then(({decision})=>{
 if(host.isConnected)getDecisionView=decision(host,p,ar,night,fleet.records(),saved,link,getDecisionView?.())
 }).catch(()=>{host.textContent=t('Unable to load. Refresh to retry.','تعذر التحميل. أعد تحديث الصفحة.')})
 return
 }
 getDecisionView=undefined
 const revealLight=document.querySelector<HTMLInputElement>('.divider input')
 if(revealLight){
 const surface=revealLight.parentElement!
 const updateCut=()=>{
 divider=+revealLight.value
 surface.closest<HTMLElement>('.studio')!.style.setProperty('--divide',divider+'%')
 }
 revealLight.oninput=updateCut
 const moveCut=(event:PointerEvent)=>{
 if(!surface.hasPointerCapture(event.pointerId))return
 const box=surface.getBoundingClientRect()
 revealLight.value=String(Math.round(100*(event.clientX-box.left)/box.width))
 updateCut()
 }
 surface.onpointerdown=event=>{
 if(!event.isPrimary||event.button!==0)return
 event.preventDefault();surface.setPointerCapture(event.pointerId)
 revealLight.focus({preventScroll:true});moveCut(event)
 }
 surface.onpointermove=surface.onpointerup=moveCut
 }
 const slider=document.querySelector<HTMLInputElement>('.wipe input')
 if(slider)slider.oninput=()=>{split=+slider.value;slider.parentElement!.style.setProperty('--cut',split+'%');sync()}
 if(!draw&&!failed&&(p!==5||root.querySelector('.garageLine')))void init()
 if(p===3||p===5)paintPair()
 const stage=document.querySelector<HTMLElement>('#stage')
 if(stage){
 alignPriceBar()
 if(draw)stage.append(canvas)
 let x:number|null=null
 stage.onpointerdown=e=>{if(!inside){stage.setPointerCapture(e.pointerId);x=e.clientX;cancelAnimationFrame(frame)}}
 stage.onpointermove=e=>{if(x!==null){angle+=(e.clientX-x)*.009;x=e.clientX;cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}}
 stage.onlostpointercapture=()=>{x=null;sync()}
 stage.onkeydown=e=>{if(!inside&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotate(angle+(e.key==='ArrowRight'?.3:-.3))}}
 paint()
 }
 if(nextFocus){
 const target=document.querySelector<HTMLElement>('[data-do="'+nextFocus+'"]')
 nextFocus=''
 target?.focus()
 target?.scrollIntoView({block:'nearest'})
 }else if(focus)document.querySelector<HTMLElement>('[data-do="'+focus+'"]')?.focus({preventScroll:true})
}
function sync(){
 angle%=2*Math.PI
 history.replaceState(draft,'',link(page()))
 document.querySelectorAll('nav a').forEach((a,i)=>a.setAttribute('href',link(i)))
 document.querySelectorAll('.angles button').forEach((b,i)=>b.setAttribute('aria-pressed',String(inside?i===(detail==='seat'?5:detail?4:3):Math.cos(angle-angles[i])>.999)))
}
function paint(){
 if(page()===3||page()===5)return paintPair()
 const stage=document.querySelector<HTMLElement>('#stage');if(!stage)return
 stage.style.setProperty('--scale',String(.55+.39*Math.abs(Math.sin(angle))))
 if(stage.closest('.twilight'))return illuminatePair(stage,ids,detail,canvas,draw)
 const shown=page()===2&&step===5&&before?plain(ids):ids
 const points=draw?.(shown,angle,night,inside,detail,stage.clientWidth,stage.clientHeight,page()===1)
 if(!draw)stage.innerHTML=drawing(shown,angle,night,inside,'v',detail)
 document.querySelectorAll<HTMLElement>('.dot').forEach((dot,i)=>{
 const point=points?.[i]
 dot.hidden=!point||point.hidden
 if(point){
 dot.style.left=stage.offsetLeft+point.x*stage.clientWidth+'px'
 dot.style.top=stage.offsetTop+point.y*stage.clientHeight+'px'
 }
 })
}
let frame=0
function rotate(target:number){
 cancelAnimationFrame(frame)
 const start=angle,delta=Math.atan2(Math.sin(target-angle),Math.cos(target-angle)),time=performance.now()
 function tick(now:number){let u=Math.min(1,(now-time)/560);angle=start+delta*u*u*(3-2*u);paint()
 if(u<1)frame=requestAnimationFrame(tick);else sync()}
 if(!draw||page()===3||matchMedia('(prefers-reduced-motion: reduce)').matches){angle=target;sync();render()}else frame=requestAnimationFrame(tick)
}
function modal(title:string,body:string){
 dialog.innerHTML='<h2>'+title+'</h2>'+body+button('cancel',t('Close','إغلاق'));dialog.showModal()
}
function change(x:string[]){past.push(ids);future=[];ids=x}
function go(p:number){draft=null;before=fold=lamps=twin=false;history.pushState(null,'',link(p));window.scrollTo(0,0)}
function save(i:number){selectedNames=[];saved[i]=ids;persist();if(!notice)notice=t('Saved as ','تم الحفظ في ')+(i?'B':'A')}
function exportCard(){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="650"><rect width="100%" height="100%" fill="${night?'#18212a':'#f4f7f9'}"/><g fill="${night?'white':'black'}" font-family="Arial" text-anchor="middle" font-size="22"><text x="400" y="52">VÉLOCE / ${label(0)} · ${t('Concept','تصوري')}</text>${drawing(ids,angle,night,inside,'v',detail).replace('<svg ','<svg y="65" height="350" ')}${[label(1)+' / '+label(2),label(3)+' / '+label(4),money(total(ids))].map((x,i)=>'<text x="400" y="'+(465+i*55)+'">'+x+'</text>').join('')}</g></svg>`
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=(cross(ids)?'V02':'V01')+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
// A later action or navigation cancels a pending dialog on slow connections.
let actionId=0
document.onclick=async e=>{
 const current=++actionId
 async function openTool<T>(module:Promise<T>,open:(tool:T)=>void){
 let tool:T
 try{tool=await module}
 catch{
 if(current===actionId)modal(t('Could not load tool','تعذر تحميل الأداة'),t('Check your connection and try again.','تحقق من الاتصال ثم أعد المحاولة.'))
 return
 }
 if(current===actionId)open(tool)
 }
 const b=(e.target as Element).closest('button'),a=b?.dataset.do;if(!a)return
 if(a.startsWith('angle')&&+a.slice(-1)>=3)before=false
 const j=Number(a.slice(-1));notice='';cancelAnimationFrame(frame)
 if(a==='budget'){
 const start=encode(ids)
 return openTool(import('./budget'),({budget})=>budget(ids,ar,night,canvas,draw,next=>{
 if(next&&encode(ids)===start){change(next);before=false;sync();render()}
 else paint()
 }))
 }
 if(a==='board'){
 const records=fleet.records()
 const names=saved.map((ids,i)=>{
 const candidates=records.filter(v=>v.build===encode(ids))
 return candidates.find(v=>v.name===selectedNames[i])?.name??(candidates.length===1?candidates[0].name:'')
 })
 return openTool(import('./pair-board'),({pairBoard})=>pairBoard(saved,names,ar,canvas,draw))
 }
 if(a.startsWith('mix'))return mixAction(a,j)
 if(a.startsWith('model')){
 if(+cross(ids)===j)return
 remember();ids=drafts[j];past=[];future=[];step=0;fleet.clear()
 sync();render();entrance();return
 }
 if(a.startsWith('g-')){
 const [,what,index]=a.split('-'),i=Number(index)
 if(what==='lamps'){
 fleet.clear();ids=fleet.edit(i);past=[];future=[]
 go(2);step=3;inside=detail=lamps=true;night=true;sync();render();return
 }
 if(what==='cargo')return openTool(import('./cargo'),({cargo})=>cargo(ar,+cross(ids)))
 if(what==='range'&&!draw&&!failed){
 await init()
 if(current!==actionId)return
 }
 if(what==='range')return openTool(import('./trip'),({trip})=>trip(fleet.records(),fleet.selected(),ar,canvas,draw,(index,x)=>{
 fleet.clear();change(index<0?x:fleet.edit(index));step=0;inside=detail=false;go(2);sync();render()
 },value=>{ar=value;sync();render()}))
 if(what==='photo')return openTool(import('./photos'),({photos})=>photos(fleet.photo(i),ar,canvas,()=>draw,shot=>fleet.setPhoto(i,shot)))
 if(what==='new')return fleet.open(ids)
 if(what==='update')return fleet.update(ids)
 if(what==='import'){
 const picker=document.querySelector<HTMLInputElement>('#upload')!
 picker.onchange=async()=>{
 if(picker.files?.[0]&&!await fleet.import(picker.files[0])){notice=t('Invalid build file. Nothing was changed.','ملف غير صالح. لم تتغيّر النسخ.');render()}
 picker.value=''
 }
 picker.click();return
 }
 if(what==='edit'||what==='restore'){
 fleet.clear();change(what==='edit'?fleet.edit(i):fleet.get(i));step=0;inside=detail=false;go(what==='edit'?2:4)
 }else if(what==='compare'){
 selectedNames=fleet.selected().map(i=>fleet.records()[i].name);saved=fleet.compare();reveal=false;inside=detail=false;persist();go(3)
 }else{
 fleet.action(what,i)
 if(what==='pick'){root.querySelector('.notice')?.remove();return}
 if(what==='erase'){
 const last=fleet.records().length-1
 nextFocus=last<0?'g-new':'g-restore-'+Math.min(last,i)
 notice=fleet.warning()?'':t('Build deleted','حُذفت النسخة')
 }
 if(dialog.open||what==='export')return
 }
 sync();render();return
 }
 if(a==='cancel'){dialog.close();return}
 if(a==='copy'){const input=dialog.querySelector('input')!;input.select();try{await navigator.clipboard.writeText(input.value);b!.textContent=t('Copied','تم النسخ')}catch{input.focus();input.select()}return}
 if(a==='share'){modal(t('Build link','رابط التكوين'),'<input readonly aria-label="URL" value="'+location.origin+link(4)+'">'+button('copy',t('Copy','نسخ')));return}
 if(a==='print')return print()
 if(a==='export'){
 if(!draw)return exportCard()
 const ratio=Math.min(devicePixelRatio,1.6)
 draw(ids,angle,night,inside,detail,2400/ratio,1000/ratio)
 downloadCard(canvas,night,ar,label(0),[label(1)+'   /   '+label(2),label(3)+'   /   '+label(4)],money(total(ids)))
 paint();return
 }
 if(a==='retry')return init()
 if(a==='save'){
 if(saved.length===2){
 const summary=(x:string[])=>'<bdi>'+label(0,x)+'</bdi> · '+label(1,x)+' · <bdi>'+money(total(x))+'</bdi>'
 const choices=saved.map((x,k)=>button('slot'+k,'<strong>'+'AB'[k]+'</strong><span dir="'+(ar?'rtl':'ltr')+'">'+summary(x)+'<small>'+[2,3,4].map(n=>label(n,x)).join(' · ')+'</small></span>',false,'replaceChoice')).join('')
 modal(t('Which version to replace?','أي نسخة تريد استبدالها؟'),'<p>'+t('Current build','التكوين الحالي')+'<br>'+summary(ids)+'</p>'+choices)
 dialog.querySelector<HTMLButtonElement>('[data-do=cancel]')!.focus()
 return
 }
 save(saved.length)
 }
 if(a.startsWith('slot')){dialog.close();save(j)}
 if(a.startsWith('edit')){fleet.clear();change(saved[j]);step=0;go(2)}
 if(a.startsWith('remove')){selectedNames=[];saved.splice(j,1);reveal=false;persist();nextFocus='save';if(!notice)notice=saved.length?t('One version remains in A','تبقّت نسخة واحدة في A'):t('Comparison cleared','أُفرغت المقارنة')}
 if(a==='mode')reveal=!reveal
 if(a==='swap'){saved.reverse();selectedNames.reverse();persist();if(!notice)notice=t('Versions A and B swapped','تبدّل ترتيب النسختين')}
 if(a==='lang')ar=!ar
 if(a==='night')night=!night
 if(a==='go6'){
 const selected=page()===5?fleet.selected().map(i=>fleet.get(i)):saved
 if(selected.length===2)try{sessionStorage.setItem('veloce-choice-pair',JSON.stringify(selected.map(encode)))}catch{}
 }
 if(a.startsWith('go'))go(j)
 if(a.startsWith('feature')){feature=j;inside=false;render();return rotate([.48,1.57,2.24][j])}
 if(a.startsWith('angle')){
 const wasInside=inside
 if(j<3)twin=false
 inside=j>=3;detail=j===5?'seat':j===4
 if(!inside){
 if(wasInside&&page()!==3)render()
 return rotate(angles[j])
 }
 }
 if(a==='undo'){future.push(ids);ids=past.pop()!}
 if(a==='redo'){past.push(ids);ids=future.pop()!}
 if(a==='reset'){change(cross(ids)?crossDefault:initial);step=0;inside=night=detail=false;angle=.98}
 if(a==='lamps'){lamps=true;inside=true;if(!detail)detail=true}
 if(a==='materials'){lamps=twin=false}
 if(a==='twin'){inside=true;twin=!twin;divider=50}
 if(a.startsWith('period')){night=!!j;inside=true}
 if(a.startsWith('tone')||a.startsWith('glow')||a==='cloneScene'||a==='autoScene'){
 const active=ambient(ids,night)
 const next=tune(ids,a==='cloneScene'?!night:night,a==='autoScene'?null:{
 tone:a.startsWith('tone')?j:active.tone,level:a.startsWith('glow')?j:active.level})
 if(encode(next)!==encode(ids))change(next)
 inside=true
 }
 if(a==='next'||a.startsWith('step')||a==='reset')lamps=twin=false
 if(a.startsWith('fabric')||a==='factory'){
 const old=finishChoice(ids)
 const next=a==='factory'?upholster(ids,null):upholster(ids,j,old?.level??3)
 if(encode(next)!==encode(ids))change(next)
 inside=true
 }
 if(a==='fold')fold=!fold
 if(a==='original'||a==='finished')before=a==='original'
 if(a==='clearArt'||a.startsWith('pattern')||a.startsWith('ink')){
 const art=artwork(ids)
 const next=a==='clearArt'?plain(ids):decorate(ids,a.startsWith('pattern')?j:art!.pattern,a.startsWith('ink')?j:art?.ink??(ids[1]==='ice'?1:0))
 if(encode(next)!==encode(ids))change(next)
 inside=detail=false;before=false
 }
 if(a==='undo'||a==='redo'||a==='next'||a.startsWith('step'))before=false
 if(a==='next'&&step===5)go(4)
 else if(a==='next'||a.startsWith('step')){
 step=a==='next'?step+1:j;inside=step===3;
 if(a==='next'&&window.scrollY>0)document.querySelector('.split')?.scrollIntoView({block:'start'})
 detail=false;fold=false}
 if(a.startsWith('pick')||a==='confirm'){
 if(a==='confirm')dialog.close()
 const id=a==='confirm'?(cross(ids)?'xr':'rs'):catalogue(ids)[step][j].id
 if(step===0&&id==='xr'&&ids.includes('sky')&&a!=='confirm')return modal(t('XR replaces panoramic glass with a roof rack.','يستبدل XR السقف البانورامي بحامل سقف.'),button('confirm',t('Switch to XR','انتقل إلى XR')))
 if(step===0&&id==='rs'&&ids.includes('tour')&&a!=='confirm')return modal(t('RS replaces Touring with Sport.','ستحل الحزمة الرياضية محل حزمة الرحلات في RS.'),button('confirm',t('Switch to RS','انتقل إلى RS')))
 const x=select(ids,step,id);if(encode(x)!==encode(ids))change(x)
 if(step===3)inside=true
 }
 sync();render()
}
window.onpopstate=()=>{actionId++;dialog.close();read();resume();render()}
function alignPriceBar(){
 const studio=document.querySelector<HTMLElement>('.split .studio')
 const aside=document.querySelector<HTMLElement>('.split aside:has(>.buildPrice)')
 if(studio&&aside)aside.style.setProperty('--studioHeight',studio.getBoundingClientRect().height+'px')
}
window.onresize=()=>{alignPriceBar();paint()}
function entrance(){
 if(page()!==0||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 document.querySelector('#stage')?.animate([{opacity:.34,transform:'scale(.961) translateY(5px)'},{opacity:1,transform:'none'}],{duration:510,easing:'cubic-bezier(.18,.71,.2,1)'})
}
let loading:Promise<void>|undefined
function init(){
 if(draw)return
 if(loading)return loading
 loading=Promise.resolve().then(async()=>{
 // Probe the actual renderer canvas, not a second throwaway WebGL context.
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl||gl.isContextLost())throw Error('WebGL unavailable')
 const {studio}=await import('./model')
 if(gl.isContextLost())throw Error('Context lost')
 draw=studio(canvas,gl)
 failed=false
 if(page()<6){render();entrance()}
 }).catch(()=>{
 failed=true
 draw=undefined
 if(page()<6)render()
 }).finally(()=>{loading=undefined})
 return loading
}
let suspended:typeof draw
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 suspended=draw
 failed=true;draw=undefined;thumbnailCache.clear();render()
})
canvas.addEventListener('webglcontextrestored',()=>{
 // Three restores its internal state on this same event. Reuse its scene.
 if(!suspended)return
 draw=suspended
 suspended=undefined
 failed=false
 requestAnimationFrame(()=>{if(draw)render()})
})
render()

// @ts-ignore The browser tsconfig uses extensionless imports, Vite resolves the shared .ts entry.
import {mountCloud} from './cloud/client.ts'
import {captureWorkspace,installWorkspace,quoteSummary} from './workspace'
mountCloud({
 capture:()=>captureWorkspace(encode(ids)),
 restore:state=>installWorkspace(state,ar?'ar':'en'),
 reset:()=>installWorkspace(null,ar?'ar':'en'),
 summary:state=>quoteSummary(state,ar)
})
