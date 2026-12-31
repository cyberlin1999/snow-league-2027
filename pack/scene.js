const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const scenic=$('backdrop')
let stage3d
// Painted once into two independent translucent curtains. Keep the deterministic
// grain separate from the RNG used to place the next target.
function polarSky() {
 const sky=document.createElement('div')
 sky.className='polarSky'
 sky.setAttribute('aria-hidden','true')
 for(let i=0;i<2;i++){
  const sheet=document.createElement('canvas')
  const w=sheet.width=1300,h=sheet.height=330
  const c=sheet.getContext('2d'),{sin,cos}=Math
  for(let x=0;x<w;x++){
   const u=x/w,a=u*9.8+i*2.6
   const y=148+sin(a)*49+sin(a*2.05)*22+sin(a*4+i)*11+sin(a*8)*3-i*26
   const rays=.84+.08*cos(x*.31)+.05*sin(x*.79)+.03*cos(x*23)
   c.globalAlpha=rays*(.25+.75*(.5+.5*sin(a*1.75)))
   const g=c.createLinearGradient(0,y-144,0,y+54)
   g.addColorStop(0,'#775aff00')
   g.addColorStop(.47,i?'#93acff29':'#4cf7ec18')
   g.addColorStop(.69,i?'#6477ff62':'#13e6e16a')
   g.addColorStop(.72,i?'#9f8fff62':'#3bf6dc77')
   g.addColorStop(.79,i?'#7657ff26':'#32ffe331')
   g.addColorStop(1,'#42dfff00')
   c.fillStyle=g;c.fillRect(x,0,1,h)
  }
  sky.append(sheet)
 }
 return sky
}
function catchSparkles(){
 const burst=document.createElement('div')
 burst.className='catchBurst'
 burst.setAttribute('aria-hidden','true')
 burst.style.left=ball.style.left
 burst.style.top=ball.style.top
 burst.style.width=ball.style.width
 for(let i=0;i<14;i++){
  const fleck=document.createElement('i')
  const a=i*2*Math.PI/14,r=(i%3+3)*2.1
  fleck.style.setProperty('--dx',r*Math.cos(a)+'rem')
  fleck.style.setProperty('--dy',r*Math.sin(a)+'rem')
  fleck.style.setProperty('--turn',i*83+'deg')
  burst.append(fleck)
 }
 $('arena').append(burst)
 setTimeout(()=>burst.remove(),620)
}
function decorate(id){
 document.body.dataset.game=id
 const field=$('arena')
 if(id===0)field.prepend(polarSky())
 if(id===2)field.insertAdjacentHTML('afterbegin','<div class="cocoa" aria-hidden="true"><i></i><i></i><i></i></div>')
 if(id===4)field.insertAdjacentHTML('afterbegin','<div class="sketchBacking" aria-hidden="true"></div><div class="sketchRings" aria-hidden="true">'+'<i></i>'.repeat(11)+'</div>')
 if(![0,3,5].includes(id))return
 try{
  if(!stage3d)stage3d=propsStage()
  stage3d.mount(id)
  R.graphics=stage3d
 }catch(e){console.warn('Декорации в 2D',String(e))}
}
function propsStage(){
 const canvas=document.createElement('canvas'),scene=new THREE.Scene()
 const renderer=studio(canvas,384,384,scene)
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,50)
 camera.position.z=16
 const cache=new Map()
 let group,mode,before,started,last,lost=false
 canvas.addEventListener('webglcontextlost',()=>{lost=true;canvas.parentElement?.classList.remove('model')})
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;before=null;canvas.parentElement?.classList.add('model')})
 function mount(id){
  if(group)scene.remove(group)
  if(!cache.has(id)){
   const g=new THREE.Group()
   if(id===0)for(let i=0;i<5;i++)g.add(makeBauble(THREE,i))
   if(id===3)for(let i=0;i<boxKeys.length;i++)g.add(makePresent(THREE,i))
   if(id===5){g.clock=makeMidnight(THREE);g.add(g.clock.group)}
   cache.set(id,g)
  }
  group=cache.get(id);scene.add(group);mode=id
  const span=id===3?4.8:id===0?1.44:1.22
  camera.left=camera.bottom=-span;camera.top=camera.right=span;camera.updateProjectionMatrix()
  const size=id===3?Math.min(1024,Math.max(768,Math.round(innerHeight*.72))):id===5?Math.min(1080,Math.max(680,Math.round(innerHeight*.8))):360
  renderer.setSize(size,size,false)
  canvas.className='prop'
  const box=id===0?ball:id===3?document.querySelector('.packages'):$('midnight')
  box.append(canvas)
  if(id===5)box.insertAdjacentHTML('beforeend','<span id="clockNumber"></span>')
  box.classList.toggle('model',!lost)
  before=null;started=0;last=0
  render(performance.now(),R.left)
 }
 function render(t,left){
  if(lost)return
  if(mode===0){
   if(before!==lastColor||!canvas.isConnected){
    if(!canvas.isConnected)ball.append(canvas)
    before=lastColor;started=t
    group.children.forEach((b,i)=>b.visible=i===before)
   }else if(calm||t-last<30)return
   const a=group.children[before]
   const d=t-started
   a.rotation.set(-.06,calm?0:.22*Math.sin(d*.002)+.84*Math.exp(-d/135),calm?0:.21*Math.cos(d*.008)*Math.exp(-d/780)+.045*Math.sin(d*.002))
  }else if(mode===3){
   if(before!==R.box){started=t;before=R.box}
   else if(calm||t-last<48)return
   const d=t-started
   group.children.forEach((box,i)=>{
    const active=i===R.box
    box.position.set((i%4-1.5)*2.45,(1.5-Math.floor(i/4))*2.45+(active&&!calm?.11+.09*Math.sin(d*.005):.025),active?.44:0)
    box.rotation.set(.29,active&&!calm?.32*Math.sin(t*.003)+1.5*Math.exp(-d/65):.19*Math.sin(i*15),active&&!calm?.08*Math.sin(d*.005):0)
    box.scale.setScalar(active?.97:.84)
   })
  }else{
   const visible=left>(R.g.time-5)*1000
   if(before==='hidden'&&!visible)return
   if(before==='show'&&visible&&t-last<30)return
   group.clock.update(visible?left/1000:null)
   before=visible?'show':'hidden'
  }
  renderer.render(scene,camera);last=t
 }
 return {mount,render}
}
function stageEffect(event){
 if(calm||!$('arena'))return
 if(event==='score'&&R.id===0)catchSparkles()
 const element=event==='miss'?$('hud'):event==='card'?$('card'):event==='score'?$('points'):$('counter')
 if(!element)return
 if(event==='miss')element.animate([{translate:'0 0'},{translate:'-.55rem 0'},{translate:'.45rem 0'},{translate:'-.2rem 0'},{translate:'0 0'}],{duration:235})
 if(event==='card')element.animate([{transform:'perspective(110rem) translateX(10%) rotateY(-25deg) rotateZ(3deg)',opacity:.6},{transform:'perspective(110rem) rotateY(0)',opacity:1}],{duration:285,easing:'ease-out'})
 if(event==='score')element.animate([{scale:1.24,color:'#7dfdda'},{scale:1}],{duration:340})
 if(event==='count')for(const child of element.children)child.animate([{scale:1.35,opacity:0},{scale:.93,opacity:1,offset:.19},{scale:1.02,opacity:1,offset:.83},{scale:.83,opacity:0}],{duration:985,fill:'both'})
}
document.addEventListener('pointermove',e=>{
 if(calm||view==='playing')return
 const x=e.clientX/innerWidth-.5, y=e.clientY/innerHeight-.5
 document.body.style.setProperty('--pan',x.toFixed(3))
 document.body.style.setProperty('--pitch',y.toFixed(3))
})
