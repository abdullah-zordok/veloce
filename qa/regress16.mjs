import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
const dir='qa/round16/checks/'
for(let n=3;n<=15;n++)mkdirSync(resolve(dir+'round'+n),{recursive:true})
for(const name of ['price','fit','board','shared','outages','mix','ambient','trim','graphics','cargo','trip','photos','showroom','smoke']){
 const test=readFileSync('qa/'+name+'.mjs','utf8').replaceAll('qa/',dir).replaceAll("'./pixels.mjs'","'../../pixels.mjs'")
 const path=resolve(dir+name+'.mjs')
 writeFileSync(path,test)
 const run=spawnSync(process.execPath,[path],{stdio:'inherit'})
 if(run.status!==0)process.exit(1)
}











