export type Choice={id:string,en:string,ar:string,cost:number,color?:string,requires?:string,excludes?:string,included?:string}
function item(id:string,en:string,ar:string,cost:number,color?:string):Choice{return {id,en,ar,cost,color}}
export const groups:Choice[][]=[
[item('gt','V01 GT','V01 GT',82000),{...item('rs','V01 RS','V01 RS',99500),included:'sport'}],
[item('rosso','Corsa red','أحمر السباق',0,'#cb1b15'),item('ice','Glacier silver','فضي جليدي',1450,'#bac7d3'),item('ocean','Atlantic blue','أزرق أطلسي',1900,'#005677'),item('carbon','Carbon black','أسود كربوني',1200,'#262c31')],
[item('aero','Aero 20″','إيرو ٢٠ بوصة',0),item('blade','Blade 21″','بليد ٢١ بوصة',3200)],
[item('ink','Graphite','جرافيت',0,'#252b31'),item('fire','Red leather','جلد أحمر',2400,'#af211b')],
[{...item('tour','Touring · glass roof','الرحلات · سقف زجاجي',2100),excludes:'rs'},{...item('sport','Sport · rear wing','رياضية · جناح خلفي',0),requires:'rs'}]]
export const initial=['gt','rosso','aero','ink']
export const crossDefault=['x','fjord','orbit','slate']
export const crossGroups:Choice[][]=[
[item('x','V02 X','V02 X',68500),{...item('xr','V02 XR','V02 XR',79200),included:'trail'}],
[item('fjord','Fjord green','أخضر المضيق',0,'#14766b'),item('ice','Glacier silver','فضي جليدي',1450,'#bac7d3'),item('ember','Ember orange','برتقالي جمري',1750,'#d54a13'),item('carbon','Carbon black','أسود كربوني',1200,'#262c31')],
[item('orbit','Orbit 19″','أوربت ١٩ بوصة',0),item('ridge','Ridge 21″','ريدج ٢١ بوصة',2650)],
[item('slate','Slate textile','نسيج صخري',0,'#475862'),item('pine','Forest leather','جلد أخضر',1850,'#165444')],
[{...item('sky','Sky · panorama','سماء · بانوراما',1900),requires:'x'},{...item('trail','Trail · roof rack','دروب · حامل سقف',0),requires:'xr'}]]
export const cross=(ids:string[])=>ids[0]==='x'||ids[0]==='xr'
export const catalogue=(ids:string[])=>cross(ids)?crossGroups:groups
export const specs=(ids:string[])=>({gt:[420,3.8,580],rs:[550,3.1,510],x:[295,5.6,620],xr:[390,4.4,545]} as Record<string,number[]>)[ids[0]]
export const motifs=[
 {en:'Slipstream',ar:'انسياب',path:'M3 74L146 16H236L65 74Z M84 74L238 25V32L117 74Z M6 62L135 16H111Z'},
 {en:'Prism',ar:'منشور',path:'M4 70L78 10H119L45 70Z M59 70L121 19L153 46L173 31L222 70H179L150 53L122 73L103 58L87 70Z M153 10H235L192 44Z'},
 {en:'Pulse',ar:'نبض',path:'M4 53H48L75 16H110L68 74H4Z M84 74L126 16H159L117 74Z M133 74L175 16H236V37H194L167 74Z'}
]
export const inks=[
 {en:'Frost',ar:'ثلجي',hex:'#f8fcff'},{en:'Onyx',ar:'فحمي',hex:'#10161b'},
 {en:'Signal',ar:'برتقالي',hex:'#ff6a19'},{en:'Lagoon',ar:'فيروزي',hex:'#28edda'},
 {en:'Solar',ar:'شمسي',hex:'#ffcf12'}
]
export function artwork(ids:string[]){
 const match=/^art-([0-2])-([0-4])$/.exec(ids.at(-1)||'')
 return match?{pattern:+match[1],ink:+match[2]}:null
}
export const plain=(ids:string[])=>artwork(ids)?ids.slice(0,-1):ids
export const fabrics=[
 {en:'Tide',ar:'مدّ',surface:'#146e73',thread:'#86f9e1',light:'#1cf9db',note:'Teal twill · mint thread',arabic:'نسيج بترولي مائل · خيط نعناعي'},
 {en:'Ember',ar:'جمر',surface:'#8f3621',thread:'#ffad5a',light:'#ff651d',note:'Perforated leather · copper thread',arabic:'جلد مثقّب · خيط نحاسي'},
 {en:'Glacier',ar:'جليد',surface:'#405675',thread:'#c9edff',light:'#439bff',note:'Diamond quilting · silver thread',arabic:'تبطيط معيّنات · خيط فضّي'}
]
export function finishChoice(ids:string[]){
 const token=plain(ids).at(-1)||''
 const parts=/^cab-([0-2])-([0-4])$/.exec(token)
 return parts?{fabric:+parts[1],level:+parts[2]}:null
}
const bodyOptions=(ids:string[])=>finishChoice(ids)?plain(ids).slice(0,-1):plain(ids)
export const palette=[
 {en:'Glacial',ar:'قطبي',hex:'#c5eaf9'},
 {en:'Reef',ar:'مرجان',hex:'#1cf9db'},
 {en:'Cinder',ar:'جمرة',hex:'#ff651d'},
 {en:'Azure',ar:'لازوردي',hex:'#439bff'},
 {en:'Cherry',ar:'كرزي',hex:'#ff2134'},
 {en:'Amber',ar:'كهرمان',hex:'#ffa514'}
]
export type Light={tone:number,level:number}
function lightTokens(ids:string[]){
 return /^lit-(xx|[0-5][0-4])-(xx|[0-5][0-4])$/.exec(bodyOptions(ids).at(-1)||'')
}
export const hasScenes=(ids:string[])=>!!lightTokens(ids)
const equipment=(ids:string[])=>hasScenes(ids)?bodyOptions(ids).slice(0,-1):bodyOptions(ids)
export function ambient(ids:string[],night:boolean){
 const token=lightTokens(ids)?.[night?2:1],base=finishChoice(ids)
 const linked=!token||token==='xx'
 const tone=linked?(base?base.fabric+1:0):+token[0]
 const level=linked?(base?.level??2):+token[1]
 return {tone,level,linked,...palette[tone]}
}
export function tune(ids:string[],night:boolean,value:Light|null){
 if(value&&(!Number.isInteger(value.tone)||!palette[value.tone]||!Number.isInteger(value.level)||value.level<0||value.level>4))return ids
 const pair=lightTokens(ids)?.slice(1)??['xx','xx']
 pair[+night]=value?String(value.tone)+value.level:'xx'
 const next=equipment(ids),suffix=ids.slice(bodyOptions(ids).length)
 return [...next,...(pair.every(v=>v==='xx')?[]:['lit-'+pair.join('-')]),...suffix]
}
export function lightName(ids:string[],night:boolean,ar:boolean){
 const scene=ambient(ids,night)
 return scene[ar?'ar':'en']+' · '+scene.level*25+'%'
}
export function upholster(ids:string[],fabric:number|null,level=3){
 const next=bodyOptions(ids).slice(),a=artwork(ids)
 if(fabric!==null){
 if(!Number.isInteger(fabric)||!fabrics[fabric]||!Number.isInteger(level)||level<0||level>4)return ids
 next.push('cab-'+fabric+'-'+level)
 }
 return a?decorate(next,a.pattern,a.ink):next
}
export function fabricName(ids:string[],ar:boolean){
 const f=finishChoice(ids)
 return f?fabrics[f.fabric][ar?'ar':'en']+(hasScenes(ids)?'':' · '+f.level*25+'%'):ar?'أصلي':'Original'
}
export function decorate(ids:string[],pattern:number,ink:number){
 if(!Number.isInteger(pattern)||!Number.isInteger(ink)||!motifs[pattern]||!inks[ink])return ids
 return [...plain(ids),'art-'+pattern+'-'+ink]
}
export function artName(ids:string[],ar:boolean){
 const a=artwork(ids),lang=ar?'ar':'en'
 return a?motifs[a.pattern][lang]+' · '+inks[a.ink][lang]:ar?'بلا رسم':'No graphic'
}
export function parse(x:unknown){
 if(typeof x!=='string'||x.length>90)return null
 const [v,...all]=x.split('.'),ids=equipment(all),list=catalogue(ids)
 if(all.includes('lit-xx-xx')||v!==(cross(ids)?'2':'1')||ids.length<4||ids.length>5||ids.some((id,i)=>!list[i].some(o=>o.id===id)))return null
 const pack=list[4].find(o=>o.id===ids[4]),included=list[0].find(o=>o.id===ids[0])?.included
 if((pack?.requires&&pack.requires!==ids[0])||pack?.excludes===ids[0]||(included&&included!==ids[4]))return null
 return all
}
export const encode=(ids:string[])=>(cross(ids)?'2.':'1.')+ids.join('.')
export function select(ids:string[],i:number,id:string){
 const next=equipment(ids).slice(),list=catalogue(ids)
 if(!list[i]?.some(o=>o.id===id))return ids
 if(i===0&&id!==ids[0]){
 next.length=4
 const included=list[0].find(o=>o.id===id)?.included
 if(included)next.push(included)
 }
 if(i===4&&next[i]===id)next.pop()
 else next[i]=id
 return parse(encode([...next,...ids.slice(equipment(ids).length)]))??ids
}
export const items=(ids:string[])=>equipment(ids).map((id,i)=>catalogue(ids)[i].find(o=>o.id===id)!)
export const total=(ids:string[])=>items(ids).reduce((s,o)=>s+o.cost,0)
export type Shot={scene:number,light:number,angle:number}
export function validShot(v:unknown):Shot|undefined{
 if(!v||typeof v!=='object')return
 const {scene,light,angle}=v as Shot
 if([scene,light,angle].every(Number.isInteger)&&scene>=0&&scene<3&&light>=0&&light<3&&angle>=0&&angle<8)return {scene,light,angle}
}
export function boardAngles(first:number){
 return [...new Set([first,1,2,3,5])].slice(0,4)
}
export type Entry={name:string,build:string,shot?:Shot}
export function entry(input:unknown):Entry|null{
 if(!input||typeof input!=='object')return null
 const {name,build}=input as Entry
 if(typeof name!=='string'||!name.trim()||name.length>40||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name)||!parse(build))return null
 const shot=validShot((input as Entry).shot)
 return {name:name.trim(),build,...(shot?{shot}:{})}
}
export function unpack(text:string){
 try{const data=JSON.parse(text);return data?.version===1?entry(data):null}catch{return null}
}
export function loadGarage(raw:string|null,old:string[][]):Entry[]|null{
 if(raw===null)return old.map((ids,i)=>({name:'VÉLOCE '+(i?'B':'A'),build:encode(ids)}))
 try{
 const data=JSON.parse(raw)
 if(data.version!==1||!Array.isArray(data.cars))return null
 const cars=data.cars.map(entry)
 return cars.every(Boolean)?cars:null
 }catch{return null}
}
// Model and trim stay fixed. The final two fields are finish and the lighting pair.
export const fields=[1,2,3,4,5,6,7]
export function transfer(base:string[],source:string[],chosen:number[]){
 const a=equipment(base),b=equipment(source)
 const blocked=fields.filter(k=>{
 if(k>4||a[k]===b[k])return false
 const trial=a.slice()
 if(b[k])trial[k]=b[k];else trial.pop()
 return !parse(encode(trial))
 })
 const take=(k:number)=>chosen.includes(k)&&!blocked.includes(k)
 let ids=base.slice()
 for(const k of [1,2,3,4]){
 if(take(k)&&a[k]!==b[k])ids=select(ids,k,b[k]??a[k])
 }
 if(take(5)){
 const art=artwork(source)
 ids=art?decorate(ids,art.pattern,art.ink):plain(ids)
 }
 if(take(6)){
 const f=finishChoice(source)
 ids=upholster(ids,f?.fabric??null,f?.level)
 }
 // A linked light depends on upholstery. Pin its appearance only when needed.
 if(take(6)||take(7)){
 const lights=take(7)?source:base
 for(const dark of [false,true]){
 const scene=ambient(lights,dark),automatic=ambient(tune(ids,dark,null),dark)
 ids=tune(ids,dark,scene.linked&&scene.tone===automatic.tone&&scene.level===automatic.level?null:scene)
 }
 }
 return {ids,blocked,delta:total(ids)-total(base)}
}

export function pairSummary(pair:string[][],prices:boolean){
 if(pair.length!==2||!pair.every(ids=>Array.isArray(ids)&&parse(encode(ids))))return null
 if(!prices)return {prices:null,more:null,difference:null}
 const values=pair.map(total)
 return {prices:values,more:values[0]===values[1]?null:values[0]>values[1]?'A':'B',difference:Math.abs(values[0]-values[1])}
}
export function printRows(ids:string[],ar:boolean){
 const parts=items(ids),lang=ar?'ar':'en'
 return [parts[1][lang],parts[2][lang],parts[3][lang],fabricName(ids,ar),parts[4]?.[lang]??(ar?'أساسي':'Standard'),artName(ids,ar),lightName(ids,false,ar)+' / '+lightName(ids,true,ar)]
}

export function budgetAmount(input:string){
 const text=input.trim().replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)-(d<'۰'?1632:1776)))
 if(!/^(?:\d+|\d{1,3}(?:[,٬ ]\d{3})+)$/.test(text))return null
 const value=Number(text.replace(/[,٬ ]/g,''))
 return Number.isSafeInteger(value)&&value<=999999999?value:null
}
export function budgetPlan(ids:string[],cap:number,locks:number[]){
 if(!parse(encode(ids))||!Number.isSafeInteger(cap)||cap<0)throw RangeError('Invalid budget')
 const parts=items(ids),list=catalogue(ids)
 const choices=[1,2,3,4].map(i=>{
 const current=parts[i]
 if(!current||locks.includes(i)||!current.cost)return [current]
 const cheaper=list[i].filter(x=>x.cost<current.cost)
 return i===4?[current,...cheaper,undefined]:[current,...cheaper]
 })
 const candidates:{ids:string[],cost:number,changes:number[]}[]=[]
 const extra=ids.slice(parts.length)
 for(const paint of choices[0])for(const wheels of choices[1])for(const cabin of choices[2])for(const pack of choices[3]){
 const next=parse(encode([ids[0],paint!.id,wheels!.id,cabin!.id,...(pack?[pack.id]:[]),...extra]))
 if(!next)continue
 const changed=[paint,wheels,cabin,pack].flatMap((value,k)=>value?.id===parts[k+1]?.id?[]:[k+1])
 candidates.push({ids:next,cost:total(next),changes:changed})
 }
 const minimum=Math.min(...candidates.map(v=>v.cost))
 const feasible=candidates.filter(v=>v.cost<=cap).sort((a,b)=>a.changes.length-b.changes.length||b.cost-a.cost)
 return {minimum,shortfall:Math.max(0,minimum-cap),best:feasible[0]??null}
}
