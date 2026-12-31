// Edge may use Esc to release the mouse or leave full screen before the
// document sees a keydown. Keep those exits available, and pause on the result.
window.roundFocus=(()=>{
 const live=()=>view==='playing'&&(run==='count'||run==='active')
 const pointers=new Map()
 let releasedDuringPause=false,escapeDown=false,tabDown=false

 window.addEventListener('pointerdown',e=>{
  releasedDuringPause=false
  if(live())pointers.set(e.pointerId,e.target)
 },true)
 for(const type of ['pointerup','pointercancel']){
  window.addEventListener(type,e=>pointers.delete(e.pointerId),true)
 }
 window.addEventListener('click',e=>{
  // A press started on the field must never click through the pause dialog.
  // Keyboard and assistive activation have detail 0 and remain available.
  if(releasedDuringPause&&e.detail>0&&run==='paused'){
   e.preventDefault()
   e.stopPropagation()
  }
 },true)
 function paused(){
  reveal(false)
  releasedDuringPause=pointers.size>0
  for(const [id,target] of pointers){
   if(target.hasPointerCapture?.(id))target.releasePointerCapture(id)
  }
  pointers.clear()
 }

 window.addEventListener('keydown',e=>{
  const key=e.code||e.key
  if(key==='Escape'){
   escapeDown=true
   if(live()&&!e.repeat){e.preventDefault();pause()}
   return
  }
  // Only plain Tab during a round. Preserve Alt+Tab and normal dialog focus.
  if(key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  if(!live()&&!tabDown)return
  e.preventDefault()
  e.stopPropagation()
  if(!e.repeat&&live()){tabDown=true;pause()}
 },true)
 window.addEventListener('keyup',e=>{
  const key=e.code||e.key
  if(key==='Tab')tabDown=false
  if(key==='Escape'){
   if(!escapeDown&&live())pause()
   escapeDown=false
  }
 },true)
 window.addEventListener('blur',()=>{escapeDown=tabDown=false})
 document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&live())pause()
  const restore=$('resumeFull')
  if(restore)restore.hidden=!!document.fullscreenElement
 })
 function dialog(){
  const row=document.createElement('div')
  row.className='row'
  const hint=document.createElement('small')
  hint.textContent='Tab — пауза без выхода из полного экрана'
  row.append(hint)
  const root=document.documentElement
  if(document.fullscreenEnabled&&root.requestFullscreen){
   const restore=document.createElement('button')
   restore.id='resumeFull'
   restore.type='button'
   restore.className='small'
   restore.textContent='На весь экран'
   restore.hidden=!!document.fullscreenElement
   restore.onclick=async()=>{
    try{await root.requestFullscreen()}
    catch{hint.textContent='Браузер не разрешил полный экран. Можно продолжить в окне.'}
   }
   row.append(restore)
  }
  modal.querySelector('[data-do="continue"]').after(row)
 }
 return {paused,dialog}
})()
