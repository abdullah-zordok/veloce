import {optimize} from './packing'
self.onmessage=e=>{
 const {model,active,layout,pins}=e.data
 self.postMessage(optimize(model,active,layout,pins))
}
