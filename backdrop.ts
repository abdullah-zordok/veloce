// Original studio backdrops. Coordinates are shared by thumbnails, preview and PNG.
export function backdrop(c:CanvasRenderingContext2D,scene:number,light:number){
 const night=light===2,late=light===1
 c.save();c.direction='ltr';c.textAlign='left'
 c.scale(c.canvas.width/1600,c.canvas.height/900)
 const fill=(color:string|CanvasGradient,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const gradient=(y1:number,y2:number,...colors:string[])=>{
 const g=c.createLinearGradient(0,y1,0,y2)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
 }
 const poly=(color:string,...pts:number[])=>{
 c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();c.fillStyle=color;c.fill()
 }
 let seed=78
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 fill(gradient(0,530,...(night?['#06121d','#17415b','#5c8fa3']:late?['#294052','#ac6863','#fa8968']:['#4984aa','#b7d9e7','#ecf6fa'])),0,0,1600,900)
 if(scene===0){
 // Alpine overlook: fractured ridges, snow faces and lake reflections
 if(night)for(let j=0;j<92;j++)fill('#f1fbff88',rand()*1600,rand()*271,1.8,1.8)
 const sx=late?302:1276,sy=late?242:138
 c.fillStyle=night?'#e5f8ff':late?'#ffd7ca':'#f4fcff'
 c.beginPath();c.arc(sx,sy,night?31:49,0,7);c.fill()
 for(let layer=0;layer<3;layer++){
 const ridge=Array.from({length:93},(_,i)=>[i*18,311+layer*68+Math.cos(i*.164+layer*1.7)*45+Math.sin(i*.43+layer)*24+rand()*22-82*Math.abs(i/46-1)])
 const shade=night?['#2a5269','#233e51','#122e40']:late?['#9d6460','#78494a','#443636']:['#96b7c9','#618ba6','#385f77']
 for(let i=0;i<ridge.length-1;i++){
 const [x,y]=ridge[i],[xx,yy]=ridge[i+1]
 poly(shade[layer],x-1,y,xx+1,yy,xx+1,540,x-1,540)
 if(layer===0){
 poly(night?'#6b96aa':late?'#e79c89':'#f1f8fc',x,y,xx,yy,xx-10,yy+rand()*51,x-28,y+rand()*68)
 }else if(y<yy)poly('#b3d0dd33',x,y,xx,yy,xx+25,yy+46)
 }
 }
 fill(gradient(469,539,night?'#255773':late?'#aa6258':'#51839c',night?'#173442':late?'#d8826e':'#b5d0dc'),0,469,1600,72)
 for(let i=0;i<155;i++)fill('#f0fdff44',rand()*1600,469+rand()*65,rand()*93,1)
 fill('#1b2c35',0,532,1600,12)
 for(let x=0;x<1700;x+=152)fill('#35454e',x,512,6,25)
 fill('#72858b',0,510,1600,5)
 }else if(scene===1){
 // Pit building and painted wall
 fill(gradient(0,535,night?'#0b1720':'#2b3338',night?'#263944':'#717e87'),0,0,1600,545)
 for(let j=0;j<10;j++){
 const x=j*187
 fill('#151c22',x,0,8,545);fill('#ffffff22',x+8,0,3,535)
 fill('#1e272c',x+20,34,153,95)
 for(let k=0;k<4;k++)fill(night?'#498097':late?'#da826e':'#b2cad7',x+23+38*k,38,33,87)
 }
 poly(night?'#7c1a18':'#bc241a',0,170,1090,170,892,516,0,516)
 for(let j=0;j<3;j++){const x=1124+j*65;poly('#e8f1f5',x,170,x+32,170,x-166,516,x-198,516)}
 c.fillStyle='#ffffffd6';c.font='italic bold 228px Arial';c.fillText('07',42,398)
 fill('#10171c',0,512,1600,33)
 fill('#ecf9ff',0,163,1600,5)
 }else{
 fill(gradient(0,550,night?'#04090e':'#202a30',night?'#1e333f':late?'#9b5147':'#596c78',night?'#476577':'#b7c6cd'),0,0,1600,550)
 for(const x of [54,89,1497,1532])fill('#f5fbffde',x,0,14,542)
 fill('#dceef7',0,531,1600,6)
 }
 fill(gradient(540,900,night?'#395362':late?'#92746e':'#b6c6cd',night?'#1b2a34':late?'#675956':'#8499a4',night?'#0b141c':late?'#34363a':'#536775'),0,540,1600,360)
 for(let x=-1500;x<3200;x+=480)poly('#06171e36',800+(x-800)*.26,540,801+(x-800)*.26,540,x+3,900,x,900)
 for(const y of [569,624,728,887])fill('#07171f30',0,y,1600,2)
 if(scene===1)for(let x=-200;x<1800;x+=280)poly('#e0e9ec',x,831,x+179,831,x+170,848,x-10,848)
 if(scene===2)for(const x of [58,90,1500,1532])fill(gradient(540,890,'#fff9','#ffffff00'),x,540,10,350)
 if(late)poly('#f69c7a24',0,540,720,540,1300,900,0,900)
 c.restore()
}
