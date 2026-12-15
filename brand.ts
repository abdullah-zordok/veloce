export function wordmark(inverse=document.body.classList.contains('dark')){
 return '<img class="wing" width="32" height="32" alt="" src="/brand/'+(inverse?'inverse':'mark')+'.svg">VÉLOCE'
}
