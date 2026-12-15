import {entry,parse,loadGarage,type Entry} from './domain'
import {readTrip,type Scenario} from './journey'

type Slot=number|'demo1'|'demo2'
type Copy={
 version:1,active:string,garage:Omit<Entry,'name'>[],comparison:string[],
 trip:{pair:Slot[],settings:Scenario}|null,
 quotes?:{build:string,reference:string,usd:number}[]
}
const garageKey='veloce-garage-v1',compareKey='veloce-1',tripKey='veloce-route-1'
function check(value:unknown):asserts value{
 if(!value)throw Error('422')
}
export function captureWorkspace(active:string){
 const raw=localStorage.getItem(garageKey)
 const comparison=JSON.parse(localStorage.getItem(compareKey)??'[]')
 check(Array.isArray(comparison)&&comparison.length<=2&&comparison.every(parse)&&parse(active))
 const cars=loadGarage(raw,comparison.map(x=>parse(x)!))
 check(cars&&cars.length<=200)
 const tripRaw=localStorage.getItem(tripKey),saved=readTrip(tripRaw)
 check(tripRaw===null||saved)
 const pair=saved?.pair.map((id):Slot=>{
 if(id==='demo1'||id==='demo2')return id
 const index=cars.findIndex(c=>'g:'+c.name===id)
 check(index>=0)
 return index
 })
 return {version:1,active,comparison,garage:cars.map(({build,shot})=>shot?{build,shot}:{build}),
 trip:saved&&pair?{pair,settings:saved.settings}:null} satisfies Copy
}

// Stage all writes first. Roll back the affected keys if a storage quota fails.
export function installWorkspace(copy:Copy|null,lang:string){
 const updates:[Storage,string,string|null][]=[]
 const local=(key:string,v:unknown)=>updates.push([localStorage,key,v===null?null:JSON.stringify(v)])
 if(copy){
 check(copy.version===1&&parse(copy.active)&&copy.comparison.length<=2&&copy.comparison.every(parse))
 const prior=loadGarage(localStorage.getItem(garageKey),[])??[]
 const used=new Set<string>()
 const cars=copy.garage.map((row,i)=>{
 const match=prior.find(c=>c.build===row.build&&!used.has(c.name.toLowerCase()))
 let name=match?.name??'VÉLOCE '+(i+1)
 while(used.has(name.toLowerCase()))name+='·'
 used.add(name.toLowerCase())
 const car=entry({...row,name})
 check(car)
 return car
 })
 local(garageKey,{version:1,cars})
 local(compareKey,copy.comparison)
 const saved=copy.trip?readTrip(JSON.stringify({version:1,settings:copy.trip.settings,pair:copy.trip.pair.map(id=>{
 if(id==='demo1'||id==='demo2')return id
 check(Number.isInteger(id)&&cars[id])
 return 'g:'+cars[id].name
 })})):null
 check(!copy.trip||saved)
 local(tripKey,saved)
 }else{
 for(const key of [garageKey,compareKey,tripKey])local(key,null)
 }
 for(const i of [0,1])updates.push([sessionStorage,'veloce-draft-'+i,null])
 const old=updates.map(([store,key])=>store.getItem(key))
 let done=0
 try{
 for(const [store,key,v] of updates){
 if(v===null)store.removeItem(key);else store.setItem(key,v)
 done++
 }
 const query=new URLSearchParams({lang})
 if(copy)query.set('c',copy.active)
 history.replaceState(null,'',(copy?'/garage':'/')+'?'+query)
 }catch(e){
 while(done){
 const [store,key]=updates[--done],v=old[done]
 if(v===null)store.removeItem(key);else store.setItem(key,v)
 }
 throw e
 }
}
export function quoteSummary(copy:Copy,ar:boolean){
 const byCode=new Map(copy.quotes?.map(q=>[q.build,q]))
 const labels=[ar?'التصميم الحالي':'Current',...copy.comparison.map((_,i)=>'AB'[i])]
 const codes=[copy.active,...copy.comparison]
 copy.garage.forEach(({build},i)=>{
 if(codes.includes(build))return
 codes.push(build)
 labels.push((ar?'الجراج':'Garage')+' #'+(i+1))
 })
 const lines=codes.map((code,i)=>{
 const q=byCode.get(code)!
 return labels[i]+' · \u2066'+q.reference+' · $'+q.usd.toLocaleString('en-US')+'\u2069'
 })
 return [ar?'عروض تجريبية بالدولار':'Concept quotes in USD',...lines,
 (ar?'نسخ الجراج دون الأسماء الخاصة':'Garage builds without private names')+' · '+copy.garage.length,
 ...(copy.trip?[ar?'تم تضمين الرحلة المحفوظة':'Saved trip included']:[])].join('\n')
}

