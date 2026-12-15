// Fictional grid cells. Each piece keeps one identity across both layouts.
export const bays=[[12,7],[14,10]]
export const pieces=[
 ['Check-in','حقيبة سفر',6,4,'#bc3027'],
 ['Weekender','حقيبة عطلة',5,4,'#087478'],
 ['Board bag','حقيبة ألواح',7,2,'#526075'],
 ['Carry-on','حقيبة مقصورة',4,3,'#a95418'],
 ['Backpack','حقيبة ظهر',3,3,'#335e98'],
 ['Camera case','صندوق كاميرا',4,3,'#566052']
] as const
export type Position={x:number,y:number,turn:boolean}
export type Layout=(Position|null)[]
export type Load={version:1,active:boolean[],layouts:Layout[]}
export function size(i:number,turn=false){
 const [,,w,h]=pieces[i]
 return turn?[h,w]:[w,h]
}
export function fits(model:number,layout:Layout,i:number,pos:Position){
 const {x,y,turn}=pos,[w,h]=size(i,turn),[width,height]=bays[model]
 if(!Number.isInteger(x)||!Number.isInteger(y)||typeof turn!=='boolean'||x<0||y<0||x+w>width||y+h>height)return false
 return !layout.some((other,j)=>{
 if(!other||i===j)return false
 const [a,b]=size(j,other.turn)
 return x<other.x+a&&other.x<x+w&&y<other.y+b&&other.y<y+h
 })
}
export function firstFit(model:number,layout:Layout,i:number){
 const [width,height]=bays[model]
 for(const turn of [false,true])for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 if(fits(model,layout,i,{x,y,turn}))return {x,y,turn}
 }
 return null
}
export function pack(active=pieces.map(()=>true)):Load{
 return {version:1,active:[...active],layouts:bays.map((_,m)=>{
 const layout:Layout=pieces.map(()=>null)
 active.forEach((use,i)=>{if(use)layout[i]=firstFit(m,layout,i)})
 return layout
 })}
}
export function readLoad(raw:string|null):Load|null{
 try{
 const data:Load=JSON.parse(raw||'null')
 if(data.version!==1||!Array.isArray(data.active)||data.active.length!==pieces.length||!data.active.every(x=>typeof x==='boolean')||!Array.isArray(data.layouts)||data.layouts.length!==2)return null
 return data.layouts.every((row,m)=>Array.isArray(row)&&row.length===pieces.length&&row.every((p,i)=>p===null||(data.active[i]&&fits(m,row,i,p))))?data:null
 }catch{return null}
}

export const maxChecks=2_000_000
export const unchanged=(a:Position|null,b:Position|null)=>a===b||!!a&&!!b&&a.x===b.x&&a.y===b.y&&a.turn===b.turn
export function quickWithPins(load:Load,locks:boolean[][]){
 return load.layouts.map((old,m)=>{
 const row=old.map((p,i)=>locks[m][i]?p:null)
 load.active.forEach((on,i)=>{if(on&&!row[i])row[i]=firstFit(m,row,i)})
 return row
 })
}
export function optimize(m:number,active:boolean[],old:Layout,pinned:boolean[],limit=maxChecks){
 const [width,height]=bays[m]
 const indexes=pieces.map((_,k)=>k)
 const mask=(values:unknown[])=>indexes.reduce((n,k)=>values[k]?n|(1<<k):n,0)
 const included=mask(active),loaded=mask(old),fixed=mask(pinned)&loaded
 const bits=(n:number)=>indexes.filter(k=>n&(1<<k))
 const area=pieces.map(p=>p[2]*p[3])
 const cases:{target:number,keep:number,count:number,changes:number}[]=[]
 // Enumerate the loaded set and the subset of original placements retained.
 for(let target=included;target;target=(target-1)&included){
 const ids=bits(target)
 if((target&fixed)!==fixed||ids.length<=bits(loaded).length||ids.reduce((sum,k)=>sum+area[k],0)>width*height)continue
 for(let keep=loaded&target;;keep=(keep-1)&loaded&target){
 if((keep&fixed)===fixed)cases.push({target,keep,count:ids.length,changes:bits(loaded^keep).length})
 if(!keep)break
 }
 }
 cases.sort((a,b)=>b.count-a.count||a.changes-b.changes||a.target-b.target||a.keep-b.keep)
 const places=pieces.map((_,k)=>{
 const list:{p:Position,mask:number,h:number}[]=[]
 for(const turn of [false,true]){
 const [w,h]=size(k,turn)
 if(turn&&w===h)continue
 for(let y=0;y<=height-h;y++)for(let x=0;x<=width-w;x++){
 list.push({p:{x,y,turn},mask:((1<<w)-1)<<x,h})
 }
 }
 return list
 })
 let checks=0
 const fallback=(complete:boolean)=>({layout:old,complete,checks})
 for(const {target,keep} of cases){
 const row=old.map((p,i)=>keep&(1<<i)?p:null)
 const used=new Uint16Array(height)
 for(const i of bits(keep)){
 const p=old[i]!,[w,h]=size(i,p.turn)
 for(let y=p.y;y<p.y+h;y++)used[y]|=((1<<w)-1)<<p.x
 }
 const todo=bits(target^keep).sort((a,b)=>area[b]-area[a]||a-b)
 function search(d:number):boolean{
 if(d===todo.length)return true
 const i=todo[d]
 next:for(const {p,mask,h} of places[i]){
 if(checks>=limit)return false
 checks++
 for(let y=p.y;y<p.y+h;y++)if(used[y]&mask)continue next
 for(let y=p.y;y<p.y+h;y++)used[y]|=mask
 row[i]=p
 if(search(d+1))return true
 row[i]=null
 for(let y=p.y;y<p.y+h;y++)used[y]^=mask
 }
 return false
 }
 if(search(0))return {layout:row,complete:true,checks}
 if(checks>=limit)return fallback(false)
 }
 return fallback(true)
}
