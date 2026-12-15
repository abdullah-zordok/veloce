import * as T from 'three'

// A single seamless tile per finish, shared between the two cabins.
const cache=new Map<number,T.CanvasTexture>()
export function fabricTile(index:number){
 const old=cache.get(index)
 if(old)return old
 const tile=document.createElement('canvas')
 tile.width=tile.height=256
 const c=tile.getContext('2d')!
 c.fillStyle='#f3f3f3';c.fillRect(0,0,256,256)
 if(index===0){
 for(let y=0;y<256;y+=4)for(let x=-12;x<256;x+=12){
 c.fillStyle='#ababab';c.fillRect(x+y%12,y,7,3)
 c.fillStyle='#fff';c.fillRect(x+y%12,y,7,1)
 }
 }else if(index===1){
 for(let y=0;y<256;y+=16)for(let x=0;x<256;x+=16){
 c.fillStyle='#fff';c.beginPath();c.arc(x+8,y+9,3.5,0,7);c.fill()
 c.fillStyle='#3c3c3c';c.beginPath();c.arc(x+8,y+8,3,0,7);c.fill()
 }
 }else{
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 const depth=Math.abs(Math.sin((x+y)*Math.PI/64)*Math.sin((x-y)*Math.PI/64))
 const v=Math.round(165+90*depth**.35)
 c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x,y,1,1)
 }
 c.setLineDash([5,4]);c.strokeStyle='#ffffffae'
 for(let i=-256;i<=512;i+=64){
 c.beginPath();c.moveTo(i,0);c.lineTo(i+256,256);c.moveTo(i,0);c.lineTo(i-256,256);c.stroke()
 }
 }
 const texture=new T.CanvasTexture(tile)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 cache.set(index,texture);return texture
}
