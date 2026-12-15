import * as T from 'three'
import {artwork,inks,motifs,items} from './domain'

// Project each painted panel into a shared 240 × 90 design space.
// Clamp-to-edge keeps the surrounding paint intact outside that rectangle.
export function finish(paint:T.MeshStandardMaterial){
 const printed=paint.clone(),panels:T.Mesh[]=[]
 const maps=new Map<string,T.CanvasTexture>()
 function mapPanel(panel:T.Mesh,face:'side'|'hood'|'end',suv=false){
 const pos=panel.geometry.getAttribute('position'),uv=[]
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
 if(face==='side')uv.push(.5+x/1.91,(y-(suv?.35:.21))/(suv?.70:.57))
 if(face==='hood')uv.push((x+2.3)/1.08,.5+z/.74)
 if(face==='end'){
 // The grille, light bars and plate leave different bands clear on each fascia.
 const [bottom,height,width]=suv
 ? (x<0?[.57,.26,.95]:[.81,.17,.81])
 : (x<0?[.41,.15,.65]:[.29,.27,.85])
 uv.push(.5+z/width,(y-bottom)/height)
 }
 }
 panel.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 panels.push(panel)
 }
 function apply(ids:string[]){
 const design=artwork(ids)
 for(const panel of panels)panel.material=design?printed:paint
 if(!design)return
 const key=ids[1]+ids.at(-1)
 let map=maps.get(key)
 if(!map){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=360
 const ctx=canvas.getContext('2d')!
 ctx.scale(4,4)
 ctx.fillStyle=items(ids)[1].color!
 ctx.fillRect(0,0,240,90)
 ctx.fillStyle=inks[design.ink].hex
 ctx.fill(new Path2D(motifs[design.pattern].path))
 map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 if(maps.size>=8){
 const oldest=maps.keys().next().value!
 maps.get(oldest)?.dispose();maps.delete(oldest)
 }
 maps.set(key,map)
 }
 printed.map=map;printed.color.set(0xffffff)
 }
 return {mapPanel,apply}
}
