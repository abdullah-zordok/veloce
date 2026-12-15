import {finish} from './finish'
import {cockpit} from './cockpit'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {crossover} from './crossover'
import {items,cross} from './domain'
export function studio(canvas:HTMLCanvasElement){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl)throw Error()
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.01,100)
 const env=document.createElement('canvas');env.width=1024;env.height=512
 const c=env.getContext('2d')!,gradient=c.createLinearGradient(0,0,0,512)
 for(const [p,col] of [[0,'#fafcff'],[.24,'#8a999f'],[.38,'#f4fbff'],[.43,'#838d92'],[.465,'#11151a'],[.53,'#3a4146'],[.68,'#b4bfc7'],[1,'#13181c']] as const)gradient.addColorStop(p,col)
 c.fillStyle=gradient;c.fillRect(0,0,1024,512)
 for(let x=0;x<1024;x+=256){c.fillStyle='#fff';c.fillRect(x,140,210,24);c.fillRect(x+40,202,110,7);c.fillStyle='#15191c';c.fillRect(x,85,26,134)}
 const texture=new T.CanvasTexture(env);texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;scene.environment=texture
 const sun=new T.DirectionalLight(0xffffff,2.2);sun.position.set(-3,6,4);scene.add(sun)
 const mat=(color:string,metalness=.35,roughness=.24)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 const paint=mat('#cb1b15',.52,.18),glass=mat('#0a151e',.85,.11),dark=mat('#151b21'),rubber=mat('#141719',0,.68),rim=mat('#b2bfc5',.84,.19),trim=mat('#080a0c'),seat=mat('#242b30',.05,.55),red=mat('#ef2213')
 const graphics=finish(paint)
 const led=new T.MeshBasicMaterial({color:0xf1ffff}),tail=new T.MeshBasicMaterial({color:0xff2416})
 type M=T.Material
 const body=new T.Group(),wing=new T.Group(),interior=new T.Group(),wheels=[new T.Group(),new T.Group()]
 scene.add(body,interior);body.add(wing,...wheels)
 function mesh(g:T.BufferGeometry,m:M,x=0,y=0,z=0,parent=body){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj}
 const box=(m:M,x:number,y:number,z:number,a:number,b:number,d:number,parent=body,r=.018)=>mesh(new RoundedBoxGeometry(a,b,d,2,r),m,x,y,z,parent)
 type P=[number,number,number]
 function line(m:M,r:number,points:P[],parent=body){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 return mesh(new T.TubeGeometry(path,32,r,7,false),m,0,0,0,parent)}
 function surface(m:M,fn:(u:number,v:number)=>P,n=80,k=16){
 const pos:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
 pos.push(...fn(i/n,j/k))
 let a=i*(k+1)+j
 if(i*j)ix.push(a-k-2,a-k-1,a,a-k-2,a,a-1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();return mesh(geo,m)}
 // Local contact shadows follow the body through the orbit.
 const shadowMap=document.createElement('canvas');shadowMap.width=512;shadowMap.height=256
 const sc=shadowMap.getContext('2d')!
 sc.filter='blur(16px)';sc.fillStyle='#000b';sc.fillRect(59,47,394,162)
 sc.filter='blur(5px)';sc.fillStyle='#000e';sc.fillRect(76,59,360,138)
 for(const x of [129,383])for(const y of [44,212])sc.fillRect(x-24,y-12,48,24)
 mesh(new T.PlaneGeometry(6,2.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowMap),transparent:true,depthWrite:false}),0,0,0).rotation.x=-Math.PI/2
 const bump=(x:number,s:number)=>Math.exp(-x*x/s)
 const width=(x:number)=>.92+.067*bump(x-1.35,.32)+.04*bump(x+1.4,.3)-.13*(x/2.34)**8
 const h=(x:number)=>.858+.052*x-.165*(x/2.35)**6
 const shoulder=(x:number)=>h(x)+.157*bump(x+1.52,.35)+.075*bump(x-1.45,.32)
 const arch=(x:number)=>{let d=Math.abs(Math.abs(x)-1.49);return d<.465?.41+Math.sqrt(.465**2-d*d):.155}
 for(const s of [-1,1]){
 graphics.mapPanel(surface(paint,(u,v)=>{let x=u*4.6-2.3;return [x,h(x)+(shoulder(x)-h(x))*v*v+.048*Math.sin(v*Math.PI),s*v*width(x)]}),'hood')
 graphics.mapPanel(surface(paint,(u,v)=>{let x=u*4.6-2.3;return [x,shoulder(x)*(1-v)+arch(x)*v,s*(width(x)+.034*Math.sin(v*5)-.044*v)]},240),'side')
 for(const x of [-1.49,1.49]){
 const z=s*.86
 for(const [rad,tube,off,m] of [[.338,.092,0,rubber],[.339,.084,.043,rubber],[.327,.017,.119,rim],[.299,.022,.112,dark],[.24,.033,.08,rim],[.064,.019,.14,dark]] as const)
 mesh(new T.TorusGeometry(rad,tube,14,72),m,x,.432,z+s*off)
 mesh(new T.CylinderGeometry(.327,.327,.16,64),trim,x,.432,z).rotation.x=Math.PI/2
 box(red,x+.195,.44,z+s*.11,.077,.254,.038)
 for(let i=0;i<2;i++)for(let j=0;j<(i?10:5);j++){
 let a=Math.PI*2*j/(i?10:5)
 box(i?rim:dark,x+.179*Math.cos(a),.432+.179*Math.sin(a),z+s*.137,.287,i?.032:.118,.035,wheels[i]).rotation.z=a+.18
 if(!i)box(rim,x+.193*Math.cos(a+.18),.432+.193*Math.sin(a+.18),z+s*.159,.252,.017,.012,wheels[i]).rotation.z=a+.37}
 mesh(new T.CylinderGeometry(.061,.061,.028,32),dark,x,.432,z+s*.164).rotation.x=Math.PI/2
 line(trim,.015,Array.from({length:25},(_,i)=>{let t=i*Math.PI/24,X=x+.465*Math.cos(t);return [X,.414+.465*Math.sin(t),s*width(X)] as P}))
 }
 line(dark,.035,[[-1.08,.162,s*.9],[.65,.154,s*.91],[1.12,.24,s*.95]])
 line(trim,.005,Array.from({length:41},(_,j)=>{
 const a=j/40,x=a<.25?-.856+.09*(a*4)**3:a>.75?.60+.17*(1-(4*a-3)**2):-.766+(a-.25)*2.732
 const v=.9*Math.min(1,a*4,4-4*a)
 return [x,shoulder(x)*(1-v)+arch(x)*v,s*(width(x)+.034*Math.sin(v*5)-.044*v+.002)] as P
 }))
 line(dark,.004,Array.from({length:24},(_,j)=>{
 let x=-2.27+1.16*j/23,v=.46+.22*j/23
 return [x,h(x)+(shoulder(x)-h(x))*v*v+.048*Math.sin(v*Math.PI)+.003,s*v*width(x)] as P
 }))
 box(dark,.48,.794,s*.951,.18,.023,.025)
 line(paint,.028,[[-.69,.925,s*.8],[-.69,.999,s*1.02]])
 box(glass,-.67,1.02,s*1.027,.21,.088,.143,body,.043)
 line(dark,.044,[[-2.31,.515,s*.37],[-2.314,.547,s*.738],[-2.18,.625,s*.857],[-2.02,.71,s*.89]])
 line(led,.013,[[-2.355,.526,s*.37],[-2.357,.557,s*.743],[-2.19,.644,s*.887],[-2.026,.728,s*.91]])
 box(trim,-2.308,.329,s*.651,.052,.206,.222)
 for(let j=0;j<3;j++)box(dark,-2.34,.27+.06*j,s*.651,.012,.014,.19)
 box(trim,2.299,.344,s*.54,.08,.235,.42)
 box(dark,1.988,1.016,s*.53,.11,.25,.049,wing)
 }
 for(const s of [-1,1])graphics.mapPanel(surface(paint,(u,v)=>{let x=s*2.3,z=2*u-1;return [x,(1-v)*(h(x)+(shoulder(x)-h(x))*z*z+.048*Math.sin(Math.abs(z)*Math.PI))+.155*v,z*(width(x)-.04*v)]},48,4),'end')
 box(trim,-2.313,.299,0,.055,.235,.956,body,.046)
 for(let j=-10;j<=10;j++)box(dark,-2.342,.297,j*.042,.013,.182,.009)
 for(const s of [-1,1])box(trim,s*2.14,.149,0,.414,.06,1.66)
 box(dark,2.312,.636,0,.051,.14,1.64)
 box(tail,2.343,.657,0,.016,.028,1.57)
 box(trim,2.091,1.138,0,.279,.047,1.96,wing)
 const cabin=(u:number,v:number):P=>{
 const x=-1.18+u*2.94,f=Math.sin(Math.PI*u)**1.4
 return [x,.845+.054*x+.547*f-.036*v*v,v*(.862-.207*f)]}
 surface(glass,(u,v)=>cabin(u,v*2-1))
 const roof=surface(paint,(u,v)=>{let [x,y,z]=cabin(.373+u*.304,v*2-1);return [x,y+.008,z]},32)
 for(const s of [-1,1]){
 surface(glass,(u,v)=>{let [x,y,z]=cabin(u,s);return [x,y*(1-v)+(.863+.052*x)*v,z*(1-v)+s*.9*v]})
 line(paint,.029,Array.from({length:19},(_,i)=>cabin(i/18,s)))
 line(trim,.014,[[-1.1,.809,s*.89],[.23,.88,s*.905],[1.58,.959,s*.9]])
 surface(paint,(u,v)=>{let [x,y,z]=cabin(.645+.355*u,s);return [x+.42*v*(1-u),y*(1-v)+(.87+.054*x)*v,z*(1-v)+s*.921*v+s*.012]})
 line(trim,.024,[cabin(.58,s),[.59,.92,s*.9]])
 }
 const suv=new T.Group(),lounge=new T.Group()
 scene.add(suv,lounge)
 // Both vehicles share the contact shadow, not the body geometry.
 const shadow=body.children.find(node=>node instanceof T.Mesh && node.geometry.type==='PlaneGeometry')!
 suv.add(shadow.clone())
 let updateSUV:ReturnType<typeof crossover>|undefined
 const kicker=new T.DirectionalLight(0xeafaff,0)
 scene.add(kicker)
 const cabins:ReturnType<typeof cockpit>[]=[]
 const ray=new T.Raycaster()
 function markers(angle:number,x:boolean){
 const side=Math.sin(angle)<0?-1:1
 const anchors=x?[new T.Vector3(-2.36,.816,.755*side),new T.Vector3(.46,1.733,.68*side),new T.Vector3(1.465,.46,1.09*side)]:[new T.Vector3(-2.358,.565,.745*side),new T.Vector3(.29,1.401,.672*side),new T.Vector3(1.49,.432,1.042*side)]
 return anchors.map((point,i)=>{
 const projected=point.clone().project(camera)
 ray.set(camera.position,point.clone().sub(camera.position).normalize())
 ray.far=camera.position.distanceTo(point)-.053
 const hidden=(i===2&&Math.abs(camera.position.z)<1.03)||ray.intersectObject(x?suv:body,true).some(hit=>hit.object.parent?.visible)
 return {x:(projected.x+1)/2,y:(1-projected.y)/2,hidden}
 })
 }
 return (ids:string[],angle:number,night:boolean,inside:boolean,detail:boolean|'seat'=false,w=canvas.clientWidth,h=canvas.clientHeight,design=false,lighting=-1)=>{
 if(!w||!h)return
 const x=cross(ids)
 if(x&&!inside){updateSUV??=crossover(suv,paint,glass,graphics.mapPanel);updateSUV(ids)}

 if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);camera.aspect=w/h
 graphics.apply(ids)
 paint.color.set(items(ids)[1].color!);seat.color.set(items(ids)[3].color!)
 if(inside){
 const update=cabins[+x]??=cockpit(x?lounge:interior,seat,x)
 update(ids,night)
 }
 roof.material=ids.includes('tour')?glass:paint;wing.visible=ids.includes('sport')
 body.visible=!inside&&!x;interior.visible=inside&&!x;suv.visible=x&&!inside;lounge.visible=x&&inside;scene.environmentIntensity=night?.48:1.15;sun.intensity=night?.73:2.15
 // Studio presets alter the incident light and reflection direction on the mesh.
 sun.position.set(-3,6,4);sun.color.setHex(0xffffff)
 kicker.intensity=0;scene.environmentRotation.y=0
 if(lighting===0){sun.position.set(-5,6,2);sun.intensity=2.45;scene.environmentIntensity=1.28}
 if(lighting===1){
 sun.position.set(-5,2,-3);sun.color.setHex(0xffaa85);sun.intensity=3.9
 scene.environmentIntensity=.92;scene.environmentRotation.y=.85
 kicker.position.set(4,3,3);kicker.intensity=1.85;kicker.color.setHex(0xc3e4ff)
 }
 if(lighting===2){
 sun.position.set(-4,1,3);sun.color.setHex(0xc5dfff);sun.intensity=1
 scene.environmentIntensity=.63;scene.environmentRotation.y=-.65
 kicker.position.set(2,3,-4);kicker.color.setHex(0x92ddff);kicker.intensity=5
 }
 wheels.forEach((g,i)=>g.visible=i===+(ids[2]==='blade'))
 const a=Math.abs(Math.sin(angle)),b=Math.abs(Math.cos(angle))
 // Fit the projected corners including the near side, even on narrow screens.
 const fit=Math.max((2.38*a+.99*b)*5.02/camera.aspect+Math.abs(2.38*b-.99*a),Math.abs(2.38*a-.99*b)*5.12/camera.aspect+2.38*b+.99*a)
 const dist=Math.max(x?8.74+.27*a:7.55+1.1*a,x?fit*1.035:fit)
 camera.position.set(-Math.cos(angle)*dist,(x?.92:.74)+dist*.133,Math.sin(angle)*dist);camera.lookAt(0,x?.87:.7,0)
 if(inside){
 camera.position.set(1.01,x?1.285:1.19,.01);camera.lookAt(-.55,.828,0)
 if(detail==='seat'){
 camera.position.set(-.306,1.18,.032);camera.lookAt(.45,.956,-.458)
 }else if(detail){camera.position.set(.43,1.161,.135);camera.lookAt(-.419,.861,.244)}
 }
 camera.fov=inside?Math.max(39,2*Math.atan((detail?.625:.686)/camera.aspect)*180/Math.PI):24
 if(inside&&detail==='seat')camera.fov=Math.max(55,2*Math.atan(.5/camera.aspect)*180/Math.PI)
 camera.updateProjectionMatrix();renderer.render(scene,camera)
 if(design&&!inside)return markers(angle,x)
 }
}
