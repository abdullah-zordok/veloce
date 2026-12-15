import {ambient,lightName,palette} from './domain'
import {drawing} from './drawing'
import './ambient.css'

export function lightSummary(ids:string[],ar:boolean){
 return [false,true].map(n=>{
 const s=ambient(ids,n)
 return `<span class="lightChip"><i style="--lit:${s.hex};opacity:${s.level?1:.22}"></i>${n?(ar?'ليل':'Night'):(ar?'نهار':'Day')} <bdi>${s.level*25}%</bdi></span>`
 }).join('')
}
export function studioPanel(ids:string[],night:boolean,compare:boolean,ar:boolean){
 const t=(en:string,arabic:string)=>ar?arabic:en
 const s=ambient(ids,night),other=ambient(ids,!night)
 const name=(n:boolean)=>n?t('Night','ليل'):t('Day','نهار')
 const same=s.tone===other.tone&&s.level===other.level&&!other.linked
 return `<div class="lightStudio">
 <div class="row"><h2>${t('Ambient lighting','إضاءة المقصورة')}</h2><button data-do="materials">${t('Finishes','الخامات')} ↗</button></div>
 <div class="periods">${[false,true].map(n=>{
 const c=ambient(ids,n)
 return `<button data-do="period${+n}" aria-pressed="${n===night}" style="--lit:${c.hex}"><i style="opacity:${c.level?1:.15}"></i><span>${name(n)}<small>${lightName(ids,n,ar)}</small></span></button>`
 }).join('')}</div>
 <button data-do="twin" aria-pressed="${compare}"><span aria-hidden="true">◐</span>${compare?t('Single view','عرض منفرد'):t('Compare day & night','قارن النهار والليل')}</button>
 <div class="row lampTitle"><strong>${t('Strip colour','لون الشريط')}</strong><small role="status">${s.linked?t('Automatic','تلقائي'):s[ar?'ar':'en']} · ${name(night)}</small></div>
 <div class="tones">${palette.map((c,k)=>`<button data-do="tone${k}" aria-pressed="${s.tone===k}"><i style="--lit:${c.hex}"></i>${c[ar?'ar':'en']}</button>`).join('')}</div>
 <div class="row lampTitle"><strong>${t('Intensity','الشدّة')}</strong><small>${t('Included','مشمول')}</small></div>
 <div class="dimmer">${[0,1,2,3,4].map(k=>`<button data-do="glow${k}" aria-pressed="${s.level===k}">${k?k*25+'%':t('Off','إيقاف')}</button>`).join('')}</div>
 <div class="row lightActions"><button data-do="cloneScene" ${same?'disabled':''}>${night?t('Copy to day','نسخ إلى النهار'):t('Copy to night','نسخ إلى الليل')}</button><button data-do="autoScene" ${s.linked?'disabled':''}>${t('Restore automatic','استعادة التلقائي')}</button></div>
 </div>`
}

// A single renderer exposes two frames. Sliding only changes the clip.
export function illuminatePair(stage:HTMLElement,ids:string[],detail:boolean|'seat',canvas:HTMLCanvasElement,draw:ReturnType<typeof import('./model').studio>|undefined){
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 const layers=[false,true].map((night,i)=>{
 const layer=document.createElement('div')
 layer.className='exposure '+(night?'moon':'sun')
 if(draw){
 draw(ids,0,night,true,detail,w,h)
 if(i===0){
 const snap=document.createElement('canvas')
 snap.width=canvas.width;snap.height=canvas.height
 snap.getContext('2d')!.drawImage(canvas,0,0)
 layer.append(snap)
 }else layer.append(canvas)
 }else layer.innerHTML=drawing(ids,0,night,true,'lamp'+i,detail)
 return layer
 })
 stage.replaceChildren(...layers)
}
