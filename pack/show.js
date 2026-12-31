window.presenter=(()=>{
 const star=$('starHost'), bubble=$('quip'), pose=hostModel($('puppet'))
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 let mic,bins,bus,until=0,stage='',key='',edge=0,entered=0,leave=0,act=0
 let mouseX=innerWidth/2,mouseY=innerHeight/2,hover=false,lookX=0,lookY=0,jaw=0,emotion='happy',started=false
 let score='',variantPose=0,focus=0,purse=0,beat=0,flick=0,arm=.13,free=.1
 let pokes=0,pokeTime=0,nextBlink=0,lastT=0,idleAt=Infinity
 function connect(){
  started=true
  if(!bus&&window.AudioContext){
   try{
    bus=new AudioContext()
    mic=bus.createAnalyser();mic.fftSize=1024
    bins=new Uint8Array(mic.fftSize)
    const node=bus.createMediaElementSource(speech)
    node.connect(mic);mic.connect(bus.destination)
   }catch{mic=null}
  }
  if(bus?.state==='suspended')bus.resume().catch(()=>{})
 }
 document.addEventListener('pointerdown',connect,true)
 document.addEventListener('keydown',connect,true)
 document.addEventListener('pointermove',e=>{mouseX=e.clientX;mouseY=e.clientY})
 star.onpointerenter=()=>hover=true
 star.onpointerleave=()=>hover=false
 function exit(){
  $('curtain').getAnimations().forEach(a=>a.cancel())
  // Stay on the set between sentences. A change of screen hides the actor.
  if(!star.hidden&&!leave&&!(stage===view&&(view==='preview'||view==='lesson'||view==='home')))leave=performance.now()
  until=0;key='';score='';bubble.textContent=''
  idleAt=performance.now()+36000+Math.random()*30000
 }
 function chooseEdge(){
  if(view==='playing')return R.id===0?(R.tx<.5?1:0):1
  return (edge+1+Math.floor(Math.random()*3))%4
 }
 function launchActor(s,chosen){
  const width=innerWidth,height=innerHeight,unit=Math.min(height/100,width*.007)
  const small=view==='playing',setup=view==='setup'
  const full=['welcome','thanks','first','finish','intro'].includes(s)||/^(win|poke|again)/.test(s)
  edge=chosen;stage=view
  const size=small?17:setup?clamp((width/unit-126)*.54,13,33):full?37:30
  const right=edge%2===1,side=edge>=2&&!full
  act=reduced||small?0:s==='welcome'?1:1+Math.floor(Math.random()*4)
  const originX=right?width-size*unit:0
  const originY=side?height*.2:height-size*1.25*unit
  const offset=small?-.2:setup?-.045:side?-.24:full?.03:-.07
  $('voicing').style.right=right?'auto':'2rem'
  $('voicing').style.left=right?'2rem':'auto'
  star.style.cssText=`width:${size*unit}px;height:${size*unit*1.25}px;left:${originX}px;top:${originY}px`
  star.className=(right?'right ':'')+(small?'inGame ':'')+(side?'peeking ':'')+(full?'fullActor':'')
  const outX=(side||full||small)?(right?108:-108):0
  const x=offset*(right?-100:100),y=small?51:full?0:side?0:24,rot=side?(right?-23:23):0
  star.style.setProperty('--from',`translate(${outX}%,${outX?0:107}%) rotate(${rot}deg)`)
  star.style.setProperty('--to',`translate(${x}%,${y}%) rotate(${rot}deg)`)
  star.hidden=false
  star.getAnimations().forEach(a=>a.cancel())
  star.style.transform='var(--to)'
  if(!reduced&&s==='welcome'&&view==='setup'){
   const big=Math.min(4.9,60/size)
   const center='translate('+(width/2-originX-size*unit/2)+'px,'+(.51*height-originY-size*unit*.625)+'px) scale('+big+')'
   star.animate([{transform:'translateY(130%)'},{transform:center+' rotate(-4deg)',offset:.21},{transform:center+' rotate(3deg)',offset:.72},{transform:'var(--to)'}],{duration:3300,easing:'ease-in-out'})
   $('curtain').getAnimations().forEach(a=>a.cancel())
   $('curtain').animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.68},{opacity:0}],{duration:3150})
  }else if(!reduced){
    const sign=right?1:-1
    const pose=(a,b,r)=>'translate('+(x+a*sign)+'%,'+(y+b)+'%) rotate('+(rot+r*sign)+'deg)'
    const entries=[
      ['var(--from)','var(--to)'],
      [pose(120,0,54),pose(35,0,19),pose(-4,2,-7),pose(1,-4,3),'var(--to)'],
      [pose(0,134,-9),pose(0,-10,-12),pose(0,3,6),pose(0,-3,-2),'var(--to)'],
      [pose(110,15,70),pose(56,-8,14),pose(62,-7,13),pose(0,0,-4),'var(--to)'],
      [pose(115,16,-27),pose(48,-9,-19),pose(-2,0,7),'var(--to)']
    ]
    star.animate(entries[act].map(transform=>({transform})),{duration:small?310:act===3?910:700,easing:'cubic-bezier(.18,.78,.48,1)'})
  }
  leave=0;entered=performance.now()
 }
 function enter(k){
  until=0
  const seated=stage===view&&!star.hidden&&(view==='preview'||view==='lesson'||view==='home')
  if(seated)leave=0
  score=window.teddy?.active()&&TEDDY.performance?.[k]?atob(TEDDY.performance[k]):''
  variantPose=Array.from(k).reduce((n,c)=>(n*31+c.charCodeAt(0))%997,0)
  if(!seated&&(!key||stage!==view)){
   const blocked=/^aside|^again1$/.test(k)||view==='playing'&&(R.id===1||R.id===4||Math.random()<.19)
   if(blocked)star.hidden=true
   else launchActor(k,view==='preview'||view==='lesson'?1:chooseEdge())
  }
  key=k
   k=k.replace(/^x_/,'')
   emotion=/^(poke|miss|near|blank|newLead|drift|wrong|foul)/.test(k)?'wow':
    /^(cheer|rally|kind|wait)/.test(k)?'kind':
    /^(again|fun|joke|win|nice|climb)/.test(k)?'laugh':
    /^(wink|peek|clean|invite|steady|swapfun|erase)/.test(k)?'wink':'happy'
  if(window.teddy?.active()&&TEDDY.emotions?.[key])emotion=TEDDY.emotions[key]
  if(!star.hidden){
    const text=window.teddy?.text(key)||LINES[key]||''
    bubble.textContent=view!=='playing'&&view!=='setup'&&text.length<=54&&innerWidth/innerHeight>1.63?text:''
   bubble.hidden=!bubble.textContent
  }
 }
 star.onclick=e=>{
  e.preventDefault()
  if(view==='playing'||!host.enabled)return
  const now=performance.now()
  if(now-pokeTime<350)return
  pokes=now-pokeTime<5600?pokes+1:1;pokeTime=now
  if(pokes%4===0){celebrate(28);say(variant('again',4))}
  else say(variant('poke',10))
 }
 function animate(now){
  requestAnimationFrame(animate)
  if(document.hidden||now-lastT<(reduced&&!key?90:!key&&view==='home'?30:15))return
  const dt=clamp((now-lastT)/1000,0,.1)
  const ease=rate=>1-Math.exp(-rate*dt)
  lastT=now
  if(!star.hidden&&(stage!==view||!host.enabled&&view!=='home')){star.hidden=true;hover=false}
  if(view==='home'&&star.hidden){
   stage=view;edge=0;act=0;entered=now;leave=until=0
   emotion='happy'
   star.getAnimations().forEach(a=>a.cancel())
   star.style.cssText=''
   star.className='marquee'
   star.hidden=false
  }
  if(view==='home'&&started&&host.enabled&&host.frequency===2&&!key&&!modal.open&&now>idleAt){
   idleAt=Infinity;say(variant('peek',4))
  }
  if(star.hidden){
   if(!host.enabled||modal.open||view==='playing'||view==='secret'||key)return
   if(started&&view==='setup'&&host.frequency===2&&now>idleAt&&!document.activeElement.matches('input')){
    say(variant('wait',4));idleAt=Infinity
   }
   return
  }
  if(until&&now>until&&!hover){
    const speak=started&&host.frequency===2&&now>idleAt
    exit()
    if(speak)say(variant('peek',4))
  }
  if(leave){
    if(leave>0){
      leave=-now
      $('curtain').getAnimations().forEach(a=>a.cancel())
      star.getAnimations().forEach(a=>a.cancel())
      if(!reduced){
       const sign=edge%2===1?1:-1
       const endings=['var(--from)','translateY(123%) rotate(18deg)','translate('+(125*sign)+'%,42%) rotate('+sign*76+'deg)','translate('+(140*sign)+'%,-30%) rotate('+(-sign*20)+'deg)','translateY(125%) rotate(-23deg)']
       star.animate([{transform:'var(--to)'},{transform:endings[act]}],{duration:355,fill:'forwards',easing:'ease-in'})
      }
    }
    if(now+leave>365||reduced){star.hidden=true;hover=false;return}
  }
  const rect=star.getBoundingClientRect(),t=(now-entered)*.001
  const stageShow=view==='preview'||view==='lesson'
  const home=view==='home', onStage=stageShow||home
  const talking=key&&!speech.paused, at=talking?speech.currentTime:0
  const s=reduced?0:t
  // Eyes find the subject first, the head and shoulders follow.
  const glance=stageShow&&!reduced&&talking&&at>.7&&((at+variantPose%5*.49)%4.5<1.21)
  const mx=key==='welcome'&&t<2.5?0:clamp((mouseX-rect.x-rect.width*.5)/(innerWidth*.33),-1,1)
  const my=clamp((mouseY-rect.y-rect.height*.35)/(innerHeight*.38),-1,1)
  const eyeX=stageShow?(glance?.98:.03):hover?mx:home?mx*.62+.05*Math.sin(s*2.8):mx
  const eyeY=stageShow?(glance?.24:-.04):my*.77
  lookX+=(eyeX-lookX)*ease(18)
  lookY+=(eyeY-lookY)*ease(16)
  focus+=(lookX-focus)*ease(6.9)
  let level=0,round=0,stress=0
  if(talking){
   if(score){
    // 40 Hz performance curves. Seek / pause / skipped speech share the audio clock.
    function sample(time,shift,mask){
     const f=Math.max(time*40,0),i=Math.floor(f)
     const val=j=>((score.charCodeAt(j)>>shift)&mask)/mask
     return val(i)+(val(i+1)-val(i))*(f-i)
    }
    level=sample(at+.041,0,15)
    round=sample(at+.054,4,3)
    stress=sample(at+.09,6,3)
   }else if(mic){
    mic.getByteTimeDomainData(bins)
    let power=0
    for(let i=0;i<bins.length;i++)power+=(bins[i]-128)**2
    level=clamp((Math.sqrt(power/bins.length)-.8)/14,0,1)
    stress=level
   }else level=.48+.38*Math.sin(t*24)
  }
  jaw+=(level-jaw)*ease(level>jaw?54:36)
  purse+=(round-purse)*ease(24)
  beat+=((reduced?0:stress)-beat)*ease(13)
  if(now>nextBlink+165)nextBlink=now+1900+Math.random()*3600
  const blink=now>=nextBlink?Math.sin((now-nextBlink)*Math.PI/165):0
  const walk=!reduced&&!onStage&&t<.68
  const turn=act===4&&walk?Math.sin(Math.PI*t/.68)*.95*(edge%2?1:-1):0
  const phase=variantPose%5
  const pulse=(time,center,span)=>Math.exp(-(((time-center)/span)**2))
  const wink=!reduced&&(emotion==='wink'&&talking||home&&hover)?pulse(talking?at:(now-pokeTime)*.001,.53,.126):0
  const laugh=talking&&emotion==='laugh', giggle=laugh&&!reduced?pulse(at,.62,.58):0
  const welcome=onStage&&s<1.85||!onStage&&s<1.1
  const wave=!reduced&&(welcome||hover&&home||giggle>.52)
  const gesture=(at+phase*.37)%3.54
  const offer=!reduced&&talking?pulse(gesture,1.09,.68):0
  const applause=!reduced&&talking&&/^(win|introGood|finish|x_win)/.test(key)
  const present=wave?.817+.122*Math.sin(s*10):.089+offer*.48+.163*beat+.031*Math.sin(2.2*s)
  const other=applause?.79+.1*Math.sin(s*10+.9):.087+.12*beat+.055*Math.sin(2*s+.6)+(giggle*.38)
  arm+=(present-arm)*ease(11);free+=(other-free)*ease(9)
  flick+=((wave?Math.sin(s*10-.73):Math.sin(s*4.3)*.46+.19+beat*.43)-flick)*ease(16)
  const playingRight=stageShow||home||edge%2===0
  const tilt=clamp(focus*.31+.18*Math.sin(s*2.04)+.09*Math.sin(s*3.18)+(hover?.25:0)+.2*offer-.12*beat,-1,1)
  const restSmile=home&&!key?.19+.038*Math.sin(2.2*s):0
  pose({x:lookX,y:lookY,focus,turn,blink:Math.max(blink,pulse(at,.5,.121)*giggle),wink,
   asym:reduced?0:clamp((hover?.86:0)+Math.sin(s*1.84)*.21+offer*.37,-1,1),
   mouth:Math.max(jaw,restSmile),round:purse,beat,flick,onStage,
   emotion:!key?'happy':emotion==='wink'&&at>1?'happy':emotion,
   step:walk?Math.sin(t*22):0,wingL:playingRight?free:arm,wingR:playingRight?arm:free,
   tilt:reduced?0:tilt,nod:reduced?0:beat*.098-.039+.03*Math.cos(s*2.74)+giggle*.142*Math.sin(s*18),
   bob:reduced?0:walk?Math.abs(Math.sin(t*22))*.84:.1+.38*Math.sin(s*2.8)+.73*giggle*Math.sin(s*16)+beat*.38})
 }
 requestAnimationFrame(animate)
 return {enter,exit,live:false,level:()=>jaw,avoid:()=>{if(!star.hidden&&stage==='playing'&&edge!==(R.tx<.5?1:0))star.hidden=true}}
})()
const chatterSizes=Object.fromEntries(['miss','near','lost','shot','streak','recover','drift','sledrun','gift','bag','wrong','box','stageone','stagetwo','foul','paint','erase','blank','story','order'].map(k=>[k,Object.keys(LINES).filter(s=>new RegExp('^'+k+'[0-9]+$').test(s)).length]))
function liveComment(event){
 if(!host.enabled||!host.frequency||run!=='active'||![0,1,3,4].includes(R.id)||view!=='playing')return
 const now=performance.now()
 if(R.end-now<4800||now<R.commentAt||!speech.paused||settings.duck)return
 if(event==='shot'&&R.missChain>=2)event='recover'
 if(event==='shot'&&R.chain===3)event='streak'
 if(event==='gift'&&game.hits>=4)event='bag'
 if(event==='idle'){
  const quiet=now-(R.lastSuccess||R.began)
  if(R.id===4&&now-R.began>7200)event=R.drawn?'paint':'blank'
  else if(R.id===0&&quiet>9500)event=Math.random()<.68?'lost':'story'
  else if(R.id===1&&quiet>12000)event='sledrun'
  else if(R.id===3&&quiet>11000)event='order'
  else return
 }
 if(R.used.includes(event)&&!['miss','shot','gift','box','drift'].includes(event))return
 const moment=window.moments?.live(event)
 if(event==='gallery'&&!moment)return
 const k=moment||(event==='recover'&&R.missChain===3&&window.teddy?.active()&&window.teddy.groups.bounce?window.teddy.pick('bounce'):event==='foul'&&R.g.fine&&Math.random()<.35?'penalty':variant(event,chatterSizes[event]))
 R.used.push(event)
 R.commentAt=now+(host.frequency===2?9000:21000)+Math.random()*3400
 window.presenter.live=true
 say(k)
 window.presenter.live=false
}
