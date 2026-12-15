export function downloadCard(scene:HTMLCanvasElement,night:boolean,ar:boolean,title:string,lines:string[],price:string){
 const card=document.createElement('canvas')
 card.width=2400;card.height=1600
 const c=card.getContext('2d')!,ink=night?'#f4f7f9':'#0c1013'
 const gradient=c.createLinearGradient(0,0,0,1600)
 gradient.addColorStop(0,night?'#0c1116':'#fff')
 gradient.addColorStop(.43,night?'#21303b':'#e3ebf0')
 gradient.addColorStop(.54,night?'#34414b':'#bdcad3')
 gradient.addColorStop(.78,night?'#0c1116':'#f4f7f9')
 c.fillStyle=gradient;c.fillRect(0,0,2400,1600)
 c.drawImage(scene,0,200,2400,1000)
 c.fillStyle=ink;c.font='italic 700 96px "Barlow Condensed", Arial';c.fillText('VÉLOCE   /   '+title,112,142)
 c.font='600 42px Cairo, Arial';c.textAlign='right';c.fillText(ar?'سيارة تصورية  /  تجربة تصميم':'ELECTRIC    /    CONCEPT',2288,134)
 c.fillStyle='#cb1b15';c.fillRect(112,1270,2180,6)
 c.fillStyle=ink;c.textAlign=ar?'right':'left';c.direction=ar?'rtl':'ltr'
 lines.forEach((s,j)=>c.fillText(s,ar?2288:112,1390+92*j,1520))
 c.textAlign=ar?'left':'right';c.direction='ltr';c.font='bold 76px Cairo, Arial';c.fillText(price,ar?112:2288,1448)
 card.toBlob(blob=>{
 if(!blob)return
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=title.split(' ')[0]+'.png';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
}
