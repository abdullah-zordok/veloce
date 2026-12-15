import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export function crossover(body:T.Group,paint:T.Material,glass:T.Material,mapPanel:ReturnType<typeof import('./finish').finish>['mapPanel']){
 type V=[number,number,number]
 const mat=(color:string,metalness=.4,roughness=.36)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const trim=mat('#101619'),tyre=mat('#14191c',.04,.7),steel=mat('#b7c5cf',.83,.22),black=mat('#06090b')
 const white=new T.MeshBasicMaterial({color:0xecffff}),red=new T.MeshBasicMaterial({color:0xff2414})
 const rack=new T.Group(),rims=[new T.Group(),new T.Group()]
 body.add(rack,...rims)
 function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,parent=body){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj}
 function box(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,r=.015,parent=body){
 return mesh(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z,parent)}
 function tube(m:T.Material,r:number,points:V[]){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),40,r,8),m)}
 function sheet(m:T.Material,f:(u:number,v:number)=>V,n=60,k=12){
 const pos:number[]=[],ix:number[]=[]
 for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
 pos.push(...f(i/n,j/k));const a=i*(k+1)+j
 if(i*j)ix.push(a-k-2,a-k-1,a,a-k-2,a,a-1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return mesh(g,m)}
 const waist=(x:number)=>1.114+.036*x-.09*(x/2.32)**6
 const width=(x:number)=>.986-.115*(x/2.32)**8+.038*Math.exp(-((Math.abs(x)-1.465)**2)/.19)
 const low=(x:number)=>{const d=Math.abs(Math.abs(x)-1.465);return d<.496?.461+Math.sqrt(.496**2-d*d):.244}
 const side=(x:number,v:number,s:number):V=>[x,waist(x)*(1-v)+low(x)*v,s*(width(x)+.02*Math.sin(6*v)-.024*v)]
 mapPanel(sheet(paint,(u,v)=>{const x=u*4.64-2.32,z=v*2-1;return [x,waist(x)+.056*(1-z**4),z*width(x)]}),'hood',true)
 const rail:V[]=[[-1.238,1.087,.921],[-.62,1.57,.801],[-.327,1.66,.775],[.988,1.673,.771],[1.61,1.632,.789],[2.192,1.145,.895]]
 const curve=new T.CatmullRomCurve3(rail.map(p=>new T.Vector3(...p)))
 for(const s of [-1,1]){
 mapPanel(sheet(paint,(u,v)=>side(u*4.64-2.32,v,s),280),'side',true)
 mapPanel(sheet(paint,(u,v)=>{
 const x=s*2.32,z=2*u-1
 return [x,(waist(x)+.056*(1-z**4))*(1-v)+.244*v,z*(width(x)+.02*Math.sin(6*v)-.024*v)]
 },48,20),'end',true)
 tube(trim,.006,Array.from({length:21},(_,j)=>{
 const x=-2.298+j*.05,z=.66+j*.004
 return [x,waist(x)+.056*(1-z**4)+.002,z*width(x)*s] as V
 }))
 box(trim,2.312,.405,s*.676,.051,.038,.235)
 box(red,2.341,.407,s*.676,.014,.014,.167)
 for(const x of [-1.465,1.465]){
 const z=s*.885
 mesh(new T.CylinderGeometry(.4,.4,.234,72),black,x,.46,z).rotation.x=Math.PI/2
 for(const [r,t,d,m] of [[.363,.096,.037,tyre],[.368,.086,.076,tyre],[.331,.017,.146,steel],[.274,.049,.139,trim],[.229,.012,.153,steel]] as const)
 mesh(new T.TorusGeometry(r,t,15,72),m,x,.46,z+s*d)
 for(let j=0;j<6;j++){
 const a=j*Math.PI/3
 for(const b of [-1,1])box(steel,x+.19*Math.cos(a+b*.14),.46+.19*Math.sin(a+b*.14),z+s*.168,.29,.033,.018,.008,rims[1]).rotation.z=a+b*.27
 box(trim,x+.19*Math.cos(a),.46+.19*Math.sin(a),z+s*.167,.268,.142,.026,.012,rims[0]).rotation.z=a-.16
 box(steel,x+.198*Math.cos(a+.15),.46+.198*Math.sin(a+.15),z+s*.181,.224,.029,.009,.004,rims[0]).rotation.z=a-.19
 }
 mesh(new T.CylinderGeometry(.083,.083,.037,36),trim,x,.46,z+s*.181).rotation.x=Math.PI/2
 mesh(new T.TorusGeometry(.061,.008,8,36),steel,x,.46,z+s*.202)
 const arc=Array.from({length:33},(_,j)=>{const t=j*Math.PI/32,X=x+.495*Math.cos(t);return [X,.46+.495*Math.sin(t),s*width(X)] as V})
 tube(trim,.046,[[x+.495,.262,s*width(x+.495)],...arc,[x-.495,.262,s*width(x-.495)]])
 }
 box(trim,0,.27,s*.961,1.98,.121,.107,.032)
 box(steel,0,.288,s*1.014,1.81,.022,.013)
 for(const x of [-.798,.139,.874])tube(black,.005,Array.from({length:18},(_,i)=>{const [X,Y,Z]=side(x,i/19,s);return [X,Y,Z+.002*s] as V}))
 for(const x of [-.075,.711])box(trim,x,.964,s*(width(x)+.018),.144,.026,.019)

 sheet(glass,(u,v)=>{const p=curve.getPoint(u);return [p.x,p.y*(1-v)+(waist(p.x)+.012)*v,s*(p.z*(1-v)+.932*v)]})
 tube(paint,.034,rail.map(([x,y,z])=>[x,y,s*z]))
 tube(black,.016,[[-1.22,1.086,.932*s],[.12,1.124,.932*s],[1.702,1.167,.933*s],[2.151,1.142,.912*s]])
 for(const x of [.13,1.016])tube(trim,.043,[[x,waist(x),s*.93],[x+.058,1.65,s*.78]])
 tube(paint,.076,[[1.694,1.184,s*.91],[1.575,1.497,s*.82],[1.472,1.627,s*.787]])
 tube(black,.028,[[-.364,1.682,s*.69],[.027,1.733,s*.68],[1.345,1.713,s*.69]])
 box(trim,-.781,1.189,s*1.013,.194,.113,.243,.045)
 box(white,-.804,1.173,s*1.135,.126,.009,.005)
 box(trim,-2.329,.62,s*.703,.053,.478,.229,.023)
 for(const dz of [.663,.755])box(white,-2.359,.681,s*dz,.014,.299,.031,.007)
 tube(white,.014,[[-2.356,.867,s*.816],[-2.269,.913,s*.923],[-2.076,.963,s*.968]])
 box(trim,s*2.144,.254,0,.414,.116,1.78,.048)
 box(steel,s*2.356,.259,0,.035,.058,1.04)
 box(red,2.346,.924,s*.762,.019,.256,.046)
 }
 const top=(u:number,v:number):V=>{const p=curve.getPoint(u);return [p.x,p.y+.035*Math.sin(v*Math.PI),p.z*(2*v-1)]}
 sheet(glass,top)
 const roof=sheet(paint,(u,v)=>{const [x,y,z]=top(.328+u*.476,v);return [x,y+.008,z]})
 box(trim,1.635,1.65,0,.298,.067,1.581,.033)
 for(const x of [-.141,1.146])box(steel,x,1.775,0,.095,.051,1.634,.022,rack)
 for(const z of [-.739,.739])box(trim,.51,1.839,z,1.62,.093,.054,.026,rack)
 box(trim,-2.331,.879,0,.049,.099,1.72)
 box(white,-2.36,.888,0,.012,.024,1.674)
 box(black,-2.332,.459,0,.039,.219,1.105)
 for(let j=0;j<4;j++)box(trim,-2.354,.389+j*.042,0,.013,.016,1.064)
 box(trim,2.33,1.04,0,.04,.134,1.687)
 box(red,2.355,1.056,0,.014,.029,1.629)
 box(trim,2.328,.62,0,.031,.166,.505)
 box(trim,2.336,.796,0,.031,.03,.222)
 for(let i=-1;i<=1;i++)box(steel,2.336,.735,i*.025,.018,.052,.012).rotation.x=.32
 return (ids:string[])=>{rack.visible=ids.includes('trail');roof.material=ids.includes('sky')?glass:paint;rims[0].visible=ids[2]==='orbit';rims[1].visible=!rims[0].visible}
}
