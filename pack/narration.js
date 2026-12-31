// Resolve complete recordings at playback time. Never splice numbers, use a
// default penalty for custom settings, or carry a voice queue into another game.
window.narration=(()=>{
 function forecasts(mode,n){
  if(n<=2)return ['voteTwo']
  if(mode==='record')return ['voteRecord']
  if(mode==='previous')return ['votePrevious']
  return [n===3?'voteThree':n<6?'voteSmall':'voteHalf','voteOdd']
 }
 function lesson(g,duo,phone,target=null){
  const cue=id=>'v12_'+id
  const turns=cue(g.turns===1?'once':'twice')
  const extra=g.id===5?[]:[cue('time'+g.time),turns]
  const body=[]
  switch(g.id){
   case 0:body.push('rules0',cue('ball'+g.cost));break
   case 1:body.push('rules1',cue('drift'+(g.cost??0)));break
   case 2:
    body.push(cue('wordBase'))
    if(g.ban)body.push(cue('ban'+g.ban))
    body.push(cue('wordControl'),cue('wordSkip'+g.skip),cue(duo?'wordDuo':'wordJudge'),cue('fine'+g.fine))
    break
   case 3:body.push('lesson3',cue('box'+g.cost));break
   case 4:
    body.push('lesson4',cue('drawingControls'),cue('drawing'),cue('artSkip'+g.skip),
     cue(g.secret?'drawingHold':phone?'drawingPhone':'drawingQR'))
    break
   case 5:body.push(cue('clockTime'+g.time),'lesson5');if(g.turns===1)body.push(cue('clock'));break
  }
  if(g.id<5&&target&&!duo){
   if(target<=30)extra.push(cue('goal'),'count'+target)
   else extra.push(cue(target===35?'goal35':'goalScreen'))
  }
  return body.concat(extra)
 }
 function length(key){
  const curve=TEDDY.performance?.[key]
  if(curve)return Math.max(.1,(curve.replace(/=+$/,'').length*.75)/40)
  return Math.max(1,(TEDDY.texts[key]?.length||16)/14)
 }
 // Positions in the existing demonstration, not elapsed seconds. A disabled
 // penalty, a shorter clip or an extra instruction cannot shift the next cue.
 function scene(id,key,t,position){
  const range=(a,b)=>a+(b-a)*t
  if(!key)return position
  if(key==='rules1')return range(0,.715)
  if(key.startsWith('v12_drift'))return range(.715,.977)
  if(key==='v12_wordBase')return range(0,.16)
  if(key.startsWith('v12_ban'))return range(.16,.22)
  if(key==='v12_wordControl')return range(.22,.38)
  if(key.startsWith('v12_wordSkip'))return range(.38,.58)
  if(key==='v12_wordDuo'||key==='v12_wordJudge')return range(.58,.735)
  if(key.startsWith('v12_fine'))return range(.735,.84)
  if(key==='lesson4')return range(0,.852)
  if(key==='v12_drawingControls')return range(.23,.454)
  if(key==='v12_drawing')return range(.45,.985)
  if(key.startsWith('v12_artSkip'))return range(.85,.995)
  if(key.startsWith('v12_drawing'))return range(0,.15)
  if(key.startsWith('v12_clockTime'))return 0
  if(key==='lesson5')return t
  if(key==='v12_clock')return .99
  return id===2?.94:id===4?.945:id===1?.94:position
 }
 return {forecasts,lesson,length,scene}
})()
