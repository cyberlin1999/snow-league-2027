// A rehearsal has its own canvas. No cards drawn, points earned or votes opened.
window.coach=(()=>{
 const shown=new WeakSet()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let raf=0,watchdog=0,nowShowing,repeat=false,startedAt=0,span=0,speaking=false,dirtyAt=0,reading=false
 function before(g){
  if(!host.auto||shown.has(g)||T.rounds.length||T.ballot||T.review)return false
  start(false)
  return true
 }
 function start(replay){
  const g=current()
  const key=g.id<2?'rules'+g.id:practice&&g.id===2?'lessonPractice2':'lesson'+g.id
  nowShowing=key;repeat=replay
  shown.add(g)
  cancelAnimationFrame(raf);clearTimeout(watchdog)
  speaking=host.enabled&&!!VOICES[host.voice]?.[key]
  const fallback=instructions(g,practice)
  const text=window.teddy?.text(key)||LINES[key]||fallback
  span=Math.max(8,text.length/13)
  screen('lesson',`<section class="demoCard${speaking?'':' textOnly'}">
   <div class="over">Показ · ${stageTitle()}</div><h2>${titles[g.id]}</h2>
   <div class="demoScene scene${g.id}"><canvas id="demoFrame" width="900" height="390" aria-label="Пример управления"></canvas></div>
   <div class="demoProgress"><i id="demoLine"></i></div><p>${esc(text)}</p>
   <div class="row">${btn('againLesson','Посмотреть ещё раз')}${btn('skipLesson',replay?'К игре':'Пропустить','cyan')}</div>
  </section>`)
  const canvas=$('demoFrame')
  const scale=canvas.clientWidth*devicePixelRatio>920?1.5:1
  canvas.width=900*scale;canvas.height=390*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const theme=['#084780','#0b6076','#593886','#12615c','#843960','#463e9c'][g.id]
  const bg=ctx.createRadialGradient(440,230,20,440,230,560)
  bg.addColorStop(0,theme);bg.addColorStop(1,'#051537')
  startedAt=performance.now();dirtyAt=0;reading=!speaking
  function frame(t){
   if(view!=='lesson')return
   if(t-dirtyAt>=32){
    dirtyAt=t
    const media=speaking&&Number.isFinite(speech.duration)&&speech.duration>0
    const duration=media?speech.duration:span
    const p=reading?clamp((media?speech.currentTime:(t-startedAt)/1000)/duration,0,1):0
    ctx.save()
    ctx.fillStyle=bg;ctx.fillRect(0,0,900,390)
    for(let i=0;i<60;i++){
     ctx.fillStyle='rgba(195,241,255,'+(.22+i%4*.11)+')'
     ctx.beginPath();ctx.arc((i*107+39)%900,(i*131+16+(reduce.matches?0:p*53))%390,1+i%3*.42,0,Math.PI*2);ctx.fill()
    }
    const render=[0,1,3].includes(g.id)?window.tutorialAction:window.tutorialTable
    render(ctx,g,reduce.matches?.74:p,!!practice,duration)
    ctx.restore()
    $('demoLine').style.transform='scaleX('+p+')'
   }
   raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  function begin(){
   startedAt=performance.now()
   reading=!speaking
   if(speaking)say(replay?null:'title'+g.id,key)
   watchdog=setTimeout(finish,speaking?Math.max(26000,span*1650):span*1000)
  }
  if(!replay&&window.contestTransition){
   reading=false
   window.contestTransition.play(g,T.idx,T.plan.length,begin)
  }else begin()
 }
 function ended(key){
  if(view!=='lesson'||key!==nowShowing)return
  clearTimeout(watchdog)
  watchdog=setTimeout(finish,420)
 }
 function finish(){
  if(view!=='lesson')return
  clearTimeout(watchdog);cancelAnimationFrame(raf)
  ready(!repeat)
 }
 Object.assign(commands,{againLesson:()=>start(repeat),skipLesson:finish,repeat:()=>start(true)})
 function cue(key){if(view==='lesson'&&key===nowShowing){reading=true;startedAt=performance.now()}}
 return {before,ended,cue,done:g=>shown.has(g)}
})()
