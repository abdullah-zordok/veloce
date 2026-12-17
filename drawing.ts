import {items,cross,artwork,motifs,inks,finishChoice,fabrics,ambient} from './domain'
export function wheelGraphic(id:string,x=0){const count=id==='ridge'?12:id==='orbit'?6:id==='blade'?10:5;return `<g transform="translate(${x} 234)"><circle r="58" fill="#111417"/><circle r="44" stroke="#89949c" stroke-width="4" fill="#23292e"/>${Array.from({length:count},(_,j)=>`<path d="M-6 0 L-3 -42 H${count>6?4:16} L6 0" fill="#aab5bd" transform="rotate(${j*360/count})"/>`).join('')}<circle r="10" fill="#101416"/></g>`}
export function drawing(ids:string[],a:number,night:boolean,inside:boolean,key='v',detail:boolean|'seat'=false){
const [,p,w,i]=items(ids),side=Math.abs(Math.sin(a))>.45,back=Math.cos(a)<0
const state=finishChoice(ids),fabric=state&&fabrics[state.fabric]
const accent=fabric?.surface||i.color,stitch=fabric?.thread||'#dde5ee',lighting=ambient(ids,night),strip=lighting.hex
const textile=`<defs><pattern id="${key}cloth" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${accent}"/>${state?.fabric===1?'<circle cx="5" cy="5" r="1.6" fill="#15191e"/>':state?'<path stroke="'+stitch+'" stroke-opacity=".45" d="M0 10L10 0'+(state.fabric===2?'M0 0L10 10':'M0 5L5 0M5 10L10 5')+'"/>':''}</pattern></defs>`
const ribbon=`<g opacity="${lighting.level/4*(night?1:.84)}" stroke="${strip}" fill="none"><path d="M40 157H760" stroke-width="28" opacity=".18"/><path d="M40 157H760" stroke-width="7"/></g>`
if(inside&&detail==='seat')return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 350">${textile}<rect width="800" height="350" fill="${night?'#081320':'#26343e'}"/>${ribbon}
${[193,510].map(x=>`<g transform="translate(${x} 7)"><rect x="40" width="108" height="68" rx="20" fill="${i.color}"/><rect x="0" y="65" width="190" height="220" rx="39" fill="${i.color}"/><rect x="34" y="79" width="122" height="173" rx="20" fill="url(#${key}cloth)"/><rect x="-11" y="259" width="212" height="74" rx="22" fill="${i.color}"/><rect x="26" y="265" width="138" height="61" rx="14" fill="url(#${key}cloth)"/><path stroke="${stitch}" stroke-dasharray="4 3" fill="none" stroke-width="2" d="M23 254V100Q23 74 51 74H134Q167 74 167 100V254M10 270V320M177 270V320"/></g>`).join('')}</svg>`
const decal=artwork(ids)
const print=(transform:string)=>decal?`<path data-graphic="${decal.pattern}" transform="${transform}" fill="${inks[decal.ink].hex}" d="${motifs[decal.pattern].path}"/>`:''
const wheel=(x:number)=>wheelGraphic(w.id,x)

return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${inside&&detail?'72 65 475 239':'0 0 800 350'}"><defs><linearGradient id="${key}" x2="0" y2="1"><stop stop-color="white"/><stop offset=".22" stop-color="${p.color}"/><stop offset=".57" stop-color="${p.color}"/><stop offset=".91" stop-color="black"/><stop offset="1" stop-color="${p.color}"/></linearGradient></defs>
<ellipse cx="400" cy="285" rx="360" ry="16" opacity=".25"/>
${inside?`<rect x="40" y="76" width="720" height="255" rx="55" fill="#151b20"/>${textile}<path d="M40 145H760V245H40Z" fill="url(#${key}cloth)"/>${ribbon}<path d="M43 172H757" stroke="${stitch}" stroke-width="2" stroke-dasharray="5 3"/><rect x="132" y="62" width="171" height="73" rx="8" fill="#06111b"/><text x="217" y="104" fill="white" text-anchor="middle" font-size="20">0 km/h</text><rect x="350" y="106" width="162" height="110" stroke="#56636c" fill="#0c1013"/><path stroke="#ddd" d="M370 130h100m-100 20h120m-120 20h86"/><circle cx="215" cy="210" r="91" fill="none" stroke="${i.color}" stroke-width="23"/><path stroke="#59636a" stroke-width="26" d="M120 180h190m-95 0v90"/>`:cross(ids)?side?`
<path fill="url(#${key})" d="M48 251V155L196 131 299 53Q424 39 634 59L737 125 754 252Z"/>
<path fill="#101a21" d="M220 130L313 65Q475 51 625 69L710 132Z"/>
<path stroke="#172029" stroke-width="10" d="M395 60V133M558 62V130M233 250H570"/>
<path stroke="white" stroke-width="7" d="M53 207V163H117M68 162V207"/>
<path stroke="#ef2616" stroke-width="8" d="M677 146H739V184"/>
<path stroke="#161c21" stroke-width="6" d="M307 49H598${ids.includes('trail')?'M324 50V34H580V50':''}"/>
${ids.includes('sky')?'<path stroke="#354650" stroke-width="10" d="M337 54H573"/>':''}
${print('translate(251 151) scale(1.29 .98)')}
${wheel(184)}${wheel(624)}`:`
<rect x="203" y="143" width="394" height="150" rx="22" fill="#12171a"/>
<path fill="url(#${key})" d="M188 254V130L233 114L266 42H534L567 114L612 130V254Z"/>
<path fill="#142029" d="M246 120L276 52H524L554 120Z"/>
<path stroke="${back?'#ff2416':'white'}" stroke-width="8" fill="none" d="M212 218V152H588V218M233 155V218M567 155V218"/>
${print("translate(302 156) scale(.82 .5)")}
<path fill="#11181d" d="M255 239V202H545V239Z"/>`:side?`
<path fill="url(#${key})" d="M41 254L48 203Q60 165 244 146Q422 19 613 123L737 151L760 241L690 262H79Z"/>
<path fill="#111b22" d="M270 146Q420 34 588 128L467 138L460 98V139Z"/>
<path stroke="#0c1013" stroke-width="9" d="M243 259H563${ids.includes('sport')?'M650 112H754L705 137':''}"/>
<path fill="${night?'white':'#d6ebf8'}" d="M55 202L159 170L125 195Z"/><path fill="#ff3424" d="M735 162l-84 -12 86 28Z"/>
<path fill="#05090c" opacity=".5" d="M251 227L565 168L512 217Z"/>
${ids.includes('tour')?'<path stroke="#10171d" stroke-width="8" d="M382 92Q441 77 511 94"/>':''}
${print('translate(251 151) scale(1.29 .98)')}
${wheel(184)}${wheel(624)}`:`
<rect x="201" y="161" width="398" height="128" rx="32" fill="#13171c"/>
<path fill="url(#${key})" d="M180 260L190 155L240 135L292 64Q400 48 508 64L560 135L610 155L620 260Z"/>
<path fill="#13202a" d="M254 136L299 70Q400 58 501 70L546 136Z"/>
<path stroke="${back?'#ff2117':'white'}" stroke-width="8" d="M212 167L336 183${back?'H464':'M464 183'}L588 167"/>
${print("translate(330 138) scale(.58 .45)")}
<path fill="#101619" d="M215 255L231 210H569L585 255Z"/>`}</svg>`
}
