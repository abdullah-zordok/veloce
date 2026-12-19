import {catalogue,select as selectPart,initial,encode,parse,total,specs,items,cross,budgetPlan,type Entry} from './domain'
import {routes,scenario,estimate,sharedPlan,stations,stretch,type Scenario,type VehicleRange} from './journey'
import {drawing} from './drawing'
import {cargo} from './cargo'
import './decision.css'

type Plan={rate?:number,use?:number,pair:string[],cap:number,limit:number,road:Scenario,locks:number[][]}
const sample=[encode(initial),'1.gt.rosso.blade.ink']
const fresh=(pair:string[]):Plan=>({pair,cap:84000,limit:0,road:{route:0,distance:340,start:75,reserve:15,closed:[]},locks:[[],[]]})
function valid(v:Plan){
 return !!v&&Array.isArray(v.pair)&&v.pair.length===2&&v.pair.every(x=>typeof x==='string'&&parse(x))&&
 Number.isSafeInteger(v.cap)&&v.cap>=0&&v.cap<=999999999&&Number.isInteger(v.limit)&&v.limit>=0&&v.limit<=21&&
 [v.rate,v.use].every(x=>x===undefined||Number.isFinite(x)&&x>=0&&x<=10000)&&!!scenario(v.road)&&Array.isArray(v.locks)&&v.locks.length===2&&v.locks.every(r=>Array.isArray(r)&&r.every(x=>[1,2,3,4].includes(x)))
}
type RecordV1={id:string,plan:Plan,kind:'scenario'|'decision',choice?:number,third?:string,thirdIndex?:number}
const key='veloce-choices-v1'
function readStore(raw:string|null):RecordV1[]{
 if(raw===null)return []
 const db=JSON.parse(raw)
 if(db?.version!==1||!Array.isArray(db.rows)||db.rows.length>100||!db.rows.every((r:RecordV1)=>r&&valid(r.plan)&&typeof r.id==='string'&&/^[0-9a-f-]{36}$/.test(r.id)&&['scenario','decision'].includes(r.kind)&&(r.choice===undefined||r.choice===0||r.choice===1)&&(r.thirdIndex===undefined||r.thirdIndex===0||r.thirdIndex===1)&&(r.third===undefined||typeof r.third==='string'&&parse(r.third))))throw Error('storage')
 return db.rows
}
const tab='veloce-choice-tab-v1'
const range=(x:string[]):VehicleRange=>[specs(x)[2],['blade','ridge'].includes(x[2])]
export type DecisionView={active:number,trial:{i:number,code:string}|null,undo:RecordV1[]|null,raw:string|null,state:Plan}
export function decision(host:HTMLElement,page:number,ar:boolean,night:boolean,cars:Entry[],comparison:string[][],link:(i:number)=>string,previous?:DecisionView){
 const t=(en:string,a:string)=>ar?a:en
 const roads=[t('Tidal Coast','ساحل المدّ'),t('Summit Pass','ممر القمم'),t('Red Basin','الحوض الأحمر')]
 const names=[t('Decision','القرار'),t('Scenarios','السيناريوهات'),t('Saved decisions','القرارات المحفوظة')]
 const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const money=(x:number)=>'<bdi dir="ltr">$'+x.toLocaleString('en-US')+'</bdi>'
 const km=(x:number)=>+x.toFixed(3)+t(' km',' كم')
 const sources=[...comparison.map(encode),...cars.map(x=>x.build),...sample]
 const options=[...new Set(sources)]
 let state=fresh(options.slice(0,2)),active=0,msg=''
 try{
 const data=JSON.parse(sessionStorage.getItem(tab)||'null')
 if(valid(data))state=data
 const pair=JSON.parse(sessionStorage.getItem('veloce-choice-pair')||'null')
 if(pair&&valid({...state,pair})){
 state={...state,pair,locks:[[],[]]}
 sessionStorage.removeItem('veloce-choice-pair')
 sessionStorage.setItem(tab,JSON.stringify(state))
 }
 }catch{msg=t('Temporary session','جلسة مؤقتة')}
 const action=(id:string,label:string,on=false)=>'<button type="button" data-choice="'+id+'" aria-pressed="'+on+'">'+label+'</button>'
 const select=(id:string,label:string,values:string[],i:number)=>'<label>'+label+'<select id="'+id+'">'+values.map((v,k)=>'<option value="'+k+'" '+(i===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
 const input=(id:string,label:string,val:number,min:number,max:number)=>'<label>'+label+'<input id="'+id+'" type="number" required min="'+min+'" max="'+max+'" value="'+val+'"></label>'
 let raw:string|null=null,rows:RecordV1[]=[],blocked=false,trial:{i:number,code:string}|null=null
 let undo:RecordV1[]|null=null
 const failure=t('Cannot save locally. Storage changed or unavailable. Refresh before trying again.','تعذّر الحفظ المحلي. تغيّرت البيانات أو تعذّر التخزين. حدّث الصفحة قبل إعادة المحاولة.')
 try{raw=localStorage.getItem(key);rows=readStore(raw)}catch{blocked=true;msg=failure}
 if(previous){
 state=previous.state
 active=previous.active
 trial=previous.trial
 if(previous.raw===raw)undo=previous.undo
 }
 function commit(next:RecordV1[]){
 try{
 if(blocked||localStorage.getItem(key)!==raw||next.length>100)throw Error()
 const value=JSON.stringify({version:1,rows:next})
 readStore(value)
 localStorage.setItem(key,value);raw=value;undo=rows;rows=next
 return true
 }catch{msg=failure;return false}
 }
 function garageMatch(code:string){
 const matches=cars.filter(c=>c.build===code)
 return matches.length>1?t(matches.length+' garage matches',matches.length+' نسخ مطابقة في الجراج'):matches[0]?.name
 }
 function compareRecord(r:RecordV1){
 const codes=r.third?[...r.plan.pair,r.third]:r.plan.pair
 return '<div class="dvSnapshot">'+codes.map((code,i)=>{
 const x=parse(code)!,e=estimate(r.plan.road,...range(x)),match=garageMatch(code)
 return '<div><bdi><strong>'+ 'ABC'[i]+(i===r.choice?' ✓':'')+'</strong></bdi> · '+items(x).map(o=>o[ar?'ar':'en']).join(' / ')+' · '+money(total(x))+' · '+(e.minutes===null?t('No arrival','لا وصول'):e.minutes+t(' min',' د'))+'<br>'+ (match?t('Garage match · ','مطابق في الجراج · ')+'<bdi>'+esc(match)+'</bdi>':t('No matching garage build','لا تطابق في الجراج'))+'</div>'
 }).join('')+'</div>'
 }
 function library(kind:RecordV1['kind']){
 const list=rows.filter(r=>r.kind===kind)
 return '<section class="dvLibrary" id="dvList"><h2>'+t('On this device','على هذا الجهاز')+'</h2>'+
 (list.map(r=>'<div><bdi>'+r.id.slice(0,8)+'</bdi> · '+roads[r.plan.road.route]+' · '+km(r.plan.road.distance)+' · '+money(r.plan.cap)+' · '+r.plan.road.start+'% / '+r.plan.road.reserve+'% · '+t('Max stops ','حد التوقفات ')+r.plan.limit+(kind==='decision'?compareRecord(r):'')+action('load'+r.id,t('Open','فتح'))+'</div>').join('')||t('No saved entries','لا سجلات محفوظة'))+'</section>'
 }
 function save(kind:RecordV1['kind'],choice?:number){
 // A stale tab cannot confirm even an apparently idempotent write.
 try{
 if(blocked||localStorage.getItem(key)!==raw){msg=failure;return}
 }catch{msg=failure;return}
 const plan=structuredClone(state)
 plan.locks.forEach(group=>group.sort())
 const alternative=kind==='decision'&&trial
 if(alternative&&plan.pair.includes(alternative.code)){
 msg=t('This change matches A or B. Choose a distinct option.','هذا التغيير يطابق A أو B. اختر تجهيزًا مختلفًا.')
 return
 }
 const matches=rows.filter(r=>r.kind===kind&&JSON.stringify(r.plan)===JSON.stringify(plan))
 if(matches.some(r=>alternative?r.third===alternative.code:r.choice===choice)){
 msg=t('Already saved','محفوظ مسبقًا')
 return
 }
 const extra=alternative?{third:alternative.code,thirdIndex:alternative.i}:{}
 if(alternative){
 const parent=matches.find(r=>r.choice===alternative.i)??matches[0]
 if(parent&&!parent.third){
 if(commit(rows.map(r=>r===parent?{...r,...extra}:r)))msg=t('Alternative C added','أضيف البديل C')
 return
 }
 choice=parent?.choice
 }
 const record={id:crypto.randomUUID(),kind,plan,choice,...extra}
 if(commit([record,...rows]))msg=t('Saved locally · ','حُفظ محليًا · ')+record.id.slice(0,8)
 }
 function trials(i:number,lang:'ar'|'en'){
 const base=parse(state.pair[i])!
 const locks=state.locks[i]
 const steps=[t('Paint','طلاء'),t('Wheels','عجلات'),t('Cabin','مقصورة'),t('Pack','حزمة')]
 const candidates=catalogue(base).slice(1,5).flatMap((group,k)=>locks.includes(k+1)?[]:group.flatMap(o=>{
 const next=selectPart(base,k+1,o.id)
 if(encode(next)===encode(base))return []
 return [action('try'+i+'-'+(k+1)+'-'+o.id,next[k+1]===o.id?o[lang]:t('Remove pack','إزالة الحزمة'))]
 }))
 return '<details class="dvTest" '+(trial?.i===i?'open':'')+'><summary>'+t('Lock & try one change','ثبّت وجرّب تغييرًا واحدًا')+'</summary><p>'+t('Keep fixed','تثبيت')+'</p>'+steps.map((s,k)=>action('lock'+i+'-'+(k+1),s,locks.includes(k+1))).join('')+'<p>'+t('Temporary options','خيارات مؤقتة')+'</p>'+candidates.join('')+(trial?.i===i?action('undoTrial',t('Undo change','تراجع عن التغيير')):'')+'</details>'
 }
 function controls(s:Scenario){
 const energy=state.use!=null&&state.rate!=null?s.distance*state.use*state.rate/100:null
 return `<div class="dvStations"><h2>${t('Stations · km','المحطات · كم')}</h2>
 <p>${t('Select to close or reopen','اضغط للإغلاق أو إعادة الفتح')}</p>
 <div class="dvClosures">${stations(s).map(k=>action('stop'+k,(s.closed?.includes(k)?'× ':'')+k,s.closed?.includes(k))).join('')||t('No stations','لا محطات')}</div>
 <h2>${t('Optional energy cost','تكلفة الطاقة الاختيارية')}</h2>
 ${(['use','rate'] as const).map((k,i)=>'<label>'+(i?t('USD / kWh','دولار / ك.و.س'):t('kWh / 100 km','ك.و.س / ١٠٠ كم'))+'<input id="'+k+'" type="number" min="0" max="10000" step="any" value="'+(state[k]??'')+'"></label>').join('')}
 <output>${energy===null?t('Enter both values','أدخل القيمتين'):money(+energy.toFixed(2))}</output>
 <p>${t('Full distance × consumption × rate ÷ 100. Separate from vehicle price.','لكامل المسافة × الاستهلاك × التعرفة ÷ ١٠٠. منفصلة عن سعر السيارة.')}</p></div>`
 }
 function show(focus='',partial=false){
 document.title='VÉLOCE / '+names[page-6]
 const s=state.road,lang=ar?'ar':'en'
 const builds=state.pair.map((x,i)=>parse(trial?.i===i?trial.code:x)!)
 const plan=sharedPlan(s,builds.map(range))
 const view=builds.map((x,i)=>{
 const code=state.pair[i],cost=total(x),e=estimate(s,...range(x)),parts=items(x),budget=budgetPlan(x,state.cap,state.locks[i])
 const reasons=[]
 if(cost>state.cap)reasons.push(t('Over by ','تجاوز السقف بـ ')+money(cost-state.cap))
 if(e.minutes===null)reasons.push(t('Unreachable · limit ','تعذّر الوصول · الحد ')+km(e.end))
 if(e.stops.length>state.limit)reasons.push(t('Stops ','التوقفات ')+e.stops.length+' / '+state.limit)
 const choices=[...new Set([...options,code])]
 const labels=choices.map(c=>{
 const car=garageMatch(c)
 return (car?car:sample.includes(c)?t('Demo','تجريبي'):t('Build','تكوين'))+' · '+items(parse(c)!).slice(0,3).map(o=>o[lang]).join(' / ')
 })
 return `<article class="dvCar ${i===active?'chosen':''}">
 <div class="dvVerdict" data-pass="${!reasons.length}"><strong dir="ltr">${'AB'[i]} · ${money(cost)}</strong><span>${reasons.join(' · ')||t('Meets limits','ضمن الحدود')}</span></div>
 <div class="dvSide" aria-hidden="true">${drawing(x,Math.PI/2,night,false,'dv'+i)}</div>
 ${select('car'+i,t('Source','المصدر')+' '+ 'AB'[i],labels,choices.indexOf(code))}
 <p>${trial?.i===i?t("C · Trial · ","C · تجربة · "):""}${parts.map(o=>o[lang]).join(' · ')}</p>
 <dl>${[[t('Nominal range','المدى الاسمي'),km(specs(x)[2])],[t('Scenario range','مدى السيناريو'),km(e.range)],[t('Charging stops','توقفات الشحن'),e.stops.length+(e.stops.length?' · '+e.stops.map(z=>km(z.km)).join(' / '):'')],[t('Trip time','زمن الرحلة'),e.minutes===null?t('No arrival','لا وصول'):e.minutes+t(' min',' د')]].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')}</dl>
 ${cost>state.cap?'<p>'+t('Minimum with locks ','الأدنى مع التثبيت ')+money(budget.minimum)+'</p>':''}
 ${trials(i,lang)}
 ${trial?'':action('pin'+i,t('Pin ','تثبيت ')+'AB'[i])}
 ${action('cargo'+i,t('Check luggage ↗','اختبار الأمتعة ↗'))}</article>`
 }).join('')
 const target=partial?document.createElement('div'):host
 target.innerHTML=`<div class="dvHead"><h1>${names[page-6]}</h1><div><button data-do="night">${night?t('Day','نهار'):t('Night','ليل')}</button></div></div>
 <div class="dvLinks">${names.map((s,k)=>'<a href="'+link(k+6)+'" '+(page===k+6?'aria-current="page"':'')+'>'+s+'</a>').join('')}</div>
 ${page!==6?'<button data-choice="list" class="dvJump">'+t('View saved','عرض المحفوظات')+' · '+rows.filter(r=>r.kind===(page===7?'scenario':'decision')).length+' ↓</button>':''}
 <div role="status" class="dvStatus">${blocked?failure:msg}</div>
 <div class="dvSwitch" dir="ltr">${[0,1].map(i=>action('tab'+i,'AB'[i],i===active)).join('')}</div>
 <div class="dvGrid"><section class="dvForm"><h2>${t('Shared limits','حدود مشتركة')}</h2>
 ${input('cap',t('Budget · USD','السقف · دولار'),state.cap,0,999999999)}
 ${select('route',t('Route','الطريق'),roads,s.route)}
 <div class="dvInputs">${input('distance',t('Distance · km','المسافة · كم'),s.distance,10,1800)}${input('limit',t('Max stops','أقصى توقفات'),state.limit,0,21)}
 ${input('start',t('Start %','البداية ٪'),s.start,0,100)}${input('reserve',t('Reserve %','الاحتياطي ٪'),s.reserve,0,40)}</div>
 ${controls(s)}${action('saveRoute',t('Save scenario','حفظ السيناريو'))}<p>${trial?t('Temporary edit is excluded from scenarios. Save it as C alongside the original pair.','التعديل المؤقت لا يُحفظ ضمن الطريق. احفظه كبديل C بجوار النسختين الأصليتين.') :t('Local only · codes and limits','محلي فقط · الأكواد والحدود')}</p>
 ${trial?action('third',t('Save alternative C','حفظ البديل C')):''}
 ${undo?action('undoWrite',t('Undo last save','تراجع عن آخر حفظ')):''}
 ${action('paper',t('Print','طباعة'))}
 <div class="dvRecovery">${plan.reopen.length?'<p>'+t('For both to arrive, reopen at ','لوصول السيارتين افتح عند ')+plan.reopen.map(km).join(' / ')+'</p>':''}
 </div></section>${view}</div>
 ${page===7?library('scenario'):page===8?library('decision'):''}
 <p class="dvNote">${t('Route factor','معامل الطريق')} ×${routes[s.route].factor} · ${routes[s.route].speed}${t(' km/h',' كم/س')} · ${t('Concept only. Route factor × nominal range, minus 5% for Blade or Ridge. Stops charge to 80%. Luggage is checked separately. Stops add 4 min plus one per 2 percentage points, rounded up. No live data.','محاكاة تصورية. المدى الاسمي × معامل الطريق مع خصم ٥٪ لعجلات بليد أو ريدج. الشحن حتى ٨٠٪. اختبار الأمتعة مستقل. لكل توقف ٤ دقائق ودقيقة لكل نقطتين مئويتين بالتقريب للأعلى. بلا بيانات حية.')}</p>`
 if(partial){
 const panels=host.querySelectorAll('.dvCar')
 target.querySelectorAll('.dvCar').forEach((v,i)=>panels[i].replaceWith(v))
 for(const selector of ['.dvSwitch','.dvRecovery','.dvStatus','.dvStations output','.dvClosures']){
 host.querySelector(selector)?.replaceWith(target.querySelector(selector)!)
 }
 }
 const bar=host.querySelector('.dvSwitch')!
 const copy=host.querySelector('.chosen .dvVerdict')!.cloneNode(true) as HTMLElement
 copy.dir=ar?'rtl':'ltr';bar.append(copy)
 if(msg&&focus!==''&&!partial)host.querySelector('.dvStatus')?.scrollIntoView({block:'nearest'})
 if(focus.startsWith('lock')||focus.startsWith('try'))host.querySelectorAll('details')[active].open=true
 if(focus==='undoTrial')host.querySelectorAll('summary')[active]?.focus({preventScroll:true})
 if(focus&&!partial)host.querySelector<HTMLElement>('#'+focus+', [data-choice="'+focus+'"]')?.focus({preventScroll:true})
 }
 function refresh(focus:string,partial=false){
 try{sessionStorage.setItem(tab,JSON.stringify(state))}catch{msg=t('Tab storage unavailable','تعذر حفظ الجلسة')}
 show(focus,partial)
 }
 let priorRoad:Scenario|undefined
 host.onchange=()=>{priorRoad=undefined}
 host.oninput=ev=>{
 const n=ev.target as HTMLInputElement,id=n.id,k=Number(n.value)
 msg=''
 if(!n.checkValidity()){host.querySelector('.dvStatus')!.textContent=t('Check the highlighted field. Previous valid values shown.','تحقق من الحقل المحدد. تظهر آخر قيم صالحة.');return}
 if(id==='rate'||id==='use'){
 if(n.value==='')delete state[id];else state[id]=k
 }else if(id.startsWith('car')){
 trial=null;state.locks[+id[3]]=[]
 const i=+id[3]
 state.pair[i]=[...new Set([...options,state.pair[i]])][k]
 }else if(id==='route')state.road={...state.road,route:k,closed:[]}
 else if(id==='distance'){priorRoad??=state.road;state.road=stretch(priorRoad,k)}
 else if(id==='start'||id==='reserve')state.road[id]=k
 else if(id==='limit'||id==='cap')state[id]=k
 refresh(id,n.type==='number')
 }
 host.onclick=ev=>{
 const a=(ev.target as Element).closest('button')?.dataset.choice
 if(!a)return
 const invalid=host.querySelector<HTMLInputElement>('input:invalid')
 if(invalid){invalid.reportValidity();return}
 msg=''
 const i=Number(a.at(-1))
 if(a==='list'){host.querySelector('#dvList')?.scrollIntoView();return}
 if(a==='paper'){window.print();return}
 if(a==='undoWrite'&&undo&&commit(undo)){undo=null;msg=t('Last save undone','تم التراجع عن الحفظ')}
 if(a.startsWith('pin')){active=i;save('decision',i)}
 if(a==='third'&&trial)save('decision')
 if(a==='saveRoute')save('scenario')
 if(a.startsWith('load')){
 const row=rows.find(r=>r.id===a.slice(4))
 if(row){
 state=structuredClone(row.plan)
 active=row.thirdIndex??row.choice??0
 trial=row.third?{i:active,code:row.third}:null
 msg=trial?t('C restored. Undo to see the original.','استُعيد البديل C. تراجع لعرض الأصل.'):t('Opened','تم الفتح')
 window.scrollTo(0,0)
 }
 }
 if(a.startsWith('stop')){
 const k=Number(a.slice(4)),closed=state.road.closed??[]
 state.road.closed=stations(state.road).filter(n=>n===k?!closed.includes(n):closed.includes(n))
 }
 if(a==='undoTrial')trial=null
 if(a.startsWith('lock')||a.startsWith('try')){
 const [slot,field,id]=a.replace(/^(lock|try)/,'').split('-')
 active=+slot
 const locks=state.locks[active],k=+field
 if(id&&!locks.includes(k))trial={i:active,code:encode(selectPart(parse(state.pair[active])!,k,id))}
 else if(!id){trial=null;state.locks[active]=locks.includes(k)?locks.filter(n=>n!==k):[...locks,k]}
 }
 if(a.startsWith('cargo'))return cargo(ar,+cross(parse(state.pair[i])!))
 if(a.startsWith('tab'))active=i
 refresh(a)
 }
 show()
 return ()=>({state,active,trial,undo,raw})
}
