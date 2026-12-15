import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,parse,select,total,encode} from '../domain.ts'
test('paint and trim snapshots',()=>{
 const blue=select(initial,1,'ocean')
 assert.equal(total(blue),83900)
 assert.equal(total(select(blue,1,'rosso')),82000)
 const tour=select(blue,4,'tour')
 const rs=select(tour,0,'rs')
 assert.equal(total(tour),86000)
 assert.equal(total(rs),101400)
 assert.deepEqual(rs,['rs','ocean','aero','ink','sport'])
 assert.deepEqual(parse(encode(tour)),tour)
})
test('invalid combinations and prices',()=>{for(const s of ['2.gt.ice.aero.ink','1.gt.ice.aero.ink.sport','1.rs.ice.aero.ink.tour','1.gt.ice.aero.ink.0','1.gt.ice.aero.ink.tour.tour'])assert.equal(parse(s),null)})

test('all 48 sellable builds round-trip without duplicated charges',()=>{
 const keys=new Set()
 for(const [trim,pack,base] of [['gt','',82000],['gt','tour',84100],['rs','sport',99500]]){
 for(const [paint,p] of Object.entries({rosso:0,ice:1450,ocean:1900,carbon:1200})){
 for(const [wheel,w] of Object.entries({aero:0,blade:3200})){
 for(const [seat,s] of Object.entries({ink:0,fire:2400})){
 const build=[trim,paint,wheel,seat,...(pack?[pack]:[])]
 const key=encode(build)
 keys.add(key)
 assert.deepEqual(parse(key),build)
 assert.equal(total(build),base+p+w+s)
 assert.deepEqual(select(build,0,trim),build)
 }}}}
 assert.equal(keys.size,48)
})

import {crossDefault,entry,unpack,loadGarage} from '../domain.ts'
test('V02 pricing and pack matrix, 48 builds',()=>{
 const builds=new Set()
 for(const [trim,pack,price] of [['x','',68500],['x','sky',70400],['xr','trail',79200]]){
 for(const [paint,p] of Object.entries({fjord:0,ice:1450,ember:1750,carbon:1200}))
 for(const [wheel,w] of Object.entries({orbit:0,ridge:2650}))
 for(const [seat,s] of Object.entries({slate:0,pine:1850})){
 const ids=[trim,paint,wheel,seat,...(pack?[pack]:[])]
 builds.add(encode(ids));assert.deepEqual(parse(encode(ids)),ids)
 assert.equal(total(ids),price+p+w+s)
 }
 }
 assert.equal(builds.size,48)
 const sky=select(crossDefault,4,'sky'),xr=select(sky,0,'xr')
 assert.deepEqual(xr,['xr','fjord','orbit','slate','trail'])
 assert.equal(total(sky),70400);assert.equal(total(xr),79200)
 assert.deepEqual(select(xr,4,'trail'),xr)
 for(const key of ['2.xr.fjord.orbit.slate','2.xr.fjord.orbit.slate.sky','2.x.fjord.orbit.slate.trail','1.x.fjord.orbit.slate','2.gt.ice.aero.ink','2.x.rosso.orbit.slate','2.x.ice.blade.slate','2.x.ice.orbit.fire'])assert.equal(parse(key),null)
})
test('garage validates records without accepting prices or mutating old slots',()=>{
 const old=[initial,crossDefault],migrated=loadGarage(null,old)
 assert.equal(migrated.length,2)
 assert.deepEqual(loadGarage(JSON.stringify({version:1,cars:migrated}),[]),migrated)
 assert.deepEqual(loadGarage('{"version":1,"cars":[]}',old),[])
 assert.equal(loadGarage('broken',old),null)
 assert.equal(entry({name:'   ',build:encode(initial)}),null)
 assert.equal(unpack('{"version":2}'),null)
 assert.deepEqual(unpack(JSON.stringify({version:1,name:'  صيف ',build:encode(initial),price:1})),{name:'صيف',build:'1.gt.rosso.aero.ink'})
})

import {boardAngles,validShot} from '../domain.ts'
test('photo metadata remains optional and bounded on old and imported builds',()=>{
 const base={name:'Test',build:encode(initial)}
 assert.deepEqual(entry(base),base)
 for(const shot of [null,{angle:8,scene:0,light:0},{angle:1,scene:3,light:0},{angle:1,scene:1,light:1.5},{angle:'1',scene:0,light:0}]){
 assert.equal(validShot(shot),undefined)
 assert.deepEqual(entry({...base,shot}),base)
 }
 for(let angle=0;angle<8;angle++){
 const list=boardAngles(angle)
 assert.equal(list.length,4);assert.equal(list[0],angle);assert.equal(new Set(list).size,4)
 for(let scene=0;scene<3;scene++)for(let light=0;light<3;light++){
 const shot={angle,scene,light}
 const result=unpack(JSON.stringify({...base,shot,version:1,price:0}))
 assert.deepEqual(result,{...base,shot});assert.equal(total(parse(result.build)),82000)
 }}
})

import {defaults,scenario,estimate,atDistance,readTrip,stations} from '../journey.ts'
test('reserve equality at destination and at a charger is reachable',()=>{
 const s={route:0,start:70,reserve:20,distance:300}
 const exact=estimate(s,600,false)
 assert.equal(exact.remaining,20);assert.equal(exact.minutes,200);assert.equal(exact.stops.length,0)
 assert.deepEqual(stations(s),[100,200])
 const plus=estimate({...s,distance:301},600,false)
 assert.equal(plus.stops.length,1);assert.deepEqual(plus.stops[0],{km:300,before:20,minutes:34})
 assert.equal(atDistance(s,plus,300),80)
})
test('no invented arrival when station or reserve is unreachable',()=>{
 const low={...defaults,start:20,reserve:15}
 const result=estimate(low,580,false)
 assert.equal(result.end,29);assert.equal(result.minutes,null);assert.equal(atDistance(low,result,30),null)
 assert.equal(estimate({...low,start:3},580,false).end,0)
 assert.equal(estimate({...low,start:0,reserve:0},580,false).minutes,null)
})
test('multi-stop journeys respect fixed shared stations and monotonic progress',()=>{
 for(const route of [0,1,2])for(const large of [true,false])for(const range of [510,545,580,620]){
 const s={...defaults,route,distance:1800}
 const r=estimate(s,range,large)
 assert.ok(r.stops.length>1);assert.equal(r.end,1800)
 assert.ok(r.remaining>=15&&r.remaining<=80)
 assert.equal(r.charging,r.stops.reduce((sum,x)=>sum+x.minutes,0))
 r.stops.forEach((o,i)=>{assert.ok(stations(s).includes(o.km));assert.ok(o.km>(r.stops[i-1]?.km||0));assert.ok(o.before>=15);assert.equal(atDistance(s,r,o.km),80)})
 }
})
test('scenario reader rejects damaged records and unsafe limits',()=>{
 for(const bad of [{distance:0},{distance:1801},{reserve:-1},{start:101},{route:3},{route:0.3},{distance:'50'}])assert.equal(scenario({...defaults,...bad}),null)
 const ok={version:1,pair:['demo1','demo2'],settings:defaults}
 assert.deepEqual(readTrip(JSON.stringify(ok)),ok)
 for(const bad of ['bad',JSON.stringify({...ok,pair:['same','same']}),JSON.stringify({...ok,version:5})])assert.equal(readTrip(bad),null)
})

import {pack,readLoad,fits,pieces,firstFit} from '../packing.ts'
test('bays allow edge contact but reject overlap, rotation into luggage and out of bounds',()=>{
 const load=pack(),row=load.layouts[0]
 assert.deepEqual(load.layouts.map(r=>r.filter(Boolean).length),[4,6])
 const at=(x,y,turn=false)=>fits(0,row,0,{x,y,turn})
 assert(at(0,0));assert(!at(1,0));assert(!at(0,0,true));assert(!at(-1,0))
 row[2]=null;assert(at(0,0,true))
 assert(!at(0,2,true));assert(!at(0.5,0))
})
test('64 shared manifests validate both layouts and preserve unavailable space',()=>{
 for(let n=0;n<64;n++){
 const load=pack(pieces.map((_,i)=>Boolean(n&(1<<i))))
 assert.deepEqual(readLoad(JSON.stringify(load)),load)
 load.layouts.forEach((r,m)=>r.forEach((p,i)=>{
 if(!p&&load.active[i])assert.equal(firstFit(m,r,i),null)
 if(!load.active[i])assert.equal(p,null)
 }))
 }
})
test('cargo rejects corrupt, disabled and overlapping entries',()=>{
 for(const raw of [null,'{','{}','null'])assert.equal(readLoad(raw),null)
 const load=pack()
 load.active[0]=false;assert.equal(readLoad(JSON.stringify(load)),null)
 load.active[0]=true;load.layouts[0][1].x=1
 assert.equal(readLoad(JSON.stringify(load)),null)
})

import {artwork,decorate,plain,specs,catalogue} from '../domain.ts'
test('1440 graphic variants preserve equipment, price, range and JSON',()=>{
 let count=0
 for(const base of [initial,crossDefault]){
 const [trim,paint,wheels,cabin,packs]=catalogue(base)
 for(const a of trim)for(const b of paint)for(const c of wheels)for(const d of cabin)for(const e of [null,...packs]){
 const ids=[a.id,b.id,c.id,d.id,...(e?[e.id]:[])]
 if(!parse(encode(ids)))continue
 assert.equal(artwork(ids),null)
 for(let pattern=0;pattern<3;pattern++)for(let ink=0;ink<5;ink++){
 const design=decorate(ids,pattern,ink)
 assert.equal(total(design),total(ids));assert.deepEqual(specs(design),specs(ids))
 const saved=unpack(JSON.stringify({version:1,name:'Lab',build:encode(design)}))
 assert.deepEqual(parse(saved.build),design)
 assert.deepEqual(plain(design),ids)
 assert.deepEqual(artwork(design),{pattern,ink});count++
 }
 }
 }
 assert.equal(count,1440)
})
test('graphics survive trim and pack changes, reject corrupt tokens',()=>{
 const art=decorate(initial,2,4)
 assert.deepEqual(select(select(art,4,'tour'),4,'tour'),art)
 assert.deepEqual(select(art,0,'rs'),['rs','rosso','aero','ink','sport','art-2-4'])
 for(const s of ['art-0-5','art-3-0','art-0-0.tour','art-1-1.art-2-2'])assert.equal(parse(encode(initial)+'.'+s),null)
})


import {upholster,finishChoice} from '../domain.ts'
test('finishes coexist with artwork, packs, both models and base prices',()=>{
 for(const car of [initial,crossDefault,parse('1.rs.ice.blade.fire.sport'),parse('2.xr.ember.ridge.pine.trail')]){
 for(const base of [car,decorate(car,2,4)])for(let f=0;f<3;f++)for(let l=0;l<5;l++){
 const ids=upholster(base,f,l)
 assert.deepEqual(finishChoice(ids),{fabric:f,level:l})
 assert.deepEqual(parse(encode(ids)),ids)
 assert.deepEqual(upholster(ids,null),base)
 assert.deepEqual(artwork(ids),artwork(base))
 assert.equal(total(ids),total(base))
 assert.deepEqual(plain(ids),upholster(car,f,l))
 assert.deepEqual(finishChoice(select(ids,1,'ice')),finishChoice(ids))
 assert.deepEqual(finishChoice(select(ids,0,catalogue(ids)[0][1].id)),finishChoice(ids))
 }
 }
})
test('bad finishes rejected without altering old links or garage',()=>{
 for(const token of ['cab--1-1','cab-3-0','cab-1-5','cab-2-2.cab-1-2','art-1-1.cab-0-1','cab-0-9.art-1-2']){
 const build=encode(initial)+'.'+token
 assert.equal(parse(build),null)
 assert.equal(unpack(JSON.stringify({version:1,name:'invalid',build})),null)
 }
 assert.equal(finishChoice(parse('2.x.fjord.orbit.slate.art-2-4')),null)
 assert.equal(upholster(initial,1,1.5),initial)
})

import {ambient,tune,hasScenes,palette} from '../domain.ts'
test('independent scenes, 3600 pairs preserve prices, equipment and JSON',()=>{
 let n=0
 for(const base of [initial,crossDefault,parse('1.rs.ice.blade.fire.sport.cab-0-0.art-1-2'),parse('2.xr.ember.ridge.pine.trail.cab-2-4.art-0-0')]){
 for(let i=0;i<30;i++)for(let j=0;j<30;j++){
 const day={tone:Math.floor(i/5),level:i%5},night={tone:Math.floor(j/5),level:j%5}
 const ids=tune(tune(base,false,day),true,night)
 assert.equal(ambient(ids,false).hex,palette[day.tone].hex);assert.equal(ambient(ids,false).level,day.level)
 assert.equal(ambient(ids,true).tone,night.tone);assert.equal(ambient(ids,true).level,night.level)
 assert.deepEqual(tune(tune(ids,false,null),true,null),base)
 assert.deepEqual(parse(unpack(JSON.stringify({version:1,name:'Dual',build:encode(ids)})).build),ids)
 assert.equal(total(ids),total(base))
 assert.deepEqual(artwork(ids),artwork(base));assert.deepEqual(finishChoice(ids),finishChoice(base))
 n++
 }
 }
 assert.equal(n,3600)
})
test('legacy defaults, relinking, invalid scene values and changing the cabin',()=>{
 const old=upholster(initial,1,2)
 assert(!hasScenes(old));assert.equal(ambient(old,true).hex,'#ff651d')
 const lit=tune(old,false,{tone:4,level:0})
 const changed=select(upholster(lit,0,4),0,'rs')
 assert.equal(ambient(changed,true).level,4);assert.equal(ambient(changed,true).tone,1)
 assert.equal(ambient(changed,false).level,0);assert.equal(ambient(changed,false).tone,4)
 assert.equal(tune(old,true,{tone:2,level:-1}),old)
 assert.equal(tune(old,true,{tone:6,level:4}),old)
 for(const suffix of ['lit-xx-xx','lit-14-65','lit-50-05','lit-44-xx.lit-24-00','cab-0-4.lit-02-12','lit-a0-24'])assert.equal(parse(encode(initial)+'.'+suffix),null)
})

import {transfer,fields} from '../domain.ts'
test('copy only shared equipment, retain A and B and calculate signed delta',()=>{
 const a=Object.freeze(parse('1.gt.ocean.aero.ink.tour')),b=Object.freeze(parse('2.x.ice.ridge.pine.sky.lit-51-44.cab-2-1.art-2-4'))
 const r=transfer(a,b,fields)
 assert.deepEqual(r.blocked,[2,3,4])
 assert.equal(encode(r.ids),'1.gt.ice.aero.ink.tour.lit-51-44.cab-2-1.art-2-4')
 assert.equal(r.delta,-450)
 assert.equal(transfer(b,a,fields).delta,0)
 assert.equal(encode(transfer(a,b,[]).ids),encode(a))
})
test('trim locks, pack removal and independent lighting',()=>{
 const a=parse('1.rs.ice.blade.fire.sport'),b=upholster(initial,1,4)
 assert.equal(encode(transfer(a,b,[2,3,4]).ids),'1.rs.ice.aero.ink.sport')
 assert.equal(transfer([...initial,'tour'],a,[4]).delta,0)
 assert.equal(transfer([...initial,'tour'],initial,[4]).delta,-2100)
 assert.equal(transfer(a,b,[6]).ids.at(-2),'lit-02-02')
 assert.equal(transfer(a,b,[7]).ids.at(-1),'lit-24-24')
})
test('all transfer subsets return valid builds',()=>{
 const list=[initial,crossDefault,parse('1.rs.carbon.blade.fire.sport.cab-1-3'),parse('2.xr.ice.ridge.pine.trail.lit-xx-23.art-1-2')]
 for(const a of list)for(const b of list)for(let n=0;n<128;n++){
 const r=transfer(a,b,fields.filter(k=>n&(1<<(k-1))))
 assert.deepEqual(parse(encode(r.ids)),r.ids)
 assert.equal(r.ids[0],a[0]);assert.equal(total(a)+r.delta,total(r.ids))
 }
})


import {impact,stretch} from '../journey.ts'
test('closures, exact reserve and a single recovery',()=>{
 const s={...defaults,distance:600,start:70,reserve:20,closed:[100,200]}
 assert.equal(impact(s,600,false).current.stops[0].km,300)
 const fail=impact({...s,closed:[100,200,300]},600,false)
 assert.equal(fail.current.minutes,null);assert.equal(fail.delta,null)
 assert.equal(fail.current.end,300);assert.equal(fail.rescue,100)
 assert.equal(impact({...s,distance:300},600,false).current.minutes,200)
 const all=impact({...defaults,closed:stations(defaults)},510,true)
 assert.equal(all.rescue,undefined);assert.equal(all.current.stops.length,0)
 assert.equal(impact({...defaults,distance:80},510,true).delta,0)
})
test('shared outages affect cars independently and never discharge at a stop',()=>{
 const s={...defaults,closed:[200]}
 const a=impact(s,510,true),b=impact(s,620,false)
 assert.ok(a.removed.includes(200));assert.ok(a.added.includes(100));assert.equal(a.delta,a.current.minutes-a.open.minutes)
 assert.equal(b.delta,0);assert.deepEqual(b.removed,[])
 const high=estimate({...defaults,start:100,closed:[200,300,400,500]},620,false)
 assert.equal(high.end,527);assert.equal(high.stops.length,0)
})
test('saved closures and trimmed distances',()=>{
 const settings={...defaults,closed:[100,400]}
 const saved={version:1,pair:['demo1','demo2'],settings}
 assert.deepEqual(readTrip(JSON.stringify(saved)),saved)
 assert.deepEqual(stretch(settings,400).closed,[100])
 assert.deepEqual(stretch(settings,10).closed,[])
 for(const closed of [[100,100],[820],[900],[1],null,'100',['100']])assert.equal(scenario({...settings,closed}),null)
})

import {sharedPlan} from '../journey.ts'
const pair12=[[510,true],[620,false]]
test('joint plan with ties, exact reserve, one success and impossible start',()=>{
 const short={route:0,distance:400,reserve:20,start:70,closed:[100,200,300]}
 const tie=sharedPlan(short,[[600,false],[600,false]])
 assert.deepEqual(tie.reopen,[100])
 assert.equal(tie.after[0].minutes,tie.after[1].minutes)
 assert.deepEqual(sharedPlan({...short,distance:300,closed:[100,200]},[[600,false],[600,false]]).reopen,[])
 const one=sharedPlan({...defaults,closed:[100,200]},pair12)
 assert.equal(one.before[0].minutes,null);assert.notEqual(one.before[1].minutes,null)
 assert.equal(one.reopen.length,1)
 const stuck=sharedPlan({...defaults,start:15},pair12)
 assert.equal(stuck.after,null);assert.equal(stuck.required,36)
 const long={...defaults,route:1,distance:1800}
 const result=sharedPlan({...long,closed:stations(long)},pair12)
 assert.ok(result.reopen.length>2);assert.ok(result.after.every(x=>x.minutes!==null))
})
test('compare minimum with exhaustive subsets on three short roads',()=>{
 for(const route of [0,1,2])for(const start of [20,55,95]){
 const s={...defaults,route,distance:570,start}
 const sites=stations(s)
 for(let mask=0;mask<2**sites.length;mask++){
 const closed=sites.filter((_,i)=>mask>>i&1)
 let minimum=Infinity
 for(let n=0;n<2**closed.length;n++){
 const remaining=closed.filter((_,j)=>n>>j&1)
 if(pair12.every(v=>estimate({...s,closed:remaining},...v).minutes!==null))minimum=Math.min(minimum,closed.length-remaining.length)
 }
 const plan=sharedPlan({...s,closed},pair12)
 assert.equal(plan.after?plan.reopen.length:Infinity,minimum)
 assert.deepEqual(sharedPlan({...s,closed},pair12.slice().reverse()).reopen,plan.reopen)
 }
 }
})

import {pairSummary,printRows} from '../domain.ts'
test('comparison board validates slots, price direction, privacy and ties',()=>{
 const a=parse('1.gt.ocean.aero.ink'),b=parse('2.x.ice.ridge.slate')
 assert.equal(pairSummary([],true),null)
 assert.equal(pairSummary([a],true),null)
 assert.equal(pairSummary([a,[]],true),null)
 assert.deepEqual(pairSummary([a,b],true),{prices:[83900,72600],more:'A',difference:11300})
 assert.equal(pairSummary([b,a],true).more,'B')
 assert.deepEqual(pairSummary([a,b],false),{prices:null,more:null,difference:null})
 const tie=pairSummary([a,decorate(a,2,1)],true)
 assert.equal(tie.more,null);assert.equal(tie.difference,0)
 assert.equal(printRows(b,false)[1],'Ridge 21″')
 assert.notEqual(printRows(b,true)[0],printRows(b,false)[0])
})

import {optimize,unchanged,quickWithPins} from '../packing.ts'
test('five-piece coupe recovery, deterministic locks, layout validation and budget',()=>{
 const {active,layouts}=pack(pieces.map((_,i)=>i!==1)),old=layouts[0],pins=pieces.map(()=>false)
 const res=optimize(0,active,old,pins)
 assert.equal(res.layout.filter((p,i)=>old[i]&&!unchanged(old[i],p)).length,1)
 assert.equal(res.layout[2].turn,true)
 assert.equal(old[5],null);assert.equal(res.layout.filter(Boolean).length,5);assert(res.complete)
 assert.deepEqual(res,optimize(0,active,old,pins))
 assert(res.layout.every((p,i)=>!p||fits(0,res.layout,i,p)))
 assert(!optimize(0,active,old,pins,1).complete)
 for(const i of [0,2,3,4]){
 const one=pins.map((_,k)=>k===i)
 assert.deepEqual(optimize(0,active,old,one).layout[i],old[i])
 assert.deepEqual(quickWithPins({active,layouts},[one,pins])[0][i],old[i])
 }
 assert.deepEqual(optimize(0,active,old,old.map(Boolean)).layout,old)
})
test('small independent coordinate enumeration minimizes movement after count',()=>{
 const empty=pieces.map(()=>null)
 for(const ids of [[0,2],[1,4],[3,5],[0,3],[0,1]]){
 const [a,b]=ids,active=pieces.map((_,i)=>ids.includes(i))
 const old=empty.slice();old[a]={x:3,y:1,turn:false}
 for(const locked of [true,false]){
 const pins=empty.map((_,i)=>i===a&&locked)
 let best=10
 const coords=i=>{
 const ps=[]
 for(const turn of [true,false]){
 const w=pieces[i][turn?3:2],h=pieces[i][turn?2:3]
 for(let x=0;x+w<=12;x++)for(let y=0;y+h<=7;y++)ps.push({x,y,w,h,turn})
 }
 return ps
 }
 for(const p of coords(a))for(const q of coords(b)){
 if(p.x<q.x+q.w&&q.x<p.x+p.w&&p.y<q.y+q.h&&q.y<p.y+p.h)continue
 const moved=p.x!==3||p.y!==1||p.turn
 if(!locked||!moved)best=Math.min(best,Number(moved))
 }
 const answer=optimize(0,active,old,pins)
 assert(answer.complete);assert.equal(answer.layout.filter(Boolean).length,best===10?1:2)
 assert.equal(!unchanged(answer.layout[a],old[a]),best===1)
 }
 }
})

import {budgetPlan,budgetAmount,items} from '../domain.ts'
test('whole dollar limits in Arabic and English with invalid inputs',()=>{
 for(const text of ['٨٩٬٥٠٠','89,500','۸۹۵۰۰','89 500'])assert.equal(budgetAmount(text),89500)
 for(const text of ['','-1','2.4','2,4','89..0','abc','1000000000','2e4'])assert.equal(budgetAmount(text),null)
 assert.equal(budgetAmount('٠'),0)
})
test('minimum changes then smallest sufficient reduction, locks and no upgrades',()=>{
 const gt=parse('1.gt.ocean.blade.fire.tour.lit-42-53.cab-1-3.art-1-0')
 assert.deepEqual(budgetPlan(gt,91600,[]).best.ids,gt)
 assert.equal(budgetPlan(gt,89500,[]).best.cost,89500)
 assert.deepEqual(budgetPlan(gt,89000,[]).best.changes,[2])
 const locked=budgetPlan(gt,89000,[1,2])
 assert.equal(locked.best.cost,87100)
 assert.equal(encode(locked.best.ids),'1.gt.ocean.blade.ink.lit-42-53.cab-1-3.art-1-0')
 assert.equal(budgetPlan(gt,87000,[1,2]).shortfall,100)
 assert.equal(budgetPlan(gt,81999,[]).best,null)
 assert.equal(budgetPlan(gt,91000,[]).best.cost,90900)
})
test('budget catalogue exhaustive oracle for every trim and legal equipment',()=>{
 for(const trim of ['gt','rs','x','xr']){
 const catalogueFor=catalogue([trim]),pool=[]
 const v=trim.startsWith('x')?'2':'1'
 for(const a of catalogueFor[1])for(const b of catalogueFor[2])for(const c of catalogueFor[3])for(const p of [null,...catalogueFor[4]]){
 const row=parse([v,trim,a.id,b.id,c.id,p?.id].filter(Boolean).join('.'))
 if(row)pool.push(row)
 }
 for(const row of pool)for(const locks of [[],[1],[2,3],[1,2,3,4]])for(const gap of [0,1,321,2500,4900,12000]){
 const max=total(row)-gap
 const legal=pool.filter(option=>[1,2,3,4].every(i=>row[i]===option[i]||!locks.includes(i)&&(items(option)[i]?.cost??0)<(items(row)[i]?.cost??0)))
 const changed=option=>[1,2,3,4].filter(k=>option[k]!==row[k]).length
 const expected=legal.filter(option=>total(option)<=max).sort((a,b)=>changed(a)-changed(b)||total(b)-total(a))[0]
 const result=budgetPlan(row,max,locks)
 assert.equal(result.minimum,Math.min(...legal.map(total)))
 assert.equal(result.best?.cost,expected?total(expected):undefined)
 if(expected){assert.equal(result.best.changes.length,changed(expected));assert(legal.some(o=>encode(o)===encode(result.best.ids)))}
 }
 }
})

import {lastCharge} from '../journey.ts'
test('final charge preserves baseline and only changes the last leg',()=>{
 for(const [n,b,k,target] of [[510,true,800,19.2],[620,false,700,34.4]]){
 const base=estimate(defaults,n,b),copy=structuredClone(base),out=lastCharge(defaults,base)
 assert.deepEqual(base,copy)
 assert.equal(out.stops.at(-1).km,k);assert.equal(out.stops.at(-1).target,target)
 assert.deepEqual(out.stops.slice(0,-1),base.stops.slice(0,-1))
 assert.equal(atDistance(defaults,out,k),target)
 assert.equal(out.minutes,base.minutes-base.charging+out.charging)
 }
})
test('reserve equality, no stop, closed station, no saving after minute rounding',()=>{
 const run=(distance,closed=[])=>{
 const s={...defaults,start:65,distance,closed}
 return lastCharge(s,estimate(s,400,false))
 }
 assert.equal(run(200).stops.length,0)
 assert.equal(run(460).remaining,15)
 assert.equal(run(460).stops.at(-1).target,80)
 assert.equal(run(459).minutes,estimate({...defaults,start:65,distance:459},400,false).minutes)
 assert.equal(run(459).stops.at(-1).minutes,run(460).stops.at(-1).minutes)
 assert.equal(run(460,[200]).stops.at(-1).km,300)
 assert.equal(run(460,[100,200]).minutes,null)
})
test('rounded departure always covers the remaining distance',()=>{
 for(const route of [0,1,2])for(const [n,b] of [[510,true],[620,false],[580,false],[545,true]])for(let distance=10;distance<=1800;distance+=3){
 const s={...defaults,route,distance},base=estimate(s,n,b),out=lastCharge(s,base),last=out.stops.at(-1)
 if(!last||out.minutes===null)continue
 const need=15+(distance-last.km)*100/base.range
 assert(last.target<=80&&last.target>=need-1e-9&&last.target-need<.1-1e-9)
 assert(out.remaining>=15&&out.minutes<=base.minutes)
 assert.equal(last.minutes,4+Math.ceil((last.target-last.before)/2-1e-7))
 assert(Math.abs(atDistance(s,out,distance)-out.remaining)<1e-9)
 }
})
