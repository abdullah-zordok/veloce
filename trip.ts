import {items,parse,specs,type Entry} from './domain'
import {lastCharge,atDistance,defaults,sharedPlan,type VehicleRange,impact,stretch,readTrip,routes,stations,type Scenario,type Estimate} from './journey'
import {terrain} from './route-art'
import {drawing} from './drawing'
import './trip.css'

const key='veloce-route-1'
type T=(en:string,ar:string)=>string
type Car={id:string,name:string,ids:string[],index:number}
const html=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
type Renderer=ReturnType<typeof import('./model').studio>

export function trip(records:Entry[],picked:number[],ar:boolean,source:HTMLCanvasElement,draw:Renderer|undefined,edit:(index:number,ids:string[])=>void,language:(value:boolean)=>void){
 const t:T=(a,b)=>ar?b:a
 let km='',min='',percent='',roads:string[]=[]
 const num=(n:number,precision=0)=>n.toLocaleString(ar?'ar-EG':'en-US',{maximumFractionDigits:precision})
 const distance=(n:number)=>num(n,1)+' '+km
 const pct=(value:number)=>num(value,1)+percent
 const time=(m:number)=>[m>=60?num(Math.floor(m/60))+' '+t('h','س'):'',m%60||!m?num(m%60)+' '+min:''].filter(Boolean).join(' ')
 const labels=()=>{
 km=t('km','كم');min=t('min','د');percent=ar?'٪':'%'
 roads=[t('Tidal Coast','ساحل المدّ'),t('Summit Pass','ممر القمم'),t('Red Basin','الحوض الأحمر')]
 }
 labels()
 const cars:Car[]=records.map((e,index)=>({id:'g:'+e.name,name:e.name,ids:parse(e.build)!,index}))
 cars.push({id:'demo1',name:t('Demo · V01 RS','تجريبية · V01 RS'),ids:['rs','rosso','blade','fire','sport'],index:-1},
 {id:'demo2',name:t('Demo · V02 X','تجريبية · V02 X'),ids:['x','fjord','orbit','slate'],index:-1})
 const first=picked[0]??0
 const base=[first,picked[1]??(first===0?1:0)]
 let raw:string|null=null,blocked=false
 try{raw=localStorage.getItem(key)}catch{blocked=true}
 let stored=readTrip(raw)
 let pair=base.slice(),settings={...defaults},cursor=0,results:Estimate[]=[]
 let short=false
 let plan:ReturnType<typeof sharedPlan>,applied=false
 let message='',previous:number[]|null=null
 function restore(){
 if(!stored)return
 const indexes=stored.pair.map(id=>cars.findIndex(car=>car.id===id))
 settings={...stored.settings}
 if(indexes.includes(-1)){pair=base.slice();message=t('A saved build is missing. Check the replacement pair.','نسخة محفوظة غير متاحة. راجع السيارتين قبل المقارنة.')}
 else pair=indexes
 }
 if(stored&&!picked.length)restore()
 if(raw!==null&&!stored)message=t('Unreadable scenario. Defaults loaded.','تعذّر قراءة السيناريو. عُرضت القيم الأساسية.')
 if(blocked)message=t('Storage unavailable. Try the simulator without saving.','التخزين غير متاح. يمكنك تجربة المحاكاة دون حفظ.')
 cursor=Math.round(settings.distance*.54)
 const trigger=document.activeElement as HTMLElement|null
 const modal=document.createElement('dialog')
 modal.className='trip';modal.lang=ar?'ar':'en';modal.dir=ar?'rtl':'ltr'
 modal.setAttribute('aria-labelledby','route-title')
 const get=<E extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<E>(s)!
 const button=(a:string,v:string,cls='')=>`<button type="button" data-route="${a}" class="${cls}">${v}</button>`
 const slider=(name:'distance'|'start'|'reserve',title:string,low:number,high:number)=>`<label class="tripInput"><span>${title}</span><output for="r-${name}"></output><input id="r-${name}" type="range" min="${low}" max="${high}" value="${settings[name]}" data-setting="${name}" /></label>`
 function selectors(){
 return pair.map((index,i)=>`<label><b class="badge${i}">${'AB'[i]}</b><span class="carField"><bdi aria-hidden="true">${html(cars[index].name)}</bdi><select data-car="${i}" aria-label="${t('Build','النسخة')} ${'AB'[i]}">${cars.map((car,j)=>`<option value="${j}" ${index===j?'selected':''} ${j===pair[1-i]?'disabled':''}>${html(car.name)}</option>`).join('')}</select></span></label>`).join('')
 }
 function layout(){
 modal.innerHTML=`<div class="routeTop">${button('exit',t('← Garage','الجراج →'))}<b dir="ltr">${wordmark()}</b>${button('save',t('Save scenario','حفظ السيناريو'),'toggle')}</div>
 <main class="routeBody">
 <div class="routeTitle"><h1 id="route-title">${t('Range comparison','مقارنة المدى')}</h1><p>${t('Fictional simulation only. Not for navigation or driving decisions.','محاكاة بأرقام خيالية فقط. لا تُستخدم للملاحة أو لاتخاذ قرارات القيادة.')}</p></div>
 <div class="routeNav">${button('jump',t('Station availability ↓','حالة المحطات ↓'),'toggle')}${button('last',t('Last charge','آخر شحنة'),'lastLink')}${button('language',ar?'EN':'العربية')}</div>
 <div role="status" class="routeMessage">${message}</div>
 <div class="routeGrid">
 <section class="routeSettings">
 <div class="row"><h2>${t('Your route','مسار الرحلة')}</h2>${button('reset',t('Reset','ضبط'))}</div>
 <div class="routeChoices">${roads.map((name,i)=>`<button data-route="road${i}" aria-pressed="${settings.route===i}"><span>0${i+1}</span>${name}<small>${distance(routes[i].length)}</small></button>`).join('')}</div>
 <div class="ranges">${slider('distance',t('Distance','المسافة'),10,1800)}${slider('start',t('Starting charge','شحن البداية'),0,100)}${slider('reserve',t('Reserve','الاحتياطي'),0,40)}</div>
 <div class="row"><h2>${t('Vehicles','السيارتان')}</h2>${button('swap',t('⇄ Swap','⇄ تبديل'))}</div><div class="carSelect">${selectors()}</div>
 ${records.length<2?'<p>'+t('Sample builds are available until you save two cars.','يمكنك تجربة النسخ الافتراضية إلى أن تحفظ سيارتين.')+'</p>':''}
 <div class="routeLinks">${button('load',t('Restore saved','استعادة المحفوظ'))}${button('erase',t('Clear saved','مسح المحفوظ'))}</div>
 </section>
 <section class="routeView">
 <div class="landscape" dir="ltr"><canvas aria-hidden="true"></canvas><div dir="${ar?'rtl':'ltr'}"></div><small></small></div>
 <section class="lastPanel" aria-live="polite"></section>
 <section class="sharedPlan" aria-live="polite"></section>
 <section class="outages" aria-label="${t('Virtual stations','المحطات الافتراضية')}"></section>
 <div class="metrics"></div>
 <div class="curveBox">
 <div class="row"><h2>${t('Battery along the route','الشحن على طول المسار')}</h2><output id="position" for="scrub"></output></div>
 <div class="chart" dir="ltr"><div class="yTicks">${[100,50,0].map(n=>'<span>'+pct(n)+'</span>').join('')}</div><div class="trace"></div><input type="range" id="scrub" min="0" aria-label="${t('Inspect distance','استكشاف المسافة')}"></div>
 <div class="xTicks" dir="ltr"><span></span><span></span><span></span></div>
 <div class="chartLegend"><span>${t('Drag the line or use arrow keys','اسحب الخط أو استخدم الأسهم')}</span><span id="reserveLabel"></span></div>
 <div class="difference" aria-live="polite"></div></div>
 </section></div>
 <section class="tripDetail"><h2>${t('Virtual charging stops','محطات الشحن الافتراضية')}</h2><p>${t('Select a stop to see the charge after the session.','اختر محطة لقراءة الشحن بعد التوقف.')}</p><div class="stopList"></div>
 <details><summary>${t('How the simulation works','افتراضات الحساب')}</summary><p class="math"></p></details>
 </section></main>`
 get<HTMLButtonElement>('[data-route=load]').disabled=!stored
 get<HTMLButtonElement>('[data-route=erase]').disabled=raw===null
 }
 const thumbs=new Map<string,string>()
 function vehicle(i:number){
 const car=cars[pair[i]]
 if(!draw)return drawing(car.ids,1.22,false,false,'range'+i)
 if(!thumbs.has(car.id)){
 draw(car.ids,1.16,false,false,false,360,182)
 thumbs.set(car.id,source.toDataURL())
 }
 return '<img alt="" src="'+thumbs.get(car.id)+'">'
 }
 function chart(){
 const {distance:d,reserve}=settings
 const x=(n:number)=>1000*n/d,y=(q:number)=>200-q*2
 get('.trace').innerHTML=`<svg viewBox="0 -8 1000 216" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
 ${[0,25,50,75,100].map(n=>`<path d="M0 ${y(n)}H1000" stroke="currentColor" opacity=".14"/>`).join('')}
 <rect y="${y(reserve)}" width="1000" height="${2*reserve}" fill="#cb1b150e"/><path d="M0 ${y(reserve)}H1000" stroke="#89979d" stroke-dasharray="7 6"/>
 ${results.map((r,i)=>`<path class="trace${i}" fill="none" vector-effect="non-scaling-stroke" stroke-width="3" d="M0 ${y(settings.start)} ${r.stops.map(stop=>'L'+x(stop.km)+' '+y(stop.before)+'V'+y(stop.target??80)).join(' ')} L${x(r.end)} ${y(r.remaining)}"/>`).join('')}</svg>
 <i class="probe"></i>${results.map((_,i)=>'<i class="dotTrip badge'+i+'"></i>').join('')}`
 modal.querySelectorAll('.xTicks span').forEach((span,i)=>span.textContent=distance(d*i/2))
 get<HTMLInputElement>('#scrub').max=String(d)
 get('#reserveLabel').textContent=t('Reserve ','احتياطي ')+pct(reserve)
 }
 function inspect(){
 const input=get<HTMLInputElement>('#scrub')
 input.value=String(cursor)
 const label=distance(cursor)
 get('#position').textContent=label
 const pos=100*cursor/settings.distance+'%'
 get('.probe').style.left=pos
 let desc=label
 results.forEach((r,i)=>{
 const point=get('.dotTrip.badge'+i),value=atDistance(settings,r,cursor)
 point.hidden=value===null
 point.style.left=pos;point.style.top=(8+200-2*(value??0))/216*100+'%'
 const text=value===null?t('Beyond range','خارج المدى'):pct(value)
 get('#level'+i).classList.toggle('unavailable',value===null)
 get('#level'+i).textContent=text;desc+=' · '+'AB'[i]+' '+text
 })
 input.setAttribute('aria-valuetext',desc)
 terrain(get<HTMLCanvasElement>('.landscape canvas'),settings,results,cursor,plan.reopen,short)
 }
 function showLast(base:Estimate[]){
 const panel=get('.lastPanel')
 if(!short){
 panel.innerHTML=button('short',t('Compare a shorter final charge','قارن شحنًا أقصر في آخر محطة')+' ↗','openLast')
 return
 }
 panel.innerHTML=`<div class="row"><h2>${t('Final charge · preview','آخر شحنة · معاينة')}</h2>${button('baseline',t('Back to 80%','عودة إلى ٨٠٪'))}</div>
 <p>${t('Same stops · Arrival reserve ','نفس التوقفات · احتياطي الوصول ')+pct(settings.reserve)+t(' · Target rounded up to 0.1%. Preview only.',' · نقرّب الهدف لأعلى إلى عُشر نقطة. للمعاينة فقط.')}</p>
 <div class="lastGrid">${results.map((r,i)=>{
 const ref=base[i],old=ref.stops.at(-1),stop=r.stops.at(-1)
 const name=items(cars[pair[i]].ids)[0].en
 const header='<b class="badge'+i+'">'+'AB'[i]+'</b> <strong dir="ltr">'+name+'</strong>'
 if(ref.minutes===null||r.minutes===null||!stop||!old){
 return '<article>'+header+'<p>'+(r.minutes===null?t('Incomplete · range ends at ','يتعذر الوصول · حد المدى ')+distance(r.end):t('No charging needed · arrival ','دون شحن · الوصول ')+pct(r.remaining)+' · '+time(r.minutes))+'</p></article>'
 }
 const saved=ref.minutes-r.minutes,target=stop.target!
 const row=(label:string,a:string,b:string)=>'<span>'+label+'</span><bdi>'+a+'</bdi><bdi>'+b+'</bdi>'
 return `<article><div class="lastName">${header}${button('stop'+stop.km,distance(stop.km)+' ↘')}</div>
 <div class="lastBars" dir="ltr" style="--in:${stop.before}%;--out:${target}%"></div>
 <div class="lastValues">
 ${row(t('Plug in','عند المحطة')+' '+pct(stop.before),t('Usual','المعتاد'),t('Preview','المعاينة'))}
 ${row(t('Depart','المغادرة'),pct(80),pct(target))}
 ${row(t('Stop time','مدة الشحن'),time(old.minutes),time(stop.minutes))}
 ${row(t('Arrival','الوصول'),pct(ref.remaining),pct(r.remaining))}
 ${row(t('Total time','الزمن الكلي'),time(ref.minutes),time(r.minutes))}
 </div><div class="lastSaving"><strong>${saved?t('Save ','توفير ')+time(saved):t('No time saved','لا توفير في الوقت')}</strong><span>${target===80?t('Same arrival charge','نفس شحن الوصول'):num(80-target,1)+t(' pts less at arrival',' نقطة أقل عند الوصول')}</span></div></article>`
 }).join('')}</div>
 <p>${t('Illustrative only. Below, the chart and totals use the preview. Closures compare standard 80% stops.','محاكاة تصورية. يعرض المنحنى والإجماليات المعاينة. مقارنة الإغلاقات تعتمد الشحن المعتاد إلى ٨٠٪.')}</p>`
 }
 function previewPlan(){
 const panel=get('.sharedPlan')
 const {before,after,reopen,open,required}=plan
 const line=(r:Estimate,title:string)=>{
 const value=r.minutes===null?t('Limit ','حد المدى ')+distance(r.end):time(r.minutes)
 const stops=r.stops.map(o=>num(o.km)).join(' · ')
 return `<div class="leg"><span>${title}</span><strong>${value}</strong><div>${t('Stops','التوقفات')} · ${stops?'('+km+') <bdi dir="ltr">'+stops+'</bdi>':t('None','بلا توقف')}</div></div>`
 }
 if(!after){
 const reasons=(open??[]).map((r,i)=>{
 if(r.minutes!==null)return ''
 const next=stations(settings).find(k=>k>r.end)??settings.distance
 return '<p><b class="badge'+i+'">'+'AB'[i]+'</b> '+(settings.start<settings.reserve?t('Start is below reserve.','شحن البداية أقل من الاحتياطي.'):t('Range ends at ','ينتهي المدى عند ')+distance(r.end)+t(' before ',' قبل ')+distance(next))+ '</p>'
 }).join('')
 panel.innerHTML=`<h2>${t('Out of reach even with all stations open','يتعذر الإكمال حتى مع فتح جميع المحطات')}</h2>${reasons}
 <div class="planFoot"><span>${required===null?t('Even 100% start is insufficient.','لا يكفي شحن بداية ١٠٠٪.'):t('Minimum start with all open · ','أقل شحن بداية مع فتح الجميع · ')+pct(required)}</span>${button('focusStart',t('Review start ↑','راجع البداية ↑'))}</div>`
 return
 }
 if(!reopen.length){
 panel.innerHTML=applied?`<div class="planFoot"><span>${t('Applied to both cars.','طُبّق الاقتراح على السيارتين.')}</span>${button('undoPlan',t('Undo group','تراجع عن المجموعة'))}</div>`:''
 return
 }
 const count=(settings.closed?.length??0)-reopen.length
 panel.innerHTML=`<div class="planLabel">${t('PREVIEW · BOTH CARS','معاينة · السيارتان')}<b>${t('Reserve ','الاحتياطي ')+pct(settings.reserve)}</b></div>
 <h2>${t('Minimum to reopen','أقل عدد لإعادة الفتح')} · ${num(reopen.length)}</h2>
 <div class="planSites" dir="ltr">${reopen.map(k=>'<b dir="ltr">+ <bdi>'+distance(k)+'</bdi></b>').join('')}</div>
 <div class="planGrid">${before.map((r,i)=>'<article><b class="badge'+i+'">'+'AB'[i]+'</b> '+items(cars[pair[i]].ids)[0].en+line(r,t('Now','الآن'))+line(after[i],t('Preview','المقترح'))+'</article>').join('')}</div>
 <div class="planFoot"><span>${t('Still closed after applying · ','تبقى مغلقة بعد التطبيق · ')+num(count)}</span>${button('applyPlan',t('Apply to both','تطبيق للسيارتين'))}</div>`
 }
 function controls(data:ReturnType<typeof impact>[]){
 const all=stations(settings),closed=settings.closed??[]
 const actions=(a:string,name:string,disabled:boolean)=>`<button data-route="${a}" ${disabled?'disabled':''}>${name}</button>`
 const list=(keys:number[])=>keys.map(k=>num(k)).join(ar?'، ':', ')
 const station=(k:number)=>{
 const proposed=plan.reopen.includes(k)
 const off=closed.includes(k)
 const used=data.map((c,i)=>c.current.stops.some(s=>s.km===k)?'AB'[i]:'').join('')
 const text=proposed?t('Proposed','مقترحة'):off?t('Closed','مغلقة'):used||t('Open','متاحة')
 return `<button type="button" data-route="station${k}" aria-pressed="${off}" aria-label="${t('Closure at ','إغلاق عند ')+distance(k)+' · '+text}" class="site ${proposed?'suggested':''} ${off?'shut':used?'used'+used:''}"><bdi>${num(k)}</bdi><span>${proposed?'+ ':off?'× ':''}${text}</span></button>`
 }
 const summary=data.map((c,i)=>{
 const fail=c.current.minutes===null
 const value=fail?t('Limit at ','حدّ المدى عند ')+distance(c.current.end):
 !c.delta?t('Same time','الزمن نفسه'):'<bdi dir="ltr">'+(c.delta>0?'+':'−')+time(Math.abs(c.delta))+'</bdi>'
 const changes=[c.removed.length?t('Removed ','حُذفت ')+list(c.removed):'',c.added.length?t('Added ','أُضيفت ')+list(c.added):''].filter(Boolean)
 const reason=!fail?'':c.open.minutes===null?t('Incomplete even with all open','الرحلة متعذرة حتى بفتح الجميع'):
 c.rescue?button('restore'+c.rescue,t('Reopen ','أعد فتح ')+distance(c.rescue)+' ↗','rescue'):t('Needs more than one reopening','يلزم فتح أكثر من محطة')
 return `<article><strong><b class="badge${i}">${'AB'[i]}</b>${value}</strong><span>${changes.length?changes.join(' · ')+' '+km:t('Same stops','نفس التوقفات')}</span>${c.open.minutes!==null?'<small>'+t('All open · ','قبل الإغلاق · ')+time(c.open.minutes)+'</small>':''}${reason?'<div>'+reason+'</div>':''}</article>`
 }).join('')
 get('.outages').innerHTML=`<div class="row"><h2>${t('Station closures','إغلاق المحطات')}</h2><bdi class="closedCount" dir="${ar?'rtl':'ltr'}">${num(closed.length)} ${t('closed of','مغلقة من')} ${num(all.length)}</bdi></div>
 ${all.length?`<p>${t('Tap a distance (km) to toggle for both cars. Letters mark stops.','اضغط المسافة (كم) للإغلاق أو الفتح للسيارتين. الحروف تحدد التوقفات.')}</p>
 <div class="sites" dir="ltr">${all.map(station).join('')}</div>
 <div class="siteActions">${actions('undoSite',t('↶ Undo','↶ تراجع'),!previous)}${actions('allOff',t('Close all','إغلاق الكل'),closed.length===all.length)}${actions('allOn',t('Reopen all','فتح الكل'),!closed.length)}</div>`:'<p>'+t('No stations before this destination.','لا محطات قبل نهاية هذه المسافة.')+'</p>'}
 <div aria-live="polite" class="impact">${closed.length||results.some(x=>x.minutes===null)?'<p>'+t('Compared with all stations open','مقارنة بفتح جميع المحطات')+'</p>'+summary:''}</div>`
 }
 function update(){
 const {distance:d,route}=settings,road=routes[route]
 modal.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(input=>{
 const k=input.dataset.setting as 'distance'|'start'|'reserve'
 input.value=String(settings[k])
 const text=k==='distance'?distance(d):pct(settings[k])
 input.parentElement!.querySelector('output')!.textContent=text
 input.setAttribute('aria-valuetext',text)
 })
 const vehicles=pair.map((index):VehicleRange=>{
 const ids=cars[index].ids
 return [specs(ids)[2],['blade','ridge'].includes(ids[2])]
 })
 plan=sharedPlan(settings,vehicles)
 previewPlan()
 const comparisons=vehicles.map(v=>impact(settings,...v))
 const baseline=comparisons.map(c=>c.current)
 results=short?baseline.map(r=>lastCharge(settings,r)):baseline
 showLast(baseline)
 controls(comparisons)
 get('.landscape div').textContent=roads[route]
 get('.landscape small').textContent=distance(d)+'  /  '+num(stations(settings).length)+' '+t('stations','محطات')
 get('.metrics').innerHTML=results.map((r,i)=>{
 const car=cars[pair[i]],model=items(car.ids)[0].en
 return `<article><div class="identity"><b class="badge${i}">${'AB'[i]}</b><strong dir="ltr">${model}</strong>${button('edit'+i,t('Edit ↗','تعديل ↗'))}</div>
 <div class="carReadout"><div>${vehicle(i)}</div><div><small>${t('At cursor','عند المؤشر')}</small><bdi id="level${i}"></bdi></div></div>
 <div class="firstLeg"><small>${t('Before reserve','قبل الاحتياطي')}</small><bdi>${distance(Math.max(0,settings.start-settings.reserve)*r.range/100)}</bdi></div>
 <div class="totals"><span>${t('Arrival','الوصول')}<bdi>${r.minutes===null?'—':pct(r.remaining)}</bdi></span><span>${t('Stops','توقفات')}<bdi>${num(r.stops.length)}</bdi></span><span>${t('Est. time','الزمن')}<bdi>${r.minutes===null?'—':time(r.minutes)}</bdi></span></div></article>`
 }).join('')
 const [a,b]=results
 get('.difference').textContent=a.minutes===null||b.minutes===null?results.map((r,i)=>r.minutes===null?'AB'[i]+t(' reaches only ',' تبلغ فقط ')+distance(r.end):'').filter(Boolean).join(' · '):
 (a.minutes===b.minutes?t('Equal time','نفس الزمن'):(a.minutes<b.minutes?'A':'B')+t(' is faster by ',' أسرع بفارق ')+time(Math.abs(a.minutes-b.minutes)))+'  ·  '+t('Arrival gap ','فرق الشحن عند الوصول ')+num(Math.abs(a.remaining-b.remaining),1)+t(' pts',' نقطة')
 get('.stopList').innerHTML=results.map((r,i)=>`<div><b class="badge${i}">${'AB'[i]}</b>${r.stops.map(o=>button('stop'+o.km,'<bdi>'+distance(o.km)+'</bdi><bdi dir="ltr">'+pct(o.before)+' → '+pct(o.target??80)+'</bdi><bdi>'+num(o.minutes)+' '+min+'</bdi>')).join('')||'<span>'+t('No charging stops','دون توقف للشحن')+'</span>'}<strong>${r.minutes===null?t('Incomplete · ','غير مكتملة · ')+distance(r.end):t('Charging · ','الشحن · ')+time(r.charging)}</strong></div>`).join('')
 get('.math').textContent=(short?t('Preview uses the same stops and rounds the final target up to one decimal. Only whole minutes saved after rounding count. ','تحتفظ المعاينة بالمحطات وتقرّب الهدف الأخير لأعلى إلى منزلة عشرية. نحسب التوفير بعد تقريب دقائق كل توقف. '):'')+t('Constant consumption. Trim range × ','استهلاك ثابت. مدى الفئة × ')+pct(road.factor*100)+t(' for this route. Blade and Ridge reduce range by 5%. Effective ranges A / B: ',' لهذا المسار. تخفّض عجلات بليد وريدج المدى بنسبة ٥٪. مدى A وB الفعلي في النموذج ')+distance(a.range)+' / '+distance(b.range)+t('. Average speed ','. متوسط السرعة ')+num(road.speed)+t(' km/h. Virtual stations every ',' كم/س. محطات افتراضية كل ')+distance(road.spacing)+t('. The model chooses the last reachable station without crossing reserve. Each stop adds 4 minutes plus 1 minute per 2 percentage points up to 80%, rounded up. Time includes charging. The cursor shows charge after each stop. No real traffic or weather data.','. تختار المحاكاة آخر محطة ممكنة دون النزول عن الاحتياطي. يضاف لكل توقف ٤ دقائق ودقيقة لكل نقطتين مئويتين حتى ٨٠٪ مع التقريب للأعلى. يشمل الزمن الشحن ويعرض المؤشر الرصيد بعد المحطة. لا توجد بيانات حركة أو طقس حقيقية.')
 chart();inspect()
 }

 function announce(text:string){message=text;get('.routeMessage').textContent=text}
 function persist(clear:boolean){
 try{
 if(blocked||localStorage.getItem(key)!==raw)throw Error()
 const next=clear?null:JSON.stringify({version:1,pair:pair.map(i=>cars[i].id),settings})
 if(next===null)localStorage.removeItem(key)
 else localStorage.setItem(key,next)
 raw=next;stored=readTrip(raw)
 get<HTMLButtonElement>('[data-route=load]').disabled=!stored
 get<HTMLButtonElement>('[data-route=erase]').disabled=!stored
 announce(clear?t('Saved scenario cleared.','مُسح السيناريو المحفوظ.'):t('Scenario saved in this browser.','حُفظ السيناريو في هذا المتصفح.'))
 }catch{announce(t('Storage unavailable or changed. Nothing overwritten.','التخزين غير متاح أو تغيّر. لم نستبدل البيانات.'))}
 }
 function rebuild(focus:string){
 observer.disconnect();layout();update();observer.observe(get('.landscape'));get('[data-route="'+focus+'"]')?.focus({preventScroll:true})
 }
 modal.oninput=e=>{
 const input=e.target as HTMLInputElement
 if(input.id==='scrub'){cursor=+input.value;inspect();return}
 const name=input.dataset.setting as 'distance'|'start'|'reserve'
 if(!name)return
 if(name==='distance'){settings=stretch(settings,+input.value);previous=null;applied=false}
 else settings[name]=+input.value;cursor=Math.min(settings.distance,cursor);announce('');update()
 }
 modal.onchange=e=>{
 const el=e.target as HTMLSelectElement
 if(!el.dataset.car)return
 pair[+el.dataset.car]=+el.value
 get('.carSelect').innerHTML=selectors()
 get('[data-car="'+el.dataset.car+'"]').focus({preventScroll:true})
 announce('');update()
 }
 modal.onclick=e=>{
 e.stopPropagation()
 const a=(e.target as HTMLElement).closest('button')?.dataset.route
 if(!a)return
 if(a==='focusStart'){get('#r-start').focus();return}
 if(a==='applyPlan'||a==='undoPlan'){
 if(a==='applyPlan'){
 if(!plan.reopen.length)return
 previous=settings.closed??[]
 settings={...settings,closed:previous.filter(k=>!plan.reopen.includes(k))}
 applied=true
 }else{
 if(!previous)return
 settings={...settings,closed:previous};previous=null;applied=false
 }
 announce('');update()
 get('[data-route="'+(applied?'undoPlan':'applyPlan')+'"]')?.focus({preventScroll:true})
 get(short?'.sharedPlan':'.landscape').scrollIntoView({block:'start'})
 return
 }
 if(['last','short','baseline'].includes(a)){
 short=a!=='baseline';update()
 get('.landscape').scrollIntoView({block:'start'})
 get('.lastPanel button').focus({preventScroll:true});return
 }
 if(a==='jump'){get(short?(get('.planFoot')?'.sharedPlan':'.outages'):'.landscape').scrollIntoView({block:'start'});(get('.planFoot button')||get('.site')||get('#scrub')).focus({preventScroll:true});return}
 if(a==='language'){
 ar=!ar;labels();language(ar);modal.lang=ar?'ar':'en';modal.dir=ar?'rtl':'ltr'
 cars.slice(-2).forEach((c,i)=>c.name=t('Demo · ','تجريبية · ')+(i?'V02 X':'V01 RS'))
 message='';rebuild(a);if(short){get('.landscape').scrollIntoView({block:'start'});get('.lastPanel button').focus({preventScroll:true})}return
 }
 if(a.startsWith('station')||a.startsWith('restore')||['undoSite','allOff','allOn'].includes(a)){
 const old=settings.closed??[],key=Number(a.replace(/\D/g,'')),all=stations(settings)
 const closed=a==='undoSite'?previous??old:a==='allOff'?all:a==='allOn'?[]:all.filter(k=>k===key?!old.includes(k):old.includes(k))
 applied=false
 previous=a==='undoSite'?null:old
 settings={...settings,closed}
 announce('');update()
 if(a==='allOff'&&get('.planFoot button')){
 get(short?'.sharedPlan':'.landscape').scrollIntoView({block:'start'})
 get('.planFoot button').focus({preventScroll:true})
 return
 }
 const target=a.startsWith('station')||a.startsWith('restore')?'station'+key:closed.length?'allOn':'allOff'
 get('[data-route="'+target+'"]')?.focus({preventScroll:!a.startsWith('restore')})
 return
 }
 if(a==='exit'){modal.close();return}
 if(a==='save'||a==='erase'){persist(a==='erase');return}
 if(a.startsWith('edit')){
 const car=cars[pair[Number(a.at(-1))]]
 modal.close();edit(car.index,car.ids);return
 }
 if(a.startsWith('stop')){cursor=Number(a.slice(4));inspect();get('#scrub').focus({preventScroll:true});get('.metrics').scrollIntoView({block:'start'});return}
 message=''
 if(a==='swap')pair.reverse()
 if(a==='reset'){short=false;settings={...defaults};pair=base.slice()}
 if(a==='load'){short=false;restore()}
 if(a.startsWith('road')){
 const route=Number(a.at(-1));settings=stretch({...settings,route,closed:route===settings.route?settings.closed:[]},routes[route].length)
 }
 if(a!=='swap'){previous=null;applied=false;cursor=Math.round(settings.distance*.54)}
 rebuild(a)
 }
 const observer=new ResizeObserver(()=>{if(modal.open)inspect()})
 modal.onclose=()=>{observer.disconnect();modal.remove();(trigger?.isConnected?trigger:document.querySelector<HTMLElement>('[data-do=g-range]'))?.focus({preventScroll:true})}
 document.body.append(modal);layout();modal.showModal();update()
 observer.observe(get('.landscape'))
}
import {wordmark} from './brand'
