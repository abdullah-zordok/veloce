import {createHash} from 'node:crypto'
import {z} from 'zod'
import {parse,items,cross,groups,crossGroups,specs,total} from '../domain.ts'
import {estimate,lastCharge,scenario} from '../journey.ts'

const build=z.string().max(90).regex(/^[a-z0-9.-]+$/).refine(code=>!!parse(code))
const shot=z.strictObject({scene:z.int().min(0).max(2),light:z.int().min(0).max(2),angle:z.int().min(0).max(7)})
const car=z.strictObject({build,shot:shot.optional()})
const id=z.union([z.literal('demo1'),z.literal('demo2'),z.int().nonnegative()])
const trip=z.strictObject({
 pair:z.tuple([id,id]),
 settings:z.strictObject({route:z.int(),distance:z.int(),start:z.int(),reserve:z.int(),closed:z.array(z.int()).max(21).optional()})
})
const quote=z.strictObject({build,reference:z.string().regex(/^VL-[0-9A-F]{16}$/),usd:z.int().positive()})
const snapshot=z.strictObject({
 version:z.literal(1),active:build,garage:z.array(car).max(200),comparison:z.array(build).max(2),
 trip:trip.nullable(),quotes:z.array(quote).max(205).optional()
})
function checkSize(value:unknown){
 if(Buffer.byteLength(JSON.stringify(value))>512*1024)throw Error('Snapshot too large')
}
function reference(code:string,usd:number){
 return 'VL-'+createHash('sha256').update(code+'|USD|'+usd).digest('hex').slice(0,16).toUpperCase()
}
export function project(input:unknown,previous:unknown|null):{state:unknown;tables:Record<string,unknown[]>}{
 checkSize(input)
 const {quotes:claimed,...data}=snapshot.parse(input)
 const prior=snapshot.safeParse(previous)
 const last=new Map(prior.success?prior.data.quotes?.map(q=>[q.build,q]):[])
 const codes=new Set([data.active,...data.garage.map(c=>c.build),...data.comparison])
 const trip_plans=[]
 if(data.trip){
 const {pair,settings}=data.trip
 const valid=scenario(settings)
 if(!valid||pair[0]===pair[1])throw Error('Invalid route')
 data.trip.settings=valid
 const vehicles=pair.map(key=>{
 const code=key==='demo1'?'1.rs.rosso.blade.fire.sport':key==='demo2'?'2.x.fjord.orbit.slate':data.garage[key]?.build
 if(!code)throw Error('Unknown car')
 codes.add(code)
 const ids=parse(code)!
 const standard=estimate(valid,specs(ids)[2],['blade','ridge'].includes(ids[2]))
 return {build:code,standard,preview:lastCharge(valid,standard)}
 })
 trip_plans.push({settings:valid,pair,vehicles})
 }
 const vehicles=[groups,crossGroups].flatMap((list,i)=>list[0].map(trim=>{
 const [power,acceleration,range]=specs([trim.id])
 return {model:i?'V02':'V01',trim:trim.id,baseUSD:trim.cost,included:trim.included??null,power,acceleration,range}
 }))
 const options=[groups,crossGroups].flatMap((list,i)=>list.slice(1).flatMap((choices,n)=>choices.map(choice=>({
 model:i?'V02':'V01',category:n+1,...choice
 }))))
 const configuration_items:unknown[]=[],quotes:z.infer<typeof quote>[]=[]
 const configurations=[...codes].map(code=>{
 const ids=parse(code)!,model=cross(ids)?'V02':'V01',usd=total(ids)
 const old=last.get(code),ref=reference(code,usd)
 const q=old?.usd===usd&&old.reference===ref?old:{build:code,reference:ref,usd}
 quotes.push(q)
 const equipment=items(ids)
 equipment.forEach((item,category)=>configuration_items.push({build:code,model,category,option:item.id,usd:item.cost}))
 ids.slice(equipment.length).forEach(token=>configuration_items.push({build:code,model,category:token.split('-')[0],option:token,usd:0}))
 return {build:code,model,trim:ids[0],active:code===data.active,comparison:data.comparison.flatMap((c,i)=>c===code?['AB'[i]]:[]),
 garage:data.garage.flatMap((c,i)=>c.build===code?[{slot:i,shot:c.shot??null}]:[]),usd}
 })
 if(claimed&&(claimed.length!==quotes.length||claimed.some((q,i)=>q.build!==quotes[i].build||q.usd!==quotes[i].usd||q.reference!==quotes[i].reference)))throw Error('Invalid quote')
 const state={...data,quotes},tables={vehicles,options,configurations,configuration_items,quotes,trip_plans}
 checkSize(state)
 if(Object.values(tables).reduce((n,rows)=>n+rows.length,0)>2500)throw Error('Too many rows')
 return {state,tables}
}
