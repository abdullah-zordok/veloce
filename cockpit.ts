import {fabricTile} from './weave'
import {fabrics,finishChoice,ambient} from './domain'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

function display(width:number,height:number,art:(c:CanvasRenderingContext2D)=>void){
 const face=document.createElement('canvas')
 face.width=width;face.height=height
 const c=face.getContext('2d')!
 c.fillStyle='#060c12';c.fillRect(0,0,width,height)
 c.lineCap='round';c.lineJoin='round';art(c)
 const texture=new T.CanvasTexture(face)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return texture
}
function cluster(c:CanvasRenderingContext2D){
 c.textAlign='center'
 for(const x of [204,820]){
 for(let j=0;j<=54;j++){
 const a=(.78+j*.0265)*Math.PI
 c.beginPath();c.arc(x,206,156,a,a+.032)
 c.strokeStyle=j>44?'#f64139':j%3?'#506374':'#bfd6e4';c.lineWidth=j%3?6:16;c.stroke()
 }
 c.font='bold 66px Arial';c.fillStyle='#edf6ff';c.fillText(x===204?'P':'EV',x,215)
 c.font='bold 24px Arial';c.fillStyle='#8db1c5';c.fillText(x===204?'PARK':'READY',x,261)
 }
 c.font='bold 164px Arial';c.fillStyle='#fff';c.fillText('0',512,222)
 c.font='bold 30px Arial';c.fillText('km/h',512,268)
 c.fillStyle='#fc3f37';c.fillRect(355,317,311,5)
}
function navigation(c:CanvasRenderingContext2D,x=false){
 c.fillStyle='#11232e';c.fillRect(12,90,1000,425)
 c.save();c.beginPath();c.rect(14,90,996,425);c.clip()
 c.translate(512,280);c.rotate(-.37)
 for(let i=-10;i<11;i++){
 for(let j=-6;j<7;j++){
 c.fillStyle=(i*j)%3?'#1d313e':'#263a45';c.fillRect(i*90,j*76,84,70)
 }}
 c.strokeStyle='#0a1b23';c.lineWidth=116;c.beginPath();c.moveTo(440,-400);c.bezierCurveTo(150,-124,458,30,135,444);c.stroke()
 const road=new Path2D('M-700 -180 L-280 -180 Q-220 -176 -209 -107 L-200 0 L87 0 L87 98 L570 98')
 c.strokeStyle='#8296a3';c.lineWidth=16;c.stroke(road)
 c.strokeStyle='#ff4836';c.lineWidth=11;c.stroke(new Path2D('M-200 -107 L-200 0 L87 0 L87 98 L260 98'))
 c.fillStyle='#fff';c.fill(new Path2D('M-25 -25 L22 0 L-25 25 L-17 0Z'))
 c.fillStyle='#ff493c';c.beginPath();c.arc(-200,-107,23,0,7);c.fill()
 c.restore()
 c.fillStyle='white';c.font='italic bold 40px Arial';c.fillText('VÉLOCE',44,59)
 c.font='bold 30px Arial';c.fillText(x?'V02    /    EV':'V01    /    EV',802,57)
 c.fillStyle='#effaff';c.fillText('21°',54,583);c.fillText('21°',909,583)
 c.font='bold 27px Arial';c.fillText('−      AUTO      +',410,582)
 c.strokeStyle='#63d0ea';c.lineWidth=5;c.beginPath();c.moveTo(54,540);c.lineTo(103,540);c.stroke()
}
export function cockpit(group:T.Group,seat:T.MeshStandardMaterial,x=false){
 type P=[number,number,number]
 const mat=(color:string,metalness=.12,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const satin=mat('#88959e',.89,.19),black=mat('#11161a'),piano=mat('#06090b',.48,.14),insert=mat('#fff',.03,.64)
 const white=new T.MeshBasicMaterial({color:0xc5eaf9}),led=new T.MeshBasicMaterial({color:0xff3227})
 const thread=new T.LineDashedMaterial({color:0xdee7ee,dashSize:.008,gapSize:.004})
 const edge=mat('#c4cdcf',.15,.53)
 const band=new T.MeshBasicMaterial()
 const glow=new T.PointLight(0xffffff,0,1.3)
 glow.position.set(-.398,.735,-.28);group.add(glow)
 const doors=[-1,1].map(sign=>{
 const wash=new T.PointLight(0xffffff,0,.73)
 wash.position.set(.016,.778,sign*.714);group.add(wash)
 return wash
 })
 const grain=display(256,256,c=>{
 let seed=27
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 seed=(seed*16807)%2147483647
 c.fillStyle='hsl(0 0% '+(40+seed%44)+'%)';c.fillRect(x,y,1,1)
 }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(4,4)
 seat.bumpMap=grain;seat.bumpScale=.002;seat.roughness=.43
 black.bumpMap=grain;black.bumpScale=.001
 function add(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);group.add(obj);return obj
 }
 const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.012)=>add(new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
 function pipe(m:T.Material,r:number,...points:P[]){
 return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),32,r,10),m,0,0,0)
 }
 function seam(...points:P[]){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 const g=new T.BufferGeometry().setFromPoints(curve.getPoints(100))
 const l=new T.Line(g,thread)
 l.computeLineDistances();group.add(l)
 }
 function screen(x:number,y:number,z:number,w:number,h:number,map:T.Texture){
 box(satin,x-.017,y,z,.029,h+.017,w+.017,.013)
 box(piano,x-.009,y,z,.018,h+.012,w+.012,.008)
 const obj=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x+.001,y,z)
 obj.rotation.y=Math.PI/2
 }
 // Rear bulkhead, parcel shelf and belt anchors frame the reverse seat camera.
 box(black,1.27,.762,0,.16,.778,2.1,.04)
 box(black,1.11,.346,0,.42,.22,2.1)
 box(black,.935,.514,0,.438,.154,1.86,.066)
 box(black,1.262,1.555,0,.16,.105,2.09)
 for(let n=0;n<5;n++)box(black,1.26,1.17+n*.064,0,.003,.0014,1.92)
 for(const side of [-1,1])box(black,1.274,1.288,side*.937,.152,.549,.284,.05)
 box(black,1.054,1.03,0,.45,.101,2,.038)
 for(const sign of [-1,1]){
 box(black,1.075,.696,sign*.925,.78,.521,.229,.068)
 box(black,.825,1.147,sign*.947,.194,.81,.133,.051).rotation.z=.18
 box(satin,.741,1.26,sign*.878,.077,.102,.042)
 box(black,.719,.95,sign*.85,.023,.612,.048).rotation.x=-sign*.076
 box(black,1.121,.796,sign*.41,.217,.496,.798,.075)
 box(insert,1.096,.793,sign*.402,.226,.418,.615,.062)
 box(seat,1.114,1.078,sign*.438,.169,.194,.337,.052)
 pipe(band,.004,[.702,.801,sign*.846],[.873,.825,sign*.864],[1.12,.832,sign*.888])
 }
 // Dashboard, recessed vents, driver display and navigation
 box(black,-.91,.708,0,.62,.39,2,.09)
 box(insert,-.61,.718,0,.13,.19,1.9,.045)
 box(piano,-.583,.817,0,.084,.085,1.91)
 box(band,-.536,.773,0,.006,.009,1.89)
 seam([-.543,.754,.9],[-.543,.754,0],[-.543,.754,-.9])
 for(const s of [-1,1]){
 for(let j=0;j<3;j++)box(satin,-.539,.80+j*.016,s*.559,.006,.004,.58)
 for(let j=0;j<4;j++)box(black,-.536,.817,s*(.35+j*.135),.013,.067,.012)
 }
 screen(-.534,1.007,.475,.518,.186,display(1024,368,cluster))
 screen(-.467,.892,-.028,.469,.283,display(1024,620,c=>navigation(c,x)))
 // Steering rim, knurled paddles and lower spoke
 const hub:P=[-.268,.76,.454]
 add(new T.TorusGeometry(.176,.022,18,88),black,...hub).rotation.y=Math.PI/2
 add(new T.TorusGeometry(.155,.002,10,80),seat,-.259,.76,.454).rotation.y=Math.PI/2
 box(led,-.267,.937,.454,.046,.046,.014,.006)
 box(satin,-.263,.751,.454,.052,.053,.323,.022)
 box(black,-.25,.754,.454,.074,.114,.152,.048)
 box(satin,-.269,.661,.454,.032,.136,.046)
 box(piano,-.247,.654,.454,.018,.098,.021)
 add(new T.TorusGeometry(.019,.002,8,36),satin,-.211,.761,.454).rotation.y=Math.PI/2
 for(const s of [-1,1]){
 box(piano,-.236,.752,.454+s*.113,.022,.049,.079)
 box(satin,-.326,.801,.454+s*.139,.021,.134,.034)
 for(let j=0;j<3;j++)box(white,-.223,.755,.454+s*(.094+j*.016),.002,.003,.008)
 }
 box(black,-.42,.769,.456,.3,.105,.122)
 // Padded tunnel, rotary selectors and brushed trim
 box(black,0,.302,0,2,.25,2)
 box(seat,.033,.515,0,1.02,.194,.337,.066)
 box(satin,-.055,.614,0,.663,.016,.251)
 box(piano,-.055,.626,0,.654,.014,.236)
 for(const [x,r] of [[-.11,.067],[.06,.044]]){
 add(new T.CylinderGeometry(r,r,.042,60),satin,x,.654,0)
 add(new T.CylinderGeometry(r*.91,r*.91,.009,60),black,x,.676,0)
 add(new T.TorusGeometry(r*.92,.002,8,64),white,x,.68,0).rotation.x=Math.PI/2
 box(led,x-r*.66,.682,0,.015,.003,.006)
 }
 for(let j=0;j<4;j++)box(j===1?led:satin,-.28,.643,-.078+j*.052,.045,.022,.026)
 box(seat,.411,.633,0,.327,.103,.278,.042)
 for(const s of [-1,1]){
 seam([-.36,.607,s*.135],[0,.607,s*.135],[.214,.607,s*.135])
 box(black,0,.647,s*.979,1.6,.519,.178,.06)
 box(insert,.05,.719,s*.899,1.43,.238,.124,.05)
 seam([-.586,.773,s*.835],[0,.773,s*.835],[.697,.773,s*.835])
 pipe(band,.006,[-.56,.796,s*.834],[.04,.80,s*.833],[.65,.795,s*.836])
 pipe(satin,.01,[-.576,.84,s*.854],[.15,.815,s*.844],[.65,.872,s*.87])
 pipe(black,.035,[-.962,.868,s*.942],[-.552,1.28,s*.819],[-.138,1.49,s*.758])
 box(piano,-.164,.691,s*.808,.419,.049,.074)
 box(satin,-.167,.718,s*.81,.24,.009,.022)
 const z=.498*s
 box(black,.33,.478,z,.609,.124,.55,.061)
 for(let j=0;j<5;j++){
 const pad=box(insert,.607+j*.021,.65+j*.104,z,.139,.115,.363,.026)
 pad.rotation.z=-.19
 }
 for(const offset of [-.075,.075])box(satin,.722,1.163,z+offset,.026,.151,.024)
 box(seat,.722,1.268,z,.174,.235,.347,.068)
 box(insert,.644,1.267,z,.046,.142,.239,.022)
 seam([.62,1.222,z-.098],[.619,1.222,z],[.62,1.222,z+.098])
 for(let j=0;j<7;j++)box(insert,.105+j*.071,.559,z,.081,.112,.34,.037)
 for(const side of [-1,1]){
 const zz=z+side*.202
 const back=box(seat,.647,.854,zz,.174,.588,.146,.067)
 back.rotation.z=-.19
 pipe(edge,.003,[.53,.628,zz],[.54,.755,zz],[.57,.927,zz],[.613,1.10,zz])
 seam([.531,.636,zz-side*.022],[.544,.75,zz-side*.022],[.577,.92,zz-side*.022],[.611,1.103,zz-side*.022])
 const bolster=box(seat,.344,.591,zz,.609,.172,.149,.074)
 bolster.rotation.z=.092
 seam([.082,.624,zz],[.142,.658,zz],[.351,.679,zz],[.562,.697,zz])
 pipe(edge,.003,[.083,.606,zz],[.139,.628,zz-side*.052],[.55,.668,zz-side*.053])
 }
 }
 if(x){
 box(satin,-.535,.748,0,.014,.023,1.76)
 box(black,-.519,.859,-.548,.067,.122,.385)
 for(let n=0;n<3;n++)box(satin,-.481,.823+.034*n,-.55,.02,.009,.34)
 for(const side of [-1,1])pipe(satin,.015,[-.29,.649,side*.138],[-.1,.699,side*.138],[.19,.65,side*.138])
 }
 const fill=new T.PointLight(0xe7f4ff,1.25,3)
 fill.position.set(.24,1.39,.08);group.add(fill)
 // Align the repeat to panel distances, independently of box bevel triangles.
 group.children.forEach(obj=>{
 if(!(obj instanceof T.Mesh)||obj.material!==insert)return
 const g=obj.geometry,p=g.getAttribute('position'),uv=[]
 const floor=obj.position.y<.6,door=Math.abs(obj.position.z)>.8
 for(let i=0;i<p.count;i++){
 const world=obj.localToWorld(new T.Vector3().fromBufferAttribute(p,i))
 uv.push((door||floor?world.x:world.z)*3,(floor?world.z:world.y)*3)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 })
 return (ids:string[],night:boolean)=>{
 const state=finishChoice(ids),fabric=state&&fabrics[state.fabric]
 const tile=state?fabricTile(state.fabric):null
 if(insert.map!==tile){insert.map=tile;insert.bumpMap=tile||grain;insert.needsUpdate=true}
 insert.color.set(fabric?fabric.surface:seat.color)
 insert.bumpScale=state?.fabric===2?.012:.002
 insert.roughness=state?.fabric===1?.32:.62
 thread.color.set(fabric?.thread||'#dee7ee')
 edge.color.set(fabric?.thread||'#23282d')
 const scene=ambient(ids,night),power=scene.level/4
 band.color.set(scene.hex).multiplyScalar(power*(night?1.78:1.19))
 glow.color.set(scene.hex);glow.intensity=power*(night?.19:.094)
 for(const wash of doors){
 wash.color.copy(glow.color);wash.intensity=power*(night?.135:.066)
 }
 fill.intensity=night?.74:1.35
 }
}
