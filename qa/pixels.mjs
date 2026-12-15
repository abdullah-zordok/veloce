export async function sameFrame(p,name,reference,output){
 if(output.equals(reference))return true
 const diff=await p.evaluate(async files=>{
 const data=[]
 for(const file of files){
 const img=new Image();img.src='data:image/png;base64,'+file;await img.decode()
 const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0)
 data.push(ctx.getImageData(0,0,img.width,img.height).data)
 }
 const [a,b]=data
 let count=0,max=0
 for(let i=0;i<a.length;i++){
 const delta=Math.abs(a[i]-b[i])
 if(delta){count++;max=Math.max(max,delta)}
 }
 return {count,max,size:a.length===b.length,channels:a.length}
 },[reference.toString('base64'),output.toString('base64')])
 console.log(name,diff)
 // Allow only sub-LSB rounding of composited 8-bit channels. Exterior
 // gradients occupy more of the screenshot than the instrument panel.
 const limit=['paint','original','designed'].includes(name)?.025:.001
 if(diff.size&&diff.count/diff.channels<limit&&diff.max<=1)return true
 return false
}
