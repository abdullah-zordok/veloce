import {stations,type Scenario,type Estimate} from './journey'

// Synthetic landscape. No geographic coordinates or outside map data.
const paths=[
 'M73 192 C143 190 121 106 228 128 S338 245 440 194 S479 112 561 137 S633 231 719 181 S833 54 927 86',
 'M73 78 Q127 208 209 168 T346 214 C471 249 357 54 469 81 S541 212 611 190 S721 75 779 119 S824 237 927 195',
 'M73 212 L210 138 Q248 115 305 139 L453 201 Q492 219 548 191 L737 91 Q797 61 927 95'
]
export function terrain(canvas:HTMLCanvasElement,s:Scenario,results:Estimate[],cursor:number,proposed:number[]=[],preview=false){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio)
 if(!w||!h)return
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 const c=canvas.getContext('2d')!
 c.setTransform(d*w/1000,0,0,d*h/300,0,0)
 const color=['#24424b','#28453e','#4a3731'][s.route]
 c.fillStyle=color;c.fillRect(0,0,1000,300)
 function area(path:string,fill:string){c.fillStyle=fill;c.fill(new Path2D(path))}
 if(s.route===0){
 area('M0 0H1000V26Q805 13 732 82Q647 143 527 79Q405 39 319 82Q168 38 0 85Z','#0a657a')
 area('M0 0H1000V13Q801 1 730 67Q645 125 527 63Q405 23 319 66Q168 22 0 69Z','#125166')
 area('M0 274Q122 202 227 260T467 270T768 256T1000 227V300H0Z','#0e6276')
 }else if(s.route===1){
 area('M0 250Q89 181 166 221T353 131Q554 48 711 31L845 0H0Z','#39594c')
 area('M0 300Q120 210 281 275T601 231T1000 247V300Z','#163739')
 }else{
 area('M0 181Q212 55 505 110T1000 76V0H0Z','#6b493a')
 area('M0 282Q320 152 480 239T839 221T1000 163V300H0Z','#82513e')
 }
 c.lineWidth=.8;c.strokeStyle='#d9f2f32b'
 for(let j=-15;j<38;j++){
 c.beginPath()
 for(let i=-25;i<=1025;i+=4){
 const y=j*12+32*Math.sin(i*.014+j*.2+s.route)+24*Math.cos(i*.022-j*.21)+18*Math.sin(i*.005+j*.13)
 c.lineTo(i,y)
 }
 c.stroke()
 }
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 path.setAttribute('d',paths[s.route])
 const length=path.getTotalLength(),road=new Path2D(paths[s.route])
 c.lineCap='round';c.lineJoin='round'
 function line(color:string,width:number){c.strokeStyle=color;c.lineWidth=width;c.stroke(road)}
 line('#07151cbc',13);line('#eff7f9',6)
 const limit=Math.max(...results.map(r=>r.end))
 c.setLineDash([length*Math.min(cursor,limit)/s.distance,length+1]);line('#f44b38',6);c.setLineDash([])
 c.setTransform(d,0,0,d,0,0)
 const point=(km:number)=>{const pt=path.getPointAtLength(km/s.distance*length);return [pt.x*w/1000,pt.y*h/300]}
 const dot=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 const dense=w<500&&stations(s).length>12
 const size=dense?1.5:w<500?4:6
 for(const km of stations(s)){
 const [x,y]=point(km),a=results[0].stops.some(o=>o.km===km),b=results[1].stops.some(o=>o.km===km)
 dot(x,y,size+2,'#162731');dot(x,y,size,'#dae8ed')
 if(s.closed?.includes(km))continue
 if(a||b){
 dot(x,y,size+4,'#f5f9fa');dot(x,y,size+2,a?'#cb1b15':'#00737e')
 if(a&&b){c.fillStyle='#00737e';c.beginPath();c.arc(x,y,size+2,-Math.PI/2,Math.PI/2);c.fill()}
 }
 }
 for(const km of [0,s.distance]){
 const [x,y]=point(km)
 const nearest=stations(s).at(-1)
 const [nx,ny]=point(nearest??0)
 const shift=km&&nearest?Math.max(0,23-Math.hypot(nx-x,ny-y)):0
 const dx=Math.min(w-9,x+shift)
 if(shift){c.strokeStyle='white';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(dx,y);c.stroke()}
 dot(dx,y,8,'white');dot(dx,y,5,'#0c151c');dot(dx,y,2,'white')
 }
 const [x,y]=point(Math.min(limit,cursor))
 if(!proposed.length){dot(x,y,14,'#ffffff44');dot(x,y,9,'#fff');dot(x,y,6,'#ed321c')}
 for(const k of s.closed??[]){
 const [cx,cy]=point(k),r=size+3
 if(proposed.includes(k)){
 dot(cx,cy,r+(dense?2.7:4),'#072328');dot(cx,cy,r+2,'#48f2cf')
 c.strokeStyle='#062429';c.lineWidth=dense?1.6:2.3;c.beginPath()
 c.moveTo(cx-r*.56,cy);c.lineTo(cx+r*.56,cy);c.moveTo(cx,cy-r*.56);c.lineTo(cx,cy+r*.56);c.stroke()
 continue
 }
 dot(cx,cy,r+2,'#10171d');dot(cx,cy,r,'#ff9357')
 c.strokeStyle='#10171d';c.lineWidth=2;c.beginPath()
 for(const n of [-1,1]){c.moveTo(cx-r*.42,cy+n*r*.42);c.lineTo(cx+r*.42,cy-n*r*.42)}
 c.stroke()
 }
 if(preview)results.forEach((r,i)=>{
 const last=r.stops.at(-1)
 if(!last||r.minutes===null)return
 const [x,y]=point(last.km)
 // Keep both labels below the route captions and separate on shared stops.
 const dy=i?h-14:w>=500&&y<90?Math.min(h-42,y+37):Math.max(w>=500?64:42,y-30)
 const dx=Math.abs(y-dy)<18?Math.max(12,x-23):x
 c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.stroke()
 dot(dx,dy,11,'white');dot(dx,dy,9.5,i?'#00616c':'#bc1912')
 c.font='bold 12px Arial';c.textAlign='center';c.fillStyle='white';c.fillText('AB'[i],dx,dy+4)
 })
}
