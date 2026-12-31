// A short broadcast ident. All the layers share one clock, including the title cue.
window.contestTransition=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const duration=1840
 let layer,timer,frame
 function stop(){
  clearTimeout(timer)
  cancelAnimationFrame(frame)
  layer?.remove()
  layer=null
 }

 const repeat=(n,part)=>Array.from({length:n},(_,i)=>part(i)).join('')
 const crystal=repeat(6,i=>`<path transform="rotate(${60*i})" d="M0 0V-40M-8-30 0-21 8-30M-11-19 0-9 11-19"/>`)
 const northStar='<path fill="#ffda78" d="M0-40 8-8 30 0 8 8 0 40-8 8-30 0-8-8Z"/><path fill="#fff7d3" d="M0-40V0L-8-8ZM30 0H0L8-8ZM0 40V0L8 8ZM-30 0H0L-8 8Z"/>'
 // Little cut-metal silhouettes escaping from the medal. One family per contest.
 const motifs=[
  crystal,
  '<path d="M-34 2H12Q28 2 23-18L15-27 M-26 2V19M7 2V19M-35 20H21Q38 20 35 7 M-32-3V-24H-3V-3M-17-24V-3"/>',
  '<path d="M-34-4Q-34-27 0-27T34-4Q34 17 2 17L-21 31-16 15Q-34 11-34-4ZM-15-4h1 M0-4h1 M15-4h1"/>',
  '<path d="M-28-5H28V27H-28ZM-33-19H33V-5H-33ZM0-19V27M0-19C-8-43-34-36-16-23L0-19C8-43 34-36 16-23Z"/>',
  '<path d="M-11-3 22-34Q36-37 33-24L4 9ZM-16 2C-35 5-20 20-37 27Q-5 36-2 13Z"/>',
  '<circle r="32"/><path d="M0-20V0L17 9M-3-40H3"/>'
 ]
 const pendant=`<svg class="ctChains" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice">
  ${[[90,344,.6],[150,210,.94],[208,97,.53],[271,157,.41],[668,124,.49],[764,69,.32],[1285,126,.55],[1385,82,.38],[1450,223,.89],[1526,335,.43]].map(([x,y,s],i)=>
  `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#f6d895" stroke-width="1.7" d="M0 0V-880"/><circle cy="-57" r="5" fill="#ffe7a1"/><circle cy="-78" r="3" fill="#ffe7a1"/>${i%3===0?`<g stroke="#ffeac0" stroke-width="4">${crystal}</g>`:northStar}</g>`).join('')}
 </svg>`
 const hall=`<div class="ctVelvet"></div><div class="ctBeam"></div><div class="ctBeam ctRight"></div>
 <div class="ctDust"></div>${pendant}
 <div class="ctFloor"><div class="ctSteps"><i></i></div></div>
 <div class="ctBlurLights"></div>`
 const dial=`<svg class="ctDial" viewBox="-100 -100 200 200">
  <defs><radialGradient id="ctLamp"><stop stop-color="white"/><stop offset=".24" stop-color="#fff8ce"/><stop offset=".38" stop-color="#ffcc62"/><stop offset=".45" stop-color="#fc8b22" stop-opacity=".52"/><stop offset="1" stop-color="#ffad52" stop-opacity="0"/></radialGradient></defs>
  ${repeat(36,i=>`<circle transform="rotate(${i*10})" cx="0" cy="-93" r="5.7" fill="url(#ctLamp)"/>`)}
 </svg>`
 const flourish=`<svg class="ctSignet" viewBox="-320 -46 640 92">
 <g stroke="#ffdc92" stroke-width="3">
 ${repeat(2,i=>`<g transform="scale(${1-2*i} 1)"><path d="M62-5H242L256-14 270-5H294M79 6H213L228-5"/><path fill="#ffdf89" d="M39 0 46-7 53 0 46 7Z"/><circle cx="304" cy="-5" r="2"/></g>`)}
 </g><g transform="scale(.86)">${northStar}</g></svg>`

 function play(g,index,total,onReveal){
  stop()
  if(reduced.matches||!titles[g.id]){onReveal?.();return}
  const words=titles[g.id].split(' '),first=words.splice(0,g.id===2?2:1)
  const round=T&&current()===g?stageTitle():'Конкурс '+(index+1)+' из '+total
  const particles=repeat(6,i=>`<svg class="ctEmblem" style="--angle:${[36,88,146,200,255,300][i]}deg;--d:${i%3*62}ms;--rad:${[31,30,32,31,33,30][i]}rem;--sz:${[5.8,3.6,4.9,3.9,5.2,3.4][i]}rem" viewBox="-48 -48 96 96">${motifs[g.id]}</svg>`)
  layer=document.createElement('div')
  const el=layer
  el.className='contestTransition'
  el.dataset.contest=g.id
  el.setAttribute('aria-hidden','true')
  el.innerHTML=`
   <div class="ctStudio">
    ${hall}
    <div class="ctLogo">
     <div class="ctMedal">
      <div class="ctRays"></div>
      ${particles}
      <div class="ctCharm">
       <div class="ctWire"></div>
       <div class="ctHousing">
        <div class="ctCase">${dial}<div class="ctGlass">${art(g.id)}</div></div>
        <i class="ctFlash"></i><i class="ctFlash"></i>
       </div>
      </div>
     </div>
     <div class="ctName">
      <div class="ctRibbon"><b>${round}</b></div>
      <div class="ctTop" data-label="${first.join(' ')}">${first.join(' ')}</div>
      <div class="ctBottom" data-label="${words.join(' ')}">${words.join(' ')}</div>
      ${flourish}
      <i class="ctFlash"></i>
     </div>
    </div>
   </div>
   <div class="ctWing"></div><div class="ctWing ctWingR"></div>`
  document.body.append(el)
  // Bound frame jumps on cold video drivers. Respect a cancellation even
  // when the reveal callback navigates to the next screen synchronously.
  const animations=el.getAnimations({subtree:true})
  for(const a of animations){a.pause();a.currentTime=0}
  let time=0,previous=performance.now()
  function begin(){
   const cue=onReveal
   onReveal=null
   cue?.()
  }
  function tick(now){
   if(layer!==el)return
   time+=Math.min(50,Math.max(0,now-previous))
   previous=now
   for(const a of animations)a.currentTime=time
   if(time>=205&&onReveal)begin()
   if(layer!==el)return
   if(time<duration)frame=requestAnimationFrame(tick)
   else stop()
  }
  frame=requestAnimationFrame(tick)
  timer=setTimeout(()=>{if(layer===el){stop();begin()}},5000)
 }
 return {play,stop}
})()
