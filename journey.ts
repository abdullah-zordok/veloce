// Fictional scenario model. Distances are in km, charge in percentage points.
export const routes=[
 {speed:90,factor:1,spacing:100,length:820},
 {speed:70,factor:.78,spacing:85,length:610},
 {speed:105,factor:.9,spacing:135,length:1240}
]
export type Scenario={route:number,distance:number,start:number,reserve:number,closed?:number[]}
export type Stop={target?:number,km:number,before:number,minutes:number}
export type Estimate={range:number,stops:Stop[],end:number,remaining:number,minutes:number|null,charging:number}
export const defaults:Scenario={route:0,distance:820,start:75,reserve:15}
export function scenario(raw:unknown):Scenario|null{
 if(!raw||typeof raw!=='object')return null
 const {route,distance,start,reserve}=raw as Scenario
 if(![route,distance,start,reserve].every(Number.isInteger)||!routes[route]||distance<10||distance>1800||start<0||start>100||reserve<0||reserve>40)return null
 const s={route,distance,start,reserve},closed=(raw as Scenario).closed
 if(closed===undefined)return s
 const valid=stations(s)
 if(!Array.isArray(closed)||closed.length>valid.length||new Set(closed).size!==closed.length||!closed.every(k=>valid.includes(k)))return null
 return {...s,closed:valid.filter(k=>closed.includes(k))}
}
export function stations(s:Scenario){
 const every=routes[s.route].spacing
 return Array.from({length:Math.floor((s.distance-1)/every)},(_,i)=>(i+1)*every)
}
const epsilon=1e-7
export function estimate(s:Scenario,nominal:number,large:boolean):Estimate{
 if(!scenario(s)||!Number.isFinite(nominal)||nominal<=0)throw RangeError('Invalid scenario')
 const route=routes[s.route],range=nominal*route.factor*(large?.95:1)
 const active=stations(s).filter(k=>!s.closed?.includes(k))
 const stops:Stop[]=[]
 let km=0,charge=s.start,charging=0
 while(km<s.distance){
 const end=km+Math.max(0,charge-s.reserve)*range/100
 if(end+epsilon>=s.distance){
 const remaining=Math.max(s.reserve,charge-(s.distance-km)*100/range)
 return {range,stops,end:s.distance,remaining,charging,minutes:Math.round(s.distance*60/route.speed+charging)}
 }
 // A fixed 80% charge must extend reach, never discharge the vehicle.
 const next=active.filter(k=>k<=end+epsilon&&k>km&&k+(80-s.reserve)*range/100>end+epsilon).at(-1)??0
 if(next<=km)return {range,stops,end,remaining:Math.min(charge,s.reserve),minutes:null,charging}
 const before=Math.max(s.reserve,charge-(next-km)*100/range)
 const minutes=sessionMinutes(before,80)
 stops.push({km:next,before,minutes});charging+=minutes
 km=next;charge=80
 }
 throw Error('Invalid distance')
}
const sessionMinutes=(before:number,target:number)=>4+Math.ceil((target-before)/2-epsilon)

// Only change the final charge, using the already resolved range and itinerary.
export function lastCharge(s:Scenario,base:Estimate):Estimate{
 const last=base.stops.at(-1)
 if(base.minutes===null||!last)return base
 const leg=s.distance-last.km
 // Catalogue ranges (incl. route and wheel factors) are exact to 0.001 km.
 const meters=Math.round(base.range*1000)
 const tenths=Math.ceil(leg*1000000/meters)
 const target=Math.min(80,s.reserve+tenths/10)
 const minutes=sessionMinutes(last.before,target)
 const saved=last.minutes-minutes
 return {...base,stops:[...base.stops.slice(0,-1),{...last,minutes,target}],
 remaining:Math.max(s.reserve,target-leg*100/base.range),
 charging:base.charging-saved,minutes:base.minutes-saved}
}
export function atDistance(s:Scenario,e:Estimate,km:number){
 if(km>e.end+epsilon)return null
 const prev=e.stops.filter(stop=>stop.km<=km).at(-1)
 return Math.max(0,(prev?prev.target??80:s.start)-(km-(prev?.km||0))*100/e.range)
}
export type SavedTrip={version:1,settings:Scenario,pair:string[]}
export function readTrip(raw:string|null):SavedTrip|null{
 if(!raw)return null
 try{
 const {version,pair,settings}=JSON.parse(raw),validated=scenario(settings)
 if(version!==1||!validated||!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||!pair.every(n=>typeof n==='string'&&n.length>0&&n.length<=48))return null
 return {version:1,pair,settings:validated}
 }catch{return null}
}

export function stretch(s:Scenario,distance:number):Scenario{
 const next={...s,distance}
 return {...next,closed:stations(next).filter(k=>s.closed?.includes(k))}
}
export function impact(s:Scenario,nominal:number,large:boolean){
 const current=estimate(s,nominal,large),open=estimate({...s,closed:[]},nominal,large)
 const changes=(a:Estimate,b:Estimate)=>a.stops.map(x=>x.km).filter(k=>!b.stops.some(x=>x.km===k))
 const delta=current.minutes===null||open.minutes===null?null:current.minutes-open.minutes
 const rescue=current.minutes===null&&open.minutes!==null?s.closed?.find(k=>
 estimate({...s,closed:s.closed!.filter(x=>x!==k)},nominal,large).minutes!==null):undefined
 return {current,open,delta,rescue,added:changes(current,open),removed:changes(open,current)}
}

export type VehicleRange=[nominal:number,large:boolean]
type Chain={count:number,hops:number,parent:number}
export function sharedPlan(s:Scenario,vehicles:VehicleRange[]):{before:Estimate[],after:Estimate[]|null,open?:Estimate[],required:number|null,reopen:number[]}{
 if(vehicles.length!==2)throw RangeError('Two vehicles required')
 const run=(v:Scenario)=>vehicles.map(args=>estimate(v,...args))
 const before=run(s),closed=s.closed??[]
 if(before.every(r=>r.minutes!==null))return {before,after:before,reopen:[],required:null}
 // Every leg available to the shorter range is also possible for the longer
 // one. Both use the same reserve, starting charge and fixed charge target.
 const range=Math.min(...before.map(x=>x.range))
 const nodes=[0,...stations(s),s.distance],last=nodes.length-1
 const cost:Chain[]=[{count:0,hops:0,parent:-1}]
 for(let j=1;j<=last;j++){
 let best:Chain={count:Infinity,hops:Infinity,parent:-1}
 const fee=closed.includes(nodes[j])?1:0
 for(let i=0;i<j;i++){
 const reach=nodes[i]+range*Math.max(0,(i===0?s.start:80)-s.reserve)/100
 if(nodes[j]>reach+epsilon)continue
 const count=cost[i].count+fee,hops=cost[i].hops+1
 if(count<best.count||(count===best.count&&hops<best.hops))best={count,hops,parent:i}
 }
 cost.push(best)
 }
 if(cost[last].parent<0){
 const open=run({...s,closed:[]})
 // Smallest integer starting charge with all open, without editing the inputs.
 let lo=s.start+1,hi=101
 while(lo<hi){
 const mid=Math.floor((lo+hi)/2)
 if(run({...s,closed:[],start:mid}).every(r=>r.minutes!==null))hi=mid
 else lo=mid+1
 }
 return {before,after:null,reopen:[],open,required:lo<=100?lo:null}
 }
 const reopen:number[]=[]
 for(let j=cost[last].parent;j>0;j=cost[j].parent)if(closed.includes(nodes[j]))reopen.unshift(nodes[j])
 const after=run({...s,closed:closed.filter(k=>!reopen.includes(k))})
 if(after.some(r=>r.minutes===null))throw Error('Inconsistent shared plan')
 return {before,after,reopen,required:null}
}
